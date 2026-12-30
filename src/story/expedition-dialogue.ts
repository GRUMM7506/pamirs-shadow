import { continuityLines } from './expedition-conversation-memory';
import { atlas } from '../world/expedition-mode';
import type { SaveData } from '../game/save';
import { nasibaCall } from './varzob';
import { lineFour } from './line-four';
import { rafikRoom, type Talk } from '../game/lore';
import { UPPER_BEACON } from '../world/varzob-cliff';
import { FIFTH, FIFTH_TALK, fifthMeeting } from './expedition-rating';

type Row = [who: string, ru: string, tg: string, en: string];
export type ExpeditionConversation = { lines: Talk; key: string | null };
const blocks: Record<string, Row[]> = {
  hisorWatchWelcome: [
    ['guard','Стой. Кто идёт? Курьер с чароғом. Садись у самовара: на посту обещали смену к четвергу. К какому — в уставе не сказано.',
      'Ист. Кӣ меояд? Қосид бо чароғ. Назди самовор шин: гуфтаанд, ки посбон рӯзи панҷшанбе иваз мешавад. Кадомаш — дар ойиннома нест.',
      'Halt. Who goes there? A courier with a lamp. Sit by the samovar. The relief was promised for Thursday. The rules never said which one.'],
    ['guard','На верхней раме оставляют знаки смены. Ответ с Памира ищи в другом окне, у входа. Тёмное стекло не значит, что ответили.',
      'Дар чорчӯбаи боло нишони ивази навбат мемонанд. Ҷавоби Помирро дар равзанаи дигар, назди даромад, бубин. Шишаи торик маънои ҷавобро надорад.',
      'The upper frame is for watch notices. Look for Pamir’s reply in the other window, by the entrance. Dark glass doesn’t mean they answered.'],
  ],
  springWelcome: [
    ['chashma', 'Поставь чароғ на сухой камень. А сам садись ближе, у тебя руки ледяные.',
      'Чароғро рӯи санги хушк мон. Худат наздиктар шин, дастҳоят ях кардаанд.',
      'Set your lamp on the dry stone. Come closer, your hands are freezing.'],
    ['hero', 'Ты всегда тут сидишь?',
      'Ту ҳамеша ҳамин ҷо мешинӣ?',
      'Do you always sit here?'],
    ['chashma', 'Я Чашма. Я отсюда теку, но никуда не ухожу. Дай чароғ: я согрею его. Руки можешь согреть сам, в чаше.',
      'Ман Чашмаам. Аз ин ҷо ҷорӣ мешавам, вале намеравам. Чароғро деҳ, гарм кунам. Дастҳоятро худат дар ҳавз гарм кун.',
      'I’m Chashma. I flow from here, but I never leave. Let me warm up the lamp. You can warm your own hands in the pool.'],
    ['chashma', 'По скобам поднимешься к верхнему стоку, оттуда к линзе. Зажги фонарь, и на Перевале откроется короткая дорога к озеру.',
      'Бо чангакҳо ба новаи боло баро, аз он ҷо назди линза. Чароғро фурӯзон кун, то роҳи кӯтоҳи Ағба ба кӯл боз шавад.',
      'Those brackets lead up to the upper channel, then to the lens. Light the beacon and the shortcut from the Pass to the lake will open.'],
  ],
  springLit: [
    ['chashma', 'Я видела ответный огонь. На Перевале решётка уже открыта: к озеру теперь налево.',
      'Чароғи ҷавобро дидам. Панҷараи Ағба боз аст: ба кӯл акнун ба чап рав.',
      'I saw the answering light. The grille at the Pass is open: take the left path to the lake.'],
  ],
  springSong: [
    ['hero', 'Кто ещё ставил чароғ на этот камень?',
      'Боз кӣ чароғро рӯи ин санг мондааст?',
      'Who else set the lamp on this stone?'],
    ['chashma', 'Сафар. Приходил до рассвета, тёр ладони и всё говорил воде: «Завтра». Тогда он ещё был учеником Хуршеда из Хисора.',
      'Сафар. Пеш аз саҳар меомад, кафи дастонашро мемолид ва ба об мегуфт: «Фардо». Он вақт ҳанӯз шогирди Хуршеди Ҳисор буд.',
      'Safar. He came before dawn, rubbed his hands and told the water, “Tomorrow.” Back then he was still Khurshed of Hisor’s apprentice.'],
    ['chashma', 'Когда ставишь лампу на окно, она зовёт своих домой. Чтобы свет знал, кого звать, у него была песня. Одну строку я помню:',
      'Чароғро дар тиреза монӣ, азизонро ба хона мехонад. То рӯшноӣ бидонад киро бихонад, суруде буд. Як мисраъаш дар ёдам ҳаст:',
      'Leave a lamp in the window and it calls your loved ones home. There was a song so the light would know who to call. I remember one line:'],
    ['chashma', 'Неси огонь, как воду: не пролей.',
      'Оташро чун об бибар: нарезон.',
      'Carry fire like water: do not spill it.'],
    ['chashma', 'Другие строки у людей по дороге. Не выпрашивай. Посиди рядом — сами поделятся.',
      'Мисраъҳои дигар назди одамони сари роҳанд. Талаб накун. Наздашон шин — худашон мегӯянд.',
      'People along the road remember the other lines. Don’t ask for them. Sit with people and they’ll share.'],
  ],
  springQuiet: [
    ['chashma', 'Камень ещё тёплый. Можешь посидеть, если некуда спешить.',
      'Санг ҳанӯз гарм аст. Агар шитоб надорӣ, ҳамин ҷо шин.',
      'The stone’s still warm. Sit a while if you’re not in a hurry.'],
  ],
  kishlakEarly: [
    ['chopon', 'Не стой на ветру. Садись ближе к самовару, здесь камень тёплый.',
      'Дар бод наист. Назди самовор шин, санг ин ҷо гарм аст.',
      'Don’t stand in the wind. Sit by the samovar. The stone’s warm here.'],
    ['hero', 'Зачем вторая пиала? Вы кого-то ждёте?',
      'Пиалаи дуюм барои кист? Касеро интизоред?',
      'Who’s the second bowl for? Are you waiting for someone?'],
    ['chopon', 'Кто сверху спустится, тому и чай. Имени не спрашиваю, пока руки не согреет.',
      'Ҳар кӣ аз боло фарояд, чой аз они ӯст. То дастонаш гарм нашаванд, номашро намепурсам.',
      'Whoever comes down the slope. I don’t ask their name until their hands are warm.'],
  ],
  kishlakQuiet: [
    ['chopon', 'Долей себе. На холодной тропе чай вспомнишь раньше моего имени.',
      'Боз чой рез. Дар роҳи сард чойро пеш аз номи ман ба ёд меорӣ.',
      'Pour yourself some more. Out on that cold trail, you’ll remember the tea before you remember my name.'],
  ],
  kishlakLate: [
    ['chopon', 'Вот и пришёл человек для второй пиалы. Рафик всё сумку к себе прижимал, пока я ему чай не налил.',
      'Барои пиалаи дуюм ҳам касе омад. То чой нарехтам, Рафик халтаашро аз оғӯш раҳо накард.',
      'Someone finally came for that second bowl. Rafik hugged his bag till I poured him tea.'],
    ['hero', 'Он ещё здесь?',
      'Ӯ ҳоло ҳам ин ҷост?',
      'Is he still here?'],
    ['chopon', 'Спроси его сам. Он говорит быстрее, чем греется чай.',
      'Аз худаш пурс. Ӯ аз ҷӯшидани чой тезтар гап мезанад.',
      'Ask him yourself. He talks faster than the kettle boils.'],
  ],
  pier: [
    ['sitora','Ты зажёг фонарь? Дважды мигнула я. А потом под настилом кто-то постучал в ответ.','Чароғро ту фурӯзон кардӣ? Ду бор ман ишора кардам. Баъд аз зери пул касе тақ-тақ кард.','You lit the beacon? I flashed twice. Then someone knocked under the pier.'],
    ['hero','Кто ходил к катеру?','Кӣ ба назди қаиқ рафт?','Who went out to the boat?'],
    ['sitora','Манижа. Вывезла детей и пошла по тросу искать Саодат.',
      'Манижа. Кӯдаконро ба соҳил бурду қад-қади таноб ба ҷустуҷӯи Саодат рафт.',
      'Manizha. She took the children ashore, then followed the cable to look for Saodat.'],
    ['sitora','Спустись по сухим ступеням в Грот. По мосткам налево, в Пещеру пловца. Чаша на правой сухой полке. До неё нырять не нужно.',
      'Аз зинаҳои хушк ба Ғорча фаро. Аз болои тахтаҳо ба чап, ба Ғори шиновар рав. Коса рӯи рафи хушки рост аст. То он ҷо ғӯта задан лозим нест.',
      'Take the dry steps down to the Grotto. Follow the boards left into the Swimmer’s Cave. The bowl is on the dry ledge to the right. No need to dive yet.'],
  ],
  trapped: [
    ['m_lake','Слышал три удара? Это я ключом по борту. У меня под ногами вода. Ещё немного, и катер сорвётся с троса.','Се зарбаро шунидӣ? Ман бо калид кӯфтам. Об зери поям аст. Қаиқ аз таноб канда мешавад.','Heard three knocks? That was my wrench against the hull. The hold is filling. Soon the cable will snap.'],
    ['hero','Ты видела Манижу?','Манижаро дидӣ?','Did you see Manizha?'],
    ['m_lake','Она накинула трос и ушла к насосу на восток. С тех пор тишина. Запусти его и возвращайся. Я подниму её сумку из трюма.','Ӯ таноб басту ба сӯи насоси шарқӣ рафт. Насосро ба кор андоз ва баргард. Халтаашро аз анбор мегирам.','She tied the cable and went east to the pump. Nothing since. Start it and come back. I’ll fetch her bag from the hold.'],
  ],
  logbook: [
    ['m_lake','Вода ушла. Я выберусь по тросу. Вот что было в сумке.','Об рафт. Ман бо таноб мебароям. Ин дар халта буд.','The hold is dry. I can get out along the cable. Here’s what was in her bag.'],
    ['hero','Мой старый путевой лист. В графе «не найден» моё имя… а рядом её рукой — «дождалась».','Роҳхати кӯҳнаи ман. Номам дар сатри «ёфт нашуд» аст… Манижа навиштааст «интизор шудам».','My old route sheet. My name is under “not found”… and beside it she wrote “I waited for him.”'],
    ['m_lake','На обороте адрес. Лестница у старого дозора в Пенджикенте. Она знала, что ты придёшь.','Дар пушташ суроға аст. Зинаи дидбонгоҳи кӯҳнаи Панҷакент. Ӯ медонист, ки меоӣ.','There’s an address on the back. The old watch steps in Panjakent. She knew you’d come.'],
  ],
  safeBoat: [['m_lake','Лист держи под курткой. Чернила ещё сырые.','Варақро таги камзӯл нигоҳ дор. Рангаш ҳанӯз тар аст.','Keep the sheet inside your coat. The ink is still wet.']],
  safePier: [['sitora','Слышу, как Саодат тянет трос. Теперь можно убирать фонарь.','Мешунавам, ки Саодат танобро мекашад. Акнун чароғро гирифтан мумкин.','I hear Saodat hauling the cable. We can bring the lantern in now.']],
  'somon.tea': [
    ['hero', 'У вас там кто-то сидит?', 'Он ҷо касе нишастааст?', 'Is someone sitting there?'],
    ['bobo', 'Где?', 'Куҷо?', 'Where?'],
    [
      'hero',
      'Я просто хотел сумку поставить.',
      'Ман фақат сумкаро монданӣ будам.',
      'I just wanted to put my bag down.',
    ],
    [
      'bobo',
      'У меня за спиной поставь. Там свет загородишь.',
      'Паси ман мон. Он ҷо рӯшноиро мепӯшонӣ.',
      'Put it behind me. You will block the light there.',
    ],
  ],
  r_after: [
    [
      'rafik',
      'Змей рассыпался, а я всё пригибаюсь под проводами. В Депо осталось письмо для Бобо. Вот тебе адрес, до которого можно дойти.',
      'Аждаҳо пош хӯрд, вале ман ҳанӯз зери симҳо хам мешавам. Дар депо мактуби Бобо мондааст. Ана суроғае, ки ба он пиёда расидан мумкин.',
      'The serpent is gone, and I still duck under wires. There is a letter for Bobo in the depot. There is an address we can actually reach.',
    ],
    ['hero', 'Схожу посмотрю.', 'Рафта мебинам.', 'I will have a look.'],
  ],
  float: [
    ['hero','Насиба сказала, вы знаете Манижу.','Насиба гуфт, ки Манижаро мешиносед.','Nasiba said you knew Manizha.'],
    ['baliqchi','Она научила сына писать четвёрку. Теперь я её даже на воде узнаю. Если б только леску освободить…',
      'Ба писарам навиштани чорро ёд дод. Акнун онро ҳатто рӯи об мешиносам. Кош ресмонро озод мекардам…',
      'She taught my boy to write a four. I can spot it even on the water now. If only I could free that line…'],
    ['baliqchi','Видишь пустую удочку? Леску с неё сорвало. Теперь она тянется под самый водопад.',
      'Он асои холиро мебинӣ? Риштааш канда шуд. Ҳоло то таги шаршара рафтааст.',
      'See the bare rod? Its line got torn loose. It runs all the way under the falls now.'],
    ['hero','Там за камнями что-то синее.','Паси сангҳо чизи кабуд ҳаст.','Something blue behind those rocks.'],
    ['baliqchi','Поплавок сына. Он его из ручки моей зубной щётки выточил. Я ещё ворчал, что короткая стала.',
      'Шиновараки писарам. Аз дастаи чӯткаи дандонам сохта буд. Аз кӯтоҳ шуданаш шикоят мекардам.',
      'My son’s float. He carved it out of my toothbrush handle. I complained it was too short afterwards.'],
    ['baliqchi','Наверху за водопадом старая катушка. Стукни по ней, и леска отпустит.',
      'Болои шаршара ғалтаки кӯҳна ҳаст. Ба он бизан, ришта суст мешавад.',
      'There’s an old reel above the falls. Give it a knock and the line will come loose.'],
  ],
  returnedFloat: [
    ['hero','Ваш поплавок. Смотрите, на боку две четвёрки.',
      'Шиноваракатон. Дар паҳлӯяш ду рақами чор ҳаст.', 'Your float. Look, two fours on the side.'],
    ['baliqchi','У Манижи всегда хвостик длинный, видишь? Сын за ней повторял.',
      'Мебинӣ, Манижа думчаашро ҳамеша дароз мекашид. Писарам аз ӯ ёд гирифт.',
      'See that long tail? Manizha always drew it that way. My boy copied her.'],
    ['baliqchi','Он так автобус рисовал. Одна четвёрка туда, другая обратно.',
      'Автобусро ҳамин хел мекашид. Як чор барои рафтан, дигаре барои баргаштан.',
      'That’s how he drew the bus. One four going out, one coming back.'],
    ['baliqchi','Слышишь мотор? Успею на остановку. Подержи удочку. Только не вздумай клевать за меня.',
      'Моторро мешунавӣ? Ба истгоҳ мерасам. Асоро нигоҳ дор. Ба ҷойи ман моҳиро нагир!',
      'Hear that engine? I can make the stop. Hold this rod. Don’t go catching anything for me.'],
  ],
  quietBank: [
    ['baliqchi','Две четвёрки на воде. Вон как одна за другой качаются.',
      'Ду чор рӯи об. Бубин, чӣ хел меҷунбанд.', 'Two fours on the water. Look at them bobbing together.'],
  ],
  fare: [
    ['hero', 'Сафар, вы отсюда видите, кто садится у фонаря?',
      'Сафар, аз ин ҷо мебинед, ки назди чароғ кӣ савор мешавад?',
      'Safar, can you see who gets on at the lamp from here?'],
    ['bobo', 'По утрам стекло запотевает. Манижа всегда рисовала на нём окошко. Вот так, пальцем.',
      'Саҳар шиша буғ мегирад. Манижа ҳамеша бо ангушт рӯяш тирезача мекашид. Ана ҳамин тавр.',
      'The glass fogs up in the morning. Manizha used to draw a little window in it. Like this, with one finger.'],
    ['hero', 'Тогда я пиалу подвинул бы. Отсюда как раз видно дверь автобуса.',
      'Пас пиаларо каме меҷунбонам. Аз ин ҷо дари автобус намоён аст.',
      'Let me move the cup a little. I can see the bus door from here.'],
    ['bobo', 'Оставь. Она по этой синей каёмке и находила наше окно. Дай рукав, я тебе стекло протру.',
      'Бимон. Ӯ тирезаи моро аз ҳамин ҳошияи кабуд меёфт. Остинатро деҳ, шишаро пок кунам.',
      'Leave it. That blue rim was how she found our window. Lend me your sleeve. I’ll wipe the glass for you.'],
  ],
  sixth: [
    ['hero', 'Ну что, прочёл своё письмо?', 'Хуб, номаатро хондӣ?', 'Did you read your letter?'],
    ['rafik', 'Там рисунок. Я с сумкой у нашего подъезда. И подпись внизу — «Папа уже пришёл».',
      'Дар он расм аст. Ман бо халта дар назди даромадгоҳи мо. Дар поёнаш навиштаанд «Дада омад».',
      'It’s a drawing of me with my bag outside our building. Underneath it says “Dad’s home”.'],
    ['rafik', 'Я даже сумку не снял. Так и простоял на лестнице, пока свет не погас.',
      'Ҳатто халтаро нагирифтам. Дар зинаҳо то хомӯш шудани чароғ истодам.',
      'I never took my bag off. I just stood on the stairs until the light went out.'],
  ],
  waiting: [
    ['rafik', 'В доме напротив всё время придерживают дверь. Каждые пять минут оттуда выглядывают.',
      'Дари хонаи рӯ ба рӯро кушода нигоҳ медоранд. Ҳар панҷ дақиқа аз он ҷо менигаранд.',
      'They keep the door ajar across the yard. Every five minutes someone peeks out.'],
    ['hero', 'Не уходи далеко. Я верну их адрес на табло.',
      'Дур нарав. Суроғаашонро ба лавҳа бармегардонам.',
      'Stay nearby. I’ll get their address back on the board.'],
  ],
  delivered: [
    [
      'rafik',
      'Бобо получил письмо? Погоди, я галочку рядом с его именем поставлю. Вот это письмо точно дома.',
      'Бобо номаашро гирифт? Як лаҳза, назди номаш қайд кунам. Ин нома ба дасташ расид.',
      'Bobo got his letter? Hold on, let me tick his name. That one really made it home.',
    ],
    [
      'hero',
      'В этот раз адресат был рядом.',
      'Ин дафъа соҳибаш наздик буд.',
      'This time the recipient was nearby.',
    ],
  ],
  b_delivered: [
    [
      'bobo',
      'Письмо положил под блюдце. Так не забуду. Только бы теперь блюдце не переставить.',
      'Мактубро зери табақча мондам. Ҳамин тавр фаромӯш намекунам. Фақат акнун табақчаро ҷой иваз накунам.',
      'I put the letter under the saucer so I will remember. Now I must remember not to move the saucer.',
    ],
    [
      'hero',
      'Я распишусь только за доставку.',
      'Ман фақат барои расондан имзо мекунам.',
      'I am only signing for delivery.',
    ],
  ],
  r1: [
    [
      'rafik',
      'Коллега! Рафик. Четвёртая линия и тебе звонила? Я сперва решил: новый заказ. Только адреса никто не назвал.',
      'Ҳамкор! Рафик. Хати чорум ба ту ҳам занг зад? Аввал фикр кардам: фармоиши нав. Аммо касе суроғаро нагуфт.',
      'A colleague! Rafik. Did line four ring for you too? I thought it was a new delivery. Nobody gave an address.',
    ],
    [
      'hero',
      'Ставню заклинило. Я пообещал прийти, а связь оборвалась раньше, чем он назвал адрес. Кто сегодня дежурит?',
      'Дарича дармондааст. Ваъда додам, ки меоям. Пеш аз он ки суроғаашро гӯяд, алоқа канда шуд. Имрӯз кӣ навбатдор аст?',
      'His shutter’s stuck. I promised I’d come, but the line cut out before he gave me an address. Who’s on duty?',
    ],
    [
      'rafik',
      'Над Базаром знак ветра. Проверь его, а потом зайди в чайхану. Седа дежурит за ней. Я бы проводил, да у меня посылка пропала. Сейчас ещё раз сумку проверю.',
      'Болои Бозор нишони бод аст. Онро бин, баъд ба чойхона даро. Седа паси он навбатдор аст. Ҳамроҳ мерафтам, вале як бастаам гум шудааст. Халтаамро бори дигар мекобам.',
      'There is a wind sign above the bazaar. Check it, then stop at the teahouse. Seda is on duty behind it. I’d come with you, but a parcel’s gone missing. Let me check my bag one more time.',
    ],
  ],
  b1: [
    [
      'bobo',
      'Садись, сынок. По мокрым ступеням слышу: опять кто-то бежит на звонок.',
      'Шин, писарам. Аз зинаҳои тар мешунавам: боз касе сӯи занг медавад.',
      'Sit down, son. Those wet steps tell me someone is running to answer the bell again.',
    ],
    [
      'hero',
      'Четвёртая линия. Вы знаете, кто звонит?',
      'Хати чорум. Медонед, кӣ занг мезанад?',
      'Line four. Do you know who is calling?',
    ],
    [
      'bobo',
      'Сначала выпей. Ты весь мокрый. Крышку придержи, а то опять будет свистеть громче динамика терминала.',
      'Аввал бинӯш. Сар то поят тар аст. Сарпӯшро нигоҳ дор, вагарна боз аз баландгӯяки терминал баландтар ҳуштак мезанад.',
      'Have some tea first. You are soaked. Hold the lid, or it will whistle louder than the terminal speaker again.',
    ],
    [
      'bobo',
      'Седа за чайханой. Она по лампочкам на щите видит, из какого дома звонят. Беги, я подогрею.',
      'Седа паси чойхона аст. Аз чароғакҳои рӯи тахта мефаҳмад, ки аз кадом хона занг мезананд. Бидав, чойро гарм мекунам.',
      'Seda’s behind the teahouse. The lights on her board tell her which house called. Go. I’ll keep the tea hot.',
    ],
  ],
  called: [
    [
      'hero',
      'На линии ответили. Но по проводу до человека не дойти.',
      'Дар хат ҷавоб доданд. Аммо аз рӯи сим ба назди одам рафта намешавад.',
      'Someone answered the line. A wire will not take me to them.',
    ],
    [
      'rafik',
      'Тогда нужен настоящий порог. Ответь у терминала 04 под Коммутатором. И если услышишь стук, не записывай его в помехи.',
      'Пас остонаи ҳақиқӣ лозим. Назди терминали 04 зери коммутатор ҷавоб деҳ. Агар тақ-тақ шунавӣ, онро халал нанавис.',
      'Then you need a real doorstep. Answer at terminal 04 below the switchboard. If you hear knocking, do not file it as interference.',
    ],
  ],
  restored: [
    [
      'rafik',
      'Линия держится! Раньше я радовался, когда заказ исчезал с экрана. Теперь хочу знать, дошёл ли ответ.',
      'Хат кор мекунад! Пеш хурсанд мешудам, ки фармоиш аз экран гум шуд. Акнун донистан мехоҳам, ки ҷавоб расид ё не.',
      'The line holds! I used to be happy when an order vanished from the screen. Now I want to know whether the answer arrived.',
    ],
    [
      'rafik',
      'За окном ещё закрытая ставня. Линия починена, но человека пока никто не выслушал.',
      'Паси тиреза ҳанӯз дарича баста аст. Хат дуруст шуд, вале одамро ҳанӯз касе гӯш накардааст.',
      'There is still a closed shutter beyond the window. The line is repaired; the person has yet to be heard.',
    ],
  ],
  met: [
    [
      'rafik',
      'За ставней был человек? А мы всё: сбой, повторный вызов… Хорошо, что ты дошёл.',
      'Паси дарича одам буд? Мо бошем: хато, занги такрорӣ… Хуб шуд, ки рафтӣ.',
      'There was a person behind the shutter? We kept saying fault, repeat call… I am glad you went.',
    ],
    [
      'hero',
      'Теперь можно идти через Подземный переход к Площади.',
      'Акнун аз гузаргоҳи зеризаминӣ ба Майдон рафтан мумкин.',
      'Now I can take the underpass to the square.',
    ],
  ],
  tea_return: [
    [
      'hero',
      'Я выслушал человека за ставней.',
      'Одами паси даричаро гӯш кардам.',
      'I heard the person behind the shutter.',
    ],
    [
      'bobo',
      'Вот и хорошо. Чашку можно подогреть. А человека нельзя всю жизнь просить подождать ещё минуту.',
      'Хуб кардӣ. Пиёларо гарм кардан мумкин. Аммо аз одам тамоми умр боз як дақиқа интизор шуданро пурсидан намешавад.',
      'Good. A cup can be warmed again. You cannot ask someone to wait another minute all their life.',
    ],
    [
      'bobo',
      'Переход ведёт к Площади. Там вывески сплелись в змея. После вернись: хочу услышать, что под ними осталось.',
      'Гузаргоҳ ба Майдон мебарад. Он ҷо лавҳаҳо ба аждаҳо печидаанд. Баъд баргард: мехоҳам шунавам, зери онҳо чӣ мондааст.',
      'The underpass leads to the square. The signs have tangled into a serpent there. Come back afterwards: I want to hear what remains beneath them.',
    ],
  ],
  b2: [
    [
      'hero',
      'На стекле проступило имя. Манижа.',
      'Дар шиша ном намоён шуд. Манижа.',
      'A name appeared on the glass. Manizha.',
    ],
    [
      'bobo',
      'Не дай ему опять исчезнуть за вывеской. Имя надо вернуть людям, а не только прочесть самому.',
      'Нагузор боз паси лавҳа гум шавад. Номро ба одамон бояд баргардонд, на фақат худат хонд.',
      'Do not let it disappear behind a sign again. A name must be returned to people, not merely read.',
    ],
    [
      'bobo',
      'В Депо осталось письмо. Рафик просил передать, если кто пойдёт мимо. Я пока чай подогрею.',
      'Дар депо мактуб мондааст. Рафик гуфт, агар касе аз он ҷо гузарад, расонад. Ман то он вақт чойро гарм мекунам.',
      'There is a letter left in the depot. Rafik asked anyone passing to bring it. I will warm the tea meanwhile.',
    ],
  ],
  q_letters: [
    [
      'rafik',
      'Есть ещё работа. Восемь писем разлетелись из моей сумки. На каждом имя. Не хочу снова назвать это потерей сигнала.',
      'Боз кор ҳаст. Ҳашт мактуб аз сумкаам пароканда шуд. Дар ҳар кадом ном ҳаст. Намехоҳам боз инро гумшавии сигнал номам.',
      'There is more work. Eight letters scattered from my bag. Each has a name. I do not want to call that a lost signal again.',
    ],
    [
      'rafik',
      'Один конверт кондуктор видел в Депо. Для Бобо Сафара. Если пойдёшь туда, загляни в почтовые ящики над путями.',
      'Кондуктор дар депо як лифофа дидааст. Барои Бобои Сафар. Агар он ҷо равӣ, қуттиҳои почтаро болои роҳ бин.',
      'The conductor saw one envelope in the depot. For Bobo Safar. If you go there, check the mailboxes above the tracks.',
    ],
  ],
  q_let_bobo: [
    [
      'hero',
      'Письмо из Депо. Вам, по имени.',
      'Мактуб аз депо. Ба шумо, бо номатон.',
      'A letter from the depot. Addressed to you by name.',
    ],
    [
      'bobo',
      '«Счёт за воду на самовар. За сорок лет. Просим погасить до четверга». Даже они дождались ответа.',
      '«Ҳисоби оби самовар. Барои чил сол. Лутфан то панҷшанбе пардохт кунед». Ҳатто онҳо ҷавобро интизор шуданд.',
      '“Water bill for the samovar. Forty years. Please settle by Thursday.” Even they waited for an answer.',
    ],
    [
      'bobo',
      'Не передавай, что меня нет. Я сам схожу. Чай был общий, а подпись нужна моя.',
      'Нагӯ, ки ман нестам. Худам меравам. Чой умумӣ буд, аммо имзои ман лозим.',
      'Do not tell them I am out. I will go myself. Everyone shared the tea, but the signature must be mine.',
    ],
  ],
};

