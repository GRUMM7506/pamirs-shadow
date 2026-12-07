/**
 * Доля побед бота над стражем на разных зёрнах случайности:
 * npx tsx tools/winrate.ts <комната> [сердец] [прогонов] [способности через запятую | all]
 * Нужна, чтобы править баланс и бота по цифрам, а не по одному удачному или неудачному бою.
 */
import { launch, newPage, startServer } from './browser';

const room = process.argv[2] ?? 'h_throne';
const hearts = Number(process.argv[3] ?? 13);
const runs = Number(process.argv[4] ?? 20);
const abil = (process.argv[5] ?? 'all').split(',');
const { server, url } = await startServer(5195);
const browser = await launch();
try {
  const page = await newPage(browser, 480, 270);
  await page.goto(`${url}?play=1&hd=1`);
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev, null, { timeout: 30000 });
  const all = (await page.evaluate(`(async () => {
    const { BossBot } = await import('/src/bot.ts');
    const { Rng } = await import('/src/engine/rng.ts');
    const { getRoom } = await import('/src/world/world.ts');
    const { BIT } = await import('/src/engine/input.ts');
    const { arenaEntry } = await import('/src/ui/bossrush.ts');
    __loop.stop();
    const flag = 'boss:' + getRoom('${room}').boss;
    const out = [];
    const why = {};
    for (let seed = 1; seed <= ${runs}; seed++) {
      __dev.newGame(0);
      let p = __dev.play();
      __dev.give(...${JSON.stringify(abil)});
      p.save.maxHp = ${hearts};
      p.save.lightMax = ${abil.includes('all') ? 6 : 3 + Math.floor(abil.length / 2)};
      p.modal = null;
      p.loadRoom('${room}', arenaEntry('${room}'));
      p.hp = ${hearts};
      p.light = p.save.lightMax;
      p.rng = new Rng(seed * 7919 + 13);
      const bot = new BossBot();
      let f = 0;
      let minBoss = 999;
      let phase = 0;
      for (; f < 60 * 150; f++) {
        const cur = __dev.play();
        if (!cur || cur.deathT > 0 || cur.save.flags[flag]) break;
        let m = bot.step(cur);
        if (cur.modal) m = f % 2 === 0 ? BIT.confirm : 0;
        __game.input.playback = [m];
        __game.input.playIndex = 0;
        const hp0 = cur.hp;
        const rt0 = cur.bossActive ? cur.bossActive.retortT : 0;
        __game.update();
        const b = cur.bossActive;
        if (cur.hp < hp0 && b && rt0 === 1) {
          const k = 'ОТПОР (фаза ' + b.phase + ', сост. ' + b.state + ')';
          why[k] = (why[k] || 0) + 1;
        } else if (cur.hp < hp0 && b) {
          // кто ударил: ближайшая опасная сущность или сам страж
          let best = 'страж', bd = Math.hypot(b.cx - cur.player.cx, b.cy - cur.player.cy) - Math.max(b.w, b.h) / 2;
          for (const e of cur.ents) { if (e === b || e.dead || !(e.touchDamage > 0)) continue; const d = Math.hypot(e.cx - cur.player.cx, e.cy - cur.player.cy) - Math.max(e.w, e.h) / 2; if (d < bd) { bd = d; best = e.constructor.name; } }
          const k = best + ' (фаза ' + (b.phase ?? '?') + ', сост. ' + b.state + (cur.player.onGround ? ', на земле' : ', в воздухе') + ')';
          why[k] = (why[k] || 0) + 1;
        }
        if (b) { minBoss = Math.min(minBoss, b.hp); phase = b.phase ?? phase; }
      }
      const cur = __dev.play();
      out.push({ seed, win: !!p.save.flags[flag], sec: Math.round(f / 60), hp: cur ? cur.hp : -1, boss: minBoss, phase });
      await new Promise((r) => setTimeout(r, 0));
    }
    __game.input.playback = null;
    return { out, why };
  })()`)) as { out: { seed: number; win: boolean; sec: number; hp: number; boss: number; phase: number }[]; why: Record<string, number> };
  const res = all.out;
  for (const r of res) console.log(`${String(r.seed).padStart(2)} ${r.win ? 'ПОБЕДА   ' : 'поражение'} ${String(r.sec).padStart(3)} с, сердец ${r.hp}, у стража осталось ${r.win ? 0 : r.boss}, фаза ${r.phase}`);
  const w = res.filter((r) => r.win).length;
  for (const [k, n] of Object.entries(all.why).sort((a, b) => b[1] - a[1])) console.log(`  урон ×${n}: ${k}`);
  console.log(`${room}: ${w}/${res.length} побед (${Math.round((100 * w) / res.length)}%)`);
} finally {
  await browser.close();
  await server.close();
}
