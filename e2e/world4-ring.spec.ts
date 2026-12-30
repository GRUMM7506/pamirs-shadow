import { test, expect } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

type W = Window & { __dev: DevApi; __loop: Loop };

test('Кольцо · внутренний люк, шеврон, падение, прыжок обратно', async ({ page }) => {
  const dev=process.env.PREVIEW_DEV_URL;
  if(!dev)throw Error('Synthetic editable ring requires the isolated Vite DEV server (PREVIEW_DEV_URL)');
  await page.goto(new URL('/?world=classic&hd=1&room=k_entry',dev).href);
  await page.waitForFunction(() => !!(window as unknown as W).__dev?.play());
  const result = await page.evaluate(async () => {
    const { __dev: d, __loop: l } = window as unknown as W;
    l.stop();
    const p = d.play()!;
    if(p.slot!==-1||!p.disposablePreview)throw Error('Synthetic world must remain a disposable editor preview');
    const before=localStorage.getItem('pamir_shadow_slot_0');
    const url = '/src/world/world.ts';
    const { putRoom } = await import(/* @vite-ignore */ url) as typeof import('../src/world/world');
    // Only in this test page. A small balcony inside a separate shaft enclosed by a ring.
    const rows = Array<string>(51).fill('#'.repeat(90));
    for (let y = 6; y <= 16; y++) rows[y] = '#'.repeat(42) + (y === 15 ? '=' : '.').repeat(6) + '#'.repeat(42);
    const inner = Array<string>(17).fill('#'.repeat(30));
    for (let y = 0; y < 2; y++) inner[y] = '#'.repeat(12) + '.'.repeat(6) + '#'.repeat(12);
    putRoom({id:'test_ring', zone:'caves', x:101, y:101, w:3, h:3, footprint:['111','101','111'], rows});
    putRoom({id:'test_well', zone:'caves', x:102, y:102, w:1, h:1, rows:inner});
    d.tp('test_ring',45,14);
    d.drive([['',15]]);
    const mark = p.ents.find(e => 'exitShown' in e);
    const record = () => [p.def.id,p.player.cx,p.player.bottom,p.map.solidRect(p.player.x,p.player.y,10,20)];
    const start = record();
    d.drive([['down+jump',9],['down',30],['',20]]);
    const inside = record();
    d.drive([['jump',45],['',60]]);
    if(localStorage.getItem('pamir_shadow_slot_0')!==before)throw Error('Synthetic room leaked into an ordinary save');
    return [mark && mark.y + mark.h, start,inside,record()];
  });
  expect(result).toEqual([272,['test_ring',728,240,false],['test_well',248,32,false],['test_ring',728,240,false]]);
});
