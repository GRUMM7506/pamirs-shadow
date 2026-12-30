// Field notes at the actual apparatus. They do not describe a future room or a required shortcut.
export const STAR_BEACON_SIGNS={
  window:{
    text:'С тропы внизу видна только эта щель. Копоть снаружи вытерли ладонью.',
    textTg:'Аз пайроҳаи поён танҳо ҳамин шикоф дида мешавад. Дудаи берунро бо кафи даст пок кардаанд.',
    textEn:'Only this slit is visible from the trail below. Someone wiped the soot away by hand.',
  },
} as const;

export const STAR_BEACON_OFFER={
  ru:[
    'Я попросил Мадину закрыть нижний фонарь: дым шёл в трубу. Она спросила, как теперь искать тропу в снегу. Я ей не ответил.',
    'За Карнизом шумит ставня. Закрепи её, чтобы пройти к линзе. Там под свесом можно спокойно встать на камень.',
    'Если внизу ещё идут люди, они ответят на тёплый свет. Я подожду здесь.',
  ],
  tg:[
    'Аз Мадина хостам, ки чароғи поёнро хомӯш кунад: дудаш ба дурбин медаромад. Вақте пурсид, ки дар барф роҳро чӣ тавр ёбанд, ҷавоб надодам.',
    'Паси лабаи гунбаз парда аз бод мекӯбад. Онро маҳкам кун, то ба линза бирасӣ. Зери соябон дар рӯи санг ором истодан мумкин.',
    'Агар поён ҳанӯз касе дар роҳ бошад, ба нури гарм ҷавоб медиҳад. Ман ҳамин ҷо мемонам.',
  ],
  en:[
    'I asked Madina to put out the lower lantern. Smoke got into the telescope. She asked how people would find the trail in snow. I did not answer.',
    'A shutter bangs beyond the Eaves. Secure it to reach the lens. There is firm stone to stand on in its shelter.',
    'If anyone is still on the trail below, they will answer the warm light. I will wait here.',
  ],
} as const;

export const STAR_BEACON_END={
  ru:[
    'Снизу ответили дважды. Вы это отметите?',
    'Я тут сорок лет пишу, что видел в небе. Сегодня запишу, что кто-то внизу увидел меня.',
    'Оставим гореть. Про звёзды можно поговорить, когда они доберутся и снимут мокрые сапоги.',
  ],
  tg:[
    'Аз поён ду бор ҷавоб доданд. Инро менависед?',
    'Чил сол боз менависам, ки дар осмон чӣ дидам. Имрӯз менависам, ки касе дар поён маро дид.',
    'Бигзор фурӯзон монад. Вақте расиданду мӯзаҳои тарашонро кашиданд, аз ситораҳо гап мезанем.',
  ],
  en:[
    'They answered twice from below. Will you write it down?',
    'For forty years I have written what I saw in the sky. Tonight I will write that someone below saw me.',
    'Leave it burning. We can talk about stars when they get here and take off their wet boots.',
  ],
} as const;

export const STAR_BEACON_COPY={
  machine:['Сигнальная линза','Линзаи ишора','Signal lens'],
  hint:['Линза собирает свет с сухой площадки.','Линза нурро аз рафи хушк ҷамъ мекунад.','The lens gathers light from the dry ledge.'],
  help:['С сухой площадки удерживай чароғ у линзы.','Дар рафи хушк назди линза чароғро фурӯзон нигоҳ дор.','Stand on the dry ledge and hold your lamp at the lens.'],
  lit:['Фонарь над перевалом горит. Снизу ответили дважды.','Чароғи болои ағба фурӯзон аст. Аз поён ду бор ҷавоб доданд.','The beacon is burning over the pass. Two flashes answered from below.'],
  journalDark:['За ставней открылась площадка у линзы.','Паси парда рафи назди линза кушод.','The shutter is secure. The lens platform is reachable.'],
  journalHelp:['За ставней встань на сухой камень у линзы и удерживай чароғ.','Паси парда назди линза ба рӯи санги хушк исту чароғро фурӯзон нигоҳ дор.','Beyond the shutter, stand on dry stone by the lens and hold your lamp.'],
} as const;
