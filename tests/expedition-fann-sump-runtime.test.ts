import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Input,type Action} from '../src/engine/input';
import {Sign} from '../src/game/entities/items';
import {Prop} from '../src/game/entities/props';
import {FannAirBubbles} from '../src/game/entities/fann-air-bubbles';
import {FannBellows} from '../src/game/entities/fann-bellows';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {sumpAllows,sumpCrossing,sumpGateProof,sumpLinked,sumpPair,sumpCheckpoint} from '../src/story/expedition-fann-sump-route';
import {expeditionWestGoal} from '../src/story/expedition-west-route';
import {FANN_SUMP_ROOM,FANN_SUMP_GATE,FANN_SUMP_LAYOUT as L} from '../src/world/fann-sump';
import {FANN_BELLOWS_ROOM,bellowsCheckpoint} from '../src/world/fann-bellows';
import {FANN_SIPHON_GATE} from '../src/world/fann-siphon';
import {getRoom} from '../src/world/world';
import {hasGlyph,textWidth,wrapText} from '../src/gfx/font';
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
  const s=newSave();s.room=FANN_BELLOWS_ROOM;s.saveId='l_cave';s.visited=['l_cave','r_sogd_names',FANN_BELLOWS_ROOM];s.abilities=['swim','double'];s.bosses=['dark'];s.flags={'sogd_public:open':1,fann_echo_addressed:1};s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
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
type Run=ReturnType<typeof run>;
const bellows=FANN_BELLOWS_ROOM,sump=FANN_SUMP_ROOM;
function live(){return {sump:getRoom(sump)!,bellows:getRoom(bellows)!,prior:getRoom('l_cave')!};}
function gate(j:Run,x:number,y:number):Gate{
  const g=j.p.ents.find(e=>e instanceof Gate&&e.x===x*TILE&&e.y===y*TILE);
  if(!(g instanceof Gate))throw Error('missing gate '+x+','+y);return g;
}
function actualOldIntake(j:Run):void{
  j.stand(bellows,28);j.walk(216.5,.3);j.stand(bellows,32);
  j.walk(205.6,.25);j.climb(204.5,29);j.climb(201.5,26);j.stand(bellows,26);
  j.walk(96,.4);j.stand(bellows,26);j.tick(50);j.stand(bellows,26);
  expect(j.p.ents.filter(e=>e instanceof FannBellows).every(e=>(e as FannBellows).status(j.p.roomTime)==='idle')).toBe(true);
}
function swimTo(j:Run,x:number,cy:number):void{
  const room=j.p.def.id;
  for(let i=0;i<160;i++){
    const q=j.p.player,dx=x-j.x(),dy=cy-q.cy/TILE,keys:Action[]=[];
    if(Math.abs(dx)>.33)keys.push(dx<0?'left':'right');
    if(Math.abs(dy)>.25)keys.push(dy<0?'up':'down');
    if(!keys.length)return;
    const d=Math.abs(dx)+Math.abs(dy);j.tick(d>5?13:d>1.35?7:3,...keys);
    expect([j.p.def.id,j.p.hp],j.status()).toEqual([room,5]);
  }
  throw Error('could not swim '+x+'/'+cy+' '+j.status());
}
function headClear(j:Run):boolean{
  const q=j.p.player;return j.p.map.at(q.cx,q.body.y+2)!==T.WATER;
}
function downIntoSump(j:Run):void{
  j.tick(2,'down','jump');j.until(()=>j.p.player.swimming,80,'down');
  swimTo(j,95.5,37.5);swimTo(j,74.5,37.5);swimTo(j,74.5,48.0);
  j.until(()=>j.p.def.id===sump,100,'down');
  expect([j.p.player.swimming,Math.abs(j.p.player.body.vy)<=MOVE.swimSpeed+.15,j.p.hp]).toEqual([true,true,5]);
  j.tick(5);
}
function topAir(j:Run,low=false):void{
  swimTo(j,14.5,5.5);swimTo(j,10.5,6.875);
  expect(headClear(j)).toBe(false);
  if(low){
    // Native underwater head samples drain actual air, not a test-set counter.
    for(let i=0;i<650&&j.p.player.air>60;i++)j.tick(1,j.p.player.cy/TILE<7.5?'down':'up');
    expect(j.p.player.air).toBeLessThanOrEqual(60);expect(j.p.hp).toBe(5);
  }
  j.until(()=>headClear(j),65,'up');j.until(()=>j.p.player.air===MOVE.airMax,300,'up');
  expect([j.p.hp,headClear(j),j.p.player.air]).toEqual([5,true,MOVE.airMax]);
}
function topDry(j:Run):void{
  swimTo(j,10.5,5.5);swimTo(j,20.5,5.5);
  j.until(()=>j.p.map.at(j.p.player.cx,j.p.player.body.y+4)!==T.WATER,60,'up');
  j.until(()=>j.x()>=24.5,80,'right','jump');j.tick(18);j.stand(sump,4);
  j.walk(24.5);j.walk(28.5);j.stand(sump,7);j.walk(31.5);j.stand(sump,10);
  j.walk(34.5);j.stand(sump,11);
}
function lowerBank(j:Run):void{
  j.walk(106.5);j.stand(sump,11);
  for(const f of L.shaft.treads.slice(1))j.down(sump,f);
  j.walk(103.5);j.stand(sump,41);
}
function climbShaft(j:Run):void{
  j.walk(106.5);expect(L.shaft.treads.includes(j.feet() as typeof L.shaft.treads[number])).toBe(true);
  for(const f of [...L.shaft.treads].reverse().filter(f=>f<j.feet()))j.climb(106.5,f);
  j.stand(sump,11);
}
function toChain(j:Run):void{
  j.until(()=>j.x()<=98.5,100,'left');
  j.until(()=>j.p.player.swimming,60,'down');
  swimTo(j,95.5,42.6);expect(j.p.current(j.p.player.cx,j.p.player.cy)).toBeCloseTo(1.8);
  // Rich side really drifts right even without a directional stroke.
  const richX=j.x(),richAir=j.p.player.air;expect(headClear(j)).toBe(false);j.tick(18);expect(j.x()).toBeGreaterThan(richX+.15);expect(j.p.player.body.vx).toBeGreaterThan(.4);
  expect(headClear(j)).toBe(false);expect(j.p.player.air).toBeLessThan(richAir);
  swimTo(j,98.5,46.5);
  expect(j.p.current(j.p.player.cx,j.p.player.cy)).toBe(0);
  j.tick(18);const quietX=j.x();j.tick(12);expect(Math.abs(j.x()-quietX)).toBeLessThan(.15);
  swimTo(j,82.5,46.5);
  expect(j.p.current(j.p.player.cx,j.p.player.cy)).toBe(0);
  swimTo(j,78.5,42.5);
  j.until(()=>j.p.map.at(j.p.player.cx,j.p.player.body.y+4)!==T.WATER,60,'up');
  j.until(()=>j.x()<=72.5,100,'left','jump');j.tick(18);j.stand(sump,41);
  j.walk(72.5);j.stand(sump,41);
}
function returnChain(j:Run):void{
  j.walk(76.5);j.until(()=>j.x()>=79.5,90,'right');j.until(()=>j.p.player.swimming,60,'down');
  swimTo(j,81.5,46.5);swimTo(j,98.5,46.5);swimTo(j,100.5,42.5);
  j.until(()=>j.p.map.at(j.p.player.cx,j.p.player.body.y+4)!==T.WATER,60,'up');
  j.until(()=>j.x()>=104.5,100,'right','jump');j.tick(18);
  j.until(()=>j.p.player.onGround&&[38,41].includes(j.feet()),90);
  expect(j.p.hp).toBe(5);
}
function returnBellows(j:Run):void{
  j.walk(34.5);j.stand(sump,11);
  j.climb(31.5,10);j.climb(28.5,7);j.climb(24.5,4);
  j.tick(24,'left','down');j.until(()=>j.p.player.swimming,60,'left','down');
  swimTo(j,14.5,5.5);
  j.until(()=>j.p.def.id===bellows,100,'up');
  expect([j.p.player.swimming,Math.abs(j.p.player.body.vy)<=MOVE.swimSpeed+.15,j.p.hp]).toEqual([true,true,5]);
  j.tick(4);
  j.until(()=>j.x()>=79.5,90,'right','down');expect(headClear(j)).toBe(false);
  j.until(()=>j.p.player.air<=60,650,'down');expect(j.p.hp).toBe(5);
  j.until(()=>headClear(j),65,'up');j.until(()=>j.p.player.air===MOVE.airMax,300,'up');
  expect([j.p.hp,headClear(j),j.p.player.air]).toEqual([5,true,MOVE.airMax]);
  swimTo(j,79.5,49.0);swimTo(j,74.5,49.0);swimTo(j,74.5,37.5);swimTo(j,95.5,37.5);
  j.until(()=>j.p.map.at(j.p.player.cx,j.p.player.body.y+4)!==T.WATER,150,'up');
  j.tick(24,'up','jump');j.tick(30);j.stand(bellows,26);
  j.climb(95.5,25);j.stand(bellows,25);
  expect(j.p.ents.filter(e=>e instanceof FannBellows).every(e=>(e as FannBellows).status(j.p.roomTime)==='idle')).toBe(true);
}

