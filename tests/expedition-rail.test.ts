import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { boundaries,parseRoom } from '../src/world/room';
import { RAIL,rail } from '../src/world/expedition-rail';
import { temple } from '../src/world/expedition-temple';
import { RAIL_STEPS,SOGD_RAIL } from '../src/world/sogd-shutters';

test('d190/d192 align on dry floors and both grille faces require the Temple lamp',()=>{
  for(const [room,edge,gate,y] of [[temple,0,1,23],[rail,59,58,40]] as const){
    const {map,ents}=parseRoom(room);
    expect(ents).toContainEqual({type:'gate',x:gate,y,h:5,flag:'temple:open',style:'light'});
    for(let j=y;j<y+5;j++){
      expect(map.get(edge,j)).toBe(T.EMPTY);
      expect(map.get(gate,j)).toBe(T.EMPTY);
    }
    expect([map.get(edge,y+5),map.get(gate,y-1),map.get(gate,y+5)]).toEqual(Array(3).fill(T.SOLID));
  }
});

test('the native bowl and all thirteen copper steps share one uninterrupted floor',()=>{
  const {map,ents}=parseRoom(rail);
  const [x,y]=RAIL.bowl;
  expect(ents.filter(e=>e.type==='sogdRail')).toEqual([{type:'sogdRail',x,y}]);
  for(let i=x-RAIL_STEPS;i<=x;i++)
    expect([map.get(i,y-1),map.get(i,y),map.get(i,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents).toContainEqual({type:'crystal',x:53,y:44});
  expect(ents).toContainEqual({type:'gate',x:RAIL.counterweight,y:41,h:4,flag:SOGD_RAIL,style:'shutter'});
  expect([map.get(25,40),map.get(25,41),map.get(25,44),map.get(25,45)])
    .toEqual([T.SOLID,T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.some(e=>e.type==='secret')).toBe(false);
});

test('the Temple face and earned Daylight aperture are cut, the future Line remains stone',()=>{
  const {map}=parseRoom(rail);
  for(const b of boundaries(rail)) for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const cut=x===59&&y>=40&&y<=44 || y===50&&x>=RAIL.daylightMouth&&x<RAIL.daylightMouth+4;
    expect(map.get(x,y),`${x},${y}`).toBe(cut?T.EMPTY:T.SOLID);
  }
});
