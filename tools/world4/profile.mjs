import { URL } from "node:url";
import process from "node:process";
import console from "node:console";
/* global window, performance, setTimeout */
// Start npm run dev, then node tools/world4/profile.mjs [http://127.0.0.1:5173/]
// Measures JS update + draw calls, not GPU completion, vsync or input latency.
import { chromium } from "@playwright/test";
const url = new URL(process.argv[2] ?? "http://127.0.0.1:5173/");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: [
    "--enable-precise-memory-info",
    ...(process.env.SOFTWARE ? ["--disable-gpu"] : []),
  ],
});
try {
  for (const [width, hd] of [
    [960, 1],
    [1280, 2],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 540 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(new URL("?hd=" + hd, url).href);
    await page.waitForFunction(() => window.__game?.scene?.id === "Title");
    const measure = async (intro) => {
      const g = window.__game,
        d = window.__dev;
      window.__loop.stop();
      const results = [];
      async function sample(id, count, advance) {
        const sim = [],
          draw = [];
        for (let i = 0; i < count; i++) {
          const t = performance.now();
          advance();
          const a = performance.now();
          g.render(1);
          const b = performance.now();
          sim.push(a - t);
          draw.push(b - t);
          if (i % 4 === 0)
            await new Promise((resolve) => setTimeout(resolve, 0));
        }
        sim.sort((a, b) => a - b);
        draw.sort((a, b) => a - b);
        const q = (xs, p) => +xs[Math.ceil(count * p) - 1].toFixed(2);
        results.push({
          id,
          count,
          entities: d.play()?.ents.length,
          updateP95: q(sim, 0.95),
          totalP50: q(draw, 0.5),
          totalP95: q(draw, 0.95),
          heapMiB: performance.memory
            ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(2)
            : null,
        });
      }
      if (intro) {
        const title = g.scene;
        title.mainPick("Вступление");
        for (let i = 0; i < 45; i++) g.update();
        if (g.scene.id !== "Prologue") throw Error("prologue did not open");
        for (let t = 0; t < 4280; t += 1070) {
          for (let j = 0; j < 1020; j++) g.update();
          await sample("intro-" + (t + 1020), 50, () => g.update());
        }
        // Include the final roof using the continuous scene clock.
        for (let i = 0; i < 240 && g.scene !== title; i++) g.update();
        if (g.scene !== title) throw Error("replay did not return");
      } else {
        for (const [id, x, y] of [
          ["c_roof", 10, 11],
          ["k_trail_mirror", 2, 14],
          ["k_resonance_01", 23, 14],
          ["k_sharif_arch", 4, 31],
          ["k_sharif_shop", 15, 14],
          ["k_sill_01", 5, 14],
        ]) {
          d.tp(id, x, y);
          const p = d.play();
          p.banner = p.toast = null;
          const advance = () => d.drive([["", 1]]);
          for (let i = 0; i < 20; i++) {
            advance();
            g.render(1);
          }
          await sample(id, 100, advance);
          if (p.def.id !== id) throw Error("left " + id);
        }
      }
      return { width: g.canvas.width, height: g.canvas.height, results };
    };
    const report = await page.evaluate(measure, true);
    await page.goto(
      new URL(
        "?hd=" + hd + "&room=k_trail_mirror&ab=wall,dash,double&tx=2&ty=14",
        url,
      ).href,
    );
    await page.waitForFunction(() => !!window.__dev?.play());
    report.results.push(...(await page.evaluate(measure, false)).results);
    if (errors.length) throw new Error(errors.join("\n"));
    console.log(JSON.stringify(report));
    await page.close();
  }
} finally {
  await browser.close();
}
