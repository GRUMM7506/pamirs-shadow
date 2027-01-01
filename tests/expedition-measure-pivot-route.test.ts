import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { MarketMeasure } from '../src/game/entities/market-measure';
import { Gate } from '../src/game/entities/mech';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { EXPEDITION } from '../src/world/expedition';
import { boundaries,checkRoomShape,parseRoom,type RoomDef } from '../src/world/room';
import { validateWorld } from '../src/world/validator';
import { previewOpenings } from '../src/world/preview-passages';
import { MEASURE_WORKSHOP_ROOM as WORKSHOP, MEASURE_WORKSHOP_SIDESTEPS } from '../src/world/expedition-measure-workshop';
import {RUINS_COIN_ROOM,RUINS_COIN_LAYOUT as COIN,RUINS_COIN_ENTRY_GATE} from '../src/world/coin-route';
import { MEASURE_PIVOT_GATE,MEASURE_PIVOT_PIN,makeMeasurePivot } from '../src/world/expedition-measure-pivot';
import { MEASURE as M, MEASURE_PIVOT as PIVOT } from '../src/world/market-measure';
import { THRESHOLD } from '../src/world/panjakent-threshold';
import { SOGD_DAYLIGHT as DAYLIGHT, SOGD_RAIL, SOGD_SHUTTERS } from '../src/world/sogd-shutters';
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
const workshop=EXPEDITION.find(r=>r.id===WORKSHOP)!;
const pivot=EXPEDITION.find(r=>r.id===PIVOT)!;

function fixture(save=newSave(),room=DAYLIGHT,px=7.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE;
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp;
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,until,recorded,status};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=400){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function roughWalk(j:Walker,target:number,n=800){
  const dir=j.x()<target?'right':'left';
  const done=()=>dir==='right'?j.x()>=target:j.x()<=target;
  let stalled=0;
  for(let i=0;i<n&&!done();i++){
    if(stalled>=5&&j.p.player.onGround){
      j.tick(17,dir,'jump');j.tick(8,dir);stalled=0;
    }else{
      const x=j.x();
      j.tick(1,dir);
      stalled=j.p.player.onGround&&Math.abs(x-j.x())<.03?stalled+1:0;
    }
  }
  expect(done(),j.status()).toBe(true);
}
function goodSave(){
  const s=newSave();
  s.abilities.push('swim');
  s.flags['boss:nahang']=1;
  s.flags[THRESHOLD.witnessed]=1;
  s.flags['temple:open']=1;
  s.flags[SOGD_RAIL]=1;
  s.flags[SOGD_SHUTTERS]=1;
  return s;
}
const gate=(j:Walker)=>j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===MEASURE_PIVOT_GATE);


const acted=(j:Walker)=>j.p.ents.find((e):e is MarketMeasure=>e instanceof MarketMeasure&&e.part==='pin')!;

function ascendLeft(j:Walker){
  walk(j,3.75);
  j.tick(12);
  expect(foot(j),j.status()).toBe(26);
  for(const f of [23,20,17,14,11]){
    j.tick(20,'jump');j.tick(25);
    expect(foot(j),j.status()).toBe(f);
  }
}
function descendLeft(j:Walker){
  walk(j,3.65);j.tick(12);
  expect(foot(j),j.status()).toBe(11);
  for(const f of [14,17,20,23,26]){
    j.tick(2);
    j.until(()=>foot(j)===f,65,'down');
  }
}
const use=(j:Walker)=>{j.tick(11);j.tick(1,'up');j.tick(1);};

