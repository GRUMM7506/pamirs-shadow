/**
 * Поручения: побочные задания. Только данные и чтение состояния из сохранения.
 * Состояние живёт во флагах: `q:<id>` (1 — взято, 2 — выполнено), `qi:<предмет>` (найдено/на руках),
 * `qk:hunt` (счётчик охоты), `qt:bread` (кадр, к которому лепёшки остынут).
 */
import { FRESCO_IDS, LAMB_IDS, lambCount, SONG, songCount, type Gift, type Talk } from './lore';
import type { SaveData } from './save';

const flag = (s: SaveData, k: string): number => s.flags[k] ?? 0;
const read = (s: SaveData, id: string): boolean => !!s.flags['talk:' + id];
const item = (s: SaveData, id: string): boolean => !!s.flags['qi:' + id];
const active = (s: SaveData, id: string): boolean => flag(s, 'q:' + id) === 1;
const finished = (s: SaveData, id: string): boolean => flag(s, 'q:' + id) === 2;

// ─────────── Письма Рафика ───────────
/** Восемь писем из порванной сумки: кому, от кого и где лежит (комната — для подсказки в журнале). */
export const LETTERS: { to: string; who: string; from: string }[] = [
  { to: 'kampir', who: 'Бибигул, Искандеркуль', from: 'открытка из Варзоба' },
  { to: 'bobo', who: 'Бобо Сафару, чайхана «Сомон»', from: 'из водоканала' },
  { to: 'baliqchi', who: 'рыбаку Ҳамиду', from: 'от тёти с озера' },
  { to: 'sogdian', who: 'Нанай-вандаку, согдийский рынок', from: 'очень старое' },
  { to: 'bolo', who: 'картографу Зухре', from: 'из Географического общества' },
  { to: 'spelunker', who: 'спелеологу Вадиму', from: 'от мамы' },
  { to: 'alpinist', who: 'альпинистке Мадине', from: 'из федерации' },
  { to: 'astronom', who: 'астроному Фарходу', from: 'из академии' },
];
export const letterItem = (to: string): string => 'let_' + to;
export function lettersFound(s: SaveData): number {
  return LETTERS.filter((l) => item(s, letterItem(l.to))).length;
}
export function lettersDelivered(s: SaveData): number {
  return LETTERS.filter((l) => read(s, 'q_let_' + l.to)).length;
}

// ─────────── Горячие лепёшки ───────────
/** Сколько кадров лепёшка остаётся горячей: две с половиной минуты. */
export const BREAD_FRAMES = 150 * 60;
/** Сколько кадров осталось нести (0 — не несёт или остыли). */
export function breadLeft(s: SaveData): number {
  return Math.max(0, flag(s, 'qt:bread') - s.time);
}

// ─────────── Охота егеря ───────────
export const HUNT_GOAL = 12;
export const huntCount = (s: SaveData): number => Math.min(HUNT_GOAL, flag(s, 'qk:hunt'));

// ─────────── Флажки Мадины ───────────
export const FLAG_SPOTS: { id: string; where: string }[] = [
  { id: 'antenna', where: 'карниз телебашни' },
  { id: 'eagle', where: 'Орлиное гнездо' },
  { id: 'wall', where: 'стена Хисора' },
];
export const flagsPlanted = (s: SaveData): number => FLAG_SPOTS.filter((f) => item(s, 'flag_' + f.id)).length;

// ─────────── Край света ───────────
/** Тайник на восточном краю Памира: его и ищет картограф. */
export const EDGE_KEY = 'secret:p_wind:24,6';
export const edgeFound = (s: SaveData): boolean => s.collected.includes(EDGE_KEY);

// ─────────── Из рук в руки ───────────
const CHAIN_STEPS = ['q_chain_1', 'q_chain_2', 'q_chain_3'];
const chainStep = (s: SaveData): number => CHAIN_STEPS.filter((t) => read(s, t)).length;

export interface QuestDef {
  id: string;
  name: string;
  /** Кто просил (id из NPCS). */
  giver: string;
  /** Герой о поручении знает. */
  known: (s: SaveData) => boolean;
  done: (s: SaveData) => boolean;
  /** Сколько сделано и сколько надо. */
  progress?: (s: SaveData) => [number, number];
  /** Что делать сейчас — строка для журнала. */
  hint: (s: SaveData) => string;
  /** Чем кончилось — строка для журнала. */
  after: string;
  reward: string;
}

