import { expect, test, type Page } from '@playwright/test';

/** Поручения и новые тайники — на настоящем движке: найти, отнести, получить. */
type F = { room: string; x: number; y: number; modal: string };
type Dev = { drive(s: [string, number][]): F[]; tp(id: string, x?: number, y?: number): void };

async function go(page: Page, q: string): Promise<void> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?' + q);
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.waitForTimeout(400);
  await page.evaluate(() => (window as unknown as { __loop: { stop(): void } }).__loop.stop());
  (page as unknown as { errs: string[] }).errs = errors;
}
const drive = (page: Page, steps: [string, number][]): Promise<F[]> => page.evaluate((s) => (window as unknown as { __dev: Dev }).__dev.drive(s), steps);
const tp = (page: Page, id: string, x: number, y: number): Promise<void> => page.evaluate(([i, a, b]) => (window as unknown as { __dev: Dev }).__dev.tp(i as string, a as number, b as number), [id, x, y] as const);
const settle: [string, number] = ['', 40];
const flags = (page: Page): Promise<Record<string, number>> => page.evaluate('__game.scene.save.flags') as Promise<Record<string, number>>;
/** Подойти вплотную — уже сделано телепортом; заговорить и дочитать до конца. */
async function talk(page: Page): Promise<void> {
  await drive(page, [settle, ['up', 1], ['', 30]]);
  // окно диалога открывается после загрузки модуля — ждём его, кадры при этом стоят
  let open = false;
  for (let i = 0; i < 40 && !open; i++) {
    open = (await page.evaluate('!!__game.scene.modal')) as boolean;
    if (!open) await page.waitForTimeout(50);
  }
  if (!open) throw new Error('диалог не открылся: ' + (await page.evaluate("(() => { const p = __game.scene; return JSON.stringify({ x: p.player.body.x, y: p.player.body.y, st: p.player.state, g: p.player.onGround, room: p.def.id, npcs: p.ents.filter((e) => e.d).map((e) => [e.id, e.x, e.near(p), e.talking]) }); })()")));
  for (let i = 0; i < 12; i++) {
    const f = await drive(page, [['confirm', 1], ['', 6], ['confirm', 1], ['', 30]]);
    if (!f.at(-1)!.modal) break;
  }
  expect((await drive(page, [['', 2]])).at(-1)!.modal).toBe('');
}

