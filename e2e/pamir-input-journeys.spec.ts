import { expect, test, type Browser, type CDPSession, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { TouchControls } from '../src/ui/touch';

/**
 * Device journeys run the ordinary animation loop throughout. Only the initial
 * URL / old-save fixture selects a starting point. No drive(), teleport, manual
 * update(), movement writes or flag writes are used while a journey is running.
 * Touch is Chrome's emulated multitouch, not a claim about a physical phone.
 */
interface Runtime {
  __dev: DevApi;
  __game: Game;
  __loop: Loop;
  __touch: TouchControls;
  __view(): { w: number; h: number; rot: boolean };
}

type Action = 'left' | 'right' | 'up' | 'down' | 'jump' | 'attack' | 'dash' | 'light' | 'confirm';
const KEYS: Record<Action, string> = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  up: 'ArrowUp',
  down: 'ArrowDown',
  jump: 'KeyZ',
  attack: 'KeyX',
  dash: 'KeyC',
  light: 'KeyV',
  confirm: 'Enter',
};
const BEFORE_HOOK = 'dash,pogo,wall,swim,light,double';
const WITH_HOOK = BEFORE_HOOK + ',hook';

interface State {
  frame: number;
  room: string;
  x: number;
  feet: number;
  vx: number;
  vy: number;
  wind: number;
  ground: boolean;
  hp: number;
  hasHook: boolean;
  modal: boolean;
  flags: Record<string, number>;
  hookX: number | null;
  aimX: number | null;
  movement: string;
  toast: string;
  time: number;
  device: string;
  running: boolean;
}

const state = (page: Page): Promise<State> =>
  page.evaluate(() => {
    const w = window as unknown as Runtime;
    const p = w.__dev.play()!;
    return {
      frame: w.__game.input.frame,
      room: p.def.id,
      x: p.player.cx,
      feet: p.player.bottom,
      vx: p.player.body.vx,
      vy: p.player.body.vy,
      wind: p.wind(),
      ground: p.player.onGround,
      hp: p.hp,
      hasHook: p.has('hook'),
      modal: !!p.modal,
      flags: { ...p.save.flags },
      hookX: p.player.hookTarget?.x ?? null,
      aimX: p.player.aimAnchor(p)?.x ?? null,
      movement: p.player.state,
      toast: p.toast?.text ?? '',
      time: p.time,
      device: w.__game.input.device,
      running: w.__loop.running,
    };
  });

async function frames(page: Page, count: number): Promise<void> {
  await page.evaluate(
    (n) =>
      new Promise<void>((resolve) => {
        const input = (window as unknown as Runtime).__game.input;
        const end = input.frame + n;
        const observe = () => (input.frame >= end ? resolve() : requestAnimationFrame(observe));
        observe();
      }),
    count,
  );
}

interface Controls {
  readonly page: Page;
  set(actions: Action[]): Promise<void>;
  close(): Promise<void>;
}

class Keyboard implements Controls {
  private held = new Set<Action>();
  constructor(readonly page: Page) {}
  async set(actions: Action[]): Promise<void> {
    const next = new Set(actions);
    for (const a of this.held) if (!next.has(a)) await this.page.keyboard.up(KEYS[a]);
    for (const a of next) if (!this.held.has(a)) await this.page.keyboard.down(KEYS[a]);
    this.held = next;
  }
  async close(): Promise<void> {
    await this.set([]);
  }
}

interface Point {
  id: number;
  x: number;
  y: number;
}

class Touch implements Controls {
  private points: Point[] = [];
  private held = '';
  constructor(
    readonly page: Page,
    private readonly cdp: CDPSession,
  ) {}

  private async send(type: 'touchStart' | 'touchMove' | 'touchEnd', points: Point[]): Promise<void> {
    await this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    this.points = points;
  }

