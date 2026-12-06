/** Скриншоты ключевых сцен в shots/: npm run shots [фильтр] */
import { mkdirSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { launch, newPage, startServer } from './browser';

type Dev = {
  tp(id: string, tx?: number, ty?: number): void;
  open(w: string): void;
  newGame(slot?: number): void;
  give(...a: string[]): void;
  skip(n: number): void;
  flag(k: string, v?: number): void;
};
const dev = (page: Page, fn: (d: Dev) => void): Promise<void> =>
  page.evaluate(`(${fn.toString()})(window.__dev)`) as Promise<void>;

interface Shot {
  name: string;
  query?: string;
  run: (page: Page) => Promise<void>;
}

const wait = (page: Page, ms: number): Promise<void> => page.waitForTimeout(ms);

const SHOTS: Shot[] = [
  { name: '01_title', query: '', run: async (p) => wait(p, 1500) },
  { name: '02_title_menu', query: '', run: async (p) => (await wait(p, 600), await p.keyboard.press('Enter'), wait(p, 700)) },
  { name: '03_slots', query: '', run: async (p) => (await wait(p, 600), await p.keyboard.press('Enter'), await wait(p, 300), await p.keyboard.press('Enter'), wait(p, 500)) },
  { name: '04_settings', query: '', run: async (p) => (await dev(p, (d) => d.open('title')), await wait(p, 600), await p.keyboard.press('ArrowDown'), await p.keyboard.press('ArrowDown'), await wait(p, 100), await p.keyboard.press('Enter'), wait(p, 400)) },
  { name: '05_roof', query: 'play=1', run: async (p) => wait(p, 1500) },
  { name: '06_market', query: 'room=c_market', run: async (p) => wait(p, 1200) },
  { name: '07_boss_intro', query: 'room=c_boss&ab=all', run: async (p) => (await dev(p, (d) => d.tp('c_boss', 20, 14)), wait(p, 1400)) },
  { name: '08_boss_fight', query: 'room=c_boss&ab=all', run: async (p) => (await dev(p, (d) => d.tp('c_boss', 20, 14)), wait(p, 5000)) },
  { name: '09_boss_bridge', query: 'room=v_bridge&ab=all', run: async (p) => (await dev(p, (d) => d.tp('v_bridge', 30, 8)), wait(p, 5000)) },
  { name: '10_boss_bronze', query: 'room=r_boss&ab=all', run: async (p) => (await dev(p, (d) => d.tp('r_boss', 30, 14)), wait(p, 5000)) },
  { name: '11_boss_leopard', query: 'room=p_peak&ab=all', run: async (p) => (await dev(p, (d) => d.tp('p_peak', 30, 14)), wait(p, 5000)) },
  { name: '12_boss_shadow', query: 'room=h_throne&ab=all', run: async (p) => (await dev(p, (d) => d.tp('h_throne', 15, 14)), wait(p, 5000)) },
  { name: '13_dialog', query: 'room=c_teahouse', run: async (p) => (await dev(p, (d) => d.open('npc:bobo')), wait(p, 2500)) },
  { name: '14_shop', query: 'room=c_bazaar', run: async (p) => (await dev(p, (d) => d.open('shop')), wait(p, 600)) },
  { name: '15_fresco', query: 'room=r_frescoes', run: async (p) => (await dev(p, (d) => d.open('fresco:ruins_temple')), wait(p, 900)) },
  { name: '16_bazaar', query: 'room=c_bazaar', run: async (p) => wait(p, 1200) },
  { name: '17_pause', query: 'room=v_camp', run: async (p) => (await dev(p, (d) => d.open('pause')), wait(p, 600)) },
  { name: '18_map', query: 'room=v_camp&ab=all', run: async (p) => (await dev(p, (d) => d.open('map')), wait(p, 600)) },
  { name: '19_ending', query: 'room=h_throne', run: async (p) => (await dev(p, (d) => d.open('ending:plain')), await wait(p, 300), await dev(p, (d) => d.skip(400)), wait(p, 300)) },
  { name: '20_ending_true', query: 'room=h_throne', run: async (p) => (await dev(p, (d) => d.open('ending:true')), await wait(p, 300), await dev(p, (d) => d.skip(1300)), wait(p, 300)) },
  { name: '21_achievements', query: '', run: async (p) => (await dev(p, (d) => d.open('achievements')), wait(p, 500)) },
];

const filter = process.argv[2];
mkdirSync('shots', { recursive: true });
const { server, url } = await startServer();
const browser = await launch();
try {
  const page = await newPage(browser);
  for (const s of SHOTS) {
    if (filter && !s.name.includes(filter)) continue;
    await page.goto(url + (s.query ? '?' + s.query : ''));
    await page.evaluate(() => localStorage.clear());
    await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev, null, { timeout: 30000 });
    await s.run(page);
    await page.locator('#game').screenshot({ path: `shots/${s.name}.png` });
    console.log('saved', s.name);
  }
} finally {
  await browser.close();
  await server.close();
}
