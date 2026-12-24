// Число насечек на настоящих молотках и полках — единственный ответ.
// В тексте нет номера правильной полки; порядок нужно заметить в мире.
export const TOOL_NOTCHES=[2,1] as const;
export const SHELF_NOTCHES=[1,2] as const;
export const TOOLS_WORDS={
  ru:{
    take:'Взять молоток',put:'Положить молоток',swap:'Поменять молотки',read:'Прочитать записку',empty:'Здесь пусто.',
    carrying:'Молоток в руке. На бойке видны насечки.',placed:'Молоток на полке. Насечки всё ещё можно сравнить.',
    returned:'Молоток снова на верстаке.',done:'Под стеллажом открылась записка.',closed:'Записка скрыта под подвижной полкой.',
    note:'Второй молоток — для тихого сменщика. Свой он отдал новичку. Оставьте этот на полке.',
  },
  tg:{
    take:'Гирифтани болға',put:'Гузоштани болға',swap:'Иваз кардани болғаҳо',read:'Хондани ёддошт',empty:'Ин ҷо холист.',
    carrying:'Болға дар даст. Дар сари болға нишонаҳо ҳастанд.',placed:'Болға дар раф. Нишонаҳоро ҳанӯз муқоиса кардан мумкин.',
    returned:'Болға боз дар рӯи миз аст.',done:'Аз зери раф ёддоште пайдо шуд.',closed:'Ёддошт зери рафи ҷунбанда пинҳон аст.',
    note:'Болғаи дуюм барои ҳамкори ором аст. Ӯ болғаи худро ба навкор дод. Инро дар раф гузоред.',
  },
  en:{
    take:'Take hammer',put:'Place hammer',swap:'Swap hammers',read:'Read note',empty:'Nothing here.',
    carrying:'Hammer in hand. Notches are visible on the hammer head.',placed:'Hammer on the shelf. You can still compare the notches.',
    returned:'The hammer is back on the bench.',done:'A note appeared beneath the rack.',closed:'A note is tucked beneath the movable shelf.',
    note:'The second hammer is for our quiet shiftmate. He gave his own to the new worker. Leave this one on the rack.',
  },
} as const;
