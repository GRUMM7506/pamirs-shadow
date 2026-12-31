import { build, cache } from './expedition-build';
import type { RoomDef } from './room';

// Floor 28 is the same world elevation as floor 11 on the Pass.
// Both dry neighbors share their actual atlas boundary elevations.
export const spring: RoomDef[] = [
  build('v_spring', 'Горячий ключ', 2, -10, ['011', '111'], {
    piers: [[0,27,28], [28,40,29], [41,89,28]],
    pools: [[28,40,28]],
    blocks: [
      [1,18,7,24], [8,18,13,21], [8,24,13,24], [14,25,19,25],
      [32,17,35,22], [36,22,39,23], [47,19,51,20],
      [53,16,57,17], [57,13,62,14], [49,10,52,11],
      // Join the stone ribs; the former 16px slit looked like a route
      // but could not admit the 20px hero. Keep the step at x48 clear above.
      [44,7,48,8], [39,4,47,5], [44,6,47,6],
      // One solid mass above the east exit; a hollow here showed an unreachable ledge.
      [76,1,88,19], [83,20,89,22],
    ],
    steps: [
      [39,45,25], [40,45,22], [43,46,19], [48,52,16],
      [52,56,13], [53,55,10], [49,52,7], [42,47,2],
    ],
    pockets: [[8,22,13,23]],
    openings: [[0,23,0,27], [42,0,47,0], [89,23,89,27]],
  }, [
    { type: 'npc', id: 'chashma', x: 22, y: 27 },
    { type: 'spring', x: 28, y: 28, w: 13, h: 1 },
    { type: 'fresco', id: 'varzob_spring', x: 50, y: 27 },
    { type: 'coins', key: 'coins:v_spring:14,9', x: 41, y: 3, amount: 5, purse: true },
    ...cache('v_spring:travellers_purse', 8, 23, 6, 20),
    { type: 'sign', x: 5, y: 27, dir: 'left',
      text: 'К Перевалу — по сухой тропе налево.',
      textTg: 'Ба Ағба бо пайроҳаи хушки чап рав.',
      textEn: 'The dry path left returns to the Pass.' },
    { type: 'sign', x: 27, y: 27,
      text: 'Тёплая вода лечит. Постой на мелководье.',
      textTg: 'Оби гарм шифо мебахшад. Дар ҷои тунук каме ист.',
      textEn: 'Warm water heals. Stand in the shallows a while.' },
    { type: 'sign', x: 45, y: 24, dir: 'up',
      text: 'К стоку: с каменной полки прыгни на доски, потом ещё раз в проём.',
      textTg: 'Ба нова: аз рафи сангин ба тахтаҳо ҷаҳ, сипас ба даҳона.',
      textEn: 'For the channel, jump from the stone ledge onto the boards, then up again through the hatch.' },
    { type: 'hint', x: 42, y: 0, w: 6, h: 2,
      text: 'С досок — ещё прыжок в проём. Для спуска удерживай вниз.',
      textTg: 'Аз тахтаҳо боз ба даҳона ҷаҳ. Барои фуромадан поёнро нигоҳ дор.',
      textEn: 'Jump again from the boards to enter. Hold Down to descend.' },
    { type: 'sign', x: 84, y: 27, dir: 'right',
      text: 'К Орлиным скалам — через проход справа.',
      textTg: 'Ба Сангҳои уқоб аз гузаргоҳи рост рав.',
      textEn: 'Eagle Crags are through the opening on the right.' },
  ], {
    zone: 'varzob', sceneryDensity: 0, platformRating: 4,
    decorations: [{kind:'rock',x:75,y:28}, {kind:'cairn',x:65,y:28}],
    note: 'На мелководье можно согреться. Обратная тропа к Перевалу проходит налево.',
  }),
];
