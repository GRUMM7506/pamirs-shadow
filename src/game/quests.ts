import {EXPEDITION_YARN_JOURNAL,yarnJournalLinked} from '../story/expedition-yarn-quest';
import {EXPEDITION_FANN_JOURNAL,fannJournalLinked} from '../story/expedition-fann-journal';
import {EXPEDITION_SHARIF_JOURNAL,sharifJournalLinked} from '../story/expedition-sharif-journal';
import {deliveredEnvelopeCount,foundEnvelopeCount,lettersQuestName} from '../story/expedition-rafik-letters';
import {ASHT_SALT_JOURNAL} from '../story/expedition-asht-salt';
import {ASHT_CAMP_JOURNAL,ASHT_CAMP_WORDS,ashtSaltLinked} from '../story/expedition-asht-camp';
import {ASHT_CAMP_ROOM,isAuthoredAshtCamp} from '../world/asht-camp-route';
import { SURVEY_FORK_JOURNAL } from '../story/expedition-tugai-fork';
import { SURVEY_LOOKOUT_ROOM } from '../world/expedition-survey-lookout';
import { surveyForkLookoutLinked } from '../world/survey-fork-connection';
import { SURVEY_FORK_ROOM } from '../world/tugai-survey-fork-route';
import { STAR_BEACON_COPY } from '../story/expedition-observatory-beacon';
import { previewPassages } from '../world/preview-passages';
import { STAR_SHUTTER_JOURNAL } from '../story/expedition-observatory-shutter';
import { isAuthoredObservatoryShutter, observatoryBeaconLinked } from '../world/observatory-shutter-route';
import { guidanceLocale, routeGuidanceMode } from './route-guidance';
import { MILL_BAG_CHUTE_ROOM,millBagChuteLinked } from '../world/expedition-mill-bag-chute';
import { MILL_DRYING_ROOM,millDryingLinked } from '../world/expedition-mill-drying';
import { MILL_DRIVE_BRAKE,MILL_DRIVE_LAYOUT,MILL_DRIVE_RETURN,MILL_DRIVE_ROOM,isAuthoredMillDrive } from '../world/expedition-mill-drive';
import { MILL_COUNTERWEIGHT_CLUTCH,MILL_COUNTERWEIGHT_ROOM,isAuthoredMillCounterweight } from '../world/expedition-mill-counterweight';
import { MILL_SLUICE_ROOM,isAuthoredMillSluice } from '../world/expedition-mill-sluice';
/**
 * Поручения: побочные задания. Только данные и чтение состояния из сохранения.
 * Состояние живёт во флагах: `q:<id>` (1 — взято, 2 — выполнено), `qi:<предмет>` (найдено/на руках),
 * `qk:hunt` (счётчик охоты), `qt:bread` (кадр, к которому лепёшки остынут).
 */
import { FRESCO_IDS, LAMB_IDS, lambCount, SONG, songCount, type Gift, type Talk } from './lore';
import { isAuthoredMillStore,MILL_STORE_ROOM } from '../world/expedition-mill-store';
import { ASHT_WATER as A, ASHT_WATER_ID, ASHT_WATER_REWARD } from '../world/asht-water';
import { OBSERVATORY as O, OBSERVATORY_REWARD } from '../world/observatory';
import { FANN_TRAIL as F, FANN_TRAIL_REWARD } from '../world/fann-trail';
import { MEASURE as M, MEASURE_PIVOT, MEASURE_REWARD, MEASURE_WORKSHOP, measurePivotLinked, measureWorkshopLinked } from '../world/market-measure';
import { HOME as H, HOME_REWARD, isExpeditionHomeStairs } from '../world/flooded-home';
import { RATING as R, RATING_REWARD } from '../world/rafik-rating';
import { SURVEY as Q, SURVEY_REWARD } from '../world/tugai-survey';
import { SOGD_DAYLIGHT, SOGD_SHUTTERS } from '../world/sogd-shutters';
import { registerCounter, test } from '../story/cond';
import type { SaveData } from './save';
import { atlas, expedition } from '../world/expedition-mode';
import { isClassic95 } from '../world/classic-profile';
import { QUESTS as CLASSIC95_QUESTS, QUEST_TALKS as CLASSIC95_TALKS } from './classic95-quests';
import { marketMeasureRoute, marketMeasureStatus, measureName } from '../story/expedition-market';
import { getRoom } from '../world/world';
import { addressRoute, firstBusRoute, local } from '../story/lost-address';
import { floatGoal, roadGoal } from '../story/varzob';
import { cityRoute } from './city-route';
import { getLang } from '../ui/i18n';
import { errandState } from '../story/expedition-errand-state';
import { FIFTH, FIFTH_REWARD, fifthNote, fifthProgress } from '../story/expedition-rating';
import { STONE, STONE_REWARD, stoneNote, stoneProgress } from '../story/expedition-stone';
import { WATERLINE, WATERLINE_REWARD, waterlineNote, waterlineProgress } from '../story/expedition-waterline';

const flag = (s: SaveData, k: string): number => s.flags[k] ?? 0;
const read = (s: SaveData, id: string): boolean => !!s.flags['talk:' + id];
const item = (s: SaveData, id: string): boolean => !!s.flags['qi:' + id];
const finished = (s: SaveData, id: string): boolean => flag(s, 'q:' + id) === 2;
// Keep the original story-pack title/reward/aftermath editable. A custom
// string wins over the built-in translation, including after a locale change.
const PARCEL_TEXT={
  name:['Посылка Рафика','Бастаи Рафик','Rafik’s Parcel'],
  after:['Рафик передал тебе посылку. На ней написано: «Хранителю вершины».','Рафик бастаро ба ту дод. Рӯяш навиштаанд: «Ба посбони қулла».','Rafik handed you the parcel. It’s addressed to the keeper of the peak.'],
  reward:['80 монет','80 танга','80 coins'],
} as const;
type ParcelField=keyof typeof PARCEL_TEXT;
const oldParcelAfter='Посылка нашлась в его же рюкзаке. Адресат — выше. Нести тебе.';
const parcelOverrides:Partial<Record<ParcelField,string>>={};
function parcelText(key:ParcelField):string{
  const [ru,tg,en]=PARCEL_TEXT[key];
  return parcelOverrides[key]??(expedition&&!atlas?local(ru,tg,en):key==='after'?oldParcelAfter:ru);
}
function setParcelText(key:ParcelField,value:string){
  if(PARCEL_TEXT[key].some(text=>text===value)||(key==='after'&&value===oldParcelAfter))Reflect.deleteProperty(parcelOverrides,key);
  else parcelOverrides[key]=value;
}

