import { expect, test, vi } from 'vitest';
import type { Play } from '../src/game/play';
import { T } from '../src/engine/tilemap';
import { deep } from '../src/world/expedition-deep';
import { stair, STAIR_CACHE } from '../src/world/expedition-stair';
import { NAHANG_ROUTE } from '../src/world/expedition-nahang';
import { boundaries, parseRoom } from '../src/world/room';

const t = deep.find(r => r.id === 'l_tunnel')!;

test('Panjakent lake shutters both use a saved win and join over five wet tiles', () => {
  for (const [room, x, y] of [[t, 0, 40], [stair, 59, 23]] as const) {
    const { map, ents } = parseRoom(room);
    expect(ents.filter(e => e.type === 'gate' && e.flag === NAHANG_ROUTE)).toEqual([
      { type: 'gate', x, y, h: 5, flag: 'all:boss:nahang', style: 'bars' },
    ]);
    expect(map.get(x, y - 1)).toBe(T.SOLID);
    expect(map.get(x, y + 5)).toBe(T.SOLID);
    for (let i = 0; i < 5; i++) expect(map.get(x, y + i)).toBe(T.WATER);
  }
  expect(t.rows[39]!.slice(2, 11)).toBe('.........');
  expect(t.rows[40]!.slice(6, 10)).toBe('~~~~'); // breathable over the genuine return collar
});

test('future exits are physically solid; the optional blind cache has its own support and stable key', () => {
  const { ents, map } = parseRoom(stair);
  expect(ents).toEqual(expect.arrayContaining([
    { type: 'enemy', kind: 'crawler', x: 7, y: 10, patrol: 2.5 },
    { type: 'secret', key: 'secret:' + STAIR_CACHE, x: 55, y: 20, w: 4, h: 2 },
    { type: 'coins', key: 'coins:' + STAIR_CACHE, purse: true, x: 57, y: 21, amount: 28 },
  ]));
  for (const b of boundaries(stair)) for (let i = 0; i < b.length; i++) {
    const x = b.x + (b.dy ? i : 0), y = b.y + (b.dx ? i : 0);
    if ((x === 59 && y >= 23 && y <= 27)||(y===67&&x>=43&&x<=46)) continue; // the lake seam is checked above
    if (x === 0 && y >= 6 && y <= 10) {
      expect(map.get(x, y), 'the exact dry Watchtower opening').toBe(T.EMPTY);
      continue;
    }
    expect(map.get(x, y), `${b.side} ${x},${y}`).toBe(T.SOLID);
  }
  expect([map.get(57, 20), map.get(57, 21)]).toEqual([T.FAKE, T.FAKE]);
  expect(map.get(57, 22)).toBe(T.SOLID);
});

test('bevel beside Saodat’s cabin increases the submerged inside corner but preserves the dry berth', () => {
  const wreck = deep.find(r => r.id === 'l_wreck')!;
  const { map } = parseRoom(wreck);
  expect([map.get(6, 18), map.get(6, 19), map.get(7, 19)]).toEqual([T.WATER, T.WATER, T.WATER]);
  expect([map.get(7, 11), map.get(8, 12), map.get(22, 12)]).toEqual([T.SOLID, T.SOLID, T.SOLID]);
});


test('the actual 292-room Stair pairs open to Watch and require the exact saved testimony for Hall',async()=>{
  vi.stubEnv('PAMIR_WORLD','expedition');vi.resetModules();
  // gateOpen's module imports UI bitmap helpers; Node has no graphical canvas.
  // Stub only the unavailable graphics surface (as in the other runtime specs).
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  vi.stubGlobal('OffscreenCanvas',sink);vi.stubGlobal('document',sink);
  vi.stubGlobal('ImageData',class{readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  });
  try {
    const {allRooms,getRoom}=await import('../src/world/world');
    const {worldProfile}=await import('../src/world/world-selection');
    const {gateOpen}=await import('../src/game/entities/mech');
    const {newSave}=await import('../src/game/save');
    const {THRESHOLD}=await import('../src/world/panjakent-threshold');
    expect(worldProfile).toBe('expedition');
    expect(allRooms()).toHaveLength(292);
    const live=getRoom('r_stair')!,tower=getRoom('r_watch')!,hall=getRoom('r_hall1')!;
    const a=parseRoom(live),b=parseRoom(tower),c=parseRoom(hall);
    expect(live.x*30).toBe((tower.x+tower.w)*30);
    expect(live.y).toBe(tower.y);
    for(let y=6;y<=10;y++){
      expect(a.map.get(0,y)).toBe(T.EMPTY);
      expect(b.map.get(59,y)).toBe(T.EMPTY);
    }
    expect(a.map.get(0,11)).toBe(T.SOLID);
    expect(b.map.get(59,11)).toBe(T.SOLID);
    expect(a.ents.some(e=>e.type==='gate'&&e.x===0&&e.y<=10)).toBe(false);
    expect(b.ents.some(e=>e.type==='gate'&&e.x===59&&e.y<=10)).toBe(false);
    expect(live.x*30+43).toBe(hall.x*30+133);
    expect(live.y+live.h).toBe(hall.y);
    expect(Array.from({length:6},(_,i)=>a.map.get(42+i,67))).toEqual([T.SOLID,T.EMPTY,T.EMPTY,T.EMPTY,T.EMPTY,T.SOLID]);
    expect(Array.from({length:6},(_,i)=>c.map.get(132+i,0))).toEqual([T.SOLID,T.EMPTY,T.EMPTY,T.EMPTY,T.EMPTY,T.SOLID]);
    for(const [def,parsed,x,y] of [[live,a,43,65],[hall,c,133,1]] as const){
      const gate=parsed.ents.find(e=>e.type==='gate'&&e.x===x&&e.y===y);
      expect(gate).toEqual({type:'gate',x,y,w:4,h:1,flag:THRESHOLD.witnessed,style:'shutter'});
      const save=newSave(),wrong={'boss:nahang':1,l_hold_drained:1,l_boat_log:1,[THRESHOLD.lifted]:1};
      const actor={def,save} as Play;
      for(const raw of [undefined,0,-1]){
        save.flags=raw===undefined?{...wrong}:{...wrong,[THRESHOLD.witnessed]:raw};
        expect(gateOpen(actor,THRESHOLD.witnessed,[x,y])).toBe(false);
      }
      save.flags={'boss:nahang':1,[THRESHOLD.witnessed]:1};
      expect(gateOpen(actor,THRESHOLD.witnessed,[x,y])).toBe(true);
    }
  } finally {vi.unstubAllGlobals();vi.unstubAllEnvs();vi.resetModules();}
});
