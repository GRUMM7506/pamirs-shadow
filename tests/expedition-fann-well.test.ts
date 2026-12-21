import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { ascent, ASCENT_LAYOUT as A } from '../src/world/expedition-ascent';
import { echo, ECHO_LAYOUT as E } from '../src/world/expedition-echo';
import { fannReturn as well, FANN_RETURN_LAYOUT as W } from '../src/world/expedition-fann-return';
import { FANN_DRAIN_LATCH } from '../src/world/fann-drain';
import { FANN_ECHO_FLAG } from '../src/world/fann-echo';
import { FANN_WELL_HEART, isAuthoredFannWell } from '../src/world/fann-well';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries, CELL_H, CELL_W, parseRoom } from '../src/world/room';

test('Echo and Ascent seams align and every visible slice requires actual Fann passage evidence',()=>{
  const {map,ents}=parseRoom(well), upper=parseRoom(ascent).map, west=parseRoom(echo).map;
  expect(isAuthoredFannWell(well)).toBe(true);
  expect(well.x-(echo.x+2)).toBe(0);
  expect(well.y).toBe(echo.y);
  expect(well.y).toBe(ascent.y+ascent.h);
  expect(W.north[0]+(well.x-ascent.x)*CELL_W).toBe(A.wellMouth[0]);
  expect(W.north[2]+(well.y-ascent.y)*CELL_H-1).toBe(A.wellMouth[2]);
  for (let y=W.west[1];y<=W.west[2];y++){
    expect(map.get(0,y)).toBe(T.EMPTY);
    expect(west.get(E.wellMouth[0],y)).toBe(T.EMPTY);
  }
  expect(map.get(W.westGate,W.west[1]-1)).toBe(T.SOLID);
  expect(map.get(W.westGate,W.west[3])).toBe(T.SOLID);
  for (let x=W.north[0];x<=W.north[1];x++){
    expect(map.get(x,0)).toBe(T.EMPTY);
    expect(upper.get(x-CELL_W,ascent.h*CELL_H-1)).toBe(T.EMPTY);
  }
  for(const [source,target,i,j,n,isVertical] of [
    [well,echo,-1,0,4,false],[echo,well,2,0,4,false],
    [well,ascent,2,-1,3,true],[ascent,well,1,3,3,true],
  ] as const){
    const open=previewOpenings(source,target,i,j);
    expect(open).toHaveLength(n);
    expect(open.every(o=>o.verticalTravel===isVertical && o.gates.join(',')===FANN_ECHO_FLAG)).toBe(true);
  }
  expect(ents.filter(e=>e.type==='gate')).toEqual([
    {type:'gate',x:W.westGate,y:W.west[1],h:5,flag:FANN_ECHO_FLAG,style:'light'},
    {type:'gate',x:W.north[0],y:W.northGate,w:4,h:1,flag:FANN_ECHO_FLAG,style:'shutter'},
    {type:'gate',x:W.bolt[0],y:W.bolt[1],h:5,flag:FANN_DRAIN_LATCH,style:'bars'},
  ]);
});

test('Drain and the new Bolt side are exact; the original shard remains off the main deck',()=>{
  const {map,ents}=parseRoom(well);
  for(const b of boundaries(well))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const open=(x===0&&y>=W.west[1]&&y<=W.west[2])||(y===0&&x>=W.north[0]&&x<=W.north[1])||(y===W.drain[2]&&x>=W.drain[0]&&x<=W.drain[1])||(x===W.bolt[0]&&y>=W.bolt[1]&&y<=W.bolt[2]);
    expect(map.get(x,y),`tile ${x},${y}`).toBe(open?T.EMPTY:T.SOLID);
  }
  const [hx,hy]=W.heart;
  expect(hy+1).toBeLessThan(W.west[3]);
  expect(map.get(hx,hy)).toBe(T.EMPTY);
  expect(map.get(hx,hy+1)).toBe(T.SOLID);
  expect(ents.filter(e=>['heart','coins','vessel','lever','secret','enemy','shrine','save'].includes(e.type))).toEqual([
    {type:'heart',x:hx,y:hy,key:FANN_WELL_HEART},
  ]);
});
