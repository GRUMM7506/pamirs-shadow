import { expect,test } from 'vitest';
import { createHash } from 'node:crypto';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { shelterSailUnlocked } from '../src/world/expedition-stone-shelter';
import {
  makeWatchRear, WATCH_REAR_GATE, WATCH_REAR_LAYOUT as b,watchRearCheckpoint,isAuthoredWatchRear,watchRearAscentMounted,WATCH_REAR_ASCENT_RINGS,watchRearAscentClear,
} from '../src/world/expedition-watch-rear';
import { boundaries,checkRoomShape,parseRoom,ownsCell,mapAnchor,CELL_W,CELL_H } from '../src/world/room';
import {makeSnowBowl} from '../src/world/expedition-snow-bowl';
import {makeTurnPlatform} from '../src/world/expedition-turn-platform';
import {makeObservatoryBeacon} from '../src/world/expedition-observatory-beacon';
import {makePamirTrack} from '../src/world/expedition-pamir-track';
import {makePamirRope} from '../src/world/expedition-pamir-rope';
import {makePamirTrack10} from '../src/world/expedition-pamir-track10';
import {previewOpenings} from '../src/world/preview-passages';
import {OBSERVATORY_BACK_GATE,observatoryBackReady} from '../src/world/observatory-beacon-route';
import {OBSERVATORY} from '../src/world/observatory';
import {PAMIR_TRACK_GATE} from '../src/world/pamir-track-route';
import {trackAllows,trackLinked,trackCrossing,trackGateProof,trackCheckpoint} from '../src/story/expedition-pamir-track-route';
import {newSave,serialize,deserialize} from '../src/game/save';
import {pamirTrackArchitecture} from '../src/gfx/expedition-pamir-track';
import {expeditionWatchBeaconBraces} from '../src/gfx/expedition-observatory-beacon';
import type {SceneGlow} from '../src/gfx/scenery';
import { mask,run,TestHost } from './helpers';