function lines(key: string, lang: string): Talk {
  const column = lang === 'tg' ? 2 : lang === 'en' ? 3 : 1;
  return blocks[key]!.map((row) => [row[0], row[column]]);
}

/** Pure selection: reading a marker must never consume a conversation or reward. */
export function expeditionConversation(s: SaveData, id: string, lang = 'ru', room?: string): ExpeditionConversation | null {
  if (!atlas && id === 'guard' && room === 'h_gate' && !s.flags['talk:g1'] && !s.ending)
    return { lines:lines('hisorWatchWelcome',lang),key:'talk:g1' };
  if (id === 'chashma' && room === 'v_spring') {
    if (!s.flags['talk:c1']) {
      const welcome = lines('springWelcome', lang);
      if (s.flags[UPPER_BEACON]) welcome.splice(-1, 1, ...lines('springLit', lang));
      return { lines: welcome, key: 'talk:c1' };
    }
    // Old progress may have opened c2 without finishing the song dialogue.
    if (!s.flags['talk:c2'] || !s.flags['song:water']) return { lines: lines('springSong', lang), key: 'talk:c2' };
    return { lines: lines('springQuiet', lang), key: null };
  }
  if (id === 'chopon' && room === 'p_kishlak') {
    const late = !!s.flags['boss:dark'] || s.bosses.includes('dark');
    if (!late) {
      const key = 'talk:expedition:kishlakEarly';
      return s.flags[key] ? { lines: lines('kishlakQuiet', lang), key: null } : { lines: lines('kishlakEarly', lang), key };
    }
    // The late visit retains h1 so the existing wind-song prerequisites still work.
    if (!s.flags['talk:h1'] && !s.flags['talk:r5'] && rafikRoom(s) === room) {
      return { lines: lines('kishlakLate', lang), key: 'talk:h1' };
    }
  }
  if (id === 'sitora' || id === 'm_lake') {
    const f=s.flags, safe=(f.l_boat_log??0)>0;
    const block = id === 'sitora' ? (safe ? 'safePier' : 'pier')
      : safe ? 'safeBoat' : (f.l_hold_drained??0)>0 ? 'logbook' : 'trapped';
    const key = 'talk:expedition:' + block, spoken=lines(block,lang);
    if(block==='pier'){
      if(!(f.l_lantern_lit>0)) spoken[0]=continuityLines('pierCold',lang)[0]!;
      if(f.v_float_delivered>0)spoken[1]=continuityLines('pierFloat',lang)[0]!;
      else if(f.v_road_done>0)spoken[1]=continuityLines('pierBus',lang)[0]!;
      const onward=f.l_hold_drained>0?'pierPump':f.l_guide_done>0?'pierBell':s.abilities.includes('swim')?'pierSwim':null;
      if(onward)spoken[3]=continuityLines(onward,lang)[0]!;
    }
    if(block==='trapped'&&!(f.v_road_done>0||f.v_float_delivered>0||f['talk:expedition:pier']>0))
      spoken.splice(1,2,...continuityLines('boatUnknown',lang));
    return { lines: spoken, key: f[key] ? null : key };
  }
  // Winning on the bridge is possible before returning the blue float.
  // Keep that branch available until the shard has actually been handed over.
  if (id === 'baliqchi' && (!s.flags['boss:dev'] || !s.flags.v_float_delivered)) {
    const block = s.flags.v_float_delivered ? 'quietBank' : s.flags.v_float_line ? 'returnedFloat' : 'float';
    const key = 'talk:expedition:' + block, spoken=lines(block,lang);
    if(!atlas&&room==='l_pier'){
      if(block==='float')return {lines:[...continuityLines('floatAtPier',lang),spoken.at(-1)!],key:s.flags[key]?null:key};
      if(block==='returnedFloat')spoken.splice(-1,1,...continuityLines('returnAtPier',lang));
    } else if(block==='float'&&!(s.flags.v_road_done>0))
      spoken.splice(0,2,...continuityLines('floatUnknown',lang));
    return { lines: spoken, key: s.flags[key] ? null : key };
  }
  if (id !== 'rafik' && id !== 'bobo') return null;
  const f = s.flags;
  // Одна встреча после поправки; прочитанная, она уступает прежним разговорам в любой главе.
  if (id === 'rafik' && !atlas && (room!=null&&room===rafikRoom(s)) && f[FIFTH.quest] === 2 && f.c_house_lit && !f[FIFTH_TALK])
    return { lines: fifthMeeting(lang), key: FIFTH_TALK };
  if (
    id === 'bobo' &&
    !f['boss:dev'] &&
    f['talk:b1'] &&
    !f['talk:somon.tea'] &&
    !f['boss:serpent'] &&
    !f.c_caller_met &&
    !f['talk:q_let_bobo']
  ) {
    return { lines: lines('somon.tea', lang), key: 'talk:somon.tea' };
  }
  // The Somon exchange is still available on return from the mountains.
  // pickTalk keeps the original confession and song rewards ahead of this one.
  if (id === 'bobo' && (room == null || room === 'c_teahouse') && f['talk:line4:firstBus']) {
    const key = 'talk:expedition:fare';
    return { lines: lines('fare', lang), key: f[key] ? null : key };
  }
  // Later mountain conversations retain their authored quest and song progression.
  if (f['boss:dev']) return null;
  const block =
    id === 'bobo'
      ? f['talk:q_let_bobo']
        ? 'b_delivered'
        : f['boss:serpent']
          ? 'b2'
          : f.c_caller_met
            ? 'tea_return'
            : 'b1'
      : f.c_house_lit ? 'sixth'
      : f.c_rating_start ? 'waiting'
      : f['talk:q_let_bobo']
        ? 'delivered'
        : f['boss:serpent']
          ? 'r_after'
          : f.c_caller_met
            ? 'met'
            : f.c_dispatch_done
              ? 'restored'
              : f.c_dispatch_called
                ? 'called'
                : 'r1';
  // The original introduction key unlocks the existing letters quest.
  const key =
    block === 'r1' || block === 'b1' || block === 'b2' ? 'talk:' + block : 'talk:expedition:' + block;
  return { lines: lines(block, lang), key: f[key] ? null : key };
}

