import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {FrameView} from '../src/game/entities/frame-view';
import {Gate,gateOpen} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {frameAllows,frameCheckpoint,frameCheckpointFallback,frameCrossing,frameGateProof,frameLinked,framePair} from '../src/story/expedition-frame-route';
import {FRAME_WORDS} from '../src/story/expedition-frame';
import {underHallCheckpoint} from '../src/story/expedition-under-hall-progress';
import {underStageWon,UNDER_STAGE_WORDS} from '../src/story/expedition-under-stage';
import {makeFrame} from '../src/world/expedition-frame';
import {UNDER_NEGATIVE_EXIT_GATE} from '../src/world/negative-route';
import {negativeGateProof} from '../src/story/expedition-negative-route';
import {FRAME_ROOM,FRAME_GATE,FRAME_LAYOUT as L} from '../src/world/frame-route';
import {UNDER_HALL_ROOM,UNDER_HALL_PURSE} from '../src/world/under-hall-route';
import {UNDER_DROP_ROOM} from '../src/world/under-drop-route';
import {FANN_ROOTS_ROOM} from '../src/world/fann-roots';
import {previewOpenings} from '../src/world/preview-passages';
import {getRoom} from '../src/world/world';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {fitToast} from '../src/ui/toastfit';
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
  const s=newSave();s.room=s.saveId=UNDER_HALL_ROOM;s.visited=[UNDER_HALL_ROOM];s.coins=71;s.collected=['older-item'];return s;
}
function run(s=slot(),lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});p.enter();
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>JSON.stringify([p.def.id,x(),feet(),p.player.onGround,p.player.state,p.hp,p.save.room,p.save.saveId]);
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
    for(let i=0;i<55;i++){
      const d=target-x();if(Math.abs(d)<=tol&&Math.abs(p.player.body.vx)<.72)return;
      if(Math.abs(d)<=tol){tick(8);continue;}
      tick(Math.max(1,Math.min(70,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(9);
    }
    throw Error('walk '+target+' '+status());
  };
  const place=(px:number,f:number)=>{p.player.body.vx=p.player.body.vy=0;p.player.place(px*TILE-p.player.body.w/2,f*TILE-p.player.body.h);tick(4);};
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
  return {p,s,writes,x,feet,status,tick,until,stand,walk,place,at,down,up,climb};
}
function live(){
  return {hall:getRoom(UNDER_HALL_ROOM)!,frame:getRoom(FRAME_ROOM)!,drop:getRoom(UNDER_DROP_ROOM)!,roots:getRoom(FANN_ROOTS_ROOM)!};
}

test('strict Double only, two actual secret gate faces, strict Frame archive without stealing prior Hall proof',()=>{
  const {hall,frame,drop,roots}=live(),s=slot();s.visited.push(FRAME_ROOM);
  expect([framePair(hall,frame),framePair(frame,hall),framePair(hall,drop),frameLinked(hall,frame)]).toEqual([true,true,false,true]);
  expect([frameCrossing(hall,frame,'d',14,34),frameCrossing(frame,hall,'u',74,-1),
    frameCrossing(hall,frame,'u',14,34),frameCrossing(hall,frame,'d',17,34),frameCrossing(frame,hall,'u',77,-1)]).toEqual([true,true,false,false,false]);
  for(const fake of [1,true,'1',Infinity,NaN,-1]){
    s.flags['ab:double']=fake as number;
    expect([frameAllows(s),frameGateProof(hall,FRAME_GATE,s,[13,33]),frameGateProof(frame,FRAME_GATE,s,[73,0])]).toEqual([false,false,false]);
    expect(frameCheckpoint(s,hall,frame,drop,roots)).toBeUndefined();
  }
  s.abilities='double' as unknown as Save['abilities'];expect(frameAllows(s)).toBe(false);
  s.abilities=['double'];expect(frameAllows(s)).toBe(true);
  expect(frameCheckpoint(s,hall,frame,drop,roots)).toEqual(L.start);
  expect(frameGateProof(hall,FRAME_GATE,s,[14,33])).toBeUndefined();
  expect(frameGateProof(frame,FRAME_GATE,s,[73,1])).toBeUndefined();
  const missing={...frame,ents:frame.ents?.filter(e=>e.type!=='gate')};
  expect(frameLinked(hall,missing)).toBe(false);expect(frameCheckpoint(s,hall,missing,drop,roots)).toBeUndefined();
  expect(frameCheckpoint(s,{...hall,secret:false},frame,drop,roots)).toBeUndefined();
  expect(frameCheckpoint({...s,visited:[FRAME_ROOM],collected:[UNDER_HALL_PURSE]},hall,frame,drop,roots)).toBeUndefined();
  expect(frameCheckpoint({...s,visited:[UNDER_HALL_ROOM]},hall,frame,drop,roots)).toBeUndefined();
  expect(frameCheckpoint(s,hall,frame,undefined,roots)).toBeUndefined();
  expect(previewOpenings(hall,frame,0,2)).toEqual([]);expect(previewOpenings(frame,hall,2,-1)).toEqual([]);
  // The historical Hall/Chalk/Lamp builder keeps the old west stone. The
  // live fourth pair is a separate discovery, not another Double mouth.
  const oldFrame=makeFrame(true,true,true),negative=getRoom('x_negative')!,air=getRoom('k_fann_air')!;
  expect(negative.secret).toBe(true);
  for(let y=6;y<=10;y++)expect([oldFrame.rows[y]![30],frame.rows[y]![30],frame.rows[y]![31]]).toEqual(['#','.','.']);
  expect(frame.ents?.filter(e=>e.flag!==UNDER_NEGATIVE_EXIT_GATE)).toEqual(oldFrame.ents);
  expect(frame.ents?.filter(e=>e.flag===UNDER_NEGATIVE_EXIT_GATE)).toEqual([{type:'gate',x:30,y:6,w:1,h:5,flag:UNDER_NEGATIVE_EXIT_GATE,style:'stone'}]);
  expect(previewOpenings(frame,negative,0,0)).toEqual([]);expect(previewOpenings(negative,frame,2,0)).toEqual([]);
  expect(negativeGateProof(frame,UNDER_NEGATIVE_EXIT_GATE,s,[30,6],negative,air,frame)).toBe(false);
  const separate={...s,flags:{...s.flags,[UNDER_NEGATIVE_EXIT_GATE]:1},abilities:[]};
  expect(negativeGateProof(frame,UNDER_NEGATIVE_EXIT_GATE,separate,[30,6],negative,air,frame)).toBe(true);
  expect(frameGateProof(frame,FRAME_GATE,separate,[73,0])).toBe(false);
  const old={...s,visited:[],collected:[UNDER_HALL_PURSE],abilities:[]};
  expect(underHallCheckpoint(old,hall,drop,roots)).toBe(UNDER_HALL_ROOM);
  expect(frameCheckpointFallback(old,hall,hall,drop,roots)).toBe(UNDER_HALL_ROOM);
  expect(underStageWon(s)).toBe(false);
},85000);

test('actual Hall lower hatch denies fake Double then genuine input crosses and returns with old tea untouched',()=>{
  const s=slot();s.flags['ab:double']=1;
  const j=run(s),p=j.p;j.stand(UNDER_HALL_ROOM,11);j.walk(14.5,.18);
  for(const f of [14,17,20,...L.hallTreads])j.down(UNDER_HALL_ROOM,f);
  const gate=p.ents.find(e=>e instanceof Gate&&e.x===13*TILE&&e.y===33*TILE) as Gate|undefined;
  expect(gate).toBeInstanceOf(Gate);expect(gate!.isOpen(p)).toBe(false);
  j.tick(2,'down','jump');j.tick(80);
  expect([p.def.id,s.visited,s.room,s.saveId]).toEqual([UNDER_HALL_ROOM,[UNDER_HALL_ROOM],UNDER_HALL_ROOM,UNDER_HALL_ROOM]);
  s.abilities=['double'];j.tick(5);
  j.until(()=>p.def.id===FRAME_ROOM,80);j.tick(8);j.stand(FRAME_ROOM,3);
  // Climb immediately back through the exact owned roof, not a teleport.
  j.until(()=>p.def.id===UNDER_HALL_ROOM,90,'jump');j.tick(12);j.stand(UNDER_HALL_ROOM,L.hallTreads.at(-1)!);
  expect([s.visited,s.room,s.saveId,s.coins,s.collected,underStageWon(s),j.writes.length])
    .toEqual([[UNDER_HALL_ROOM,FRAME_ROOM],UNDER_HALL_ROOM,UNDER_HALL_ROOM,71,['older-item'],false,0]);
  expect(s.flags).toEqual({'ab:double':1});
},85000);

test('real lower plaque read, upper neutral view, blocked LOS and air/held input never grant Tigran victory or durable write',()=>{
  const s=slot();s.abilities=['double'];s.visited.push(FRAME_ROOM);
  for(const lang of ['ru','tg','en'] as const){
    const j=run(deserialize(serialize(s)),lang),p=j.p,copy=FRAME_WORDS[lang];
    j.at(FRAME_ROOM,L.upper);expect(p.ents.filter(e=>e instanceof FrameView)).toHaveLength(1);
    const said=vi.spyOn(p,'toastMsg');j.up();expect(said).toHaveBeenLastCalledWith(copy.empty,expect.anything());
    j.at(FRAME_ROOM,L.view);const flags={...p.save.flags};
    // A real temporary solid on the ray towards the plaque blocks it,
    // but both dry station mounts remain intact.
    const wall={x:61*TILE,y:46*TILE,w:2,h:16,active:true,oneWay:false,dx:0,dy:0};
    p.map.solids.push(wall);said.mockClear();j.up();expect(said).not.toHaveBeenCalled();wall.active=false;
    j.tick(1,'jump');j.tick(5);j.up();expect(said).not.toHaveBeenCalled();
    j.place(60.5,47);j.tick(1,'up');
    expect(said).toHaveBeenCalledTimes(1);expect(said).toHaveBeenLastCalledWith(copy.signed,expect.anything());
    expect(copy.signed.endsWith(UNDER_STAGE_WORDS[lang].roundLines[0]!)).toBe(true);
    j.tick(120,'up');expect(said).toHaveBeenCalledTimes(1);
    expect([p.save.flags,p.save.coins,p.save.collected,p.save.saveId,underStageWon(p.save),j.writes.length])
      .toEqual([flags,71,['older-item'],UNDER_HALL_ROOM,false,0]);
    j.up();expect(said).toHaveBeenCalledTimes(2);
    p.save.bosses.push('tigran');j.up();expect(said).toHaveBeenLastCalledWith(copy.signed,expect.anything());
    expect([p.save.flags,p.save.coins,j.writes.length]).toEqual([flags,71,0]);
    expect(gateOpen(p,FRAME_GATE,[73,0])).toBe(true);
  }
},85000);

test('canonical Frame words use real glyphs and fit narrow localized HUD',()=>{
  for(const words of Object.values(FRAME_WORDS))for(const word of Object.values(words)){
    for(const ch of word)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
    for(const [l,r] of [[80,360],[280,360]] as const){
      const fit=fitToast(word,l,r);expect(fit.lines.join(' ')).toBe(word);
      for(const line of fit.lines)expect(textWidth(line)).toBeLessThanOrEqual(300);
    }
  }
});

test('native historical Frame address restores exact dry mount; missing owned Double returns old Hall tea',()=>{
  const s=slot();s.room=FRAME_ROOM;s.visited.push(FRAME_ROOM);s.abilities=['double'];s.collected.push(UNDER_HALL_PURSE);
  const accepted=run(deserialize(serialize(s)));accepted.tick(15);accepted.stand(FRAME_ROOM,11);
  expect([accepted.x(),accepted.p.save.room,accepted.p.save.saveId,accepted.p.save.coins,accepted.p.save.collected,accepted.writes.length])
    .toEqual([80.5,FRAME_ROOM,UNDER_HALL_ROOM,71,['older-item',UNDER_HALL_PURSE],0]);
  for(const fake of [1,'1',true]){
    const bad=deserialize(serialize(s));bad.abilities=[];bad.flags['ab:double']=fake as number;
    const restored=run(bad);restored.tick(15);restored.stand(UNDER_HALL_ROOM,11);
    expect([restored.x(),bad.room,bad.saveId,bad.coins,bad.collected,bad.flags])
      .toEqual([20.5,UNDER_HALL_ROOM,UNDER_HALL_ROOM,71,['older-item',UNDER_HALL_PURSE],{'ab:double':fake}]);
  }
},85000);
