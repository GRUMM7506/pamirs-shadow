import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { wrapText } from '../src/gfx/font';
import { BRONZE_CRYPT_GATE,BRONZE_LAYOUT,bronze } from '../src/world/expedition-bronze';
import { crypt } from '../src/world/expedition-crypt';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,CELL_H,parseRoom } from '../src/world/room';

test('Bronze d206 & d208 are aligned and their preview uses the same persisted two flags',()=>{
  expect(BRONZE_CRYPT_GATE).toBe('all:crypt:open,r_sogd_shutters');
  expect(crypt.y*CELL_H+29).toBe(bronze.y*CELL_H+12);
  for(const [a,b,edge,gate,f] of [[crypt,bronze,59,58,29],[bronze,crypt,0,1,12]] as const){
    const {map,ents}=parseRoom(a);
    expect(ents).toContainEqual({type:'gate',x:gate,y:f-7,h:7,flag:BRONZE_CRYPT_GATE,style:'shutter'});
    expect(map.get(gate,f-8)).toBe(T.SOLID);
    for(let dy=1;dy<=7;dy++){
      expect(map.get(edge,f-dy)).toBe(T.EMPTY);
      expect(map.get(gate,f-dy)).toBe(T.EMPTY);
    }
    expect(map.get(edge,f)).toBe(T.SOLID);
    const otherCell=b===crypt?b.x+1:b.x;
    const routes=previewOpenings(a,b,otherCell-a.x,bronze.y-a.y);
    expect(routes).toHaveLength(6);
    for(const r of routes)expect(r.gates).toEqual([BRONZE_CRYPT_GATE]);
  }
});

test('the arena shutters are independent temporary combat grilles on a solid dry floor',()=>{
  expect(bronze).toMatchObject({boss:'bronze',music:'boss4'});
  const {map,ents}=parseRoom(bronze);
  const {left,right,gateTop,floor,startX,bossX}=BRONZE_LAYOUT;
  for(const x of [left,right]){
    expect(ents).toContainEqual({type:'gate',x,y:gateTop,h:floor-gateTop,flag:'boss:bronze',style:'shutter'});
    expect(map.get(x,gateTop-1)).toBe(T.SOLID);
    for(let y=gateTop;y<floor;y++)expect(map.get(x,y)).toBe(T.EMPTY);
  }
  for(let x=0;x<=right;x++)expect(map.get(x,floor)).toBe(T.SOLID);
  expect(ents).toContainEqual({type:'start',x:startX,y:floor-1});
  expect(ents).toContainEqual({type:'boss',boss:'bronze',x:bossX,y:floor-1});
  expect(startX).toBeLessThan(left-5);
});

test('Well connects at the far-east mouth, the lower cut is scoped and lookout cache is off the combat floor',()=>{
  const {map,ents}=parseRoom(bronze);
  for(const b of boundaries(bronze)) for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const open=x===0&&y>=5&&y<12 || y===33&&x>=133&&x<=136 || x===239&&y>=6&&y<=10;
    expect(map.get(x,y),`${x},${y}`).toBe(open?T.EMPTY:T.SOLID);
  }
  for(const f of [13,14])expect(map.get(55,f)).toBe(T.FAKE);
  expect(map.get(55,15)).toBe(T.SOLID);
  expect(map.get(50,12)).toBe(T.ONEWAY);
  expect(ents).toContainEqual({type:'coins',x:55,y:14,key:'coins:'+BRONZE_LAYOUT.cache,purse:true,amount:30});
});

test('both wall signs fit, stand outside combat, and the memorial follows victory',()=>{
  const {ents}=parseRoom(bronze);
  const signs=ents.filter(e=>e.type==='sign');
  expect(signs).toHaveLength(3);
  expect(signs[0]).toMatchObject({x:9,y:11,unlessFlag:'boss:bronze'});
  expect(signs[1]).toMatchObject({x:56,y:11,afterFlag:'boss:bronze'});
  expect(signs[2]).toMatchObject({x:128,y:11,afterFlag:'boss:bronze'});
  for(const sign of signs) for(const text of [sign.text,sign.textTg,sign.textEn]){
    if(typeof text!=='string'||!text)throw new Error('Missing Bronze Hall sign translation');
    expect(wrapText(text,170).length,text).toBeLessThanOrEqual(5);
  }
});
