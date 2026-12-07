/**
 * Проверка «с запасом»: валидатор мира на ослабленном герое (ниже прыжок, медленнее бег и рывок).
 * Всё, что перестаёт быть достижимым, — места, где игроку нужен почти идеальный прыжок.
 *   npx tsx tools/comfort.ts [запас по высоте, 0.08] [запас по длине, 0.6 от первого]
 */
import { MOVE } from '../src/config';
import { allRooms } from '../src/world/world';

const k = 1 - Number(process.argv[2] ?? 0.08);
const m = MOVE as unknown as Record<string, number>;
for (const key of ['jumpVel', 'doubleJumpVel', 'wallJumpVy']) m[key] = m[key]! * k;
const kx = process.argv[3] !== undefined ? 1 - Number(process.argv[3]) : 1 - (1 - k) * 0.6;
for (const key of ['runMax', 'dashSpeed', 'wallJumpVx']) m[key] = m[key]! * kx;
const { validateWorld } = await import('../src/world/validator');
const t0 = Date.now();
const rep = validateWorld(allRooms(), { start: 'c_roof', final: 'h_throne' });
console.log(`Запас: высота ${(100 * (1 - k)).toFixed(0)}%, длина ${(100 * (1 - kx)).toFixed(0)}%: достижимо ${rep.reachableRooms}/${rep.totalRooms}, ${Date.now() - t0} мс`);
console.log('Порядок:', rep.order.join(', '));
const un = rep.errors.filter((e) => e.startsWith('Комната недостижима')).map((e) => e.split(': ')[1]);
if (un.length) console.log('Недостижимы:', un.join(' '));
for (const e of rep.errors) if (!e.startsWith('Комната недостижима') && !e.startsWith('Софтлок')) console.log('✗', e);
const soft = rep.errors.filter((e) => e.startsWith('Софтлок'));
if (soft.length) console.log(`Софтлоков: ${soft.length}; первый: ${soft[0]}`);
for (const w of rep.warnings) console.log('!', w);
if (!rep.errors.length && !rep.warnings.length) console.log('✓ Всё достижимо с запасом');
