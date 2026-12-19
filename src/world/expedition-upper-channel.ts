import { build, cache } from './expedition-build';
import type { RoomDef } from './room';

export const channel: RoomDef[] = [
  build('v_upper_channel', 'Канал верхнего стока', 1, -12, ['111', '001'], {
    piers: [[0,16,12], [17,32,11], [33,43,13], [44,65,12], [66,71,31], [72,77,32], [78,82,30], [83,89,28]],
    shafts: [[72,30,77,32]],
    blocks: [
      [1,1,12,5], [13,1,19,4], [13,7,19,7], [23,1,34,3], [52,1,63,3],
      [67,20,70,30], [79,11,82,29],
      [86,16,89,17],
    ],
    steps: [
      [20,24,8], [71,78,30], [74,78,24], [66,74,18], [64,76,15], [74,78,12],
      [85,88,22], [83,86,19], [83,85,16], [83,87,13],
    ],
    pockets: [[14,5,19,6]],
    openings: [[72,33,77,33]],
  }, [
    { type: 'sign', x: 75, y: 29,
      text: 'Вниз сквозь доски — к Чашме. Вверх: от левой стены к правому настилу.',
      textTg: 'Аз тахтаҳо фуроӣ, ба Чашма мерасӣ. Боло: аз девори чап то тахтаҳои рост ҷаҳ.',
      textEn: 'Drop through the boards for Chashma. Kick off the left wall to the right platform.' },
    { type: 'hint', x: 71, y: 25, w: 2, h: 4, need: 'wall',
      text: 'Прыгни к левой скобе, оттолкнись вправо. Если не долетаешь до настила, добавь рывок.',
      textTg: 'Ба чангаки чап ҷаҳ, баъд ба рост тела гир. Агар ба тахтаҳо нарасӣ, тез ҷаҳ.',
      textEn: 'Jump into the left bracket and kick right. If you’re short of the boards, dash.' },
    { type: 'sign', x: 76, y: 23, dir: 'left',
      text: 'Теперь от правой стены — на полку слева. Нижние доски поймают промах.',
      textTg: 'Акнун аз девори рост ба рафи чап ҷаҳ. Агар нарасӣ, ба тахтаҳои поён меафтӣ.',
      textEn: 'Now kick off the right wall to the left ledge. The lower boards catch a miss.' },
    { type: 'sign', x: 71, y: 14, dir: 'right',
      text: 'К линзе — поверх правой стены, затем вниз. Левый сток закрыт.',
      textTg: 'Ба линза аз болои девори рост гузар, баъд фуро. Новаи чап баста аст.',
      textEn: 'Cross over the right wall and drop to the lens. The left channel is closed.' },
    { type: 'crystal', x: 48, y: 11 },
    { type: 'sign', x: 5, y: 11,
      text: 'Водосброс старой мельницы замурован. До сигнальной площадки иди обратно вправо.',
      textTg: 'Маҷрои осиёби кӯҳна маҳкам аст. Ба майдончаи ишора ба рост баргард.',
      textEn: 'The old mill spillway is sealed. Head back right for the signal terrace.' },
    { type: 'sign', x: 86, y: 27,
      text: 'За стеной линза. Пока проход закрыт. Назад — по скобам над стеной.',
      textTg: 'Линза паси девор аст. Роҳ ҳоло баста аст. Аз болои девор бо чангакҳо баргард.',
      textEn: 'The lens is beyond this wall. The passage is closed. Climb back over the wall.' },
    ...cache('v_upper_channel:seal_tools',14,6,6,24),
  ], {
    zone: 'varzob', sceneryDensity: 0, platformRating: 6,
    decorations: [{kind:'cairn',x:57,y:12}, {kind:'rock',x:30,y:11}],
    note: 'Скобы слева и справа ведут к сигнальной площадке. Под средними досками — Горячий ключ.',
  }),
];
