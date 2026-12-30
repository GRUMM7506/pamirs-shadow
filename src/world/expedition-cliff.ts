import { atlas } from './expedition-mode';
import { build, cache } from './expedition-build';
import type { RoomDef } from './room';
import { CLIFF as C } from './varzob-cliff';

// d086/d087 meet on the inset wall at (30,40–44), not at the rectangle edge.
// d088/d092 share the upper hatch; its latch is the deck stopper, not the moving catch.
export const cliff: RoomDef[] = [
  build('v_cliff', 'Обрыв', 5, -3, ['0011', '0010', '0110', '0100', '1110'], {
    piers: [],
    blocks: [
      [30,45,35,47], [42,45,51,48], [57,45,68,50], [69,42,88,50],
      [54,52,58,66], [31,66,39,66], [31,67,33,67], [46,66,59,67], // keep the upper floor, allow two-tile clearance over the f69 recovery step
      [0,79,9,83], [20,79,29,83], [30,79,59,83], // seal the blind one-tile seam between the two foundations
      [60,75,88,83], [1,69,9,70], [16,69,29,73],
      [1,76,9,76], [14,73,17,74],
    ],
    steps: [
      [36,41,45], // drop-through joint to the recovery stair
      [35,40,63], [43,48,60], [35,40,57], [43,48,54], [35,40,51], [36,41,48], // step in the open shaft, not inside the upper rock pier
      [40,45,66], [34,39,69], [42,47,72], [34,40,75],
      [25,30,76], [10,12,79], [13,19,81],
      [60,63,42], [63,67,39], [70,76,36], [63,67,33], [70,76,30],
      [63,67,27], [70,76,24], [63,67,21], [70,76,18],
      [63,67,15], [72,77,12], [76,85,9], [72,78,6], [72,77,3],
    ],
    pockets: [[6,74,9,75]],
    openings: [
      [30,40,30,44], [0,74,0,78], [12,84,17,84], [72,0,77,0],
    ],
  }, [
    { type: 'sign', x: 32, y: 44, dir: 'left', text: 'Водопад налево. К Стоянке: держи {down} на досках под первым устоем.' },
    // The Expo player deliberately asks for puzzle help from the pause
    // panel. The Atlas reference itself keeps the original text.
    ...(atlas?[{ type:'hint',x:35,y:40,w:7,h:5,need:'pogo',unlessFlag:C.braced,
      text:'Ударь сверху по устою ({down} + {attack}), потом по скобе справа, пока движется трос.' }]:[]),
    { type: 'cliffBrace', x: 39, y: 44, part: 'anchor', manual: true },
    { type: 'cliffBrace', x: 44, y: 44, part: 'catch', manual: true },
    { type: 'riverSignal', x: 46, y: 44, part: 'gauge', manual: true },
    { type: 'cliffStep', x: 52, y: 45, manual: true },
    {type:'sign',x:63,y:44,
      text:atlas?'Записка Ҳамида: если трос лёг ровно, опусти стопор у навеса. Тогда люди с берега пройдут по сухим доскам.'
        :'Записка Ҳамида: люди с берега ждут сухого настила. На камне под навесом видны потёртости.',
      textTg:atlas?undefined:'Ёддошти Ҳамид: мардуми соҳил тахтафарши хушкро мунтазиранд. Зери соябон санг сайқал ёфтааст.',
      textEn:atlas?undefined:'Hamid’s note: the people on the bank are waiting for a dry crossing. The stone beneath the canopy is worn smooth.'},
    { type: 'enemy', kind: 'bat', x: 81, y: 35 },
    { type: 'sign', x: 78, y: 41, text: 'К Карнизу поднимайся справа по полкам. К Стоянке — вниз под первым устоем.',
      textTg: 'Ба рафи баланд аз зинаҳои рост баро. Ба истгоҳ аз зери такягоҳи аввал фуро.',
      textEn: 'Climb the ledges on the right to the Cornice. For the camp, drop below the first pier.' },
    { type: 'gate', x: 72, y: 0, w: 6, h: 1, flag: C.crossing, style: 'shutter' },
    { type: 'sign', x: 75, y: 2, afterFlag: C.crossing, dir: 'up',
      text: 'Решётка открыта. Прыгни вверх по центру, выйдешь на Карниз.',
      textTg: 'Панҷара кушода аст. Аз миёна ба боло ҷаҳ, то ба рафи баланд бароӣ.',
      textEn: 'The hatch is open. Jump up through the middle to the Cornice.' },
    { type: 'sign', x: 75, y: 2, unlessFlag: C.crossing,
      text:atlas?'Решётку держит трос настила. Сначала закрепи его у стопора внизу.':'Трос у решётки уходит вниз к настилу.',
      textTg:atlas?'Панҷараро таноби тахтаҳо нигоҳ медорад. Аввал онро бо фишанги поён маҳкам кун.':'Таноби назди панҷара ба сӯи тахтаҳо мефарояд.',
      textEn:atlas?'The deck cable holds this hatch. Secure the deck at the lock below first.':'The hatch cable runs down toward the deck.' },
    { type: 'gate', x: 0, y: 74, h: 5, flag: C.shortcut, style: 'bars' },
    { type: 'sign', x: 26, y: 78, dir: 'down', text: 'Под скалой Стоянка и самовар. К Водопаду — вверх по сухим полкам.' },
    ...cache('v_cliff:dry-seam', 6, 75, 4, 18),
  ], {
    zone: 'varzob', sceneryDensity: 0, platformRating: 7, puzzleRating: 2,
    decorations: [
      { kind: 'rock', x: 34, y: 45 }, { kind: 'stalactite', x: 34, y: 34 },
      { kind: 'cairn', x: 65, y: 45 }, { kind: 'vines', x: 69, y: 0 },
      { kind: 'rock', x: 53, y: 66 }, { kind: 'cairn', x: 27, y: 79 },
    ],
    note: 'Первый устой, бегущая скоба и стопор настила. Возврат к Водопаду или к самовару; к Карнизу ведёт верхняя решётка, связанная с настилом.',
  }),
];
