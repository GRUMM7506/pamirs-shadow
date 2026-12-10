/**
 * CHROME_PATH=… node --import tsx tools/bench-sustained-fps.ts silent|audio
 * Сравнивает один и тот же экран после обходов зон. Чистый профиль Chromium,
 * фиксированное 2× качество, CPU ×3. Не измеряет нагрев реального телефона.
 */
import { launch, newPage, startServer } from './browser';
const { server, url } = await startServer(5219);
const browser = await launch();
try {
  const mode = process.argv[2] ?? 'silent';
  const page = await newPage(browser, 990, 500);
  const cdp = await page.context().newCDPSession(page);
  const alive = new Map<string, string>();
  cdp.on('WebAudio.audioNodeCreated', ({ node }) => alive.set(node.nodeId, node.nodeType));
  cdp.on('WebAudio.audioNodeWillBeDestroyed', ({ nodeId }) => alive.delete(nodeId));
  await cdp.send('WebAudio.enable');
  await cdp.send('Performance.enable');
  await page.goto(url + '?room=p_glacier&tx=16&ty=14&ab=all&hd=2');
  await page.waitForFunction('!!window.__dev?.play()');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 3 });
  if (mode === 'audio') await page.keyboard.press('x');
  await page.evaluate('__dev.play().slot = -1');
  const sample = async (label: string) => {
    await page.evaluate("__dev.tp('p_glacier',16,14); __dev.play().player.invuln = 1e7");
    await page.waitForTimeout(4000);
    await cdp.send('HeapProfiler.collectGarbage');
    await page.waitForTimeout(1200);
    const x = await page.evaluate('({fps:__loop.fps,perf:__dev.perf(50),audio:__dev.audio()})');
    const stats = await cdp.send('Performance.getMetrics');
    const heap = Math.round((stats.metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0) / 1048576);
    const counts = Object.fromEntries(
      [...new Set(alive.values())].map((t) => [t, [...alive.values()].filter((v) => v === t).length]),
    );
    console.log(JSON.stringify({ mode, label, ...(x as object), heap, nodes: alive.size, counts }));
  };
  await sample('warm');
  const sequence = ['c_teahouse', 'v_foot', 'l_pier', 'r_court', 'k_bats', 'p_glacier', 'h_gate'];
  const set = new Set((await page.evaluate('__dev.rooms()')) as string[]);
  for (let lap = 0; lap < 3; lap++) {
    for (const room of sequence.filter((r) => set.has(r))) {
      await page.evaluate(
        (r) => (window as unknown as { __dev: { tp(id: string): void } }).__dev.tp(r),
        room,
      );
      await page.waitForTimeout(1400);
    }
    await sample('lap ' + (lap + 1));
  }
} finally {
  await browser.close();
  await server.close();
}
