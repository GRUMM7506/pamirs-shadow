/** «Куда идти»: следующий шаг песни — святилище или страж — без спойлеров. Для журнала и карты. */
import type { Ability } from '../game/player';
import type { SaveData } from '../game/save';
import type { BOSS_IDS } from '../game/completion';
import { FRESCO_IDS } from '../game/lore';
import { priceEndingPending } from '../game/price-ending';
import type { ZoneId } from '../world/zones';

interface Step {
  zone: ZoneId;
  /** Комната цели: на карте над ней мерцает метка. */
  room: string;
  ability?: Ability;
  boss?: (typeof BOSS_IDS)[number];
}

/** Порядок песни: дары и стражи зона за зоной. */
const SONG_STEPS: Step[] = [
  { zone: 'city', room: 'c_shrine', ability: 'dash' },
  { zone: 'city', room: 'c_boss', boss: 'serpent' },
  { zone: 'varzob', room: 'v_gorge', ability: 'pogo' },
  { zone: 'varzob', room: 'v_wall', ability: 'wall' },
  { zone: 'varzob', room: 'v_bridge', boss: 'dev' },
  { zone: 'lake', room: 'l_cave', ability: 'swim' },
  { zone: 'lake', room: 'l_deep', boss: 'nahang' },
  { zone: 'ruins', room: 'r_shrine', ability: 'light' },
  { zone: 'ruins', room: 'r_boss', boss: 'bronze' },
  { zone: 'caves', room: 'k_shrine', ability: 'double' },
  { zone: 'caves', room: 'k_boss', boss: 'dark' },
  { zone: 'pamir', room: 'p_shrine', ability: 'hook' },
  { zone: 'pamir', room: 'p_peak', boss: 'leopard' },
  { zone: 'hisor', room: 'h_throne', boss: 'shadow' },
];

export interface NextGoal {
  zone: ZoneId;
  text: string;
  /** Комната цели; null — песня допета, цели на карте нет. */
  room: string | null;
}

export function whereNext(s: SaveData): NextGoal {
  if (priceEndingPending(s))
    return { zone: 'hisor', room: 'h_throne', text: 'Тень уже побеждена. Вернись к трону Хисора, чтобы увидеть развязку.' };
  for (const st of SONG_STEPS) {
    if (st.ability) {
      if (s.abilities.includes(st.ability)) continue;
      return { zone: st.zone, room: st.room, text: 'Здесь ждёт святилище и новый дар. На карте цель мерцает золотом.' };
    }
    if (st.boss && (s.flags['boss:' + st.boss] || s.bosses.includes(st.boss))) continue;
    return {
      zone: st.zone,
      room: st.room,
      text: st.boss === 'shadow' ? 'Шесть стражей спят. Тень ждёт на троне крепости.' : 'Страж этой зоны ещё не спит. За ним — дорога дальше.',
    };
  }
  if (s.frescoes.length < FRESCO_IDS.length)
    return { zone: 'city', room: null, text: `Песня допета. Фрески: ${s.frescoes.length} из ${FRESCO_IDS.length} — с ними финал будет другим.` };
  return { zone: 'tugai', room: null, text: 'Всё главное найдено. Остались тайники, поручения и стражи вне песни.' };
}
