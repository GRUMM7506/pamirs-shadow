import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { ascent, ASCENT_LAYOUT as A } from '../src/world/expedition-ascent';
import { gallery, GALLERY_LAYOUT as G } from '../src/world/expedition-gallery';
import { FANN_GALLERY_MASK, isAuthoredFannGallery } from '../src/world/fann-gallery';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries, CELL_H, CELL_W, ownsTile, parseRoom } from '../src/world/room';

test('the only live gallery seam matches the actual ascent face and dry landing both ways', () => {
  const [ax,at,ab]=A.galleryMouth, [gx,gt,gb,gf]=G.east;
  expect(ax).toBe(0);
  expect(gx).toBe(gallery.w*CELL_W-1);
  expect(gallery.x+gallery.w).toBe(ascent.x);
  expect([ascent.y*CELL_H+at,ascent.y*CELL_H+ab]).toEqual([gallery.y*CELL_H+gt,gallery.y*CELL_H+gb]);
  for(const [r, adjacent, x, top, bottom, f, i, j] of [[ascent,gallery,ax,at,ab,ab+1,-1,0],[gallery,ascent,gx,gt,gb,gf,4,1]] as const){
    const {map}=parseRoom(r);
    for(let y=top;y<=bottom;y++)for(const u of [x,x===0?1:x-1])expect(map.get(u,y)).toBe(T.EMPTY);
    expect(map.get(x,f)).toBe(T.SOLID);
    const views=previewOpenings(r,adjacent,i,j);
    expect(views).toHaveLength(4);
    expect(views.every(v=>!v.verticalTravel&&v.gates.length===0)).toBe(true);
  }
});

test('separate anchored foley positions stay optional and both future collars are physically sealed', () => {
  expect(isAuthoredFannGallery(gallery)).toBe(true);
  expect(gallery.footprint).toEqual(FANN_GALLERY_MASK);
  expect(ownsTile(gallery,13,20)).toBe(false);
  expect(ownsTile(gallery,92,45)).toBe(false);
  const {map,ents}=parseRoom(gallery);
  expect(ents.filter(e=>e.type==='galleryEcho').map(e=>[e.role,e.x,e.y])).toEqual([
    ['caller',...G.caller],['keeper',...G.keeper],['traveler',...G.traveler],
  ]);
  for(const [x,y] of [G.caller,G.keeper,G.traveler,G.start]){
    expect(map.get(x,y-1)).toBe(T.EMPTY);
    expect(map.get(x,y)).toBe(T.EMPTY);
    expect(map.get(x,y+1)).toBe(T.SOLID);
  }
  expect(ents.filter(e=>['secret','coins','enemy','gate','shrine','save','lever','quest'].includes(e.type))).toEqual([]);
  for(const edge of boundaries(gallery))for(let i=0;i<edge.length;i++){
    const x=edge.x+(edge.dy?i:0),y=edge.y+(edge.dx?i:0),[east,top,bottom]=G.east;
    expect(map.get(x,y),`tile ${x},${y}`).toBe(x===east&&y>=top&&y<=bottom?T.EMPTY:T.SOLID);
  }
  for(const [l,r,y] of [G.sill,G.echo])for(let x=l;x<=r;x++)expect(map.get(x,y)).toBe(T.SOLID);
  // Clear a full 20px body below the last one-way board at both stops.
  expect(G.sill[2]-G.sillTreads.at(-1)!).toBeGreaterThanOrEqual(2);
  expect(G.echo[2]-G.echoTreads.at(-1)!).toBeGreaterThanOrEqual(2);
});