test('сумка Рафика: письмо за ложной стеной коллектора, Бибигул платит чаевые, журнал ведёт счёт', async ({ page }) => {
  await go(page, 'room=c_sewer&ab=all');
  await tp(page, 'c_sewer', 8, 14);
  // в стену слева от воды: она морок, за ней конверт
  await drive(page, [settle, ['left+jump', 16], ['left', 70]]);
  const s = (await page.evaluate("(() => { const s = __game.scene.save; return { got: s.flags['qi:let_kampir'], sec: s.collected.includes('secret:c_sewer:1,13'), toast: __game.scene.toast ? __game.scene.toast.text : '' }; })()")) as { got: number; sec: boolean; toast: string };
  expect(s.got).toBe(1);
  expect(s.sec).toBe(true);
  expect(s.toast).toContain('Бибигул');
  // конверт подобран — второй раз в комнате его нет
  await tp(page, 'c_depot', 6, 14);
  await tp(page, 'c_sewer', 8, 14);
  expect(await page.evaluate("__game.scene.ents.filter((e) => e.id === 'let_kampir').length")).toBe(0);
  // адресат в деревне у озера
  await tp(page, 'l_village', 8, 10);
  const coins = (await page.evaluate('__game.scene.save.coins')) as number;
  await talk(page);
  const fl = await flags(page);
  expect(fl['talk:q_let_kampir']).toBe(1);
  expect(await page.evaluate('__game.scene.save.coins')).toBe(coins + 25);
  // журнал: поручение известно, одно письмо из восьми доставлено
  await page.evaluate('__game.scene.openPause()');
  await page.waitForFunction('!!__game.scene.modal');
  const j = (await page.evaluate(`(() => { const p = __game.scene; const m = p.modal; m.page = 'journal'; m.tab = 1;
    const list = m.errands(p); __game.render(1); const q = list[0]; const out = { n: list.length, id: q.id, pr: q.progress(p.save) }; p.modal = null; return out; })()`)) as { n: number; id: string; pr: number[] };
  expect(j).toEqual({ n: 1, id: 'letters', pr: [1, 8] });
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('пока горячие: таймер идёт, остыли — Бибигул печёт снова, тень на рынке платит за запах', async ({ page }) => {
  await go(page, 'room=l_village&tx=8&ty=10&ab=all');
  await page.evaluate("__game.scene.save.flags['talk:k1'] = 1; __game.scene.save.flags['talk:k2'] = 1; __game.scene.save.flags['talk:k3'] = 1;");
  await talk(page);
  const a = (await page.evaluate("(() => { const p = __game.scene; __game.render(1); return { q: p.save.flags['q:bread'], left: p.save.flags['qt:bread'] - p.save.time, note: p.questNote ? p.questNote.head + ':' + p.questNote.name : '' }; })()")) as { q: number; left: number; note: string };
  expect(a.q).toBe(1);
  expect(a.left).toBeGreaterThan(140 * 60);
  expect(a.note).toBe('Новое поручение:Пока горячие');
  // не донёс: лепёшки остыли
  await page.evaluate("__game.scene.save.flags['qt:bread'] = __game.scene.save.time + 5");
  await drive(page, [['', 12]]);
  const cold = (await page.evaluate("(() => { const p = __game.scene; return { t: p.save.flags['qt:bread'] || 0, toast: p.toast ? p.toast.text : '' }; })()")) as { t: number; toast: string };
  expect(cold.t).toBe(0);
  expect(cold.toast).toContain('остыли');
  // новая партия — и бегом
  await talk(page);
  expect((await flags(page))['qt:bread']).toBeGreaterThan(0);
  await tp(page, 'r_market', 7, 14);
  const coins = (await page.evaluate('__game.scene.save.coins')) as number;
  await talk(page);
  const fl = await flags(page);
  expect(fl['q:bread']).toBe(2);
  expect(fl['qt:bread']).toBeUndefined();
  expect(await page.evaluate('__game.scene.save.coins')).toBe(coins + 120);
  expect(await page.evaluate("__game.scene.questNote.head")).toBe('Поручение выполнено');
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('охота считает тени только в балке, тур ждёт флажка, край света — за стеной на востоке', async ({ page }) => {
  await go(page, 'room=t_reeds&tx=4&ty=14&ab=all');
  const kill = "(() => { const p = __game.scene; const e = p.ents.find((x) => x.coins !== undefined && x.hp > 0 && !x.dead && x.touchDamage > 0); e.die(p); return p.save.flags['qk:hunt'] || 0; })()";
  // без поручения счёт не идёт
  expect(await page.evaluate(kill)).toBe(0);
  await page.evaluate("__game.scene.save.flags['q:hunt'] = 1");
  expect(await page.evaluate(kill)).toBe(1);
  expect(await page.evaluate("__game.scene.toast.text")).toContain('1 из 12');
  // в городе тени не в счёт
  await tp(page, 'c_metro', 6, 14);
  expect(await page.evaluate(kill)).toBe(1);

  // тур на карнизе телебашни: без флажков — просто камни
  await tp(page, 'c_antenna', 23, 5);
  await drive(page, [settle, ['right', 26]]);
  expect((await flags(page))['qi:flag_antenna']).toBeUndefined();
  await page.evaluate("__game.scene.save.flags['q:flags'] = 1");
  await drive(page, [['left', 26], ['right', 26], ['', 20]]);
  expect((await flags(page))['qi:flag_antenna']).toBe(1);
  await page.evaluate('__game.render(1)');

  // край света: с настила — прыжок в скалу справа, она пропускает
  await tp(page, 'p_wind', 18, 8);
  // Одна фаза порыва независимо от того, сколько кадров прошло до остановки цикла.
  await page.evaluate('__game.scene.time = 120');
  // ветер здесь встречный и сильный: одного прыжка не хватает, нужен второй
  await drive(page, [settle, ['right', 6], ['right+jump', 16], ['right', 2], ['right+jump', 12], ['right', 60]]);
  const edge = (await page.evaluate("(() => { const p = __game.scene; return { sec: p.save.collected.includes('secret:p_wind:24,6'), x: Math.floor(p.player.cx / 16), y: Math.floor(p.player.body.y / 16) }; })()")) as { sec: boolean; x: number; y: number };
  expect(edge.sec).toBe(true);
  expect(edge.x).toBeGreaterThanOrEqual(24);
  // картограф ждёт рассказа
  await page.evaluate("__game.scene.save.flags['talk:z1'] = 1");
  await tp(page, 'l_village', 23, 10);
  await talk(page);
  expect((await flags(page))['q:edge']).toBe(2);
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('поплавок под корягой на дне Камышей; письмо в башне Хисора — под уступом', async ({ page }) => {
  await go(page, 'room=l_reeds&ab=all');
  // ныряем на дно и идём вправо — в «камень»
  await tp(page, 'l_reeds', 9, 14);
  await drive(page, [['right+down', 40], ['right', 60]]);
  const f = (await page.evaluate("(() => { const s = __game.scene.save; return { fl: s.flags['qi:float'], sec: s.collected.includes('secret:l_reeds:13,13') }; })()")) as { fl: number; sec: boolean };
  expect(f).toEqual({ fl: 1, sec: true });
  // рыбак берёт поплавок и без просьбы: осколок сердца
  await tp(page, 'v_camp', 21, 14);
  const sh = (await page.evaluate('__game.scene.save.heartShards')) as number;
  await talk(page);
  expect((await flags(page))['q:float']).toBe(2);
  expect(await page.evaluate('__game.scene.save.heartShards')).toBe(sh + 1);
  // башня Хисора: с нижнего настила — прыжок под уступ
  await tp(page, 'h_tower', 20, 11);
  await drive(page, [settle, ['right+jump', 14], ['right', 90]]);
  const h = (await page.evaluate("(() => { const s = __game.scene.save; return { l: s.flags['qi:let_astronom'], sec: s.collected.includes('secret:h_tower:24,9') }; })()")) as { l: number; sec: boolean };
  expect(h).toEqual({ l: 1, sec: true });
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});
