import type {Talk} from '../game/lore';
export {ashtFoldKhurshedWon as ashtKhurshedWon} from '../world/asht-fold-route';
import type {Lang} from '../game/settings';

export const ASHT_KHURSHED_FLAG='boss:khurshed';
export const ASHT_BROTHER_INVITED='asht_brother_invited';
export const ASHT_BROTHER_ANSWERED='asht_brother_answered';
export const ASHT_BROTHER_INVITE_TALK='talk:kh_open_door';
export const ASHT_BROTHER_REPLY_TALK='talk:davlat_open_door';

export type FoldBeat='tea'|'acknowledge'|'namesake'|'invite'|'reply'|'quiet';
// Existing boss card only. Revealed when the player actually takes the lower challenge.
export const ASHT_FOLD_CHALLENGE={
  ru:'К ягнятам? Дальше только через меня.',
  tg:'Ба назди барраҳо? Аввал аз ман гузар.',
  en:"After the lambs? You'll have to get past me.",
} satisfies Record<Lang,string>;

const SCRIPT={
  tea:{
    ru:[
      ['khurshed','Две пиалы. Поставил, как заслышал шаги. А у загона посох схватил, даже не окликнул.'],
      ['hero','Я только с дороги. За ягнятами не пришёл.'],
      ['khurshed','Знаю теперь. Прости, что сначала посохом спросил. Садись, чай ещё тёплый.'],
    ],
    tg:[
      ['khurshed','Вақте садои қадамҳоро шунидам, ду пиёла мондам. Назди оғил туро дида, асоямро гирифтам.'],
      ['hero','Ман аз роҳ омадам. Барои барраҳо наомадаам.'],
      ['khurshed','Акнун фаҳмидам. Бубахш, аввал ба асо даст бурдам. Шин, чой ҳанӯз гарм аст.'],
    ],
    en:[
      ['khurshed','Two cups. I set them out when I heard footsteps. Then I saw you at the pen and grabbed my crook.'],
      ['hero','I\'m just passing through. I\'m not after your lambs.'],
      ['khurshed','I know that now. Sorry I reached for the crook before I asked. Sit. Your tea\'s still warm.'],
    ],
  },
  acknowledge:{
    ru:[
      ['khurshed','Ягнёнка Умеда я не уводил. Сам пришёл на запах сена. Тебе я тоже сперва не поверил.'],
      ['khurshed','Осколок с солончака я за камнем оставил. Найдёшь — забери. Уже забрал — и хорошо.'],
    ],
    tg:[
      ['khurshed','Барраи Умедро ман набурдаам. Аз бӯйи хасбеда худаш омад. Ба ту ҳам аввал бовар накардам.'],
      ['khurshed','Пораи дилро аз шӯразор ёфтаму паси санг мондам. Ёбӣ, бигир. Агар гирифта бошӣ, хуб кардаӣ.'],
    ],
    en:[
      ['khurshed','I didn\'t take Umed\'s lamb. It followed the smell of hay. I was quick to think the worst of you, too.'],
      ['khurshed','I left a shard from the salt flats behind a stone. Take it if you find it. If you already have it, good.'],
    ],
  },
  namesake:{
    ru:[
      ['khurshed','У меня в Хисоре тёзка. Дедово имя обоим досталось. Говорят, он сорок лет простоял на посту.'],
      ['khurshed','Мне и одной ночи долго бывает. Тогда ставлю чайник. Вдруг кто постучит.'],
    ],
    tg:[
      ['khurshed','Дар Хисор ҳамном дорам. Ба ҳар ду номи бобоямонро додаанд. Мегӯянд, чил сол посбонӣ кард.'],
      ['khurshed','Ба ман як шаб ҳам дароз менамояд. Чойник мемонам. Шояд касе дарро бикӯбад.'],
    ],
    en:[
      ['khurshed','My namesake in Hisor and I were both named for our grandfather. They say he kept watch for forty years.'],
      ['khurshed','One night can feel long enough to me. I put the kettle on. Someone might knock.'],
    ],
  },
  invite:{
    ru:[
      ['khurshed','Умед сам рассказал, как уронил чеку. Теперь хочет, чтобы мать научила его чинить кран.'],
      ['khurshed','Давлат отдал моего лучшего барана по дедову уговору. Я сказал: без барана не приходи. Двадцать лет тишина.'],
      ['hero','А если он всё ещё думает, что ты ждёшь барана?'],
      ['khurshed','Передай ему в Мургабе: до первого снега дверь не запираю. Барана не надо. Пусть возьмёт тёплую куртку.'],
    ],
    tg:[
      ['khurshed','Умед худаш гуфт, ки мехчаро афтондааст. Акнун мехоҳад аз модараш таъмири ҷумакро ёд гирад.'],
      ['khurshed','Давлат аз рӯйи аҳди бобо беҳтарин қӯчқори маро дод. Гуфтам, бе қӯчқор наё. Бист сол шуд.'],
      ['hero','Шояд ӯ ҳоло ҳам гумон дорад, ки ту интизори қӯчқор ҳастӣ?'],
      ['khurshed','Дар Мурғоб бигӯ: то барфи аввал дарро қулф намекунам. Бе қӯчқор биёяд. Камзӯли гарм гирад.'],
    ],
    en:[
      ['khurshed','Umed told me himself how he dropped the pin. Now he wants his mum to show him how to fix the tap.'],
      ['khurshed','Davlat gave away my best ram to keep Grandfather\'s bargain. I told him not to come back without it. Twenty years ago.'],
      ['hero','What if he still thinks you\'re waiting for the ram?'],
      ['khurshed','Tell him in Murghab I\'ll leave the door unlocked until the first snow. No ram. Bring a warm coat.'],
    ],
  },
  reply:{
    ru:[
      ['hero','Хуршед просил передать: до первого снега дверь не запрёт. Барана, говорит, не приводи.'],
      ['chopon','По уговору отдать надо было одного. Я выбрал его барана, чтобы спасти своё стадо. Всё собирался вернуться.'],
      ['hero','Сейчас он просит только тёплую куртку.'],
      ['chopon','Я её ещё тогда сложил. Так в сундуке и лежит. Достану. Хорошей погоды ждать не стану.'],
    ],
    tg:[
      ['hero','Хуршед мегӯяд, то барфи аввал дарро қулф намекунад. Қӯчқорро ҳам набиёр, гуфт.'],
      ['chopon','Аз рӯйи аҳд як қӯчқор додан лозим буд. Аз они ӯро додам, то рамаи худамро нигоҳ дорам. Ҳар сол нияти бозгашт доштам.'],
      ['hero','Ин дафъа фақат гуфт, ки камзӯли гарм биёрӣ.'],
      ['chopon','Камзӯлро ҳамон вақт қат карда будам. Ҳанӯз дар сандуқ аст. Мегирам. Дигар ҳавои хубро интизор намешавам.'],
    ],
    en:[
      ['hero','Khurshed says he\'ll leave the door unlocked until the first snow. He says not to bring the ram.'],
      ['chopon','We owed one ram. I gave away his to save my own flock. I kept meaning to go back.'],
      ['hero','All he asked you to bring was a warm coat.'],
      ['chopon','I folded it back then. It\'s still in the chest. I\'ll get it out. No more waiting for fair weather.'],
    ],
  },
  quiet:{
    ru:[['khurshed','Вторую пиалу больше не убираю. Даже если до вечера никто не зайдёт.']],
    tg:[['khurshed','Пиёлаи дуюмро дигар аз рӯйи дастархон намебардорам. Ҳатто агар то бегоҳ касе наояд.']],
    en:[['khurshed','I leave the second cup out now. Even when nobody comes by all day.']],
  },
} satisfies Record<FoldBeat,Record<Lang,Talk>>;

export const ASHT_FOLD_WORDS={
  ru:{khurshed:'Хуршед',davlat:'Давлат',hero:'Курьер',tea:'Чаю?'},
  tg:{khurshed:'Хуршед',davlat:'Давлат',hero:'Қосид',tea:'Чой менӯшӣ?'},
  en:{khurshed:'Khurshed',davlat:'Davlat',hero:'Courier',tea:'Tea?'},
} as const;

export const ashtFoldLines=(beat:FoldBeat,lang:Lang):Talk=>SCRIPT[beat][lang];
