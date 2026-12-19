import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { echo, ECHO_LAYOUT as E } from '../src/world/expedition-echo';
import { gallery, GALLERY_LAYOUT as G } from '../src/world/expedition-gallery';
import { FANN_ECHO_FLAG, isAuthoredFannEcho } from '../src/world/fann-echo';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries, CELL_H, CELL_W, parseRoom } from '../src/world/room';

test('the Gallery hatch remains open with no key; only its facing tiles match', () => {
  const {map,ents}=parseRoom(echo), galleryMap=parseRoom(gallery).map;
  expect(isAuthoredFannEcho(echo)).toBe(true);
  expect(gallery.y+gallery.h).toBe(echo.y);
  expect((gallery.x-echo.x)*CELL_W+G.echo[0]).toBe(E.hatch[0]);
  for(const b of boundaries(echo))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const hatch=y===E.hatch[2]&&x>=E.hatch[0]&&x<=E.hatch[1];
    const open=hatch||(x===E.wellMouth[0]&&y>=E.wellMouth[1]&&y<=E.wellMouth[2]);
    expect(map.get(x,y),`tile ${x},${y}`).toBe(open?T.EMPTY:T.SOLID);
    if(hatch)expect(galleryMap.get(x+CELL_W,y+gallery.h*CELL_H-1)).toBe(T.EMPTY);
  }
  for (const [a,b,i,j] of [[echo,gallery,0,-1],[gallery,echo,1,gallery.h]] as const) {
    const openings=previewOpenings(a,b,i,j);
    expect(openings).toHaveLength(3);
    expect(openings.every(o=>o.verticalTravel&&o.gates.length===0)).toBe(true);
  }

  expect(ents.filter(e=>['save','coins','secret','enemy','shrine','lever','quest'].includes(e.type))).toEqual([]);
});

test('the native dial and rechargeable lamp have real footing; the real grille controls the track bay before the Well',()=>{
  const {map,ents}=parseRoom(echo);
  expect(ents.filter(e=>e.type==='echoDial')).toEqual([{type:'echoDial',x:E.dial[0],y:E.dial[1]}]);
  expect(ents.filter(e=>e.type==='crystal')).toEqual([{type:'crystal',x:E.recharge[0],y:E.recharge[1]}]);
  const [x,y0,y1]=E.gate;
  expect(ents.filter(e=>e.type==='gate')).toEqual([{type:'gate',x,y:y0,h:y1-y0+1,flag:FANN_ECHO_FLAG,style:'light'}]);
  for(let y=1;y<=5;y++)expect(map.get(x,y)).toBe(T.SOLID);
  for(let y=y0;y<=y1;y++)for(const dx of [-1,0,1])expect(map.get(x+dx,y)).toBe(T.EMPTY);
  for(let y=11;y<=16;y++)expect(map.get(x,y)).toBe(T.SOLID);
  expect(map.get(E.dial[0],E.dial[1]-1)).toBe(T.EMPTY);
  expect(map.get(E.dial[0],E.dial[1]+1)).toBe(T.ONEWAY);
  expect(map.get(E.recharge[0],E.recharge[1]-1)).toBe(T.EMPTY);
  expect(map.get(E.recharge[0],E.recharge[1]+1)).toBe(T.SOLID);
});

test('the lower Echo catch has a dry ordinary return and no fake corridor past the rock',()=>{
  const {map}=parseRoom(echo);
  for(const [l,r,f] of E.lowerTreads)for(let x=l;x<=r;x++)expect(map.get(x,f)).toBe(T.ONEWAY);
  expect(map.get(54,27)).toBe(T.EMPTY);
  const [l,t,r,b]=E.lowerBlindRock;
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)expect(map.get(x,y)).toBe(T.SOLID);
});