test('105 original independent readings and pin stay exact; live Coin aperture is distinct and hidden',()=>{
  expect(checkRoomShape(pivot)).toEqual([]);
  expect([pivot.x,pivot.y,pivot.footprint]).toEqual([-32,0,['10','11','10']]);
  const coin=EXPEDITION.find(r=>r.id===RUINS_COIN_ROOM)!;
  expect(coin.secret).toBe(true);
  const [px,pt,pb]=COIN.pivot,[ex,et,eb]=COIN.east;
  expect(pivot.ents?.filter(e=>e.type==='gate'&&e.flag===RUINS_COIN_ENTRY_GATE)).toEqual([{type:'gate',x:px,y:pt,w:1,h:pb-pt+1,flag:RUINS_COIN_ENTRY_GATE,style:'stone'}]);
  expect(coin.ents?.filter(e=>e.type==='gate'&&e.flag===RUINS_COIN_ENTRY_GATE)).toEqual([{type:'gate',x:ex,y:et,w:1,h:eb-et+1,flag:RUINS_COIN_ENTRY_GATE,style:'stone'}]);
  expect(previewOpenings(pivot,coin,-1,0)).toEqual([]);
  expect(previewOpenings(coin,pivot,2,1).map(o=>o.gates)).toEqual(Array(4).fill([RUINS_COIN_ENTRY_GATE]));
  const historical=makeMeasurePivot(),old=parseRoom(historical);
  for(const b of boundaries(historical))for(let i=0;i<b.length;i++){const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(old.map.get(x,y),`old ${x},${y}`).toBe(x===59&&y>=23&&y<=27?T.EMPTY:T.SOLID);
  }
  for(const openings of [previewOpenings(workshop,pivot,-1,0),previewOpenings(pivot,workshop,2,1)]){
    expect(openings.length).toBeGreaterThan(0);
    expect(openings.map(o=>o.gates)).toEqual(openings.map(()=>[MEASURE_PIVOT_GATE]));
  }
  const {map,ents}=parseRoom(pivot);
  for(const b of boundaries(pivot)) for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),`${x},${y}`).toBe(x===59&&y>=23&&y<=27||x===px&&y>=pt&&y<=pb?T.EMPTY:T.SOLID);
  }
  const {x,y}=MEASURE_PIVOT_PIN;
  expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.filter(e=>e.flag!==RUINS_COIN_ENTRY_GATE)).toEqual(old.ents);
  expect(ents.filter(e=>e.type==='marketMeasure')).toEqual([{type:'marketMeasure',x,y,part:'pin'}]);
  expect(ents.some(e=>['save','coins','secret','enemy','shrine'].includes(e.type))).toBe(false);
  const workshopMap=parseRoom(workshop).map;
  for(const [l,r,f] of MEASURE_WORKSHOP_SIDESTEPS){
    for(let a=l;a<=r;a++)expect(workshopMap.get(a,f)).toBe(T.ONEWAY);
  }
});

test.each([[false,false],[true,false],[false,true]])('real grilles remain closed with only readings %s/%s', (left,right)=>{
  const s=goodSave();s.flags[M.quest]=1;
  if(left)s.flags[M.left]=1;
  if(right)s.flags[M.right]=1;
  for(const [room,x,y,dir] of [[WORKSHOP,2.8,10.375,'left'],[PIVOT,57,27.375,'right']] as const){
    const j=fixture(s,room,x,y,false);j.tick(55,dir);
    expect(gate(j)?.solid.active).toBe(true);
    expect(j.p.def.id).toBe(room);
  }
});

test('both valid observations let a hero enter and return without Pogo or getting stuck below',()=>{
  const s=goodSave();s.flags[M.quest]=1;s.flags[M.left]=1;s.flags[M.right]=1;s.flags['ab:pogo']=1;
  const j=fixture(s,WORKSHOP);
  ascendLeft(j);j.until(()=>j.p.def.id===PIVOT,120,'left');
  expect(foot(j),j.status()).toBe(28);
  walk(j,13.75);j.tick(10);
  expect(foot(j),j.status()).toBe(44);
  const hit=vi.spyOn(acted(j),'onHit');
  j.tick(14,'jump');j.tick(22,'down','attack');
  expect(hit.mock.calls.every(([, , , kind])=>kind!=='pogo')).toBe(true);
  expect(s.flags[M.pin]).toBeUndefined();
  roughWalk(j,57);j.until(()=>j.p.def.id===WORKSHOP,100,'right');
  descendLeft(j);
  expect([j.p.hp,s.deaths,s.abilities,s.flags[M.pin]]).toEqual([5,0,['swim'],undefined]);
});

test('actual level route hits only from above, persists the repair, and returns for repeat weighing',()=>{
  const s=goodSave();s.flags[M.quest]=1;s.abilities.push('pogo');
  const j=fixture(s,WORKSHOP);
  walk(j,21.5);use(j);walk(j,7.5);use(j);
  expect([s.flags[M.left],s.flags[M.right],s.flags[M.pin]]).toEqual([1,1,undefined]);
  ascendLeft(j);j.until(()=>j.p.def.id===PIVOT,120,'left');
  walk(j,15.9);j.tick(6);
  const hit=vi.spyOn(acted(j),'onHit');
  walk(j,15.15);j.tick(15);
  expect(foot(j),j.status()).toBe(44);
  j.tick(1,'attack');j.tick(26);
  expect(hit.mock.calls.some(([, , , kind])=>kind==='melee'),j.status()).toBe(true);
  expect(s.flags[M.pin]).toBeUndefined();
  walk(j,13.75);j.tick(10);
  // A premature slash never reaches the low mount; the safe floor gives
  // another attempt without damage or a reset.
  j.tick(14,'jump');j.tick(22,'down','attack');j.tick(18);
  expect(s.flags[M.pin],j.status()).toBeUndefined();
  j.tick(15,'jump');
  j.until(()=>j.p.player.body.vy>0&&foot(j)>=42,35);
  expect(j.p.player.onGround,j.status()).toBe(false);
  j.tick(13,'down','attack');j.tick(38);
  expect(hit.mock.calls.some(([, , , kind])=>kind==='pogo'),j.status()).toBe(true);
  expect(s.flags[M.pin]).toBe(1);
  expect(s.flags[M.verified]).toBeUndefined();
  expect(deserialize(j.recorded.at(-1)!).flags[M.pin]).toBe(1);
  roughWalk(j,57);j.until(()=>j.p.def.id===WORKSHOP,100,'right');
  descendLeft(j);walk(j,7.5);use(j);
  expect(s.flags[M.verified]).toBe(1);
  expect([s.flags[M.quest],j.p.hp,s.deaths]).toEqual([1,5,0]);
});

