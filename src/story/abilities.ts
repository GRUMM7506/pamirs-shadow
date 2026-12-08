/** Способности героя: название, пояснение и кнопка. Текст — часть сюжета, поэтому лежит с ним, а не среди сущностей. */
import type { Ability } from '../game/player';

export const ABILITY_INFO: Record<Ability, { name: string; hint: string; action: string }> = {
  dash: { name: 'Рывок', hint: 'Резкий рывок вперёд. Работает и в прыжке.', action: 'dash' },
  pogo: { name: 'Звонкий клинок', hint: 'Удар вниз теперь отскакивает и от шипов.', action: 'attack' },
  wall: { name: 'Цепкие руки', hint: 'Прижмись к стене — скользишь. Прыжок — отталкиваешься.', action: 'jump' },
  swim: { name: 'Дыхание озера', hint: 'Плавай и ныряй. Следи за воздухом.', action: 'jump' },
  light: { name: 'Свет чароға', hint: 'Держи — чароғ светит далеко, слепит врагов и будит механизмы.', action: 'light' },
  double: { name: 'Крылья симурга', hint: 'Второй прыжок прямо в воздухе.', action: 'jump' },
  hook: { name: 'Нить света', hint: 'Рывок рядом с кольцом — притянешься к нему.', action: 'dash' },
};
