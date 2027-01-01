import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { newSave,deserialize,serialize } from '../src/game/save';
import { Lever } from '../src/game/entities/mech';
import { MillHoist,MillBalance } from '../src/game/entities/mill';
import { CoinCache } from '../src/game/entities/items';
import { EXPEDITION } from '../src/world/expedition';
import { MILL_STORE_ROOM,makeMillStore } from '../src/world/expedition-mill-store';
import { MILL_SLUICE_ROOM,MILL_SLUICE_LAYOUT,makeMillSluice } from '../src/world/expedition-mill-sluice';
import { MILL_COUNTERWEIGHT_ROOM,MILL_COUNTERWEIGHT_LAYOUT as a,MILL_COUNTERWEIGHT_PURSE,MILL_COUNTERWEIGHT_CLUTCH,makeMillCounterweight } from '../src/world/expedition-mill-counterweight';
import { validateWorld } from '../src/world/validator';
import { previewPassages } from '../src/world/preview-passages';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { VARZOB } from '../src/world/rooms/varzob';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

const room=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
const sluice=room(MILL_SLUICE_ROOM),shaft=room(MILL_COUNTERWEIGHT_ROOM);

function fixture(save=newSave(),origin=MILL_SLUICE_ROOM,px=19.5,floor=39){
  const input=new Input(), settings={shake:false,vibrate:false,lang:'ru'};
  const game={input,settings,fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(origin,{x:px*TILE-p.player.body.w/2,y:floor*TILE-p.player.body.h});
  const tick=(frames:number,...actions:Action[])=>{
    for(let i=0;i<frames;i++){input.feed(mask(...actions));p.update();}
  };
  const x=()=>p.player.cx/TILE,f=()=>p.player.bottom/TILE;
  const stand=(feet:number)=>expect([f(),p.player.onGround,p.player.inWater],x()+'/'+p.def.id).toEqual([feet,true,false]);
  const walk=(to:number,tol=.4)=>{
    for(let i=0;i<145;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(64,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(9);
    }
    throw Error('walk '+to+' from '+x()+'/'+f());
  };
  const up=()=>{tick(32,'jump');tick(15);};
  const drop=()=>{tick(1,'down','jump');tick(25);};
  const until=(done:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!done();i++)tick(1,...keys);
    expect(done(),p.def.id+' x='+x()+' f='+f()+' vy='+p.player.body.vy).toBe(true);
  };
  return {tick,stand,walk,up,drop,until,save,p,x,f,recorded};
}
type F=ReturnType<typeof fixture>;
const balance=(j:F)=>j.p.ents.find(e=>e instanceof MillBalance)!;
function enter(j:F){
  const service=j.p.ents.find(e=>e instanceof MillHoist)!;
  j.tick(8);j.stand(39);j.walk(14.5);
  j.until(()=>j.p.player.bottom===service.y&&j.p.player.onGround,400);
  j.until(()=>j.f()<5.55&&j.p.player.onGround,220);
  j.up();j.stand(3);
  j.up();expect(j.p.def.id).toBe(MILL_COUNTERWEIGHT_ROOM);
  j.stand(64);
}
function cageTo(j:F,to:number){
  j.tick(1,'up');j.until(()=>balance(j).y===to*TILE&&j.p.player.onGround,200);j.stand(to);
}
function strikeDown(j:F){
  j.walk(51.5);
  j.tick(15,'jump');
  j.until(()=>j.p.player.body.vy>0&&j.f()>=9.05&&!j.p.player.onGround,35);
  j.tick(13,'down','attack');j.tick(38);
}

test('093 atlas mask, ungated d105/d108 and d107/d109, and no fake reward',()=>{
  const {map,ents}=parseRoom(shaft),holes=[];
  expect(checkRoomShape(shaft)).toEqual([]);
  expect([shaft.x,shaft.y,shaft.w,shaft.h,shaft.footprint]).toEqual([-2,-18,2,4,['01','01','11','01']]);
  expect(MILL_SLUICE_LAYOUT.counterweightRoof).toEqual([13,16,0]);
  expect(previewPassages(sluice,shaft,0,-1)).toEqual([[],[],[]]);
  expect(previewPassages(shaft,sluice,1,4)).toEqual([[],[],[]]);
  for(const b of boundaries(shaft))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
  }
  expect(holes.sort()).toEqual([...([43,44,45,46].map(x=>[x,67])),...[6,7,8,9,10].map(y=>[59,y])].sort());
  for(const y of [6,7,8,9,10])expect(makeMillCounterweight().rows[y]?.[59]).toBe('#');
  const cache=ents.find(e=>e.type==='coins')!,old=VARZOB.find(r=>r.id===shaft.id)!.ents!.find(e=>e.type==='coins')!;
  expect(cache).toMatchObject({key:'coins:'+shaft.id+':'+old.x+','+old.y,amount:45,purse:true});
  expect([map.get(cache.x,cache.y-1),map.get(cache.x,cache.y),map.get(cache.x,cache.y+1)]).toEqual([T.FAKE,T.FAKE,T.SOLID]);
  expect(ents.filter(e=>e.type==='lever')).toEqual([{type:'lever',x:a.lever[0],y:a.lever[1],flag:MILL_COUNTERWEIGHT_CLUTCH,millPogo:true}]);
  expect(ents.some(e=>['save','shrine','secret','gate','millCargo'].includes(e.type))).toBe(false);
});

