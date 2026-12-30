import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { ascent, ASCENT_LAYOUT as A } from '../src/world/expedition-ascent';
import { roots, ROOTS_LAYOUT as R } from '../src/world/expedition-roots';
import { FANN_ASCENT_MASK, isAuthoredFannAscent } from '../src/world/fann-ascent';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries, CELL_W, ownsTile, parseRoom } from '../src/world/room';

test('d269 and d275 align at the same dry floor with reciprocal native view and no key', () => {
  const [ax,top,bottom,floor]=A.east,[rx,rt,rb]=R.ascentMouth;
  expect(roots.x).toBe(ascent.x+ascent.w);
  expect(ascent.y).toBe(roots.y);
  expect([ax,rx]).toEqual([ascent.w*CELL_W-1,0]);
  expect([top,bottom,floor]).toEqual([rt,rb,R.floor]);
  for(const [a,b,x,i] of [[ascent,roots,ax,3],[roots,ascent,rx,-1]] as const) {
    const {map,ents}=parseRoom(a);
    expect(ents.filter(e=>e.type==='gate' && Math.abs(e.x-x)<=2)).toEqual([]);
    for(let y=top;y<=bottom;y++)for(const u of [x,x===0?1:x-1])expect(map.get(u,y)).toBe(T.EMPTY);
    expect(map.get(x,floor)).toBe(T.SOLID);
    const view=previewOpenings(a,b,i,1);
    expect(view).toHaveLength(4);
    expect(view.every(v=>!v.verticalTravel&&v.gates.length===0)).toBe(true);
  }
});

test('real hood constrains the takeoff, target and catch have support, and the new Well face has a real shutter', () => {
  const {map,ents}=parseRoom(ascent);
  expect(isAuthoredFannAscent(ascent)).toBe(true);
  expect(ascent.footprint).toEqual(FANN_ASCENT_MASK);
  expect(ownsTile(ascent,24,22)).toBe(false);
  expect(ownsTile(ascent,68,15)).toBe(false);
  expect(ownsTile(ascent,47,44)).toBe(true);
  const [l,t,r,b]=A.hood;
  for(let x=l;x<=r;x++)for(let y=t;y<=b;y++)expect(map.get(x,y)).toBe(T.SOLID);
  const [ll,f,lr]=A.launch,[targetL,targetR,targetFloor]=A.target,[safeL,safeF,safeR]=A.fallback;
  expect(ll<A.takeoff&&A.takeoff<lr).toBe(true);
  expect(targetFloor).toBe(11);
  expect(f-targetFloor).toBe(6);
  expect(f-(b+1)).toBe(5);
  expect(map.get(Math.floor(A.takeoff),f)).toBe(T.SOLID);
  for(let x=targetL;x<=targetR;x++)expect(map.get(x,targetFloor)).toBe(T.ONEWAY);
  for(let x=safeL;x<=safeR;x++)expect(map.get(x,safeF)).toBe(T.SOLID);
  expect(map.get(A.start[0],A.start[1]+1)).toBe(T.SOLID);
  expect(ents.filter(e=>e.type==='enemy')).toEqual([{type:'enemy',kind:'bat',x:A.bat[0],y:A.bat[1]}]);
  expect(map.get(A.bat[0],A.bat[1]-2)).toBe(T.SOLID);
  expect(ents.filter(e=>['secret','vessel','heart','save','coins','lever','shrine'].includes(e.type))).toEqual([]);
  for (const edge of boundaries(ascent)) for (let i=0;i<edge.length;i++) {
    const x=edge.x+(edge.dy?i:0),y=edge.y+(edge.dx?i:0),[east,top,bottom]=A.east;
    expect(map.get(x,y), `tile ${x},${y}`).toBe((x===east&&y>=top&&y<=bottom)||(x===0&&y>=6&&y<=10)||(y===A.wellMouth[2]&&x>=A.wellMouth[0]&&x<=A.wellMouth[1]) ? T.EMPTY : T.SOLID);
  }
});
