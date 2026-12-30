/** Expedition screenplay, in the same 60 Hz clock as the terminal on the roof.
 * The distant voice is identifiable by a line, never a name or an address.
 * This transcript belongs to the film; merely seeing it grants no story evidence. */
export const LINE_FOUR_CUT = 2420;
type Role = 'keeper' | 'traveller' | 'terminal' | 'caller' | 'courier';
export type FilmCue = readonly [start: number, end: number, role: Role, ru: string, tg: string, en: string];

export const expeditionCues: readonly FilmCue[] = [
  [413, 548, 'keeper',
    'Как ты в темноте найдёшь ворота?',
    'Дар торикӣ дарвозаро чӣ хел меёбӣ?',
    'How will you find the gate after dark?'],
  [561, 653, 'traveller',
    'Ты меня окликни.',
    'Маро ҷеғ зан.',
    'Call out to me.'],
  [673, 808, 'keeper',
    'Я вчера звала. Ты не обернулся.',
    'Дирӯз ҷеғат задам. Ба қафо нигоҳ накардӣ.',
    "I called yesterday. You didn't turn around."],
  [834, 985, 'traveller',
    'Не слышал. Держи фонарь. Свет я увижу.',
    'Нашунидам. Чароғро бигир. Нурашро мебинам.',
    "I didn't hear you. Hold the lamp up for me."],
  [1720, 1877, 'terminal',
    '[ Вызов по линии 04 ]',
    '[ Занг аз хати 04 ]',
    '[ Incoming call on line 04 ]'],
  [2105, 2168, 'courier',
    'Алло? Слушаю.',
    'Ало? Мешунавам.',
    'Hello? Go ahead.'],
  [2177, 2301, 'caller',
    'Ставню заклинило. Не могу выйти.',
    'Дарича дармонд. Баромада наметавонам.',
    "The shutter's stuck. I can't get out."],
  [2313, LINE_FOUR_CUT - 3, 'courier',
    'Я приду. Скажите адрес.',
    'Меоям. Суроғаро гӯед.',
    "I'll come. What's the address?"],
  [LINE_FOUR_CUT, 2473, 'terminal',
    '[ Связь оборвалась ]',
    '[ Алоқа канда шуд ]',
    '[ Line goes dead ]'],
  [2487, 2588, 'courier',
    'На базаре свет. Спрошу там.',
    'Бозор равшан аст. Он ҷо мепурсам.',
    "The bazaar's still lit. I'll ask there."],
];

export function expeditionCueAt(t: number): FilmCue | undefined {
  return expeditionCues.find(([start, end]) => t >= start && t <= end);
}
