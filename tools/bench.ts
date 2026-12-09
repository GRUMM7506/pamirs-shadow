/**
 * Бенчмарк: npm run bench
 * 1) быстрый проход по всем комнатам без замедления — находим 5 самых тяжёлых;
 * 2) эти 5 комнат с замедлением CPU ×4 (CDP Emulation.setCPUThrottlingRate) — среднее и p95 времени кадра.
 * Результат дописывается в PROGRESS.md (раздел «Бенчмарк»).
 *
 * «Среднее» — время тика (логика + вызовы отрисовки). Chrome откладывает растеризацию холста и
 * сбрасывает её то внутри тика, то после него, поэтому рядом считается «занято» — вся работа
 * главного потока на кадр по профайлеру (без замедления): по ней и сравниваются версии.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { launch, newPage, startServer } from './browser';

type Perf = { avg: number; p95: number; max: number; frames: number; ents: number; parts: number };
type Dev = { tp(id: string): void; arena(id: string): void; give(...a: string[]): void; autoplay(s: number | null): void; perf(n: number): Perf; rooms(): string[] };

const ev = <T>(page: Page, fn: string): Promise<T> => page.evaluate(fn) as Promise<T>;

type Cdp = { send(m: string, p?: object): Promise<unknown> };
type Profile = { nodes: { id: number; callFrame: { functionName: string } }[]; samples: number[]; timeDeltas: number[] };
/** Сколько миллисекунд из 16.7 главный поток занят (всё, кроме простоя) за время ms. */
async function busy(cdp: Cdp, page: Page, ms: number): Promise<number> {
  await cdp.send('Profiler.start');
  await page.waitForTimeout(ms);
  const { profile } = (await cdp.send('Profiler.stop')) as { profile: Profile };
  const idle = new Set(profile.nodes.filter((n) => n.callFrame.functionName === '(idle)').map((n) => n.id));
  let total = 0;
  let rest = 0;
  profile.samples.forEach((id, i) => {
    const t = profile.timeDeltas[i] ?? 0;
    total += t;
    if (idle.has(id)) rest += t;
  });
  return total ? ((total - rest) / total) * (1000 / 60) : 0;
}

async function measure(page: Page, id: string, warm: number, ms: number): Promise<Perf> {
  await ev(page, `window.__dev.tp(${JSON.stringify(id)}); window.__dev.autoplay(${id.length * 7 + 1}); 0`);
  await page.waitForTimeout(warm);
  const frames = Math.round((ms / 1000) * 60);
  await page.waitForTimeout(ms);
  return ev<Perf>(page, `window.__dev.perf(${frames})`);
}

type BossState = { awake: boolean; phase: number; hp: number; maxHp: number; dying: boolean };
/**
 * Бой стража: герой ставится внутрь арены (как при входе в неё), страж будится сразу и без интро —
 * иначе случайный ввод мог так и не довести героя до середины арены (так было на p_peak с Барсом),
 * и замер мерил спящего стража. Здоровье стража — четверть: меряем последнюю фазу.
 */
