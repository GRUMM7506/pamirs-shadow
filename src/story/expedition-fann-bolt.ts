export const FANN_BOLT_COPY={
  ru:{
    dent:'На засове зарубки от ударов',
    strike:'Ударь по засову',
    locked:'Засов не тронулся. Шахта ещё ждёт ответа Эха.',
    released:'Засов ушёл в скобу. Открылись оба сухих хода.',
  },
  tg:{
    dent:'Дар ғалақа изи зарба мондааст',
    strike:'Ба ғалақа бизан',
    locked:'Ғалақа наҷунбид. Шахта ҳанӯз ҷавоби Акси садоро интизор аст.',
    released:'Ғалақа ба ҳалқа даромад. Ҳар ду роҳи хушк боз шуданд.',
  },
  en:{
    dent:'Strike marks on the bolt',
    strike:'Strike the bolt',
    locked:'The bolt did not move. The shaft still waits for the Echo answer.',
    released:'The bolt slid back. Both dry passages are open.',
  },
} as const;

export const FANN_BOLT_SIGNS={
  closed:{
    text:'Сухой проход держит старый засов.',
    textTg:'Роҳи хушкро ғалақаи кӯҳна бастааст.',
    textEn:'The old bolt holds the dry passage shut.',
  },
  open:{
    text:'Засов снят. Здесь можно пройти посуху.',
    textTg:'Ғалақа боз аст. Аз роҳи хушк гузаштан мумкин.',
    textEn:'The bolt is back. The dry passage is open.',
  },
  toAir:{
    text:'Спуск обратно к Воздушному карману.',
    textTg:'Фуромадгоҳ ба Кисаи ҳаво мебарад.',
    textEn:'Down to the Air Pocket.',
  },
} as const;
