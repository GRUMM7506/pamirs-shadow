import { expect, test } from 'vitest';
import { TILE } from '../src/config';
import { Player } from '../src/game/player';
import { LAKE_THREADS_LAYOUT as L, makeLakeThreads, threadsCheckpoint } from '../src/world/expedition-lake-threads';
import { WATER_GAUGE_WEST } from '../src/world/expedition-water-gauge';
import { boundaries, checkRoomShape, parseRoom } from '../src/world/room';
import { mask, TestHost } from './helpers';

test('only paired atlas faces are cut; their native gate is symmetric',()=>{
  for (const [w,e] of [[false,false],[true,false],[true,true]] as const) {
    const r=makeLakeThreads(w,e);
    expect(checkRoomShape(r)).toEqual([]);
    expect(r.footprint).toEqual(['111100','000111']);
    for (const b of boundaries(r)) for (let i=0;i<b.length;i++) {
      const x=b.x+(b.dy?i:0), y=b.y+(b.dx?i:0);
      expect(r.rows[y]![x]).toBe((w&&x===0&&y>=6&&y<=10)||(e&&x===179&&y>=23&&y<=27)?'.':'#');
    }
    expect(r.ents?.filter(x=>x.type==='gate').map(x=>x.flag))
      .toEqual(Array.from({length:Number(w)+Number(e)},()=>WATER_GAUGE_WEST));
  }
  const save={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1},bosses:['dark'],abilities:['swim','double']};
  expect(threadsCheckpoint(save)).toBe('l_weight');
  expect(threadsCheckpoint({...save,flags:{...save.flags,[WATER_GAUGE_WEST]:1}})).toBe('l_threads');
});

test('working floats have clear standing room; there is no collision in the upper rigging',()=>{
  const r=makeLakeThreads(true,true);
  for (const [l,rr,y] of L.floats) {
    expect(r.rows[y]!.slice(l,rr+1)).toBe('='.repeat(rr-l+1));
    expect(r.rows[y-1]!.slice(l,rr+1)).toBe('.'.repeat(rr-l+1));
    expect(r.rows[y-2]!.slice(l,rr+1)).toBe('.'.repeat(rr-l+1));
  }
  expect(r.rows[5]!.slice(24,89)).not.toContain('=');
  expect(r.rows[11]!.slice(48,56)).toBe('########');
});

test('the service rungs rise and drop with the ordinary Player in both directions',()=>{
  const h=new TestHost(parseRoom(makeLakeThreads(true,true)).map,[]), p=new Player();
  p.place(108.5*TILE-p.body.w/2,28*TILE-p.body.h);
  const held=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){ h.input.feed(mask(...keys)); p.update(h); }
  };
  for(const floor of [25,22,19,16,13]){
    held(35,'jump'); held(10);
    expect(p.bottom/TILE).toBe(floor);
  }
  for(const floor of [16,19,22,25,28]){
    held(22,'down'); held(9);
    expect(p.bottom/TILE).toBe(floor);
  }
  expect(h.events.some(e=>e==='hazard'||e==='drown'||e==='djump')).toBe(false);
});

test('the first gap rewards a real jump in either direction; a missed gap still allows surfacing',()=>{
  const h=new TestHost(parseRoom(makeLakeThreads(true,true)).map,['swim']), p=new Player();
  const tick=(...keys:Parameters<typeof mask>)=>{h.input.feed(mask(...keys)); p.update(h);};
  const drive=(n:number,...keys:Parameters<typeof mask>)=>{for(let i=0;i<n;i++)tick(...keys);};
  const place=(x:number,y:number)=>p.place(x*TILE-p.body.w/2,y*TILE-p.body.h);
  place(28.1,10);
  drive(5,'right');
  drive(34,'jump','right'); drive(12);
  expect(p.bottom/TILE).toBe(10);
  expect(p.cx/TILE).toBeGreaterThan(34);
  place(35.9,10);
  drive(5,'left');
  drive(34,'jump','left'); drive(12);
  expect(p.bottom/TILE).toBe(10);
  expect(p.cx/TILE).toBeLessThan(30);
  for (const x of [31.5,87.5]) {
    place(x,14);
    p.air = 350;
    for(let i=0;i<100&&p.air<600;i++)tick('up');
    expect(p.air).toBe(600);
  }
  expect(h.events.some(e=>e==='hazard'||e==='drown')).toBe(false);
});

test('actual Spur and Nets vice versa are paired at the live five-tile west seam',async()=>{
  const {brokenSpur}=await import('../src/world/expedition-broken-spur');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const nets=makeLakeThreads(true,false);
  for(const p of [previewOpenings(brokenSpur,nets,5,0),previewOpenings(nets,brokenSpur,-1,0)]){
    expect(p).toHaveLength(4);
    expect(p.every(s=>!s.verticalTravel&&s.gates[0]===WATER_GAUGE_WEST)).toBe(true);
  }
});