test('093 Play/Input crosses both directions without abilities, including an intentional manually called cage return',()=>{
  const j=fixture();enter(j);
  const car=balance(j);
  j.walk(41.5);j.tick(40);
  expect([car.y,car.target,j.f()]).toEqual([64*TILE,64*TILE,64]);
  cageTo(j,11);
  j.walk(50);j.stand(11);
  strikeDown(j);expect(j.save.flags.mill_clutch).toBeUndefined();
  j.walk(41.5);cageTo(j,64);
  j.walk(44.3);j.drop();j.until(()=>j.p.player.onGround,65);
  expect(j.p.def.id).toBe(MILL_SLUICE_ROOM);j.stand(3);
  j.drop();j.until(()=>j.f()===39&&j.p.player.onGround,420);j.stand(39);
  expect(j.p.hp).toBe(5);expect(j.save.abilities).toEqual([]);
  expect(j.save.coins).toBe(0);expect(j.save.flags['qi:mill_flour']).toBeUndefined();
});

test('093 actual top Pogo sets and persists just mill_clutch; sideways and repeated hits do not pay',()=>{
  const s=newSave();s.abilities=['double','pogo'];s.coins=11;
  const j=fixture(s);enter(j);j.walk(41.5);cageTo(j,11);
  const lever=j.p.ents.find(e=>e instanceof Lever)!;
  j.walk(50.35);j.tick(1,'right');j.tick(1,'attack');j.tick(32);
  expect(j.save.flags.mill_clutch).toBeUndefined();
  expect(lever.on).toBe(false);
  strikeDown(j);
  expect(lever.on).toBe(true);expect(j.save.flags.mill_clutch).toBe(1);
  const writes=j.recorded.filter(raw=>deserialize(raw).flags.mill_clutch>0).length;
  expect(writes).toBe(1);
  strikeDown(j);expect(j.recorded.filter(raw=>deserialize(raw).flags.mill_clutch>0)).toHaveLength(writes);
  expect(j.save.coins).toBe(11);expect(j.save.flags.mill_brake).toBeUndefined();
  expect(j.save.flags['qi:mill_flour']).toBeUndefined();expect(j.save.flags.mill_return).toBeUndefined();
  for(let i=0;i<120&&j.p.def.id===MILL_COUNTERWEIGHT_ROOM;i++)j.tick(1,'right');
  expect(j.p.def.id).toBe('v_mill_drive');
  const old=deserialize(j.recorded.at(-1)!);
  const reload=fixture(old);reload.p.loadRoom(MILL_COUNTERWEIGHT_ROOM,'save');reload.tick(10);reload.stand(64);
  expect(reload.p.ents.find(e=>e instanceof Lever)?.on).toBe(true);
});