export const QUESTS: QuestDef[] = [
  {
    id: 'letters',
    name: 'Сумка Рафика',
    giver: 'rafik',
    known: (s) => flag(s, 'q:letters') > 0 || lettersFound(s) > 0,
    done: (s) => finished(s, 'letters'),
    progress: (s) => [lettersDelivered(s), LETTERS.length],
    hint: (s) => {
      const found = lettersFound(s);
      const onHand = LETTERS.filter((l) => item(s, letterItem(l.to)) && !read(s, 'q_let_' + l.to));
      if (onHand.length) return `Письма на руках: ${onHand.map((l) => l.who.split(',')[0]).join('; ')}. Отнеси адресатам.`;
      if (found >= LETTERS.length) return 'Все письма розданы. Рафик ждёт отчёта.';
      return `Найдено писем: ${found} из ${LETTERS.length}. Остальные — за стенами, где пусто звучит.`;
    },
    after: 'Восемь писем дошли. Рафик поделился премией — той половиной, что не потерял.',
    reward: '+1 сердце',
  },
  {
    id: 'bread',
    name: 'Пока горячие',
    giver: 'kampir',
    known: (s) => flag(s, 'q:bread') > 0,
    done: (s) => finished(s, 'bread'),
    hint: (s) => (breadLeft(s) > 0 ? 'Лепёшки горячие! Бегом на согдийский рынок, к Нанай-вандаку.' : 'Лепёшки остыли. Бибигул в деревне испечёт ещё — и снова бегом в руины.'),
    after: 'Тень, которая тысячу лет не ела горячего, наконец понюхала лепёшку.',
    reward: '120 монет',
  },
  {
    id: 'float',
    name: 'Счастливый поплавок',
    giver: 'baliqchi',
    known: (s) => flag(s, 'q:float') > 0 || item(s, 'float'),
    done: (s) => finished(s, 'float'),
    hint: (s) => (item(s, 'float') ? 'Поплавок у тебя. Отнеси рыбаку Ҳамиду.' : 'Щука утащила поплавок в Камыши на Искандеркуле. Ищи на дне, под корягой.'),
    after: 'Дедов поплавок вернулся к Ҳамиду. Сом в его рассказах подрос ещё на пуд.',
    reward: 'осколок сердца',
  },
  {
    id: 'hunt',
    name: 'Тихий водопой',
    giver: 'safar',
    known: (s) => flag(s, 'q:hunt') > 0,
    done: (s) => finished(s, 'hunt'),
    progress: (s) => [huntCount(s), HUNT_GOAL],
    hint: (s) => (huntCount(s) >= HUNT_GOAL ? 'Дюжина теней прогнана. Егерь Сафар ждёт на кордоне.' : 'Прогони дюжину теней в Тигровой балке: олени боятся идти к воде.'),
    after: 'Олени вернулись на водопой: семь голов и один телёнок. Егерь записал.',
    reward: 'осколок сердца и 40 монет',
  },
  {
    id: 'flags',
    name: 'Три флажка',
    giver: 'alpinist',
    known: (s) => flag(s, 'q:flags') > 0,
    done: (s) => finished(s, 'flags'),
    progress: (s) => [flagsPlanted(s), FLAG_SPOTS.length],
    hint: (s) => {
      const left = FLAG_SPOTS.filter((f) => !item(s, 'flag_' + f.id)).map((f) => f.where);
      return left.length ? `Поставь флажки у каменных туров: ${left.join(', ')}.` : 'Все флажки стоят. Мадина видела в бинокль — загляни к ней.';
    },
    after: 'Три флажка на трёх высотах. Горы с флажком — уже знакомые горы.',
    reward: 'сосуд света',
  },
  {
    id: 'chain',
    name: 'Из рук в руки',
    giver: 'bobo',
    known: (s) => flag(s, 'q:chain') > 0,
    done: (s) => finished(s, 'chain'),
    progress: (s) => [finished(s, 'chain') ? 4 : chainStep(s), 4],
    hint: (s) => ['Термос чая — спелеологу Вадиму, в пещеры.', 'Кристалл — астроному Фарходу, в обсерваторию на Памире.', 'Звёздную карту — картографу Зухре.', 'Тропу до ворот — Бобо Сафару.'][chainStep(s)]!,
    after: 'Термос ушёл чаем, а вернулся картой. Так вещи и ходят по горам.',
    reward: 'сосуд света',
  },
  {
    id: 'edge',
    name: 'Край света',
    giver: 'bolo',
    known: (s) => flag(s, 'q:edge') > 0 || edgeFound(s),
    done: (s) => finished(s, 'edge'),
    hint: (s) => (edgeFound(s) ? 'Край света найден. Расскажи Зухре.' : 'Горы кончаются на востоке, за Ветреным уступом Памира. Если край есть — он там, за стеной.'),
    after: 'Край света нанесён на карту. Географическое общество получило ответ: «Найден. Дует».',
    reward: '100 монет',
  },
  // ─── старые дела, которые тоже просили ───
  {
    id: 'parcel',
    name: 'Посылка Рафика',
    giver: 'rafik',
    known: (s) => read(s, 'r1') || read(s, 'r5'),
    done: (s) => read(s, 'r5'),
    hint: () => 'Рафик потерял посылку. Заглядывай к нему у чайхан — вдруг найдётся.',
    after: 'Посылка нашлась в его же рюкзаке. Адресат — ты.',
    reward: '80 монет',
  },
  {
    id: 'song',
    name: 'Забытая песня',
    giver: 'chashma',
    known: (s) => songCount(s) > 0,
    done: (s) => !!s.flags['song:all'],
    progress: (s) => [songCount(s), SONG.length],
    hint: () => 'Семь строк у семи людей по дороге. Спрашивай — люди любят, когда их спрашивают.',
    after: 'Песню мастера ламп споют у ворот Хисора.',
    reward: '+1 сердце и подмога в последнем бою',
  },
  {
    id: 'frescoes',
    name: 'Девять звёзд',
    giver: 'astronom',
    known: (s) => read(s, 'b2') || read(s, 'o1') || s.frescoes.length > 0,
    done: (s) => read(s, 'o2'),
    progress: (s) => [Math.min(s.frescoes.length, FRESCO_IDS.length), FRESCO_IDS.length],
    hint: (s) => (s.frescoes.length >= FRESCO_IDS.length ? 'Все фрески прочитаны. Расскажи астроному Фарходу.' : 'Старые картинки на стенах — старая правда. Найди все девять фресок.'),
    after: 'Небо сошлось. Тень расскажет правду, а не только ударит.',
    reward: '100 монет и истинная концовка',
  },
  {
    id: 'lambs',
    name: 'Ягнята Ашта',
    giver: 'umed',
    known: (s) => read(s, 'u1') || lambCount(s) > 0,
    done: (s) => !!s.flags['lambs:reward'],
    progress: (s) => [lambCount(s), LAMB_IDS.length],
    hint: (s) => (lambCount(s) >= LAMB_IDS.length ? 'Вся отара дома. Загляни в кош к Умеду.' : 'Пять ягнят разбежались по Ашту. Найдёшь — просто тронь.'),
    after: 'Все пятеро в загоне. Даже Кудряш.',
    reward: '+1 сердце',
  },
];