test('Sump strict actual Swim only, wet reciprocal mouth and old dry intake catch; no other flag or broken geometry proof',()=>{
  const n=live(),s=slot(),{sump:lower,bellows:upper}=n;
  expect(sumpPair(upper,lower)).toBe(true);expect(sumpPair(lower,upper)).toBe(true);
  expect(sumpLinked(lower,upper)).toBe(true);
  expect([sumpCrossing(upper,lower,'d',74,51),sumpCrossing(lower,upper,'u',14,-1),
    sumpCrossing(upper,lower,'d',72,51),sumpCrossing(lower,upper,'r',14,-1)]).toEqual([true,true,false,false]);
  s.abilities=['swim'];s.bosses=[];s.flags={};
  expect([sumpAllows(s),sumpGateProof(upper,FANN_SUMP_GATE,s,[92,27]),sumpGateProof(upper,FANN_SUMP_GATE,s,[73,50]),
    sumpGateProof(lower,FANN_SUMP_GATE,s,[13,0])]).toEqual([true,true,true,true]);
  expect(sumpGateProof(upper,FANN_SIPHON_GATE,s,[0,6])).toBeUndefined();
  expect(sumpGateProof(upper,FANN_SUMP_GATE,s,[239,23])).toBeUndefined();
  const broken={...upper,rows:upper.rows.map((r,y)=>y===49?r.slice(0,73)+'.'+r.slice(74):r)};
  expect(sumpLinked(lower,broken)).toBe(false);expect(sumpGateProof(broken,FANN_SUMP_GATE,s,[73,50])).toBe(false);
  const gap={...upper,rows:upper.rows.map((r,y)=>y===26?r.slice(0,92)+'.'+r.slice(93):r)};
  expect(sumpLinked(lower,gap)).toBe(false);expect(sumpGateProof(gap,FANN_SUMP_GATE,s,[92,27])).toBe(false);
  for(const bad of [true,1,'1',Infinity,NaN,-1]){
    s.abilities=[];s.flags[FANN_SUMP_GATE]=bad as number;
    expect([sumpAllows(s),sumpGateProof(lower,FANN_SUMP_GATE,s,[13,0]),sumpGateProof(upper,FANN_SUMP_GATE,s,[92,27])])
      .toEqual([false,false,false]);
  }
  s.abilities='swim' as unknown as typeof s.abilities;expect(sumpAllows(s)).toBe(false);
},90000);

