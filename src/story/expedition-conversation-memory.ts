/** The listener only knows what they have seen/heard. These are words, never progression. */
import { HISOR_GUARDIANS, type SaveData } from '../game/save';
import type { Talk } from '../game/lore';

type Row = readonly [speaker: string, ru: string, tg: string, en: string];
const rows = {
  pierCold: [
    ['sitora','Тише. Слышишь? Под настилом стучат.','Ором. Мешунавӣ? Аз зери тахтаҳо садои тақ-тақ меояд.','Quiet. Hear that knocking under the boards?'],
  ],
  pierFloat: [
    ['hero','Сын Ҳамида нарисовал на поплавке две четвёрки. Его Манижа научила. Она была здесь?','Писари Ҳамид дар шиноварак дуто чор кашидааст. Инро аз Манижа ёд гирифтааст. Вай ин ҷо буд?','Hamid’s boy drew two fours on his float. Manizha taught him. Has she been here?'],
  ],
  pierBus: [
    ['hero','Насиба помнит, как Манижа рисовала четвёрку на стекле автобуса. Вы её здесь видели?','Насиба дар ёд дорад, ки Манижа рӯи шишаи автобус чор мекашид. Шумо ӯро ин ҷо дидед?','Nasiba remembers Manizha painting the four on her bus window. Have you seen her here?'],
  ],
  pierSwim: [
    ['sitora','Умеешь нырять? Тогда слушай: из Пещеры пловца держись влево, к Бухте. Колокол там слышно даже под водой.','Ғӯта зада метавонӣ? Пас гӯш кун: аз Ғори шиновар ба чап, ба Халиҷ рав. Зангро ҳатто зери об мешунавӣ.','You can dive? Then listen. Go left from the Swimmer’s Cave to the cove. You can hear the bell even underwater.'],
  ],
  pierBell: [
    ['sitora','Я слышала колокол. Нижний люк в Пещере пловца открыт. Оттуда по тросу доберёшься до катера.','Садои зангро шунидам. Даричаи поёни Ғори шиновар боз аст. Аз он ҷо қад-қади таноб то қаиқ мерасӣ.','I heard the bell. The lower hatch in the Swimmer’s Cave is open. Follow the cable from there to the boat.'],
  ],
  pierPump: [
    ['sitora','Насос заработал, слышишь? Сходи к Саодат в рубку. С берега мне её не видать.','Мешунавӣ? Насос ба кор даромад. Ба назди Саодат, ба рубка рав. Аз соҳил ӯро намебинам.','Hear the pump? Go and see Saodat in the cabin. I can’t see her from shore.'],
  ],
  boatUnknown: [
    ['hero','Кто закрепил трос?','Танобро кӣ баст?','Who tied the cable?'],
    ['m_lake','Манижа. Закрепила трос и ушла к насосу на восток. Если откачаешь воду, я достану её сумку из трюма.','Манижа. Танобро басту ба назди насоси шарқӣ рафт. Агар обро кашӣ, халтаашро аз анбор мегирам.','Manizha. She tied it off and went east to the pump. Get the water out and I can fetch her bag from the hold.'],
  ],
  floatUnknown: [
    ['hero','Помочь с удочкой?','Бо асои моҳигирӣ ёрӣ диҳам?','Need a hand with that rod?'],
    ['baliqchi','Поплавок моего сына. Манижа учила его писать четвёрку. Теперь я эту четвёрку даже на воде узнаю.','Шиновараки писарам. Манижа ба ӯ навиштани чорро ёд дод. Акнун он чорро ҳатто рӯи об мешиносам.','My boy’s float. Manizha taught him to write a four. I’d know that four anywhere, even out on the water.'],
  ],
  floatAtPier: [
    ['baliqchi','Молоток не потерял, а вот снасть в Варзобе оставил. Сын поплавок из моей зубной щётки выточил. Теперь он под водопадом застрял.','Гурзро гум накардам, вале асбоби моҳигириам дар Варзоб монд. Писарам аз дастаи чӯткаи дандонам шиноварак сохта буд. Ҳоло он таги шаршара дармондааст.','Brought my hammer; left my fishing line in Varzob. My boy made its float out of my toothbrush handle. Now it’s caught under the falls.'],
    ['hero','Если буду там, как его снять?','Агар ба он ҷо равам, чӣ хел онро гирам?','If I go back, how do I get it loose?'],
    ['baliqchi','А меня найдёшь здесь: пирс пока держится на слове Бибигул.','Маро ҳамин ҷо меёбӣ: ин бандар ҳоло бо дуои Бибигул истодааст.','You’ll find me here; Bibigul’s word is about all that holds this pier up.'],
  ],
  returnAtPier: [
    ['baliqchi','Спрячу поплавок в карман, пока доски меняю. Вечером сын заберёт. А я ему покажу, какую длинную щётку теперь купил.','То тахтаҳоро иваз кунам, шиноваракро дар ҷайб мемонам. Бегоҳ писарам мегирад. Нишонаш медиҳам, ки ин дафъа чӣ хел чӯткаи дароз харидам.','I’ll keep it in my pocket till I’m done with these boards. My boy can collect it tonight. Wait till he sees the length of my new toothbrush.'],
  ],
  f2: [
    ['baliqchi','Когда мост стих, я сначала услышал реку. Потом подумал: что же я Бибигул скажу, когда увижу? Столько лет ссылался на Дева.','Вақте пул ором шуд, аввал садои дарёро шунидам. Баъд фикр кардам: Бибигулро бинам, чӣ мегӯям? Ин ҳама сол Девро баҳона мекардам.','When the bridge fell quiet, the first thing I heard was the river. Then I thought: what do I say when I see Bibigul? All those years I blamed the Dev.'],
    ['baliqchi','Держи, это тебе за дорогу. Рыбой не плачу, она сегодня занята.','Бигир, ин барои роҳат. Бо моҳӣ ҳисоб намекунам, имрӯз кораш бисёр аст.','Here, a little for the road. I’m not paying you in fish. The fish are busy today.'],
  ],
  f3: [
    ['baliqchi','Я из Варзоба. Всё обещал тётке приехать. Теперь и мост свободен, и озеро стихло. Больше не отвертишься.','Ман аз Варзобам. Ба холаам ҳамеша ваъдаи омадан медодам. Ҳоло ҳам пул озод шуд, ҳам кӯл ором гирифт. Дигар баҳона надорам.','I’m from Varzob. Kept promising my aunt a visit. Well, the bridge is clear and the lake’s quiet. No excuses left.'],
    ['baliqchi','А Бибигул с порога: «Пирс сам себя не починит». Ни «здравствуй», ни «похудел». Сразу молоток.','Бибигул аз остона гуфт: «Бандар худашро таъмир намекунад». На салом, на «лоғар шудаӣ». Рост ба дастам гурз дод.','First thing Bibigul said: “This pier won’t mend itself.” No hello, no “you’ve lost weight.” Straight to the hammer.'],
    ['baliqchi','Вот и моя очередь тебе помочь. На, возьми немного на дорогу.','Ҳоло навбати ман аст, ки ба ту ёрӣ диҳам. Ана, барои роҳат бигир.','My turn to lend you a hand. Here, take a little for the road.'],
  ],
  fareMemory: [
    ['hero','Что вы видели из окна «Сомона», когда автобус останавливался у фонаря?','Аз тирезаи «Сомон» ҳангоми назди чароғ истодани автобус чиро медидед?','What could you see from Somon’s window when the bus stopped at the lamp?'],
    ['bobo','Манижа рисовала окошко на запотевшем стекле. Она узнавала наше окно из автобуса по синей каёмке пиалы.','Манижа рӯи шишаи буғгирифта тирезача мекашид. Аз автобус тирезаи моро аз рӯи ҳошияи кабуди пиёла мешинохт.','Manizha drew a little window on the misted glass. From the bus she knew our window by the blue rim of the tea bowl.'],
    ['hero','Значит, это была её остановка. Спасибо, что вспомнили.','Пас ин истгоҳи ӯ будааст. Раҳмат, ки ба ёд овардед.','So that really was her stop. Thank you for remembering.'],
  ],
  lettersLate: [
    ['rafik','Конверт Сафара уже дошёл. Спасибо, что не побоялся идти по имени. Осталось найти остальные письма и вручить их адресатам.','Номаи Сафар расид. Раҳмат, ки аз рӯи ном касро ёфтӣ. Акнун номаҳои боқимондаро ёфта ба соҳибонашон расон.','Safar’s envelope made it. Thank you for following a name. Find the remaining letters and put them in the right hands.'],
  ],
  lettersCarried: [
    ['rafik','Конверт Сафара уже у тебя. Найди его самого, а не почтовые ящики. Остальные письма тоже ждут адресатов.','Лифофаи Сафар аллакай назди туст. Худи Сафарро ёб, на қуттии почтаро. Номаҳои дигар ҳам соҳибонашонро интизоранд.','You already have Safar’s envelope. Find Safar himself, not the mailboxes. The other letters have people waiting for them too.'],
  ],
  fireSong: [
    ['sogdian','Вахшувар пел эту песню над каждой лампой. Я запомнил строку из жадности: думал, продам.','Вахшувар ин сурудро назди ҳар чароғ мехонд. Як мисраъро аз рӯи тамаъ ёд гирифтам: гумон кардам, мефурӯшам.','Vakhshuvar sang it over every lamp. I kept one line out of greed; thought I might sell it.'],
    ['sogdian','Кто свет зажёг, тот за него в ответе.','Ҳар кӣ чароғ афрӯхт, ҷавобгӯи он аст.','Whoever lights a flame must answer for its light.'],
    ['sogdian','Никто не купил. Бери даром.','Касе нахарид. Муфт бигир.','Nobody bought it. Take it freely.'],
  ],
  windSong: [
    ['chopon','Овцам пою, чтоб не разбегались. Им интересно, чем песня кончится.','Ба гӯсфандон суруд мехонам, то пароканда нашаванд. Мехоҳанд донанд, суруд чӣ хел тамом мешавад.','I sing to keep the sheep together. They want to hear how a song ends.'],
    ['chopon','Иди на ветер, если ночь длинна.','Агар шаб дароз бошад, ба пешвози бод рав.','Walk into the wind when the night runs long.'],
    ['chopon','Дед учил. Я думал, про перегон. Теперь гляжу на тебя: нет, не про перегон.','Бобоям ёд дода буд. Гумон мекардам, сухан аз кӯчондани рама аст. Ба ту нигариста, мефаҳмам, ки не.','My grandfather taught me that. I thought it was about moving the flock. Looking at you, I don’t think so now.'],
  ],
  starsSong: [
    ['astronom','Отец пел над телескопом, когда думал, что я сплю.','Падарам назди дурбин суруд мехонд, вақте гумон мекард, ки ман хобам.','My father sang over the telescope when he thought I was asleep.'],
    ['astronom','Считай не звёзды — рядом имена.','На ситораҳоро, номҳои наздиконро бишумор.','Count not the stars, but the names beside you.'],
    ['astronom','Сорок лет считал звёзды. Понял наоборот. А теперь вокруг столько людей, что снова сбиваюсь. И хорошо.','Чил сол ситораҳоро шумурдам. Баръакс фаҳмида будам. Ҳоло дар гирдам он қадар одам ҳаст, ки боз аз ҳисоб мемонам. Ин хуб аст.','Forty years counting stars. I had it backwards. Now there are so many people around I lose count again. And that’s all right.'],
  ],
  lastLine: [
    ['bobo','Ты долго ждал. Иди домой. Я тут.','Дер боз интизор будӣ. Ба хона рав. Ман ин ҷоям.','You\'ve waited long enough. Go home. I\'m here.'],
  ],
  b_past: [
    ['hero','Чашма помнит, как вы носили к ней чароғ. Почему он оказался на крыше?','Чашма дар ёд дорад, ки шумо чароғро наздаш мебурдед. Чӣ шуд, ки он ба бом расид?','Chashma remembers you bringing her the lamp. How did it end up on the roof?'],
    ['bobo','Учитель послал меня напоить огонь. Я вернулся к воротам. Сквозь щель видел его спину. Он всё стоял и ждал.','Устод маро фиристод, то ба оташ об диҳам. Ба дарвоза баргаштам. Аз шикоф пушташро медидам. Ҳамоно рост истода, интизор буд.','My teacher sent me to give the fire a drink. I came back to the gate. Through the crack I could see his back. Still standing there, waiting.'],
    ['bobo','Я подумал: открою дверь и сам так простою до старости. Мне было двадцать пять. Решил: сначала выпью одну пиалу.','Фикр кардам: дарро кушоям, худам то пирӣ ҳамин тавр меистам. Бисту панҷсола будам. Гуфтам: аввал як пиёла чой мехӯрам.','I thought, open that door and I’ll stand there till I’m old. I was twenty-five. One cup of tea first, I told myself.'],
    ['hero','А лампа?','Чароғ чӣ шуд?','And the lamp?'],
    ['bobo','На крышу отнёс. За чаем её не видно. А теперь вот ты сидишь напротив и держишь её в руках.','Ба бом бурдам. Аз сари чой намедидамаш. Ҳоло ту рӯ ба рӯям нишастаӣ ва чароғ дар дасти туст.','Put it up on the roof. Couldn’t see it from my tea table. Now here you are across from me with it in your hands.'],
  ],
  b_gate: [
    ['hero','Вы дорогу помните?','Роҳро дар ёд доред?','Do you remember the way?'],
    ['bobo','Каждую ступеньку. А подойти всё не решался.','Ҳар як зинаашро. Аммо то ҳол ҷуръати омадан надоштам.','Every step. I just never had the nerve to take them.'],
    ['bobo','За створкой Хуршед. Мой учитель. Когда я ушёл, он держал печать один. Я обещал его сменить.','Паси табақаи дар Хуршед аст. Устодам. Вақте ман рафтам, муҳрро танҳо нигоҳ медошт. Ваъда дода будам, ки ҷояшро мегирам.','Khurshed is behind that door. My teacher. When I left, he was holding the seal alone. I promised to relieve him.'],
    ['bobo','Последнюю строку поёт тот, кто пришёл сменить. Слушай.','Мисраи охирро касе мехонад, ки ба ивази навбат омадааст. Гӯш кун.','The last line belongs to the one who comes to take the watch. Listen.'],
  ],
  b_gate_return: [
    ['bobo','Ты иди, я отдышусь. Нет, пиалу не доставай. Не в этот раз.','Ту рав, ман нафасамро рост мекунам. Не, пиёларо набарор. Ин дафъа не.','Go on, let me catch my breath. No, leave the cup in the bag. Not this time.'],
  ],
  b_late_song: [
    ['bobo','Есть ещё одна строка. Послушай её, прежде чем решать, кто останется у печати.','Боз як мисраъ ҳаст. Пеш аз ҳал кардани он ки кӣ назди муҳр мемонад, онро гӯш кун.','There’s one more line. Listen before deciding who stays at the seal.'],
  ],
  b_wait_at_seal: [
    ['bobo','Хуршед ждёт у обода. Я раньше всё решал за него. Теперь хочу услышать, что он сам скажет.','Хуршед назди ҳалқа мунтазир аст. Пештар ҳама чизро ба ҷояш ҳал мекардам. Ҳоло мехоҳам сухани худашро бишнавам.','Khurshed is at the rim. I used to make up his mind for him. This time I want to hear what he has to say.'],
  ],
  b_end_defer: [
    ['bobo','Вторую пиалу я Хуршеду оставил. Только это не смена. Он всё ещё держит печать.','Пиёлаи дуюмро назди Хуршед мондам. Аммо ин ивази навбат нест. Муҳр ҳанӯз дар дасти ӯст.','I left the second cup with Khurshed. A cup isn’t a change of watch. He’s still holding the seal.'],
  ],
  b_end_return: [
    ['bobo','Я налил чай в две пиалы. Сейчас моя очередь сидеть у огня. Ему можно не спешить.','Ба ду пиёла чой рехтам. Ҳоло навбати ман аст, ки назди оташ нишинам. Ӯ дигар саросема нашавад.','I’ve poured two cups. My turn by the fire now. He can take his time.'],
  ],
  g_pending: [
    ['guard','За створкой наконец-то тихо. Я подожду здесь. Запишу не то, что обещали, а кто на самом деле сменил караул.','Паси дар ниҳоят ором шуд. Ман ҳамин ҷо мунтазир мешавам. Дар дафтар ваъдаро не, номи он касеро менависам, ки воқеан ба навбат омад.','It’s quiet behind the door at last. I’ll wait here. I’ll write down who actually takes the watch, not who promised to.'],
  ],
  g_new_defer: [
    ['guard','Створка закрыта. Хуршед по-прежнему на посту. Дату я записал. Не хочу опять считать годами.','Дар баста аст. Хуршед ҳанӯз дар пост аст. Санаро навиштам. Дигар намехоҳам сол шуморам.','Door’s shut. Khurshed is still on duty. I wrote down today’s date. I don’t want to count it in years again.'],
  ],
  g_new_relief: [
    ['guard','В журнале теперь два имени. Одно дежурит, другое может пойти пить чай. Хорошее правило.','Дар дафтар акнун ду ном ҳаст. Яке навбатдор аст, дигаре метавонад чой нӯшад. Қоидаи хуб.','Two names in the log now. One keeps watch, the other can go and have tea. Good rule.'],
  ],
  r3: [
    ['rafik','Пока на берегу тихо, покажу тебе адрес с накладной: «Хранителю вершины». Какой вершины? Кому отдать? Ни слова.','Ҳозир соҳил ором аст. Суроғаи борхатро бин: «Ба посбони қулла». Кадом қулла? Ба кӣ диҳам? Нанавиштаанд.','Quiet for a minute. Look at the address on my delivery slip: “To the keeper of the peak.” Which peak? Whose name? Not a word.'],
    ['hero','А у отправителя не спросить?','Аз фиристанда пурсидан намешавад?','Can’t you ask the sender?'],
    ['rafik','Диспетчер сам не помнит. Сорок лет эту посылку дают новеньким. Все возвращали. Я первый, кто её потерял.','Худи диспетчер ҳам дар ёд надорад. Чил сол боз ин бастаро ба навкорон медиҳанд. Ҳама пас оварданд. Ман аввалин шуда гум кардам.','Even dispatch can’t remember. For forty years they’ve handed this parcel to the new hire. Everyone brought it back. I’m the first to lose it.'],
  ],
  r4: [
    ['rafik','Всю дорогу думаю про одну посылку. Сорок лет её возвращали на склад. Все смеялись, я тоже. А что, если её всё это время ждали?','Тамоми роҳ дар бораи як баста фикр мекунам. Чил сол онро ба анбор пас меоварданд. Ҳама механдиданд, ман ҳам. Агар касе ин ҳама сол мунтазираш бошад-чӣ?','Been thinking about a parcel. Forty years it kept coming back to the depot. We all laughed. I did too. What if someone’s been waiting all this time?'],
    ['hero','Что на ней написано?','Рӯяш чӣ навиштаанд?','What does the label say?'],
    ['rafik','«Хранителю вершины». Доберусь до света и ещё раз перетрясу свой рюкзак.','«Ба посбони қулла». Ба рӯшноӣ расам, халтаамро боз як бор мекобам.','“To the keeper of the peak.” As soon as there’s light, I’m going through my bag again.'],
  ],
  r4Known: [
    ['hero','«Хранителю вершины»?','«Ба посбони қулла»?','“To the keeper of the peak”?'],
    ['rafik','Помнишь! Доберусь до света и ещё раз перетрясу свой рюкзак.','Дар ёд дорӣ! Ба рӯшноӣ расам, халтаамро боз як бор мекобам.','You remember! As soon as there’s light, I’m going through my bag again.'],
  ],
  r5: [
    ['rafik','Посылка нашлась. На самом дне рюкзака, под запасными носками. Вот, смотри: «Хранителю вершины».','Бастаро ёфтам. Дар таги халта, зери ҷӯробҳои эҳтиётӣ. Ана, бин: «Ба посбони қулла».','Found the parcel. Bottom of my bag, under the spare socks. Look: “To the keeper of the peak.”'],
    ['hero','Давай понесу. Я дальше тебя иду.','Деҳ, ман барам. Роҳи ман дуртар аст.','Let me take it. I’m going further than you.'],
    ['rafik','Бери. И вот восемьдесят монет. Чаевые заплатили вперёд, сорок лет назад. Надо же хоть раз отдать кому положено.','Бигир. Ин ҳам ҳаштод танга. Чойпулиро чил сол пеш дода буданд. Бигзор ақаллан як бор ба дасти касе расад, ки ҳаққаш аст.','Here. Eighty coins, too. The tip was paid up front forty years ago. About time it went to the person making the delivery.'],
  ],
  r6: [
    ['rafik','Поешь с дороги. Бибигул завернула лепёшки и велела не мять их в сумке. Прошлый раз не стоило класть их под носки.','Аз роҳ омадӣ, нон бихӯр. Бибигул нонҳоро печонда доду гуфт, ки дар халта пачақ накунам. Дафъаи гузашта набояд зери ҷӯробҳо мемондам.','Have some bread after that climb. Bibigul wrapped it herself and told me not to squash it in my bag. Shouldn’t have packed it under the socks last time.'],
    ['rafik','Я узнал, кто отправил посылку. Диспетчер поднял старую книгу. Нашёл имя: Сафар, чайхана «Сомон». Внутри был чай.','Фаҳмидам, ки бастаро кӣ фиристодааст. Диспетчер дафтари кӯҳнаро ёфт. Номаш Сафар, чойхонаи «Сомон». Дарунаш чой будааст.','I found out who sent the parcel. Dispatch dug up the old ledger. Safar, Somon Teahouse. He sent tea.'],
    ['hero','Он мог сам принести.','Метавонист худаш биёрад.','He could have brought it himself.'],
    ['rafik','А вместо него сорок лет шли курьеры. Я завтра запишу настоящее имя получателя. Хватит с нас одних вершин.','Ба ҷояш чил сол қосидон мерафтанд. Пагоҳ номи аслии гирандаро менависам. Дигар номи қулла бас аст.','Instead, couriers walked for him for forty years. Tomorrow I’ll put the recipient’s real name in the book. Had enough of delivering to mountaintops.'],
  ],
} as const satisfies Record<string, readonly Row[]>;
export type ContinuityId = keyof typeof rows;
export function continuityLines(id: ContinuityId, lang: string): Talk {
  const col = lang === 'tg' ? 2 : lang === 'en' ? 3 : 1;
  return rows[id].map(row => [row[0],row[col]]);
}
function finaleBeat(s: SaveData): 'wait'|'defer'|'relief'|null {
  const f=s.flags;
  if(s.ending==='defer')return 'defer';
  if(s.ending==='duty'||s.ending==='dawn'||s.ending==='plain'||s.ending==='true')return 'relief';
  if((f.hisor_finale_chosen??0)>0){
    if((f['ending:defer']??0)>0)return 'defer';
    if((f['ending:duty']??0)>0||(f['ending:dawn']??0)>0)return 'relief';
  }
  return (f['boss:shadow']??0)>0?'wait':null;
}
/** Returns only a current scene, not the first old line with an unread ID. */
export function gateConversation(s:SaveData,id:string,lang:string){
  if(id!=='guard'&&id!=='bobo')return null;
  const beat=finaleBeat(s);
  const heard=(k:string)=> (s.flags['talk:'+k]??0)>0;
  const text=(k:ContinuityId,receipt:string=k)=>({lines:continuityLines(k,lang),key:heard(receipt)?null:'talk:'+receipt});
  const fare=id==='bobo'&&heard('line4:firstBus')&&!heard('expedition:fare');
  const memory=()=>text('fareMemory','expedition:fare');
  if(beat==='defer'||beat==='relief'){
    const epilogue=id==='bobo'?(beat==='defer'?'b_end_defer':'b_end_return'):(beat==='defer'?'g_new_defer':'g_new_relief');
    return fare&&heard(epilogue)?memory():text(epilogue);
  }
  if(beat==='wait'){
    if(id==='guard')return text('g_pending','expedition:guardAtSeal');
    if(!(s.flags['song:last']>0))return {lines:[...continuityLines('b_late_song',lang),...continuityLines('lastLine',lang)],key:'talk:b_late_song'};
    return fare&&heard('b_wait_at_seal')?memory():text('b_wait_at_seal');
  }
  if(id==='bobo'&&HISOR_GUARDIANS.every(b=>(s.flags['boss:'+b]??0)>0)&&!(s.flags['boss:shadow']>0)){
    if(!(s.flags['song:last']>0))return {lines:[...continuityLines('b_gate',lang),...continuityLines('lastLine',lang),...continuityLines('b_gate_return',lang)],key:'talk:b_gate'};
    return fare?memory():{lines:continuityLines('b_gate_return',lang),key:null};
  }
  return null;
}

const SPEAKER_NAMES: Record<string,readonly [string,string]> = {
  hero:['Қосид','Courier'],bobo:['Бобои Сафар','Bobo Safar'],guard:['Посбони охирин','Last Guard'],
  rafik:['Рафик','Rafik'],sitora:['Ситора','Sitora'],m_lake:['Саодат','Saodat'],
  sogdian:['Тоҷири суғдӣ','Sogdian Merchant'],astronom:['Фарҳод','Farhod'],kampir:['Бибигул','Bibigul'],
  baliqchi:['Ҳамид','Hamid'],chashma:['Чашма','Chashma'],chopon:['Давлат','Davlat'],
};
/** The runtime cast stores Russian display names. The spoken language and the
 * nameplate must agree, including when an old save resumes in another language. */
export function continuitySpeaker(id:string,lang:string):string|undefined{
  return lang==='en'?SPEAKER_NAMES[id]?.[1]:lang==='tg'?SPEAKER_NAMES[id]?.[0]:undefined;
}
