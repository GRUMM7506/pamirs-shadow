import { expect, test, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import { continueClassic } from './fixtures/classic-continue';

/**
 * Каждая способность и базовые действия — на настоящем движке, синхронным вводом (`__dev.drive`).
 * Проверяем не «не падает», а что действие действительно делает то, что обещает подсказка.
 */
type F = { room: string; x: number; y: number; vx: number; vy: number; state: string; hp: number; wall: number; water: boolean; lit: boolean; light: number; ents: number; modal: string };
type Dev = { drive(s: [string, number][]): F[]; tp(id: string, x?: number, y?: number): void; give(...a: string[]): void };

async function go(page: Page, q: string): Promise<void> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?' + q);
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.waitForTimeout(400);
  // кадры идут только через drive: иначе между вызовами игра шагает сама и тест зависит от скорости машины
  await page.evaluate(() => (window as unknown as { __loop: { stop(): void } }).__loop.stop());
  (page as unknown as { errs: string[] }).errs = errors;
}
const drive = (page: Page, steps: [string, number][]): Promise<F[]> => page.evaluate((s) => (window as unknown as { __dev: Dev }).__dev.drive(s), steps);
const tp = (page: Page, id: string, x: number, y: number): Promise<void> => page.evaluate(([i, a, b]) => (window as unknown as { __dev: Dev }).__dev.tp(i as string, a as number, b as number), [id, x, y] as const);
const give = (page: Page, a: string): Promise<void> => page.evaluate((x) => (window as unknown as { __dev: Dev }).__dev.give(x), a);
const settle: [string, number] = ['', 40];

test('ходьба, прыжок, двойной прыжок', async ({ page }) => {
  await go(page, 'room=c_market');
  const walk = await drive(page, [settle, ['right', 40]]);
  expect(walk.at(-1)!.x - walk[39]!.x).toBeGreaterThan(40);
  const y0 = (await drive(page, [settle])).at(-1)!.y;
  const single = await drive(page, [['jump', 14], ['', 40]]);
  const h1 = y0 - Math.min(...single.map((f) => f.y));
  expect(h1).toBeGreaterThan(30);
  await give(page, 'double');
  await drive(page, [settle]);
  const dbl = await drive(page, [['jump', 14], ['', 4], ['jump', 14], ['', 40]]);
  const h2 = y0 - Math.min(...dbl.map((f) => f.y));
  expect(h2).toBeGreaterThan(h1 + 15);
});

test('рывок: без способности — подсказка, со способностью — резкий бросок', async ({ page }) => {
  await go(page, 'room=c_market');
  const none = await drive(page, [settle, ['dash', 1], ['', 14]]);
  expect(none.some((f) => f.state === 'dash')).toBe(false);
  const hint = await page.evaluate(() => (window as unknown as { __game: { scene: { toast?: { text?: string } | null } } }).__game.scene.toast);
  expect(JSON.stringify(hint)).toContain('Рывка пока нет');
  await give(page, 'dash');
  const f = await drive(page, [settle, ['dash', 1], ['', 14]]);
  expect(f.some((s) => s.state === 'dash')).toBe(true);
  expect(Math.abs(f.at(-1)!.x - f[39]!.x)).toBeGreaterThan(40);
  // рывок в воздухе
  const air = await drive(page, [settle, ['jump', 6], ['dash', 1], ['', 10]]);
  expect(air.slice(46).some((s) => s.state === 'dash')).toBe(true);
});

test('цепкие руки: скольжение по стене и прыжок от неё', async ({ page }) => {
  await go(page, 'room=v_wall');
  await tp(page, 'v_wall', 14, 5);
  const noWall = await drive(page, [['left', 30]]);
  expect(noWall.some((f) => f.wall !== 0 && f.vy < 2 && f.vy > 0)).toBe(false);
  await give(page, 'wall');
  await tp(page, 'v_wall', 14, 5);
  const slide = await drive(page, [['left', 30]]);
  const sliding = slide.filter((f) => f.wall !== 0);
  expect(sliding.length).toBeGreaterThan(5);
  expect(Math.max(...sliding.slice(-5).map((f) => f.vy))).toBeLessThan(3);
  const jump = await drive(page, [['left+jump', 1], ['jump', 8]]);
  expect(jump.some((f) => f.vx > 0.5)).toBe(true);
  expect(jump.some((f) => f.vy < -2)).toBe(true);
});

test('удар вниз: отскок от шипов', async ({ page }) => {
  await go(page, 'room=v_gorge&ab=pogo');
  await tp(page, 'v_gorge', 18, 8); // над шипами, мимо платформ
  const hp0 = (await drive(page, [['', 1]]))[0]!.hp;
  // как игрок: бьём вниз, когда до шипов (y=224) остаётся меньше ладони
  const f: F[] = [];
  for (let i = 0; i < 240; i++) {
    const cur = f.at(-1);
    const near = !!cur && cur.vy > 1 && cur.y + 20 > 200;
    f.push(...(await drive(page, [[near ? 'down+attack' : 'down', 1]])));
  }
  const falling = f.findIndex((s) => s.vy > 2);
  const bounces = f.slice(falling).filter((s, i, a) => i > 0 && s.vy < -2 && a[i - 1]!.vy > 0).length;
  expect(bounces).toBeGreaterThanOrEqual(3);
  // шипы ни разу не достали (после укола герой замирает и переносится на безопасное место);
  // урон тут возможен только от камнепада — эта комната так задумана
  expect(f.some((s) => s.state === 'frozen')).toBe(false);
  expect(f.at(-1)!.hp).toBeGreaterThanOrEqual(hp0 - 2);
});

