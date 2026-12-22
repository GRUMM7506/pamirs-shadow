/** Local observations, rather than directions to any of the unbuilt routes. */
export const ASHT_SALT_WORDS={
  ru:{
    inspectPin:'Осмотреть чеку',takePin:'Вынуть чеку',inspectValve:'Осмотреть кран',fitPin:'Вставить чеку и открыть кран',
    noErrand:'Умед у загона знает, что случилось с краном.',
    loose:'В рукояти пустое круглое гнездо. Без чеки она не держится.',
    found:'Чека у тебя. Можно всплывать.',running:'Пресная вода пошла по жёлобу к загону.',
  },
  tg:{
    inspectPin:'Мехчаро дидан',takePin:'Мехчаро гирифтан',inspectValve:'Ҷумакро дидан',fitPin:'Мехчаро монда, ҷумакро кушодан',
    noErrand:'Умед назди оғил медонад, ки бо ҷумак чӣ шуд.',
    loose:'Ҷойи гирди мехча дар даста холист. Бе мехча даста намеистад.',
    found:'Мехча дар дастат аст. Ба рӯйи об баромада метавонӣ.',running:'Оби ширин аз нова ба сӯйи оғил ҷорӣ шуд.',
  },
  en:{
    inspectPin:'Examine the pin',takePin:'Pull out the pin',inspectValve:'Examine the tap',fitPin:'Fit the pin and open the tap',
    noErrand:'Umed at the pen knows what happened to the tap.',
    loose:'The handle has an empty round socket. It will not stay up without the pin.',
    found:'You have the pin. Time to surface.',running:'Fresh water is running down the channel to the pen.',
  },
} as const;

export const ASHT_SALT_JOURNAL={
  problem:{ru:'Чека утонула в рассоле. Пресная вода хранится отдельно.',tg:'Мехча дар оби шӯр ғарқ шудааст. Оби ширин ҷудо нигоҳ дошта мешавад.',en:'The pin sank in the brine. Fresh water is stored separately.'},
  pin:{ru:'На дне солёной чаши могло застрять маленькое медное кольцо.',tg:'Шояд ҳалқаи хурди мисӣ дар қаъри кӯли шӯр дармондааст.',en:'A small copper ring may have caught at the bottom of the salt basin.'},
  pinHelp:{ru:'Из Коша иди налево к Оқсукону. Нырни в чашу и вынь чеку у дна.',tg:'Аз қӯш ба чап, ба Оқсукон рав. Ба кӯл ғӯта зада, мехчаро аз қаъраш бигир.',en:'Go left from the sheep camp to Oqsukon. Dive into the basin and pull the pin out near the bottom.'},
  socket:{ru:'Чека подошла бы к пустому гнезду рукояти цистерны.',tg:'Мехча ба ҷойи холии дастаи обанбор рост меояд.',en:'The pin should fit the empty socket on the cistern handle.'},
  socketHelp:{ru:'Всплыви и вернись к цистерне на правом сухом берегу. На опоре вставь чеку и открой кран.',tg:'Ба рӯйи об баро ва ба обанбори соҳили хушки рост баргард. Рӯйи такягоҳ мехчаро монда, ҷумакро кушо.',en:'Surface and go back to the cistern on the dry right bank. On firm ground, fit the pin and open the tap.'},
} as const;