test('the true mask has both precise optional seams and no false Track or Beacon opening',()=>{
  for(const [bowl,turn] of [[false,false],[true,false],[true,true]] as const){
    const r=makeWatchRear(bowl,turn), {map,ents}=parseRoom(r),open=[];
    expect(checkRoomShape(r)).toEqual([]);
    for(const d of boundaries(r))for(let i=0;i<d.length;i++){
      const x=d.x+(d.dy?i:0),y=d.y+(d.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y,map.get(x,y)]);
    }
    expect(open.sort()).toEqual([
      ...(bowl?[6,7,8,9,10].map(y=>[0,y,T.EMPTY]):[]),
      ...(turn?[73,74,75,76].map(x=>[x,169,T.EMPTY]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual(
      Array.from({length:Number(bowl)+Number(turn)},()=>WATCH_REAR_GATE),
    );
    expect(ents.some(e=>['secret','coins','save','lever','shrine','enemy','anchor'].includes(e.type))).toBe(false);
    for(const [x,y] of [[12,11],[17,11],[33,65],[80,165]]){
      expect(map.get(x,y)).toBe(T.SOLID);
      expect(map.get(x,y-1)).toBe(T.EMPTY);
    }
    expect(map.data.includes(T.WATER)).toBe(false);
  }
  const s={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1},bosses:['dark'],abilities:['wall','swim','double']};
  expect(watchRearCheckpoint(s)).toBe('p_back');
  expect(watchRearCheckpoint({...s,bosses:[]})).not.toBe('p_back');
  expect(watchRearCheckpoint({...s,abilities:['wall','swim']})).not.toBe('p_back');
  expect(shelterSailUnlocked({flags:{'boss:dark':1},bosses:[],abilities:['double']})).toBe(true);
  expect(shelterSailUnlocked({flags:{},bosses:['dark'],abilities:['double']})).toBe(true);
});

const oldMask=['1111','1001','1000','1100','0100','0111','0101','0111','0010','0010'];
const exact=()=>makeWatchRear(true,true,true,true,true);
const neighbors=()=>({rear:exact(),track:makePamirTrack(true,true,true),bowl:makeSnowBowl(true,true),beacon:makeObservatoryBeacon(true,true)});
const oldSave=(beacon=false)=>{
 const s=newSave();s.room='p_back';s.saveId='c_roof';s.visited=['c_roof','p_back','p_track_01'];s.abilities=beacon?['hook','double']:['wall','swim','double','hook'];
 s.bosses=beacon?['leopard']:['dark','leopard'];s.flags=beacon?{[OBSERVATORY.shutter]:1}:{'sogd_public:open':1,'design:lift':1,'design:west':1,'design:net':1};s.coins=77;s.collected=['old'];return deserialize(serialize(s));
};

test('All 32 authored variants preserve the exact official collision rows, entities and decoration pixels; only four solid cell ownership flags are removed',()=>{
 const hash=createHash('sha256');
 for(let i=0;i<32;i++){
  const variant=[0,1,2,3,4].map(j=>Boolean(i&(1<<j))) as [boolean,boolean,boolean,boolean,boolean];const r=makeWatchRear(...variant);
  hash.update(JSON.stringify([r.rows,r.ents,r.decorations]));expect(checkRoomShape(r)).toEqual([]);
  expect([r.x,r.y,r.w,r.h]).toEqual([24,-16,4,10]);expect(mapAnchor(r)).toEqual([1.5,4.5]);
  expect(isAuthoredWatchRear(r)).toBe(true);
 }
 expect(hash.digest('hex')).toBe('4967987703438f25a97d2ded5d4ac57dd4af4179e42cbdf10fa9ab84b8e177f9');
 const r=exact(),retired:number[][]=[],kept:number[][]=[];
 for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){
  if(ownsCell(r,x,y)){kept.push([x,y]);continue;}
  if(oldMask[y]?.[x]==='1')retired.push([x,y]);
  expect(r.rows.slice(y*CELL_H,(y+1)*CELL_H).every(row=>row.slice(x*CELL_W,(x+1)*CELL_W)==='#'.repeat(CELL_W))).toBe(true);
 }
 expect(retired).toEqual([[2,5],[3,5],[3,6],[3,7]]);expect(kept).toHaveLength(16);
 expect(isAuthoredWatchRear({...r,footprint:oldMask})).toBe(false);expect(isAuthoredWatchRear({...r,x:r.x+1})).toBe(false);
 expect(watchRearAscentMounted(r)).toBe(true);expect(watchRearAscentMounted({...r,footprint:oldMask})).toBe(false);
 expect(r.ents?.filter(e=>e.watchRearAscent===true).map(e=>[e.x,e.y])).toEqual(WATCH_REAR_ASCENT_RINGS);
 const m=parseRoom(r).map;expect(watchRearAscentClear(m,47.5*TILE,123.375*TILE,47.5*TILE,117.5*TILE)).toBe(true);
});

test('All eight exact original reciprocal mouth previews, both legal old saves, and Leopard+Hook/Beacon proof remain; false Rope and Track10 side mouths never open',()=>{
 const n=neighbors(),r=n.rear,t=n.track,c=n.bowl,e=n.beacon,turn=makeTurnPlatform(true,true,true,true);
 for(const [a,b,i,j,count,vertical,gate] of [
  [r,c,-1,0,4,false,WATCH_REAR_GATE],[c,r,6,6,4,false,WATCH_REAR_GATE],
  [r,turn,2,10,3,true,WATCH_REAR_GATE],[turn,r,5,-1,3,true,WATCH_REAR_GATE],
  [r,e,0,6,4,false,OBSERVATORY_BACK_GATE],[e,r,2,1,4,false,OBSERVATORY_BACK_GATE],
  [r,t,4,1,4,false,PAMIR_TRACK_GATE],[t,r,-1,0,4,false,PAMIR_TRACK_GATE],
 ] as const){const windows=previewOpenings(a,b,i,j);expect(windows).toHaveLength(count);expect(windows.every(w=>w.verticalTravel===vertical&&w.gates.join('|')===gate)).toBe(true);}
 const rope=makePamirRope(true,true),ten=makePamirTrack10(true,true);
 for(const [a,b,i,j] of [[r,rope,4,5],[r,rope,4,6],[r,ten,4,7],[rope,r,-1,1],[rope,r,-1,2],[ten,r,-1,0]] as const)expect(previewOpenings(a,b,i,j)).toEqual([]);
 expect(trackLinked(r,t)).toBe(true);expect(trackCrossing(r,t,'r',120,25)).toBe(true);expect(trackCrossing(t,r,'l',-1,8)).toBe(true);
 for(const s of [oldSave(false),oldSave(true)]){
  expect(watchRearCheckpoint(s)).toBe('p_back');expect(trackCheckpoint(s,n)).toBe('p_track_01');
  expect(trackGateProof(r,PAMIR_TRACK_GATE,s,[119,23],r,t)).toBe(true);expect(trackGateProof(t,PAMIR_TRACK_GATE,s,[0,6],r,t)).toBe(true);
  const noHook={...s,abilities:s.abilities.filter(a=>a!=='hook'),flags:{...s.flags,'ab:hook':1}};
  const noLeopard={...s,bosses:s.bosses.filter(a=>a!=='leopard')};
  for(const bad of [noHook,noLeopard]){expect(trackAllows(bad)).toBe(false);expect(trackGateProof(r,PAMIR_TRACK_GATE,bad,[119,23],r,t)).toBe(false);expect(trackGateProof(t,PAMIR_TRACK_GATE,bad,[0,6],r,t)).toBe(false);}
  expect(s.coins).toBe(77);expect(s.collected).toEqual(['old']);
 }
 const beacon=oldSave(true);expect(observatoryBackReady(beacon)).toBe(true);expect(observatoryBackReady({...beacon,flags:{}})).toBe(false);
});

test('Actual mounted Track and Beacon architecture paint is byte-identical to the previous official room and none crosses the new render cutouts',()=>{
 const {rear,track,beacon}=neighbors(),paint=pamirTrackArchitecture(rear,rear,track,expeditionWatchBeaconBraces(rear,beacon));
 const marks:[number,number,number,number,string][]=[],lights:SceneGlow[]=[];
 const ctx={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push([x,y,w,h,ctx.fillStyle]);}};
 expect(paint).toBeDefined();paint!(ctx as unknown as CanvasRenderingContext2D,lights);
 expect(marks).toHaveLength(3249);expect(lights).toHaveLength(0);
 expect(createHash('sha256').update(JSON.stringify([marks,lights])).digest('hex')).toBe('62613c0133b3294988cb70ed0ab90a037d5741305246477fe1f2762a7b074819');
 for(let j=0;j<rear.h;j++)for(let i=0;i<rear.w;i++)if(!ownsCell(rear,i,j)){
  const l=i*CELL_W*TILE,t=j*CELL_H*TILE,r=l+CELL_W*TILE,b=t+CELL_H*TILE;
  expect(marks.some(([x,y,w,h])=>x<r&&x+w>l&&y<b&&y+h>t),`${i},${j}`).toBe(false);
 }
});