test('Sump Continue requires actual visited old Bellows+Sump, rooted old conditions and real dry start; truthful local Help return',()=>{
  const s=slot(),n=live();
  expect(bellowsCheckpoint(s)).toBe(bellows);
  expect(n.prior.ents?.some(e=>e.type==='save')).toBe(true);
  expect(sumpCheckpoint(s,n.sump,n.bellows,n.prior)).toBe(n.prior.id);
  s.visited.push(sump);expect(sumpCheckpoint(s,n.sump,n.bellows,n.prior)).toBe(sump);
  const missing={...s,visited:s.visited.filter(id=>id!==bellows)};
  expect(sumpCheckpoint(missing,n.sump,n.bellows,n.prior)).toBe(n.prior.id);
  const old={...s,bosses:[],abilities:['swim'] as Save['abilities']};
  expect(sumpCheckpoint(old,n.sump,n.bellows,n.prior)).toBe(n.prior.id);
  const bad={...s,abilities:[] as Save['abilities'],flags:{...s.flags,[FANN_SUMP_GATE]:1}};
  expect(sumpCheckpoint(bad,n.sump,n.bellows,n.prior)).toBe(n.prior.id);
  expect(sumpCheckpoint(s,{...n.sump,ents:n.sump.ents?.filter(e=>e.type!=='start')},n.bellows,n.prior)).toBe(n.prior.id);
  expect(expeditionWestGoal(s,sump,getRoom)).toMatchObject({zone:'caves',room:bellows,detailed:true});
  expect(expeditionWestGoal(bad,sump,getRoom)).toMatchObject({zone:'caves',room:sump,detailed:true});
},90000);