  async set(actions: Action[]): Promise<void> {
    const signature = [...new Set(actions)].sort().join('+');
    if (signature === this.held) return;
    if (!actions.length) {
      if (this.points.length) await this.send('touchEnd', []);
      this.held = signature;
      return;
    }
    const positions = await this.page.evaluate((wanted) => {
      const w = window as unknown as Runtime;
      const v = w.__view();
      const box = document.getElementById('game')!.getBoundingClientRect();
      if (v.rot) throw new Error('This journey requires the landscape touch fixture');
      const css = (x: number, y: number) => ({
        x: box.left + (x * box.width) / v.w,
        y: box.top + (y * box.height) / v.h,
      });
      const directions = ['left', 'right', 'up', 'down'];
      const hasStick = wanted.some((a) => directions.includes(a));
      const stick = css(64, v.h - 55);
      const dx = (wanted.includes('right') ? 23 : 0) - (wanted.includes('left') ? 23 : 0);
      const dy = (wanted.includes('down') ? 23 : 0) - (wanted.includes('up') ? 23 : 0);
      const moved = css(64 + dx, v.h - 55 + dy);
      const buttons = wanted
        .filter((a) => !directions.includes(a))
        .map((a) => {
          const id = ['jump', 'attack', 'dash', 'light', 'confirm'].indexOf(a) + 2;
          if (a === 'confirm') return { id, ...css(v.w / 2, v.h / 2) };
          const b = w.__touch.buttons().find((candidate) => candidate.id === a);
          if (!b) throw new Error('Touch button unavailable: ' + a);
          return { id, ...css(b.x, b.y) };
        });
      return { hasStick, stick, moved, buttons };
    }, actions);
    const buttonsOf = (s: string) =>
      s
        .split('+')
        .filter((a) => a && !['left', 'right', 'up', 'down'].includes(a))
        .sort()
        .join('+');
    if (this.points.some((p) => p.id === 1) && buttonsOf(signature) === buttonsOf(this.held)) {
      // Changing direction must not lift the jump finger and trigger another jump.
      await this.send('touchMove', [
        { id: 1, ...(positions.hasStick ? positions.moved : positions.stick) },
        ...positions.buttons,
      ]);
      this.held = signature;
      return;
    }
    if (
      this.points.some((p) => p.id === 1) &&
      buttonsOf(this.held)
        .split('+')
        .filter(Boolean)
        .every((a) => actions.includes(a as Action))
    ) {
      // Adding an action finger preserves the stick and the held jump finger.
      const stick = { id: 1, ...(positions.hasStick ? positions.moved : positions.stick) };
      await this.send('touchMove', [
        stick,
        ...positions.buttons.filter((p) => this.points.some((old) => old.id === p.id)),
      ]);
      await this.send('touchStart', [stick, ...positions.buttons]);
      this.held = signature;
      return;
    }
    if (this.points.length) await this.send('touchEnd', []);
    this.held = signature;
    if (positions.hasStick) {
      // Aim before pressing an action so Input already sees the direction.
      await this.send('touchStart', [{ id: 1, ...positions.stick }]);
      await this.send('touchMove', [{ id: 1, ...positions.moved }]);
      if (positions.buttons.length)
        await this.send('touchStart', [{ id: 1, ...positions.moved }, ...positions.buttons]);
    } else await this.send('touchStart', positions.buttons);
  }

  async close(): Promise<void> {
    await this.set([]);
    await this.cdp.detach();
  }
}

async function until(
  controls: Controls,
  choose: Action[] | ((s: State, elapsed: number) => Action[]),
  done: (s: State, elapsed: number) => boolean,
  label: string,
  limit = 400,
): Promise<State> {
  let s = await state(controls.page);
  const start = s.frame;
  while (!done(s, s.frame - start)) {
    if (s.frame - start >= limit || s.hp <= 0) throw new Error(label + ': ' + JSON.stringify(s));
    await controls.set(typeof choose === 'function' ? choose(s, s.frame - start) : choose);
    await frames(controls.page, 2);
    s = await state(controls.page);
  }
  await controls.set([]);
  return s;
}

async function hold(controls: Controls, actions: Action[], count: number): Promise<void> {
  await controls.set(actions);
  await frames(controls.page, count);
  await controls.set([]);
  await frames(controls.page, 3);
}