export type QuestState = 'unknown' | 'active' | 'done';
export function questState(s: SaveData, q: QuestDef): QuestState {
  if (q.done(s)) return 'done';
  return q.known(s) ? 'active' : 'unknown';
}
/** Выполнено и всего. */
export function questsDone(s: SaveData): [number, number] {
  return [QUESTS.filter((q) => q.done(s)).length, QUESTS.length];
}
export const questById = (id: string): QuestDef | undefined => QUESTS.find((q) => q.id === id);

// ─────────── Реплики поручений ───────────
export interface QuestTalk {
  id: string;
  when: (s: SaveData) => boolean;
  lines: Talk;
  gift?: Gift;
  /** Можно услышать снова (Бибигул печёт новую партию). */
  repeat?: boolean;
}

const letterTalk = (to: string, lines: Talk): QuestTalk => ({
  id: 'q_let_' + to,
  when: (s) => item(s, letterItem(to)),
  lines,
  gift: { coins: 25 },
});

export const QUEST_TALKS: Record<string, QuestTalk[]> = {
  rafik: [
    {
      id: 'q_letters_done',
      when: (s) => lettersDelivered(s) >= LETTERS.length && !finished(s, 'letters'),
      lines: [
        ['rafik', 'Все восемь?! Доставлены?! Ты за неделю сделал мою годовую норму.'],
        ['rafik', 'Начальство прислало премию. Мне. Но носил-то ты.'],
        ['hero', 'Ты отдаёшь мне свою премию?'],
        ['rafik', 'Половину. Вторую я уже потерял.'],
      ],
      gift: { heart: true, done: 'letters' },
    },
    {
      id: 'q_letters',
      when: (s) => read(s, 'r1') && !finished(s, 'letters'),
      lines: [
        ['rafik', 'Слушай, коллега. Посылку я потерял одну. А писем — восемь.'],
        ['rafik', 'Сумка порвалась где-то между базаром и небом. Письма ветром разнесло по щелям. Ищи за стенами — там, где пусто звучит.'],
        ['hero', 'А адресаты?'],
        ['rafik', 'На конвертах. Найдёшь — отнеси сам. Чаевые твои, позор мой.'],
      ],
      gift: { quest: 'letters' },
    },
  ],
  kampir: [
    letterTalk('kampir', [
      ['hero', 'Вам открытка. Из Варзоба.'],
      ['kampir', '«Тётя, я занят. То есть приеду». Сорок лет одно и то же пишет!'],
      ['kampir', 'Почерк стал лучше. Значит, правда собирается. Держи за труды.'],
    ]),
    {
      id: 'q_bread',
      when: (s) => read(s, 'k2') && flag(s, 'q:bread') === 0,
      lines: [
        ['kampir', 'Курьер, говоришь? Тогда вот тебе работа по специальности.'],
        ['kampir', 'На согдийском рынке сидит Нанай-вандак. Тысячу лет не ел горячего.'],
        ['hero', 'Он же тень. Тени не едят.'],
        ['kampir', 'Зато нюхают. А пахнет лепёшка, пока горячая. Беги! Через воду — и не намочи.'],
      ],
      gift: { quest: 'bread', timer: 'bread' },
    },
    {
      id: 'q_bread_again',
      repeat: true,
      when: (s) => active(s, 'bread') && breadLeft(s) <= 0,
      lines: [['kampir', 'Остыли? Так и знала. Держи свежие. И не стой — беги!']],
      gift: { timer: 'bread' },
    },
  ],
  sogdian: [
    {
      id: 'q_bread_done',
      when: (s) => active(s, 'bread') && breadLeft(s) > 0,
      lines: [
        ['hero', 'Доставка. Лепёшки от Бибигул. Горячие.'],
        ['sogdian', 'Горячие... Дай подержу. Тысячу лет руки мёрзли.'],
        ['sogdian', 'Съесть не могу. Понюхал — и будто пообедал. Вот плата: монеты старые, но золото не черствеет.'],
      ],
      gift: { coins: 120, done: 'bread' },
    },
    letterTalk('sogdian', [
      ['hero', 'Тут письмо. Ему, кажется, тысяча лет.'],
      ['sogdian', '«Долг за шёлк верну в четверг. Вахшувар». Тысячу лет жду этот четверг!'],
      ['sogdian', 'Зато дошло. Почта у вас медленная, но честная.'],
    ]),
  ],
  baliqchi: [
    {
      id: 'q_float_done',
      when: (s) => item(s, 'float') && !finished(s, 'float'),
      lines: [
        ['hero', 'Этот поплавок?'],
        ['baliqchi', 'Он! Красный, с зазубриной. Дед им сома на сорок кило брал. Или на четыре. Сом рос с каждым рассказом.'],
        ['baliqchi', 'Держи. Вытащил как-то из сетей. Половинка сердца — вторую сам отыщешь.'],
      ],
      gift: { shard: true, done: 'float' },
    },
    letterTalk('baliqchi', [
      ['hero', 'Письмо. От Бибигул с озера.'],
      ['baliqchi', '«Пирс сам себя не починит. Лепёшки стынут». И подпись: «тётя». Будто я почерк не узнаю.'],
      ['baliqchi', 'Отвечать не буду. Рыба не ждёт. Ладно, буду. Потом.'],
    ]),
    {
      id: 'q_float',
      when: (s) => read(s, 'f1') && flag(s, 'q:float') === 0 && !item(s, 'float'),
      lines: [
        ['baliqchi', 'Беда. Щука утащила поплавок. Счастливый. Дедов.'],
        ['baliqchi', 'Щуки тут озёрные: наелась — и домой, в Камыши на Искандеркуле. На дно, под корягу.'],
        ['baliqchi', 'Я плавать не люблю: рыбак должен быть сухой. Найдёшь — в долгу не останусь.'],
      ],
      gift: { quest: 'float' },
    },
  ],
  safar: [
    {
      id: 'q_hunt_done',
      when: (s) => active(s, 'hunt') && huntCount(s) >= HUNT_GOAL,
      lines: [
        ['safar', 'Двенадцать. Я считал. На рассвете олени пришли: семь голов и один телёнок.'],
        ['safar', 'Запишу в журнал: «Курьер. Одна особь. Полезен». Держи, это с кордона.'],
      ],
      gift: { shard: true, coins: 40, done: 'hunt' },
    },
    {
      id: 'q_hunt',
      when: (s) => read(s, 'sf1') && flag(s, 'q:hunt') === 0,
      lines: [
        ['safar', 'Олени третью ночь не идут на водопой. Тени распугали.'],
        ['safar', 'Мне стрелять нельзя: заповедник. А ты не егерь, тебе можно. Лампой.'],
        ['safar', 'Прогони дюжину — здесь, в балке. Я посчитаю. Я всё считаю.'],
      ],
      gift: { quest: 'hunt' },
    },
  ],
  alpinist: [
    {
      id: 'q_flags_done',
      when: (s) => active(s, 'flags') && flagsPlanted(s) >= FLAG_SPOTS.length,
      lines: [
        ['alpinist', 'Все три? Я видела в бинокль: стоят!'],
        ['alpinist', 'Теперь это не просто горы. Это наши горы.'],
        ['alpinist', 'Держи — сосуд из-под ледниковой воды. Свету в нём просторно.'],
      ],
      gift: { vessel: true, done: 'flags' },
    },
    letterTalk('alpinist', [
      ['hero', 'Письмо из федерации альпинизма.'],
      ['alpinist', '«Ваше восхождение одобрено. Срок — прошлый год».'],
      ['alpinist', 'Гора ждала дольше. Подождёт и федерация.'],
    ]),
    {
      id: 'q_flags',
      when: (s) => read(s, 'a2') && flag(s, 'q:flags') === 0,
      lines: [
        ['alpinist', 'Я ставлю флажки там, куда долезла. Долезла не везде.'],
        ['alpinist', 'Три места остались: карниз телебашни, Орлиное гнездо над Варзобом и стена Хисора. Там сложены каменные туры.'],
        ['alpinist', 'Держи три флажка. Маленькие. Но гора с флажком — уже знакомая гора.'],
      ],
      gift: { quest: 'flags' },
    },
  ],
  bobo: [
    {
      id: 'q_chain_done',
      when: (s) => item(s, 'path') && !finished(s, 'chain'),
      lines: [
        ['hero', 'От Зухры. Тропа до ворот Хисора.'],
        ['bobo', 'Короче, чем я помнил. Страх всегда рисует дорогу длиннее.'],
        ['bobo', 'Термос ушёл чаем, а вернулся картой. Хороший обмен. А это тебе — за ноги.'],
      ],
      gift: { vessel: true, done: 'chain' },
    },
    letterTalk('bobo', [
      ['hero', 'Вам письмо. Из водоканала.'],
      ['bobo', '«Счёт за воду на самовар. За сорок лет». Хм.'],
      ['bobo', 'Передай им: чай был общий. Пусть делят на весь город.'],
    ]),
    {
      id: 'q_chain',
      when: (s) => s.bosses.length >= 1 && read(s, 'b1') && flag(s, 'q:chain') === 0,
      lines: [
        ['bobo', 'Вадим, спелеолог, третью неделю сидит в пещерах. Без чая человек дичает.'],
        ['bobo', 'Вот термос. Отнеси. А что он даст взамен — неси дальше.'],
        ['bobo', 'Так вещи и ходят по горам: из рук в руки. Обратно всегда приходит что-то другое.'],
      ],
      gift: { quest: 'chain', give: 'thermos' },
    },
  ],
  spelunker: [
    {
      id: 'q_chain_1',
      when: (s) => item(s, 'thermos'),
      lines: [
        ['hero', 'Чай от Бобо Сафара.'],
        ['spelunker', 'Горячий! Я уже забыл, что вода бывает не со стен.'],
        ['spelunker', 'Взамен — кристалл. Чистый, как слеза геолога. Отнеси Фарходу в обсерваторию: он линзу просил.'],
      ],
      gift: { give: 'crystal' },
    },
    letterTalk('spelunker', [
      ['hero', 'Вадим, вам письмо. От мамы.'],
      ['spelunker', '«Вадик, в пещере сыро. Ты надел шапку?»'],
      ['spelunker', 'Не надел. Не говори ей. Три недели под землёй, а страшно всё равно маму.'],
    ]),
  ],
  astronom: [
    {
      id: 'q_chain_2',
      when: (s) => item(s, 'crystal'),
      lines: [
        ['hero', 'Кристалл от Вадима. Вместо линзы.'],
        ['astronom', 'Сквозь него звёзд вдвое больше! Или у меня двоится. Неважно: красиво.'],
        ['astronom', 'Взамен — звёздная карта. Отнеси Зухре. Десять лет рисует землю — пусть хоть раз посмотрит вверх.'],
      ],
      gift: { give: 'starmap' },
    },
    letterTalk('astronom', [
      ['hero', 'Вам из академии.'],
      ['astronom', '«В графе про имена рядом у вас прочерк. Просим исправить».'],
      ['astronom', 'Сорок лет прочерк. А теперь, пожалуй, исправлю. Тебя как звать, курьер?'],
    ]),
  ],
  bolo: [
    {
      id: 'q_chain_3',
      when: (s) => item(s, 'starmap'),
      lines: [
        ['hero', 'Карта неба. От Фархода.'],
        ['bolo', 'Небо! А я думала, сверху просто поля карты.'],
        ['bolo', 'Тогда и от меня. Отнеси Бобо Сафару: тропа от чайханы до ворот Хисора. Он её сорок лет помнит неправильно.'],
      ],
      gift: { give: 'path' },
    },
    {
      id: 'q_edge_done',
      when: (s) => read(s, 'z1') && edgeFound(s) && !finished(s, 'edge'),
      lines: [
        ['hero', 'Нашёл край света. Там табличка.'],
        ['bolo', 'Табличка?! Значит, кто-то дошёл раньше меня. И даже раньше общества.'],
        ['bolo', 'Отмечу. И напишу им: «Край найден. Дует». Держи гонорар первооткрывателя.'],
      ],
      gift: { coins: 100, done: 'edge' },
    },
    letterTalk('bolo', [
      ['hero', 'Вам письмо из Географического общества.'],
      ['bolo', '«Карта принята. Просим указать, где край света». Опять!'],
      ['bolo', 'Десять лет отвечаю: «уточняется». Найдёшь край — скажи мне первой.'],
    ]),
    {
      id: 'q_edge',
      when: (s) => read(s, 'z1') && flag(s, 'q:edge') === 0 && !edgeFound(s),
      lines: [
        ['bolo', 'Географическое общество десять лет спрашивает, где край света.'],
        ['bolo', 'Горы кончаются на востоке, за Ветреным уступом Памира. Дальше у меня белый лист.'],
        ['bolo', 'Сходи. Если край есть — он там. Только не упади за поля карты.'],
      ],
      gift: { quest: 'edge' },
    },
  ],
};

/** Реплика поручения, которую этот человек готов сказать сейчас. */
export function questTalk(s: SaveData, npc: string): QuestTalk | undefined {
  return QUEST_TALKS[npc]?.find((t) => t.when(s) && (t.repeat || !s.flags['talk:' + t.id]));
}

/** Та часть подарка, что меняет только флаги поручений (звук и надписи — в applyGift). */
export function applyQuestGift(s: SaveData, g: Gift): void {
  if (g.give) s.flags['qi:' + g.give] = 1;
  if (g.timer === 'bread') s.flags['qt:bread'] = s.time + BREAD_FRAMES;
  if (g.quest && !s.flags['q:' + g.quest]) s.flags['q:' + g.quest] = 1;
  if (g.done) {
    s.flags['q:' + g.done] = 2;
    if (g.done === 'bread') delete s.flags['qt:bread'];
  }
}

/** Названия предметов, которые переходят из рук в руки. */
export const ITEM_NAMES: Record<string, string> = {
  thermos: 'Термос чая',
  crystal: 'Кристалл',
  starmap: 'Звёздная карта',
  path: 'Тропа до ворот',
  float: 'Счастливый поплавок',
};
