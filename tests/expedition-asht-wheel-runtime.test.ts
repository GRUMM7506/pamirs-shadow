import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {hasGlyph} from '../src/gfx/font';
import {AshtWheelTrial} from '../src/game/entities/asht-wheel-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {ASHT_WHEEL_LAYOUT as L,ASHT_WHEEL_ROOM,ASHT_WHEEL_GATE} from '../src/world/asht-wheel-route';
import {SHEARS_ROOM,SHEARS_GATE} from '../src/world/shears-route';
import {BROKEN_SPUR_ROOM} from '../src/world/expedition-broken-spur';
import {AXIS_DOCK_TICKS,AXIS_WORDS} from '../src/story/expedition-asht-wheel';
import {ashtWheelCheckpoints,ashtWheelCrossing,ashtWheelGateProof,ashtWheelLinked,wheelAllows} from '../src/story/expedition-asht-wheel-route';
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
function slot():Save{
  const s=newSave();s.room=shears;s.saveId='c_roof';s.visited=['c_roof',shears];
  s.abilities=['wall'];s.flags={'design:west':1,older:1};s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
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
const wheel=ASHT_WHEEL_ROOM,shears=SHEARS_ROOM,spur=BROKEN_SPUR_ROOM;
function actor(j:Run):AshtWheelTrial{
  const e=j.p.ents.find(a=>a instanceof AshtWheelTrial);
  if(!(e instanceof AshtWheelTrial))throw Error('missing wheel '+j.status());
  return e;
}
function gate(j:Run,x:number,y:number):Gate{
  const e=j.p.ents.find(a=>a instanceof Gate&&a.x===x*TILE&&a.y===y*TILE);
  if(!(e instanceof Gate))throw Error('missing gate '+x+'/'+y+' '+j.status());
  return e;
}
function fine(j:Run,target:number,f:number){
  for(let i=0;i<350;i++){
    if(Math.abs(j.x()-target)<.125&&j.p.player.onGround&&j.feet()===f){j.tick(4);return;}
    j.tick(1,...(Math.abs(j.x()-target)<.125?[]:[j.x()<target?'right' as const:'left' as const]));
  }
  throw Error('fine '+target+'/'+f+' '+j.status());
}
function shearsFromStart(j:Run){
  j.stand(shears,14);fine(j,22.5,14);j.climb(25.5,12);j.climb(29.5,11);j.walk(102.5);fine(j,104.5,11);
}
function shearsDown(j:Run){
  fine(j,104.5,11);j.tick(45);j.stand(shears,11);
  for(const f of L.shearsShaft.treads.filter(f=>f!==47)){
    if(f===41)fine(j,108.5,38);if(f===48)fine(j,104.5,44);j.down(shears,f);
  }
}
function shearsUp(j:Run){
  fine(j,104.5,48);j.climb(108.5,47);j.climb(108.5,44);
  for(const f of [41,38,35,32,29,26,23,20,17,14,11]){
    if(f===35)fine(j,104.5,38);if(f===29)fine(j,104.5,32);
    j.climb(f===41||f===38?108.5:104.5,f);
  }
}
function fromShears(j:Run,cold=false){
  shearsFromStart(j);shearsDown(j);fine(j,104.5,48);
  if(cold){
    const g=gate(j,103,50);expect(g.solid.active).toBe(false);
    j.s.flags[ASHT_WHEEL_GATE]='1' as unknown as number;j.tick(2);expect(g.solid.active).toBe(true);expect(g.isOpen(j.p)).toBe(false);
    j.down(shears,50);j.climb(104.5,48);j.s.flags[ASHT_WHEEL_GATE]=1;j.tick(40);
  }
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id===wheel,100);j.tick(20);j.stand(wheel,3);
}
function roofDown(j:Run){fine(j,14.5,3);for(const f of [6,9,12])j.down(wheel,f);}
function roofUp(j:Run){j.walk(14.5);fine(j,14.5,12);for(const f of [9,6,3])j.climb(14.5,f);}
function bottomDown(j:Run){
  j.walk(44.5);fine(j,44.5,12);j.down(wheel,14);
}
function spurUp(j:Run){
  j.walk(78.5);fine(j,78.5,11);j.climb(75.5,9);j.climb(74.5,6);j.climb(74.5,3);
}
function launch(j:Run){
  j.walk(56.5);fine(j,56.5,12);j.tick(2);
  j.until(()=>j.feet()<=8.95,45,'jump');j.until(()=>j.x()>=60.5,45,'right','jump');
  j.until(()=>j.p.player.onGround&&j.feet()===9,100);fine(j,61.5,9);
}
function lockBoard(j:Run){
  const a=actor(j);j.until(()=>a.canPress(j.p),240);j.up();expect(a.phase).toBe('locked');
  j.until(()=>j.x()>=65.5,80,'right');j.until(()=>a.phase==='riding',45);
  console.log('board',j.status(),a.bridgeX/TILE,a.rideDistance,a.phase);
}
function rideReturn(j:Run){
  const a=actor(j);j.until(()=>a.phase==='ready',140);
  console.log('dock',j.status(),a.bridgeX/TILE,a.rideDistance,a.dockRemaining);
  j.until(()=>j.x()>=78.5,70,'right');
  j.until(()=>j.p.player.onGround&&j.feet()===9&&Math.abs(j.p.player.body.vx)<=.72,40);
  console.log('pickup',j.status(),a.phase,a.dockRemaining,a.canTake(j.p));
  j.up();expect(a.phase).toBe('carrying');expect(a.cargoPose).toBe('held');
  j.walk(82.5);j.stand(wheel,9);j.up();expect(a.phase).toBe('settled');expect(a.cargoPose).toBe('rack');
}
function pitRecover(j:Run){
  const t=j.p.roomTime;
  j.until(()=>j.p.player.onGround&&j.feet()===15,100);
  console.log('pit ground',j.p.roomTime-t,j.status());
  // Walk straight to the three-tile recovery lip, then brake once.
  // No repeated target correction on the wide dry catch.
  if(j.x()>65.75)j.until(()=>j.x()<=65.75,100,'left');
  else if(j.x()<65.25)j.until(()=>j.x()>=65.25,100,'right');
  j.tick(8);j.stand(wheel,15);console.log('pit aligned',j.p.roomTime-t,j.status());
  j.climb(65.5,12);console.log('pit lip',j.p.roomTime-t,j.status());
  j.climb(62.5,9);j.stand(wheel,9);console.log('pit bank',j.p.roomTime-t,j.status());
  // The near dry shelf itself is already inside the actual control's
  // 20px grounded reach; don't jog needlessly around the mount.
}
function fromFar(j:Run){
  j.until(()=>j.x()<=76.5,100,'left');j.tick(2);j.tick(1,'down','jump');pitRecover(j);
  j.walk(56.5);j.stand(wheel,12);
}
function downToSpur(j:Run,cold=false){
  bottomDown(j);
  if(cold){
    const g=gate(j,43,16);j.s.flags[ASHT_WHEEL_GATE]='1' as unknown as number;j.tick(2);
    expect(g.solid.active).toBe(true);expect(g.isOpen(j.p)).toBe(false);
    j.down(wheel,16);j.climb(44.5,14);j.s.flags[ASHT_WHEEL_GATE]=true as unknown as number;j.tick(40);
  }
  if(cold){
    const g=gate(j,43,16),q=j.p.player;
    j.tick(2);j.until(()=>j.p.def.id===wheel&&q.bottom>g.y&&q.y<g.y+g.h,50,'down','jump');
    j.s.flags[ASHT_WHEEL_GATE]='1' as unknown as number;g.update(j.p);expect(g.solid.active).toBe(false);
    j.s.flags[ASHT_WHEEL_GATE]=true as unknown as number;
    j.until(()=>j.p.def.id===spur,100,'down','jump');
  }else{
    j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===spur,100);
  }
  j.tick(20);j.stand(spur,3);
}
function spurDown(j:Run){
  fine(j,74.5,3);for(const f of [6,9,11])j.down(spur,f);j.walk(82.5);j.stand(spur,11);
}
function fromSpur(j:Run,cold=false){
  spurUp(j);
  if(cold){
    const g=gate(j,73,0);j.s.flags[ASHT_WHEEL_GATE]='1' as unknown as number;j.tick(2);
    expect(g.solid.active).toBe(true);j.tick(40,'jump');j.tick(20);j.stand(spur,3);
    j.s.flags[ASHT_WHEEL_GATE]=2;j.tick(40);
  }
  j.tick(2);j.until(()=>j.p.def.id===wheel,85,'jump');j.until(()=>j.p.player.onGround&&(j.feet()===12||j.feet()===14),100);
  if(j.feet()===14)j.climb(44.5,12);
}
function toShears(j:Run,cold=false){
  roofUp(j);
  if(cold){
    const g=gate(j,13,0);j.s.flags[ASHT_WHEEL_GATE]='1' as unknown as number;j.tick(2);
    expect(g.solid.active).toBe(true);j.tick(45,'jump');j.tick(20);j.stand(wheel,3);
    j.s.flags[ASHT_WHEEL_GATE]=1;j.tick(40);
  }
  j.tick(2);j.until(()=>j.p.def.id===shears,85,'jump');j.until(()=>j.p.player.onGround&&j.feet()===48,100);
}
function oldSpurSlot(){
  const s=slot();s.room=spur;s.visited=['c_roof',spur];s.abilities=['swim','double'];s.bosses=['dark'];
  s.flags={'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,[ASHT_WHEEL_GATE]:1};return s;
}
function oldSpurAscent(j:Run){
  j.stand(spur,65);
  const hop=()=>{j.tick(38,'jump');j.tick(12);};
  for(const f of [62,59,56,53,50,47]){hop();j.stand(spur,f);}
  j.walk(56.5);j.tick(17,'right','jump');j.tick(33);j.stand(spur,44);
  j.walk(64.5);hop();j.stand(spur,41);j.walk(68.7);j.tick(24,'right','jump');j.tick(28);j.stand(spur,38);
  j.walk(74.5);for(const f of [35,32]){hop();j.stand(spur,f);}
  for(const f of [27,22,17]){j.tick(19,'jump');j.tick(1);j.tick(38,'jump');j.tick(12);j.stand(spur,f);}
  for(const f of [14,11]){hop();j.stand(spur,f);}
  j.walk(82.5);j.stand(spur,11);
}
test('actual old Shears and timed pressure, moving bridge, real pickup/return and reciprocal West-only paths',()=>{
  const j=run();fromShears(j,true);roofDown(j);launch(j);lockBoard(j);rideReturn(j);
  const a=actor(j);expect(a.nameVisible(j.p)).toBe(true);expect(j.p.toast?.text).toBe(AXIS_WORDS.en.done);
  j.up();expect(j.writes).toHaveLength(0);expect(j.s.coins).toBe(71);expect(j.s.flags.a_shears_settled).toBeUndefined();
  fromFar(j);downToSpur(j,true);spurDown(j);
  // Old Shears-root actual Wool branch reached Spur without the historical
  // Dark/Swim/Double upstream. Legal new address restores sheltered bank.
  const saved=deserialize(serialize(j.s));saved.room=spur;
  const restored=run(saved);restored.stand(spur,11);expect(restored.x()).toBe(82.5);expect(restored.writes).toHaveLength(0);
  fromSpur(j,true);expect(actor(j).phase).toBe('cycling');expect(actor(j).cargoPose).toBe('deck');
  toShears(j,true);shearsUp(j);j.walk(43.5);j.stand(shears,11);
  expect(j.s.coins).toBe(71);expect(j.s.flags.a_shears_settled).toBeUndefined();
},120000);
test('actual early/held/late pressure misses, early and late physical fall retry, no false cargo; genuine final return',()=>{
  const j=run();fromShears(j);roofDown(j);launch(j);const a=actor(j);
  j.until(()=>a.direction===-1&&a.bridgeX>=L.bridge.start[0]*TILE+48,220);j.tick(1,'up');
  expect(a.phase).toBe('cycling');expect(j.p.toast?.text).toBe(AXIS_WORDS.en.early);
  j.until(()=>a.windowOpen,160,'up');expect(a.phase).toBe('cycling');
  j.until(()=>a.bridgeX===L.bridge.start[0]*TILE,50,'up');j.up();
  expect(a.phase).toBe('cycling');expect(j.p.toast?.text).toBe(AXIS_WORDS.en.late);
  lockBoard(j);j.until(()=>j.x()>=67.5,100);const early=j.p.roomTime;
  j.tick(2);j.tick(1,'down','jump');pitRecover(j);
  expect(a.phase).toBe('cycling');expect(a.cargoPose).toBe('deck');expect(a.rideDistance).toBe(0);
  console.log('early actual drop recovery',j.p.roomTime-early);
  expect(j.p.roomTime-early).toBeLessThan(240);
  lockBoard(j);j.until(()=>j.x()>=75.3,140);const late=j.p.roomTime;
  j.tick(2);j.tick(1,'down','jump');pitRecover(j);
  expect(a.cargoPose).toBe('deck');expect(a.nameVisible(j.p)).toBe(false);
  j.until(()=>a.phase==='cycling',AXIS_DOCK_TICKS+4);
  console.log('late actual drop recovery',j.p.roomTime-late);
  expect(j.p.roomTime-late).toBeLessThan(240);
  lockBoard(j);rideReturn(j);expect(a.nameVisible(j.p)).toBe(true);
  expect(j.s.coins).toBe(71);expect(j.writes).toHaveLength(0);
},120000);
test('independent lawful old Spur actual ascent→Wheel→Shears no Wall, restores real old safe start with prior Wall gates strict',()=>{
  const j=run(oldSpurSlot());oldSpurAscent(j);fromSpur(j);toShears(j);shearsUp(j);
  expect(j.s.visited).toContain(wheel);expect(j.s.visited).toContain(shears);expect(j.s.abilities).not.toContain('wall');
  const s=deserialize(serialize(j.s));s.room=shears;
  const ret=run(s);ret.stand(shears,14);expect(ret.x()).toBe(20.5);expect(ret.writes).toHaveLength(0);
  expect(gate(ret,13,16).flag).toBe(SHEARS_GATE);expect(gate(ret,13,16).isOpen(ret.p)).toBe(false);
  expect(gate(ret,119,6).isOpen(ret.p)).toBe(false);
  fromShears(ret);roofDown(ret);downToSpur(ret);spurDown(ret);expect(ret.p.hp).toBe(5);
},120000);
test('strict exact new West faces, unrooted visited cycle denied, no raw flag or ability substitutes',()=>{
  const w=getRoom(wheel)!,sh=getRoom(shears)!,sp=getRoom(spur)!,sat=getRoom('a_satchel')!;
  const peers={wheel:w,shears:sh,spur:sp,satchel:sat};
  expect(ashtWheelLinked(w,sh,'shears')).toBe(true);expect(ashtWheelLinked(w,sp,'spur')).toBe(true);
  expect(ashtWheelCrossing(sh,w,'shears','d',104,50)).toBe(true);
  expect(ashtWheelCrossing(w,sp,'spur','d',44,16)).toBe(true);
  expect(ashtWheelCrossing(w,sp,'spur','d',42,16)).toBe(false);
  const s=slot();
  for(const bad of ['1',-1,0,NaN,Infinity,false,undefined]){
    s.flags[ASHT_WHEEL_GATE]=bad as number;expect(wheelAllows(s)).toBe(false);
    expect(ashtWheelGateProof(w,ASHT_WHEEL_GATE,s,[43,16],peers)).toBe(false);
  }
  s.flags[ASHT_WHEEL_GATE]=true as unknown as number;expect(wheelAllows(s)).toBe(true);
  s.visited.push(wheel);expect(ashtWheelCheckpoints(s,peers)[wheel]).toEqual(L.start);
  const missing={...sp,ents:sp.ents?.filter(e=>!(e.type==='gate'&&e.x===73&&e.y===0))};
  expect(ashtWheelLinked(w,missing,'spur')).toBe(false);
  // A historically valid old Spur save did not require an explicit
  // visited list. Preserve that original stand, without using it as a
  // fabricated root for a new Wheel address.
  const legacy=oldSpurSlot();legacy.visited=['c_roof'];
  const old=run(legacy);old.stand(spur,65);expect(old.x()).toBe(45.5);expect(old.writes).toHaveLength(0);
  const forged=slot();forged.room=wheel;forged.visited=['c_roof',wheel,shears,spur];forged.abilities=[];
  expect(ashtWheelCheckpoints(forged,peers)[wheel]).toBeUndefined();
  const fallback=run(forged);expect(fallback.p.def.id).toBe('c_roof');expect(fallback.writes).toHaveLength(1);
  for(const words of Object.values(AXIS_WORDS))for(const line of Object.values(words))
    for(const ch of line.replace(/ /g,''))expect(hasGlyph(ch),ch).toBe(true);
},120000);

test('actual automatic unbraced bridge ride reaches far shelf but cannot take or return the cargo',()=>{
  const j=run();fromShears(j);roofDown(j);launch(j);const a=actor(j);
  // No Up input. The same moving support can be ridden as a normal
  // platform, but the shearer's strapped pole remains on board.
  j.until(()=>a.phase==='cycling'&&a.direction===-1&&a.bridgeX<=L.bridge.start[0]*TILE+18,240);
  j.until(()=>j.x()>=65.5,85,'right');j.until(()=>j.p.player.onGround&&j.feet()===9,30);
  j.until(()=>a.bridgeX>=72*TILE&&a.direction===1,140);
  j.until(()=>j.x()>=78.5,100,'right');j.until(()=>j.p.player.onGround&&j.feet()===9&&Math.abs(j.p.player.body.vx)<=.72,40);
  console.log('unbraced far shelf',j.status(),a.bridgeX/TILE,a.phase,a.rideDistance);
  expect(a.phase).toBe('cycling');expect(a.rideDistance).toBe(0);expect(a.canTake(j.p)).toBe(false);
  j.up();expect(a.cargoPose).toBe('deck');j.walk(82.5);j.stand(wheel,9);j.up();
  expect(a.nameVisible(j.p)).toBe(false);expect(j.writes).toHaveLength(0);expect(j.s.coins).toBe(71);
},120000);
