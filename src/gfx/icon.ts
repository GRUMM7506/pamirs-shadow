/** Иконка приложения (PWA), нарисованная кодом: горы, луна и светильник чароғ. */
import { makeCanvas } from './canvas';
import { Pix } from './pixels';

export function drawIcon(size: number): HTMLCanvasElement {
  const n = 32;
  const p = new Pix(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const t = y / n;
      p.set(x, y, t < 0.5 ? '#0b0620' : t < 0.75 ? '#1a0b3a' : '#2a1040');
    }
  // звёзды
  for (const [x, y] of [[4, 4], [9, 7], [25, 3], [20, 9], [28, 12], [14, 3]]) p.set(x!, y!, '#c8d0ff');
  // горы
  for (let x = 0; x < n; x++) {
    const h1 = 18 - Math.round(Math.abs(Math.sin(x * 0.22) * 8 + Math.sin(x * 0.5) * 2));
    for (let y = h1; y < n; y++) p.set(x, y, y < h1 + 2 ? '#e8f0ff' : '#2a2a58');
    const h2 = 24 - Math.round(Math.abs(Math.sin(x * 0.15 + 2) * 5));
    for (let y = h2; y < n; y++) p.set(x, y, '#1a1436');
  }
  // ореол
  for (let y = -10; y <= 10; y++)
    for (let x = -10; x <= 10; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d < 10 && (x + y) % 2 === 0 && d > 3) p.set(16 + x, 14 + y, d < 6 ? '#ffb02a' : '#6a3a2a');
    }
  // пламя
  const flame = ['..#..', '.#W#.', '.#W#.', '#WWW#', '#WYW#', '.#Y#.'];
  p.blit(flame, { '#': '#ff8a2a', W: '#fff3c4', Y: '#ffd46b' }, 14, 9);
  // светильник-чароғ: лодочка с носиком и ручкой
  const lamp = [
    '.............##.',
    '......####..#..#',
    '.##.########...#',
    '#..#########..#.',
    '.###########.#..',
    '..##########....',
    '....######......',
    '.....####.......',
    '...########.....',
  ];
  p.blit(lamp, { '#': '#e8a93a' }, 8, 15);
  p.rect(14, 17, 6, 1, '#fff0a0');
  p.rect(12, 21, 8, 1, '#9a6a1a');
  const src = p.toCanvas();
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, size, size);
  return c;
}
