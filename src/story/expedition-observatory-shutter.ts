// Local inscriptions describe the instruments and the view, never a future exit.
export const STAR_SHUTTER_SIGNS={
  approach:{
    text:'На ставне остались вмятины. Из-за камня ветер слышно тише.',
    textTg:'Дар парда изи зарба мондааст. Аз паси санг садои бод пасттар аст.',
    textEn:'The shutter is dented. Behind the rock, the wind sounds softer.',
  },
  overlook:{
    text:'За перевалом снег уходит в облака. Отсюда виден весь гребень.',
    textTg:'Паси ағба барф ба абрҳо мерасад. Аз ин ҷо тамоми теғаи кӯҳ намоён аст.',
    textEn:'Beyond the pass, snow meets the clouds. The whole ridge is visible from here.',
  },
} as const;

export const STAR_SHUTTER_COPY={
  action:['Попробовать ставню','Пардаро санҷидан','Try the shutter'],
  ready:['Закрепить ставню','Пардаро маҳкам кардан','Secure the shutter'],
  watch:['Проверить ставню','Пардаро санҷидан','Check the shutter'],
  mission:['Поручение у Фархода, в обсерватории.','Супоришро Фарҳод дар расадхона медиҳад.','Farhod at the observatory has the assignment.'],
  hook:['Защёлка рассчитана на крюк.','Часпак барои чангаки кӯҳнавардӣ сохта шудааст.','The latch is made for a climbing hook.'],
  gust:['Порыв не даёт удержать створку.','Вазиши бод намегузорад парда дар даст бимонад.','The gust is too strong to hold the shutter.'],
  gustHelp:['Дождись, когда ткань опустится, и снова попробуй ставню.','Сабр кун, то матоъ поён фарояд, баъд пардаро боз санҷ.','When the cloth drops, try the shutter again.'],
  settled:['Створка закреплена. Больше не бьёт на ветру.','Парда маҳкам шуд. Дигар аз бод намекӯбад.','The shutter is secure. No more banging in the wind.'],
} as const;

export const STAR_SHUTTER_FARHOD={
  ru:[
    'Я попросил Мадину закрыть нижний фонарь: дым шёл в трубу. Она спросила, как теперь искать тропу в снегу. Я ей не ответил.',
    'На Карнизе два кольца. За ним Галерея, там ставня хлопает на ветру. Под навесом можно спокойно к ней подойти.',
    'Закрепи её, чтобы наверху стало тише. Дальше пока не пройти. На Карниз вернёшься тем же настилом.',
  ],
  tg:[
    'Аз Мадина хостам, ки чароғи поёнро хомӯш кунад: дудаш ба дурбин медаромад. Вақте пурсид, ки дар барф роҳро чӣ тавр ёбанд, ҷавоб надодам.',
    'Дар лабаи гунбаз ду ҳалқа ҳаст. Пас аз он дар долон парда аз бод мекӯбад. Зери соябон ба он ором наздик шудан мумкин.',
    'Пардаашро маҳкам кун, то боло оромтар шавад. Роҳи пеш ҳоло баста аст. Ба лабаи гунбаз бо ҳамон тахтаҳо баргард.',
  ],
  en:[
    'I asked Madina to put out the lower lantern. Smoke got into the telescope. She asked how people would find the trail in snow. I did not answer.',
    'There are two rings on the Eaves. Beyond them a shutter bangs in the wind. You can reach it from under the overhang.',
    'Secure it so things are quieter up there. There is no way farther yet. Take the same boards back to the Eaves.',
  ],
} as const;

export const STAR_SHUTTER_JOURNAL={
  title:['Огонь для тех, кто внизу','Чароғ барои роҳгузарон','A Fire for Those Below'],
  giver:['Фарход','Фарҳод','Farhod'],
  done:['выполнено','иҷро шуд','completed'],
  of:['из','аз','of'],
  reward:['Награда:','Мукофот:','Reward:'],
  beacon:[
    'Сигнальный огонь записан. Вернись к Фарходу в обсерваторию.',
    'Чароғи ишора дар дафтар сабт шудааст. Ба назди Фарҳод дар расадхона баргард.',
    'The signal fire is recorded. Return to Farhod at the Observatory.',
  ],
  after:[
    'Фарход вписал сигнальный огонь в журнал наблюдений.',
    'Фарҳод чароғи ишораро дар дафтари мушоҳидаҳо сабт кард.',
    'Farhod logged the signal fire in his observation book.',
  ],
  recorded:[
    'Ставня закреплена. Дальше пока камень; сухой настил ведёт обратно на Карниз.',
    'Парда маҳкам аст. Роҳи пешро ҳоло санг бастааст; тахтафарши хушк ба лабаи гунбаз мебарад.',
    'The shutter is secure. Rock still blocks the way onward. The dry boards lead back to the Eaves.',
  ],
  explore:['Поручение Фархода: ставня.','Супориши Фарҳод: парда.','The assignment from Farhod: the shutter.'],
  hint:[
    'За Карнизом хлопает ставня. Под свесом возле станка ветер стихает.',
    'Паси лабаи гунбаз парда мекӯбад. Зери соябон, назди дастгоҳ, бод паст мешавад.',
    'A shutter bangs beyond the Eaves. The overhang shelters the winch from the wind.',
  ],
} as const;
