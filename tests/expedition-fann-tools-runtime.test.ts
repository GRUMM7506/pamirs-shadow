import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';

import {Input,type Action} from '../src/engine/input';
import {FannToolsSort} from '../src/game/entities/fann-tools-sort';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {toolsAllows,toolsCrossing,toolsGateProof,toolsLinked,toolsPair,toolsCheckpoint} from '../src/story/expedition-fann-tools-route';
import {TOOLS_WORDS} from '../src/story/expedition-fann-tools';
import {expeditionWestGoal} from '../src/story/expedition-west-route';
import {FANN_TOOLS_ROOM,FANN_TOOLS_GATE,FANN_TOOLS_LAYOUT as L} from '../src/world/fann-tools';
import {FANN_SUMP_ROOM} from '../src/world/fann-sump';
import {makeFannTools} from '../src/world/expedition-fann-tools';
import {FANN_PIPE_GATE,FANN_PIPE_LAYOUT as P,FANN_PIPE_ROOM} from '../src/world/fann-pipe';
import {pipeLinked,pipeGateProof} from '../src/story/expedition-fann-pipe-route';
import {RIM_SHIFT_ROAD_ROOM,RIM_SHIFT_ROAD_GATE,RIM_SHIFT_ROAD_LAYOUT as R} from '../src/world/shift-rim-road-route';
import {shiftRoadLinked,shiftRoadTraversal,shiftRoadCrossing,shiftRoadGateProof} from '../src/story/expedition-shift-road-route';
import {FANN_BELLOWS_ROOM} from '../src/world/fann-bellows';
import {getRoom} from '../src/world/world';
import {hasGlyph,wrapText,textWidth} from '../src/gfx/font';
import {mask} from './helpers';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});
type Save=ReturnType<typeof newSave>;
function slot():Save{
  const s=newSave();s.room=FANN_SUMP_ROOM;s.saveId='l_cave';s.visited=['l_cave','r_sogd_names',FANN_BELLOWS_ROOM,FANN_SUMP_ROOM];s.abilities=['swim','double'];s.bosses=['dark'];s.flags={'sogd_public:open':1,fann_echo_addressed:1};s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
}
function run(s=slot(),lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});p.enter();
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>JSON.stringify([p.def.id,x(),feet(),p.player.onGround,p.player.state,p.hp,p.player.inWater,p.player.swimming,p.player.air,p.player.cy/TILE,p.save.room,p.save.saveId]);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const until=(ok:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!ok();i++)tick(1,...keys);
    expect(ok(),status()).toBe(true);
  };
  const stand=(room:string,f:number)=>{
    until(()=>p.player.onGround&&feet()===f,90);
    expect([p.def.id,p.hp,p.player.inWater,p.map.solidRect(p.player.x,p.player.y,p.player.body.w,p.player.body.h)],status())
      .toEqual([room,5,false,false]);
  };
  const walk=(target:number,tol=.2)=>{
    const start=p.def.id;
    for(let i=0;i<55;i++){
      const d=target-x();if(Math.abs(d)<=tol&&Math.abs(p.player.body.vx)<.72)return;
      if(Math.abs(d)<=tol){tick(8);continue;}
      const prev=status();tick(Math.max(1,Math.min(70,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(9);
      if(p.def.id!==start)throw Error('walk room changed '+target+' '+prev+' => '+status()+' deaths='+p.save.deaths);
    }
    throw Error('walk '+target+' '+status());
  };
  const at=(room:string,[px,py]:readonly[number,number])=>{p.loadRoom(room,{x:(px+.5)*TILE-p.player.body.w/2,y:(py+1)*TILE-p.player.body.h});tick(8);};
  const down=(room:string,f:number)=>{tick(2,'down','jump');tick(25);stand(room,f);};
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  const climb=(target:number,f:number,doubleAt=0)=>{
    tick(2);const close=()=>Math.abs(x()-target)<.21;
    for(let i=0;i<95;i++){
      if(i>0&&p.player.onGround&&feet()===f&&close()){tick(8);return;}
      const keys:Action[]=close()?[]:[x()<target?'right':'left'];
      if(doubleAt?i<doubleAt-1||(i>=doubleAt&&i<doubleAt+19):i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(x())],status()).toEqual([f,Math.round(target)]);
  };
  return {p,s,writes,x,feet,status,tick,until,stand,walk,at,down,up,climb};
}
type Run=ReturnType<typeof run>;
const tools=FANN_TOOLS_ROOM,sump=FANN_SUMP_ROOM,bellows=FANN_BELLOWS_ROOM;
function live(){return {t:getRoom(tools)!,s:getRoom(sump)!,b:getRoom(bellows)!,prior:getRoom('l_cave')!};}
function actor(j:Run):FannToolsSort{
  const a=j.p.ents.find(e=>e instanceof FannToolsSort);
  if(!(a instanceof FannToolsSort))throw Error('missing local tool actor');
  return a;
}
function gate(j:Run,x:number,y:number):Gate{
  const a=j.p.ents.find(e=>e instanceof Gate&&e.x===x*TILE&&e.y===y*TILE);
  if(!(a instanceof Gate))throw Error('missing gate '+x+','+y);
  return a;
}
function approach(j:Run){
  j.stand(sump,11);j.walk(106.5);j.stand(sump,11);
  for(const f of [14,17,20,23,26,29,32,35,38,41])j.down(sump,f);
  j.walk(112.5);j.stand(sump,41);
  j.walk(114.75,.21);j.stand(sump,43);
  j.walk(117.5);j.stand(sump,45);
}
function intoTools(j:Run){
  j.until(()=>j.p.def.id===tools,100,'right');
  j.tick(9,'right');j.stand(tools,11);
  j.walk(8.5);j.stand(tools,11);
}
function lower(j:Run){
  j.walk(68.5);j.stand(tools,11);j.down(tools,14);
  for(const [x,f] of [[71.5,17],[68.5,20],[71.5,23],[68.5,26],[71.5,29]] as const){
    j.walk(x);j.stand(tools,f);
  }
  j.walk(80.5);j.stand(tools,29);
}
function upper(j:Run){
  j.walk(68.5);j.climb(68.5,26);
  for(const [x,f] of [[71.5,23],[68.5,20],[71.5,17],[68.5,14],[68.5,11]] as const){
    j.climb(x,f);j.stand(tools,f);
  }
  j.walk(53.5);j.stand(tools,11);
}
function leftUpper(j:Run){
  j.walk(46.5);j.stand(tools,13);j.climb(44.5,11);j.walk(36.5);j.stand(tools,11);
}
function rightUpper(j:Run){
  j.walk(46.5);j.stand(tools,13);j.climb(49.5,11);j.walk(53.5);j.stand(tools,11);
}

test('182 exact dry physical pair and ownership, no alternative fake proof or future gate',()=>{
  const {t,s}=live(),cold={abilities:[] as never[],flags:{'ab:swim':1}},warm={abilities:['swim'] as ('swim')[]};
  expect(toolsPair(t,s)).toBe(true);expect(toolsLinked(t,s)).toBe(true);
  expect(toolsAllows(cold)).toBe(false);expect(toolsAllows(warm)).toBe(true);
  expect(toolsGateProof(t,FANN_TOOLS_GATE,warm,[L.west[0],L.west[1]],s)).toBe(true);
  expect(toolsGateProof(s,FANN_TOOLS_GATE,warm,[L.sump[0],L.sump[1]],t)).toBe(true);
  expect(toolsGateProof(s,FANN_TOOLS_GATE,cold,[119,40],t)).toBe(false);
  expect(toolsCrossing(s,t,'r',120,44)).toBe(true);expect(toolsCrossing(t,s,'l',-1,10)).toBe(true);
  expect(toolsCrossing(t,s,'l',-1,11)).toBe(false);expect(toolsCrossing(s,t,'u',119,44)).toBe(false);
  expect(toolsGateProof(t,FANN_TOOLS_GATE,warm,[0,6],undefined)).toBe(false);
  const damaged={...s,rows:s.rows.map((r,y)=>y===41?r.slice(0,118)+'#'+r.slice(119):r)};
  expect(toolsLinked(t,damaged)).toBe(false);expect(toolsGateProof(t,FANN_TOOLS_GATE,warm,[0,6],damaged)).toBe(false);
  const bad={...t,x:t.x+1};expect(toolsLinked(bad,s)).toBe(false);
  expect(toolsGateProof(bad,FANN_TOOLS_GATE,warm,[0,6],s)).toBe(false);
  const [ex,et,eb]=P.tools,unlinked=makeFannTools(true,false),pipe=getRoom(FANN_PIPE_ROOM);
  for(let y=et;y<=eb;y++){
    expect(unlinked.rows[y]?.[ex]).toBe('#');
    expect(t.rows[y]?.[ex]).toBe('.');
  }
  expect(unlinked.ents?.filter(e=>e.type==='gate'&&e.x===ex&&e.y===et)).toEqual([]);
  expect(t.ents?.filter(e=>e.type==='gate'&&e.x===ex&&e.y===et)).toMatchObject([{w:1,h:eb-et+1,flag:FANN_PIPE_GATE}]);
  expect(pipeLinked(pipe,t,'tools')).toBe(true);
  expect(pipeGateProof(t,FANN_PIPE_GATE,cold,[ex,et],{pipe})).toBe(false);
  expect(pipeGateProof(t,FANN_PIPE_GATE,warm,[ex,et],{pipe})).toBe(true);
  // 182's previously reserved inset is now the real 222 shaft. The historical
  // builder remains sealed, while the live face requires the exact new proof.
  const oldRim=makeFannTools(true,true,false),road=getRoom(RIM_SHIFT_ROAD_ROOM)!;
  expect(oldRim.rows[16]?.slice(13,17)).toBe('####');
  expect(oldRim.ents?.filter(e=>e.flag===RIM_SHIFT_ROAD_GATE)).toEqual([]);
  expect(t.rows[16]?.slice(13,17)).toBe('....');
  expect(t.ents?.filter(e=>e.flag===RIM_SHIFT_ROAD_GATE)).toMatchObject([{type:'gate',x:13,y:16,w:4,h:1}]);
  expect(shiftRoadLinked(road,t)).toBe(true);
  const full=newSave();full.abilities=['light','double'];full.flags.fann_echo_addressed=1;
  for(const s of [newSave(),{...full,abilities:['double'] as ('double')[]},{...full,abilities:['light'] as ('light')[]},{...full,flags:{}}]){
    expect(shiftRoadTraversal(t,road,s)).toBe(false);
    expect(shiftRoadGateProof(t,s,[R.tools[0],R.tools[2]],road,t)).toBe(false);
    expect(shiftRoadCrossing(road,t,s,'u',44,-1)).toBe(true);
  }
  expect(shiftRoadGateProof(t,full,[R.tools[0],R.tools[2]],road,t)).toBe(true);
  expect(shiftRoadCrossing(t,road,full,'d',14,17)).toBe(true);
  expect(shiftRoadCrossing(t,road,full,'d',17,17)).toBe(false);
  expect(t.ents?.filter(e=>e.type==='save')).toEqual([]);
});

test('Tools Continue requires lawful old Sump root and actual visited dry address; malformed corrects once',()=>{
  const {t,s,b,prior}=live(),good=slot();good.room=tools;good.visited.push(tools);
  expect(toolsCheckpoint(good,t,s,b,prior)).toBe(tools);
  const j=run(deserialize(serialize(good)));j.stand(tools,11);
  expect(j.writes).toEqual([]);expect(j.s.saveId).toBe('l_cave');
  expect(actor(j).spots).toEqual([0,1]);
  const bad=slot();bad.room=tools;bad.abilities=['swim'];bad.visited.push(tools);
  expect(toolsCheckpoint(bad,t,s,b,prior)).toBe('l_cave');
  const k=run(bad);expect(k.p.def.id).toBe('l_cave');expect(k.writes).toHaveLength(1);
  expect(k.writes[0]?.room).toBe('l_cave');expect(k.writes[0]?.saveId).toBe('l_cave');
  expect(expeditionWestGoal(good,tools,getRoom)?.room).toBe(sump);
  for(const lang of ['ru','tg','en'] as const)for(const word of Object.values(TOOLS_WORDS[lang])){
    expect([...word].filter(c=>c!==' '&&!hasGlyph(c))).toEqual([]);
    expect(wrapText(word,170).every(line=>textWidth(line)<=170)).toBe(true);
  }
});

test('actual old Sump dry cold shutter with false Swim flag, ordinary return to f41; Tools reverse gate diagnosed cold',()=>{
  const j=run();j.s.abilities=[];j.s.flags['ab:swim']=1;
  approach(j);expect(gate(j,119,40).isOpen(j.p)).toBe(false);
  j.tick(100,'right');j.stand(sump,45);expect(j.x()).toBeLessThan(119);
  j.walk(116.5);j.climb(114.5,43);j.climb(112.5,41);j.stand(sump,41);
  // Isolated reverse negative fixture, not evidence of real transit.
  j.at(tools,[4,10]);expect(gate(j,0,6).isOpen(j.p)).toBe(false);
  j.tick(100,'left');j.stand(tools,11);expect(j.x()).toBeGreaterThan(1);
  j.walk(8.5);j.stand(tools,11);
});

test('actual old Sump checkpoint to Tools with Swim only, both wrong racks exchanged from grounded stances then note, leave/reenter reset and return',()=>{
  const j=run();j.s.abilities=['swim'];const light=j.p.light,old=JSON.parse(JSON.stringify(j.s.flags));
  approach(j);expect(gate(j,119,40).isOpen(j.p)).toBe(true);
  intoTools(j);expect(gate(j,0,6).isOpen(j.p)).toBe(true);
  const a=actor(j);expect(a.spots).toEqual([0,1]);expect(a.held).toBe(-1);expect(a.solved).toBe(false);
  j.walk(18.5);j.stand(tools,11);j.tick(1,'jump','up');j.tick(45);j.stand(tools,11);expect(a.spots).toEqual([0,1]);j.tick(32,'up');expect(a.spots).toEqual([-1,1]);expect(a.held).toBe(0);
  j.tick(1);
  j.walk(36.5);j.stand(tools,11);j.up();expect(a.spots).toEqual([2,1]);
  rightUpper(j);j.up();expect(a.spots).toEqual([2,-1]);
  lower(j);j.up();expect(a.spots).toEqual([2,3]);expect(a.solved).toBe(false);
  j.walk(84.5);j.stand(tools,29);expect(a.noteVisible(j.p)).toBe(false);j.up();
  expect(j.p.toast?.text).toBe(TOOLS_WORDS.en.closed);
  // Pick up wrong lower hammer, swap with wrong upper hammer and
  // carry it down to lower. Neither mounting order nor Up-hold can fake it.
  j.walk(80.5);j.up();expect(a.spots).toEqual([2,-1]);upper(j);leftUpper(j);j.up();
  expect(a.spots).toEqual([-1,2]);expect(a.solved).toBe(false);
  rightUpper(j);lower(j);j.up();expect(a.spots).toEqual([3,2]);expect(a.held).toBe(-1);expect(a.solved).toBe(true);
  j.walk(84.5);j.stand(tools,29);expect(a.noteVisible(j.p)).toBe(true);j.up();
  expect(j.p.toast?.text).toBe(TOOLS_WORDS.en.note);
  expect([j.s.flags,j.s.coins,j.s.collected,j.s.saveId,j.p.light,j.p.hp,j.writes.length]).toEqual([old,71,['older-item'],'l_cave',light,5,0]);
  upper(j);expect(a.noteVisible(j.p)).toBe(false);j.walk(84.5);j.stand(tools,11);expect(a.noteVisible(j.p)).toBe(false);expect(a.solved).toBe(true);j.walk(53.5);leftUpper(j);j.walk(8.5);j.until(()=>j.p.def.id===sump,140,'left');j.tick(10);j.stand(sump,45);
  j.walk(116.5);j.climb(114.5,43);j.climb(112.5,41);j.stand(sump,41);
  j.walk(114.75,.21);j.stand(sump,43);j.walk(117.5);j.stand(sump,45);intoTools(j);
  expect(actor(j).spots).toEqual([0,1]);expect(actor(j).solved).toBe(false);
  j.until(()=>j.p.def.id===sump,100,'left');j.tick(10);j.stand(sump,45);
  j.walk(116.5);j.climb(114.5,43);j.climb(112.5,41);j.stand(sump,41);
  expect([j.s.coins,j.s.collected,j.s.saveId,j.s.flags,j.writes.length,j.p.hp]).toEqual([71,['older-item'],'l_cave',old,0,5]);
});
