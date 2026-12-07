/**
 * Бенчмарк: npm run bench
 * 1) быстрый проход по всем комнатам без замедления — находим 5 самых тяжёлых;
 * 2) эти 5 комнат с замедлением CPU ×4 (CDP Emulation.setCPUThrottlingRate) — среднее и p95 времени кадра.
 * Результат дописывается в PROGRESS.md (раздел «Бенчмарк»).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { launch, newPage, startServer } from './browser';

type Perf = { avg: number; p95: number; max: number; frames: number; ents: number; parts: number };
type Dev = { tp(id: string): void; give(...a: string[]): void; autoplay(s: number | null): void; perf(n: number): Perf; rooms(): string[] };

const ev = <T>(page: Page, fn: string): Promise<T> => page.evaluate(fn) as Promise<T>;

async function measure(page: Page, id: string, warm: number, ms: number): Promise<Perf> {
  await ev(page, `window.__dev.tp(${JSON.stringify(id)}); window.__dev.autoplay(${id.length * 7 + 1}); 0`);
  await page.waitForTimeout(warm);
  const frames = Math.round((ms / 1000) * 60);
  await page.waitForTimeout(ms);
  return ev<Perf>(page, `window.__dev.perf(${frames})`);
}

const quick = process.argv.includes('--quick');
const { server, url } = await startServer();
const browser = await launch();
const lines: string[] = [];
try {
  const page = await newPage(browser);
  // худший случай слабой машины: без видеокарты игра сама опускается до масштаба 1×
  await page.goto(url + '?ab=all&hd=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: Dev }).__dev);
  const rooms = await ev<string[]>(page, 'window.__dev.rooms()');
  const scan: { id: string; p: Perf }[] = [];
  for (const id of quick ? rooms.slice(0, 10) : rooms) {
    const p = await measure(page, id, 400, 1200);
    scan.push({ id, p });
    process.stdout.write('.');
  }
  console.log();
  scan.sort((a, b) => b.p.avg - a.p.avg);
  const top = scan.slice(0, 5).map((s) => s.id);
  console.log('Самые тяжёлые без замедления:', scan.slice(0, 5).map((s) => `${s.id} ${s.p.avg.toFixed(2)}мс`).join(', '));

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const res: { id: string; p: Perf }[] = [];
  for (const id of top) {
    const p = await measure(page, id, 1500, 5000);
    res.push({ id, p });
    console.log(`${id.padEnd(12)} среднее ${p.avg.toFixed(2)} мс, p95 ${p.p95.toFixed(2)} мс, макс ${p.max.toFixed(1)} мс, сущностей ${p.ents}, частиц ${p.parts}`);
  }
  // бои со стражами — больше снарядов и частиц
  const bossRes: { id: string; p: Perf }[] = [];
  for (const id of ['c_boss', 'k_boss', 'p_peak', 'h_throne']) {
    const p = await measure(page, id, 2500, 5000);
    bossRes.push({ id, p });
    console.log(`бой ${id.padEnd(9)} среднее ${p.avg.toFixed(2)} мс, p95 ${p.p95.toFixed(2)} мс, частиц ${p.parts}`);
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const ok = res.every((r) => r.p.avg < 12) && bossRes.every((r) => r.p.avg < 12);
  const date = new Date().toISOString().slice(0, 16).replace('T', ' ');
  lines.push(`## Бенчмарк (CPU ×4, ${date})`, '', '| Комната | Среднее, мс | p95, мс | Макс, мс | Сущн. | Частиц |', '|---|---|---|---|---|---|');
  for (const r of res) lines.push(`| ${r.id} | ${r.p.avg.toFixed(2)} | ${r.p.p95.toFixed(2)} | ${r.p.max.toFixed(1)} | ${r.p.ents} | ${r.p.parts} |`);
  lines.push('', 'Бои со стражами (CPU ×4):', '', '| Арена | Среднее, мс | p95, мс | Частиц |', '|---|---|---|---|');
  for (const r of bossRes) lines.push(`| ${r.id} | ${r.p.avg.toFixed(2)} | ${r.p.p95.toFixed(2)} | ${r.p.parts} |`);
  lines.push('', ok ? 'Итог: все 5 самых тяжёлых комнат и бои укладываются в 12 мс.' : 'Итог: есть комнаты тяжелее 12 мс — см. таблицу.', '');
  console.log(ok ? 'OK: < 12 мс' : 'ВНИМАНИЕ: > 12 мс');
} finally {
  await browser.close();
  await server.close();
}
if (lines.length && !quick) {
  const p = 'PROGRESS.md';
  let s = readFileSync(p, 'utf8');
  const i = s.indexOf('## Бенчмарк');
  if (i >= 0) {
    const j = s.indexOf('\n## ', i + 5);
    s = s.slice(0, i) + (j >= 0 ? s.slice(j + 1) : '');
  }
  s = s.trimEnd() + '\n\n' + lines.join('\n') + '\n';
  writeFileSync(p, s);
  console.log('Записано в PROGRESS.md');
}
