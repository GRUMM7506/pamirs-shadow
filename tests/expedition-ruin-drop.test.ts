import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { wrapText } from '../src/gfx/font';
import { bronze } from '../src/world/expedition-bronze';
import { RUIN_DROP_LAYOUT as drop,ruinDrop } from '../src/world/expedition-ruin-drop';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,CELL_W,parseRoom } from '../src/world/room';

test('d210 and d212 share the same anchored cut and persisted victory on both faces',()=>{
  expect(drop.gate).toBe('all:boss:bronze');
  expect(bronze.x*CELL_W+drop.hallMouth).toBe(ruinDrop.x*CELL_W+drop.roomMouth);
  for(const [r,edge,gate,mouth,treads] of [[bronze,33,32,drop.hallMouth,drop.hallTreads],[ruinDrop,0,1,drop.roomMouth,drop.roomTreads]] as const){
    const {map,ents}=parseRoom(r);
    expect(ents).toContainEqual({type:'gate',x:mouth,y:gate,w:4,h:1,flag:drop.gate,style:'shutter'});
    for(let x=mouth;x<mouth+4;x++){
      expect(map.get(x,edge)).toBe(T.EMPTY);
      expect(map.get(x,gate)).toBe(T.EMPTY);
      for(const f of treads)expect(map.get(x,f)).toBe(T.ONEWAY);
    }
    for(const x of [mouth-1,mouth+4])expect(map.get(x,gate)).toBe(T.SOLID);
  }
  for(const keyset of [previewOpenings(bronze,ruinDrop,4,2),previewOpenings(ruinDrop,bronze,0,-1)]){
    expect(keyset).toHaveLength(3);
    for(const r of keyset)expect(r.gates).toEqual([drop.gate]);
  }
});

test('the Drop preserves legacy heart and secret identities but keeps them off the dry return',()=>{
  const {map,ents}=parseRoom(ruinDrop);
  expect(ents).toContainEqual({type:'start',x:21,y:10});
  expect(map.get(21,11)).toBe(T.SOLID);
  expect(ents.filter(e=>e.type==='heart')).toEqual([{type:'heart',x:52,y:6,key:'heart:r_deep:5,3'}]);
  expect(map.get(52,7)).toBe(T.ONEWAY);
  expect(ents.filter(e=>e.type==='secret')).toEqual([{type:'secret',x:79,y:27,w:6,h:2,key:'secret:r_deep:3,12'}]);
  expect(ents).toContainEqual({type:'coins',x:82,y:28,key:'coins:r_deep:3,12',purse:true,amount:30});
  expect(map.get(82,28)).toBe(T.FAKE);
  expect(map.get(85,28)).toBe(T.SOLID); // tie the disguised niche to the real foundation
  expect(map.get(82,29)).toBe(T.SOLID);
  expect(ents).toContainEqual({type:'enemy',kind:'bat',x:82,y:22});
  expect(map.get(82,20)).toBe(T.SOLID);
});

test('the west and upper corridors stay open, with a separately gated cave aperture',()=>{
  const {map,ents}=parseRoom(ruinDrop);
  for(const b of boundaries(ruinDrop)) for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const open=y===0&&x>=13&&x<=16 || x===0&&y>=6&&y<=10 || y===33&&x>=73&&x<=76;
    expect(map.get(x,y),`${x},${y}`).toBe(open?T.EMPTY:T.SOLID);
  }
  expect(ents.filter(e=>e.type==='gate')).toHaveLength(2);
  expect(ents).toContainEqual({type:'gate',x:73,y:32,w:4,h:1,flag:'sogd_public:open',style:'shutter'});
  for(const sign of ents.filter(e=>e.type==='sign')) for(const text of [sign.text,sign.textTg,sign.textEn]){
    if(typeof text!=='string'||!text)throw new Error('Missing Drop sign translation');
    expect(wrapText(text,170).length,text).toBeLessThanOrEqual(5);
  }
});