test('093 optional scale recess has a deliberate paid trip, dry missed-cage return and legacy atomic +45',()=>{
  const s=newSave();s.abilities=['double'];const j=fixture(s);
  enter(j);j.walk(38.8);
  j.tick(1,'up');j.until(()=>j.f()<43.8&&j.p.player.onGround,100);
  j.tick(25,'left');j.tick(24);
  j.walk(21);j.stand(44);
  expect(j.p.fakeAlpha).toBe(1);
  expect(s.coins).toBe(0);
  j.walk(17.5);j.stand(44);
  expect(s.coins).toBe(45);expect(j.p.fakeAlpha).toBeLessThan(.9);
  expect(deserialize(j.recorded.at(-1)!).collected).toContain(MILL_COUNTERWEIGHT_PURSE);
  j.tick(145,'right');j.tick(80);
  expect(j.p.hp).toBe(5);j.stand(64);
  expect(balance(j).y).toBe(11*TILE);
  j.walk(37.4);j.tick(1,'up');j.until(()=>balance(j).y===64*TILE,185);
  expect(j.save.flags.mill_clutch).toBeUndefined();
  j.p.loadRoom(MILL_COUNTERWEIGHT_ROOM,'save');
  expect(j.p.ents.some(e=>e instanceof CoinCache)).toBe(false);
  expect(s.coins).toBe(45);
});

test('093 stale address without actual Double falls back safely to Store and retains clutch, cargo and money',()=>{
  const s=newSave();s.room=MILL_COUNTERWEIGHT_ROOM;s.saveId='old';s.coins=99;
  s.flags.mill_clutch=1;s.flags['qi:mill_flour']=1;s.flags['ab:double']=1;
  const j=fixture(s);j.p.loadRoom(s.room,'save');j.tick(8);
  expect([j.p.def.id,s.room,s.saveId,s.coins]).toEqual([MILL_STORE_ROOM,MILL_STORE_ROOM,'',99]);j.stand(32);
  expect(s.flags.mill_clutch).toBe(1);expect(s.flags['qi:mill_flour']).toBe(1);expect(s.abilities).toEqual([]);
});

test('093 regional validator requires real Pogo while the physically reachable room and return do not',()=>{
  // The isolated fixture contains only Pass → Store → Sluice → Shaft.
  // Build the Store with Sluice open but its now-installed Flume mouth
  // sealed, and Sluice without the later outside branch; otherwise the
  // fixture introduces a genuine passage into an omitted room.
  const pass=room('v_pass'),store=makeMillStore(true,false),isolatedSluice=makeMillSluice(true);
  for(const pogo of [false,true]){
    const local={...pass,rows:pass.rows.map((row,y)=>y===33?'#'.repeat(row.length):'#'+row.slice(1,-1)+'#'),
      ents:[...pass.ents!.filter(e=>e.type!=='gate'),{type:'start',x:42,y:10},
        {type:'shrine',x:40,y:10,ability:'double'},...(pogo?[{type:'shrine',x:38,y:10,ability:'pogo'}]:[])]};
    const rep=validateWorld([local,store,isolatedSluice,makeMillCounterweight()],{start:pass.id,final:shaft.id});
    expect(rep.reachableRooms).toBe(4);expect(rep.warnings).toEqual([]);
    expect(rep.errors).toEqual(pogo?[]:['Ключ недостижим: flag:mill_clutch в v_mill_counterweight']);
    expect(rep.order.includes('flag:mill_clutch (v_mill_counterweight)')).toBe(pogo);
  }
});
