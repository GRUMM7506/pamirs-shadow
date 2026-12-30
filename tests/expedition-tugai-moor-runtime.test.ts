import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {previewOpenings} from '../src/world/preview-passages';
import {hasGlyph} from '../src/gfx/font';
import {MoorFare} from '../src/game/entities/tugai-moor-fare';
import {TugaiMoorTrial} from '../src/game/entities/tugai-moor-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {TUGAI_NET_ROOM} from '../src/world/net-route';
import {TUGAI_COTTON_ROOM} from '../src/world/cotton-route';
import {TUGAI_MOOR_LAYOUT as L,TUGAI_MOOR_ROOM,TUGAI_MOOR_GATE,MOOR_FARE_GATE} from '../src/world/moor-route';
import {SPOOR_ROOM} from '../src/world/spoor-route';
import {COTTON_PASS} from '../src/story/expedition-tugai-cotton-route';
import {MOOR_FARE_ARM_TICKS,MOOR_SETTLE_TICKS,MOOR_WORDS} from '../src/story/expedition-tugai-moor';
import {moorCheckpoint,moorCrossing,moorGateProof,moorLinked} from '../src/story/expedition-tugai-moor-route';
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
function slot(knownReceipt=false):Save{
  const s=newSave();s.room=cotton;s.saveId='v_camp';
  s.visited=['v_camp','t_willow',SPOOR_ROOM,TUGAI_NET_ROOM,cotton];
  s.abilities=['double'];s.flags={older:1,...(knownReceipt?{[COTTON_PASS]:1}:{})};s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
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
const cotton=TUGAI_COTTON_ROOM,moor=TUGAI_MOOR_ROOM;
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
function actor(j:Run):TugaiMoorTrial{
  const e=j.p.ents.find(a=>a instanceof TugaiMoorTrial);
  if(!(e instanceof TugaiMoorTrial))throw Error('missing Moor actor '+j.status());
  return e;
}
function fare(j:Run):MoorFare{
  const e=j.p.ents.find(a=>a instanceof MoorFare);
  if(!(e instanceof MoorFare))throw Error('missing fare '+j.status());
  return e;
}
function cottonJunction(j:Run){
  j.stand(cotton,11);j.until(()=>j.x()<=6.5,450,'left');j.until(()=>j.p.player.onGround&&j.feet()===22,90);
  j.walk(3.875);fine(j,3.875,22);j.stand(cotton,22);
}
function freeMoor(j:Run){
  cottonJunction(j);j.down(cotton,25);j.down(cotton,28);
  j.until(()=>j.p.def.id===moor,130,'left');j.tick(10);j.stand(moor,45);
}
function launch(j:Run){
  j.walk(46.5);fine(j,46.5,45);j.tick(2);
  j.until(()=>j.feet()<=41.95,35,'jump');j.until(()=>j.x()<=44.5,50,'left','jump');j.tick(15);j.stand(moor,42);
  fine(j,44.5,42);j.climb(41.5,39);fine(j,41.5,39);
}
function board(j:Run){
  const a=actor(j);expect(a.phase).toBe('idle');j.up();expect(a.phase).toBe('ready');
  j.until(()=>j.x()<=39.5,80,'left');j.until(()=>a.phase==='drifting',30);
  expect(a.rideDistance).toBeGreaterThanOrEqual(0);
}
function pile(j:Run){
  const a=actor(j);j.until(()=>a.carriageX===L.carriage.end[0]*TILE,180);
  console.log('rope end',j.status(),a.rideDistance,a.boatX/TILE,a.phase,j.p.roomTime);
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.player.onGround&&j.feet()===42,90);j.stand(moor,42);
  console.log('pile',j.status(),a.pileWitness,a.boatX/TILE,a.phase,j.p.roomTime);
}
function localCatch(j:Run){
  const a=actor(j);expect(a.phase).toBe('idle');expect(a.pileWitness).toBe(true);
  j.up();expect(a.phase).toBe('drifting');j.until(()=>a.catchable(j.p),230);j.up();expect(a.phase).toBe('caught');
}
function fromPileToFree(j:Run){
  // Ordinary lower shore route, not an artificial boat travel unlock.
  j.until(()=>j.x()>=34.5,100,'right');j.until(()=>j.p.player.onGround&&j.feet()===46&&j.p.player.inWater,90);
  j.until(()=>j.x()>=41.5,120,'right');j.climb(46.5,45);j.stand(moor,45);
  j.until(()=>j.p.def.id===cotton,140,'right');j.tick(10);j.stand(cotton,28);
}
test('true old Cotton free entrance, actual cable and genuine receipt mooring, ordinary free return and no repeat',()=>{
  const j=run(slot(true));freeMoor(j);launch(j);board(j);pile(j);
  const a=actor(j);expect(a.pileWitness).toBe(true);expect(a.rideDistance).toBe(176);
  j.until(()=>a.catchable(j.p),160);
  console.log('catch',j.status(),a.boatX/TILE,a.rideDistance);
  j.up();expect(a.phase).toBe('caught');j.until(()=>a.phase==='moored',180,'up');
  expect(a.progress).toBe(1);expect(a.boatX/TILE).toBe(23.5);expect(a.receiptRead(j.p)).toBe(true);
  expect(j.p.toast?.text).toBe(MOOR_WORDS.en.receipt);j.up();
  expect(j.s.coins).toBe(71);expect(j.s.flags).toEqual({older:1,[COTTON_PASS]:1});expect(j.writes).toHaveLength(0);
  fromPileToFree(j);
  j.until(()=>j.p.def.id===moor,140,'left');j.tick(10);j.stand(moor,45);
  expect(actor(j).phase).toBe('idle');expect(actor(j).rideDistance).toBe(0);expect(actor(j).nameVisible(j.p)).toBe(false);
  expect(j.s.flags[COTTON_PASS]).toBe(1);expect(j.s.coins).toBe(71);expect(j.writes).toHaveLength(0);
},120000);
test('actual early drop cannot fake pile proof, then true carry, held/late miss, local retry and interrupted hold, plain mooring',()=>{
  const j=run();freeMoor(j);launch(j);board(j);
  const a=actor(j),q=j.p.player;
  j.until(()=>j.x()<=34.5,130);expect(a.rideDistance).toBeLessThan(6*TILE);
  j.tick(2);j.tick(1,'down','jump');j.until(()=>q.onGround&&j.feet()===46&&q.inWater,100);
  expect(a.pileWitness).toBe(false);const recover=j.p.roomTime;
  j.until(()=>j.x()>=41.5,100,'right');j.climb(46.5,45);j.stand(moor,45);
  launch(j);j.until(()=>a.phase==='idle',240);expect(j.p.hp).toBe(5);expect(j.p.player.air).toBe(600);
  console.log('early rope retreat',j.p.roomTime-recover);
  board(j);pile(j);expect(a.pileWitness).toBe(true);
  expect(a.catchable(j.p)).toBe(false);j.tick(1,'up');expect(j.p.toast?.text).toBe(MOOR_WORDS.en.early);
  j.until(()=>a.catchable(j.p),130,'up');expect(a.phase).toBe('drifting');
  j.until(()=>a.boatX/TILE>23.25,130,'up');j.tick(1);j.tick(1,'up');
  expect(a.phase).toBe('drifting');expect(j.p.toast?.text).toBe(MOOR_WORDS.en.late);
  j.until(()=>a.phase==='returning',40);const west=a.boatX,start=j.p.roomTime;
  j.tick(8);expect(a.boatX).toBeLessThan(west);
  j.until(()=>a.phase==='idle',150);console.log('boat safety return',j.p.roomTime-start);
  expect(a.pileWitness).toBe(true);expect(a.nameVisible(j.p)).toBe(false);
  localCatch(j);j.tick(12,'up');expect(a.phase).toBe('holding');j.tick(1);expect(a.phase).toBe('returning');
  j.until(()=>a.phase==='idle',150);expect(a.progress).toBe(0);expect(a.pileWitness).toBe(true);
  localCatch(j);j.until(()=>a.phase==='moored',MOOR_SETTLE_TICKS+150,'up');
  expect(a.receiptRead(j.p)).toBe(false);expect(j.p.toast?.text).toBe(MOOR_WORDS.en.plain);
  expect(j.s.flags).toEqual({older:1});expect(j.s.coins).toBe(71);expect(j.writes).toHaveLength(0);
},120000);
test('actual fare cancel/expiry/raw proof/wallet denial, paid exact six only after successful arrival and atomic old flag save',()=>{
  const s=slot(true);s.flags.fj_rare_isk=2;s.flags[MOOR_FARE_GATE]=1;
  const j=run(s);cottonJunction(j);j.walk(2.5);j.stand(cotton,22);
  const f=fare(j),g=gate(j,0,19);expect(g.solid.active).toBe(true);expect(gateOpen(j.p,MOOR_FARE_GATE)).toBe(false);
  // Both distinct real openings retain their own preview flag. Closed
  // paid aperture cannot borrow the free Double gate's authority.
  const routes=previewOpenings(getRoom(cotton)!,getRoom(moor)!,-1,1);
  expect(routes.some(r=>r.gates.includes(MOOR_FARE_GATE))).toBe(true);
  expect(routes.some(r=>r.gates.includes(TUGAI_MOOR_GATE)&&!r.gates.includes(MOOR_FARE_GATE))).toBe(true);
  j.s.abilities=[];j.up();expect(f.armed).toBe(false);expect(g.solid.active).toBe(true);
  j.s.abilities=['double'];j.s.coins=5;j.up();expect(f.armed).toBe(false);expect(j.s.coins).toBe(5);
  j.s.coins=71;j.up();expect(f.armed).toBe(true);expect(j.s.coins).toBe(71);
  j.tick(40);expect(g.solid.active).toBe(false);expect(gateOpen(j.p,MOOR_FARE_GATE)).toBe(true);
  j.up();expect(f.armed).toBe(false);expect(g.solid.active).toBe(true);expect(j.s.coins).toBe(71);
  j.up();j.tick(MOOR_FARE_ARM_TICKS+5,'up');expect(f.armed).toBe(false);expect(g.solid.active).toBe(true);
  j.tick(45,'left');j.stand(cotton,22);expect(j.p.def.id).toBe(cotton);expect(j.s.coins).toBe(71);
  j.walk(2.5);j.stand(cotton,22);j.up();expect(f.armed).toBe(true);j.tick(35);
  j.until(()=>j.p.def.id===moor,130,'left');expect(j.s.coins).toBe(65);expect(j.writes).toHaveLength(1);
  expect(j.writes[0]?.coins).toBe(65);expect(j.writes[0]?.flags.fj_rare_isk).toBe(0);
  expect(j.writes[0]?.flags[COTTON_PASS]).toBe(1);
  const arrival=gate(j,59,36);expect(arrival.solid.active).toBe(false);
  j.tick(30,'right');expect(j.p.def.id).toBe(moor);j.walk(53.5);j.stand(moor,39);expect(arrival.solid.active).toBe(true);
  j.walk(52.5);fine(j,52.5,39);j.down(moor,42);j.down(moor,45);
  j.until(()=>j.p.def.id===cotton,130,'right');j.tick(10);j.stand(cotton,28);
  expect(j.s.coins).toBe(65);expect(j.writes).toHaveLength(1);expect(j.s.flags[COTTON_PASS]).toBe(1);
},120000);
test('strict actual free gate, authored fare direction/link, valid old Cotton-root archive and malformed fallback',()=>{
  const m=getRoom(moor)!,c=getRoom(cotton)!,n=getRoom(TUGAI_NET_ROOM)!,sp=getRoom(SPOOR_ROOM)!,w=getRoom('t_waves')!,wi=getRoom('t_willow')!;
  const old={nest:getRoom('t_nest'),oxbow:getRoom('t_oxbow'),split:getRoom('t_split'),reed:getRoom('t_reed'),basket:getRoom('t_basket')};
  expect(moorLinked(m,c)).toBe(true);expect(moorLinked(m,c,'fare')).toBe(true);
  expect(moorCrossing(c,m,'l',0,25)).toBe('free');expect(moorCrossing(c,m,'l',0,20)).toBe('fare');
  expect(moorCrossing(m,c,'r',59,37)).toBeUndefined();expect(moorCrossing(m,c,'r',59,42)).toBe('free');
  const s=slot();s.room=moor;s.visited.push(moor);expect(moorCheckpoint(s,m,c,n,sp,w,wi,old)).toBe(moor);
  const missing={...c,ents:c.ents?.filter(e=>!(e.type==='gate'&&e.x===0&&e.y===23))};
  expect(moorLinked(m,missing)).toBe(false);expect(moorGateProof(m,TUGAI_MOOR_GATE,s,[59,40],m,missing)).toBe(false);
  const valid=run(s);valid.stand(moor,45);expect(actor(valid).phase).toBe('idle');expect(valid.writes).toHaveLength(0);
  // Actual warm loaded room before a diagnostic isolated ability removal:
  // no raw flag or old cotton receipt can open the actual free return gate.
  valid.s.abilities=[];valid.s.flags[TUGAI_MOOR_GATE]=1;valid.tick(40);
  expect(gate(valid,59,40).isOpen(valid.p)).toBe(false);valid.tick(100,'right');valid.stand(moor,45);expect(valid.x()).toBeLessThan(59);
  const bad=slot();bad.room=moor;bad.visited=['v_camp',moor];bad.abilities=[];bad.flags[MOOR_FARE_GATE]=1;
  const fallback=run(bad);expect(fallback.p.def.id).toBe('v_camp');expect(fallback.writes).toHaveLength(1);
  for(const words of Object.values(MOOR_WORDS))for(const line of Object.values(words))
    for(const ch of line.replace('{up}','').replace(/ /g,''))expect(hasGlyph(ch),ch).toBe(true);
},120000);
