import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { CRYPT_LAYOUT,CRYPT_MOUTH,crypt } from '../src/world/expedition-crypt';
import { market } from '../src/world/expedition-market';
import { boundaries,parseRoom } from '../src/world/room';

test('Market d198 and Crypt d207 are ungated aligned dry roof/floor apertures',()=>{
  for(const [room,row,floors] of [[market,50,[43,45,48]],[crypt,0,[2,5,8]]] as const){
    const {map,ents}=parseRoom(room);
    for(let x=CRYPT_MOUTH;x<CRYPT_MOUTH+4;x++){
      expect(map.get(x,row)).toBe(T.EMPTY);
      for(const f of floors)expect(map.get(x,f)).toBe(T.ONEWAY);
      expect(ents.some(e=>e.type==='gate'&&e.x===x)).toBe(false);
    }
  }
  expect(parseRoom(market).map.get(12,43)).toBe(T.SOLID); // storage guard still isolated west of the access stair.
});

test('its two lights preserve separate old save keys and a rock-mounted local grille',()=>{
  const {map,ents}=parseRoom(crypt);
  expect(ents.filter(e=>e.type==='lamp')).toEqual(CRYPT_LAYOUT.lamps.map(([x,y,legacyKey])=>({
    type:'lamp',flag:'crypt',need:2,requiresLight:true,persist:true,x,y,legacyKey,
  })));
  for(const [x,y] of CRYPT_LAYOUT.lamps){
    expect(map.get(x,y)).toBe(T.EMPTY);
    expect(map.get(x,y+1)).toBe(T.SOLID);
  }
  const [x,y]=CRYPT_LAYOUT.chamberGate;
  expect(ents).toContainEqual({type:'gate',x,y,h:5,flag:'crypt:open',style:'light'});
  expect(map.get(x,y-1)).toBe(T.SOLID);
  expect(map.get(x,y+5)).toBe(T.SOLID);
  for(let i=0;i<5;i++)expect(map.get(x,y+i)).toBe(T.EMPTY);
  expect(map.get(47,38)).toBe(T.SOLID); // Wick stair position under the second bowl is behind this barrier.
});

test('only the reciprocal Market and Bronze seams are cut, with the hidden gift off the main path',()=>{
  const {map,ents}=parseRoom(crypt);
  for(const b of boundaries(crypt)) for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const open=y===0&&x>=CRYPT_MOUTH&&x<CRYPT_MOUTH+4 || x===59&&y>=22&&y<29;
    expect(map.get(x,y),`${x},${y}`).toBe(open?T.EMPTY:T.SOLID);
  }
  expect(ents).toContainEqual({type:'start',x:20,y:10});
  expect(ents).toContainEqual({type:'enemy',kind:'wisp',x:49,y:45});
  expect(map.get(49,38)).toBe(T.SOLID);
  expect(map.get(53,45)).toBe(T.FAKE);
  expect(map.get(53,46)).toBe(T.FAKE);
  expect(map.get(53,47)).toBe(T.SOLID);
  expect(ents).toContainEqual({type:'coins',x:53,y:46,key:'coins:'+CRYPT_LAYOUT.cache,purse:true,amount:28});
});
