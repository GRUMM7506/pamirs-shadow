/** Прогон баланса: бот против каждого стража с набором способностей на момент встречи. npx tsx tools/balance.ts [hp+] */
import { launch, newPage, startServer } from './browser';

const extra = Number(process.argv[2] ?? 3);
const ONLY = process.argv[4] ?? '';
const FIGHTS0: [string, number, string][] = [
  ['c_boss', 5, 'dash'],
  ['v_bridge', 6, 'dash,pogo'],
  ['l_deep', 6, 'dash,pogo,wall,swim'],
  ['r_boss', 7, 'dash,pogo,wall,swim,light'],
  ['k_boss', 7, 'dash,pogo,wall,swim,light,double'],
  ['p_peak', 8, 'dash,pogo,wall,swim,light,double,hook'],
  ['h_throne', 9, 'dash,pogo,wall,swim,light,double,hook'],
];
const FIGHTS = FIGHTS0.filter((f) => f[0].includes(ONLY));
const { server, url } = await startServer();
const browser = await launch();
try {
  const page = await newPage(browser);
  await page.goto(url + '?play=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  for (const [room, hp, ab] of FIGHTS) {
    const kind = `boss:${room}:${hp + extra}:${ab}`;
    const r = (await page.evaluate(`window.__dev.bot(${JSON.stringify(kind)}, ${60 * 180})`)) as { done: boolean; frames: number; trace: string[]; error: string };
    const fighting = r.trace.filter((t) => t.includes(room));
    const last = fighting[fighting.length - 1] ?? '';
    if (process.argv.includes('--trace')) for (const line of r.trace) console.log(line);
    console.log(`${room.padEnd(9)} hp ${hp}+${extra}: ${r.done ? 'ПОБЕДА' : 'поражение'} за ${(r.frames / 60).toFixed(0)} с; последний кадр боя: ${last}${r.error ? ' ОШИБКА ' + r.error : ''}`);
  }
} finally {
  await browser.close();
  await server.close();
}
