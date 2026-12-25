import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player, windGust } from '../src/game/player';
import { MILL_ROOF_WHEEL_GATE,makeMillRoof,millRoofCheckpoint } from '../src/world/expedition-mill-roof';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

test('only paired native ability shutters open, and there is no belt, linen or false key',()=>{
  for(const [wheel,ribs] of [[false,false],[true,false],[true,true]] as const){
    const def=makeMillRoof(wheel,ribs), {map,ents}=parseRoom(def), clear=[];
    expect(checkRoomShape(def)).toEqual([]);
    for(const s of boundaries(def))for(let i=0;i<s.length;i++){
      const x=s.x+(s.dy?i:0),y=s.y+(s.dx?i:0);
      if(map.get(x,y)!==T.SOLID)clear.push([x,y,map.get(x,y)]);
    }
    expect(clear.sort()).toEqual([
      ...(wheel?[6,7,8,9,10].map(y=>[0,y,T.EMPTY]):[]),
      ...(ribs?[6,7,8,9,10].map(y=>[149,y,T.EMPTY]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual(
      Array.from({length:Number(wheel)+Number(ribs)},()=>MILL_ROOF_WHEEL_GATE),
    );
    expect(ents.filter(e=>e.type==='millRoofRig').map(e=>e.part)).toEqual(['belt','rim','gear','linen']);
    expect(ents.some(e=>['save','secret','coins','lever','shrine','enemy'].includes(e.type))).toBe(false);
  }
  const saved={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1},bosses:['dark']};
  expect(millRoofCheckpoint({...saved,abilities:['swim']})).toBe('v_wall');
  expect(millRoofCheckpoint({...saved,abilities:['wall']})).toBe('l_cave');
  expect(millRoofCheckpoint({...saved,abilities:['wall','swim','double']})).toBe('v_roof');
});

function fixture(x:number,f:number,start=0){
  const d=makeMillRoof(true,false), p=new Player(), h=new TestHost(parseRoom(d).map,['dash','double','wall','swim']);
  let time=start;h.wind=()=>windGust(time)*(d.wind??0);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){run(p,h,1,()=>mask(...keys));time++;}
  };
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const stand=(y:number)=>expect([feet(),p.onGround,p.inWater]).toEqual([y,true,false]);
  const walk=(to:number,tol=.23)=>{
    for(let i=0;i<40;i++){
      const a=to-cx();if(Math.abs(a)<=Math.max(tol,.36))return;
      tick(Math.max(a<0?6:1,Math.min(80,Math.floor((Math.abs(a)-tol)*6))),a>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(4);
  return {p,h,cx,feet,stand,tick,walk};
}

test('the actual west belt crossing, braked gear, cloth and dry lookout are reversible',()=>{
  const j=fixture(2.5,11);
  j.walk(60.3);j.stand(11);
  j.tick(14,'right','jump');j.tick(1,'right');j.tick(10,'right','dash');j.tick(11,'right');
  j.tick(21,'right','jump');j.tick(35);j.stand(8);
  expect(j.cx()).toBeGreaterThan(71);expect(j.cx()).toBeLessThan(78);
  j.walk(76.8);
  j.tick(31,'right','jump');j.tick(35);j.stand(10);
  j.walk(121);j.stand(11);

  j.walk(106,.38);
  j.tick(18,'left','jump');j.tick(38);j.stand(10);
  j.walk(82.8);
  j.tick(17,'left','jump');j.tick(1,'left');j.tick(21,'left','jump');j.tick(35);j.stand(8);
  j.walk(71.5);
  j.tick(14,'left','jump');j.tick(1,'left');j.tick(10,'left','dash');j.tick(19,'left');j.tick(40);j.stand(13);
  j.walk(62,.4);j.tick(8,'jump');j.tick(20,'left','jump');j.tick(40);j.stand(11);
  j.walk(2.5);j.stand(11);
  expect(j.h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
});

test('a missed dash is caught; even repeated floor walking cannot bypass the gear',()=>{
  const j=fixture(60.3,11,79);
  j.tick(45,'right');j.tick(40);
  j.stand(16);expect(j.cx()).toBeLessThan(71);
  j.walk(63.5,.3);j.tick(38,'jump');j.tick(12);j.stand(13);
  j.walk(62,.4);j.tick(8,'jump');j.tick(20,'left','jump');j.tick(40);j.stand(11);
  expect(j.cx()).toBeLessThan(61);
  expect(j.h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
});

test('installed Wheel and Mill Roof have one real paired dry opening requiring both native abilities',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const wheel=EXPEDITION.find(r=>r.id==='l_wheel')!, roof=EXPEDITION.find(r=>r.id==='v_roof')!;
  for(const p of [previewOpenings(wheel,roof,5,0),previewOpenings(roof,wheel,-1,0)]){
    expect(p).toHaveLength(4);
    expect(p.every(o=>!o.verticalTravel&&o.gates.join('|')===MILL_ROOF_WHEEL_GATE)).toBe(true);
  }
  for(const r of [wheel,roof])expect(parseRoom(r).map.data.includes(T.WATER)).toBe(false);
  expect(EXPEDITION.some(r=>r.id==='v_ribs')).toBe(true);
  const linen=EXPEDITION.find(r=>r.id==='v_linen');
  expect(linen?.secret).toBe(true);
  // Before actual discovery the hidden room must never leak through a preview.
  expect(previewOpenings(roof,linen!,4,2)).toEqual([]);
  const s={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1},bosses:['dark'],abilities:['wall','swim','double']};
  expect(millRoofCheckpoint(s)).toBe('l_crown');
});
