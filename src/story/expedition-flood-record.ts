import type { Talk } from '../game/lore';
import { local } from './lost-address';

const translated: Record<string, { tg: Talk; en: Talk }> = {
  q_flood_return: {
    tg: [
      ['sitora', 'Дафтарро ёфтӣ. Саҳифаи бо риштаи сурх нишондодаро нишон деҳ.'],
      ['hero', 'Дар рӯйхат ҳашт наҷотёфта ҳаст. Сатри нӯҳумро хат задаанд: Ситора, ҳафтсола.'],
      ['sitora', 'Ман будам. Маро аз ҳама охир берун оварданд. Модарам назди тиреза монд.'],
      ['hero', 'Чаро номатро хат заданд?'],
      ['sitora', 'Худам хоҳиш кардам. Ҳар бор номҳои наҷотёфтагонро мегуфтанд, гумон мекардам, ки ӯро ба ҷои ман гузоштаанд. Баъд фаромӯш кардам, ки киро интизорам.'],
      ['hero', 'Сатрро аз нав нависем?'],
      ['sitora', 'Бинавис. Агар медид, ки ман тамоми умр номи духтарашро хат мезанам, дилаш месӯхт.'],
      ['sitora', 'Саҳифаро ба лавҳа часпон. Чароғро наздаш мон. Худам мехонам.'],
    ],
    en: [
      ['sitora', 'You found the logbook. Let me see the page with the red thread.'],
      ['hero', 'Eight survivors are listed. The ninth line is crossed out: Sitora, age seven.'],
      ['sitora', 'Me. I was the last one they carried out. My mother stayed by the window.'],
      ['hero', 'Why was your name crossed out?'],
      ['sitora', 'I asked them to. Every time they read the names, I felt she had been left behind in my place. Then I forgot who I was waiting for.'],
      ['hero', 'Shall we put the line back?'],
      ['sitora', 'Yes. It would hurt her to see me spend my life crossing out her daughter.'],
      ['sitora', 'Help me pin the page to the memorial. Set the lamp beside it. I’ll read it myself.'],
    ],
  },
  q_flood_after: {
    tg: [
      ['sitora', 'Ситора, ҳафтсола. Наҷот ёфт. Модараш — Меҳринисо. Ҳоло то охир мехонам.'],
      ['sitora', 'Нур номро баргардонд. Аммо онро худам ба забон овардам.'],
    ],
    en: [
      ['sitora', 'Sitora, age seven. Rescued. Mother: Mehriniso. Now I can read to the end.'],
      ['sitora', 'The light brought back her name. I still had to say it myself.'],
    ],
  },
};
export function expeditionFloodTalk(id: string, lang: string): Talk | null {
  return lang === 'en' || lang === 'tg' ? translated[id]?.[lang] ?? null : null;
}
export function expeditionFloodStandLines(): { who: string; text: string }[] {
  return [
    { who: 'hero', text: local(
      'Спасены девять человек. Последней вынесли Ситору, семь лет. На полях другим почерком — «Меҳринисо ждала у окна».',
      'Нӯҳ касро наҷот доданд. Ситораи ҳафтсоларо аз ҳама охир бароварданд. Дар ҳошия бо хатти дигар: «Меҳринисо назди тиреза интизор буд».',
      'Nine people rescued. Sitora, age seven, was carried out last. In different handwriting: “Mehriniso waited by the window.”',
    ) },
    { who: 'hero', text: local(
      'Зачёркнутое имя вписано заново. К бумаге привязана сухая веточка тутовника.',
      'Номи хатзадаро аз нав навиштаанд. Ба коғаз навдаи хушки тут бастаанд.',
      'The crossed-out name has been written back in. A dry mulberry twig is tied to the page.',
    ) },
  ];
}
export const readFloodNames = () => local('Прочитать имена', 'Номҳоро хондан', 'Read the names');