test('дыхание озера: плаваем вверх и вниз', async ({ page }) => {
  await go(page, 'room=l_cave&ab=swim');
  await tp(page, 'l_cave', 14, 13);
  const f = await drive(page, [['', 30], ['up', 25]]);
  expect(f.every((s) => s.water)).toBe(true);
  expect(f[29]!.y - f.at(-1)!.y).toBeGreaterThan(10);
  const d = await drive(page, [['down', 25]]);
  expect(d.at(-1)!.y - d[0]!.y).toBeGreaterThan(10);
  // ранили под водой — оглушение проходит, снова можно бить (раньше герой застревал в «ранен»)
  await page.evaluate(() => (window as unknown as { __game: { scene: { damage(n: number, x: number): void; player: { cx: number } } } }).__game.scene.damage(1, 0));
  const hurt = await drive(page, [['', 40]]);
  expect(hurt[0]!.state).toBe('hurt');
  expect(hurt.at(-1)!.state).toBe('normal');
  const canHit = await page.evaluate(() => {
    const w = window as unknown as { __dev: { drive(s: [string, number][]): unknown }; __game: { scene: { attack: unknown } } };
    w.__dev.drive([['', 80], ['attack', 1]]);
    return !!w.__game.scene.attack;
  });
  expect(canHit).toBe(true);
});

test('свет и луч', async ({ page }) => {
  await go(page, 'room=r_shrine&ab=light');
  const f = await drive(page, [settle, ['light', 60]]);
  expect(f.at(-1)!.lit).toBe(true);
  expect(f.at(-1)!.light).toBeLessThan(f[39]!.light);
  const c = await drive(page, [settle, ['cast', 1], ['', 2]]);
  expect(c.at(-1)!.ents).toBeGreaterThan(c[39]!.ents);
  expect(c.at(-1)!.light).toBeLessThan(c[39]!.light);
});

test('нить света: рывок у кольца притягивает', async ({ page }) => {
  await go(page, 'room=p_shrine&ab=dash,hook');
  await tp(page, 'p_shrine', 8, 8);
  const f = await drive(page, [['', 2], ['dash', 1], ['', 20]]);
  expect(f.some((s) => s.state === 'hook')).toBe(true);
});

