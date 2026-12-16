/** Run with node tools/world4/soak.mjs [preview URL] [rounds] [--present|--paced]. Dedicated Chrome, no persistent profile. */
import { chromium } from '@playwright/test';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import console from 'node:console';
import process from 'node:process';
import { URL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
/* global window, document, performance */

const rooms = [
  'c_roof',
  'c_market',
  'c_bazaar',
  'c_shrine',
  'c_teahouse',
  'c_dispatch_room',
  'c_dispatch_practice',
  'c_dispatch_yard',
  'c_dispatch_shaft',
  'c_dispatch_switch',
  'c_dispatch_window',
  'c_last_call',
];
// Repeated synchronous readbacks can push Chrome onto software rasterization.
// Presentation mode measures CPU submission and yields for compositing after each room.
const paced = process.argv.includes('--paced');
const present = paced || process.argv.includes('--present');
const rounds = Number(process.argv[3] ?? 30);
if (!Number.isInteger(rounds) || rounds < 2 || rounds > 500) throw Error('Expected 2–500 rounds');
const url = new URL('/?world=expedition&room=c_roof&hd=2', process.argv[2] ?? 'http://localhost:4173');
const browser = await chromium.launch({ channel: 'chrome' });
const report = [];
const errors = [];
const mb = (bytes) => Math.round((bytes / 1048576) * 10) / 10;

async function gpuMemory(session) {
  if (process.platform !== 'win32') return null;
  const { processInfo } = await session.send('SystemInfo.getProcessInfo');
  const id = processInfo.find((p) => p.type.toLowerCase() === 'gpu')?.id;
  if (!Number.isSafeInteger(id)) return null;
  const query =
    'Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUProcessMemory -Filter "Name LIKE \'pid_' +
    id +
    '[_]%\'" | Select-Object DedicatedUsage,SharedUsage | ConvertTo-Json -Compress';
  const { stdout } = await promisify(execFile)('pwsh', ['-NoProfile', '-Command', query], {
    windowsHide: true,
    timeout: 15000,
  });
  if (!stdout.trim()) return null;
  const adapters = [JSON.parse(stdout)].flat();
  const total = (field) => mb(adapters.reduce((n, a) => n + Number(a[field]), 0));
  return { id, dedicatedMiB: total('DedicatedUsage'), sharedMiB: total('SharedUsage') };
}
try {
  const system = await browser.newBrowserCDPSession();
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await page.context().newCDPSession(page);
  await page.goto(url.href);
  await page.waitForFunction(() => !!window.__loop);
  await page.evaluate(() => window.__loop.stop());
  await mkdir('.cache', { recursive: true });
  for (let i = 0; i < rounds; i++) {
    const samples = await page.evaluate(
      async ({ ids, present, paced }) => {
        const nextFrame = () => new Promise((resolve) => window.requestAnimationFrame(resolve));
        const g = window.__game,
          ctx = document.querySelector('#game').getContext('2d');
        const results = [];
        for (const id of ids) {
          let stamp = paced ? await nextFrame() : 0;
          const start = performance.now();
          window.__dev.tp(id);
          g.update();
          g.render(1);
          if (!present) ctx.getImageData(0, 0, 1, 1);
          const ready = performance.now();
          let renderMs = 0;
          const intervals = [];
          const sampleInterval = async () => {
            const now = await nextFrame();
            intervals.push(+(now - stamp).toFixed(2));
            stamp = now;
          };
          for (let frame = 0; frame < 30; frame++) {
            if (paced) await sampleInterval();
            const begin = paced ? performance.now() : 0;
            g.update();
            g.render(1);
            if (paced) renderMs += performance.now() - begin;
          }
          if (paced) await sampleInterval();
          if (!present) ctx.getImageData(0, 0, 1, 1);
          const end = performance.now();
          if (g.scene.def.id !== id) throw Error('Unexpected room after ' + id);
          results.push({
            id,
            enterMs: +(ready - start).toFixed(2),
            frameMs: +((paced ? renderMs : end - ready) / 30).toFixed(2),
            ...(paced ? { entryIntervalMs: intervals.shift(), intervals } : {}),
          });
          if (present && !paced) await nextFrame();
        }
        return results;
      },
      { ids: rooms, present, paced },
    );
    const sampleMemory = i === 0 || (i + 1) % 5 === 0 || i === rounds - 1;
    if (sampleMemory) await cdp.send('HeapProfiler.collectGarbage');
    const heap = await cdp.send('Runtime.getHeapUsage');
    const gpu = sampleMemory
      ? await gpuMemory(system).catch((e) => {
          console.warn(e.message);
          return null;
        })
      : null;
    const layers = await page.evaluate(() =>
      window.__dev.renderStats().caches.caches.find((c) => c.name === 'room-layers'),
    );
    const row = { layers, round: i + 1, afterGC: sampleMemory, jsMiB: mb(heap.usedSize), gpu, samples };
    report.push(row);
    await writeFile(
      paced ? '.cache/expedition-paced.json' : present ? '.cache/expedition-present.json' : '.cache/expedition-soak.json',
      JSON.stringify({ present, paced, report, errors }, null, 2),
    );
    if (sampleMemory) console.log(row.round, row.jsMiB, gpu, errors.length);
    if (errors.length) throw Error(errors.join('\n'));
  }
} finally {
  await browser.close();
}
