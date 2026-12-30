import { EXPEDITION } from '../src/world/expedition';
/** npm run validate — проверка проходимости мира. */
import { allRooms } from '../src/world/world';
import { validateWinds } from '../src/world/validator';

const t0 = performance.now();
const slice = process.argv.includes('--expedition');
const rep = validateWinds(slice ? EXPEDITION : allRooms(), {
  start: 'c_roof', final: process.env.FINAL ?? (slice ? 'c_last_call' : 'h_throne'),
});
const ms = Math.round(performance.now() - t0);
console.log(`Комнат: ${rep.totalRooms}, достижимо: ${rep.reachableRooms}, узлов графа: ${rep.stats.nodes ?? 0}, ${ms} мс`);
console.log('Порядок ключей:');
for (const o of rep.order) console.log('  ' + o);
for (const w of rep.warnings) console.log('⚠ ' + w);
for (const e of rep.errors) console.log('✗ ' + e);
if (rep.errors.length) {
  console.log(`Ошибок: ${rep.errors.length}`);
  process.exit(1);
}
console.log('✓ Мир проходим');
