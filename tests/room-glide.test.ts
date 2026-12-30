import { describe, expect, it } from 'vitest';
import { Camera } from '../src/engine/camera';
import { glideFrames, glideLeft, mixView, RoomGlide } from '../src/gfx/room-glide';
import type { RoomDef } from '../src/world/room';

const view = (x: number, y = 0, w = 480) => ({ x, y, w });
/** Холст-пустышка: проезду важны только размеры и порядок вызовов. */
function canvas(w = 960, h = 540): HTMLCanvasElement {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
  return { width: w, height: h, getContext: () => ctx } as unknown as HTMLCanvasElement;
}
function started(): RoomGlide {
  (globalThis as Record<string, unknown>).OffscreenCanvas = class { constructor(public width: number, public height: number) {} getContext() { return canvas().getContext('2d'); } };
  const glide = new RoomGlide();
  glide.capture(canvas(), view(0), { id: 'b', x: 1, y: 0, w: 1, h: 1, rows: [] } as unknown as RoomDef);
  return glide;
}

describe('проезд камеры между комнатами', () => {
  it('короткий сдвиг быстрый, экран целиком не дольше 0,45 с', () => {
    expect(glideFrames(0)).toBe(12);
    expect(glideFrames(480)).toBeLessThanOrEqual(27);
    expect(glideFrames(5000)).toBe(26);
  });

  it('путь монотонный и заканчивается ровно в новом виде', () => {
    let last = 1;
    for (let t = 0; t <= 20; t++) {
      const k = glideLeft(t, 20);
      expect(k).toBeLessThanOrEqual(last);
      last = k;
    }
    expect(last).toBe(0);
    expect(mixView(view(0), view(480, 30, 400), 0)).toEqual(view(480, 30, 400));
    expect(mixView(view(0), view(480, 30, 400), 1)).toEqual(view(0));
  });

  it('снятый вид годится только для той комнаты, в которую вошли', () => {
    const glide = started();
    glide.start('чайхана', view(480));
    expect(glide.active).toBe(false);
    glide.start('b', view(480));
    expect(glide.active).toBe(false); // чужая загрузка сбросила заготовку
  });

  it('догоняющие шаги после долгой загрузки не съедают проезд', () => {
    const glide = started();
    glide.start('b', view(480));
    for (let i = 0; i < 5; i++) glide.update();
    expect(glide.left(0)).toBe(1);
    glide.update();
    expect(glide.left(0)).toBeLessThan(1);
  });

  it('без показа кадров проезд всё равно кончается', () => {
    const glide = started();
    glide.start('b', view(480));
    for (let i = 0; i < 40; i++) glide.update();
    expect(glide.active).toBe(false);
  });
});

describe('камера на входе в комнату', () => {
  const make = (): Camera => { const cam = new Camera(); cam.setBounds(1440, 272); return cam; };
  it('сохраняет упреждение бегущего героя и не дёргается первым же шагом', () => {
    const run = make(), stand = make();
    run.snap(700, 130, 60);
    stand.snap(700, 130);
    expect(run.x).toBeGreaterThan(stand.x);
    expect(run.look).toBe(60);
    expect(stand.look).toBe(0);
    expect(run.px).toBe(run.x);
  });
  it('упреждение не уводит кадр за край комнаты', () => {
    const cam = make();
    cam.snap(1430, 130, 60);
    expect(cam.x).toBe(cam.maxX);
    cam.snap(5, 130, -60);
    expect(cam.x).toBe(cam.minX);
  });
});
