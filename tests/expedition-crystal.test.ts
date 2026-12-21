import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { caveMouth } from '../src/world/expedition-cave-mouth';
import { CRYSTAL_LAYOUT as C,crystalWalk } from '../src/world/expedition-crystal';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,CELL_H,CELL_W,ownsTile,parseRoom } from '../src/world/room';

test('Crystal Passage keeps the reciprocal ungated Cave Mouth passage and its safe dry landing',()=>{
  expect(caveMouth.x+caveMouth.w).toBe(crystalWalk.x);
  expect(caveMouth.y).toBe(crystalWalk.y);
  const [top,bottom,floor]=C.seam;
  for(const [room,neighbor,x,i] of [[crystalWalk,caveMouth,0,-1],[caveMouth,crystalWalk,119,4]] as const){
    const {map}=parseRoom(room);
    for(let y=top;y<=bottom;y++)for(const u of [x,x===0?1:118])
      expect(map.get(u,y)).toBe(T.EMPTY);
    expect(map.get(x,floor)).toBe(T.SOLID);
    const previews=previewOpenings(room,neighbor,i,1);
    expect(previews).toHaveLength(4);
    expect(previews.every(p=>p.gates.length===0 && !p.verticalTravel)).toBe(true);
  }
  expect(crystalWalk.footprint).toEqual(['01110','11011','10001','00001']);
  expect([crystalWalk.w*CELL_W,crystalWalk.h*CELL_H]).toEqual([150,68]);
  expect(ownsTile(crystalWalk,74,14)).toBe(true);
  for(const [x,y] of [[14,11],[74,21],[39,42],[104,40],[14,53]])
    expect(ownsTile(crystalWalk,x,y)).toBe(false);
  const {map}=parseRoom(crystalWalk);
  const [west,topRock,east,bottomRock]=C.westAbutment;
  for(let x=west;x<=east;x++)for(let y=topRock;y<=bottomRock;y++){
    expect(ownsTile(crystalWalk,x,y)).toBe(true);
    expect(map.get(x,y)).toBe(T.SOLID);
  }
  for(const b of boundaries(crystalWalk)) for(let k=0;k<b.length;k++){
    const x=b.x+(b.dy?k:0),y=b.y+(b.dx?k:0);
    const [left,right,bottomMouth]=C.shrineMouth;
    const [mazeL,mazeR,mazeLip]=C.mazeMouth;
    const seam=(x===0||x===C.dripMouth[0])&&y>=top&&y<=bottom || y===bottomMouth&&x>=left&&x<=right || y===mazeLip&&x>=mazeL&&x<=mazeR || x===C.batMouth[0]&&y>=C.batMouth[1]&&y<=C.batMouth[2];
    expect(map.get(x,y),`closed boundary at ${x},${y}`).toBe(seam?T.EMPTY:T.SOLID);
  }
  for(const [l,t,r,b] of C.future)for(let x=l;x<=r;x++)for(let y=t;y<=b;y++)
    expect(map.get(x,y)).toBe(T.SOLID);
});

test('Native crystals and three threats remain separate from the quiet arrival and permanent progression',()=>{
  const {map,ents}=parseRoom(crystalWalk);
  expect(ents.filter(e=>e.type==='crystal').map(e=>[e.x,e.y])).toEqual(C.crystals);
  expect(ents.filter(e=>e.reflect)).toEqual([{type:'crystal',x:69,y:11,reflect:'fann-upper'}]);
  expect(ents.filter(e=>e.type==='enemy').map(e=>[e.kind,e.x,e.y])).toEqual([
    ...C.cbugs.map(([x,y])=>['cbug',x,y]),['bat',...C.bat],
  ]);
  expect(ents.filter(e=>['save','secret','coins','heart','upgrade','shrine'].includes(e.type))).toEqual([]);
  expect(map.get(...C.start)).toBe(T.EMPTY);
  expect(map.get(C.start[0],C.start[1]+1)).toBe(T.SOLID);
  for(const [x,y] of C.crystals)expect([T.SOLID,T.ONEWAY]).toContain(map.get(x,y+1));
  for(const [x,y] of C.cbugs)expect(map.get(x,y+1)).toBe(T.SOLID);
  const [x,y]=C.bat;
  expect(map.get(x,y-2)).toBe(T.SOLID);
  const [left,right,floor]=C.trenchReturn;
  for(let u=left;u<=right;u++)expect(map.get(u,floor)).toBe(T.SOLID);
  expect(floor-C.trench.at(-1)![2]).toBe(3);
  expect(map.get(140,floor)).toBe(T.EMPTY);
  for(const [l,r,f] of C.trench)for(let u=l;u<=r;u++)expect(map.get(u,f)).toBe(T.ONEWAY);
});