async function walkTo(controls: Controls, x: number): Promise<void> {
  const first = await state(controls.page);
  if (Math.abs(first.x - x) < 5) return;
  const right = first.x < x;
  await until(
    controls,
    [right ? 'right' : 'left'],
    (s) => (right ? s.x + s.vx * 3 >= x - 4 : s.x + s.vx * 3 <= x + 4),
    'walk x=' + x,
  );
  await frames(controls.page, 2);
}

async function jumpTo(
  controls: Controls,
  x: number,
  feet: number,
  twice = false,
  room?: string,
): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt++) {
    await controls.set([]);
    await frames(controls.page, 3);
    let airborne = false;
    let doublePhase = 0;
    let releaseFrame = -1;
    const landed = await until(
      controls,
      (s, t) => {
        // The old exposed ascent carries the hero after the stick is released.
        // This approach is outside the nine redesigned rooms.
        const exposed = s.room === 'p_wind';
        const carry = exposed ? s.wind * (s.ground ? 2.2 : 4) : 0;
        const predicted = s.x + (s.vx + carry) * (exposed ? 8 : 6);
        const actions: Action[] = Math.abs(predicted - x) > 9 ? [predicted < x ? 'right' : 'left'] : [];
        if (!twice || (doublePhase === 0 && t < 18)) actions.push('jump');
        else if (doublePhase === 0) {
          // The release must really be sent. A slow protocol round-trip can
          // skip a small elapsed-time window entirely.
          doublePhase = 1;
          releaseFrame = s.frame;
        } else if (doublePhase === 2 || s.frame - releaseFrame >= 6) {
          doublePhase = 2;
          actions.push('jump');
        }
        return actions;
      },
      (s, t) => {
        airborne ||= !s.ground;
        return (
          (room !== undefined && s.room === room) ||
          (airborne && t > 14 && s.ground && s.vy >= 0 && (!twice || doublePhase === 2))
        );
      },
      `jump x=${x} feet=${feet}`,
      110,
    );
    if ((room !== undefined && landed.room === room) || landed.feet <= feet + 1) return;
  }
  throw new Error(`Cannot land at x=${x}, feet=${feet}: ${JSON.stringify(await state(controls.page))}`);
}

const enter = (controls: Controls, direction: 'left' | 'right' | 'jump', room: string): Promise<State> =>
  until(controls, [direction], (s) => s.room === room, 'enter ' + room);

async function dialogue(controls: Controls): Promise<void> {
  await until(controls, [], (s) => s.ground, 'stand before talking');
  for (let attempt = 0; attempt < 3 && !(await state(controls.page)).modal; attempt++)
    await hold(controls, ['up'], 5);
  expect((await state(controls.page)).modal).toBe(true);
  for (let n = 0; n < 45 && (await state(controls.page)).modal; n++) {
    await frames(controls.page, 12);
    await hold(controls, ['confirm'], 2);
  }
  expect((await state(controls.page)).modal).toBe(false);
}

async function open(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(query);
  await page.waitForFunction(() => !!(window as unknown as Runtime).__dev?.play(), undefined, {
    timeout: 40_000,
  });
  await frames(page, 16);
  expect((await state(page)).running).toBe(true);
  return errors;
}

// Run sequentially even when the project uses fullyParallel. For a diagnostic
// rerun use --trace=on: constant trace recording can delay real-time input.
test.describe.configure({ mode: 'default' });
test.use({ screenshot: 'only-on-failure' });

type Device = 'keyboard' | 'touch';
const DEVICES: Device[] = ['keyboard', 'touch'];
const deviceName = (device: Device): string => (device === 'keyboard' ? 'клавиатура' : 'тач');

