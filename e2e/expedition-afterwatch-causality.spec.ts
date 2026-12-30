import { expect, test, type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import type { SaveData } from '../src/game/save';

type Win = Window & { __game: Game; __loop: Loop };
const slot = 'expedition4:pamir_shadow_slot_0';
const l = 'ArrowLeft', r = 'ArrowRight', up = 'ArrowUp', down = 'ArrowDown', jump = 'Space';

const cases = [
  { end: 'duty', lang: 'ru', table: /Сафар принял пост/, reply: /Один огонь/, name: 'Страж' },
  { end: 'defer', lang: 'tg', table: /Дарича ҳанӯз баста/, reply: /бе чароғ|Даричаро бастам/, name: 'Посбон' },
  { end: 'dawn', lang: 'en', table: /each household decide/, reply: /Three lights\. Two windows/, name: 'Guard' },
] as const;

async function boot(page: Page, c: typeof cases[number]) {
  await page.addInitScript(({ slot, c }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', { configurable: true, get: () => loop, set(v: Loop) { loop = v; v.stop(); } });
    if (!localStorage.getItem(slot)) {
      localStorage.setItem(slot, JSON.stringify({
        version: 2, room: 'h_gate', saveId: 'h_gate',
        bosses: ['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow'],
        abilities: ['dash', 'wall', 'pogo', 'light', 'swim', 'double', 'hook'],
        flags: { hisor_watch_kept: 1, 'hall:open': 1, h_ledger_witnessed: 1,
          hisor_finale_ready: 1, hisor_finale_chosen: 1, h_hatch: 1, ['ending:' + c.end]: 1 },
        visited: ['h_gate', 'h_throne'], ending: c.end, difficulty: 'normal', coins: 117, maxHp: 5, heartShards: 1,
      }));
    }
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    localStorage.setItem('expedition4:pamir_shadow_settings', JSON.stringify({
      lang: c.lang, music: 0, sfx: 0, shake: false, fullscreen: false,
    }));
  }, { slot, c });
  const tick = (n: number) => page.evaluate(n => { const g = (window as unknown as Win).__game; for (let i = 0; i < n; i++) g.update(); }, n);
  const key = async (keys: string[], n: number, after = 0) => {
    for (const k of keys) await page.keyboard.down(k);
    try { await tick(n); } finally { for (const k of keys) await page.keyboard.up(k); }
    if (after) await tick(after);
  };
  const scene = () => page.evaluate(() => {
    const g = (window as unknown as Win).__game;
    return { id: g.scene?.id, page: (g.scene as Title)?.page };
  });
  const start = async () => {
    await page.waitForFunction(() => !!(window as unknown as Win).__loop);
    await tick(45);
    await key(['Enter'], 2, 4);
    if ((await scene()).page === 'news') await key(['Escape'], 2, 4);
    expect((await scene()).page).toBe('main');
    await key(['Enter'], 2, 80);
    expect((await scene()).id).toBe('Play');
  };
  await page.goto('/?world=expedition&hd=1');
  await start();
  const read = () => page.evaluate(() => {
    const p = (window as unknown as Win).__game.scene as Play;
    return { x: p.player.cx / 16, f: p.player.bottom / 16, landed: p.player.onGround, hp: p.hp, room: p.def.id,
      ending: p.save.ending, modal: (p.modal as { script?: { who: string; speakerName?: string; text: string }[] } | null)?.script ?? null,
      toast: p.toast?.raw ?? p.toast?.text,
      objects: p.ents.filter(e => 'frame' in e && [11*16,45*16].includes(e.x)).map(e => [e.x/16,e.y/16]),
    };
  });
  const walk = async (x: number) => {
    for (let i=0; i<44; i++) {
      const s=await read(), d=x-s.x;
      if(Math.abs(d)<.38) return;
      await key([d>0?r:l],Math.max(1,Math.min(65,Math.floor((Math.abs(d)-.25)*7))),5);
    }
    throw Error('walk '+x+': '+JSON.stringify(await read()));
  };
  const complete = async () => {
    for (let i=0; i<12 && (await read()).modal; i++) await key(['Enter'],1,16);
    expect((await read()).modal).toBeNull();
  };
  const capture = async () => { await page.evaluate(() => { const g = (window as unknown as Win).__game; g.render(1);g.render(1); }); };
  const raw = () => page.evaluate(slot => JSON.parse(localStorage.getItem(slot)!) as SaveData,slot);
  const reload = async () => { await page.reload(); await start(); expect((await read()).room).toBe('h_gate'); };
  const table = async () => {
    await walk(18.5);
    for (const floor of [18,21,24,27]) {
      await key([down,jump],1,30);
      expect((await read()).f).toBe(floor);
    }
    await walk(11.5);
    expect((await read()).f).toBe(27);
  };
  const frame = async () => {
    // Climb the two authored terraces on the east, then cross west to the frame.
    await walk(52.5);
    await key([jump],24,28);
    expect((await read()).f).toBe(12);
    await walk(51.5);
    await key([jump,l],20,40);
    const a = await read();
    expect(a.room).toBe('h_gate');
    if(a.f!==9)throw Error('frame landing '+JSON.stringify(a));
    await walk(45.5);
    expect((await read()).f).toBe(9);
  };
  return { read, raw, reload, key, tick, walk, frame, table, complete, capture };
}

for (const c of cases) {
  test('Expedition • v2 ending '+c.end+' • actual table, upper frame, two reloads • '+c.lang, async ({ page }, info) => {
    const h = await boot(page,c);
    expect(await h.read()).toMatchObject({ room:'h_gate', ending:c.end, hp:5, objects:[[11,26],[45,8]] });
    if (c.end === 'duty') {
      await h.frame();
      await h.key([up],1,16);
      expect((await h.read()).modal).toBeNull();
      expect((await h.read()).toast).toMatch(/Полотно внизу/);
      expect((await h.raw()).flags.h_afterwatch_posted).toBeUndefined();
      await h.reload();
    }
    await h.table();
    await h.key([up],1,16);
    const lines = (await h.read()).modal!;
    expect(lines[0]).toMatchObject({who:'guard',speakerName:c.name,text:expect.stringMatching(c.table)});
    expect((await h.raw()).flags.h_afterwatch_cloth).toBeUndefined();
    await h.tick(115);
    await h.capture();
    await page.screenshot({path:info.outputPath('dialog-'+c.lang+'.png')});
    await h.complete();
    expect((await h.raw()).flags.h_afterwatch_cloth).toBe(1);
    await h.capture();
    await page.screenshot({path:info.outputPath('table-'+c.lang+'.png')});
    await h.reload();
    await h.frame();
    await h.key([up],1,16);
    expect((await h.read()).modal?.[0]?.text).toMatch(c.reply);
    expect((await h.raw()).flags.h_afterwatch_posted).toBe(1);
    await h.complete();
    await h.capture();
    await page.screenshot({path:info.outputPath('frame-'+c.lang+'.png')});
    await h.reload();
    const beforeReplay = await h.raw();
    await h.frame();
    await h.key([up],1,16);
    expect((await h.read()).modal?.[0]?.text).toMatch(c.reply);
    await h.complete();
    const s = await h.raw();
    expect(s).toEqual(beforeReplay);
    expect(s).toMatchObject({ ending:c.end, coins:117, maxHp:5, heartShards:1, deaths:0,
      flags:{h_afterwatch_cloth:1,h_afterwatch_posted:1,['ending:'+c.end]:1} });
    expect(s.flags['boss:shadow']).toBeUndefined();
    expect(s.bosses).toContain('shadow');
    expect(cases.filter(o=>o.end!==c.end).every(o=>!s.flags['ending:'+o.end])).toBe(true);
    expect((await h.read()).hp).toBe(5);
  });
}
