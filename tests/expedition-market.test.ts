import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { boundaries,parseRoom } from '../src/world/room';
import { COURT,court } from '../src/world/expedition-court';
import { daylight } from '../src/world/expedition-daylight';
import { CRYPT_MOUTH } from '../src/world/expedition-crypt';
import { MARKET,market } from '../src/world/expedition-market';
import { SOGD_SHUTTERS } from '../src/world/sogd-shutters';

test('d195/d197 share dry floors and require the actual Daylight shutters',()=>{
  for(const [room,edge,gate,y] of [[daylight,59,58,40],[market,0,1,23]] as const){
    const {map,ents}=parseRoom(room);
    expect(ents).toContainEqual({type:'gate',x:gate,y,h:5,flag:SOGD_SHUTTERS,style:'shutter'});
    for(let j=y;j<y+5;j++)expect(map.get(edge,j)).toBe(T.EMPTY);
    expect([map.get(edge,y+5),map.get(gate,y-1),map.get(gate,y+5)]).toEqual(Array(3).fill(T.SOLID));
  }
});

test('d189/d200 are always open and keep stable one-way landings on both sides',()=>{
  for(const [room,x,edge,landing] of [[court,COURT.marketMouth,67,64],[market,MARKET.courtMouth,17,19]] as const){
    const {map,ents}=parseRoom(room);
    for(let i=0;i<4;i++){
      expect(map.get(x+i,edge)).toBe(T.EMPTY);
      expect(map.get(x+i,landing)).toBe(T.ONEWAY);
      expect(ents.some(e=>e.type==='gate'&&x+i>=e.x&&x+i<e.x+Number(e.w??1)&&edge>=e.y&&edge<e.y+Number(e.h??1))).toBe(false);
    }
  }
});

test('the Market has a safe real samovar and separate quiet native cast, guard, and cache',()=>{
  const {map,ents}=parseRoom(market);
  expect(ents).toContainEqual({type:'save',x:95,y:27});
  expect(ents).toContainEqual({type:'start',x:95,y:27});
  expect(ents).toContainEqual({type:'npc',x:9,y:27,id:'sogdian'});
  expect(ents).toContainEqual({type:'merchant',x:114,y:27,shop:'ruins'});
  expect(ents).toContainEqual({type:'marketMeasure',x:126,y:36,part:'zarrina'});
  expect(ents.filter(e=>e.type==='enemy')).toEqual([{type:'enemy',kind:'shield',x:8,y:45,patrol:2}]);
  expect([map.get(126,37),map.get(8,46),map.get(139,43),map.get(139,44),map.get(139,45)])
    .toEqual([T.SOLID,T.SOLID,T.FAKE,T.FAKE,T.SOLID]);
  expect(ents).toContainEqual({type:'coins',key:'coins:'+MARKET.cache,purse:true,x:139,y:44,amount:32});
  for(const b of boundaries(market)) for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const cut=(x===0||x===149)&&y>=23&&y<=27 || y===17&&x>=MARKET.courtMouth&&x<MARKET.courtMouth+4 || y===50&&x>=CRYPT_MOUTH&&x<CRYPT_MOUTH+4;
    expect(map.get(x,y),`${x},${y}`).toBe(cut?T.EMPTY:T.SOLID);
  }
});