function fixture(x:number,f:number,turn=false){
  const p=new Player(),h=new TestHost(parseRoom(makeWatchRear(true,turn)).map,['double']);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>run(p,h,n,()=>mask(...keys));
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const stand=(y:number)=>expect([feet(),p.onGround,p.inWater],`x=${cx()} f=${feet()}`).toEqual([y,true,false]);
  const walk=(to:number,tol=.26)=>{
    for(let i=0;i<55;i++){
      const a=to-cx();if(Math.abs(a)<=tol)return;
      tick(Math.max(1,Math.min(80,Math.floor((Math.abs(a)-tol)*6))),a>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const hop=()=>{tick(38,'jump');tick(12);};
  const double=()=>{tick(19,'jump');tick(1);tick(38,'jump');tick(12);};
  const drop=()=>{tick(2,'down','jump');tick(40);};
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(4);
  return {p,h,cx,feet,stand,tick,walk,hop,double,drop};
}

test('every drop in all three offsets catches, then the same backed stair returns to the Bowl without Hook or Wall',()=>{
  const j=fixture(2.5,11);
  j.walk(20.9);j.tick(14);j.stand(16);
  for(const f of b.north.slice(1)){j.drop();j.stand(f);}
  j.walk(32.5);j.tick(20);j.stand(65);
  j.walk(46.6);j.tick(18);j.stand(70);
  for(const f of b.middle.slice(1)){j.drop();j.stand(f);}
  j.drop();j.stand(124);
  j.walk(65.7);j.tick(14);j.stand(130);
  j.walk(76.2);j.tick(15);j.stand(132);
  for(const f of b.south.slice(1)){j.drop();j.stand(f);}
  j.drop();j.stand(165);
  j.walk(81);j.stand(165);
  expect(j.h.abilities).toEqual(['double']);

  j.walk(76.2);j.double();j.stand(161);
  for(const f of [...b.south.slice(0,-1)].reverse()){j.double();j.stand(f);}
  j.walk(69);
  j.tick(10,'jump');j.tick(22,'left','jump');j.tick(44);j.stand(130);
  j.walk(50.5);
  j.tick(19,'jump');j.tick(1);j.tick(24,'left','jump');j.tick(42);j.stand(124);
  j.walk(47.3);
  for(const f of [...b.middle].reverse()){j.double();j.stand(f);}
  j.walk(40.8);
  j.tick(19,'jump');j.tick(1);j.tick(17,'left','jump');j.tick(40);j.stand(65);
  j.walk(30.8);
  j.tick(7,'jump');j.tick(20,'left','jump');j.tick(40);j.stand(62);
  j.walk(28.5);
  j.tick(19,'jump');j.tick(1);j.tick(14,'left','jump');j.tick(40);j.stand(58);
  j.walk(21);
  for(const f of [...b.north.slice(0,-1)].reverse()){j.double();j.stand(f);}
  j.walk(18.8);
  j.tick(19,'jump');j.tick(1);j.tick(19,'left','jump');j.tick(40);j.stand(11);
  j.walk(2.5);j.stand(11);
  expect(j.h.events.filter(e=>['hazard','deep','drown'].includes(e))).toEqual([]);
});

test('future paired Turn catches a rising arrival before leaving the dry neck',()=>{
  const {map}=parseRoom(makeWatchRear(true,true));
  expect(map.get(74,167)).toBe(T.ONEWAY);
  expect(map.get(74,169)).toBe(T.EMPTY);
  const j=fixture(75,167,true);j.stand(167);
  j.tick(8,'jump');j.tick(22,'right','jump');j.tick(38);
  j.stand(165);expect(j.cx()).toBeGreaterThan(77);
});
