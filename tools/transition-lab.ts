/**
 * Лаборатория переходов между комнатами (Expedition).
 *   node --import tsx tools/transition-lab.ts --strip c_roof:c_antenna,... [--dist dir] [--out dir] [--hd 2] [--view 960x540] [--touch]
 *   node --import tsx tools/transition-lab.ts --perf [--dist dir] [--limit N] [--out file.json]
 *   node --import tsx tools/transition-lab.ts --list
 * Герой ставится у открытого прохода и идёт в соседнюю комнату настоящим вводом; цикл игры остановлен,
 * кадры считаются по одному. strip — раскадровка смены комнаты, perf — цена кадров вокруг неё.
 */
process.env.PAMIR_WORLD = 'expedition';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { preview } from 'vite';
import type { Page } from '@playwright/test';

const arg = (name: string, def = ''): string => {
  const i = process.argv.indexOf('--' + name);
  return i < 0 ? def : (process.argv[i + 1] ?? '');
};
const has = (name: string): boolean => process.argv.includes('--' + name);

export interface Crossing { from: string; to: string; side: 'l' | 'r' | 'u' | 'd'; x: number; y: number; gates: string[] }

/** Открытые проходы мира: по одному на пару комнат и сторону, с клеткой пола у порога. */
export async function crossings(): Promise<Crossing[]> {
  const { allRooms, roomAtCell } = await import('../src/world/world');
  const { boundaries } = await import('../src/world/room');
  const { previewOpenings } = await import('../src/world/preview-passages');
  const out: Crossing[] = [];
  for (const room of allRooms()) {
    const seen = new Set<string>();
    for (const b of boundaries(room)) {
      const i = b.i + b.dx, j = b.j + b.dy;
      const next = roomAtCell(room.x + i, room.y + j);
      if (!next || next.id === room.id) continue;
      const key = next.id + b.side;
      if (seen.has(key)) continue;
      const solid = (x: number, y: number): boolean => '#='.includes(room.rows[y]?.[x] ?? '#');
      const clear = (x: number, y: number): boolean => ' .'.includes(room.rows[y]?.[x] ?? '#');
      const routes = previewOpenings(room, next, i, j).filter((r) => r.verticalTravel === !!b.dy);
      let best: Crossing | null = null;
      for (const r of routes) {
        if (b.dx) {
          // пол у порога: последний ряд прохода
          const ex = b.dx > 0 ? b.x : b.x;
          const y = r.y + 1;
          const x = ex - b.dx * 2;
          if (solid(x, y + 1) && solid(ex, y + 1) && clear(x, y) && clear(x, y - 1) && clear(ex, y) && clear(ex, y - 1))
            best = { from: room.id, to: next.id, side: b.side, x, y, gates: r.gates };
        } else {
          const y = b.dy > 0 ? b.y - 2 : b.y + 2;
          if (clear(r.x, y) && clear(r.x + 1, y)) best = { from: room.id, to: next.id, side: b.side, x: r.x, y, gates: r.gates };
        }
        if (best) break;
      }
      if (best) { seen.add(key); out.push(best); }
    }
  }
  return out;
}

interface StepCost { update: number; render: number; room: string }
interface PerfRow extends Crossing { crossed: boolean; at: number; before: number; peakBefore: number; swapUpdate: number; swapRender: number; after: number; peakAfter: number }

