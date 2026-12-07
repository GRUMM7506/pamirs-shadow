import { expect, test, type Page } from '@playwright/test';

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
