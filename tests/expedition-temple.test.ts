import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { court } from '../src/world/expedition-court';
import { TEMPLE,temple } from '../src/world/expedition-temple';
import { boundaries,parseRoom } from '../src/world/room';

test('D187 and d191 are reciprocal dry floor-level seams',()=>{
  for(const [room,x] of [[temple,59],[court,0]] as const){
    const {map,ents}=parseRoom(room);
    expect(Array.from({length:5},(_,i)=>map.get(x,6+i))).toEqual(Array(5).fill(T.EMPTY));
    expect(map.get(x,11)).toBe(T.SOLID);
    expect(ents.some(e=>e.type==='gate'&&e.x===x)).toBe(false);
  }
  const {map}=parseRoom(temple);
  for(const b of boundaries(temple)) for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const opening=(x===59&&y>=6&&y<=10)||(x===0&&y>=23&&y<=27);
    expect(map.get(x,y),`${x},${y}`).toBe(opening?T.EMPTY:T.SOLID);
  }
});

test('the lamp uses an explicit real-Light contract; the separate service deck is occluded',()=>{
  const {map,ents}=parseRoom(temple);
  expect(ents.filter(e=>e.type==='lamp')).toEqual([
    {type:'lamp',x:21,y:8,flag:'temple',need:1,requiresLight:true,persist:true},
  ]);
  expect(ents.filter(e=>e.type==='gate')).toEqual([
    {type:'gate',x:1,y:23,h:5,flag:'temple:open',style:'light'},
    {type:'gate',x:15,y:5,h:4,flag:'temple:open',style:'light'},
  ]);
  expect([map.get(15,4),map.get(15,5),map.get(15,8),map.get(15,9)]).toEqual([T.SOLID,T.EMPTY,T.EMPTY,T.SOLID]);
  expect([map.get(21,9),map.get(21,10),map.get(21,11),map.get(21,12),map.get(21,13),map.get(21,14)])
    .toEqual([T.SOLID,T.SOLID,T.SOLID,T.EMPTY,T.EMPTY,T.ONEWAY]);
});

test('old heart, fresco and optional cache addresses remain separate',()=>{
  const {map,ents}=parseRoom(temple);
  expect(ents).toContainEqual({type:'heart',key:TEMPLE.heart,x:5,y:8});
  expect(ents).toContainEqual({type:'fresco',id:TEMPLE.fresco,x:9,y:8});
  expect(ents).toContainEqual({type:'secret',key:TEMPLE.secret,x:51,y:27,w:5,h:2});
  expect(ents).toContainEqual({type:'coins',key:TEMPLE.purse,purse:true,x:53,y:28,amount:30});
  expect([map.get(53,27),map.get(53,28),map.get(53,29)]).toEqual([T.FAKE,T.FAKE,T.SOLID]);
});