async function measureBoss(page: Page, id: string, warm: number, ms: number): Promise<{ p: Perf; b: BossState | null }> {
  await ev(
    page,
    `(() => { window.__dev.arena(${JSON.stringify(id)}); const p = window.__dev.play(); p.banner = null;
      const b = p.ents.find((e) => 'bossId' in e && !e.dead); if (b && !b.awake) b.wake(p);
      // худший случай — последняя фаза: больше всего снарядов и эффектов (у Тени встаёт великая Тень)
      if (b) (b.introT = 0), (b.hp = Math.ceil(b.maxHp * 0.25)); p.bossIntro = null; window.__dev.autoplay(${id.length * 7 + 1});
      // случайный ввод быстро гибнет у сильных стражей, и комната перезагружается без боя: держим героя живым
      window.__benchHeal = setInterval(() => { const q = window.__dev.play(); if (q && q.hp < 3) q.hp = 3; }, 100); return 0; })()`,
  );
  await page.waitForTimeout(warm);
  const frames = Math.round((ms / 1000) * 60);
  await page.waitForTimeout(ms);
  const p = await ev<Perf>(page, `window.__dev.perf(${frames})`);
  const b = await ev<BossState | null>(
    page,
    `(() => { clearInterval(window.__benchHeal); const b = window.__dev.play().bossActive; return b ? { awake: b.awake, phase: b.phase, hp: b.hp, maxHp: b.maxHp, dying: b.dyingT > 0 } : null; })()`,
  );
  return { p, b };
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
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
  const scan: { id: string; p: Perf; busy: number }[] = [];
  for (const id of quick ? rooms.slice(0, 10) : rooms) {
    await ev(page, `window.__dev.tp(${JSON.stringify(id)}); window.__dev.autoplay(${id.length * 7 + 1}); 0`);
    await page.waitForTimeout(400);
    const b = await busy(cdp as Cdp, page, 1200);
    const p = await ev<Perf>(page, 'window.__dev.perf(72)');
    scan.push({ id, p, busy: b });
    process.stdout.write('.');
  }
  console.log();
  const byBusy = [...scan].sort((a, b) => b.busy - a.busy);
  const busyMed = byBusy[Math.floor(byBusy.length / 2)]!.busy;
  console.log(`Занятость кадра без замедления: медиана ${busyMed.toFixed(2)} мс, худшие — ${byBusy.slice(0, 3).map((s) => `${s.id} ${s.busy.toFixed(2)}`).join(', ')}`);
  scan.sort((a, b) => b.p.avg - a.p.avg);
  const top = scan.slice(0, 5).map((s) => s.id);
  console.log('Самые тяжёлые без замедления:', scan.slice(0, 5).map((s) => `${s.id} ${s.p.avg.toFixed(2)}мс`).join(', '));

  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const res: { id: string; p: Perf }[] = [];
  for (const id of top) {
    const p = await measure(page, id, 1500, 5000);
    res.push({ id, p });
    console.log(`${id.padEnd(12)} среднее ${p.avg.toFixed(2)} мс, p95 ${p.p95.toFixed(2)} мс, макс ${p.max.toFixed(1)} мс, сущностей ${p.ents}, частиц ${p.parts}`);
  }
  // бои со стражами — больше снарядов и частиц
  const bossRes: { id: string; p: Perf }[] = [];
  for (const id of ['c_boss', 'v_bridge', 'l_deep', 'r_boss', 'k_boss', 'p_peak', 'h_throne']) {
    const { p, b } = await measureBoss(page, id, 2500, 5000);
    bossRes.push({ id, p });
    const st = !b ? 'стража нет!' : !b.awake ? 'страж спит!' : b.dying ? 'страж гибнет' : `фаза ${b.phase}, ${b.hp}/${b.maxHp}`;
    console.log(`бой ${id.padEnd(9)} среднее ${p.avg.toFixed(2)} мс, p95 ${p.p95.toFixed(2)} мс, частиц ${p.parts} (${st})`);
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const ok = res.every((r) => r.p.avg < 12) && bossRes.every((r) => r.p.avg < 12);
  const date = new Date().toISOString().slice(0, 16).replace('T', ' ');
  lines.push(`## Бенчмарк (CPU ×4, ${date})`, '', '| Комната | Среднее, мс | p95, мс | Макс, мс | Сущн. | Частиц |', '|---|---|---|---|---|---|');
  for (const r of res) lines.push(`| ${r.id} | ${r.p.avg.toFixed(2)} | ${r.p.p95.toFixed(2)} | ${r.p.max.toFixed(1)} | ${r.p.ents} | ${r.p.parts} |`);
  lines.push('', 'Бои со стражами (CPU ×4):', '', '| Арена | Среднее, мс | p95, мс | Частиц |', '|---|---|---|---|');
  for (const r of bossRes) lines.push(`| ${r.id} | ${r.p.avg.toFixed(2)} | ${r.p.p95.toFixed(2)} | ${r.p.parts} |`);
  lines.push('', ok ? 'Итог: все 5 самых тяжёлых комнат и бои укладываются в 12 мс.' : 'Итог: есть комнаты тяжелее 12 мс — см. таблицу.', '');
  lines.push(
    `Полная занятость главного потока на кадр без замедления (логика, отрисовка и растеризация, по профайлеру): медиана по всем комнатам ${busyMed.toFixed(2)} мс, худшие — ${byBusy
      .slice(0, 3)
      .map((s) => `${s.id} ${s.busy.toFixed(2)} мс`)
      .join(', ')}. Версии сравниваются по ней: время тика зависит от того, где Chrome сбросит отложенную отрисовку.`,
    '',
  );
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