/** Quest IDs and gifts remain owned by the existing quest implementation. */
export function expeditionQuestLines(key: string, lang = 'ru'): Talk | null {
  return key === 'q_letters' || key === 'q_let_bobo' ? lines(key, lang) : null;
}

// A journal entry must come from a conversation the player actually opened.
// Reading another language resolves the same exchange without advancing it.
const heard: Record<string, [string, string][]> = {
  baliqchi: [
    ['talk:expedition:quietBank', 'quietBank'],
    ['talk:expedition:returnedFloat', 'returnedFloat'],
    ['talk:expedition:float', 'float'],
  ],
  rafik: [
    ['talk:expedition:sixth', 'sixth'],
    ['talk:expedition:waiting', 'waiting'],
    ['talk:expedition:delivered', 'delivered'],
    ['talk:expedition:r_after', 'r_after'],
    ['talk:expedition:met', 'met'],
    ['talk:expedition:restored', 'restored'],
    ['talk:expedition:called', 'called'],
    ['talk:q_letters', 'q_letters'],
    ['talk:r1', 'r1'],
  ],
  bobo: [
    ['talk:expedition:fare', 'fare'],
    ['talk:expedition:b_delivered', 'b_delivered'],
    ['talk:q_let_bobo', 'q_let_bobo'],
    ['talk:b2', 'b2'],
    ['talk:expedition:tea_return', 'tea_return'],
    ['talk:somon.tea', 'somon.tea'],
    ['talk:b1', 'b1'],
  ],
};
export function cityQuote(s: SaveData, id: string, lang: string): string {
  const f = s.flags;
  if (id === 'nasiba' && f.v_road_brief) {
    const state = { ...s, flags: { ...f, v_road_brief: 0, v_road_signal: f.v_road_done, v_road_done: 0 } };
    return nasibaCall(state, lang).at(-1)?.text ?? '';
  }
  if (id === 'seda') {
    const stage =
      (['firstBus', 'printed', 'walk', 'square', 'safe', 'held'] as const).find((k) => f['talk:line4:' + k]) ??
      (f.c_dispatch_done
        ? 'window'
        : f['talk:line4:pickedUp']
          ? 'pickedUp'
          : f['talk:line4:desk']
            ? 'desk'
            : null);
    return stage
      ? (lineFour(stage, lang)
          .filter((row) => row.who === id)
          .at(-1)?.text ?? '')
      : '';
  }
  if (id === 'signmaker') {
    if (!f.c_caller_shutter && !f.c_caller_met) return '';
    return lineFour(f.c_caller_met ? 'booth' : 'tap', lang).find((row) => row.who === id)?.text ?? '';
  }
  const block = heard[id]?.find(([flag]) => f[flag])?.[1];
  // The float can be handed over at either of Hamid’s two stops. Quote the
  // line he says at both, not the old promise to board a bus back in Varzob.
  if(id==='bobo'&&block==='fare')return continuityLines('fareMemory',lang)[1]![1];
  if(id==='baliqchi'&&block==='returnedFloat')return lines(block,lang)[1]![1];
  return block
    ? (lines(block, lang)
        .filter(([who]) => who === id)
        .at(-1)?.[1] ?? '')
    : '';
}
