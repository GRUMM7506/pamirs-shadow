import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {TugaiNetTrial} from '../src/game/entities/tugai-net-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {TUGAI_NET_LAYOUT as L,TUGAI_NET_ROOM,TUGAI_NET_GATE} from '../src/world/net-route';
import {SPOOR_ROOM} from '../src/world/spoor-route';
import {WAVES_ROOM} from '../src/world/waves-route';
import {NET_DRY_TICKS,NET_FIRM_TICKS,NET_LOOSEN_TICKS,NET_RAISE_TICKS,NET_WORDS} from '../src/story/expedition-tugai-net';
import {netAllows,netCheckpoint,netCrossing,netGateProof,netLinked} from '../src/story/expedition-tugai-net-route';
import {getRoom} from '../src/world/world';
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
function slot(room=SPOOR_ROOM):Save{
  const s=newSave();s.room=room;s.saveId='v_camp';s.visited=['v_camp','t_willow',SPOOR_ROOM,...(room===WAVES_ROOM?[WAVES_ROOM]:[])];
  s.abilities=['double'];s.bosses=[];s.flags={older:1};s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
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
  return {p,s,writes,x,feet,status,tick,until,stand,walk,down,up,climb};
}
type Run=ReturnType<typeof run>;
const net=TUGAI_NET_ROOM,spoor=SPOOR_ROOM,waves=WAVES_ROOM;
function actor(j:Run):TugaiNetTrial{
  const e=j.p.ents.find(a=>a instanceof TugaiNetTrial);
  if(!(e instanceof TugaiNetTrial))throw Error('missing net actor '+j.status());
  return e;
}
function gate(j:Run,x:number,y:number):Gate{
  const e=j.p.ents.find(a=>a instanceof Gate&&a.x===x*TILE&&a.y===y*TILE);
  if(!(e instanceof Gate))throw Error('missing gate '+j.status());
  return e;
}
function fine(j:Run,target:number,f:number){
  for(let i=0;i<150;i++){
    if(Math.abs(j.x()-target)<.15&&j.p.player.onGround&&j.feet()===f){j.tick(4);return;}
    j.tick(1,...(Math.abs(j.x()-target)<.15?[]:[j.x()<target?'right' as const:'left' as const]));
  }
  throw Error('fine '+target+'/'+f+' '+j.status());
}
function ascendRight(j:Run){fine(j,106.5,28);for(const f of L.rightShaft.treads.slice(0,-1).reverse())j.climb(106.5,f);}
function descendRight(j:Run){j.walk(106.5);fine(j,106.5,10);for(const f of L.rightShaft.treads.slice(1))j.down(net,f);}
function descendLeft(j:Run){fine(j,44.5,10);for(const f of L.leftShaft.treads.slice(1).filter(f=>f!==46))j.down(net,f);}
function ascendLeft(j:Run){fine(j,44.5,47);j.climb(47.5,46);for(const f of L.leftShaft.treads.slice(0,-2).reverse())j.climb(44.5,f);}
function fromSpoor(j:Run){
  j.stand(spoor,11);j.walk(75);j.stand(spoor,11);j.walk(55);j.stand(spoor,13);fine(j,52.8,13);
  j.climb(50.5,11);j.until(()=>j.p.def.id===net,500,'left');j.tick(10);j.stand(net,28);
}
function fromWaves(j:Run){
  j.stand(waves,11);j.walk(32.5);j.stand(waves,11);
  fine(j,22.5,11);j.climb(20.5,8);j.climb(17.5,5);j.climb(14.5,3);
  j.until(()=>j.p.def.id===net,100,'jump');j.tick(10);j.stand(net,47);
}
function attempt(j:Run,target:number,f:number){
  // Continuous real key feedback, no mid-air position or velocity mutation.
  const initial=j.p.roomTime;
  j.climb(target,f);
  console.log('land',target,j.p.roomTime-initial,j.status(),actor(j).phase,actor(j).contacted,actor(j).remaining);
}
test('actual Spoor→Net ordered contacts, real raise, ungated Waves return and reset',()=>{
  const j=run();fromSpoor(j);ascendRight(j);fine(j,85.5,10);
  const a=actor(j);expect(a.phase).toBe('idle');expect(a.supports.every(s=>!s.active)).toBe(true);
  const flags={...j.s.flags},before=j.writes.length;
  j.up();expect(a.phase).toBe('drying');expect(a.supports.every(s=>!s.active)).toBe(true);
  j.tick(5,'up');expect(a.contacted).toEqual([]);expect(a.progress).toBe(0);
  j.until(()=>a.phase==='firm',NET_DRY_TICKS+3);fine(j,82.5,10);
  attempt(j,78.5,8);fine(j,76.5,8);attempt(j,71.5,6);fine(j,69.5,6);attempt(j,64.5,8);fine(j,62.5,8);attempt(j,57.5,10);
  fine(j,55.5,10);j.up();expect(a.phase).toBe('raising');j.until(()=>a.phase==='raised',NET_RAISE_TICKS+3);j.up();
  expect(j.p.toast?.text).toBe(NET_WORDS.en.raised);
  expect(a.contacted).toEqual([0,1,2]);expect(a.progress).toBe(1);expect(a.nameVisible(j.p)).toBe(true);
  j.up();expect(j.s.flags).toEqual(flags);expect(j.s.coins).toBe(71);expect(j.writes).toHaveLength(before);
  descendLeft(j);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===waves,90);j.tick(20);j.stand(waves,3);
  // Re-enter via the real adjacent opening and establish reset.
  j.until(()=>j.p.def.id===net,100,'jump');j.until(()=>j.p.player.onGround&&j.feet()===47,100);
  const b=actor(j);expect(b).not.toBe(a);expect(b.phase).toBe('idle');expect(b.contacted).toEqual([]);expect(b.progress).toBe(0);
  ascendLeft(j);fine(j,55.5,10);j.up();j.until(()=>b.phase==='firm',NET_DRY_TICKS+3);
  fine(j,58.5,10);attempt(j,63.5,8);fine(j,65.5,8);attempt(j,70.5,6);fine(j,72.5,6);
  attempt(j,77.5,8);fine(j,79.5,8);attempt(j,83.5,10);
  expect(b.contacted).toEqual([2,1,0]);fine(j,85.5,10);j.up();expect(b.phase).toBe('raising');
  j.until(()=>b.phase==='raised',NET_RAISE_TICKS+3);expect(b.progress).toBe(1);
  descendRight(j);j.until(()=>j.p.def.id===spoor,140,'right');j.tick(10);j.stand(spoor,11);
  expect(j.s.coins).toBe(71);expect(j.writes).toHaveLength(before);
},120000);
test('early slack and late warning misses use native hammock, then fresh retry without false raise',()=>{
  const j=run();fromSpoor(j);ascendRight(j);j.walk(84.5);j.stand(net,10);
  const a=actor(j);j.up();expect(a.phase).toBe('drying');
  const started=j.p.roomTime;j.until(()=>j.x()<=75.5,80,'left');j.until(()=>j.p.player.onGround&&j.feet()===16,100);
  expect(a.phase).toBe('idle');expect(a.contacted).toEqual([]);expect(a.progress).toBe(0);expect(j.p.hp).toBe(5);
  j.climb(79.5,13);j.climb(83.5,10);fine(j,85.5,10);
  console.log('early hammock return',j.p.roomTime-started);
  expect(j.p.roomTime-started).toBeLessThan(240);
  j.up();j.until(()=>a.phase==='firm',NET_DRY_TICKS+3);
  fine(j,82.5,10);attempt(j,78.5,8);fine(j,76.5,8);
  expect(a.contacted).toEqual([0]);j.until(()=>a.phase==='loosening',NET_FIRM_TICKS);
  expect(a.supports.every(s=>s.active)).toBe(true);
  j.until(()=>a.phase==='idle',NET_LOOSEN_TICKS+2);expect(a.supports.every(s=>!s.active)).toBe(true);
  const late=j.p.roomTime;j.until(()=>j.p.player.onGround&&j.feet()===16,100);
  expect(a.contacted).toEqual([]);expect(a.progress).toBe(0);
  j.climb(79.5,13);j.climb(83.5,10);fine(j,85.5,10);
  console.log('late hammock return',j.p.roomTime-late);
  expect(j.p.roomTime-late).toBeLessThan(240);j.up();expect(a.phase).toBe('drying');
  expect(a.nameVisible(j.p)).toBe(false);expect(j.p.hp).toBe(5);expect(j.writes).toHaveLength(0);
},120000);
test('independent historical Waves archive can enter Net and restore; live no-kit retreat ungated, Spoor strict',()=>{
  const s=slot(waves);s.visited=['v_camp',waves];const j=run(s);fromWaves(j);
  expect(j.s.visited).toContain(net);
  // Actual entry first, then a copied native archive demonstrates independent
  // old Waves proof without inventing an older Spoor visit.
  const resumedSlot=deserialize(serialize(s));resumedSlot.room=net;
  const resumed=run(resumedSlot);resumed.stand(net,28);expect(actor(resumed).phase).toBe('idle');
  expect(resumed.s.flags).toEqual(s.flags);
  j.s.abilities=[];j.s.flags[TUGAI_NET_GATE]=1; // diagnostic ability matrix only after genuine warm entry
  // Actual ordinary return and reentry without any kit; this is not a
  // fabricated archive start and does not require a knot challenge.
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===waves,90);j.tick(20);j.stand(waves,3);
  j.until(()=>j.p.def.id===net,100,'jump');j.until(()=>j.p.player.onGround&&j.feet()===47,100);
  ascendLeft(j);fine(j,55.5,10);j.up();const a=actor(j);
  j.until(()=>a.phase==='firm',NET_DRY_TICKS+3);fine(j,58.5,10);
  attempt(j,63.5,8);fine(j,65.5,8);attempt(j,70.5,6);fine(j,72.5,6);
  attempt(j,77.5,8);fine(j,79.5,8);attempt(j,83.5,10);
  // No optional raise needed to approach either native door; raw flag
  // cannot replace owned Double on the physically cold Spoor seam.
  expect(a.contacted).toEqual([2,1,0]);expect(a.progress).toBe(0);
  descendRight(j);const closed=gate(j,119,23);
  expect(closed.isOpen(j.p)).toBe(false);j.tick(100,'right');j.stand(net,28);
  expect(j.x()).toBeLessThan(119);
  j.s.abilities=['double'];j.tick(40);expect(closed.isOpen(j.p)).toBe(true);
  j.until(()=>j.p.def.id===spoor,140,'right');j.tick(10);j.stand(spoor,11);
  j.until(()=>j.p.def.id===net,160,'left');j.tick(10);j.stand(net,28);
  expect(actor(j).phase).toBe('idle');
},120000);
test('archive rejects bare visited Net/raw Double; strict real seam and gate mutation',()=>{
  const n=getRoom(net)!,sp=getRoom(spoor)!,wa=getRoom(waves)!,wi=getRoom('t_willow')!;
  const old={nest:getRoom('t_nest'),oxbow:getRoom('t_oxbow'),split:getRoom('t_split'),reed:getRoom('t_reed'),basket:getRoom('t_basket')};
  expect(netLinked(n,sp,'spoor')).toBe(true);expect(netLinked(n,wa,'waves')).toBe(true);
  expect(netCrossing(n,wa,'waves','d',44,50)).toBe(true);expect(netCrossing(n,wa,'waves','d',42,50)).toBe(false);
  // The ordinary Gate constructor defaults to h=3, w=1. A gate two rows
  // above the hatch still overlaps it, even with no explicit dimensions.
  expect(netLinked({...n,ents:[...(n.ents??[]),{type:'gate',x:44,y:48}]},wa,'waves')).toBe(false);
  expect(netLinked({...n,ents:[...(n.ents??[]),{type:'gate',x:42,y:48}]},wa,'waves')).toBe(true);
  const s=slot();s.room=net;s.visited=['v_camp',net];s.flags[TUGAI_NET_GATE]=1;
  expect(netCheckpoint(s,n,sp,wa,wi,old)).toBe('v_camp');s.abilities=[];
  expect(netAllows(s,'spoor')).toBe(false);expect(netAllows(s,'waves')).toBe(true);
  expect(netGateProof(n,TUGAI_NET_GATE,s,[119,23],n,sp)).toBe(false);
  const missing={...sp,ents:sp.ents?.filter(e=>!(e.type==='gate'&&e.x===0&&e.y===6))};
  s.abilities=['double'];expect(netGateProof(n,TUGAI_NET_GATE,s,[119,23],n,missing)).toBe(false);
  const j=run(s);expect(j.p.def.id).toBe('v_camp');expect(j.writes).toHaveLength(1);
});
