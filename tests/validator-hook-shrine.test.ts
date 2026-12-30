import { expect, test } from 'vitest';
import { HOOK_SHRINE_LAYOUT, HOOK_SHRINE_PROOFS, makeHookShrine } from '../src/world/expedition-hook-shrine';
import { validateWorld } from '../src/world/validator';
import { parseRoom } from '../src/world/room';
import { TILE } from '../src/config';
import { Player } from '../src/game/player';
import { mask, run, TestHost } from './helpers';

function shrine(closedRelease = false) {
  const d = makeHookShrine();
  d.ents!.push({type:'save',x:39,y:10});
  for (const flag of HOOK_SHRINE_PROOFS)
    d.ents!.push({type:'lever',x:HOOK_SHRINE_LAYOUT.start[0],y:HOOK_SHRINE_LAYOUT.start[1],flag});
  if (closedRelease) {
    // The point is still visible from ground, but a low rock shelf through
    // the upper edge of the player's body prevents the native anchor snap.
    const row = d.rows[5]!;
    d.rows[5] = row.slice(0, 44) + '#' + row.slice(45);
  }
  return d;
}

test('with exact Shrine geometry, native Dash attaches, snaps to the practice ring and settles from either side', () => {
  const {map} = parseRoom(shrine());
  for (const from of [39,49]) {
    const h = new TestHost(map,['hook']);
    const p = new Player();
    const ring = {x:44.5*TILE,y:6.5*TILE,active:true};
    h.anchors = () => [ring];
    p.place((from+.5)*TILE-p.body.w/2,11*TILE-p.body.h);
    run(p,h,3,()=>0);
    run(p,h,1,()=>mask('dash'));
    expect(p.state).toBe('hook');
    for(let i=0;i<55&&p.state==='hook';i++)run(p,h,1,()=>0);
    expect([p.state,p.cx,p.cy]).toEqual(['normal',ring.x,ring.y]);
    run(p,h,80,()=>0);
    expect([p.bottom,p.onGround,p.inWater]).toEqual([11*TILE,true,false]);
    expect(h.events.filter(e=>e==='hazard'||e==='drown')).toEqual([]);
  }
});

test('validator must recognize a safe native practice ring recovery to the Shrine save', () => {
  const d = shrine();
  const report = validateWorld([d],{start:d.id,debugNode:/p_shrine \(44,6\) \[a\]/});
  expect(report.order).toContain('ab:hook (p_shrine)');
  expect(report.warnings.some(w=>w.startsWith('edges p_shrine (44,6) [a] ->'))).toBe(true);
  expect(report.errors).toEqual([]);
});

test('the practice-ring replay cannot fabricate a return where the native snap is blocked', () => {
  const d = shrine(true);
  const report = validateWorld([d],{start:d.id,debugNode:/p_shrine \(44,6\) \[a\]/});
  expect(report.order).toContain('ab:hook (p_shrine)');
  expect(report.errors).toContainEqual(expect.stringMatching(/Софтлок.*p_shrine \(44,6\) \[a\]/));
});

test('a native landing behind an unopened save gate is still a softlock', () => {
  const d = shrine();
  for (const e of d.ents!) {
    if (e.type === 'start' || e.type === 'lever') { e.x = 31; e.y = 10; }
    if (e.type === 'save') e.x = 28;
  }
  d.ents!.push({type:'gate',x:30,y:4,w:1,h:7,flag:'unavailable-test-key'});
  const report = validateWorld([d],{start:d.id,debugNode:/p_shrine \(44,6\) \[a\]/});
  expect(report.order).toContain('ab:hook (p_shrine)');
  expect(report.warnings).toContainEqual(expect.stringMatching(/edges p_shrine \(44,6\) \[a\].*\(44,10\) \[g\]/));
  expect(report.errors).toContainEqual(expect.stringMatching(/Софтлок.*p_shrine/));
});