async function journey(browser: Browser, baseURL: string | undefined, device: Device) {
  const context = await browser.newContext({
    baseURL,
    viewport: device === 'touch' ? { width: 844, height: 390 } : { width: 960, height: 540 },
    isMobile: device === 'touch',
    hasTouch: device === 'touch',
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const controls: Controls =
    device === 'touch' ? new Touch(page, await context.newCDPSession(page)) : new Keyboard(page);
  return { context, page, controls };
}

async function failure(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: test.info().outputPath(name + '-failure.png') });
  await test
    .info()
    .attach(name + '-state', { body: JSON.stringify(await state(page)), contentType: 'application/json' });
}

async function evidence(page: Page, name: string): Promise<void> {
  const path = test.info().outputPath(name + '.png');
  await page.screenshot({ path });
  await test.info().attach(name, { path, contentType: 'image/png' });
}

for (const device of DEVICES)
  test(
    deviceName(device) + ': пост Мадины, стопор и подъём к крюку без телепортов',
    async ({ browser, baseURL }) => {
      const { context, page, controls } = await journey(browser, baseURL, device);
      try {
        const errors = await open(page, '/?room=p_wind&tx=23&ty=14&ab=' + BEFORE_HOOK + '&hd=1');
        const startHp = (await state(page)).hp;
        expect(
          await page.evaluate(() =>
            (window as unknown as Runtime).__dev.play()!.map.solidRect(14 * 16, 0, 8, 8),
          ),
        ).toBe(true);
        await enter(controls, 'right', 'p_watch_gully');
        await walkTo(controls, 210);
        await hold(controls, ['attack'], 9);
        expect((await state(page)).flags.p_watch_route_clear ?? 0).toBe(0);
        for (let attempt = 0; attempt < 3 && !(await state(page)).flags.p_watch_route_clear; attempt++) {
          // Launch slightly upwind, aiming down before the attack edge.
          await walkTo(controls, 236);
          await until(controls, [], (s) => s.ground, 'stand beside the ice pin');
          await controls.set(['down', 'jump']);
          await frames(page, 29);
          await controls.set(['down', 'jump', 'attack']);
          await frames(page, 16);
          await controls.set([]);
          await until(controls, [], (s) => s.ground || !!s.flags.p_watch_route_clear, 'pogo landing', 90);
        }
        expect((await state(page)).flags.p_watch_route_clear).toBe(1);
        await frames(page, 20);
        if (device === 'keyboard') await evidence(page, 'keyboard-pin-cleared');
        await enter(controls, 'right', 'p_watch_board');
        await walkTo(controls, 135);
        await dialogue(controls);
        expect((await state(page)).flags.p_watch_route_call).toBe(1);
        await walkTo(controls, 184);
        await jumpTo(controls, 215, 208);
        await jumpTo(controls, 279, 176);
        await jumpTo(controls, 366, 144);
        await walkTo(controls, 409);
        await hold(controls, ['up'], 2);
        expect((await state(page)).flags.p_watch_route_ready).toBe(1);
        if (device === 'keyboard') await evidence(page, 'keyboard-watch-open');
        await enter(controls, 'left', 'p_watch_gully');
        await enter(controls, 'left', 'p_wind');
        expect(
          await page.evaluate(() =>
            (window as unknown as Runtime).__dev.play()!.map.solidRect(14 * 16, 0, 8, 8),
          ),
        ).toBe(false);
        await walkTo(controls, 359);
        await jumpTo(controls, 346, 192);
        await jumpTo(controls, 277, 144);
        await jumpTo(controls, 190, 96);
        await walkTo(controls, 196);
        await jumpTo(controls, 244, 48, true, 'p_shrine');
        if ((await state(page)).room !== 'p_shrine') {
          // Let Input observe the release before the next jump press.
          await frames(page, 3);
          await enter(controls, 'jump', 'p_shrine');
        }
        await until(controls, [], (s) => s.ground && s.vy >= 0, 'land inside the hook shrine');
        await walkTo(controls, 309);
        await jumpTo(controls, 336, 192);
        await until(controls, ['right'], (s) => s.hasHook, 'take the thread of light', 120);
        await frames(page, 35);
        for (let n = 0; n < 45 && (await state(page)).modal; n++) {
          await frames(page, 12);
          await hold(controls, ['confirm'], 2);
        }
        expect(await state(page)).toMatchObject({
          room: 'p_shrine',
          hp: startHp,
          hasHook: true,
          modal: false,
          device: device === 'touch' ? 'touch' : 'kb',
          running: true,
        });
        const saved = await page.evaluate(
          () =>
            JSON.parse(localStorage.getItem('pamir_shadow_slot_0') ?? '{}').flags as Record<string, number>,
        );
        expect([saved.p_watch_route_clear, saved.p_watch_route_call, saved.p_watch_route_ready]).toEqual([
          1, 1, 1,
        ]);
        expect(
          await page.evaluate(() =>
            (JSON.parse(localStorage.getItem('pamir_shadow_slot_0') ?? '{}').abilities as string[]).includes(
              'hook',
            ),
          ),
        ).toBe(true);
        expect(errors).toEqual([]);
      } catch (error) {
        await failure(page, device + '-watch');
        throw error;
      } finally {
        await controls.close();
        await context.close();
      }
    },
  );

