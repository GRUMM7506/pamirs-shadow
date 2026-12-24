import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {satchelFreed} from './expedition-satchel';
import {hornCalled} from './expedition-horn';

export const TEA_SERVED='a_tea_served';
export const TEA_COOL_TICKS=120;
export function teaServed(s:Pick<SaveData,'flags'>):boolean{return s.flags[TEA_SERVED]===1;}
export function teaStoryKnown(s:Pick<SaveData,'flags'>):boolean{return satchelFreed(s)&&hornCalled(s);}

export const TEA_WORDS={
  ru:{take:'Взять горячую пиалу',place:'Поставить на ветер',wait:'Подождать, пока уйдёт пар',retrieve:'Взять остывшую пиалу',
    serve:'Подать чай',talk:'Поговорить с пастухом',hot:'Пиала горячая. Пар у края карниза относит в сторону.',
    cooling:'Поставлю её здесь, на ветру.',ready:'Пар ушёл. Можно нести старшему.',
    notReady:'Ещё горячая. Пусть постоит.',refuse:'Старик улыбается: «Не спеши. Подай, когда остынет».',
    empty:'Старик кивает на пиалу: «Чай стынет быстрее на ветру».',
    thanks:'«Спасибо. Давно никто не ждал, пока мой чай остынет».',
    memory:'«Синий шов — мамин. Три ленты: мать Марджона, я — Бахром, сын Навруз. Так я помню дом».',
    read:'«Храни имена. Я на лентах их помню, а ты запомни мои слова».'},
  tg:{take:'Пиёлаи гармро гирифтан',place:'Ба ҷои шамолдор гузоштан',wait:'То рафтани буғ интизор шудан',retrieve:'Пиёлаи хунукшударо гирифтан',
    serve:'Чой додан',talk:'Бо чӯпон суҳбат кардан',hot:'Пиёла гарм аст. Шамол дар лаби ҷарӣ буғро ба як тараф мебарад.',
    cooling:'Пиёларо дар ҳамин ҷои шамолдор мегузорам.',ready:'Буғ рафт. Метавон ба мӯйсафед бурд.',
    notReady:'Ҳанӯз гарм аст. Бигзор истад.',refuse:'Мӯйсафед табассум мекунад: «Шитоб накун. Вақте хунук шуд, биёр».',
    empty:'Мӯйсафед ба пиёла ишора мекунад: «Дар шамол чой зудтар хунук мешавад».',
    thanks:'«Раҳмат. Кайҳо боз касе мунтазири хунук шудани чоям нашуда буд».',
    memory:'«Дарзи кабуд аз модарам аст. Се лента: модарам Марҷона, ман — Баҳром, писарам Наврӯз. Ҳамин тавр хонаро ба ёд меорам».',
    read:'«Номҳоро дар ёд дор. Ман онҳоро бо лентаҳо ба ёд меорам, ту суханонамро дар хотир гир».'},
  en:{take:'Take the hot bowl',place:'Set it in the wind',wait:'Wait for the steam to clear',retrieve:'Pick up the cooled bowl',
    serve:'Serve the tea',talk:'Talk to the shepherd',hot:'The bowl is hot. At the edge of the ledge the wind carries the steam away.',
    cooling:'I will leave it here in the wind.',ready:'The steam is gone. I can bring it to the elder.',
    notReady:'Still hot. Let it sit.',refuse:'The old man smiles: No rush. Bring it once it cools.',
    empty:'The old man nods towards the bowl: Tea cools faster in the wind.',
    thanks:'Thank you. Nobody has waited for my tea to cool in a long time.',
    memory:'Mother sewed the blue stitch. Three ribbons: Mother Marjona, me — Bahrom, my son Navruz. They remind me of home.',
    read:'Keep the names. The ribbons remind me; remember my words.'},
} as const satisfies Readonly<Record<Lang,Record<'take'|'place'|'wait'|'retrieve'|'serve'|'talk'|'hot'|'cooling'|'ready'|'notReady'|'refuse'|'empty'|'thanks'|'memory'|'read',string>>>;