/** Номер двора: 1 — табличка у курьера, 2 — установлена. */
export const YARD_ADDRESS_FLAG = 'q:yard_address';
export const YARD_ADDRESS_REWARD = 20;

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
  return expedition&&!atlas?foundEnvelopeCount(s):LETTERS.filter((l) => item(s, letterItem(l.to))).length;
}
export function lettersDelivered(s: SaveData): number {
  return expedition&&!atlas?deliveredEnvelopeCount(s):LETTERS.filter((l) => read(s, 'q_let_' + l.to)).length;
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

const OBSERVATORY_QUEST: QuestDef = {
    id: 'observatory', name: 'Огонь для тех, кто внизу', giver: 'astronom',
    known: (s) => flag(s, O.quest) > 0,
    done: (s) => finished(s, 'observatory'),
    progress: (s) => [flag(s, O.shutter) + flag(s, O.beacon), 2],
    hint: (s) => {
      if (flag(s, O.beacon)) return 'Сигнальный огонь горит. Вернись к Фарходу в обсерваторию.';
      if (flag(s, O.shutter)) return 'Поднимись к линзе за ставней и удерживай чароғ, стоя на площадке.';
      return 'Пройди карниз по двум кольцам. В галерее закрепи ставню, когда стрелка войдёт в бирюзовый сектор.';
    },
    after: 'Фарход вписал сигнальный огонь в журнал наблюдений. Теперь фонарь показывает людям тропу.',
    reward: OBSERVATORY_REWARD + ' монет и горящие фонари на карнизе',
  };

export const QUESTS: QuestDef[] = isClassic95() ? CLASSIC95_QUESTS : [
  {
    id: ASHT_WATER_ID, name: 'Вода для тех, кто вернулся', giver: 'umed',
    known: (s) => flag(s, A.quest) > 0,
    done: (s) => finished(s, ASHT_WATER_ID),
    progress: (s) => [flag(s, A.pin) + flag(s, A.flowing), 2],
    hint: (s) => flag(s, A.flowing) ? 'Вода уже у загона. Вернись к Умеду в Кош.'
      : flag(s, A.pin) ? 'Всплыви и открой кран цистерны на настиле правого берега.'
      : 'Из Коша иди налево, к Оқсукону. Нырни у правого края солёной чаши и достань медное кольцо с дна.',
    after: 'Умед снова поит ягнят. Он попросил мать научить его чинить кран.',
    reward: ASHT_WATER_REWARD + ' монет и чистая вода в поилке',
  },
  OBSERVATORY_QUEST,
  {
    id: 'fann_trail', name: 'Две насечки', giver: 'spelunker',
    known: (s) => flag(s, F.quest) > 0,
    done: (s) => finished(s, 'fann_trail'),
    progress: (s) => [flag(s, F.chalk) + flag(s, F.rim) + flag(s, F.aligned) + flag(s, F.rope), 4],
    hint: (s) => {
      if (flag(s, F.rope)) return s.flags['boss:dark']
        ? 'Запасной лаз открыт. Вадим у самовара в Душанбе.'
        : 'Запасной лаз открыт. Вернись по верхней решётке к Вадиму в Мышиный зал.';
      if (flag(s, F.aligned)) return 'Закрепи верёвку наверху соседней шахты.';
      if (flag(s, F.rim)) return 'Спустись к зеркалу. Поверни его и чароғом проверь отражение на двойной насечке.';
      if (flag(s, F.chalk)) return 'Найди обвал дальше на западе. Чароғ проявит вторую метку у сухого спуска.';
      return 'Иди налево из Мышиного зала. Подержи чароғ у камня со старой стрелкой.';
    },
    after: 'Вадим исправил карту и подписал имя первой проводницы. Запасной лаз отмечен двумя насечками.',
    reward: FANN_TRAIL_REWARD + ' монет и открытый запасной лаз',
  },
  {
    id: 'flooded_home', name: 'Затопленный дом', giver: 'gulchehra',
    known: (s) => flag(s, H.quest) > 0,
    done: (s) => finished(s, 'flooded_home'),
    progress: (s) => [flag(s, H.kitchen) + flag(s, H.raised) + flag(s, H.rubbing), 3],
    hint: (s) => {
      if (flag(s, H.rubbing)) return 'Верни оттиск Гулчехре на площадку у звонка. Косяк остаётся на месте.';
      if (flag(s, H.raised)) return 'Всплыви у створки. Выпрыгни на неё, затем поднимись к отметкам на сухой полке.';
      if (flag(s, H.kitchen)) return 'Слева от кухни нырни под лестницу и отпусти скобу, которая удерживает створку.';
      return 'Вход слева от площадки со звонком. В кухне всплыви в воздушной нише и осмотри полку.';
    },
    after: 'Оттиск у Гулчехры, косяк остался под водой. На новой доске уже есть отметка внучки.',
    reward: HOME_REWARD + ' монет и новая доска у воды',
  },
  {
    id: 'rafik_rating', name: 'Пятый рейтинг', giver: 'rafik',
    known: (s) => flag(s, R.quest) > 0,
    done: (s) => finished(s, 'rafik_rating'),
    progress: (s) => [flag(s, R.report) + flag(s, R.wheel), 2],
    hint: (s) => {
      if (flag(s, R.wheel)) return 'Через люк к Служебному мосту и обратно к переговорнику в Ночном дворе.';
      if (!flag(s, R.report)) return 'Спустись через настил в Ночном дворе. У Старого турникета сверяй маршрут с отметкой на верхней полке.';
      if (!flag(s, R.gate)) return 'К востоку за турникетом Нижний пандус. Рычаг решётки над дорожкой; сначала доберись до него.';
      return 'Вернись к измерительному колесу и толкай его вправо по полу, не перепрыгивая.';
    },
    after: 'Рафик подписал поправку своим именем. В Ночном дворе отмечен обход без ступеней, срок больше не считают по лестнице.',
    reward: RATING_REWARD + ' монет, нижний обход с выходом на мост',
  },
  {
    id: 'tugai_survey', name: 'Белое пятно', giver: 'arzu',
    known: (s) => flag(s, Q.quest) > 0,
    done: (s) => finished(s, 'tugai_survey'),
    progress: (s) => [flag(s, Q.bridge) + flag(s, Q.reeds), 2],
    hint: (s) => {
      if (flag(s, Q.route)) return 'Верни полевую карту Арзу на Кордон егеря. Слева открыта калитка в Трясину.';
      const bridge = flag(s, Q.bridge);
      const reeds = flag(s, Q.reeds);
      if (bridge && reeds) return 'Мост без средней опоры; в камышовом лазу гнёзда. В Иловой развилке отметь безопасный путь.';
      if (bridge) return 'Мост без средней опоры. Осмотри лаз с верхней полки восточной вышки.';
      if (reeds) return 'Камышовый лаз занят гнёздами. С нижней площадки проверь старый мост.';
      return 'На восточной вышке у кордона осмотри мост и камышовый лаз.';
    },
    after: 'Арзу нанесла сухой вал на карту кордона. Дорога отмечена, места гнёзд остались за полями листа.',
    reward: SURVEY_REWARD + ' монет и короткая дорога к Трясине',
  },
  {
    id: 'market_measure', name: 'Вес слова', giver: 'zarrina',
    known: (s) => flag(s, M.quest) > 0,
    done: (s) => finished(s, 'market_measure'),
    progress: (s) => [flag(s, M.left) + flag(s, M.right), 2],
    hint: (s) => {
      if (flag(s, M.verified)) return 'Отнеси эталон Заррине на Согдийский рынок.';
      if (expedition && !atlas && !getRoom('r_measure_workshop')) return marketMeasureRoute.waiting();
      if (flag(s, M.pin)) return 'Вернись в Мастерскую мер и ещё раз проверь любую чашу.';
      if (flag(s, M.left) && flag(s, M.right)) return 'За западной решёткой найди клин под балкой и выбей его ударом сверху.';
      if (!flag(s, SOGD_SHUTTERS) && !flag(s, 'boss:bronze')) return 'До мастерской можно добраться через Храм огня и Шахту дневного окна. Оба замера сделай одним эталоном.';
      return 'Мастерская мер слева от дневного окна. Проверь каждую чашу одним и тем же эталоном.';
    },
    after: 'Заррина признала ошибку и вывесила правило: теперь вес у прилавка может проверить каждый.',
    reward: MEASURE_REWARD + ' монет, открытая проверка веса на рынке',
  },
  {
    id: 'mill_flour', name: 'Последний помол', giver: 'halim',
    known: (s) => flag(s, 'q:mill_flour') > 0 || item(s, 'mill_flour'),
    done: (s) => finished(s, 'mill_flour'),
    hint: (s) => {
      if (item(s, 'mill_flour')) return 'Верни мешок Халиму на Мельничный склад. Из привода можно открыть короткий спуск в лоток.';
      if (!flag(s, 'mill_clutch')) return 'Через Зубчатый лоток поднимись в Шахту противовеса. У верхней полки включи муфту ударом по рычагу.';
      if (!flag(s, 'mill_brake')) return 'Иди на восток из Шахты противовеса. В Приводе колеса сними стопор ударом вниз.';
      return 'В Сушильной галерее отскочи от решётки и поднимись по стене к последнему мешку.';
    },
    after: 'Халим отправил муку людям у моста и позвал сына обратно к мельнице. На складе лежит первая лепёшка нового помола.',
    reward: '70 монет, хлеб на складе',
  },
  {
    id: 'flood_record', name: 'Девятая строка', giver: 'sitora',
    known: (s) => flag(s, 'q:flood_record') > 0 || item(s, 'flood_record'),
    done: (s) => finished(s, 'flood_record'),
    hint: (s) => item(s, 'flood_record')
      ? 'Отнеси журнал Ситоре на Пирс. Она ждёт страницу с красной ниткой.'
      : 'Освободи оба затвора в Кессонах и западной нише водосброса. Журнал лежит за решёткой на аварийной полке отстойника.',
    after: 'Ситора вернула вычеркнутое имя в список спасённых. На Пирсе открыт стенд памяти.',
    reward: '60 монет, стенд памяти на Пирсе',
  },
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
    after: 'Купец, который тысячу лет шёл домой к ужину, наконец понюхал горячее.',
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
    hint: (s) => (huntCount(s) >= HUNT_GOAL ? 'Дюжина теней прогнана. Егерь Назар ждёт на кордоне.' : 'Прогони дюжину теней в Тигровой балке: олени боятся идти к воде.'),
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
    after: 'Термос ушёл чаем, а вернулся картой. Сафар намёк понял.',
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
    get name(){return parcelText('name');},set name(v){setParcelText('name',v);},
    giver: 'rafik',
    known: (s) => read(s, 'r1') || read(s, 'r5') || expedition&&!atlas&&(read(s,'r3')||read(s,'r4')),
    done: (s) => read(s, 'r5'),
    hint: s => !expedition||atlas?'Рафик потерял посылку, которую сорок лет никто не мог вручить. Заглядывай к нему у чайхан.':
      read(s,'r3')||read(s,'r4')?local('На накладной: «Хранителю вершины». Сорок лет посылка возвращалась к диспетчеру.',
        'Дар борхат: «Ба посбони қулла». Чил сол боз баста ба диспетчер бармегашт.',
        'The slip reads “To the keeper of the peak.” For forty years the parcel kept coming back to dispatch.'):
        local('Рафик не может найти одну из посылок. Спроси, нашлась ли она, когда снова встретитесь.',
          'Рафик яке аз бастаҳоро ёфта наметавонад. Вақте боз вомехӯред, аз ӯ пурс.',
          'Rafik can’t find one of his parcels. Ask him about it next time you meet.'),
    get after(){return parcelText('after');},set after(v){setParcelText('after',v);},
    get reward(){return parcelText('reward');},set reward(v){setParcelText('reward',v);},
  },
  {
    id: 'song',
    name: 'Забытая песня',
    giver: 'chashma',
    known: (s) => songCount(s) > 0,
    done: (s) => !!s.flags['song:all'],
    progress: (s) => [songCount(s), SONG.length],
    hint: () => 'Семь строк у семи людей по дороге. Не выпрашивай: посиди с человеком — сам отдаст.',
    after: 'Песню мастера ламп споют у ворот Хисора.',
    reward: '+1 сердце, подмога в бою',
  },
  {
    id: 'frescoes',
    name: 'Девять звёзд',
    giver: 'astronom',
    known: (s) => read(s, 'b2') || read(s, 'o1') || s.frescoes.length > 0,
    done: (s) => read(s, 'o2'),
    progress: (s) => [Math.min(s.frescoes.length, FRESCO_IDS.length), FRESCO_IDS.length],
    hint: (s) => (s.frescoes.length >= FRESCO_IDS.length ? 'Все фрески прочитаны. Расскажи астроному Фарходу.' : 'Девять росписей в горах — одна история, только порезана. Найди все девять.'),
    after: 'Небо сошлось. В Хисор ты придёшь не чужим.',
    reward: '100 монет, иной финал',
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
  {
    id: 'yard_address',
    name: 'Двор без номера',
    giver: 'rafik',
    known: (s) => flag(s, YARD_ADDRESS_FLAG) > 0 || s.visited.includes('c_address_storehouse') || s.visited.includes('c_night_yard'),
    done: (s) => finished(s, 'yard_address'),
    hint: (s) => (flag(s, YARD_ADDRESS_FLAG) === 1 ? 'Табличка у тебя. Закрепи её у ворот Ночного двора.' : 'Осмотри ворота Ночного двора. На Складе табличек найди ту же синюю эмаль и знак граната.'),
    after: 'У двора снова есть адрес. Письма можно носить прямо к воротам.',
    reward: `${YARD_ADDRESS_REWARD} монет`,
  },
];

/** Побочные истории, у которых раньше был только замысел или классическая версия. */
export const EXPEDITION_SIDE_JOURNAL:QuestDef[]=[
  {
    id:'rafik_rating',giver:'rafik',known:s=>!atlas&&errandState(s,FIFTH.quest)===1,done:s=>!atlas&&finished(s,'rafik_rating'),
    get name(){return local('Пятый рейтинг','Рейтинги панҷум','The Fifth Rating');},
    progress:fifthProgress,hint:fifthNote,
    get after(){return local('Рафик подписал поправку своим именем. В Ночном дворе висит обход до грузового лифта.',
      'Рафик ислоҳро бо номи худ имзо кард. Дар Ҳавлии шабона роҳи бе зина то лифти боркаш нишон дода шудааст.',
      'Rafik signed the correction with his own name. A board in the Night Yard shows the step-free way to the freight lift.');},
    get reward(){return local(FIFTH_REWARD+' монет и щит с обходом',FIFTH_REWARD+' танга ва лавҳаи роҳ',FIFTH_REWARD+' coins and the route board');},
  },
  {
    id:'stone',giver:'zarrina',known:s=>!atlas&&errandState(s,STONE.quest)===1,done:s=>!atlas&&finished(s,'stone'),
    get name(){return local('Клеймо мастера','Нишони усто','The Maker\'s Mark');},
    progress:stoneProgress,hint:stoneNote,
    get after(){return local('На общей чаше имя Мехрдода. Она стоит у Заррины с водой для тех, кто с дороги.',
      'Дар косаи умумӣ номи Меҳрдод аст. Он назди Заррина бо об барои роҳгузарон меистад.',
      'The shared bowl bears Mehrdod\'s name. Zarrina keeps it full of water for travelers.');},
    get reward(){return local(STONE_REWARD+' монет и подпись на чаше',STONE_REWARD+' танга ва имзо дар коса',STONE_REWARD+' coins and a name on the bowl');},
  },
  {
    id:'line',giver:'sitora',known:s=>!atlas&&errandState(s,WATERLINE.quest)===1,done:s=>!atlas&&finished(s,'line'),
    get name(){return local('Старая ватерлиния','Хати кӯҳнаи об','The Old Waterline');},
    progress:waterlineProgress,hint:waterlineNote,
    get after(){return local('На свае Пирса две черты. Верхнюю подписала Ситора: «Досюда нас поднимали на руках».',
      'Дар сутуни Бандар ду хат аст. Болоиро Ситора навишт: «То ин ҷо моро дастбардор карда буданд».',
      'There are two lines on the pier pile. Sitora worded the top one: "They held us up this high."');},
    get reward(){return local(WATERLINE_REWARD+' монет и две черты на свае',WATERLINE_REWARD+' танга ва ду хат дар сутун',WATERLINE_REWARD+' coins and two lines on the pile');},
  },
];

/** Only the playable expedition arc belongs in this journal. Classic rewards stay in QUESTS. */
export const EXPEDITION_QUESTS: QuestDef[] = [{
  id: 'expedition_price_of_light',
  get name() { return getLang() === 'tg' ? 'Баҳои нур' : getLang() === 'en' ? 'The Price of Light' : 'Цена света'; },
  giver: 'seda',
  known: () => true,
  done: (s) => cityRoute(s).room === null,
  progress: (s) => { const route = cityRoute(s); return [route.step, route.total]; },
  hint: (s) => cityRoute(s).text,
  get after() {
    return getLang() === 'tg' ? 'Алоқа барқарор шуд. Аждаҳо мағлуб шуд. Нома ба Сафар расид.'
      : getLang() === 'en' ? 'The call got through. Azhdaho fell, and Safar signed for his letter.'
      : 'Мастер выбрался. На стекле проступило имя Манижи. Сафар получил письмо из Депо.';
  },
  get reward() {
    return getLang() === 'tg' ? '25 танга' : getLang() === 'en' ? '25 coins' : '25 монет за письмо';
  },
}, {
  id: 'expedition_house_four',
  get name() { return local('Шестое письмо', 'Номаи шашум', 'The Sixth Letter'); },
  giver: 'rafik',
  known: s => !!s.flags['boss:serpent'],
  done: s => addressRoute(s).room === null,
  progress: s => { const route = addressRoute(s); return [route.step, route.total]; },
  hint: s => addressRoute(s).text,
  get after() { return local('Пять писем приняли за дверью. Шестое Рафик унёс домой.', 'Панҷ номаро гирифтанд. Рафиқ шашумашро ба хона бурд.', 'Five letters went through the door. Rafik took the sixth home.'); },
  get reward() { return local('Проход с моста на Площадь', 'Роҳ аз пул ба майдон', 'Bridge shortcut to the Square'); },
}, {
  id: 'expedition_first_bus',
  get name() { return local('Первый рейс', 'Сафари аввал', 'First Bus'); },
  giver: 'seda',
  known: s => !!(s.flags.c_house_lit && s.flags['talk:q_let_bobo']),
  done: s => firstBusRoute(s).room === null,
  progress: s => { const r = firstBusRoute(s); return [r.step, r.total]; },
  hint: s => firstBusRoute(s).text,
  get after() { return local('Насиба открывает дверь у фонаря, даже когда остановка пуста.',
    'Насиба ҳатто дар истгоҳи холӣ дарро мекушояд.', 'Nasiba opens the doors at the lamp even when the stop is empty.'); },
  get reward() { return local('Вид из окна «Сомона»', 'Манзара аз тирезаи «Сомон»', 'The view from Somon'); },
}, {
  id:'expedition_day_flag', giver:'nasiba',
  get name(){ return local('Обратный рейс','Роҳи бозгашт','Return Bus'); },
  known:s=>!!(s.flags['talk:expedition:fare'] || s.visited.includes('v_foot')),
  done:s=>!!s.flags.v_road_done,
  progress:s=>[roadGoal(s).step,3], hint:s=>roadGoal(s).text,
  get after(){ return local('Флаг видно от остановки.', 'Парчам аз истгоҳ намоён аст.', 'The flag is visible from the stop.'); },
  get reward(){ return local('Дорога в ущелье','Роҳ ба дара','Road into the gorge'); },
}, {
  id:'expedition_blue_float', giver:'baliqchi',
  get name(){return local('Две четвёрки','Ду чор','Two Fours');},
  known:s=>!!(s.flags.v_road_done || s.flags.v_float_line),
  done:s=>!!s.flags.v_float_delivered,
  progress:s=>[floatGoal(s).step,5], hint:s=>floatGoal(s).text,
  get after(){ return local('Ҳамид узнал рисунок сына.', 'Ҳамид расми писарашро шинохт.', 'Hamid recognised his son’s drawing.'); },
  get reward(){return local('Осколок сердца','Пораи дил','Heart shard');},
}, {
  id:'expedition_last_boat', giver:'baliqchi',
  get name(){return local('Последняя лодка','Қаиқи охирин','The Last Boat');},
  known:s=>!!s.flags.v_float_line || s.visited.includes('l_aqueduct'),
  done:s=>!!s.flags.l_lantern_lit,
  progress:s=>[s.flags.l_lantern_lit?3:s.flags.l_supply_live?2:s.visited.includes('l_aqueduct')?1:0,3],
  hint:s=>s.flags.l_supply_live
    ? local('Вверху справа на Отмелях выйди на Берег. В деревне на западе ударь по пускателю на зелёной отметке.',
      'Аз боло ба тарафи рост ба соҳил баро. Дар деҳаи ғарбӣ дар нишони сабз тугмаро бизан.',
      'Take the upper right hatch to the Shore. Go west to the village and strike the switch on green.')
    : s.visited.includes('l_aqueduct')
      ? local('Поднимись из водовода на Отмели. Включи питание на западном берегу.',
        'Аз обгузар боло баро. Дар соҳили ғарбӣ барқро пайваст кун.',
        'Climb the aqueduct to the Shallows. Restore power on the west bank.')
      : local('Леска освободила заслонку. На Реке иди до конца влево, к Старому водоводу.',
        'Ришта даричаро раҳо кард. Аз дарё ба чап то обгузари куҳна рав.',
        'The line released the shutter. Follow the River all the way left to the old aqueduct.'),
  get after(){return local('С воды дважды мигнули в ответ.', 'Аз рӯи об ду бор ҷавоб доданд.', 'Two answering flashes from the lake.');},
  get reward(){return local('Прямой спуск в водоводе','Фаромади кӯтоҳ дар обгузар','Aqueduct shortcut');},
}, {
  id:'expedition_three_knocks', giver:'sitora',
  get name(){return local('Три удара','Се зарба','Three Knocks');},
  known:s=>!!s.flags.l_lantern_lit || s.visited.includes('l_pier'),
  done:s=>!!s.flags.l_boat_log,
  progress:s=>[s.flags.l_boat_log?5:s.flags.l_hold_drained?4:s.visited.includes('l_wreck')?3:s.flags.l_guide_done?2:s.abilities.includes('swim')?1:0,5],
  hint:s=>s.flags.l_hold_drained
    ? local('Вернись в рубку катера за путевым листом Манижи.', 'Ба назди Саодат барои роҳхати Манижа баргард.', 'Return to Saodat in the wheelhouse for Manizha’s route sheet.')
    : s.visited.includes('l_wreck')
      ? local('Запусти насос в дальнем восточном отсеке Глубины.', 'Насосро дар шарқи қаър ба кор андоз.', 'Start the pump at the far east of the Depths.')
      : s.flags.l_guide_done
        ? local('Под чашей пловца открылся люк. Плыви к катеру через воздушные карманы.', 'Дарича зери коса кушода шуд. Ба сӯи қаиқ шино кун.', 'Dive beneath the swimmer’s bowl. Follow the air pockets to the wreck.')
        : s.abilities.includes('swim')
          ? local('Плыви на запад через Бухту ныряльщиков. Ударь в колокол на правой отметке.', 'Ба ғарб шино кун. Дар аломати рост занг зан.', 'Swim west through Divers’ Cove. Ring the bell on the right mark.')
          : local('Иди из Деревни на запад к пирсу. Спустись в грот и найди слева чашу пловца.', 'Ба ғарби деҳа рав. Дар ғор аз чап косаро ёб.', 'Go west to the pier. Descend into the grotto and find the swimmer’s bowl to the left.'),
  get after(){return local('На обороте листа — лестница Пенджикента.', 'Пушти роҳхат зинаҳои Панҷакент аст.', 'The back of the sheet shows the Panjakent steps.');},
  get reward(){return local('Осколок сердца и путь на Отмели','Пораи дил ва роҳи соҳил','Heart shard and shortcut to the Shallows');},
}, {
  id: 'market_measure', giver: 'zarrina',
  get name() { return measureName(); },
  known: s => !atlas && (flag(s, M.quest) > 0 || flag(s, M.verified) > 0),
  done: s => !atlas && finished(s, 'market_measure'),
  progress: s => [Number(!!flag(s, M.left)) + Number(!!flag(s, M.right)), 2],
  hint: s => {
    const shop = getRoom(MEASURE_WORKSHOP);
    return marketMeasureStatus(s, measureWorkshopLinked(shop, getRoom(SOGD_DAYLIGHT)),
      measurePivotLinked(shop, getRoom(MEASURE_PIVOT)));
  },
  get after() { return local('Заррина оставила эталон на прилавке и подписала правило своим именем.',
    'Заррина меъёрро рӯи пештахта гузошт ва қоидаро бо номи худ имзо кард.',
    'Zarrina left the standard on the stall and put her own name on the rule.'); },
  get reward() { return local('Проверка веса у прилавка', 'Санҷиши вазн назди пештахта', 'Public weighing at the stall'); },
}, {
  id: 'flooded_home', giver: 'gulchehra',
  get name() { return local('Затопленный дом', 'Хонаи зери об', 'The Flooded House'); },
  known: s => !atlas && (flag(s, H.quest) > 0 || flag(s, H.rubbing) > 0),
  done: s => !atlas && finished(s, 'flooded_home'),
  hint: s => {
    if (flag(s, H.rubbing)) return local(
      'Верни бумажный оттиск Гулчехре у звонка. Косяк остаётся в доме.',
      'Нақши коғазиро назди занг ба Гулчеҳра баргардон. Чаҳорчӯба дар хона мемонад.',
      'Bring the paper rubbing to Gulchehra at the bell. The doorframe stays in the house.');
    if (!flag(s, H.kitchen)) return local(
      'Нырни за калиткой слева от звонка. В кухне выйди на сухую полку и осмотри чашку.',
      'Паси даричаи чапи занг ғӯта зан. Дар ошхона ба рафи хушк баро ва пиёларо аз назар гузарон.',
      'Dive beyond the gate left of the bell. In the kitchen, climb onto the dry ledge and inspect the cup.');
    const stairs = getRoom('l_home_stairs');
    if (!stairs || !isExpeditionHomeStairs(stairs)) return local(
      'Ты осмотрел полку. Вернись к Гулчехре тем же подводным ходом, к звонку.',
      'Рафро дидӣ. Аз ҳамон роҳи зери об назди Гулчеҳра ва занг баргард.',
      'You inspected the shelf. Take the same underwater passage back to Gulchehra at the bell.');
    if (flag(s, H.raised)) return local(
      'Дождись, пока створка всплывёт. Встань на неё под отметками и сними оттиск.',
      'То боло баромадани палла мунтазир шав. Болои он, зери нишонаҳо, истода нақшро ба коғаз гир.',
      'Wait for the shutter to reach the top. Stand on it below the marks to take a rubbing.');
    return local(
      'На лестнице западнее кухни нырни к скобе под створкой. Отцепи её под водой.',
      'Дар зинаҳои ғарби ошхона ба қулфаки зери палла ғӯта зан. Онро зери об раҳо кун.',
      'At the stairs west of the kitchen, dive to the catch beneath the shutter and release it underwater.');
  },
  get after() { return local('На новой доске отмечен рост внучки; старый косяк остался в доме.',
    'Дар тахтаи нав қади наберааш нишон шудааст; чаҳорчӯбаи кӯҳна дар хона монд.',
    'The new board marks her granddaughter’s height. The old doorframe stayed in the house.'); },
  get reward() { return local('65 монет и доска роста у звонка', '65 танга ва тахтаи қад назди занг', '65 coins and a growth board at the bell'); },
}, {
  id: 'flood_record', giver: 'sitora',
  get name() { return local('Девятая строка', 'Сатри нӯҳум', 'The Ninth Line'); },
  known: s => !atlas && item(s, 'flood_record'),
  done: s => !atlas && item(s, 'flood_record') && finished(s, 'flood_record'),
  hint: () => local('Отнеси найденный журнал Ситоре на Пирс.',
    'Дафтари ёфтаатро ба Ситора дар бандар баргардон.', 'Bring the recovered logbook to Sitora at the Pier.'),
  get after() { return local('Ситора вернула вычеркнутое имя в список спасённых.',
    'Ситора номи хатзадаро ба рӯйхати наҷотёфтагон баргардонд.',
    'Sitora restored the crossed-out name to the list of survivors.'); },
  get reward() { return local('60 монет, стенд памяти на Пирсе',
    '60 танга ва лавҳаи ёдбуд дар бандар', '60 coins and the memorial at the Pier'); },
}, {
  id:'mill_flour',giver:'halim',
  get name(){return local('Последний помол','Охирин ордкунӣ','The Last Milling');},
  known:s=>!atlas&&(flag(s,'q:mill_flour')>0||item(s,'mill_flour')),
  done:s=>!atlas&&finished(s,'mill_flour'),
  hint:s=>{
    if(item(s,'mill_flour'))return flag(s,MILL_DRIVE_RETURN)>0&&
      millBagChuteLinked(getRoom(MILL_DRIVE_ROOM),getRoom(MILL_BAG_CHUTE_ROOM),getRoom(MILL_SLUICE_ROOM))
      ? local('Верни мешок Халиму на склад. Из Привода мешочный спуск выводит к Лотку.',
        'Халтаро ба анбор, назди Ҳалим баргардон. Новаи халтаҳо аз Гардонанда ба новаи дандонадор мебарад.',
        'Return the sack to Halim at the Store. The sack chute leads from the Drive to the Sluice.')
      : local('Верни мешок Халиму. Мельничный склад над Перевалом, по деревянным настилам.',
        'Халтаро ба Ҳалим баргардон. Анбори осиёб болои Ағба аст; аз тахтаҳо боло рав.',
        'Return the sack to Halim in the mill store. Climb the boards above the Pass.');
    const store=getRoom(MILL_STORE_ROOM);
    if(store&&isAuthoredMillStore(store)&&store.rows[0]?.[14]==='#')return local(
      'Заказ взят. Верхний лоток пока завален. От Халима можно спуститься на Перевал по средним доскам.',
      'Фармоиш гирифта шуд. Новаи боло ҳанӯз баста аст. Аз назди Ҳалим бо тахтаҳои миёна ба Ағба фуро.',
      'Order taken. The upper chute is still blocked. The middle boards lead back to the Pass.');
    const sluice=getRoom(MILL_SLUICE_ROOM);
    if(sluice&&isAuthoredMillSluice(sluice)&&sluice.rows[0]?.[14]==='#')return local(
      'Зубчатый лоток над подъёмником склада, нужен двойной прыжок. Выше путь к колесу пока завален.',
      'Новаи дандонадор болои бардораки анбор аст; ҷаҳиши дугона лозим. Роҳи боло ба чарх ҳанӯз баста аст.',
      'Use Double Jump above the store hoist to enter the Toothed Sluice. The way to the wheel beyond it is still blocked.');
    const shaft=getRoom(MILL_COUNTERWEIGHT_ROOM);
    if(shaft&&isAuthoredMillCounterweight(shaft)&&shaft.rows[8]?.[59]==='#')return flag(s,MILL_COUNTERWEIGHT_CLUTCH)>0
      ? local('Муфта включена. До привода ещё не добраться; можно вернуться к Халиму через Лоток.',
        'Муфта фаъол аст. Роҳи гардонанда ҳанӯз баста аст; аз нова назди Ҳалим баргард.',
        'The coupling is engaged. The drive is still inaccessible; return to Halim through the tray room.')
      : local('Над Зубчатым лотком есть Шахта противовеса. Муфта ждёт на верхней площадке.',
        'Болои новаи дандонадор нақби борсанг аст. Муфта дар рафи боло аст.',
        'The counterweight shaft is above the Toothed Sluice. The coupling is at the upper station.');
    const drive=getRoom(MILL_DRIVE_ROOM);
    if(drive&&isAuthoredMillDrive(drive)){
      if(!flag(s,MILL_COUNTERWEIGHT_CLUTCH))return local(
        'Над Лотком Шахта противовеса. Пока муфта свободна, ремень у колеса провисает.',
        'Болои нова нақби борсанг аст. То муфта озод аст, тасмаи чарх суст мемонад.',
        'The Counterweight Shaft is above the tray. The wheel belt is slack until the coupling is engaged.');
      if(!flag(s,MILL_DRIVE_BRAKE))return local(
        'Ремень натянут. В Приводе справа от Шахты колесо всё ещё держит стопор.',
        'Тасма кашида аст. Дар гардонандаи рости нақб боздор ҳанӯз чархро нигоҳ медорад.',
        'The belt is taut. In the Drive to the right of the Shaft, the chock still holds the wheel.');
      if(millDryingLinked(drive,getRoom(MILL_DRYING_ROOM)))return local(
        'Восточная решётка Привода открыта. Мешок Халима на верхней раме галереи.',
        'Панҷараи шарқии Гардонанда боз аст. Халтаи Ҳалим дар чорчӯбаи болоии хушкхона аст.',
        'The Drive’s eastern grille is open. Halim’s sack is on the gallery’s upper rack.');
      if(drive.rows[MILL_DRIVE_LAYOUT.drying[1]]?.[MILL_DRIVE_LAYOUT.drying[0]]==='#')return local(
        'Колесо работает, сушильня ещё за кладкой. Западный выход ведёт обратно в Шахту.',
        'Чарх кор мекунад, хушкхона ҳанӯз паси девори сангист. Роҳи ғарб ба нақб бармегардад.',
        'The wheel is running, but masonry still blocks the drying gallery. The west passage leads back to the Shaft.');
    }
    return questById('mill_flour')!.hint(s);
  },
  get after(){return local('Халим приготовил хлеб для людей у моста и сам позвонил сыну.',
    'Ҳалим барои мардуми назди пул нон пухт ва худаш ба писараш занг зад.',
    'Halim baked bread for the people by the bridge and called his son himself.');},
  get reward(){return local('70 монет и хлеб на складе','70 танга ва нон дар анбор','70 coins and bread at the store');},
}];

function linkedObservatoryGallery() {
  const gallery=getRoom('p_star_shutter'), eaves=getRoom('p_star_eaves');
  if(!gallery||!eaves||!isAuthoredObservatoryShutter(gallery))return undefined;
  return previewPassages(eaves,gallery,2,0).length&&previewPassages(gallery,eaves,-1,1).length?gallery:undefined;
}

const EXPEDITION_OBSERVATORY_JOURNAL:QuestDef={
  ...OBSERVATORY_QUEST,
  get name(){return guidanceLocale(getLang(),STAR_SHUTTER_JOURNAL.title);},
  progress:s=>[+(flag(s,O.shutter)>0)+ +(flag(s,O.beacon)>0),2],
  hint:s=>{
    const lang=getLang();
    if(flag(s,O.beacon)>0)return guidanceLocale(lang,STAR_SHUTTER_JOURNAL.beacon);
    const mode=routeGuidanceMode(s.routeGuidance);
    if(observatoryBeaconLinked(getRoom('p_star_shutter'),getRoom('p_star_beacon'))&&flag(s,O.shutter)>0){
      return guidanceLocale(lang,mode==='help'?STAR_BEACON_COPY.journalHelp:STAR_BEACON_COPY.journalDark);
    }
    return guidanceLocale(lang,mode==='explore'?STAR_SHUTTER_JOURNAL.explore:
      flag(s,O.shutter)>0?STAR_SHUTTER_JOURNAL.recorded:STAR_SHUTTER_JOURNAL.hint);
  },
  get after(){return guidanceLocale(getLang(),STAR_SHUTTER_JOURNAL.after);},
  get reward(){return local(OBSERVATORY_REWARD+' монет',OBSERVATORY_REWARD+' танга',OBSERVATORY_REWARD+' coins');},
};

const EXPEDITION_SURVEY_FORK_JOURNAL:QuestDef={
  id:'tugai_survey',giver:'arzu',known:s=>flag(s,Q.quest)>0,done:s=>finished(s,'tugai_survey'),
  get name(){return guidanceLocale(getLang(),SURVEY_FORK_JOURNAL.title);},
  progress:s=>[+(flag(s,Q.bridge)>0)+ +(flag(s,Q.reeds)>0)+ +(flag(s,Q.route)>0),3],
  hint:s=>{
    const mode=routeGuidanceMode(s.routeGuidance);
    const key=flag(s,Q.route)>0&&flag(s,Q.bridge)>0&&flag(s,Q.reeds)>0?'report':
      !(flag(s,Q.bridge)>0&&flag(s,Q.reeds)>0)?'lookout':mode==='explore'?'explore':mode==='help'?'help':'notes';
    return guidanceLocale(getLang(),SURVEY_FORK_JOURNAL[key]);
  },
  get after(){return guidanceLocale(getLang(),SURVEY_FORK_JOURNAL.after);},
  get reward(){return local(SURVEY_REWARD+' монет',SURVEY_REWARD+' танга',SURVEY_REWARD+' coins');},
};

const ashtCampKnown=(s:SaveData)=>s.visited.includes(ASHT_CAMP_ROOM);
const campLambs=(s:SaveData)=>LAMB_IDS.filter(id=>flag(s,'lamb:'+id)>0).length;
const EXPEDITION_ASHT_CAMP_JOURNAL:QuestDef[]=[
  {
    id:'lambs',giver:'umed',known:s=>ashtCampKnown(s)&&flag(s,'talk:u1')>0,
    done:s=>ashtCampKnown(s)&&flag(s,'lambs:reward')>0,
    progress:s=>[campLambs(s),LAMB_IDS.length],
    get name(){return ASHT_CAMP_JOURNAL.flock[getLang()];},
    hint:s=>(campLambs(s)===LAMB_IDS.length?ASHT_CAMP_JOURNAL.flockReady:ASHT_CAMP_JOURNAL.flockNow)[getLang()],
    get after(){return ASHT_CAMP_JOURNAL.flockDone[getLang()];},
    get reward(){return ASHT_CAMP_WORDS[getLang()].heart;},
  },
  {
    id:ASHT_WATER_ID,giver:'umed',known:s=>ashtCampKnown(s)&&flag(s,A.quest)>0,
    done:s=>ashtCampKnown(s)&&finished(s,ASHT_WATER_ID),
    progress:s=>[+(flag(s,A.pin)>0)+ +(flag(s,A.flowing)>0),2],
    get name(){return ASHT_CAMP_WORDS[getLang()].quest;},
    hint:s=>{
      const lang=getLang();
      if(flag(s,A.flowing)>0)return ASHT_CAMP_JOURNAL.flowing[lang];
      if(!ashtSaltLinked(getRoom(ASHT_CAMP_ROOM),getRoom('a_salt')))return ASHT_CAMP_JOURNAL.still[lang];
      const mode=routeGuidanceMode(s.routeGuidance),pin=flag(s,A.pin)>0;
      const note=pin?(mode==='help'?'socketHelp':'socket'):mode==='help'?'pinHelp':mode==='hints'?'pin':'problem';
      return ASHT_SALT_JOURNAL[note][lang];
    },
    get after(){return ASHT_CAMP_JOURNAL.reported[getLang()];},
    get reward(){return ASHT_CAMP_WORDS[getLang()].coins;},
  },
];

// The restored eight-envelope chain is playable again, but its archived
// note must not retroactively revoke 100% or the old errands achievement.
const EXPEDITION_LETTERS_NOTE:QuestDef={
  id:'letters',giver:'rafik',
  get name(){return lettersQuestName(getLang());},
  known:s=>errandState(s,'q:letters')===1,
  done:s=>errandState(s,'q:letters')===2,
  progress:s=>[deliveredEnvelopeCount(s),LETTERS.length],
  hint:s=>{
    const n=deliveredEnvelopeCount(s);
    return n===LETTERS.length?local('Все восемь писем вручены. Найди Рафика и расскажи ему об этом.',
      'Ҳар ҳашт нома расид. Рафиқро ёфта ба ӯ хабар деҳ.','All eight letters delivered. Find Rafik and tell him.'):
      local(`Вручено ${n} из 8. Ищи потерянные письма и вручай их лично адресатам; после восьмого найди Рафика.`,
        `${n} аз 8 расид. Номаҳои гумшударо ёфта ба соҳибонашон расон; баъди ҳаштум Рафиқро ёб.`,
        `${n}/8 delivered. Find the lost letters and hand them to their addressees; report to Rafik after the eighth.`);
  },
  get after(){return local('Все восемь писем дошли. Рафик выдал обещанное сердце.',
    'Ҳар ҳашт нома расид. Рафиқ дили ваъдакардаашро дод.','All eight letters arrived. Rafik gave the promised heart.');},
  get reward(){return local('+1 сердце · архивное поручение','+1 дил · супориши бойгонӣ','+1 heart · archived errand');},
};
/** Название для всплывающей карточки: как в журнале текущего мира. */
export function questTitle(id:string):string{
  return (expedition?questsForJournal().find(q=>q.id===id):undefined)?.name??questById(id)?.name??id;
}

export function questsForJournal(): QuestDef[] {
  if(!expedition)return QUESTS;
  if(atlas)return EXPEDITION_QUESTS;
  const survey=surveyForkLookoutLinked(getRoom(SURVEY_FORK_ROOM),getRoom(SURVEY_LOOKOUT_ROOM));
  const observatory=linkedObservatoryGallery();
  const camp=getRoom(ASHT_CAMP_ROOM);
  const asht=!!camp&&isAuthoredAshtCamp(camp);
  return [...EXPEDITION_QUESTS,...EXPEDITION_SIDE_JOURNAL,EXPEDITION_LETTERS_NOTE,
    ...(fannJournalLinked()?[EXPEDITION_FANN_JOURNAL]:[]),...(sharifJournalLinked()?[EXPEDITION_SHARIF_JOURNAL]:[]),...(yarnJournalLinked()?[EXPEDITION_YARN_JOURNAL]:[]),...(observatory?[EXPEDITION_OBSERVATORY_JOURNAL]:[]),
    ...(survey?[EXPEDITION_SURVEY_FORK_JOURNAL]:[]),...(asht?EXPEDITION_ASHT_CAMP_JOURNAL:[])];
}

export type QuestState = 'unknown' | 'active' | 'done';
export function questState(s: SaveData, q: QuestDef): QuestState {
  if (q.done(s)) return 'done';
  return q.known(s) ? 'active' : 'unknown';
}
/** Выполнено и всего. */
export function questsDone(s: SaveData): [number, number] {
  // Preserve Expedition completion/achievement semantics for existing worlds.
  const quests = questsForJournal().filter(q=>q!==EXPEDITION_LETTERS_NOTE);
  return [quests.filter((q) => q.done(s)).length, quests.length];
}
registerCounter('letters', 'доставлено писем', lettersDelivered);
registerCounter('hunt', 'счёт охоты в балке', huntCount);
registerCounter('flags', 'поставлено флажков', flagsPlanted);
registerCounter('bread', 'кадров до остывания лепёшек', breadLeft);
registerCounter('edge', 'найден край света', (s) => (edgeFound(s) ? 1 : 0));

export const questById = (id: string): QuestDef | undefined => QUESTS.find((q) => q.id === id);

// ─────────── Реплики поручений ───────────
export interface QuestTalk {
  id: string;
  /** Условие на языке `story/cond.ts`. */
  when: string;
  lines: Talk;
  gift?: Gift;
  /** Можно услышать снова (Бибигул печёт новую партию). */
  repeat?: boolean;
}

const letterTalk = (to: string, lines: Talk): QuestTalk => ({
  id: 'q_let_' + to,
  when: 'item:let_' + to,
  lines,
  gift: { coins: 25 },
});

export const QUEST_TALKS: Record<string, QuestTalk[]> = isClassic95() ? CLASSIC95_TALKS : {
  umed: [
    {
      id: 'q_asht_water_done', repeat: true, when: 'flag:' + A.flowing + ' & quest:asht_water=active',
      lines: [
        ['hero', 'Потекло. Рассол остался в озере, чистая вода идёт из цистерны.'],
        ['umed', 'Я думал, если молча починю, мама не узнает, что я забыл чеку.'],
        ['hero', 'Кран теперь держится. А маме что скажешь?'],
        ['umed', 'Спрошу, как она сама его чинит. Странно: я целый день ждал, чтобы она не пришла. А теперь жду, чтобы показать.'],
        ['umed', 'Хуршед о тебе спрашивал. Если пойдёшь мимо, загляни: он в кошаре за урюковым садом.'],
      ],
      gift: { done: ASHT_WATER_ID, coins: ASHT_WATER_REWARD },
    },
    {
      id: 'q_asht_water_start', repeat: true, when: 'talk:u1 & has:swim & quest:asht_water=none & (lambs < 5 | flag:lambs:reward)',
      lines: [
        ['umed', 'Слышишь у загона? Ни капли. Мама доверила мне открыть воду. А я уронил чеку от крана. Без неё рукоять соскальзывает.'],
        ['hero', 'Далеко упала?'],
        ['umed', 'На дно солёной чаши, ближе к правому краю. Выглядит как медное колечко. Кран на настиле правого берега, у глиняного бака. Там вода чистая, с гор.'],
        ['umed', 'Можешь достать? Пока никто не видит, что я не справился.'],
      ],
      gift: { quest: ASHT_WATER_ID },
    },
  ],
  halim: [
    {
      id: 'q_mill_return', when: 'item:mill_flour & !quest:mill_flour=done',
      lines: [
        ['hero', 'Зерно сухое. На мешке два имени. На ручке для второго человека краска совсем стёрлась.'],
        ['halim', 'Юсуф. Сын. В Душанбе учится. А я велел вернуться: мельница всё равно твоя. Даже не спросил, нужна ли ему.'],
        ['hero', 'А имя оставил?'],
        ['halim', 'Думал, приедет, увидит — останется. Пока работал за двоих. Вот колесо и решило, что с него хватит.'],
        ['hero', 'Куда отнести муку?'],
        ['halim', 'Тем, кто у моста. Без платы. А сыну я сам позвоню. Спрошу, как он. Не когда вернётся.'],
        ['halim', 'Первую лепёшку оставлю здесь. Вдруг заедет. Просто так.'],
      ],
      gift: { done: 'mill_flour', coins: 70, heal: true },
    },
    {
      id: 'q_mill_after', when: 'quest:mill_flour=done', repeat: true,
      lines: [
        ['halim', 'Дозвонился. Сначала про мотор спорили. Потом он спросил, ел ли я.'],
        ['halim', 'Завтра заедет. Мотор привезёт. Ну и ладно, пусть привозит.'],
      ],
      gift: { heal: true },
    },
    {
      id: 'q_mill_start', when: '!quest:mill_flour=done', repeat: true,
      lines: [
        ['halim', 'Слышишь? Нет? Вот и я. Колесо третий день молчит. А люди у моста хлеб ждут.'],
        ['hero', 'Что заклинило?'],
        ['halim', 'Муфта в Шахте противовеса. Включи рычаг наверху. За шахтой привод: стопор выбивается только сверху.'],
        ['halim', 'Ремень поднимет решётку сушильни. Там последний сухой мешок, высоко над зубьями. Сними, пока не отсырел.'],
        ['hero', 'А сам туда как ходил?'],
        ['halim', 'Не сам. Раньше вдвоём ходили.'],
      ],
      gift: { quest: 'mill_flour' },
    },
  ],
  sitora: [
    {
      id: 'q_flood_return', when: 'item:flood_record & !quest:flood_record=done',
      lines: [
        ['sitora', 'Ты нашёл журнал. Дай посмотрю страницу с красной ниткой.'],
        ['hero', 'В списке спасённых восемь человек. Девятая строка зачёркнута. Ситора, семь лет.'],
        ['sitora', 'Я. Меня вынесли последней. Мать осталась у окна.'],
        ['hero', 'Почему твоё имя вычеркнули?'],
        ['sitora', 'Я сама попросила. Каждый раз, когда называли спасённых, мне казалось, что её оставили вместо меня. Потом перестала помнить, кого жду.'],
        ['hero', 'Вернуть строку?'],
        ['sitora', 'Верни. Ей было бы больно увидеть, что я всю жизнь вычёркиваю её дочь.'],
        ['sitora', 'Помоги прикрепить страницу к стенду. Лампу положи рядом. Сама прочитаю.'],
      ],
      gift: { done: 'flood_record', coins: 60, flag: 'lake_names_restored' },
    },
    {
      id: 'q_flood_after', when: 'quest:flood_record=done', repeat: true,
      lines: [
        ['sitora', 'Ситора, семь лет. Спасена. Мать — Меҳринисо. Теперь дочитываю до конца.'],
        ['sitora', 'Свет вернул имя. А произнести его мне пришлось самой.'],
      ],
    },
    {
      id: 'q_flood_start', when: '!quest:flood_record=done', repeat: true,
      lines: [
        ['sitora', 'Я опять слышу стук в окно. Под водой ведь некому стучать.'],
        ['hero', 'Это может быть затвор?'],
        ['sitora', 'В Кессонах и западной нише водосброса стоят засовы. Сбей их, поток отпустит решётку аварийной полки.'],
        ['sitora', 'Там остался журнал разлива. Принеси. Я не прошу никого искать на дне. Только бумагу.'],
      ],
      gift: { quest: 'flood_record' },
    },
  ],
  rafik: [
    {
      id: 'q_letters_done',
      when: 'letters >= 8 & !quest:letters=done',
      lines: [
        ['rafik', 'Все восемь? Вручены?! Ты за неделю сделал мою годовую норму. И норму моего сменщика.'],
        ['rafik', 'Диспетчер прислал премию. Мне. Сказал: «Растёшь». Я не стал его расстраивать.'],
        ['hero', 'Ты отдаёшь мне свою премию?'],
        ['rafik', 'Половину. Вторую я уже потерял.'],
      ],
      gift: { heart: true, done: 'letters' },
    },
    {
      id: 'q_letters',
      when: 'talk:r1 & !quest:letters=done',
      lines: [
        ['rafik', 'Раз уж мы коллеги. Посылку я потерял одну. А писем — восемь.'],
        ['rafik', 'Сумка лопнула где-то между базаром и небом. А письмо — оно как кошка: забьётся в щель и молчит. Где стена отзывается пустотой, там и смотри.'],
        ['hero', 'А адресаты?'],
        ['rafik', 'На конвертах. Найдёшь — вручи сам. Чаевые твои, позор мой. Всё по-честному.'],
      ],
      gift: { quest: 'letters' },
    },
  ],
  kampir: [
    letterTalk('kampir', [
      ['hero', 'Вам открытка. Из Варзоба.'],
      ['kampir', '«Тётя, я занят. То есть приеду. Ҳамид». Сорок лет одно и то же! Только почерк меняется.'],
      ['kampir', 'В этот раз «приеду» с нажимом. Видишь, бумагу продавил? Значит, собирается. Держи за труды.'],
    ]),
    {
      id: 'q_bread',
      when: 'talk:k2 & quest:bread=none',
      lines: [
        ['kampir', 'Курьер, говоришь? Тогда вот тебе работа по специальности.'],
        ['kampir', 'В руинах, на старом рынке, сидит Нанай-вандак. Купец. Тысячу лет не ел горячего. Ты бы видел, как он смотрел на мой узелок.'],
        ['hero', 'Он же тень. Тени не едят.'],
        ['kampir', 'Зато нюхают. А пахнет лепёшка, пока горячая. Беги! Через воду пойдёшь — узелок над головой.'],
      ],
      gift: { quest: 'bread', timer: 'bread' },
    },
    {
      id: 'q_bread_again',
      repeat: true,
      when: 'quest:bread=active & !bread',
      lines: [['kampir', 'Остыли? Так и знала: заболтался с кем-нибудь. Держи свежие. И бегом, бегом!']],
      gift: { timer: 'bread' },
    },
  ],
  sogdian: [
    {
      id: 'q_bread_done',
      when: 'quest:bread=active & bread',
      lines: [
        ['hero', 'Доставка. Лепёшки от Бибигул. Горячие.'],
        ['sogdian', 'Горячие… Дай подержу. Тысячу лет руки мёрзли.'],
        ['sogdian', 'Съесть не могу. Понюхал — и будто домой к ужину успел. Вот плата. Монеты старые, но золото не черствеет.'],
      ],
      gift: { coins: 120, done: 'bread' },
    },
    letterTalk('sogdian', [
      ['hero', 'Вам письмо. Ему, кажется, тысяча лет.'],
      ['sogdian', '«Долг за шёлк верну в четверг. Вахшувар». Тысячу лет жду этот четверг!'],
      ['sogdian', 'Но дошло же. Почта у вас медленная, зато упрямая. Мастер бы оценил: сам такой.'],
    ]),
  ],
  baliqchi: [
    {
      id: 'q_float_done',
      when: 'item:float & !quest:float=done',
      lines: [
        ['hero', 'Этот?'],
        ['baliqchi', 'Он! Красный, с зазубриной. Дед им сома на сорок кило взял. Или на четыре. Сом растёт с каждым рассказом, я за ним не поспеваю.'],
        ['baliqchi', 'Держи. Выловил когда-то: половинка сердца. Вторую сам ищи — я и первую-то не искал.'],
      ],
      gift: { shard: true, done: 'float' },
    },
    letterTalk('baliqchi', [
      ['hero', 'Письмо. С озера.'],
      ['baliqchi', '«Пирс сам себя не починит. Лепёшки стынут». И подпись: «Тётя». Будто я по слову «стынут» не узнаю.'],
      ['baliqchi', 'Отвечать не буду. Рыба не ждёт… Ладно. Отвечу. В четверг.'],
    ]),
    {
      id: 'q_float',
      when: '(talk:f1 | talk:f3) & quest:float=none & !item:float',
      lines: [
        ['baliqchi', 'Беда. Щука утащила поплавок. Счастливый. Дедов.'],
        ['baliqchi', 'Щука нагулялась в реке и ушла в Камыши на Искандеркуле. Ищи на дне, под корягой. У неё там, считай, сервант.'],
        ['baliqchi', 'Сам бы сплавал, да рыбак должен быть сухой. Это примета. Я её сам придумал, но держусь.'],
      ],
      gift: { quest: 'float' },
    },
  ],
  safar: [
    {
      id: 'q_hunt_done',
      when: 'quest:hunt=active & hunt >= 12',
      lines: [
        ['safar', 'Двенадцать. Сходится. На рассвете пришли олени: семь голов и телёнок. Телёнка я раньше не видел.'],
        ['safar', 'Запишу: «Курьер. Одна особь. Полезен». Выше в журнале только «не обнаружен». Держи, это с кордона.'],
      ],
      gift: { shard: true, coins: 40, done: 'hunt' },
    },
    {
      id: 'q_hunt',
      when: 'talk:sf1 & quest:hunt=none',
      lines: [
        ['safar', 'Олени третью ночь не идут к воде. Тени распугали. Запись есть, мер не принято.'],
        ['safar', 'Мне стрелять нельзя: заповедник. Тебе тоже. Но у тебя лампа, а про лампу в правилах ничего.'],
        ['safar', 'Прогони дюжину — здесь, в балке. Я посчитаю. Я всё считаю: больше некому.'],
      ],
      gift: { quest: 'hunt' },
    },
  ],
  alpinist: [
    {
      id: 'q_flags_done',
      when: 'quest:flags=active & flags >= 3',
      lines: [
        ['alpinist', 'Все три? Вижу, вижу — стоят! Башня, гнездо, стена.'],
        ['alpinist', 'Теперь это не просто горы. Это знакомые. С ними можно на «ты».'],
        ['alpinist', 'Держи — сосуд из-под ледниковой воды. Свету в нём просторно, я проверяла фонариком.'],
      ],
      gift: { vessel: true, done: 'flags' },
    },
    letterTalk('alpinist', [
      ['hero', 'Письмо из федерации альпинизма.'],
      ['alpinist', '«Ваше восхождение одобрено. Срок действия — прошлый год».'],
      ['alpinist', 'Гора ждала дольше. Подождёт и федерация. Но спасибо: буду знать, что мне уже было можно.'],
    ]),
    {
      id: 'q_flags',
      when: '(talk:a2 | talk:a3) & quest:flags=none',
      lines: [
        ['alpinist', 'Я ставлю флажки там, куда долезла. Не для славы: гора с флажком — уже знакомая гора.'],
        ['alpinist', 'Три места остались без меня: карниз телебашни, Орлиное гнездо над Варзобом и стена Хисора. Там сложены каменные туры — мимо не пройдёшь.'],
        ['alpinist', 'Держи три флажка. Поставишь — я увижу. У меня бинокль и много свободного времени между погодой.'],
      ],
      gift: { quest: 'flags' },
    },
  ],
  bobo: [
    {
      id: 'q_chain_done',
      when: 'item:path & !quest:chain=done',
      lines: [
        ['hero', 'От Зухры. Тропа от чайханы до ворот Хисора.'],
        ['bobo', 'Короче, чем я помнил… Страх рисует дороги с запасом.'],
        ['bobo', 'Термос ушёл чаем, а вернулся картой. Намёк я понял, не слепой. А это тебе — за ноги.'],
      ],
      gift: { vessel: true, done: 'chain' },
    },
    letterTalk('bobo', [
      ['hero', 'Вам письмо. Из водоканала.'],
      ['bobo', '«Счёт за воду на самовар. За сорок лет. Просим погасить до четверга». Хм.'],
      ['bobo', 'Передай им: чай был общий. Пусть делят на весь город.'],
    ]),
    {
      id: 'q_chain',
      when: 'bosses >= 1 & talk:b1 & quest:chain=none',
      lines: [
        ['bobo', 'Есть в пещерах один, Вадим. Третью неделю под землёй. Без чая человек дичает, я видел.'],
        ['bobo', 'Вот термос. Отнеси. А что он даст взамен — неси дальше, не мне.'],
        ['bobo', 'В горах вещи ходят из рук в руки. Обратно всегда приходит что-то другое. Иногда — то, что нужно.'],
      ],
      gift: { quest: 'chain', give: 'thermos' },
    },
  ],
  spelunker: [
    {
      id: 'q_chain_1',
      when: 'item:thermos',
      lines: [
        ['hero', 'Чай. От Бобо Сафара.'],
        ['spelunker', 'Горячий!.. Я уже забыл, что вода бывает не со стен.'],
        ['spelunker', 'Взамен — кристалл. Чистый, как совесть первокурсника. Отнеси Фарходу в обсерваторию: он линзу просил, а я всё «потом».'],
      ],
      gift: { give: 'crystal' },
    },
    letterTalk('spelunker', [
      ['hero', 'Вадим, вам письмо. От мамы.'],
      ['spelunker', '«Вадик, в пещере сыро. Ты надел шапку?»'],
      ['spelunker', 'Не надел. Не говори ей. Три недели под землёй, тьма, обвалы — а страшно всё равно маму.'],
    ]),
    {
      id: 'q_fann_trail_done',
      when: 'quest:fann_trail=active & flag:' + F.rope,
      lines: [
        ['hero', 'Обход сухой, верёвка держится. У всех креплений по две насечки.'],
        ['spelunker', 'Так метила Мавлуда. Я в отчёте написал «нашёл запасной лаз». Она ведь вела, просто шла позади и мел подавала.'],
        ['spelunker', 'В новой копии будет «маршрут Мавлуды». А мой старый доклад пусть полежит без обложки.'],
      ],
      gift: { coins: FANN_TRAIL_REWARD, done: 'fann_trail' },
    },
    {
      id: 'q_fann_trail_start',
      when: 'has:light & quest:fann_trail=none & (!boss:dark | talk:v3)',
      lines: [
        ['spelunker', 'Пропустил людей к короткому выходу по своей схеме. Их окликнули уже у воды: после обвала моя стрелка вела в тупик.'],
        ['spelunker', 'Мавлуда оставляла метки мелом. Я переписал крупные стрелки, а мелкие насечки пропустил. С твоим чароғом их ещё можно прочесть.'],
        ['spelunker', 'Налево из Мышиного зала. Сверь путь и закрепи верёвку там, где под ногами сухо. На моей схеме больше ничего не рисуй на веру.'],
      ],
      gift: { quest: 'fann_trail' },
    },
  ],
  astronom: [
    {
      id: 'q_chain_2',
      when: 'item:crystal',
      lines: [
        ['hero', 'Кристалл от Вадима. Вместо линзы.'],
        ['astronom', 'Сквозь него звёзд вдвое больше! Или у меня двоится. Неважно: с двойными веселее.'],
        ['astronom', 'Взамен — карта неба. Отнеси Зухре. Десять лет рисует землю, головы не поднимает. Пусть хоть раз глянет, что у неё над полями.'],
      ],
      gift: { give: 'starmap' },
    },
    letterTalk('astronom', [
      ['hero', 'Вам из академии.'],
      ['astronom', '«В анкете, в графе о близких, у вас прочерк. Просим уточнить до четверга».'],
      ['astronom', 'Сорок лет прочерк. А теперь, пожалуй, уточню. Тебя как записать, курьер?'],
    ]),
    {
      id: 'q_observatory_done',
      when: 'quest:observatory=active & flag:' + O.beacon,
      lines: [
        ['hero', 'Снизу ответили дважды. Вы это отметите?'],
        ['astronom', 'Я тут сорок лет пишу, что видел в небе. Сегодня запишу, что кто-то внизу увидел меня.'],
        ['astronom', 'Оставим гореть. Про звёзды можно поговорить, когда они доберутся и снимут мокрые сапоги.'],
      ],
      gift: { coins: OBSERVATORY_REWARD, done: 'observatory' },
    },
    {
      id: 'q_observatory_start',
      when: 'has:hook & has:light & quest:observatory=none',
      lines: [
        ['astronom', 'Я попросил Мадину закрыть нижний фонарь. Его дым шёл прямо в трубу. Она спросила, как теперь искать тропу в снегу. Я ей не ответил.'],
        ['astronom', 'За куполом есть старая сигнальная лампа. До неё два кольца. Только не борись со ставней: пережди порыв и зафиксируй её.'],
        ['astronom', 'У линзы подержи чароғ. Один тёплый огонь сверху. Если кто-то ещё идёт, внизу ответят два раза.'],
      ],
      gift: { quest: 'observatory' },
    },
  ],
  bolo: [
    {
      id: 'q_chain_3',
      when: 'item:starmap',
      lines: [
        ['hero', 'Карта неба. От Фархода.'],
        ['bolo', 'Небо?! Десять лет думала, что сверху у карты просто поля…'],
        ['bolo', 'Тогда и от меня — по цепочке. Отнеси Бобо Сафару: тропа от чайханы до ворот Хисора. Он её сорок лет помнит втрое длиннее, чем она есть.'],
      ],
      gift: { give: 'path' },
    },
    {
      id: 'q_edge_done',
      when: 'talk:z1 & edge & !quest:edge=done',
      lines: [
        ['hero', 'Нашёл край света. Там табличка.'],
        ['bolo', 'Табличка?! Значит, кто-то дошёл раньше. И даже раньше общества!'],
        ['bolo', 'Отмечаю. И пишу им: «Край найден. Дует». Держи гонорар первооткрывателя. Второго, но всё равно.'],
      ],
      gift: { coins: 100, done: 'edge' },
    },
    letterTalk('bolo', [
      ['hero', 'Вам письмо из Географического общества.'],
      ['bolo', '«Карта принята. Просим указать, где край света». Опять!'],
      ['bolo', 'Десять лет отвечаю: «уточняется». Найдёшь край — мне первой, ладно? Не им.'],
    ]),
    {
      id: 'q_edge',
      when: 'talk:z1 & quest:edge=none & !edge',
      lines: [
        ['bolo', 'Географическое общество десять лет спрашивает, где край света. Вежливо. С печатью.'],
        ['bolo', 'Горы кончаются на востоке, за Ветреным уступом Памира. Дальше у меня белый лист. Я туда даже карандашом боюсь.'],
        ['bolo', 'Сходи, а? Если край есть — он там. Только за поля карты не свались.'],
      ],
      gift: { quest: 'edge' },
    },
  ],
};

/** Реплика поручения, которую этот человек готов сказать сейчас. */
export function questTalk(s: SaveData, npc: string): QuestTalk | undefined {
  return QUEST_TALKS[npc]?.find((t) => test(t.when, s) && (t.repeat || !s.flags['talk:' + t.id]));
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
  mill_flour: 'Мешок сухого зерна',
  flood_record: 'Журнал разлива',
  thermos: 'Термос чая',
  crystal: 'Кристалл',
  starmap: 'Звёздная карта',
  path: 'Тропа до ворот',
  float: 'Счастливый поплавок',
};