for (const device of DEVICES)
  test(
    deviceName(device) + ': промах на страховке, повтор, лебёдка и исправленное донесение',
    async ({ browser, baseURL }) => {
      const { context, page, controls } = await journey(browser, baseURL, device);
      try {
        const errors = await open(page, '/?room=p_relief_ledge&tx=5&ty=14&ab=' + WITH_HOOK + '&hd=1');
        const hp = (await state(page)).hp;
        await walkTo(controls, 188);
        await jumpTo(controls, 188, 192);
        // Miss the hook: jump beside the ring without pulling it, then recover.
        await walkTo(controls, 231);
        await hold(controls, ['jump'], 33);
        await until(controls, [], (s) => s.ground, 'land safely after missing the ring');
        expect((await state(page)).flags.pamir_rope_set ?? 0).toBe(0);
        expect((await state(page)).hp).toBe(hp);
        await hold(controls, ['up', 'dash'], 2);
        await until(controls, [], (s) => !!s.flags.pamir_rope_set, 'hook secures the rope', 80);
        for (let n = 0; n < 8 && (await state(page)).room === 'p_relief_ledge'; n++) {
          await walkTo(controls, 250);
          await hold(controls, ['jump'], 43);
        }
        expect((await state(page)).room).toBe('p_relief_winch');
        await walkTo(controls, 146);
        await until(controls, [], (s) => s.ground, 'stand at the winch handle');
        await hold(controls, ['up'], 2);
        expect((await state(page)).flags.pamir_relief_done ?? 0).toBe(0);
        await until(
          controls,
          [],
          (s) => !!s.flags.pamir_relief_done,
          'winch finishes its actual travel',
          110,
        );
        if (device === 'touch') await evidence(page, 'touch-rescued-watchman');
        await enter(controls, 'right', 'p_return_vane');
        await walkTo(controls, 138);
        await jumpTo(controls, 138, 192);
        expect((await state(page)).flags.p_return_vane_raised ?? 0).toBe(0);
        await until(controls, ['up', 'dash'], (s) => s.hookX === 216, 'grapple the red signal ring', 45);
        await until(controls, [], (s) => !!s.flags.p_return_vane_raised, 'hook raises the cloth', 80);
        await until(controls, ['right'], (s) => s.aimX === 328, 'aim at the return-window ring', 100);
        await until(
          controls,
          ['right', 'dash'],
          (s) => s.hookX === 328,
          'grapple the return-window ring',
          60,
        );
        await until(
          controls,
          ['right'],
          (s) => s.ground && s.vy >= 0 && s.feet <= 80 && s.x >= 360,
          'land on the return-window deck',
          150,
        );
        await walkTo(controls, 392);
        await until(controls, [], (s) => s.ground, 'land at the return window');
        expect((await state(page)).flags.p_return_report_sent ?? 0).toBe(0);
        await dialogue(controls);
        expect((await state(page)).flags.p_return_report_sent).toBe(1);
        await enter(controls, 'left', 'p_relief_winch');
        await enter(controls, 'left', 'p_relief_shelter');
        await walkTo(controls, 236);
        await dialogue(controls);
        await enter(controls, 'left', 'p_bridge');
        expect(
          await page.evaluate(() =>
            (window as unknown as Runtime).__dev.play()!.map.solidRect(14 * 16, 0, 8, 24),
          ),
        ).toBe(false);
        expect(await state(page)).toMatchObject({
          hp,
          device: device === 'touch' ? 'touch' : 'kb',
          running: true,
        });
        expect(errors).toEqual([]);
      } catch (error) {
        await failure(page, device + '-relief');
        throw error;
      } finally {
        await controls.close();
        await context.close();
      }
    },
  );

