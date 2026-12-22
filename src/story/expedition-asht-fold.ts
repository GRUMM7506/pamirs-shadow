import type {Talk} from '../game/lore';
export {ashtFoldKhurshedWon as ashtKhurshedWon} from '../world/asht-fold-route';
import type {Lang} from '../game/settings';

export const ASHT_KHURSHED_FLAG='boss:khurshed';
export const ASHT_BROTHER_INVITED='asht_brother_invited';
export const ASHT_BROTHER_ANSWERED='asht_brother_answered';
export const ASHT_BROTHER_INVITE_TALK='talk:kh_open_door';
export const ASHT_BROTHER_REPLY_TALK='talk:davlat_open_door';

export type FoldBeat='tea'|'acknowledge'|'namesake'|'invite'|'reply'|'quiet';
const SCRIPT={
  tea:{
    ru:[['khurshed','Садись. Я чай налил ещё до боя. Не думал, что остыть успеет.'],['hero','Я не за барашками. Я с лампой.'],['khurshed','Хуршед я. Не тот, что в крепости. Нас обоих назвали в честь деда. Ты пей, пока совсем не остыл.']],
    tg:[['khurshed','Шин. Чойро пеш аз ҷанг рехта будам. Гумон намекардам сард шавад.'],['hero','Ман барои барраҳо наомадаам. Чароғ овардам.'],['khurshed','Ман Хуршедам. На он Хуршеди қалъа. Номи бобоямонро ба ҳар ду додаанд. Нӯш, ки тамоман сард нашавад.']],
    en:[['khurshed','Sit. I poured the tea before we fought. I did not think it would get cold.'],['hero','I did not come for the lambs. I brought a lamp.'],['khurshed','I am Khurshed, not the one in the fortress. We were both named for our grandfather. Drink before the tea goes cold.']],
  },
  acknowledge:{
    ru:[['khurshed','Я как-то нашёл на солончаке осколок сердца. Оставил за камнем. Ты честно дрался. Больно, но честно.'],['khurshed','А Умедова ягнёнка я не крал. Сам пришёл на запах сена.']],
    tg:[['khurshed','Боре аз шӯразор пораи дил ёфтам. Паси санг мондам. Ту ҳалол ҷангидӣ. Дард кард, вале ҳалол буд.'],['khurshed','Барраи Умедро ҳам надуздидам. Худаш аз бӯйи хасбеда омад.']],
    en:[['khurshed','I once found a heart shard on the salt flats. I left it behind the stone. You fought fair. It hurt, but it was fair.'],['khurshed','And I did not steal that lamb. It came on its own, following the smell of hay.']],
  },
  namesake:{
    ru:[['khurshed','Говорят, тёзка мой в крепости наконец отстоял своё. Сорок лет на ногах.'],['khurshed','Я бы на третий день сдался: барашки бы хватились. Хорошо, когда тебя есть кому хватиться.']],
    tg:[['khurshed','Мегӯянд, ҳамноми ман дар қалъа навбаташро тамом кардааст. Чиҳил сол рост истод.'],['khurshed','Ман рӯзи сеюм таслим мешудам: барраҳо маро мекофтанд. Хуб аст, ки касе туро ёд мекунад.']],
    en:[['khurshed','They say my namesake at the fortress finally finished his watch. Forty years on his feet.'],['khurshed','I would have given up on the third day. The lambs would come looking. It is good to have someone miss you.']],
  },
  invite:{
    ru:[['khurshed','Умед сам рассказал про кран. Говорит, теперь хочет научиться чинить его вместе с мамой.'],['khurshed','Давлат отдал моего лучшего барана по дедову уговору. Я сказал: придёшь без барана, дверь не открою. Двадцать лет не открывал.'],['hero','Он, наверное, всё ещё помнит.'],['khurshed','Если будешь в Мургабе, скажи Давлату: до первого снега дверь не запираю. Пусть барана не тащит. Пусть тёплую куртку захватит.']],
    tg:[['khurshed','Умед худаш дар бораи ҷумак гуфт. Акнун мехоҳад бо модараш таъмир карданро ёд гирад.'],['khurshed','Давлат беҳтарин қӯчқори маро аз рӯйи аҳди бобо дод. Гуфтам, бе қӯчқор биёӣ, дарро намекушоям. Бист сол накушодам.'],['hero','Шояд ҳанӯз дар ёдаш бошад.'],['khurshed','Агар ба Мурғоб равӣ, ба Давлат бигӯ: то барфи аввал дарро қулф намекунам. Қӯчқор наорад. Камзӯли гарм гирад.']],
    en:[['khurshed','Umed told me about the tap himself. Now he wants his mum to teach him how to mend it.'],['khurshed','Davlat gave away my best ram to keep the bargain Grandfather made. I said if he came without it, I would shut the door. I have kept it shut for twenty years.'],['hero','He probably still remembers.'],['khurshed','If you go to Murghab, tell Davlat my door stays unlocked until the first snow. No ram. Tell him to bring a warm coat.']],
  },
  reply:{
    ru:[['hero','Хуршед просил передать: до первого снега дверь не запрёт. Даже если ты придёшь без барана.'],['chopon','Я двадцать лет откладывал. Сначала стадо маленькое, потом дорога долгая. А правда в том, что я его барана отдал за свою отару.'],['hero','Он про барана не спрашивал. Сказал принести тёплую куртку.'],['chopon','Я её ещё тогда сложил. Достану. На этот раз хорошей погоды ждать не стану.']],
    tg:[['hero','Хуршед гуфт, то барфи аввал дарро қулф намекунад. Ҳатто агар бе қӯчқор биёӣ.'],['chopon','Бист сол ба таъхир андохтам. Аввал рама хурд, баъд роҳ дур. Росташ, қӯчқори ӯро барои рамаи худам додам.'],['hero','Ӯ қӯчқор напурсид. Гуфт камзӯли гарм биёр.'],['chopon','Камзӯлро ҳамон вақт қат карда будам. Мегирам. Ин дафъа ҳавои хубро интизор намешавам.']],
    en:[['hero','Khurshed says his door stays unlocked until the first snow. Even if you come without the ram.'],['chopon','I put it off for twenty years. First my flock was small, then the way was long. The truth is, I gave away his ram to save my own flock.'],['hero','He did not ask for the ram. He said to bring a warm coat.'],['chopon','I folded that coat back then. I will get it out. This time I will not wait for good weather.']],
  },
  quiet:{
    ru:[['khurshed','Вторая пиала чистая. Я её теперь всегда на стол ставлю.']],
    tg:[['khurshed','Пиёлаи дуюм тоза аст. Акнун онро ҳамеша рӯйи дастархон мегузорам.']],
    en:[['khurshed','The second cup is clean. I always put it on the table now.']],
  },
} satisfies Record<FoldBeat,Record<Lang,Talk>>;

export const ASHT_FOLD_WORDS={
  ru:{khurshed:'Хуршед',davlat:'Давлат',hero:'Курьер',tea:'Чаю?'},
  tg:{khurshed:'Хуршед',davlat:'Давлат',hero:'Қосид',tea:'Чой менӯшӣ?'},
  en:{khurshed:'Khurshed',davlat:'Davlat',hero:'Courier',tea:'Tea?'},
} as const;

export const ashtFoldLines=(beat:FoldBeat,lang:Lang):Talk=>SCRIPT[beat][lang];