test('отдых у чайханы, карта, пауза, смерть и возрождение', async ({ page }) => {
  await go(page, 'room=v_camp');
  await tp(page, 'v_camp', 5, 14);
  await page.evaluate(() => ((window as unknown as { __game: { scene: { hp: number } } }).__game.scene.hp = 1));
  const rest = await drive(page, [settle, ['up', 1], ['', 30]]);
  expect(rest.at(-1)!.hp).toBeGreaterThan(1);
  // окна подгружаются отдельными модулями: ждём, пока окно появится, а не считаем кадры
  const modal = async (): Promise<string> => (await drive(page, [['', 1]])).at(-1)!.modal;
  await expect.poll(modal).not.toBe(''); // меню чайханы
  await drive(page, [['', 12], ['back', 1], ['', 5]]);
  await expect.poll(modal).toBe('');
  await drive(page, [['map', 1]]);
  await expect.poll(modal).not.toBe('');
  await drive(page, [['', 8], ['map', 1], ['', 5]]);
  await expect.poll(modal).toBe('');
  await drive(page, [['pause', 1]]);
  await expect.poll(modal).not.toBe('');
  await drive(page, [['', 8], ['pause', 1], ['', 5]]);
  // смерть на шипах → возрождение у последнего отдыха
  await tp(page, 'v_gorge', 18, 8);
  // последнее сердце и шипы (тот же путь, что касание шипов) — без расчёта на случайный камень
  await page.evaluate(() => {
    const sc = (window as unknown as { __game: { scene: { hp: number; hazard(): void } } }).__game.scene;
    sc.hp = 1;
    sc.hazard();
  });
  const die = await drive(page, [['', 400]]);
  expect(die.some((s) => s.state === 'dead' || s.hp === 0)).toBe(true);
  expect(die.at(-1)!.room).toBe('v_camp');
  expect(die.at(-1)!.hp).toBeGreaterThan(1);
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('тайный ход: стена глуха снаружи и ломается изнутри, ложное дно озера ведёт в водовод', async ({ page }) => {
  const tile = (): Promise<number> => page.evaluate('__game.scene.map.get(28, 14)');
  await go(page, 'room=v_ledge&tx=25&ty=14&ab=all');
  // снаружи: бьём — стена на месте
  await drive(page, [settle, ['right', 20], ['right+attack', 2], ['', 20]]);
  expect(await tile()).toBe(5);
  // изнутри: из лагеря сквозь ложную стену, удар — и ход открыт в обе стороны
  await tp(page, 'p_camp', 3, 14);
  const f = await drive(page, [settle, ['left', 38], ['left+attack', 2], ['', 16], ['left', 50]]);
  expect(f.at(-1)!.room).toBe('v_ledge');
  expect(await tile()).toBe(0);
  expect(f.at(-1)!.x).toBeLessThan(28 * 16);
  expect(await page.evaluate("__game.scene.save.flags['pass:p_camp|v_ledge']")).toBe(1);
  expect(await page.evaluate("__game.scene.save.collected.includes('secret:v_ledge:28,13')")).toBe(true);
  // ложное дно: ныряем у правого края отмелей — и мы в водоводе; всплываем обратно
  await tp(page, 'l_shallows', 56, 12);
  const down = await drive(page, [settle, ['down', 140]]);
  expect(down.at(-1)!.room).toBe('l_aqueduct');
  const up = await drive(page, [['up', 200]]);
  expect(up.at(-1)!.room).toBe('l_shallows');
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('тропа чайханщиков: из чайханы в чайхану, игра сохраняется на новом месте', async ({ page }) => {
  await go(page, 'room=v_camp&tx=5&ty=14');
  await page.evaluate("__game.scene.save.visited.push('c_teahouse')");
  const modal = async (): Promise<string> => (await drive(page, [['', 1]])).at(-1)!.modal;
  await drive(page, [settle, ['up', 1], ['', 30]]);
  await expect.poll(modal).not.toBe(''); // меню чайханы: «Отдохнуть ещё», «В путь», «Встать»
  await drive(page, [['', 12], ['down', 1], ['', 3], ['confirm', 1], ['', 12]]);
  // список чайхан: текущая выбрана, следующая вниз — «Сомон»
  const f = await drive(page, [['down', 1], ['', 3], ['confirm', 1], ['', 40]]);
  expect(f.at(-1)!.room).toBe('c_teahouse');
  expect(f.at(-1)!.modal).toBe('');
  expect(await page.evaluate('__game.scene.save.room')).toBe('c_teahouse');
  // герой на ногах и может идти
  const walk = await drive(page, [['right', 30]]);
  expect(walk.at(-1)!.x).toBeGreaterThan(walk[0]!.x + 20);
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('шевроны у проёма не горят с порога: появляются, если помяться рядом, и гаснут, когда путь известен', async ({ page }) => {
  await go(page, 'room=c_roof');
  const shown = (): Promise<number> => page.evaluate("__game.scene.ents.filter((e) => e.exitShown === true).length");
  await drive(page, [settle, ['right', 60]]);
  expect(await shown()).toBe(0);
  // встал на настил над проёмом и стоит
  await tp(page, 'c_roof', 14, 12);
  await drive(page, [['', 60]]);
  expect(await shown()).toBe(0);
  await drive(page, [['', 90]]);
  expect(await shown()).toBe(1);
  // спустился и вернулся: дорога известна — подсказка больше не нужна
  await page.evaluate("__game.scene.save.visited.push('c_alley')");
  await drive(page, [['', 120]]);
  expect(await shown()).toBe(0);
});

test('стража не закликать: после серии ударов он закрывается и бьёт вокруг себя', async ({ page }) => {
  await go(page, 'room=v_bridge&ab=all');
  // войти на арену и дождаться конца представления
  await page.evaluate("(() => { const p = __game.scene; p.save.maxHp = 9; __dev.arena('v_bridge'); p.hp = 9; })()");
  await drive(page, [['right', 60], ['', 170]]);
  const r = (await page.evaluate(`(() => {
    const p = __game.scene; const b = p.bossActive; const out = {};
    out.hp0 = b.hp;
    // четыре удара проходят, пятый запускает отпор
    for (let i = 0; i < 4; i++) b.onHit(p, 1, 1, 'melee');
    out.before = b.retortT;
    b.onHit(p, 1, 1, 'melee');
    out.after = b.retortT; out.hp5 = b.hp;
    // пока страж закрыт, удары звенят
    b.onHit(p, 1, 1, 'melee');
    out.hpShut = b.hp;
    // герой стоит вплотную и не уходит
    p.player.body.x = b.x - 24; p.player.body.y = b.y + b.h - p.player.body.h; p.player.invuln = 0;
    out.heroHp0 = p.hp;
    return out;
  })()`)) as { hp0: number; before: number; after: number; hp5: number; hpShut: number; heroHp0: number };
  expect(r.before).toBe(0);
  expect(r.after).toBeGreaterThan(20);
  expect(r.hp5).toBe(r.hp0 - 5);
  expect(r.hpShut).toBe(r.hp5);
  const f = await drive(page, [['', r.after + 40]]);
  expect(f.at(-1)!.hp).toBeLessThan(r.heroHp0);
  expect(await page.evaluate('__game.scene.bossActive.retortT')).toBe(0);
});

test('у каждого стража есть новый приём, и он выпускает свою угрозу', async ({ page }) => {
  await go(page, 'room=c_boss&ab=all');
  const wake = "for (let i = 0; i < 400 && !p.bossActive; i++) __dev.drive([[p.player.cx < p.map.pw / 2 ? 'right' : 'left', 1]]); __dev.drive([['', 170]]); const b = p.bossActive;";
  const cases: [string, number, number, string][] = [
    ['c_boss', 5, 40, 'beam'],
    ['v_bridge', 5, 40, 'bouncer'],
    ['r_boss', 4, 40, 'beam'],
    ['k_boss', 4, 40, 'moth'],
    ['p_peak', 5, 50, 'ice'],
    ['h_throne', 7, 40, 'phantom'],
  ];
  for (const [room, state, frames, kind] of cases) {
    const n = await page.evaluate(`(() => { let p = __game.scene; p.save.maxHp = 14; __dev.arena('${room}'); p.hp = 14; ${wake}
      b.setState(${state}); __dev.drive([['', ${frames}]]); return __dev.hazards().${kind}; })()`);
    expect(n, `${room}: ${kind}`).toBeGreaterThan(0);
  }
  // водоворот Наҳанга тянет героя к пасти
  const pull = await page.evaluate(`(() => { const p = __game.scene; __dev.arena('l_deep'); p.hp = 14; ${wake} b.setState(4); p.player.body.x = b.cx - 110; p.player.body.y = b.cy - 30;
    __dev.drive([['', 50]]); const d0 = Math.hypot(b.cx - p.player.cx, b.cy - p.player.cy);
    __dev.drive([['', 60]]); return d0 - Math.hypot(b.cx - p.player.cx, b.cy - p.player.cy); })()`);
  expect(pull).toBeGreaterThan(8);
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('стражи Тигровой балки: просыпаются, проводят все приёмы, победа открывает награду', async ({ page }) => {
  await go(page, 'room=t_den&ab=all');
  for (const [room, tx, ty, walk, id, states] of [
    ['t_den', 54, 14, 'left', 'boar', [1, 2, 3, 4]],
    ['t_heart', 3, 10, 'right', 'albasty', [1, 2, 3, 4]],
  ] as const) {
    await page.evaluate(`(() => { const p = __game.scene; p.save.maxHp = 14; __dev.tp('${room}', ${tx}, ${ty}); p.hp = 14; })()`);
    const r = (await page.evaluate(`(() => { const p = __game.scene;
      for (let i = 0; i < 400 && !p.bossActive; i++) __dev.drive([['${walk}', 1]]);
      __dev.drive([['', 170]]); const b = p.bossActive; const out = { id: b.bossId, hp: b.hp, locked: p.lockedDoors };
      for (const st of ${JSON.stringify(states)}) { p.hp = 14; b.setState(st); b.tell(30); if (b.aim) b.aim(p.player.cx); __dev.drive([['', 200]]); }
      p.hp = 14; b.sunk = false; b.retortT = 0; b.hp = 1; b.onHit(p, 1, 1, 'melee'); __dev.drive([['', 400]]);
      out.flag = p.save.flags['boss:${id}']; out.unlocked = !p.lockedDoors; out.left = p.ents.filter((e) => e.touchDamage > 0 && !e.dead).length;
      return out; })()`)) as { id: string; hp: number; locked: boolean; flag: number; unlocked: boolean; left: number };
    expect(r.id).toBe(id);
    expect(r.hp).toBeGreaterThan(40);
    expect(r.locked).toBe(true);
    expect(r.flag).toBe(1);
    expect(r.unlocked).toBe(true);
    expect(r.left).toBe(0);
  }
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('Изнанка: пол тайника проваливается; тот, кто внизу, проводит все приёмы, встаёт, говорит и падает дважды', async ({ page }) => {
  await go(page, 'room=k_root&ab=all');
  await tp(page, 'k_root', 33, 14);
  const fall = await drive(page, [['', 140]]);
  expect(fall.at(-1)!.room).toBe('x_drop');
  // три раунда: все тринадцать приёмов, потом первый «конец»
  const a = (await page.evaluate(`(() => { const p = __game.scene; p.save.maxHp = 14; __dev.tp('x_stage', 4, 14); p.hp = 14;
    window.__dark0 = p.lightLayer.darkness;
    for (let i = 0; i < 600 && !p.bossActive; i++) __dev.drive([['right', 1]]);
    __dev.drive([['', 170]]); const b = p.bossActive; const out = { id: b.bossId, hp: b.hp, locked: p.lockedDoors, moves: 0 };
    for (let m = 1; m <= 13; m++) { p.hp = 14; b.begin(m);
      for (let n = 0; n < 900 && b.state !== 0; n++) { __dev.drive([['', 1]]); if (p.hp < 6) p.hp = 14; }
      if (b.state === 0) out.moves++; b.restT = 40; }
    p.hp = 14; b.restT = 999; __dev.drive([['', 2]]); b.retortT = 0; b.hp = 1; b.onHit(p, 5, 1, 'melee');
    out.fakeFlag = p.save.flags['boss:tigran'] || 0; out.fakeState = b.state;
    return out; })()`)) as { id: string; hp: number; locked: boolean; moves: number; fakeFlag: number; fakeState: number };
  expect(a.id).toBe('tigran');
  expect(a.hp).toBeGreaterThan(100);
  expect(a.locked).toBe(true);
  expect(a.moves).toBe(13);
  // первая победа — ложная: флага нет
  expect(a.fakeFlag).toBe(0);
  expect(a.fakeState).toBe(14);
  // окно разговора подгружается отдельно — даём странице вдохнуть
  await page.waitForTimeout(300);
  const b = (await page.evaluate(`(() => { const p = __game.scene; const b = p.bossActive; const out = { curtain: false, talk: 0, speakers: [], moves: 0, balls: 0 };
    for (let n = 0; n < 1500 && b.state === 14; n++) { p.hp = 14;
      if (p.modal) { out.talk++; const w = p.modal.script[p.modal.i]; if (w && out.speakers.at(-1) !== w.who) out.speakers.push(w.who); }
      __dev.drive([[p.modal && n % 6 === 0 ? 'jump' : '', 1]]); out.curtain = out.curtain || !!p.victory; }
    out.state = b.state; out.overtimeHp = b.hp; out.maxHp = b.maxHp; out.stillLocked = p.lockedDoors; out.victoryGone = !p.victory; out.flag = p.save.flags['boss:tigran'] || 0; out.heard = p.save.flags['seen:overtime'] || 0;
    // овертайм: шесть приёмов с мячом
    for (let m = 15; m <= 20; m++) { p.hp = 14; b.begin(m);
      for (let n = 0; n < 900 && b.state !== 0; n++) { __dev.drive([['', 1]]); out.balls = Math.max(out.balls, p.ents.filter((e) => 'bounces' in e).length); if (p.hp < 6) p.hp = 14; }
      if (b.state === 0) out.moves++; b.restT = 40; }
    // мяч можно отбить: он летит в хозяина
    p.hp = 14; const hp0 = b.hp; b.begin(15); let ball = null;
    for (let k = 0; k < 120 && !ball; k++) { __dev.drive([['', 1]]); ball = p.ents.find((e) => 'bounces' in e && !e.dead); }
    out.hit = !!ball && ball.onHit(p, 1, Math.sign(b.cx - ball.cx), 'melee');
    for (let k = 0; k < 90; k++) { __dev.drive([['', 1]]); if (p.hp < 6) p.hp = 14; }
    out.returned = hp0 - b.hp;
    // второй мяч сразу следом не ранит: залп, отбитый одним взмахом, — один удар
    p.hp = 14; const hp1 = b.hp; b.begin(15); ball = null;
    for (let k = 0; k < 120 && !ball; k++) { __dev.drive([['', 1]]); ball = p.ents.find((e) => 'bounces' in e && !e.dead && !e.friendly); }
    b.deflectT = 300; if (ball) ball.onHit(p, 1, Math.sign(b.cx - ball.cx), 'melee');
    for (let k = 0; k < 90; k++) { __dev.drive([['', 1]]); if (p.hp < 6) p.hp = 14; }
    out.gap = hp1 - b.hp; b.deflectT = 0;
    p.hp = 14; b.begin(0); b.restT = 999; __dev.drive([['', 2]]); b.retortT = 0; b.hp = 1; b.onHit(p, 5, 1, 'melee'); __dev.drive([['', 500]]);
    out.endFlag = p.save.flags['boss:tigran']; out.unlocked = !p.lockedDoors; out.left = p.ents.filter((e) => e.touchDamage > 0 && !e.dead).length;
    out.light = Math.abs(p.lightLayer.darkness - window.__dark0) < 0.01;
    return out; })()`)) as { curtain: boolean; talk: number; speakers: string[]; moves: number; balls: number; state: number; overtimeHp: number; maxHp: number; stillLocked: boolean; victoryGone: boolean; flag: number; heard: number; returned: number; gap: number; hit: boolean; endFlag: number; unlocked: boolean; left: number; light: boolean };
  // занавес показали и убрали, он встал и сказал своё, курьер ответил
  expect(b.curtain).toBe(true);
  expect(b.victoryGone).toBe(true);
  expect(b.talk).toBeGreaterThan(30);
  expect(b.speakers).toEqual(['tigran', 'hero', 'tigran']);
  // во второй раз он скажет короче
  expect(b.heard).toBe(1);
  // овертайм: здоровье вернулось целиком, двери всё ещё заперты, флага всё ещё нет
  expect(b.state).toBe(0);
  expect(b.overtimeHp).toBe(b.maxHp);
  expect(b.stillLocked).toBe(true);
  expect(b.flag).toBe(0);
  expect(b.moves).toBe(6);
  expect(b.balls).toBeGreaterThan(2);
  expect(b.hit).toBe(true);
  expect(b.returned).toBe(2);
  expect(b.gap).toBe(0);
  // настоящий конец
  expect(b.endFlag).toBe(1);
  expect(b.unlocked).toBe(true);
  expect(b.left).toBe(0);
  expect(b.light).toBe(true);
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('Ашт: сквозь стену у пирса, овечья спина пружинит, ягнёнок бежит домой', async ({ page }) => {
  await go(page, 'room=l_pier&tx=4&ty=10&ab=all');
  // стена за пирсом — морок: идём в неё и выходим на овечью тропу
  const f = await drive(page, [settle, ['left', 90]]);
  expect(f.at(-1)!.room).toBe('a_trail');
  expect(await page.evaluate("__game.scene.save.collected.includes('secret:a_trail:23,9')")).toBe(true);
  // падаем овце на спину: подбрасывает выше прыжка и не ранит
  const b = (await page.evaluate(`(() => { const p = __game.scene; const s = p.ents.find((e) => e.sprung !== undefined);
    const hp = p.hp; const pb = p.player.body; pb.x = s.cx - pb.w / 2; pb.y = s.y - 60; pb.vx = 0; pb.vy = 0;
    let top = 0; for (let i = 0; i < 40; i++) { __dev.drive([['', 1]]); top = Math.min(top, pb.vy); }
    return { top, hurt: hp - p.hp, flag: p.save.flags['sheep:bounce'], alive: !s.dead }; })()`)) as { top: number; hurt: number; flag: number; alive: boolean };
  expect(b.top).toBeLessThan(-6.5);
  expect(b.hurt).toBe(0);
  expect(b.flag).toBe(1);
  expect(b.alive).toBe(true);
  // овцу бить можно, толку нет: ни света, ни урона
  const hit = (await page.evaluate(`(() => { const p = __game.scene; const s = p.ents.find((e) => e.sprung !== undefined);
    const l = p.light; const r = s.onHit(p, 5, 1, 'melee'); return { r, dl: p.light - l, dead: s.dead }; })()`)) as { r: boolean; dl: number; dead: boolean };
  expect(hit).toEqual({ r: false, dl: 0, dead: false });
  // ягнёнок на досках
  await tp(page, 'a_trail', 8, 11);
  await drive(page, [settle, ['left', 6], ['right', 12]]);
  expect(await page.evaluate("__game.scene.save.flags['lamb:trail']")).toBe(1);
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('Хуршед: просыпается, проводит все приёмы, сдаётся и остаётся пить чай', async ({ page }) => {
  await go(page, 'room=a_orchard&ab=all');
  await page.evaluate("(() => { const p = __game.scene; p.save.maxHp = 14; __dev.tp('a_fold', 54, 14); p.hp = 14; })()");
  const r = (await page.evaluate(`(() => { const p = __game.scene;
    for (let i = 0; i < 400 && !p.bossActive; i++) __dev.drive([['left', 1]]);
    __dev.drive([['', 170]]); const b = p.bossActive; const out = { id: b.bossId, hp: b.hp, locked: p.lockedDoors, threat: 0 };
    for (const st of [1, 2, 3, 4, 7, 8]) { p.hp = 14; b.begin(st);
      for (let i = 0; i < 260; i++) { __dev.drive([['', 1]]); out.threat = Math.max(out.threat, p.ents.filter((e) => e !== b && e.touchDamage > 0 && !e.dead).length); } }
    p.hp = 14; b.retortT = 0; b.hp = 1; b.onHit(p, 1, 1, 'melee'); __dev.drive([['', 400]]);
    out.flag = p.save.flags['boss:khurshed']; out.unlocked = !p.lockedDoors; out.left = p.ents.filter((e) => e.touchDamage > 0 && !e.dead).length;
    out.tea = p.ents.filter((e) => e.label === 'Чаю?').length; out.head = p.victory ? p.victory.head : '';
    return out; })()`)) as { id: string; hp: number; locked: boolean; threat: number; flag: number; unlocked: boolean; left: number; tea: number; head: string };
  expect(r.id).toBe('khurshed');
  expect(r.hp).toBeGreaterThan(40);
  expect(r.locked).toBe(true);
  expect(r.threat).toBeGreaterThan(0);
  expect(r.flag).toBe(1);
  expect(r.unlocked).toBe(true);
  expect(r.left).toBe(0);
  expect(r.tea).toBe(1);
  // вернуться в кошару: боя нет, чабан один и на месте
  await tp(page, 'a_orchard', 3, 14);
  await tp(page, 'a_fold', 54, 14);
  await drive(page, [settle, ['left', 60]]);
  const again = (await page.evaluate("(() => { const p = __game.scene; return { boss: !!p.bossActive, tea: p.ents.filter((e) => e.label === 'Чаю?').length, locked: p.lockedDoors }; })()")) as { boss: boolean; tea: number; locked: boolean };
  expect(again).toEqual({ boss: false, tea: 1, locked: false });
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('подписи рисуются отдельным слоем поверх мира: табличка и «↑ Отдохнуть»', async ({ page }) => {
  const labels = (): Promise<number> => page.evaluate('(() => { __game.render(1); return __game.scene.labels.length; })()');
  await go(page, 'room=a_orchard&ab=all&tx=20&ty=14');
  await drive(page, [settle]);
  expect(await labels()).toBe(0);
  // у таблички возле левого края комнаты
  await tp(page, 'a_orchard', 5, 14);
  await drive(page, [settle]);
  expect(await labels()).toBeGreaterThan(0);
  // у чайханы в коше
  await tp(page, 'a_camp', 7, 14);
  await drive(page, [settle]);
  expect(await labels()).toBeGreaterThan(0);
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('сложность: на лёгком страж как раньше, выше — крепче, быстрее и бьёт тяжёлым ударом на два сердца', async ({ page }) => {
  await go(page, 'room=c_boss&ab=all');
  const fight = (diff: string): Promise<{ hp: number; tempo: number; phases: number[]; lost: number }> =>
    page.evaluate(`(() => { const p = __game.scene; p.save.difficulty = '${diff}'; p.save.maxHp = 9; __dev.tp('c_roof', 4, 10); __dev.arena('c_boss'); p.hp = 9;
      for (let i = 0; i < 400 && !p.bossActive; i++) __dev.drive([['right', 1]]);
      __dev.drive([['', 170]]); const b = p.bossActive; const out = { hp: b.maxHp, tempo: b.tempo, phases: b.phases.slice() };
      // тяжёлый удар: таран Аждаҳо (состояние 2) — ставим стража на героя
      b.setState(2); b.windup = 0; b.vx2 = 0; b.vy2 = 0; p.player.invuln = 0; p.player.pogoSafe = 0;
      b.x = p.player.cx - b.w / 2; b.y = p.player.cy - b.h / 2; const hp0 = p.hp; __dev.drive([['', 1]]);
      out.lost = hp0 - p.hp; return out; })()`) as Promise<{ hp: number; tempo: number; phases: number[]; lost: number }>;
  const easy = await fight('easy');
  expect(easy).toEqual({ hp: 21, tempo: 1, phases: [0.6, 0.3], lost: 1 });
  const normal = await fight('normal');
  expect(normal.hp).toBeGreaterThan(easy.hp);
  expect(normal.tempo).toBeGreaterThan(1);
  expect(normal.phases[0]).toBeGreaterThan(0.6);
  expect(normal.lost).toBe(2);
  const hard = await fight('hard');
  expect(hard.hp).toBeGreaterThan(normal.hp);
  expect(hard.tempo).toBeGreaterThan(normal.tempo);
  expect(hard.lost).toBe(2);
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('хардкор: гибель стирает сохранение и ведёт на экран «Свет погас», оттуда — в меню', async ({ page }) => {
  // Room links are disposable previews. Resume an actual unlocked Classic95 world:
  // a loss must erase only this slot and trail, without touching any other save.
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  (page as unknown as { errs: string[] }).errs = errors;
  const protectedBytes = Object.fromEntries(
    ['', 'expedition4:', 'atlas4:', 'archive169:'].flatMap((prefix, n) =>
      (prefix ? [0, 1, 2] : [1, 2]).flatMap(i => [
        [prefix + 'pamir_shadow_slot_' + i, JSON.stringify({ version: 3, room: 'c_market', coins: 100 + n * 3 + i })],
        [prefix + 'pamir_shadow_trail_' + i, JSON.stringify({ v: 1, total: 100 + n * 3 + i, n: 0, rooms: [], anims: [], keys: [], d: '' })],
      ]),
    ),
  ) as Record<string, string>;
  await page.addInitScript(protectedBytes => {
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname) || sessionStorage.getItem('qa:classic-hardcore')) return;
    if (localStorage.length !== 0) throw new Error('Expected a fresh test-only browser context');
    for (const [k, v] of Object.entries(protectedBytes)) localStorage.setItem(k, v);
    localStorage.setItem('pamir_shadow_slot_0', JSON.stringify({ version: 3, room: 'c_roof', coins: 37, difficulty: 'hardcore' }));
    localStorage.setItem('pamir_shadow_last', '0');
    localStorage.setItem('pamir_shadow_cleared', '1');
    sessionStorage.setItem('qa:classic-hardcore', '1');
  }, protectedBytes);
  await continueClassic(page); // explicit ?world=classic, no room shortcut
  const started = await page.evaluate(() => {
    const d = (window as unknown as { __dev: DevApi }).__dev;
    const p = d.play()!;
    d.drive([['', 80]]);
    p.autosave();
    const saved = JSON.parse(localStorage.getItem('pamir_shadow_slot_0')!);
    return { rooms: d.rooms().length, room: p.def.id, saved: saved.time, difficulty: saved.difficulty, coins: saved.coins };
  });
  expect(started).toMatchObject({ rooms: 95, room: 'c_roof', difficulty: 'hardcore', coins: 37 });
  expect(started.saved).toBeGreaterThan(0);
  expect(await page.evaluate("localStorage.getItem('pamir_shadow_trail_0')")).not.toBeNull();
  expect(await page.evaluate("localStorage.getItem('pamir_shadow_slot_0')")).not.toBeNull();
  expect(await page.evaluate('__game.scene.permadeath')).toBe(true);
  // обычная гибель: урон до нуля
  await page.evaluate("(() => { const p = __game.scene; p.player.invuln = 0; p.damage(99, p.player.cx, true); })()");
  expect(await page.evaluate("localStorage.getItem('pamir_shadow_slot_0')")).toBeNull();
  await page.evaluate("(() => { for (let i = 0; i < 200; i++) __game.update(); })()");
  await expect.poll(() => page.evaluate('__game.scene.id')).toBe('GameOver');
  await page.evaluate("(() => { for (let i = 0; i < 130; i++) __game.update(); })()");
  await page.keyboard.press('Enter');
  await page.evaluate("(() => { for (let i = 0; i < 80; i++) __game.update(); })()");
  await expect.poll(() => page.evaluate("(() => { for (let i = 0; i < 10; i++) __game.update(); return __game.scene.id; })()")).toBe('Title');
  expect(await page.evaluate("localStorage.getItem('pamir_shadow_slot_0')")).toBeNull();
  expect(await page.evaluate("localStorage.getItem('pamir_shadow_trail_0')")).toBeNull();
  expect(await page.evaluate(keys => Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])), Object.keys(protectedBytes))).toEqual(protectedBytes);
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('хардкор в меню закрыт до первого прохождения, после — начинает игру с одной жизнью', async ({ page }) => {
  await go(page, 'room=c_roof');
  // набор клавиш уже выбран — экран «Как удобнее играть?» не мешает
  await page.evaluate("(() => { localStorage.clear(); __game.settings.keysAsked = true; __dev.open('title'); })()");
  await expect.poll(() => page.evaluate('__game.scene.id')).toBe('Title');
  const pick = (i: number): Promise<{ page: string; id: string }> =>
    page.evaluate(`(() => { const t = __game.scene; t.refresh(); t.page = 'slot'; t.slotSel = 1; t.slotPick('Новая игра'); const was = t.page; t.diffSel = ${i};
      __dev.drive([['', 1], ['confirm', 1], ['', 1]]); return { page: was + '>' + t.page, id: __game.scene.id }; })()`) as Promise<{ page: string; id: string }>;
  // закрыто: подтверждение не начинает игру, слот пуст
  expect(await pick(3)).toEqual({ page: 'diff>diff', id: 'Title' });
  expect(await page.evaluate("localStorage.getItem('pamir_shadow_slot_1')")).toBeNull();
  // игра пройдена на этом устройстве — хардкор открыт
  await page.evaluate("localStorage.setItem('pamir_shadow_cleared', '1')");
  await pick(3);
  await expect.poll(() => page.evaluate("(() => { __dev.drive([['', 20]]); return __game.scene.id; })()")).toBe('Play');
  expect(await page.evaluate('__game.scene.save.difficulty')).toBe('hardcore');
  expect(await page.evaluate('__game.scene.permadeath')).toBe(true);
  expect(await page.evaluate("JSON.parse(localStorage.getItem('pamir_shadow_slot_1')).difficulty")).toBe('hardcore');
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('Пиала Чашмы: вдох света дольше, но лечит три сердца; Хуршед крупнее героя вчетверо', async ({ page }) => {
  await go(page, 'room=c_roof&ab=all');
  const heal = (bowl: boolean): Promise<{ frames: number; got: number; light: number }> =>
    page.evaluate(`(() => { const p = __game.scene; p.save.maxHp = 9; p.hp = 2; p.save.lightMax = 3; p.light = 3; p.save.equipped = ${bowl ? "['bowl']" : '[]'};
      __dev.drive([['', 30]]); const l0 = p.light; let n = 0; while (p.hp === 2 && n < 300) { __dev.drive([['heal', 1]]); n++; }
      const out = { frames: n, got: p.hp - 2, light: Math.round((l0 - p.light) * 10) / 10 }; __dev.drive([['', 20]]); return out; })()`) as Promise<{ frames: number; got: number; light: number }>;
  const plain = await heal(false);
  expect(plain.got).toBe(1);
  const bowl = await heal(true);
  expect(bowl.got).toBe(3);
  expect(bowl.frames).toBeGreaterThan(plain.frames * 1.4);
  expect(bowl.frames).toBeLessThan(plain.frames * 1.8);
  expect(bowl.light).toBe(plain.light);
  // чабан
  await tp(page, 'a_fold', 54, 14);
  const k = (await page.evaluate("(() => { const p = __game.scene; const b = p.ents.find((e) => e.bossId === 'khurshed'); return { w: b.w, h: b.h, hero: p.player.body.w }; })()")) as { w: number; h: number; hero: number };
  expect(k.w).toBe(60);
  expect(k.h).toBe(68);
  expect(k.w).toBeGreaterThan(k.hero * 4);
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('отбитый снаряд, камень и валун летят в стража и ранят его', async ({ page }) => {
  await go(page, 'room=v_bridge&ab=all');
  await page.evaluate("(() => { const p = __game.scene; p.save.maxHp = 14; __dev.arena('v_bridge'); p.hp = 14; })()");
  await drive(page, [['right', 60], ['', 170]]);
  // страж далеко и смотрит в сторону: попадает только отбитое
  const setup = `const p = __game.scene; const b = p.bossActive; b.setState(0); b.stateT = -9999; p.player.invuln = 999;
    p.player.body.x = b.cx < p.map.pw / 2 ? b.cx + 110 : b.cx - 110; p.player.facing = b.cx < p.player.cx ? -1 : 1;`;
  // настоящий удар по сгустку
  const shot = (await page.evaluate(`(() => { ${setup}
    const hp0 = b.hp; __dev.toss('shot', p.player.facing * 40);
    __dev.drive([['', 6], ['attack', 2], ['', 60]]); return { hp0, hp: b.hp }; })()`)) as { hp0: number; hp: number };
  // стражу отбитое стоит как удар клинка: обычное — 1, тяжёлое — 2
  expect(shot.hp, 'сгусток').toBe(shot.hp0 - 1);
  for (const kind of ['rock', 'boulder']) {
    const r = (await page.evaluate(`(() => { ${setup}
      const hp0 = b.hp; __dev.toss('${kind}', ${kind === 'rock' ? 0 : 'p.player.facing * 30'}); const e = p.ents.at(-1);
      __dev.drive([['', ${kind === 'rock' ? 14 : 2}]]);
      const ok = e.onHit(p, 1, ${kind === 'rock' ? 0 : 'p.player.facing'}, 'melee');
      __dev.drive([['', 70]]); return { ok, hp0, hp: b.hp, heroHp: p.hp }; })()`)) as { ok: boolean; hp0: number; hp: number };
    expect(r.ok, kind).toBe(true);
    expect(r.hp, kind).toBe(r.hp0 - 2);
  }
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('свет чароға слепит врагов рядом: замирают', async ({ page }) => {
  await go(page, 'room=k_maze&ab=all');
  const r = (await page.evaluate(`(() => {
    const p = __game.scene; p.player.invuln = 9999;
    const e = p.ents.find((x) => x.enemy && !x.bossId && !x.dead && x.stun !== undefined);
    if (!e) return { none: true };
    e.x = p.player.x + 50; e.y = p.player.y; e.stun = 0; e.dazzleT = 0;
    let maxStun = 0;
    for (let i = 0; i < 60; i++) { __dev.drive([['light', 1]]); e.x = p.player.x + 50; maxStun = Math.max(maxStun, e.stun); }
    return { maxStun };
  })()`)) as { none?: boolean; maxStun: number };
  expect(r.none).toBeUndefined();
  expect(r.maxStun).toBeGreaterThan(20);
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});

test('стража не забить прыжками по голове: два удара сверху подряд, потом страж стряхивает и бьёт', async ({ page }) => {
  await go(page, 'room=v_bridge&ab=all');
  await page.evaluate("(() => { const p = __game.scene; p.save.maxHp = 14; __dev.arena('v_bridge'); p.hp = 14; })()");
  await drive(page, [['right', 60], ['', 170]]);
  const r = (await page.evaluate(`(() => {
    const p = __game.scene; const b = p.bossActive;
    // После вступления Дев мог уже уйти рывком под боковую платформу: там герой приземлялся
    // на настил и бил вбок. Начинаем отскоки над исходной точкой стража на нижнем мосту.
    b.setState(0); b.stateT = -99999; b.x = b.homeX; b.y = b.homeY;
    b.vx = b.vy = b.rx = b.ry = 0; b.windup = 0;
    p.attack = null; p.attackBuf = p.attackCd = p.chargeT = p.hitstop = 0;
    p.player.state = 'normal'; p.player.stateT = 0; p.player.invuln = 0;
    p.player.body.vx = p.player.body.vy = 0; p.player.recoil = p.player.pogoSafe = 0;
    p.player.place(Math.round(b.cx - 5), Math.round(b.y - 50)); p.player.onGround = false;
    const hp0 = p.hp, bhp0 = b.hp; let retorts = 0;
    for (let i = 0; i < 14; i++) {
      __dev.drive([['down+attack', 2]]);
      for (let k = 0; k < 18; k++) { __dev.drive([['down', 1]]); if (b.retortT === 1) retorts++; b.stateT = -99999; p.player.body.x = Math.round(b.cx - 5); }
    }
    return { hurt: hp0 - p.hp, dealt: bhp0 - b.hp, retorts };
  })()`)) as { hurt: number; dealt: number; retorts: number };
  // раньше: 6 урона стражу за 1 сердце героя; теперь страж терпит два удара сверху подряд, потом стряхивает и бьёт
  expect(r.dealt, 'отскоки бьют').toBeGreaterThan(1);
  expect(r.dealt, 'но не без конца').toBeLessThanOrEqual(4);
  expect(r.retorts, 'страж отвечает').toBeGreaterThanOrEqual(2);
  expect(r.hurt, 'отпор достаёт героя над головой').toBeGreaterThanOrEqual(2);
  expect((page as unknown as { errs: string[] }).errs).toEqual([]);
});
