import { expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { checkAtlas } from '../src/world/check-atlas';
import { buildAtlas } from '../src/world/atlas';
import { EXPEDITION } from '../src/world/expedition';
import { boundaries, CELL_H, CELL_W, checkRoomShape, ownsCell } from '../src/world/room';
import plan from '../src/world/atlas-plan.json';

test('the atlas covers the full plan without editing the story world', () => {
  const source = JSON.parse(readFileSync('docs/WORLD_4_EXPEDITION.json','utf8'));
  const before = structuredClone(EXPEDITION);
  const atlas = buildAtlas(EXPEDITION);
  expect(EXPEDITION).toEqual(before);
  expect(atlas).toHaveLength(292);
  expect(new Set(atlas.map(r => r.id)).size).toBe(292);
  expect(new Set(atlas.map(r => r.zone)).size).toBe(10);
  const cells = new Map<string, typeof atlas[number]>();
  for (const r of atlas) {
    const original = source.rooms.find((p: {id:string}) => p.id === r.id);
    expect([r.zone,r.x,r.y,r.w,r.h,r.footprint],r.id).toEqual([original.zone,original.x,original.y,original.w,original.h,original.shape]);
    expect(checkRoomShape(r)).toEqual([]);
    for (let j=0;j<r.h;j++) for (let i=0;i<r.w;i++) if (ownsCell(r,i,j)) {
      const key = [r.x+i,r.y+j].join();
      if (cells.has(key)) throw Error(key+' overlaps '+r.id);
      cells.set(key,r);
    }
  }
  expect(cells.size).toBe(1644);
  const adjacency = new Map<string,Set<string>>();
  const errors:string[]=[];
  for (const r of atlas) {
    const neighbors = new Set<string>();
    adjacency.set(r.id,neighbors);
    for (const b of boundaries(r)) for(let k=0;k<b.length;k++) {
      const x = b.x + (b.dx ? 0 : k), y = b.y + (b.dy ? 0 : k);
      if (r.rows[y][x]==='#') continue;
      const dest = cells.get([r.x+b.i+b.dx,r.y+b.j+b.dy].join());
      if (!dest || dest.rows[y+b.dy+(r.y-dest.y)*CELL_H][x+b.dx+(r.x-dest.x)*CELL_W]==='#') {
        errors.push(r.id+' '+x+','+y+' → '+dest?.id);
      } else neighbors.add(dest.id);
    }
  }
  expect(errors.slice(0,15)).toEqual([]);
  for (const p of plan) {
    const original = source.rooms.find((r: {id:string}) => r.id === p.id);
    expect(original.doors.map((d:{side:string;at:number[];to:string})=>[d.side,...d.at,d.to])).toEqual(p.doors);
    for (const d of p.doors) expect(adjacency.get(p.id)?.has(String(d[3])),p.id+' → '+d[3]).toBe(true);
  }
  const seen = new Set(['c_roof']);
  for (const id of seen) for (const n of adjacency.get(id)!) seen.add(n);
  expect(seen.size).toBe(292);
  expect(checkAtlas(atlas, 'c_roof')).toMatchObject({reachableRooms:292, errors:[]});
  const terminal = atlas.find(r=>r.id==='rim_neon_end')!;
  terminal.rows=terminal.rows.map(row=>'#'+row.slice(1));
  const broken=checkAtlas(atlas,'c_roof');
  expect(broken.reachableRooms).toBeLessThan(292);
  expect(broken.errors.join(' ')).toContain('rim_neon_end');
});

test('atlas has its own draft, slot and world registry', async () => {
  const written = new Map<string,string>();
  vi.stubGlobal('localStorage',{setItem:(k:string,v:string)=>written.set(k,v)});
  vi.stubEnv('PAMIR_WORLD','atlas');
  vi.resetModules();
  try {
    const {allRooms}=await import('../src/world/world');
    const {DRAFT_KEY}=await import('../src/mod/keys');
    const {storeSet}=await import('../src/game/save');
    expect(allRooms().length).toBe(292);
    expect(DRAFT_KEY).toBe('atlas4:pamir_shadow_draft');
    storeSet('test','ok');
    expect(written.get('atlas4:test')).toBe('ok');
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
