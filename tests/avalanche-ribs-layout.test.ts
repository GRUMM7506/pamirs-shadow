import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { Player,windGust,type Ability } from '../src/game/player';
import { avalancheRibsCheckpoint,isAuthoredAvalancheRibs,makeAvalancheRibs,RIBS_SHELTER_GATE } from '../src/world/expedition-avalanche-ribs';
import { makeMillRoof,MILL_ROOF_WHEEL_GATE } from '../src/world/expedition-mill-roof';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

test('Ribs have only paired ports; dry approach, future Vane, Brake and Ridge stay physically closed',()=>{
  for(const [roof,shelter] of [[false,false],[true,false],[true,true]] as const) {
    const d=makeAvalancheRibs(roof,shelter);
    expect(isAuthoredAvalancheRibs(d)).toBe(true);
    expect(checkRoomShape(d)).toEqual([]);
    expect(d.rows.flatMap((line,y)=>[...line].flatMap((ch,x)=>ch==='~'?[[x,y]]:[]))).toEqual([]);
    for(const b of boundaries(d)) for(let i=0;i<b.length;i++) {
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      expect(d.rows[y]![x],`${x},${y}`).toBe(
        (roof && x===0 && y>=23 && y<=27) || (shelter && x===149 && y>=6 && y<=10) ? '.' : '#',
      );
    }
    expect(d.ents?.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([
      ...(roof?[MILL_ROOF_WHEEL_GATE]:[]),...(shelter?[RIBS_SHELTER_GATE]:[]),
    ]);
    expect(d.ents?.some(e=>['lever','save','shrine','secret','enemy','coins'].includes(e.type))).toBe(false);
  }
});

test('Mill Roof and Ribs align in both directions, with the same real Wall and Swim gate',()=>{
  const roof=makeMillRoof(true,true),ribs=makeAvalancheRibs(true,false);
  for(const p of [previewOpenings(roof,ribs,5,0),previewOpenings(ribs,roof,-1,1)]) {
    expect(p).toHaveLength(4);
    expect(p.every(o=>!o.verticalTravel && o.gates.join('|')===MILL_ROOF_WHEEL_GATE)).toBe(true);
  }
  const old={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1},bosses:['dark']};
  expect(avalancheRibsCheckpoint({...old,abilities:['swim']})).toBe('v_wall');
  expect(avalancheRibsCheckpoint({...old,abilities:['wall']})).toBe('l_cave');
  expect(avalancheRibsCheckpoint({...old,abilities:['wall','swim','double']})).toBe('v_ribs');
});

function hike(x:number,f:number,abilities:Ability[]=['dash','double','wall','swim'],shelter=false){
  const d=makeAvalancheRibs(true,shelter), h=new TestHost(parseRoom(d).map,abilities), p=new Player();
  let t=0;
  h.wind=()=>windGust(t)*(d.wind??0);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){run(p,h,1,()=>mask(...keys));t++;}
  };
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const rest=()=>tick(30);
  const walk=(to:number)=>{
    for(let i=0;i<20;i++){
      const dx=to-cx();
      if(Math.abs(dx)<=.4)return;
      tick(Math.max(dx<0?6:1,Math.min(100,Math.floor((Math.abs(dx)-.22)*6))),dx>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const jump=(key:'left'|'right',hold=28)=>{tick(hold,key,'jump');rest();};
  const stand=(y:number)=>expect([feet(),p.onGround,p.inWater],`x=${cx()}`).toEqual([y,true,false]);
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(4);
  return {p,h,tick,cx,feet,rest,walk,jump,stand};
}

test('native west-to-east Ribs approach, lip jump and return stay dry',()=>{
  const q=hike(2.5,28);
  for(const [x,from,to] of [[26.5,28,27],[41.5,27,25],[55.5,25,23],[68.5,23,21],[73.6,21,19],[79.5,19,18]] as const){
    q.walk(x);q.stand(from);q.jump('right');q.stand(to);
  }
  q.walk(86.8);q.stand(18);
  q.tick(6,'jump');q.tick(30,'right','jump');q.rest();q.stand(15);
  q.walk(92.2);q.stand(15);q.tick(16,'jump');q.tick(12,'right','jump');q.rest();q.stand(13);
  q.jump('right',24);q.stand(11);
  q.walk(98.8);
  q.tick(14,'right','jump');q.tick(1,'right');q.tick(12,'right','dash');q.tick(12,'right');q.tick(16,'right','jump');q.rest();
  q.stand(11);expect(q.cx()).toBeGreaterThan(108);
  q.walk(133);q.stand(11);
  q.walk(108.6);q.stand(11);
  q.tick(14,'left','jump');q.tick(1,'left');q.tick(12,'left','dash');q.tick(12,'left');q.tick(16,'left','jump');q.rest();
  q.stand(11);expect(q.cx()).toBeLessThan(100);
  q.walk(80.5);q.stand(18);
  q.walk(2.5);q.stand(28);
  expect(q.h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
});

test('a missed lip falls onto the canvas and rejoining the west climb needs no wings',()=>{
  const q=hike(98.9,11,['swim','wall']);
  q.tick(14,'right','jump');q.tick(1,'right');q.tick(12,'right','jump');q.rest();q.stand(15);
  q.walk(101.5);q.tick(34,'jump');q.rest();q.stand(13);
  q.jump('left',17);q.stand(11);
  expect(q.h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
});

test('the far outlook connects to the east mouth at the same dry floor, only with its neighbor',()=>{
  const open=hike(134,11,['swim'],true);
  open.walk(146.5);open.stand(11);
  const sealed=hike(134,11,['swim']);
  sealed.tick(80,'right');sealed.stand(11);
  expect(sealed.cx()).toBeLessThan(137);
});

test('from the same missed catch a basic jump regains the eastern lip',()=>{
  const q=hike(103.5,15,['swim','wall']);
  q.stand(15);
  q.tick(14,'jump');q.tick(14,'right','jump');q.rest();q.stand(13);
  q.walk(106.7);q.jump('right',24);q.stand(11);
  expect(q.cx()).toBeGreaterThan(108);
});
