/** Лор: персонажи, их реплики по прогрессу, фрески. Только данные и выбор реплик. */
import type { FaceDef } from '../gfx/portraits';
import type { SaveData } from './save';

export type Talk = [who: string, text: string][];

export interface NpcDef {
  name: string;
  color: string;
  pitch: number;
  face: FaceDef;
  /** Наборы реплик: берётся первый подходящий ещё не прочитанный, иначе — последний подходящий. */
  talks: { id: string; when: (s: SaveData) => boolean; lines: Talk; gift?: Gift }[];
  /** Короткие повторные фразы. */
  idle: string[];
}

export type Gift = { coins?: number; light?: boolean; map?: string[]; flag?: string };

const bosses = (s: SaveData): number => s.bosses.length;
const has = (s: SaveData, a: string): boolean => (s.abilities as string[]).includes(a);
const beat = (s: SaveData, b: string): boolean => !!s.flags['boss:' + b];
const always = (): boolean => true;

export const NPCS: Record<string, NpcDef> = {
  rafik: {
    name: 'Рафик',
    color: '#ff8a5a',
    pitch: 1.25,
    face: { skin: '#c89070', hair: '#2a1a14', hat: 'cap', hatColor: '#e85a2a', hatColor2: '#ffd46b', cloth: '#3a3a6a', cloth2: '#ff8a5a', smile: true },
    talks: [
      {
        id: 'r1',
        when: (s) => !has(s, 'dash'),
        lines: [
          ['rafik', 'О, коллега! Ты тоже с посылкой на Памир?'],
          ['hero', 'Я с лампой. Нашёл на крыше.'],
          ['rafik', 'А я потерял навигатор. И посылку. И, кажется, самоуважение.'],
          ['rafik', 'Говорят, в святилище за рынком кто-то научился бегать быстрее света. Ну, почти.'],
        ],
      },
      {
        id: 'r2',
        when: (s) => has(s, 'dash') && !beat(s, 'dev'),
        lines: [
          ['rafik', 'Я опять тут! Срезал через ущелье. Ну, как срезал — упал.'],
          ['rafik', 'На мосту сидит что-то огромное и каменное. Я туда не пойду. Ты иди.'],
        ],
      },
      {
        id: 'r3',
        when: (s) => beat(s, 'dev') && !beat(s, 'nahang'),
        lines: [
          ['rafik', 'Озеро! Рыба! Ни одного клиента!'],
          ['rafik', 'Местные шепчутся про большую рыбу в глубине. Я сделаю вид, что не слышал.'],
          ['hero', 'Ты вообще посылку ищешь?'],
          ['rafik', 'Я ищу себя. Посылка подождёт.'],
        ],
      },
      {
        id: 'r4',
        when: (s) => beat(s, 'nahang') && !beat(s, 'dark'),
        lines: [
          ['rafik', 'Тсс. Тут в пещерах кто-то дышит. Большой и тёмный.'],
          ['rafik', 'Держи лампу ближе. И меня тоже, если можно.'],
        ],
      },
      {
        id: 'r5',
        when: (s) => beat(s, 'dark'),
        lines: [
          ['rafik', 'Нашёл! Посылку! Она всё это время была у меня в рюкзаке.'],
          ['rafik', 'Адресат: «Хранителю вершины». Это, наверное, тебе. На, тут монеты на доставку.'],
          ['hero', 'Ты отдаёшь мне свои чаевые?'],
          ['rafik', 'Я отдаю тебе свою карьеру. Береги.'],
        ],
        gift: { coins: 80 },
      },
    ],
    idle: ['Если что — я здесь. Потерянный, но бодрый.', 'Навигатор говорит «поверните налево». Тут скала.', 'Курьер курьеру — брат. Даже если брат опоздал на неделю.'],
  },
  bobo: {
    name: 'Бобо Сафар',
    color: '#ffd46b',
    pitch: 0.7,
    face: { skin: '#b8805a', hair: '#e8e8f0', hat: 'tubeteika', hatColor: '#1a1a2a', hatColor2: '#f4ecd8', beard: 'long', beardColor: '#e8e8f0', cloth: '#2a5a3a', cloth2: '#ffd46b', old: true },
    talks: [
      {
        id: 'b1',
        when: (s) => bosses(s) === 0,
        lines: [
          ['bobo', 'Садись, сынок. Чай горячий, город холодный.'],
          ['bobo', 'Лампу твою я знаю. Чароғ. Её зажигали согдийцы, когда горы ещё умели говорить.'],
          ['bobo', 'Свет будит горы. И тени. Тени — они как налоговая: всегда приходят на свет.'],
          ['bobo', 'Под рынком, у депо, змея из вывесок. Начни с неё.'],
        ],
      },
      {
        id: 'b2',
        when: (s) => bosses(s) >= 1 && bosses(s) < 4,
        lines: [
          ['bobo', 'Слышал, ты уже кое-кого разбудил. И кое-кого уложил.'],
          ['bobo', 'На стенах в горах — фрески. Старые картинки, старая правда. Собирай их.'],
          ['bobo', 'Кто прочтёт все, увидит, чем всё кончится на самом деле.'],
        ],
      },
      {
        id: 'b3',
        when: (s) => bosses(s) >= 4,
        lines: [
          ['bobo', 'Ты уже почти наверху. Я в твои годы дальше Зелёного базара не ходил.'],
          ['bobo', 'В Хисоре, говорят, сидит Тень. Это не враг, сынок. Это то, что остаётся, когда свет забыли.'],
          ['bobo', 'Ворота в переулке откроются, когда шестеро стражей уснут. Не торопись.'],
        ],
      },
    ],
    idle: ['Ещё пиалу?', 'Горы терпеливые. Будь и ты.', 'Самовар старше меня. И умнее.'],
  },
  baliqchi: {
    name: 'Рыбак Ҳамид',
    color: '#5ef0e0',
    pitch: 0.9,
    face: { skin: '#a8704a', hair: '#1a1410', hat: 'cap', hatColor: '#3a6a5a', hatColor2: '#a8d0c0', beard: 'short', beardColor: '#2a1a10', cloth: '#4a5a3a' },
    talks: [
      {
        id: 'f1',
        when: (s) => !beat(s, 'dev'),
        lines: [
          ['baliqchi', 'Рыба сегодня не клюёт. Рыба сегодня думает.'],
          ['baliqchi', 'Наверху мост, на мосту Дев. Камень кидает — будто рыбу прикармливает.'],
          ['baliqchi', 'Совет: когда он бьёт о землю, прыгай. Волна идёт по земле, а ты — нет.'],
        ],
      },
      {
        id: 'f2',
        when: always,
        lines: [
          ['baliqchi', 'Дев ушёл — река поёт громче. Спасибо.'],
          ['baliqchi', 'Держи, тут кое-что на дорогу. Не рыба, не бойся.'],
        ],
        gift: { coins: 30 },
      },
    ],
    idle: ['Клюёт? Нет. Думает.', 'Течение тянет вниз. Как и вся жизнь.'],
  },
  chashma: {
    name: 'Чашма',
    color: '#9ae8ff',
    pitch: 1.5,
    face: { skin: '#9ae8ff', hair: '#5ab8e8', hat: 'none', cloth: '#3a7ac8', cloth2: '#c8f0ff', glow: '#9ae8ff', smile: true },
    talks: [
      {
        id: 'c1',
        when: always,
        lines: [
          ['chashma', 'Я — родник. Я была здесь до дорог, до города и до этой лампы.'],
          ['chashma', 'Свет чароға — моя вода, только сухая. Дай-ка я её наполню.'],
          ['hero', 'Тёплая...'],
          ['chashma', 'Иди к озеру. Там глубоко и темно. Ты научишься плавать — или очень быстро учиться.'],
        ],
        gift: { light: true },
      },
    ],
    idle: ['Пей. То есть свети.', 'Вода помнит всё. Даже твой прыжок мимо.'],
  },
  kampir: {
    name: 'Бибигул',
    color: '#ff9ab8',
    pitch: 0.95,
    face: { skin: '#c89070', hair: '#c8c8d0', hat: 'scarf', hatColor: '#c82a5a', hatColor2: '#ffd46b', cloth: '#6a2a5a', old: true, smile: true },
    talks: [
      {
        id: 'k1',
        when: (s) => !beat(s, 'nahang'),
        lines: [
          ['kampir', 'Ой, худой какой. Курьеров вообще кормят?'],
          ['kampir', 'В глубине озера Наҳанг. Сети рвёт, лодки бодает. Мой дед его ещё мальком помнил.'],
          ['kampir', 'Плавать умеешь? Нет? В пещере на западе есть святилище. Там научат.'],
        ],
      },
      {
        id: 'k2',
        when: always,
        lines: [
          ['kampir', 'Наҳанг ушёл! Дети снова купаются. Вот, держи лепёшку. И монетки.'],
          ['hero', 'Лепёшку я съем по дороге.'],
          ['kampir', 'Ешь сейчас. По дороге ты будешь драться.'],
        ],
        gift: { coins: 40 },
      },
    ],
    idle: ['Шапку надень. В горах дует.', 'Ещё придёшь — ещё накормлю.'],
  },
  bolo: {
    name: 'Картограф Зухра',
    color: '#c8a0ff',
    pitch: 1.2,
    face: { skin: '#d8a07a', hair: '#2a1424', hat: 'scarf', hatColor: '#3a2a6a', hatColor2: '#c8a0ff', cloth: '#2a3a5a', cloth2: '#ffd46b', glasses: true },
    talks: [
      {
        id: 'z1',
        when: always,
        lines: [
          ['bolo', 'Не наступи на карту! Ой. Уже.'],
          ['bolo', 'Я рисую эти горы десять лет. Горы каждый год чуть-чуть другие. Вредные.'],
          ['bolo', 'Вот, перерисовала тебе город, Варзоб и озеро. Загляни в карту — там теперь больше.'],
        ],
        gift: { map: ['city', 'varzob', 'lake'] },
      },
      {
        id: 'z2',
        when: (s) => bosses(s) >= 4,
        lines: [
          ['bolo', 'Ты был в пещерах и руинах? И вернулся? Рассказывай!'],
          ['bolo', 'Ладно, не рассказывай. Дай перерисую. Вот — руины, пещеры и Памир.'],
        ],
        gift: { map: ['ruins', 'caves', 'pamir'] },
      },
    ],
    idle: ['Карта — это обещание, что место существует.', 'Если найдёшь край света — отметь, пожалуйста.'],
  },
  sogdian: {
    name: 'Нанай-вандак',
    color: '#ffd46b',
    pitch: 0.8,
    face: { skin: '#e8c078', hair: '#8a5a1a', hat: 'turban', hatColor: '#c8a040', hatColor2: '#ff7a5a', beard: 'mustache', beardColor: '#8a5a1a', cloth: '#7a3a1a', cloth2: '#ffd46b', glow: '#ffd46b' },
    talks: [
      {
        id: 's1',
        when: (s) => !beat(s, 'bronze'),
        lines: [
          ['sogdian', 'Покупатель! Тысячу лет ни одного покупателя.'],
          ['sogdian', 'Я торговал шёлком, а теперь торгую советами. Бесплатно — рынок упал.'],
          ['sogdian', 'Бронзовый страж в крипте не боится меча. Он боится света. Посвети ему в лицо — щит сползёт.'],
        ],
      },
      {
        id: 's2',
        when: always,
        lines: [
          ['sogdian', 'Страж уснул? Пусть спит. Он охранял пустой зал триста лет. Устал.'],
          ['sogdian', 'Мы зажгли чароғ, чтобы горы нас слышали. А потом забыли, как его гасить. Отсюда и тени.'],
        ],
      },
    ],
    idle: ['Шёлк, специи, мудрость. Мудрость — со скидкой.', 'Не трогай фрески грязными руками. Шучу. Трогай.'],
  },
  spelunker: {
    name: 'Спелеолог Вадим',
    color: '#ffb05a',
    pitch: 1.05,
    face: { skin: '#e0b090', hair: '#8a6a4a', hat: 'helmet', hatColor: '#e8c040', hatColor2: '#ffffff', beard: 'short', beardColor: '#8a6a4a', cloth: '#c8602a', glasses: true },
    talks: [
      {
        id: 'v1',
        when: (s) => !has(s, 'double'),
        lines: [
          ['spelunker', 'Стой! Не свети в глаза. Я тут третью неделю, глаза привыкли к темноте.'],
          ['spelunker', 'Летучие мыши тут вежливые: кусают только по делу.'],
          ['spelunker', 'Если упрёшься в высокий уступ — ищи кристальное святилище. Там учат прыгать дважды.'],
        ],
      },
      {
        id: 'v2',
        when: always,
        lines: [
          ['spelunker', 'Ниже, под сиянием, кто-то большой. Тёмное сердце пещер.'],
          ['spelunker', 'Оно прячется в темноте. Подсвети — и бей. Ну, ты понял. Я — нет, я туда не ходил.'],
        ],
      },
    ],
    idle: ['Сталактит сверху, сталагмит снизу. Запоминай.', 'Мой фонарик сел в первый же день. Твой — молодец.'],
  },
  chopon: {
    name: 'Чопон Давлат',
    color: '#c8e0a8',
    pitch: 0.85,
    face: { skin: '#a06a42', hair: '#1a1410', hat: 'hood', hatColor: '#6a4a2a', hatColor2: '#c8a070', beard: 'short', beardColor: '#2a1a10', cloth: '#5a4a2a' },
    talks: [
      {
        id: 'h1',
        when: always,
        lines: [
          ['chopon', 'Овцы ушли выше. Я за ними. Ты, видно, тоже.'],
          ['chopon', 'Ветер тут злой: дует в спину — летишь, дует в лицо — стоишь. Учитывай.'],
          ['chopon', 'Лёд скользкий. Тормози заранее. Овцы научились, и ты научишься.'],
        ],
      },
      {
        id: 'h2',
        when: (s) => beat(s, 'leopard'),
        lines: [
          ['chopon', 'Ирбис больше не ходит над кишлаком. Овцы спят спокойно.'],
          ['chopon', 'Он ведь не злой был. Тень в нём сидела. Ты её выгнал — он ушёл в снег.'],
        ],
      },
    ],
    idle: ['Беее. Это я овцам.', 'Наверху звёзды так близко, что можно задеть головой.'],
  },
  alpinist: {
    name: 'Альпинистка Мадина',
    color: '#ff6a8a',
    pitch: 1.15,
    face: { skin: '#d8a07a', hair: '#1a1424', hat: 'hood', hatColor: '#e83a5a', hatColor2: '#ffd0d8', cloth: '#e83a5a', cloth2: '#2a2a3a', glasses: true },
    talks: [
      {
        id: 'a1',
        when: (s) => !has(s, 'hook'),
        lines: [
          ['alpinist', 'Я шла на вершину. Вершина не пускает. Обиделась, наверное.'],
          ['alpinist', 'Через пропасть видишь кольца? Без крюка туда не попасть. Святилище крюка — к востоку, за ветром.'],
        ],
      },
      {
        id: 'a2',
        when: always,
        lines: [
          ['alpinist', 'О, крюк! Теперь ты почти альпинист. Только без шапки.'],
          ['alpinist', 'Наверху Ирбис. Прыгает дальше, чем ты думаешь. Уходи вбок, а не назад.'],
        ],
      },
    ],
    idle: ['Главное в горах — не геройствовать. Говорю как герой.', 'Верёвку не путай. И жизнь тоже.'],
  },
  astronom: {
    name: 'Астроном Фарход',
    color: '#9a9aff',
    pitch: 0.9,
    face: { skin: '#c89070', hair: '#a8a8b8', hat: 'none', beard: 'short', beardColor: '#a8a8b8', cloth: '#2a2a5a', cloth2: '#9a9aff', glasses: true, old: true },
    talks: [
      {
        id: 'o1',
        when: (s) => s.frescoes.length < 9,
        lines: [
          ['astronom', 'Тише, я считаю звёзды. Сбился. Начну снова.'],
          ['astronom', 'Согдийцы рисовали небо на стенах. Девять фресок — девять звёзд одной истории.'],
          ['astronom', 'Найдёшь все — Тень расскажет тебе правду, а не только ударит.'],
        ],
      },
      {
        id: 'o2',
        when: always,
        lines: [
          ['astronom', 'Все девять! Небо сошлось. Иди в Хисор — и не бей Тень сразу. Ну, бей, конечно. Но слушай.'],
        ],
        gift: { coins: 100 },
      },
    ],
    idle: ['Одна, две... нет, это самолёт.', 'Звёзды не падают. Это мы иногда поднимаемся.'],
  },
  guard: {
    name: 'Последний страж',
    color: '#a8b8d8',
    pitch: 0.75,
    face: { skin: '#a8805a', hair: '#3a3a4a', hat: 'helmet', hatColor: '#6a7a9a', hatColor2: '#c8d8f8', beard: 'mustache', beardColor: '#3a3a4a', cloth: '#4a5a7a', cloth2: '#c8a040' },
    talks: [
      {
        id: 'g1',
        when: always,
        lines: [
          ['guard', 'Стой. Кто идёт? А, курьер с лампой. Проходи, тебя ждут. Не я.'],
          ['guard', 'Крепость стоит тысячу лет. Я — только триста. Молодой ещё.'],
          ['guard', 'Тронный зал ниже. Рычаг там откроет люк сюда. Чтобы, если что, бегать недалеко.'],
        ],
      },
    ],
    idle: ['Служу.', 'Чай? Нет. Устав.'],
  },
  merchant: {
    name: 'Мирзо, торговец всем',
    color: '#ffb05a',
    pitch: 1.0,
    face: { skin: '#c08860', hair: '#2a1a14', hat: 'tubeteika', hatColor: '#2a3d8a', hatColor2: '#ffd46b', beard: 'mustache', beardColor: '#2a1a14', cloth: '#8a2a3a', cloth2: '#ffd46b', smile: true },
    talks: [],
    idle: [],
  },
};

