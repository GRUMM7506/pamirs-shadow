/**
 * Офлайн-проверка музыки в Chrome: уровни каждого трека и каждого инструмента, WAV-превью.
 *   tsx tools/musiccheck.ts                  — все треки, 40 с, RMS/пик
 *   tsx tools/musiccheck.ts --solo           — уровни инструментов по отдельности
 *   tsx tools/musiccheck.ts --wav out title  — сохранить WAV (весь трек целиком)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { launch, newPage } from './browser';
import { buildSong, TRACKS } from '../src/audio/music';

const args = process.argv.slice(2);
const solo = args.includes('--solo');
const wi = args.indexOf('--wav');
const wavDir = wi >= 0 ? args[wi + 1]! : null;
const si = args.indexOf('--sec');
const sec = si >= 0 ? Number(args[si + 1]) : 40;
const ids = args.filter((a, i) => !a.startsWith('--') && (wi < 0 || i !== wi + 1) && (si < 0 || i !== si + 1));
const list = ids.length ? ids : Object.keys(TRACKS);

type Dev = {
  __dev: {
    renderMusic(
      id: string,
      sec: number,
      solo?: string[],
      wav?: boolean,
    ): Promise<{ rms: number; peak: number; wav?: string }>;
  };
};

// без слежения за файлами: правки в соседних worktree не перезагружают страницу посреди рендера
const server = await createServer({
  server: { port: 5299, strictPort: false, host: '127.0.0.1', hmr: false, watch: null },
  logLevel: 'error',
});
await server.listen();
const url = server.resolvedUrls?.local[0] ?? 'http://127.0.0.1:5299/';
const browser = await launch();
try {
  const page = await newPage(browser);
  await page.goto(url + '?play=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  const render = (
    id: string,
    s: number,
    only?: string[],
    wav?: boolean,
  ): Promise<{ rms: number; peak: number; wav?: string }> =>
    page.evaluate(
      ([i, n, o, w]) =>
        (window as unknown as Dev).__dev.renderMusic(
          i as string,
          n as number,
          o as string[] | undefined,
          w as boolean,
        ),
      [id, s, only, wav] as const,
    );
  if (solo) {
    const insts = [
      'riff',
      'brass',
      'crash',
      'clap',
      'riser',
      'rubab',
      'dutar',
      'santur',
      'pad',
      'bass',
      'sub',
      'lead',
      'arp',
      'bell',
      'nay',
      'ghijak',
      'choir',
      'drone',
      'dum',
      'tak',
      'jingle',
      'kick',
      'snare',
      'hat',
      'tom',
    ];
    for (const inst of insts) {
      const id = list.find((t) => buildSong(t)!.events.some((e) => e.inst === inst));
      if (!id) continue;
      const r = await render(id, sec, [inst]);
      console.log(inst.padEnd(8), id.padEnd(12), 'rms', r.rms.toFixed(4), 'peak', r.peak.toFixed(3));
    }
  } else {
    if (wavDir) mkdirSync(wavDir, { recursive: true });
    for (const id of list) {
      const s = buildSong(id)!;
      const full = (s.steps / 4) * (60 / s.bpm) + 3;
      const r = await render(id, wavDir ? full : sec, undefined, !!wavDir);
      console.log(
        id.padEnd(12),
        'rms',
        r.rms.toFixed(3),
        'peak',
        r.peak.toFixed(3),
        wavDir ? `${full.toFixed(0)} с` : '',
      );
      if (r.wav && wavDir) writeFileSync(join(wavDir, id + '.wav'), Buffer.from(r.wav, 'base64'));
    }
  }
} finally {
  await browser.close();
  await server.close();
}