for (const device of DEVICES)
  test(
    deviceName(device) + ': два кольца Фархода, ставня в затишье и непрерывный свет у линзы',
    async ({ browser, baseURL }) => {
      const { context, page, controls } = await journey(browser, baseURL, device);
      try {
        const errors = await open(page, '/?room=p_star&tx=22&ty=8&ab=' + WITH_HOOK + '&hd=1');
        const hp = (await state(page)).hp;
        await dialogue(controls);
        expect((await state(page)).flags['q:observatory']).toBe(1);
        await enter(controls, 'right', 'p_star_eaves');
        // Fall to the recovery deck and climb back with input.
        await walkTo(controls, 220);
        await until(controls, [], (s) => s.ground, 'safe landing after missing the dome rings');
        expect((await state(page)).hp).toBe(hp);
        expect((await state(page)).flags.p_observatory_shutter ?? 0).toBe(0);
        await jumpTo(controls, 179, 192);
        await walkTo(controls, 139);
        await jumpTo(controls, 97, 144);
        await walkTo(controls, 124);
        await until(controls, ['up', 'dash'], (s) => s.hookX === 200, 'first dome ring', 45);
        // The first hook can release the hero above the next ring. Aim horizontally.
        await until(controls, ['right'], (s) => s.aimX === 296, 'aim at the second dome ring', 80);
        await until(controls, ['right', 'dash'], (s) => s.hookX === 296, 'second dome ring', 80);
        await until(controls, ['right'], (s) => s.x > 420 && s.ground, 'land on the dome service ledge');
        await enter(controls, 'right', 'p_star_shutter');
        await walkTo(controls, 220);
        await until(controls, [], (s) => s.ground, 'land before dropping through the gallery board');
        await until(
          controls,
          ['down'],
          (s) => s.ground && s.feet >= 192,
          'drop to the shutter gallery floor',
          160,
        );
        await walkTo(controls, 280);
        await until(controls, [], (s) => 0.75 + 0.25 * Math.sin(s.time * 0.02) > 0.92, 'strong wind');
        await hold(controls, ['up'], 2);
        expect((await state(page)).flags.p_observatory_shutter ?? 0).toBe(0);
        expect((await state(page)).toast).toContain('Ветер держит');
        await until(controls, [], (s) => 0.75 + 0.25 * Math.sin(s.time * 0.02) < 0.58, 'wind lull');
        await hold(controls, ['up'], 2);
        expect((await state(page)).flags.p_observatory_shutter).toBe(1);
        if (device === 'touch') await evidence(page, 'touch-shutter-open');
        await enter(controls, 'right', 'p_star_beacon');
        await walkTo(controls, 151);
        await jumpTo(controls, 184, 176);
        await jumpTo(controls, 247, 144);
        await jumpTo(controls, 344, 112);
        await walkTo(controls, 410);
        await hold(controls, ['light'], 12);
        await hold(controls, ['light'], 12);
        expect((await state(page)).flags.p_observatory_beacon ?? 0).toBe(0);
        await hold(controls, ['light'], 36);
        expect((await state(page)).flags.p_observatory_beacon).toBe(1);
        if (device === 'touch') await evidence(page, 'touch-beacon-lit');
        await enter(controls, 'left', 'p_star_shutter');
        await walkTo(controls, 250);
        await jumpTo(controls, 201, 160);
        await jumpTo(controls, 136, 128);
        await jumpTo(controls, 70, 112);
        await enter(controls, 'left', 'p_star_eaves');
        await walkTo(controls, 220);
        await until(controls, [], (s) => s.ground, 'land on the safe lower return deck');
        await jumpTo(controls, 179, 192);
        await walkTo(controls, 139);
        await jumpTo(controls, 97, 144);
        await enter(controls, 'left', 'p_star');
        await walkTo(controls, 360);
        await dialogue(controls);
        expect(await state(page)).toMatchObject({
          room: 'p_star',
          hp,
          device: device === 'touch' ? 'touch' : 'kb',
          running: true,
        });
        expect((await state(page)).flags['q:observatory']).toBe(2);
        expect(await page.evaluate(() => (window as unknown as Runtime).__dev.play()!.save.coins)).toBe(60);
        expect(errors).toEqual([]);
      } catch (error) {
        await failure(page, device + '-observatory');
        throw error;
      } finally {
        await controls.close();
        await context.close();
      }
    },
  );