/** Где стоит Рафик на этом этапе (комната с чайханой). Первая встреча — по данным комнаты. */
export function rafikRoom(s: SaveData): string | null {
  if (!has(s, 'dash')) return 'c_bazaar';
  if (!beat(s, 'dev')) return 'v_camp';
  if (!beat(s, 'nahang')) return 'l_shore';
  if (!beat(s, 'dark')) return 'k_entry';
  return 'p_kishlak';
}

export interface FrescoDef {
  title: string;
  text: string;
  /** Цвета сцены для мини-рисунка. */
  colors: [string, string, string];
}

export const FRESCOES: Record<string, FrescoDef> = {
  varzob_river: { title: 'Река и лампа', text: 'Люди шли вдоль реки и несли огонь. Огонь был маленький, река — большая. Они договорились.', colors: ['#3a7ac8', '#ffd46b', '#2a5a3a'] },
  varzob_spring: { title: 'Родник', text: 'Из родника вышла девушка из воды и сказала: «Свет — это вода, которой нужно смотреть».', colors: ['#9ae8ff', '#3a7ac8', '#f4ecd8'] },
  ruins_watch: { title: 'Сторожевая башня', text: 'Согдийцы поставили башни, чтобы видеть, как горы дышат. Горы дышали светом.', colors: ['#c8a040', '#7a3a1a', '#ffd46b'] },
  ruins_hall_a: { title: 'Мастер ламп', text: 'Мастер сделал чароғ из бронзы и песни. Песню потом забыли. Бронза осталась.', colors: ['#c8783a', '#ffd46b', '#3a2a1a'] },
  ruins_hall_b: { title: 'Ночь без песни', text: 'Когда песню забыли, свет стал звать тени. Тени шли на свет, как мотыльки, только наоборот.', colors: ['#2a1a3a', '#ffd46b', '#6a2a8a'] },
  ruins_temple: { title: 'Стражи', text: 'Шесть стражей поставили на дорогах света: змея, камень, рыба, бронза, тьма и снежный кот.', colors: ['#ff3d8b', '#c8a040', '#5ef0e0'] },
  caves_glow: { title: 'Сердце пещер', text: 'Глубоко внизу тени собрались в сердце и забыли, что были чьими-то.', colors: ['#6a2a8a', '#2a1a3a', '#c8a0ff'] },
  pamir_star: { title: 'Девять звёзд', text: 'Над Памиром девять звёзд. Если назвать их все, свет вспомнит песню.', colors: ['#2a2a5a', '#9a9aff', '#f4ecd8'] },
  hisor_dungeon: { title: 'Тень', text: 'Тень — это хранитель, который так долго стерёг свет, что сам стал темнотой. Он ждёт, чтобы его сменили.', colors: ['#1a0a2a', '#ff3d8b', '#ffd46b'] },
};

export const FRESCO_IDS = Object.keys(FRESCOES);

export function trueEnding(s: SaveData): boolean {
  return FRESCO_IDS.every((id) => s.frescoes.includes(id));
}
