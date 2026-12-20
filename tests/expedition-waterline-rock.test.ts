import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { previewOpenings } from '../src/world/preview-passages';
import { crossing } from '../src/world/threshold';
import { boundaries,parseRoom } from '../src/world/room';
import { waterGauge,WATER_GAUGE_LAYOUT as W } from '../src/world/expedition-water-gauge';
import { waterlineRock,WATERLINE_ROCK_LAYOUT as R,waterlineRockCheckpoint } from '../src/world/expedition-waterline-rock';
import { mask,TestHost } from './helpers';

test('the waterline room opens only the matching dry roof with an authentic saved rope flag',()=>{
  for(const openings of [previewOpenings(waterGauge,waterlineRock,1,-1),previewOpenings(waterlineRock,waterGauge,0,2)]){
    expect(openings).toHaveLength(3);
    expect(openings.every(o=>o.verticalTravel&&o.gates.length===1&&o.gates[0]==='design:west')).toBe(true);
  }
  const {map}=parseRoom(waterlineRock);
  for(const b of boundaries(waterlineRock))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const gaugeDoor=y===R.gauge[2]&&x>=R.gauge[0]&&x<=R.gauge[1];
    const spurDoor=y===R.spur[2]&&x>=R.spur[0]&&x<=R.spur[1];
    expect(map.get(x,y),`edge ${x},${y}`).toBe(gaugeDoor||spurDoor?T.EMPTY:T.SOLID);
  }
  const gauge=parseRoom(waterGauge);
  for(let y=W.kiln[1];y<=W.kiln[2];y++)expect(gauge.map.get(W.kiln[0],y)).toBe(T.SOLID);
  expect(gauge.ents.find(e=>e.type==='waterGaugeRope')).toMatchObject({x:50,y:14,flag:'design:west'});
  const save={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1},bosses:['dark'],abilities:['swim','double']};
  expect(waterlineRockCheckpoint(save)).toBe('l_weight');
  expect(waterlineRockCheckpoint({...save,flags:{...save.flags,'design:west':1}})).toBe('l_rock');
});

function player(room:typeof waterlineRock,cx:number,feet:number){
  const {map}=parseRoom(room);
  const p=new Player();
  const h=Object.assign(new TestHost(map,['swim','double']),{lakeCurrents:true});
  p.place(cx*TILE-p.body.w/2,feet*TILE-p.body.h);
  const run=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){h.input.feed(mask(...keys));p.update(h);}
  };
  return {p,h,run};
}

test('the original dry gauge bench reaches its roof via four real jump landings',()=>{
  const j=player(waterGauge,44.5,15);
  j.run(6);
  for(const f of [12,9,6,3]){
    j.run(38,'jump');j.run(10);
    expect([j.p.bottom/TILE,j.p.onGround,j.p.inWater]).toEqual([f,true,false]);
  }
  let upper=j.p.bottom;
  for(let i=0;i<38;i++){j.run(1,'jump');upper=Math.min(upper,j.p.bottom);}
  expect(upper).toBeLessThan(0);
});

test('the short swim is reversible and both old-waterline banks refill air',()=>{
  for(const [from,to,direction,bank] of [[50.5,62,'right',66],[62,50.5,'left',46]] as const){
    const j=player(waterlineRock,from,31);
    j.run(28,'down');
    for(let i=0;i<160&&(direction==='right'?j.p.cx/TILE<to:j.p.cx/TILE>to);i++)j.run(1,direction,'down');
    expect(Math.abs(j.p.cx/TILE-to)).toBeLessThan(.3);
    expect(j.p.air).toBeGreaterThan(420);
    for(let i=0;i<85&&j.p.cy/TILE>27.3;i++)j.run(1,'up');
    for(let i=0;i<85&&(direction==='right'?j.p.cx/TILE<bank:j.p.cx/TILE>bank);i++)j.run(1,direction,'jump');
    j.run(60);
    expect([j.p.bottom/TILE,j.p.onGround,j.p.inWater,j.p.air]).toEqual([27,true,false,600]);
    expect(j.h.events.some(e=>e==='hazard'||e==='drown')).toBe(false);
  }
});

test('the Rock landing is dry, and dropping through it crosses the actual inner atlas threshold',()=>{
  const j=player(waterlineRock,14.5,30);
  // The game opens precisely this depth-one collar when its adjacent Gauge
  // face is also clear (the preceding reciprocal-opening test checks both).
  for(let x=R.gauge[0];x<=R.gauge[1];x++)j.h.map.set(x,R.gauge[2]+1,T.EMPTY);
  j.run(6);
  expect([j.p.bottom/TILE,j.p.onGround,j.p.inWater]).toEqual([30,true,false]);
  let seam:ReturnType<typeof crossing>=null;
  for(let i=0;i<70&&!seam;i++){
    const {cx,cy}=j.p;
    j.run(1,'down');
    seam=crossing(waterlineRock,cx,cy,j.p.cx,j.p.cy);
  }
  expect(seam).toMatchObject({side:'d',cx:-32,cy:-11});
  expect(j.p.inWater).toBe(false);
});
