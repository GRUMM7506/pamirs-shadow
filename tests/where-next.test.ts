import { describe, expect, it } from 'vitest';
import { wrapText } from '../src/gfx/font';
import { newSave, restoreGuardianFlags, type SaveData } from '../src/game/save';
import { whereNext } from '../src/ui/wherenext';
import { PAMIR_RETURN as R } from '../src/world/pamir-return';

const fan = (): SaveData => {
  const s = newSave();
  s.abilities = ['dash', 'pogo', 'wall', 'swim', 'light', 'double'];
  s.visited.push('k_entry');
  for (const boss of ['serpent', 'dev', 'nahang', 'bronze']) s.flags['boss:' + boss] = 1;
  return s;
};
const pamir = (): SaveData => {
  const s = fan();
  s.flags['boss:dark'] = 1;
  s.abilities.push('hook');
  return s;
};

function shows(s: SaveData, room: string, localText?: string): void {
  const goal = whereNext(s);
  expect(goal.room).toBe(room);
  if (localText) {
    expect(goal.text).toContain(localText);
    expect(wrapText(goal.text, 180).length).toBeLessThanOrEqual(2);
  }
}

describe('журнал и карта ведут к текущему действию', () => {
  it('после Бронзового стража показывает местное действие до выхода в Фаны', () => {
    const s = fan();
    s.visited = ['r_boss', 'r_deep'];
    s.abilities = s.abilities.filter((a) => a !== 'double');
    shows(s, 'r_sogd_edict', 'приказ');
    s.flags['sogd_edict:open'] = 1;
    shows(s, 'r_sogd_cloth', 'полотну');
    s.flags['sogd_cloth:open'] = 1;
    shows(s, 'r_sogd_gate_top', 'Западные ворота');
    s.visited.push('r_sogd_gate_inside');
    shows(s, 'r_sogd_names', 'обе записи');
    s.flags['sogd_public:open'] = 1;
    shows(s, 'k_shrine');
  });

  it('не отправляет старый слот обратно из Фан и не обходит Панджакент с даром в Новой игре+', () => {
    const s = fan();
    s.abilities = s.abilities.filter((a) => a !== 'double');
    shows(s, 'k_shrine');
    s.visited = [];
    s.abilities.push('double');
    shows(s, 'r_sogd_edict');
    s.bosses.push('dark');
    shows(s, 'p_watch_gully');
  });

  it('в Фанах сначала Камера отзвука, затем Страж', () => {
    const s = fan();
    shows(s, 'k_fann_echo', 'Камера отзвука');
    s.flags.fann_echo_addressed = 1;
    shows(s, 'k_boss');
  });

  it('старый завершённый бой в Фанах не отправляет к циферблату', () => {
    const s = fan();
    s.bosses.push('dark');
    shows(s, 'p_watch_gully');
  });

  it('на Памире страховка, лебёдка, донесение и Пик идут по порядку', () => {
    const s = pamir();
    shows(s, 'p_relief_ledge', 'золотое кольцо');
    s.flags.pamir_rope_set = 1;
    shows(s, 'p_relief_winch', 'лебёдкой');
    s.flags.pamir_relief_done = 1;
    shows(s, 'p_return_vane', 'красное кольцо');
    s.flags[R.raised] = 1;
    shows(s, 'p_return_vane', 'верхнем оконце');
    s.flags[R.sent] = 1;
    shows(s, 'p_peak');
  });

  it('старый визит на Пик освобождает от донесения, но не от ворот спасения', () => {
    const s = pamir();
    s.visited.push('p_peak');
    shows(s, 'p_relief_ledge');
    s.flags.pamir_relief_done = 1;
    shows(s, 'p_peak');
  });

  it('ведёт к затвору только после первого визита в Хисор', () => {
    const s = pamir();
    s.flags['boss:leopard'] = 1;
    s.flags[R.sent] = 1;
    shows(s, 'c_alley');
    s.visited.push('h_gate');
    shows(s, 'h_seal_test');
    s.visited = ['h_throne'];
    shows(s, 'h_throne');
  });

  it('старый пройденный Барс не требует повторять спасение', () => {
    const s = pamir();
    s.bosses.push('leopard');
    shows(s, 'c_alley', 'с Крыш');
    s.visited.push('c_roof');
    shows(s, 'c_alley', '«В путь»');
    s.visited.push('h_gate');
    shows(s, 'h_throne');
  });
});

it('у печати журнал показывает недостающую строку, а не пройденный финал', () => {
  const s = pamir();
  s.flags['boss:leopard'] = 1;
  s.flags['boss:shadow'] = 1;
  s.flags.hisor_watch_kept = 1;
  s.flags['sogd_public:open'] = 1;
  s.flags.lake_names_restored = 1;
  for (const id of ['water', 'bread', 'fire', 'dark', 'wind', 'stars']) s.flags['song:' + id] = 1;
  shows(s, 'h_throne', '6/7');
  expect(whereNext(s).text).toContain('вернуться');
  s.flags['song:last'] = 1;
  shows(s, 'h_throne', '7/7');
  expect(s.ending).toBeNull();
  s.ending = 'dawn';
  expect(whereNext(s).room).not.toBe('h_throne');
});


it('восстанавливает известные победы для печатей, но не меняет исход и посторонние флаги', () => {
  const s = pamir();
  s.bosses = ['dev', 'leopard', 'shadow', 'tigran', 'unknown'];
  s.flags['boss:dev'] = 2;
  s.flags['song:wind'] = 1;
  restoreGuardianFlags(s);
  restoreGuardianFlags(s); // повторная загрузка идемпотентна
  expect(s.flags['boss:dev']).toBe(2);
  expect(s.flags['boss:leopard']).toBe(1);
  expect(s.flags['song:wind']).toBe(1);
  for (const id of ['shadow', 'tigran', 'unknown']) expect(s.flags['boss:' + id]).toBeUndefined();
  expect(s.ending).toBeNull();
});