/** Код страницы: пройти через проход и вернуть цену каждого шага и, если просили, раскадровку. */
const RUN = `(async (c, opt) => {
  const p = window.__dev.play(), game = window.__game;
  const s = p.save;
  if (!window.__labFlags) window.__labFlags = { ...s.flags };
  s.flags = { ...window.__labFlags };
  s.visited = [...new Set([...s.visited, ...window.__labRooms])];
  for (const g of c.gates) for (const f of g.replace(/^all:/, '').split(',')) if (!/^(ab|boss|q):|^all$/.test(f)) s.flags[f] = 1;
  p.modal = null; p.banner = null; p.toast = null;
  p.loadRoom(c.from, { x: c.x * 16 + (c.side === 'u' || c.side === 'd' ? 11 : 3), y: (c.y + 1) * 16 - 20 });
  p.banner = null; p.toast = null; p.roomFade = 0;
  const keep = () => { p.hp = p.maxHearts; p.banner = null; p.toast = null; if (p.modal && !opt.modal) p.modal = null; };
  const settle = c.side === 'l' || c.side === 'r' ? opt.settle : 1;
  const costs = [], shots = [];
  const small = opt.shot ? document.createElement('canvas') : null;
  const grab = () => { const v = document.createElement('canvas'); v.width = opt.w; v.height = opt.h; const g = v.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(game.canvas, 0, 0, opt.w, opt.h); return v; };
  const step = (key) => { const a = performance.now(); window.__dev.drive([[key, 1]]); const b = performance.now(); game.render(1); game.ctx.getImageData(0, 0, 1, 1); const d = performance.now(); keep(); costs.push({ update: b - a, render: d - b, room: p.def.id }); };
  for (let i = 0; i < settle; i++) step('');
  // Настоящий игрок проводит в комнате секунды: фоновой подготовке соседей дают столько, сколько сказано.
  for (const until = performance.now() + (opt.wait ?? 0); performance.now() < until;) { step(''); await new Promise((r) => setTimeout(r, 8)); }
  const start = costs.length;
  let at = -1;
  const key = c.side === 'l' ? 'left' : c.side === 'r' ? 'right' : c.side === 'd' ? 'down' : 'up';
  const pre = [];
  for (let i = 0; i < opt.max && at < 0; i++) {
    if (c.side === 'u') { p.player.body.vy = -5; }
    step(key);
    if (opt.shot) { pre.push(grab()); if (pre.length > 24) pre.shift(); }
    if (p.def.id !== c.from) at = costs.length - 1;
  }
  const post = [];
  if (at >= 0) for (let i = 0; i < opt.after; i++) { step(c.side === 'l' || c.side === 'r' ? key : ''); if (opt.shot) post.push(grab()); }
  let url = null;
  if (opt.shot) {
    const cells = [];
    const last = pre.length - 1;
    for (const k of opt.pre) if (pre[last - k]) cells.push(['-' + k, pre[last - k]]);
    if (at >= 0) for (const k of opt.post) if (post[k - 1]) cells.push(['+' + k, post[k - 1]]);
    const cols = opt.cols, rows = Math.ceil(cells.length / cols);
    small.width = cols * (opt.w + 4); small.height = rows * (opt.h + 4);
    const g = small.getContext('2d');
    g.fillStyle = '#f0f'; g.fillRect(0, 0, small.width, small.height);
    cells.forEach(([name, v], i) => { const x = (i % cols) * (opt.w + 4) + 2, y = Math.floor(i / cols) * (opt.h + 4) + 2; g.drawImage(v, x, y); g.font = '14px sans-serif'; g.fillStyle = '#000'; g.fillRect(x + opt.w - 40, y + opt.h - 20, 40, 20); g.fillStyle = '#fff'; g.fillText(name, x + opt.w - 34, y + opt.h - 5); });
    url = small.toDataURL('image/png');
  }
  return { costs, start, at, room: p.def.id, url };
})`;

export async function openLab(url: string, page: Page, hd: string): Promise<void> {
  await page.goto(`${url}?world=expedition&room=c_roof&ab=all&hd=${hd}`);
  await page.waitForFunction(() => !!(window as unknown as { __dev?: { play(): unknown } }).__dev?.play());
  await page.evaluate('window.__loop.stop(); window.__labRooms = window.__dev.rooms(); 0');
}

