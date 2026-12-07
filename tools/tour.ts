/**
 * Обзорные скриншоты зон в shots/tour/: npx tsx tools/tour.ts [фильтр] [hd]
 * Нужны, чтобы смотреть на картинку глазами после каждого визуального изменения.
 */
import { mkdirSync } from 'node:fs';
import { launch, newPage, startServer } from './browser';

const ROOMS: [string, string, string?][] = [
  ['city1', 'c_roof'],
  ['city2', 'c_market'],
  ['city3', 'c_alley'],
  ['city4', 'c_teahouse'],
  ['city5', 'c_tower'],
  ['varzob1', 'v_foot'],
  ['varzob2', 'v_camp'],
  ['varzob3', 'v_river'],
  ['varzob4', 'v_falls'],
  ['lake1', 'l_shore'],
  ['lake2', 'l_village'],
  ['lake3', 'l_deep'],
  ['lake4', 'l_pier'],
  ['ruins1', 'r_stair'],
  ['ruins2', 'r_court'],
  ['ruins3', 'r_temple'],
  ['ruins4', 'r_hall1'],
  ['caves1', 'k_entry'],
  ['caves2', 'k_crystal'],
  ['caves3', 'k_glow'],
  ['caves4', 'k_chasm'],
  ['pamir1', 'p_road'],
  ['pamir2', 'p_kishlak'],
  ['pamir3', 'p_glacier'],
  ['pamir4', 'p_star'],
  ['hisor1', 'h_gate'],
  ['hisor2', 'h_wall'],
  ['hisor3', 'h_hall'],
  ['hisor4', 'h_throne'],
];

const filter = process.argv[2] ?? '';
const hd = Number(process.argv[3] ?? 2);
mkdirSync('shots/tour', { recursive: true });
const { server, url } = await startServer(5198);
const browser = await launch();
try {
  const page = await newPage(browser, 480 * hd, 270 * hd);
  for (const [name, room] of ROOMS) {
    if (filter && !name.includes(filter)) continue;
    await page.goto(`${url}?room=${room}&ab=all&hd=${hd}`);
    await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev, null, { timeout: 30000 });
    await page.evaluate(`(() => { const p = __dev.play(); p.banner = null; p.toast = null; })()`);
    await page.waitForTimeout(1300);
    await page.evaluate(`(() => { const p = __dev.play(); p.banner = null; p.toast = null; })()`);
    await page.waitForTimeout(120);
    await page.locator('#game').screenshot({ path: `shots/tour/${name}.png` });
    console.log('saved', name);
  }
} finally {
  await browser.close();
  await server.close();
}
