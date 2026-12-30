export const SURVEY_FORK_WORDS={
  ford:['Старая переправа','Гузаргоҳи кӯҳна','Old crossing'],
  brush:['Камышовый лаз','Гузаргоҳи қамишзор','Reed run'],
  bank:['Сухой вал','Садди хушк','Dry levee'],
  missing:[
    'На полевой карте ещё не хватает записей с двух площадок вышки.',
    'Дар харитаи саҳроӣ ҳанӯз қайдҳои ду дидгоҳи бурҷ намерасанд.',
    'The field map still needs notes from both lookout ledges.',
  ],
  wrongFord:[
    'Среднюю опору смыло. Доски над водой обрываются.',
    'Об такягоҳи миёнаро кандааст. Тахтаҳо дар болои об тамом мешаванд.',
    'The middle support washed away. The boards end over the water.',
  ],
  wrongBrush:[
    'За белым камнем птицы вывели птенцов. Эту тропу на карту не наносим.',
    'Паси санги сафед чӯҷаҳо ҳастанд. Ин пайроҳаро ба харита намегузорем.',
    'There are chicks behind the white stone. Leave this path off the map.',
  ],
  marked:[
    'Сухой вал отмечен. Западная калитка в Трясину открыта.',
    'Садди хушк дар харита қайд шуд. Дарвозаи ғарбӣ ба ботлоқ боз аст.',
    'The dry levee is marked. The west gate to the Mire is open.',
  ],
  already:[
    'У вала уже стоит отметка. Полевую карту ждёт Арзу.',
    'Садд аллакай дар харита қайд шудааст. Арзу харитаи саҳроиро мунтазир аст.',
    'The levee is already marked. Arzu is waiting for the field map.',
  ],
  map:[
    'Эти отметки для полевой карты Арзу.',
    'Ин нишонҳо барои харитаи саҳроии Арзу ҳастанд.',
    "These markers are for Arzu's field map.",
  ],
  return:[
    'Верхние настилы ведут обратно к вышке.',
    'Тахтафаршҳои боло ба бурҷ бармегардонанд.',
    'The upper boards lead back to the lookout.',
  ],
} as const;

export const SURVEY_FORK_ARZU={
  report:[
    ['Сухой вал выдержит. Лаз у белого камня я не трогал.',
      'Садди хушк устувор аст. Ба гузаргоҳи назди санги сафед даст назадам.',
      'The dry levee will hold. I left the run by the white stone alone.'],
    ['У бабушки дорога всегда шла по краю листа. Я думала, середину она оставляла для названий.',
      'Роҳи бибиам ҳамеша аз канори варақ мегузашт. Гумон мекардам, ки миёнаро барои номҳо холӣ мемонад.',
      'Grandmother always drew the road along the edge of the page. I thought she was saving the middle for names.'],
    ['Зухре отдам только эту линию. Две семьи пройдут, а про птенцов пусть знают птицы.',
      'Ба Зӯҳро фақат ҳамин хатро медиҳам. Ду оила мегузаранд, чӯҷаҳоро бошад, парандагон нигоҳубин мекунанд.',
      'Zuhra gets just this line. The two families can pass. The chicks can stay with the birds.'],
  ],
  finished:[
    'Обе семьи прошли по валу. Зухра забрала карту ещё тёплой от солнца.',
    'Ҳар ду оила аз садд гузаштанд. Зӯҳро харитаро гирифт, ки ҳанӯз аз офтоб гарм буд.',
    'Both families took the levee. Zuhra picked up the map while it was still warm from the sun.',
  ],
  ready:[
    'Ты видел и опору, и гнёзда. Проверь, куда на развилке повёл бы человека с тяжёлой сумкой.',
    'Ҳам такягоҳ, ҳам лонаҳоро дидӣ. Дар дуроҳа бубин, ки одами бордорро аз кадом роҳ мебурдӣ.',
    'You saw the support and the nests. At the fork, think where you would lead someone with a heavy bag.',
  ],
  observing:[
    'На восточной вышке две площадки. С каждой видно своё.',
    'Дар бурҷи шарқӣ ду дидгоҳ ҳаст. Аз ҳар кадом ҷои дигар дида мешавад.',
    'There are two ledges on the eastern lookout. Each shows something different.',
  ],
  receipt:[
    '«Белое пятно» завершено. +55 монет.',
    '«Доғи сафед» анҷом ёфт. +55 танга.',
    'White Space completed. +55 coins.',
  ],
} as const;

export const SURVEY_FORK_JOURNAL={
  title:['Белое пятно','Доғи сафед','White Space'],
  lookout:[
    'Две записи ждут на Кордоне, на нижней и верхней площадках восточной вышки.',
    'Дар посгоҳ аз дидгоҳҳои поёну болои бурҷи шарқӣ ду қайд лозим аст.',
    'Make two notes at camp: one from the lower ledge of the eastern lookout, one from the upper.',
  ],
  notes:[
    'Опору смыло, в камышах гнёзда. На Иловой развилке сравни три старые метки.',
    'Об такягоҳро кандааст; дар қамишзор лонаҳост. Се нишони кӯҳнаро дар дуроҳаи лойӣ муқоиса кун.',
    'The support washed away and there are nests in the reeds. Compare the three old markers at the Silt Fork.',
  ],
  explore:[
    'Обе записи на полевой карте. Осталось отметить дорогу.',
    'Ҳар ду қайд дар харитаи саҳроӣ ҳастанд. Танҳо нишон додани роҳ мондааст.',
    'Both notes are on the field map. The road is still unmarked.',
  ],
  help:[
    'Спустись с вышки в Иловую развилку. Метки стоят на разных ярусах.',
    'Аз бурҷ ба дуроҳаи лойӣ фаро. Нишонҳо дар баландии гуногунанд.',
    'Descend from the lookout into the Silt Fork. The markers stand on different levels.',
  ],
  report:[
    'Отнеси карту Арзу на Кордоне егеря.',
    'Харитаро ба Арзу дар посгоҳи ҷангалбон бар.',
    'Bring the map back to Arzu at the ranger camp.',
  ],
  after:[
    'На карте Кордона осталась дорога. Гнёзда остались за полями листа.',
    'Дар харитаи посгоҳ роҳ монд. Ҷойи лонаҳо дар харита нест.',
    'The camp map shows the road. The nesting sites stayed off the page.',
  ],
} as const;
