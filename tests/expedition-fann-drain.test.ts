import { expect,test } from 'vitest';
import { MOVE, TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { fannDrain as drain, FANN_DRAIN_LAYOUT as D } from '../src/world/expedition-fann-drain';
import { fannReturn as well, FANN_RETURN_LAYOUT as W } from '../src/world/expedition-fann-return';
import { isAuthoredFannDrain } from '../src/world/fann-drain';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries, CELL_H, CELL_W, parseRoom } from '../src/world/room';

test('the original Drain roof is a dry reciprocal hatch without a secret, ability or latch',()=>{
  const wm=parseRoom(well).map, dm=parseRoom(drain).map, [l,r,y]=D.returnMouth;
  expect(isAuthoredFannDrain(drain)).toBe(true);
  expect(well.y+well.h).toBe(drain.y);
  expect(W.drain[0]+(well.x-drain.x)*CELL_W).toBe(l);
  for(let x=l;x<=r;x++){
    expect(dm.get(x,y)).toBe(T.EMPTY);
    expect(wm.get(x+(drain.x-well.x)*CELL_W,y+well.h*CELL_H-1)).toBe(T.EMPTY);
    expect(dm.get(x,D.catch[2])).toBe(T.ONEWAY);
  }
  for(const [a,b,i,j] of [[drain,well,0,-1],[well,drain,1,3]] as const){
    const views=previewOpenings(a,b,i,j);
    expect(views).toHaveLength(3);
    expect(views.every(v=>v.verticalTravel&&v.gates.length===0)).toBe(true);
  }
  for(const edge of boundaries(drain))for(let i=0;i<edge.length;i++){
    const x=edge.x+(edge.dy?i:0),ty=edge.y+(edge.dx?i:0);
    expect(dm.get(x,ty),`tile ${x},${ty}`).toBe((ty===y&&x>=l&&x<=r)||(ty===50&&x>=13&&x<=16)||(x===59&&ty>=23&&ty<=27)?T.EMPTY:T.SOLID);
  }
});

test('water bends under real bedrock, never pushes on dry tiles, and the air bank has real clearance',()=>{
  const {map,ents}=parseRoom(drain), [l,,r,b]=D.baffle, [a,t,z,last]=D.basin;
  for(let x=l;x<=r;x++){
    expect(map.get(x,b)).toBe(T.SOLID);
    for(let y=b+1;y<=last;y++)expect(map.get(x,y)).toBe(T.WATER);
    expect(map.get(x,last+1)).toBe(T.SOLID);
  }
  expect((last-b)*TILE).toBeGreaterThanOrEqual(3*MOVE.hitboxH);
  expect(map.get(a+1,t)).toBe(T.WATER);
  expect(map.get(z-1,t)).toBe(T.WATER);
  expect(map.get(z-1,t-1)).toBe(T.EMPTY);
  const [nx,ny]=D.note;
  expect(map.get(nx,ny-1)).toBe(T.EMPTY);
  expect(map.get(nx,ny)).toBe(T.EMPTY);
  expect(map.get(nx,ny+1)).toBe(T.SOLID);
  expect(ents.filter(e=>['secret','coins','heart','vessel','save','lever'].includes(e.type))).toEqual([]);
  const flow=ents.find(e=>e.type==='current')!;
  expect(flow.readable).toBe(true);
  expect(flow.flow).toBeGreaterThan(0);
  for(let y=flow.y;y<flow.y+Number(flow.h);y++)for(let x=flow.x;x<flow.x+Number(flow.w);x++)
    expect(map.get(x,y),`wet current ${x},${y}`).toBe(T.WATER);
});