async function main(): Promise<void> {
  const all = await crossings();
  if (has('list')) {
    for (const c of all) console.log(`${c.from}:${c.to}:${c.side} @${c.x},${c.y}${c.gates.length ? ' ворота ' + c.gates.join('+') : ''}`);
    console.log(`Всего ${all.length}`);
    return;
  }
  const { launch } = await import('./browser');
  const server = await preview({ logLevel: 'error', build: { outDir: arg('dist', 'dist') }, preview: { host: '127.0.0.1', port: Number(arg('port', '5340')), strictPort: false } });
  const browser = await launch();
  try {
    const url = server.resolvedUrls!.local[0]!;
    const [vw, vh] = arg('view', '960x540').split('x').map(Number) as [number, number];
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, serviceWorkers: 'block', hasTouch: has('touch'), isMobile: has('touch') });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openLab(url, page, arg('hd', '2'));
    if (has('strip')) {
      const out = arg('out', '.cache/strips');
      await mkdir(out, { recursive: true });
      for (const want of arg('strip').split(',')) {
        const [from, to, side] = want.split(':');
        const c = all.find((v) => v.from === from && v.to === to && (!side || v.side === side));
        if (!c) { console.log(`${want}: нет открытого прохода`); continue; }
        const r = (await page.evaluate(`${RUN}(${JSON.stringify(c)}, ${JSON.stringify({ shot: true, w: 480, h: Math.round((480 * vh) / vw), settle: 40, max: 90, after: 45, cols: 4, pre: [16, 8, 3, 1, 0], post: [1, 2, 4, 6, 9, 13, 18, 24, 30, 36, 45] })})`)) as { at: number; room: string; url: string };
        await writeFile(`${out}/${from}-${to}.png`, Buffer.from(r.url.split(',')[1]!, 'base64'));
        console.log(`${from} → ${r.room} (${c.side}) шаг ${r.at}${r.room === from ? ' — НЕ ПЕРЕШЁЛ' : ''}`);
      }
    }
    if (has('perf')) {
      const rows: PerfRow[] = [];
      const free = all.filter((c) => !c.gates.length);
      const limit = Math.min(free.length, Number(arg('limit', '9999')));
      // равномерно по всему миру, а не первые подряд
      const list = Array.from({ length: limit }, (_, i) => free[Math.floor((i * free.length) / limit)]!);
      const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
      for (const c of list) {
        const r = (await page.evaluate(`${RUN}(${JSON.stringify(c)}, ${JSON.stringify({ shot: false, settle: 6, max: 60, after: 20, wait: Number(arg('wait', '700')) })})`)) as { costs: StepCost[]; at: number; start: number };
        const total = r.costs.map((v) => v.update + v.render);
        const at = r.at;
        rows.push({
          ...c, crossed: at >= 0, at,
          before: mean(total.slice(2, at < 0 ? undefined : at)), peakBefore: Math.max(0, ...total.slice(2, at < 0 ? undefined : at)),
          swapUpdate: at < 0 ? 0 : r.costs[at]!.update, swapRender: at < 0 ? 0 : r.costs[at]!.render,
          after: at < 0 ? 0 : mean(total.slice(at + 4)), peakAfter: at < 0 ? 0 : Math.max(0, ...total.slice(at + 1)),
        });
      }
      const ok = rows.filter((r) => r.crossed);
      const q = (xs: number[], k: number): number => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * k))] ?? 0;
      const line = (name: string, f: (r: PerfRow) => number): void => {
        const xs = ok.map(f);
        console.log(`${name.padEnd(28)} среднее ${mean(xs).toFixed(1)}  p50 ${q(xs, 0.5).toFixed(1)}  p95 ${q(xs, 0.95).toFixed(1)}  макс ${q(xs, 1).toFixed(1)} мс`);
      };
      console.log(`Проходов ${rows.length}, пройдено ${ok.length}`);
      line('кадр до перехода', (r) => r.before);
      line('худший кадр у двери', (r) => r.peakBefore);
      line('смена комнаты: логика', (r) => r.swapUpdate);
      line('смена комнаты: рисунок', (r) => r.swapRender);
      line('смена комнаты: весь кадр', (r) => r.swapUpdate + r.swapRender);
      line('худший кадр после', (r) => r.peakAfter);
      line('кадр после перехода', (r) => r.after);
      const out = arg('out', '.cache/reports/transition-lab.json');
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, JSON.stringify({ rows, errors }, null, 1));
    }
    if (errors.length) console.log('Ошибки страницы:', [...new Set(errors)].slice(0, 5));
  } finally {
    await browser.close();
    await new Promise<void>((res) => server.httpServer.close(() => res()));
  }
}
if (process.argv[1]?.includes('transition-lab')) await main();