test('Actual warm Bellows old intake f26 never drops involuntarily; old f25 through f13 route intact; cold fake Swim catches and ordinary return, malformed Sump durable fallback',()=>{
  const s=slot(),j=run(s);actualOldIntake(j);
  expect(gate(j,92,27).isOpen(j.p)).toBe(true);
  for(const f of [25,22,19,16,13]){j.climb(96,f);j.stand(bellows,f);}
  expect(s.visited.includes(sump)).toBe(false);
  // New synthetic old legal checkpoint, then strip ability only after load.
  const cold=slot(),r=run(cold);cold.abilities=[];cold.flags[FANN_SUMP_GATE]=1;
  actualOldIntake(r);expect(gate(r,92,27).isOpen(r.p)).toBe(false);
  r.down(bellows,27);r.tick(60);r.stand(bellows,27);
  r.climb(96,25);r.stand(bellows,25);
  expect([cold.visited.includes(sump),r.p.hp,cold.coins]).toEqual([false,5,71]);
  const malformed=deserialize(serialize(cold));malformed.room=sump;malformed.visited.push(sump);
  const b=run(malformed);expect(b.p.def.id).toBe(malformed.saveId);
  expect([b.p.def.id,malformed.room,malformed.saveId,b.writes.length,b.writes[0]?.flags[FANN_SUMP_GATE],b.writes[0]?.coins])
    .toEqual(['l_cave','l_cave','l_cave',1,1,71]);
},220000);

test('Actual Swim-only Bellows -> Sump real head air refuge, current side/quiet under-stop, grounded chain, full dry return to Bellows; old archive copy legal',()=>{
  const s=slot(),j=run(s);j.stand(bellows,28);
  actualOldIntake(j);
  const oldFlags={...s.flags},oldBosses=[...s.bosses],oldAbilities=[...s.abilities],light=j.p.light;
  // Old Bellows was legally loaded. Only within this isolated diagnostic
  // remove other old requirements to prove the new independent Swim seam.
  s.abilities=['swim'];s.bosses=[];s.flags={};
  downIntoSump(j);
  expect([s.abilities,j.p.sustainedSwimCurrent,j.p.hp,s.visited.includes(sump)]).toEqual([['swim'],true,5,true]);
  expect(j.p.ents.some(e=>e instanceof Prop)).toBe(false);
  expect(j.p.ents.filter(e=>e instanceof FannAirBubbles)).toHaveLength(1);
  const chain=j.p.ents.find(e=>e instanceof Sign&&e.x===L.chain[0]*TILE+1&&e.y===L.chain[1]*TILE) as Sign|undefined;
  expect(chain).toBeInstanceOf(Sign);expect(chain!.isVisible(j.p)).toBe(false);
  topAir(j,true);topDry(j);
  const archive=deserialize(serialize(s));archive.room=sump;archive.flags=oldFlags;archive.bosses=oldBosses;archive.abilities=oldAbilities;
  const r=run(archive);r.stand(sump,11);expect([r.x(),r.p.player.air,r.writes.length,archive.saveId]).toEqual([34.5,MOVE.airMax,0,'l_cave']);
  lowerBank(j);toChain(j);j.tick(30);
  expect([chain!.isVisible(j.p),chain!.show>.8,j.p.player.air]).toEqual([true,true,MOVE.airMax]);
  returnChain(j);expect(chain!.isVisible(j.p)).toBe(false);climbShaft(j);returnBellows(j);
  expect([j.p.def.id,s.abilities,s.flags,s.coins,s.collected,j.writes.length,j.p.hp,j.p.light,s.saveId])
    .toEqual([bellows,['swim'],{},71,['older-item'],0,5,light,'l_cave']);
},260000);

test('Sump native sign and new hints all use real glyphs and fit',()=>{
  const n=live();
  const def=n.sump.ents?.find(e=>e.sumpChainInside===true);
  expect([def?.x,def?.y,def?.type,def?.wall]).toEqual([...L.chain,'sign',true]);
  const localized=[String(def?.text),String(def?.textTg),String(def?.textEn)];
  expect(localized[0]).toMatch(/Запасная цепь.*тиш.*пузыр/);
  expect(localized[1]).toMatch(/Занҷири эҳтиётӣ.*ором.*ҳубоб/);
  expect(localized[2]).toMatch(/[Ss]pare chain.*quiet.*bubbles/);
  for(const txt of localized){
    expect([...txt].every(c=>c===' '||hasGlyph(c))).toBe(true);
    const board=wrapText(txt,170);expect(board.join(' ')).toBe(txt);expect(board.every(line=>textWidth(line)<=170)).toBe(true);
    for(const [l,r] of [[80,360],[280,360]] as const){const f=fitToast(txt,l,r);expect(f.lines.join(' ')).toBe(txt);for(const line of f.lines)expect(textWidth(line)).toBeLessThanOrEqual(300);}
  }
});
