/**
 * Бот-реплеи: npm run bot [record]
 * record — бот проходит сценарии и сохраняет ввод в tests/replays/*.json.
 * Без аргумента — воспроизводит сохранённые реплеи и сверяет отпечаток состояния.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { launch, newPage, startServer } from './browser';

type R = { frames: number; hash: string; room: string; done: boolean; hp: number; masks: number[]; error: string };
const KINDS: [string, number][] = [
  ['zone1', 60 * 120],
  ['boss1', 60 * 240],
];
const record = process.argv.includes('record');
mkdirSync('tests/replays', { recursive: true });
const { server, url } = await startServer();
const browser = await launch();
let fail = false;
try {
  const page = await newPage(browser);
  await page.goto(url + '?play=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  for (const [kind, max] of KINDS) {
    const file = `tests/replays/${kind}.json`;
    if (record || !existsSync(file)) {
      const r = (await page.evaluate(`window.__dev.bot(${JSON.stringify(kind)}, ${max})`)) as R;
      console.log(`${kind}: запись ${r.frames} кадров (${(r.frames / 60).toFixed(1)} с), комната ${r.room}, HP ${r.hp}, успех: ${r.done}${r.error ? ' ОШИБКА ' + r.error : ''}`);
      writeFileSync(file, JSON.stringify({ kind, frames: r.frames, hash: r.hash, room: r.room, done: r.done, masks: r.masks }));
      if (!r.done) fail = true;
    }
    const saved = JSON.parse(readFileSync(file, 'utf8')) as { masks: number[]; hash: string; done: boolean };
    for (let k = 0; k < 2; k++) {
      const r = (await page.evaluate(`window.__dev.replay(${JSON.stringify(kind)}, ${JSON.stringify(saved.masks)})`)) as R;
      const same = r.hash === saved.hash && r.done === saved.done;
      console.log(`${kind}: повтор ${k + 1} — ${same ? 'совпадает' : 'РАСХОЖДЕНИЕ'} (${r.hash})`);
      if (!same || !r.done) fail = true;
    }
  }
} finally {
  await browser.close();
  await server.close();
}
if (fail) process.exit(1);