test('a stale checkpoint escapes to the closest legal room without overwriting prior measurements',()=>{
  const missingRead=goodSave();missingRead.flags[M.quest]=1;missingRead.flags[M.left]=1;missingRead.coins=73;
  const noRequest=goodSave();noRequest.flags[M.left]=1;noRequest.flags[M.right]=1;noRequest.collected.push('qi:previous');
  const a=fixture(missingRead,PIVOT),b=fixture(noRequest,PIVOT);
  expect([a.p.def.id,missingRead.room,missingRead.saveId,missingRead.flags[M.right],missingRead.coins])
    .toEqual([WORKSHOP,WORKSHOP,WORKSHOP,undefined,73]);
  expect([b.p.def.id,noRequest.flags[M.quest],noRequest.flags[M.left],noRequest.flags[M.right],noRequest.collected])
    .toEqual([DAYLIGHT,undefined,1,1,['qi:previous']]);
  expect([a.recorded.length,b.recorded.length]).toEqual([1,1]);
});

test('the reciprocal maintenance door uses only the two readings and still opens on a completed save',()=>{
  const s=goodSave();s.flags[M.left]=1;s.flags[M.right]=1;
  const j=fixture(s,PIVOT,57,27.375,false);
  j.until(()=>j.p.def.id===WORKSHOP,90,'right');
  expect(s.flags[M.quest]).toBeUndefined();
  s.flags[M.quest]=2;s.flags[M.pin]=1;s.flags[M.verified]=1;
  s.flags['sogd_public:open']=1;s.flags['design:lift']=1;
  const old=fixture(s,PIVOT);old.tick(1);
  expect(gate(old)?.solid.active).toBe(false);
  expect(acted(old).hittable).toBe(false);
  expect(parseRoom(makeMeasurePivot()).map.get(0,8)).toBe(T.SOLID);
  expect(old.p.map.get(0,8)).toBe(T.EMPTY);
  expect(old.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===RUINS_COIN_ENTRY_GATE)?.isOpen(old.p)).toBe(true);
  old.until(()=>old.p.def.id===WORKSHOP,90,'right');
  expect([s.flags[M.quest],s.flags[M.pin],s.flags[M.verified]]).toEqual([2,1,1]);
});

test.each([false,true])('bounded graph reaches both rooms without requiring Pogo at the doorway (%s)',pogo=>{
  // Keep only the exact reciprocal shafts. Model the earlier real
  // Market/Varzob acquisitions on the unchanged Workshop entrance deck.
  const approach:RoomDef={
    ...workshop,
    rows:workshop.rows.map((row,y)=>y>=6&&y<=10?row.slice(0,59)+'#':row),
    ents:[...(workshop.ents??[]).filter(e=>e.type!=='gate'||e.flag===MEASURE_PIVOT_GATE),
      {type:'marketMeasure',x:54,y:10,part:'zarrina'},
      ...(pogo?[{type:'shrine',x:52,y:10,ability:'pogo'}]:[])],
  };
  let proofs:ReadonlySet<string>=new Set();
  const report=validateWorld([approach,makeMeasurePivot()],{start:WORKSHOP,final:PIVOT,onReach:keys=>{proofs=keys;}});
  expect(report.reachableRooms).toBe(2);
  for(const key of [M.left,M.right])expect(proofs.has('flag:'+key)).toBe(true);
  for(const key of [M.pin,M.verified])expect(proofs.has('flag:'+key)).toBe(pogo);
  if(pogo)expect(report.errors).toEqual([]);
  else expect(report.errors.slice().sort()).toEqual([
    'Ключ недостижим: flag:'+M.pin+' в '+PIVOT,
    'Ключ недостижим: flag:'+M.verified+' в '+WORKSHOP,
    'Ключ недостижим: flag:'+M.verified+' в '+WORKSHOP,
  ].sort());
});
