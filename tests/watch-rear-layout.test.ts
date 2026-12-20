import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { shelterSailUnlocked } from '../src/world/expedition-stone-shelter';
import {
  makeWatchRear, WATCH_REAR_GATE, WATCH_REAR_LAYOUT as b,watchRearCheckpoint,
} from '../src/world/expedition-watch-rear';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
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
