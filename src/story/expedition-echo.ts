/** The gallery's three sounds are local memories, not additional song collectibles. */
export const echoWords = {
  ru: {
    names: ['Звавший', 'Сторожиха', 'Путник'],
    replies: [
      'Звякнул колокольчик. Свет вернулся к огню; на тропе всё ещё темно.',
      'Скрипнул засов. Свет ушёл за дверь; на тропе всё ещё темно.',
      'Шаги. Чароғ горит как прежде, но теперь видны следы за решёткой.',
    ],
    sorry: 'Извините. Опять я.',
    choose: 'выбрать',
    hold: 'держать',
    upTouch: 'Стик ↑',
    wings: 'Сначала освой второй прыжок.',
    lamp: 'Сначала найди Свет чароға.',
  },
  tg: {
    names: ['Нидокунанда', 'Бонуи посбон', 'Раҳгузар'],
    replies: [
      'Зангӯла садо дод. Нур ба оташ баргашт; пайроҳа ҳанӯз торик аст.',
      'Забонаи дар ғиҷиррос зад. Нур паси дар монд; пайроҳа ҳанӯз торик аст.',
      'Қадамҳо. Чароғ мисли пеш месӯзад, аммо паси панҷара изҳо намоёнанд.',
    ],
    sorry: 'Мебахшед. Боз манам.',
    choose: 'интихоб',
    hold: 'нигоҳ дор',
    upTouch: 'Ҷойстик ↑',
    wings: 'Аввал ҷаҳиши дувумро омӯз.',
    lamp: 'Аввал нури чароғро пайдо кун.',
  },
  en: {
    names: ['Caller', 'Watchwoman', 'Traveler'],
    replies: [
      'A bell rings. The light returns to the fire; the path is still dark.',
      'The latch creaks. The light went behind the door; the path is still dark.',
      'Footsteps. The lamp burns as before, but now tracks show beyond the grille.',
    ],
    sorry: 'Sorry. Me again.',
    choose: 'choose',
    hold: 'hold',
    upTouch: 'Stick ↑',
    wings: 'Learn the second jump first.',
    lamp: 'Find the lamp light first.',
  },
} as const;
