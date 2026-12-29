import { expect, test } from 'vitest';
import {EXPEDITION} from '../src/world/expedition';
import {RUINS_PALM_ROOM,RUINS_PALM_ENTRY_GATE,RUINS_PALM_LAYOUT as PALM} from '../src/world/palm-route';
import {previewOpenings} from '../src/world/preview-passages';
import { T } from '../src/engine/tilemap';
import { hall, HALL_FIRE_TREADS, HALL_SHRINE_MOUTH } from '../src/world/expedition-hall';
import { shrine, SHRINE_CACHE, SHRINE_MOUTH, SHRINE_RETURN } from '../src/world/expedition-shrine';
import { THRESHOLD } from '../src/world/panjakent-threshold';
import { boundaries, parseRoom } from '../src/world/room';

test('the dry fire-shaft opens both ways without a permission gate', () => {
  const h=parseRoom(hall);
  const s=parseRoom(shrine);
  for(let i=0;i<4;i++){
    const hx=HALL_SHRINE_MOUTH+i, sx=SHRINE_MOUTH+i;
    expect(h.map.get(hx,50)).toBe(T.EMPTY);
    expect(s.map.get(sx,0)).toBe(T.EMPTY);
    expect(s.map.get(sx,2)).toBe(T.ONEWAY);
    expect(h.ents.some(e=>e.type==='gate'&&e.y>=16&&hx>=e.x&&hx<e.x+Number(e.w??1))).toBe(false);
    expect(s.ents.some(e=>e.type==='gate'&&e.y<2&&sx>=e.x&&sx<e.x+Number(e.w??1))).toBe(false);
  }
  for (const f of HALL_FIRE_TREADS) {
    expect(h.map.get(138,f)).toBe(T.ONEWAY);
    expect(h.map.get(134,f)).toBe(T.EMPTY);
    // с правой лестницы на уровне 20 открывается ниша каменщиков (masonsRest)
    expect(h.map.get(142,f)).toBe(f===20?T.EMPTY:T.SOLID);
  }
  const live=EXPEDITION.find(r=>r.id===shrine.id)!,palm=EXPEDITION.find(r=>r.id===RUINS_PALM_ROOM)!;
  const [x,t,b]=PALM.shrine,[ex,et,eb]=PALM.east;
  expect(palm.secret).toBe(true);
  expect(live.ents?.filter(e=>e.type==='gate'&&e.flag===RUINS_PALM_ENTRY_GATE)).toEqual([{type:'gate',x,y:t,w:1,h:b-t+1,flag:RUINS_PALM_ENTRY_GATE,style:'stone'}]);
  expect(palm.ents?.filter(e=>e.type==='gate'&&e.flag===RUINS_PALM_ENTRY_GATE)).toEqual([{type:'gate',x:ex,y:et,w:1,h:eb-et+1,flag:RUINS_PALM_ENTRY_GATE,style:'stone'}]);
  expect(previewOpenings(live,palm,-1,0)).toEqual([]);
  expect(previewOpenings(palm,live,2,1).map(o=>o.gates)).toEqual(Array(4).fill([RUINS_PALM_ENTRY_GATE]));
  const current=parseRoom(live);
  for(const edge of boundaries(live))for(let i=0;i<edge.length;i++){
    const tx=edge.x+(edge.dx?0:i),ty=edge.y+(edge.dy?0:i);
    expect(current.map.get(tx,ty),`live ${tx},${ty}`).toBe(ty===0&&tx>=SHRINE_MOUTH&&tx<SHRINE_MOUTH+4||ty===33&&tx>=43&&tx<=46||tx===x&&ty>=t&&ty<=b?T.EMPTY:T.SOLID);
  }
  expect(current.ents.filter(e=>e.flag!==RUINS_PALM_ENTRY_GATE)).toEqual(s.ents);
  for (const b of boundaries(shrine)) for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0), y=b.y+(b.dx?i:0);
    expect(s.map.get(x,y)).toBe((y===0&&x>=SHRINE_MOUTH&&x<SHRINE_MOUTH+4 || y===33&&x>=43&&x<=46) ? T.EMPTY : T.SOLID);
  }
});

test('the bowl, the real lamp, and the hidden ash pocket are independent', () => {
  const {map,ents}=parseRoom(shrine);
  expect(ents.filter(e=>e.type==='shrine')).toEqual([
    {type:'shrine',x:54,y:13,ability:'light',need:THRESHOLD.witnessed},
  ]);
  expect(ents).toContainEqual({type:'lamp',x:47,y:13,flag:SHRINE_RETURN,need:1,requiresLight:true,persist:true});
  expect(ents).toContainEqual({type:'gate',x:40,y:10,w:1,h:4,flag:SHRINE_RETURN+':open',style:'shutter'});
  expect([map.get(40,14),map.get(40,18),map.get(40,19),map.get(40,22),map.get(40,23)])
    .toEqual([T.SOLID,T.EMPTY,T.EMPTY,T.EMPTY,T.ONEWAY]);
  expect(ents).toContainEqual({type:'start',x:7,y:10});
  expect(ents).toContainEqual({type:'secret',key:'secret:'+SHRINE_CACHE,x:42,y:26,w:4,h:2});
  expect(ents).toContainEqual({type:'coins',key:'coins:'+SHRINE_CACHE,purse:true,x:44,y:27,amount:28});
  expect([map.get(44,26),map.get(44,27),map.get(44,28)]).toEqual([T.FAKE,T.FAKE,T.SOLID]);
});
