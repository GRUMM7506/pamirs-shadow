import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { COURT,court } from '../src/world/expedition-court';
import { hall } from '../src/world/expedition-hall';
import { THRESHOLD } from '../src/world/panjakent-threshold';
import { YARD,yard } from '../src/world/expedition-yard';
import { boundaries,parseRoom } from '../src/world/room';

test('Hall meets the residential Court on matching dry floors without a new requirement',()=>{
  for(const [r,x,y] of [[hall,0,6],[court,89,23]] as const){
    const {map,ents}=parseRoom(r);
    expect(Array.from({length:5},(_,j)=>map.get(x,y+j))).toEqual(Array(5).fill(T.EMPTY));
    expect(map.get(x,y+5)).toBe(T.SOLID);
    expect(ents.some(e=>e.type==='gate'&&e.x===x)).toBe(false);
  }
});

test('Yard and Court are linked with reciprocal witnessed grilles and dry standing room',()=>{
  for(const [r,x,edge,gate,board] of [[yard,YARD.courtMouth,50,48,45],[court,COURT.lowerMouth,17,18,23]] as const){
    const {map,ents}=parseRoom(r);
    expect(ents).toContainEqual({type:'gate',x,y:gate,w:4,h:1,flag:THRESHOLD.witnessed,style:'shutter'});
    expect(Array.from({length:4},(_,i)=>map.get(x+i,edge))).toEqual(Array(4).fill(T.EMPTY));
    expect(Array.from({length:4},(_,i)=>map.get(x+i,board))).toEqual(Array(4).fill(T.ONEWAY));
  }
});

test('future Court faces are solid and the historic discovery has separate mail and coin contracts',()=>{
  const {map,ents}=parseRoom(court);
  for(const b of boundaries(court)) for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const open=x===89&&y>=23&&y<=27||x===0&&y>=6&&y<=10||y===17&&x>=COURT.lowerMouth&&x<COURT.lowerMouth+4||y===67&&x>=COURT.marketMouth&&x<COURT.marketMouth+4;
    expect(map.get(x,y),`${x},${y}`).toBe(open?T.EMPTY:T.SOLID);
  }
  expect(ents.filter(e=>e.type==='qitem')).toEqual([
    {type:'qitem',x:COURT.letter[0],y:COURT.letter[1],id:'let_bolo'},
  ]);
  expect([map.get(71,58),map.get(71,59)]).toEqual([T.EMPTY,T.SOLID]);
  expect([map.get(30,58),map.get(31,58),map.get(32,58),map.get(31,66)]).toEqual(Array(4).fill(T.SOLID));
  expect(Array.from({length:6},(_,i)=>map.get(78,51+i))).toEqual(Array(6).fill(T.SOLID));
  expect(ents).toContainEqual({type:'secret',key:COURT.cache,x:82,y:60,w:4,h:2});
  expect(ents).toContainEqual({type:'coins',key:COURT.purse,purse:true,x:84,y:61,amount:26});
  expect([map.get(84,60),map.get(84,61),map.get(84,62)]).toEqual([T.FAKE,T.FAKE,T.SOLID]);
});