test('клавиатура: старые слоты загружаются без добавления новых флагов Памира', async ({
  browser,
  baseURL,
}) => {
  const fixtures = [
    {
      room: 'p_wind',
      abilities: BEFORE_HOOK.split(','),
      coins: 55,
      visited: ['p_wind', 'p_shrine'],
      flags: {},
      bosses: [],
      frescoes: [],
    },
    {
      room: 'p_bridge',
      abilities: WITH_HOOK.split(','),
      coins: 73,
      visited: ['p_peak', 'p_star'],
      flags: { 'boss:leopard': 1 },
      bosses: ['leopard'],
      frescoes: ['pamir_star'],
    },
    {
      room: 'p_star',
      abilities: WITH_HOOK.split(','),
      coins: 31,
      visited: ['p_peak', 'p_star'],
      flags: { 'boss:leopard': 1 },
      bosses: ['leopard'],
      frescoes: ['pamir_star'],
    },
  ];
  for (const fixture of fixtures) {
    await test.step(fixture.room, async () => {
      const context = await browser.newContext({ baseURL });
      const page = await context.newPage();
      try {
        await page.addInitScript((save) => {
          localStorage.setItem('pamir_shadow_slot_0', JSON.stringify({ version: 3, ...save }));
          localStorage.setItem('pamir_shadow_last', '0');
        }, fixture);
        await page.goto('/?hd=1');
        await page.waitForFunction(() => !!(window as unknown as Runtime).__dev);
        await frames(page, 25);
        await page.keyboard.press('Enter');
        await frames(page, 12);
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => !!(window as unknown as Runtime).__dev.play());
        await frames(page, 20);
        const restored = await page.evaluate(() => {
          const w = window as unknown as Runtime;
          const p = w.__dev.play()!;
          return {
            room: p.def.id,
            coins: p.save.coins,
            abilities: p.save.abilities,
            frescoes: p.save.frescoes,
            bosses: p.save.bosses,
            flags: p.save.flags,
            open: !p.map.solidRect(14 * 16, 0, 8, 24),
            running: w.__loop.running,
          };
        });
        expect(restored).toMatchObject({
          room: fixture.room,
          coins: fixture.coins,
          abilities: fixture.abilities,
          frescoes: fixture.frescoes,
          bosses: fixture.bosses,
          running: true,
        });
        for (const flag of [
          'p_watch_route_clear',
          'p_watch_route_call',
          'p_watch_route_ready',
          'pamir_rope_set',
          'pamir_relief_done',
          'p_return_vane_raised',
          'p_return_report_sent',
          'q:observatory',
          'p_observatory_shutter',
          'p_observatory_beacon',
        ])
          expect(restored.flags[flag] ?? 0, flag).toBe(0);
        if (fixture.room !== 'p_star') expect(restored.open).toBe(true);
      } finally {
        await context.close();
      }
    });
  }
});
