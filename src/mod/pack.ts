import { expedition } from '../world/expedition-mode';
/**
 * Набор игры — один JSON-файл с правками поверх встроенной игры: сюжет, комнаты, числа, облик.
 * Его делает редактор (отдельный закрытый репозиторий, только у разработчика), а игра применяет при запуске (`load.ts`).
 *
 *   texts  — одиночные строки по ключам каталога: имена, таблички, фрески, зоны, концовки…
 *   talks  — существующие разговоры: новые реплики и (осторожно) новое условие
 *   idle   — дежурные фразы персонажа (список целиком)
 *   extra  — новые разговоры: у кого, когда (условие), что говорят, что дают
 *   cast   — новые жители: id и с кого списан облик (дальше правится значениями)
 *   rooms  — комнаты целиком: изменённые встроенные и новые
 *   values — числа, цвета и выбор по ключам каталога значений (`values.ts`)
 *
 * Набор ничего не ломает: неизвестные ключи и разговоры пропускаются с предупреждением,
 * а ошибки (кривое условие, незнакомый говорящий, комнаты внахлёст) не дают набору примениться вообще.
 */
import { TRACKS } from '../audio/music';
import { hasGlyph, wrapText } from '../gfx/font';
import { FRESCOES, NPCS, SONG, type Talk } from '../game/lore';
import { ITEM_NAMES, letterItem, LETTERS, QUESTS } from '../game/quests';
import { ENEMY_TUNE } from '../game/tune';
import { LOOKS, lookOf } from '../gfx/looks';
import { decorationIssues } from '../gfx/scenery';
import { ABILITY_INFO } from '../story/abilities';
import { BOSS_NAMES } from '../story/bosses';
import { FIT_TALK, roomTextEntries, speakerIds, talkEntries, textEntries, type Fit, type TalkEntry } from '../story/catalog';
import { checkCond, condRefs, COUNTERS, parseCond, type Node } from '../story/cond';
import { CELL_H, CELL_W, ownsCell, checkRoomShape, DEFAULT_LEGEND, TILE_CHARS, type EntDef, type RoomDef } from '../world/room';
import { allRooms, putRoom } from '../world/world';
import { ZONES, type ZoneId } from '../world/zones';
import { valueEntries, valueIssue, type Value } from './values';

export const PACK_FORMAT = 1;

export interface ExtraTalk {
  /** У кого разговор (id персонажа). */
  npc: string;
  /** Свой id: латиница, цифры, подчёркивание. По нему игра помнит, что разговор прочитан. */
  id: string;
  when: string;
  lines: Talk;
  /** Встать перед этим разговором персонажа (иначе — в конец очереди). */
  before?: string;
  /** Подарок: монеты. */
  coins?: number;
  /** Отметка в сохранении после разговора — только `story:…`; на неё можно сослаться условием `flag:story:…`. */
  flag?: string;
}

/** Новый житель: облик и голос списаны с существующего, дальше правятся значениями `npc.<id>.…`. */
export interface CastDef {
  like: string;
}

export interface GamePack {
  format: number;
  title: string;
  author: string;
  note?: string;
  texts: Record<string, string>;
  talks: Record<string, { when?: string; lines?: Talk }>;
  idle: Record<string, string[]>;
  extra: ExtraTalk[];
  cast: Record<string, CastDef>;
  rooms: Record<string, RoomDef>;
  values: Record<string, Value>;
}
/** Прежнее имя (набор начинался с сюжета). */
export type StoryPack = GamePack;

export const emptyPack = (): GamePack => ({ format: PACK_FORMAT, title: '', author: '', texts: {}, talks: {}, idle: {}, extra: [], cast: {}, rooms: {}, values: {} });

/** В наборе есть хоть что-то. */
export function packSize(p: GamePack): number {
  return Object.keys(p.texts).length + Object.keys(p.talks).length + Object.keys(p.idle).length + p.extra.length + Object.keys(p.cast).length + Object.keys(p.rooms).length + Object.keys(p.values).length;
}

/** Типы сущностей, которые умеет ставить игра (`game/spawn.ts`, `game/spawnextra.ts`). */
export const ENT_TYPES = new Set([
  'start', 'save', 'coins', 'heart', 'vessel', 'shrine', 'anchor', 'crystal', 'sign', 'enemy', 'neon', 'gate', 'lamp', 'lever', 'current', 'rocks', 'platform',
  'cloth', 'marketLift', 'addressPlate', 'ashtWater', 'caveBrace', 'lakeEcho', 'floodRecord', 'floodMachinery', 'millBrake', 'millCargo', 'millDrive', 'millScenery', 'songEcho', 'sogdEvacuation', 'sogdMemory', 'sogdRail', 'threshold', 'sogdDaylight', 'marketMeasure', 'tugaiSurvey', 'rafikRating', 'floodedHome', 'homeRaft', 'cityName', 'roadToVarzob', 'roadCarriage', 'echoDial', 'rescueAnchor', 'reliefReturnAnchor', 'rescueWinch', 'rescueShelter', 'sealTrial', 'hisorLedger', 'hisorAfterwatch', 'watchRelief', 'finaleKeeper', 'dispatchBoard', 'lastCall', 'dispatchPad', 'dispatchSprint', 'riverBrake', 'riverSignal', 'cliffBrace', 'cliffStep', 'fannTrail', 'observatory', 'pamirWatchRoute', 'returnVane', 'returnWindow', 'watchSaddle', 'lakeGuide',
  'dryerBelt', 'dryerGear', 'dryerLadder', 'vaneMeasure', 'vaneWeight', 'vaneCounterweight', 'nestLedgeLantern',
  'fifthRating', 'potterBowls', 'waterlineMark', 'tugaiRework',
  'spring', 'bubbles', 'seal', 'whisper', 'secret', 'hint', 'lightbolt', 'shade', 'boss', 'npc', 'fresco', 'merchant', 'sheep', 'lamb', 'qitem', 'flagspot', 'pen',
  // Authored Expedition actors imported through packs: recognised type does
  // not imply an arbitrary placement is legal (spawn guards still decide).
  // This registry drives diagnostics only, not the editor's palette.
  'ashSamples', 'ashWorkbench', 'ashtClosetTrial', 'ashtWheelTrial', 'beachSafety', 'beachShoreWindow',
  'bellowsHaulRail', 'birdLookout', 'chalkEcho', 'clayMatrix', 'cloudLookout', 'cottonBaleTrial',
  'dyeRoute', 'dyeTable', 'fabricSail', 'fannAirBubbles', 'fannBellows', 'fannChainTrial',
  'fannGlassTrial', 'fannOiler', 'fannOilerBell', 'fannPaperTrial', 'fannPipeTrial', 'fannSaltCage',
  'fannSaltCall', 'fannToolsSort', 'fannWavesTrial', 'flumeDrive', 'flumeLowerShaft', 'frameView',
  'galleryEcho', 'gullyReliefVent', 'hisorThroneHatchLever', 'hisorThroneKeeper', 'hornCall', 'kilnTrial',
  'lakeChimeTrial', 'lakeDoorHook', 'lakeDoorTrial', 'lakeHornEcho', 'lensShaftShutter', 'lensShaftSignal',
  'lensShutterControl', 'lineSighting', 'millRoofRig', 'moorFare', 'pamirCampCloth', 'pamirCopperTrial',
  'pamirMailbagTrial', 'pamirRoadTruck', 'pamirTrackContinuous', 'pamirTrackGlove', 'pamirTrackGust', 'pamirTrackIceRebound',
  'pamirTrackLee', 'pamirTrackOverhang', 'pamirTrackRings', 'pamirTrackShadow', 'pamirTrackSnow', 'pamirTrackTrial',
  'postBasket', 'postBasketLever', 'potterRest', 'reedHeavyBundle', 'reedLightBundle', 'reedRustle',
  'retakeTrace', 'riggerFloatPost', 'riggerKnot', 'rimCloudCacheSeam', 'rimCloudCacheTrial', 'rimCloudEndKeeper',
  'rimCloudRoadTrial', 'rimCourtCacheClaim', 'rimCourtCacheSeam', 'rimCourtEndTrial', 'rimCourtRoadTrial', 'rimEchoCacheSeam',
  'rimEchoCacheTrial', 'rimEchoEndTrial', 'rimEchoRoadTrial', 'rimKilnCacheTrial', 'rimKilnEndTrial', 'rimKilnRoadTrial',
  'rimMirrorCacheTrial', 'rimMirrorEndTrial', 'rimMirrorRoadTrial', 'rimNeonCacheClaim', 'rimNeonCacheSeam', 'rimNeonEndKeeper',
  'rimNeonRoadTrial', 'rimRidgeBoss', 'rimRidgeCacheClaim', 'rimRidgeCacheSeam', 'rimRidgeTrial', 'rimRiverCacheClaim',
  'rimRiverCacheSeam', 'rimRiverEndFerryman', 'rimRiverRoadTrial', 'rimShiftCacheClaim', 'rimShiftCacheSeam', 'rimShiftGul',
  'rimShiftRoadTrial', 'rimWindCacheClaim', 'rimWindCacheSeam', 'rimWindEndTrial', 'rimWindRoadTrial', 'ruinsCoinTrial',
  'ruinsPalmTrial', 'saltStudy', 'sharifWorkshop', 'shearsYard', 'shelterRibbons', 'shepherdSatchel',
  'sillEchoes', 'splitRootCurrent', 'splitShoreMark', 'spyLens', 'teaRest', 'tugaiMoorTrial',
  'tugaiNestBoar', 'tugaiNestPerch', 'tugaiNestTwigs', 'tugaiNetTrial', 'tugaiSpoorBoar', 'tugaiWaves',
  'tugaiWhisperTrial', 'turnDeck', 'turnPedal', 'underCutRecords', 'underLampTrial', 'underNegativeTrial',
  'underWavesTrial', 'upperPierCrane', 'upperPierWinch', 'varzobLinenTrial', 'vaultWorkshop', 'watchGullyFlap',
  'watchSaddleBasket', 'waterGaugeRope', 'windWhistlePost', 'windWhistleVeil', 'woolYarn',
]);
/** Самая большая комната — столько клеток карты в ширину и высоту. */
export const ROOM_MAX = 6;

// Long, masked expedition shafts and galleries in the atlas exceed the
// square editor preset. Bound the backing canvas independently of aspect.
export function roomLimits(r: Pick<RoomDef, 'w' | 'h' | 'footprint'>) {
  return expedition && Array.isArray(r.footprint)
    ? { width: Math.min(8, Math.floor(60 / r.h)), height: Math.min(17, Math.floor(60 / r.w)) }
    : { width: ROOM_MAX, height: ROOM_MAX };
}

function validRoomSize(r: RoomDef): boolean {
  if (!Number.isInteger(r.w) || !Number.isInteger(r.h) || r.w < 1 || r.h < 1) return false;
  const limit = roomLimits(r);
  return r.w <= limit.width && r.h <= limit.height;
}

export interface Issue {
  /** error — набор не применится; warn — применится, но стоит посмотреть. */
  level: 'error' | 'warn';
  /** Что именно: ключ текста, id разговора. */
  at: string;
  text: string;
}

/**
 * Есть ли в таблице СВОЙ ключ. Не `k in table` и не `table[k]`: у любого объекта есть унаследованные
 * `constructor`, `toString`… — набор с таким «id» проходил проверку и ронял игру при применении.
 */
const own = (table: object, k: string): boolean => Object.hasOwn(table, k);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isTalk = (v: unknown): v is Talk => Array.isArray(v) && v.every((l) => Array.isArray(l) && l.length === 2 && typeof l[0] === 'string' && typeof l[1] === 'string');

/** Что readPack отбросил при чтении: по набору (объекту), чтобы не попасть в сам файл набора. */
const READ_NOTES = new WeakMap<GamePack, Issue[]>();
/** Замечания чтения: куски файла, записанные не так, как ждёт игра, — в набор они не попали. */
export const readNotes = (p: GamePack): readonly Issue[] => READ_NOTES.get(p) ?? [];
const shape = (v: unknown): string => (v === null ? 'пусто (null)' : Array.isArray(v) ? 'список' : typeof v === 'object' ? 'запись' : typeof v === 'string' ? 'строка' : typeof v === 'number' ? 'число' : typeof v === 'boolean' ? 'да/нет' : typeof v);

/**
 * Привести что угодно (разобранный JSON) к набору; null — это вообще не набор сюжета.
 * Испорченные куски в набор не попадают, но и не пропадают молча: о каждом — замечание (readNotes, checkPack).
 */
export function readPack(raw: unknown): GamePack | null {
  if (!isObj(raw) || typeof raw.format !== 'number') return null;
  const p = emptyPack();
  const notes: Issue[] = [];
  const drop = (at: string, text: string): void => void notes.push({ level: 'warn', at, text: `в файле набора ${text} — пропущено` });
  /** Раздел набора: запись «ключ → значение»; чего-то другого в нём быть не должно. */
  const section = (name: string): [string, unknown][] => {
    const v = raw[name];
    if (v === undefined) return [];
    if (!isObj(v)) {
      drop(name, `раздел записан не так (${shape(v)} вместо записи)`);
      return [];
    }
    return Object.entries(v);
  };
  p.format = raw.format;
  if (typeof raw.title === 'string') p.title = raw.title;
  if (typeof raw.author === 'string') p.author = raw.author;
  if (typeof raw.note === 'string') p.note = raw.note;
  for (const [k, v] of section('texts')) {
    if (typeof v === 'string') p.texts[k] = v;
    else drop('texts.' + k, `текст — не строка (${shape(v)})`);
  }
  for (const [k, v] of section('talks')) {
    const at = 'talks.' + k;
    if (!isObj(v)) {
      drop(at, `разговор — не запись (${shape(v)})`);
      continue;
    }
    const t: { when?: string; lines?: Talk } = {};
    if (typeof v.when === 'string') t.when = v.when;
    else if (v.when !== undefined) drop(at, `условие — не строка (${shape(v.when)})`);
    if (isTalk(v.lines)) t.lines = v.lines.map(([w, x]) => [w, x]);
    else if (v.lines !== undefined) drop(at, 'реплики записаны не так (нужен список пар «кто, что»)');
    p.talks[k] = t;
  }
  for (const [k, v] of section('idle')) {
    const at = 'idle.' + k;
    if (!Array.isArray(v)) {
      drop(at, `фразы — не список (${shape(v)})`);
      continue;
    }
    p.idle[k] = v.filter((x): x is string => typeof x === 'string');
    if (p.idle[k]!.length !== v.length) drop(at, `не все фразы — строки (лишних ${v.length - p.idle[k]!.length})`);
  }
  if (Array.isArray(raw.extra)) {
    raw.extra.forEach((v: unknown, i) => {
      if (!isObj(v) || typeof v.npc !== 'string' || typeof v.id !== 'string' || !isTalk(v.lines)) {
        const id = isObj(v) && typeof v.id === 'string' ? ` «${v.id}»` : '';
        return drop(`extra.${i}`, `новый разговор${id} записан не так (нужны npc, id и реплики парами «кто, что»)`);
      }
      const e: ExtraTalk = { npc: v.npc, id: v.id, when: typeof v.when === 'string' ? v.when : 'always', lines: v.lines.map(([w, x]) => [w, x]) };
      if (typeof v.before === 'string' && v.before) e.before = v.before;
      if (typeof v.coins === 'number' && v.coins > 0) e.coins = Math.floor(v.coins);
      if (typeof v.flag === 'string' && v.flag) e.flag = v.flag;
      p.extra.push(e);
    });
  } else if (raw.extra !== undefined) drop('extra', `раздел записан не так (${shape(raw.extra)} вместо списка)`);
  for (const [k, v] of section('cast')) {
    if (isObj(v) && typeof v.like === 'string') p.cast[k] = { like: v.like };
    else drop('cast.' + k, 'у жителя не сказано, с кого списан облик (like)');
  }
  for (const [k, v] of section('rooms')) {
    const lost: string[] = [];
    const r = readRoom(v, lost);
    if (r) p.rooms[k] = r;
    else drop('rooms.' + k, 'комната записана не так (нужны id, zone, x, y, w, h и строки rows)');
    for (const what of lost) drop('rooms.' + k, what);
  }
  for (const [k, v] of section('values')) {
    if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') p.values[k] = v;
    else drop('values.' + k, `значение — не число, не строка и не да/нет (${shape(v)})`);
  }
  if (notes.length) READ_NOTES.set(p, notes);
  return p;
}

const isPlain = (v: unknown): boolean => v === null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean';
function readEnt(v: unknown, placed: boolean): EntDef | null {
  if (!isObj(v) || typeof v.type !== 'string') return null;
  if (placed && (typeof v.x !== 'number' || typeof v.y !== 'number')) return null;
  const e: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) if (isPlain(x)) e[k] = x;
  return e as EntDef;
}

/** Комната из JSON: только известные поля нужных типов; null — это не комната. В lost — что из неё выпало. */
export function readRoom(v: unknown, lost: string[] = []): RoomDef | null {
  if (!isObj(v) || typeof v.id !== 'string' || typeof v.zone !== 'string') return null;
  if (typeof v.x !== 'number' || typeof v.y !== 'number' || typeof v.w !== 'number' || typeof v.h !== 'number') return null;
  if (!Array.isArray(v.rows) || !v.rows.every((r) => typeof r === 'string')) return null;
  const r: RoomDef = { id: v.id, zone: v.zone as ZoneId, x: Math.round(v.x), y: Math.round(v.y), w: Math.round(v.w), h: Math.round(v.h), rows: [...(v.rows as string[])] };
  for (const k of ['platformRating', 'puzzleRating'] as const) {
    if (v[k] !== undefined && typeof v[k] !== 'number') return null;
    if (typeof v[k] === 'number') r[k] = v[k];
  }
  if (v.footprint !== undefined) {
    if (!Array.isArray(v.footprint) || !v.footprint.every(row => typeof row === 'string')) return null;
    r.footprint = [...v.footprint];
  }
  if (Array.isArray(v.ents)) {
    r.ents = v.ents.map((e) => readEnt(e, true)).filter((e): e is EntDef => !!e);
    if (r.ents.length !== v.ents.length) lost.push(`сущности без типа или без места (${v.ents.length - r.ents.length})`);
  }
  if (isObj(v.legend)) {
    r.legend = {};
    for (const [ch, e] of Object.entries(v.legend)) {
      const d = readEnt(e, false);
      if (d && ch.length === 1) r.legend[ch] = d;
      else lost.push(`знак легенды «${ch}» (нужен один знак и сущность с типом)`);
    }
  }
  if (typeof v.name === 'string') r.name = v.name;
  if (typeof v.dark === 'number') r.dark = v.dark;
  for (const k of ['scenerySeed', 'sceneryDensity', 'foregroundOffset'] as const) {
    const n = v[k];
    if (typeof n === 'number') r[k] = n;
    else if (n !== undefined) lost.push(`${k}: нужно число`);
  }
  if (Array.isArray(v.decorations)) {
    r.decorations = [];
    for (const d of v.decorations) {
      if (isObj(d) && typeof d.kind === 'string' && typeof d.x === 'number' && typeof d.y === 'number' && (d.far === undefined || typeof d.far === 'boolean')) {
        r.decorations.push({ kind: d.kind, x: d.x, y: d.y, ...(d.far ? { far: true } : {}) });
      } else lost.push('decorations: нужна запись kind, x, y и необязательное far');
    }
  } else if (v.decorations !== undefined) lost.push('decorations: нужен список');
  if (typeof v.foreground === 'boolean') r.foreground = v.foreground;
  else if (v.foreground !== undefined) lost.push('foreground: нужно да или нет');
  if (typeof v.music === 'string' && v.music) r.music = v.music;
  if (typeof v.boss === 'string' && v.boss) r.boss = v.boss;
  if (v.indoor === true) r.indoor = true;
  if (typeof v.wind === 'number' && v.wind) r.wind = v.wind;
  if (typeof v.note === 'string' && v.note) r.note = v.note;
  if (v.secret === true) r.secret = true;
  return r;
}

/** Текст, который не уложится в своё окно, и буквы, которых нет в шрифте игры. */
export function textIssues(text: string, fit: Fit | undefined, keys = false): string[] {
  const out: string[] = [];
  if (!text.trim()) out.push('пусто');
  // {клавиши} в тексте займут место подписи кнопки — меряем с типичной подписью
  const shown = keys ? text.replace(/\{\w+\}/g, 'Пробел') : text;
  const missing = [...new Set([...shown].filter((ch) => ch !== ' ' && ch !== '\n' && !hasGlyph(ch)))];
  if (missing.length) out.push(`в шрифте игры нет знаков: ${missing.join(' ')}`);
  if (fit) {
    const n = wrapText(shown, fit.w).length;
    if (n > fit.lines) out.push(fit.lines === 1 ? 'не помещается в одну строку' : `длинно: ${n} строк вместо ${fit.lines}`);
  }
  return out;
}

const ID_RE = /^[a-z][a-z0-9_]*$/;

/** Счётчики, с которыми условие что-то сравнивает (`bosses >= 4`). */
function condCounters(n: Node, out: string[] = []): string[] {
  if ('a' in n) {
    condCounters(n.a, out);
    if ('b' in n) condCounters(n.b, out);
  } else if (n.k === 'num' && n.src === 'counter') out.push(n.id);
  return out;
}
/** Комната, с которой начинается игра. */
export const START_ROOM = 'c_roof';
const NAME_FIT: Fit = { w: 110, lines: 1 };

/**
 * Проверка набора: ошибки не дают применить, предупреждения — на совести автора.
 * Сверяется с каталогом игры: ключи, говорящие, условия и всё, на что они ссылаются.
 * Данные игры не трогает: комнаты и жители из набора учитываются «как будто уже применены».
 */
export function checkPack(p: GamePack): Issue[] {
  const out: Issue[] = [];
  const err = (at: string, text: string): void => void out.push({ level: 'error', at, text });
  const warn = (at: string, text: string): void => void out.push({ level: 'warn', at, text });
  if (p.format !== PACK_FORMAT) err('format', `набор формата ${p.format}, а игра понимает формат ${PACK_FORMAT}`);
  // что не прочиталось из файла — в набор не попало; автор должен об этом знать
  out.push(...readNotes(p));

  // ── новые жители ──
  const hasNpc = (id: string): boolean => own(NPCS, id) || own(p.cast, id);
  for (const [id, c] of Object.entries(p.cast)) {
    const at = 'cast.' + id;
    if (!ID_RE.test(id)) err(at, 'id жителя — латинские буквы, цифры и подчёркивание, с буквы: например, usto_karim');
    else if (id === 'hero' || (own(NPCS, id) && !added.has(id))) err(at, 'такой id уже занят встроенным персонажем');
    else if (id in NPCS && !own(NPCS, id)) err(at, 'такой id занят самой игрой — возьми другой');
    if (!own(NPCS, c.like) || own(p.cast, c.like)) err(at, `не с кого списать облик: нет жителя «${c.like}»`);
  }

  // ── комнаты ──
  const world = new Map<string, RoomDef>(allRooms().map((r) => [r.id, r]));
  for (const [id, r] of Object.entries(p.rooms)) {
    const at = 'rooms.' + id;
    if (r.id !== id) err(at, `комната записана под ключом «${id}», а её id — «${r.id}»`);
    if (!ID_RE.test(id)) err(at, 'id комнаты — латинские буквы, цифры и подчёркивание, с буквы: например, c_yard');
    if (!own(ZONES, r.zone)) err(at, `нет зоны «${r.zone}»`);
    // музыка и страж комнаты: с незнакомой музыкой в комнате тишина, с незнакомым стражем музыка не включится никогда
    if (r.music !== undefined && !own(TRACKS, r.music)) err(at, `нет музыки «${r.music}»`);
    if (r.boss !== undefined && !own(BOSS_NAMES, r.boss)) err(at, `комната названа ареной стража «${r.boss}», а такого нет`);
    if (r.dark !== undefined && !(r.dark >= 0 && r.dark <= 1)) err(at, 'темнота комнаты — число от 0 (светло) до 1 (тьма)');
    if (r.scenerySeed !== undefined && !(Number.isInteger(r.scenerySeed) && r.scenerySeed >= 0 && r.scenerySeed <= 65535)) err(at, 'scenerySeed: целое число от 0 до 65535');
    if (r.sceneryDensity !== undefined && !(r.sceneryDensity >= 0 && r.sceneryDensity <= 2)) err(at, 'sceneryDensity: число от 0 до 2');
    if (r.foreground !== undefined && typeof r.foreground !== 'boolean') err(at, 'foreground: нужно да или нет');
    if (r.foregroundOffset !== undefined && !(Number.isInteger(r.foregroundOffset) && r.foregroundOffset >= -64 && r.foregroundOffset <= 64)) err(at, 'foregroundOffset: целое число от -64 до 64');
    const sized = validRoomSize(r);
    if (!sized) err(at, expedition && r.footprint
      ? 'размер маски от 1×1 до 8×17, не более 60 клеток в прямоугольнике'
      : `размер комнаты — от 1×1 до ${ROOM_MAX}×${ROOM_MAX} клеток карты`);
    else for (const e of checkRoomShape(r)) err(at, e.replace(`${r.id}: `, ''));
    world.set(id, r);
    if (!sized) continue;
    if (own(ZONES, r.zone)) for (const issue of decorationIssues(r)) {
      if (issue.level === 'error') err(at, issue.text);
      else warn(at, issue.text);
    }
    const legend = { ...DEFAULT_LEGEND, ...(r.legend ?? {}) };
    const odd = new Set<string>();
    for (const row of r.rows) for (const ch of row) if (TILE_CHARS[ch] === undefined && !legend[ch]) odd.add(ch);
    if (odd.size) warn(at, `знаки без смысла (будет пустота): ${[...odd].join(' ')}`);
    const tw = r.w * CELL_W;
    const th = r.h * CELL_H;
    const ents: EntDef[] = [...(r.ents ?? [])];
    r.rows.forEach((row, y) => [...row].forEach((ch, x) => legend[ch] && TILE_CHARS[ch] === undefined && ents.push({ ...legend[ch], x, y } as EntDef)));
    for (const e of ents) {
      const here = `${e.type} (${e.x}, ${e.y})`;
      if (!ENT_TYPES.has(e.type)) warn(at, `${here}: игра не знает такой сущности — её не будет`);
      if (e.x < 0 || e.y < 0 || e.x >= tw || e.y >= th) warn(at, `${here}: стоит за краем комнаты`);
      const ref = (v: unknown, ok: (id: string) => boolean, what: string): void => {
        if (typeof v !== 'string' || !ok(v)) err(at, `${here}: нет ${what} «${String(v)}»`);
      };
      if (e.type === 'npc') ref(e.id, hasNpc, 'жителя');
      else if (e.type === 'enemy') {
        // враг без вида — ползун: так его ставит игра (`game/spawn.ts`)
        if (e.kind !== undefined) ref(e.kind, (k) => own(ENEMY_TUNE, k), 'врага');
      } else if (e.type === 'boss') ref(e.boss, (k) => own(BOSS_NAMES, k), 'стража');
      else if (e.type === 'shrine') ref(e.ability, (k) => own(ABILITY_INFO, k), 'способности');
      else if (e.type === 'fresco') ref(e.id, (k) => own(FRESCOES, k), 'фрески');
    }
    if (id === START_ROOM && !ents.some((e) => e.type === 'start')) err(at, 'в первой комнате игры нет места старта (P)');
  }
  const cells = new Map<string, string>();
  for (const r of world.values()) {
    if (!validRoomSize(r)) continue;
    for (let y = 0; y < r.h; y++) {
      for (let x = 0; x < r.w; x++) {
        if (!ownsCell(r,x,y)) continue;
        const k = `${r.x + x},${r.y + y}`;
        const other = cells.get(k);
        if (other === undefined) cells.set(k, r.id);
        else if (other !== r.id && (own(p.rooms, r.id) || own(p.rooms, other))) err('rooms.' + (own(p.rooms, r.id) ? r.id : other), `на карте мира наложилась на комнату «${own(p.rooms, r.id) ? other : r.id}» (клетка ${k})`);
      }
    }
  }

  // ── значения ──
  const values = new Map(valueEntries().map((e) => [e.key, e]));
  for (const [key, v] of Object.entries(p.values)) {
    let e = values.get(key);
    if (!e) {
      // значение нового жителя сверяется с тем же значением того, с кого он списан
      const m = /^npc\.([a-z][a-z0-9_]*)\.(.+)$/.exec(key);
      const c = m && own(p.cast, m[1]!) ? p.cast[m[1]!] : undefined;
      if (c) e = values.get(`npc.${c.like}.${m![2]!}`);
    }
    if (!e) {
      warn(key, 'в игре нет такого значения — пропущено (ключ устарел?)');
      continue;
    }
    const bad = valueIssue(e, v);
    if (bad) err(key, bad);
  }

  // ── тексты ──
  const texts = new Map<string, { fit?: Fit; keys?: boolean }>();
  for (const e of textEntries()) if (!(e.room && own(p.rooms, e.room))) texts.set(e.key, e);
  for (const r of Object.values(p.rooms)) for (const e of roomTextEntries(r)) texts.set(e.key, e);
  for (const id of Object.keys(p.cast)) texts.set(`npc.${id}.name`, { fit: NAME_FIT });
  const talks = new Map(talkEntries().map((t) => [t.id, t]));
  const speakers = new Set([...speakerIds(), ...Object.keys(p.cast)]);
  const extraIds = new Set<string>();

  for (const [key, v] of Object.entries(p.texts)) {
    const e = texts.get(key);
    if (!e) {
      warn(key, 'в игре нет такого текста — строка пропущена (ключ устарел?)');
      continue;
    }
    for (const t of textIssues(v, e.fit, e.keys)) warn(key, t);
  }

  const checkLines = (at: string, lines: Talk): void => {
    if (!lines.length) err(at, 'в разговоре нет ни одной реплики');
    lines.forEach(([who, text], i) => {
      if (!speakers.has(who)) err(at, `реплика ${i + 1}: нет персонажа «${who}»`);
      for (const t of textIssues(text, FIT_TALK)) warn(at, `реплика ${i + 1}: ${t}`);
    });
  };
  // предметы поручений: письма, названные вещи, подарки разговоров, находки и флажки в комнатах (с учётом комнат набора)
  const items = new Set<string>([...Object.keys(ITEM_NAMES), ...LETTERS.map((l) => letterItem(l.to))]);
  for (const t of talks.values()) if (t.def.gift?.give) items.add(t.def.gift.give);
  for (const r of world.values()) {
    for (const e of [...(r.ents ?? []), ...Object.values(r.legend ?? {})]) {
      if (e.type === 'qitem') items.add(String(e.id));
      else if (e.type === 'flagspot') items.add('flag_' + String(e.id));
    }
  }
  const known = (kind: string, id: string): boolean => {
    switch (kind) {
      case 'has':
        return own(ABILITY_INFO, id);
      case 'boss':
        return own(BOSS_NAMES, id);
      case 'talk':
        return talks.has(id) || extraIds.has(id);
      case 'quest':
        return QUESTS.some((q) => q.id === id);
      case 'room':
        return world.has(id);
      case 'fresco':
        return own(FRESCOES, id);
      case 'song':
        // строка песни или «all» — песня собрана целиком
        return id === 'all' || SONG.some((l) => l.id === id);
      case 'item':
        return items.has(id);
      default:
        return true;
    }
  };
  const checkWhen = (at: string, when: string): void => {
    const bad = checkCond(when);
    if (bad) return err(at, bad);
    for (const r of condRefs(when)) if (!known(r.kind, r.id)) err(at, `условие ссылается на «${r.kind}:${r.id}», а такого в игре нет`);
    for (const c of condCounters(parseCond(when))) if (!own(COUNTERS, c)) err(at, `условие считает «${c}», а такого счётчика в игре нет`);
  };

  for (const e of p.extra) extraIds.add(e.id);
  for (const [id, t] of Object.entries(p.talks)) {
    const base = talks.get(id);
    if (!base) {
      warn(id, 'в игре нет такого разговора — пропущен');
      continue;
    }
    if (t.lines) checkLines(id, t.lines);
    if (t.when !== undefined) {
      checkWhen(id, t.when);
      if (base.kind === 'quest' || base.def.gift) warn(id, 'условие изменено у разговора, который выдаёт награду или ведёт поручение: проверь, что поручение всё ещё проходится');
    }
  }
  for (const [npc, list] of Object.entries(p.idle)) {
    if (!hasNpc(npc)) {
      warn('idle.' + npc, 'нет такого персонажа — фразы пропущены');
      continue;
    }
    list.forEach((t, i) => textIssues(t, FIT_TALK).forEach((x) => warn('idle.' + npc, `фраза ${i + 1}: ${x}`)));
  }
  const seen = new Set<string>();
  // очередь разговоров жителя, как её увидит applyPack: сюжетные (без реплик поручений и без того,
  // что добавил прошлый набор — оно снимается) и новые разговоры этого набора, что стоят в нём раньше
  const queues = new Map<string, Set<string>>();
  const queue = (npc: string): Set<string> => {
    let q = queues.get(npc);
    if (!q) {
      q = new Set((own(NPCS, npc) ? NPCS[npc]!.talks : []).filter((t) => !added.has('talk:' + t.id)).map((t) => t.id));
      queues.set(npc, q);
    }
    return q;
  };
  for (const e of p.extra) {
    const at = e.id || '(новый разговор)';
    if (!ID_RE.test(e.id)) err(at, 'id разговора — латинские буквы, цифры и подчёркивание, с буквы: например, bobo_teapot');
    else if (talks.has(e.id) && !added.has('talk:' + e.id)) err(at, 'такой id уже занят встроенным разговором');
    else if (seen.has(e.id)) err(at, 'два новых разговора с одним id');
    seen.add(e.id);
    if (!hasNpc(e.npc)) err(at, `нет персонажа «${e.npc}»`);
    if (e.before && !queue(e.npc).has(e.before)) warn(at, `«перед разговором ${e.before}» — у этого персонажа такого нет, встанет в конец`);
    queue(e.npc).add(e.id);
    if (e.flag && !e.flag.startsWith('story:')) err(at, 'отметка должна начинаться со «story:» — чтобы не задеть отметки самой игры');
    checkWhen(at, e.when);
    checkLines(at, e.lines);
  }
  return out;
}

/** Что набор уже добавил в игру (жители, разговоры): повторная проверка не считает их «занятыми». */
const added = new Set<string>();

/** Завести жителя: облик и голос — копия образца; в «поговорить со всеми» он не считается. */
export function applyCast(id: string, like: string): void {
  const src = own(NPCS, like) ? NPCS[like] : undefined;
  if (!src) return;
  NPCS[id] = { name: id, color: src.color, pitch: src.pitch, face: { ...src.face }, talks: [], idle: ['…'], aside: true };
  LOOKS[id] = { ...lookOf(like) };
  added.add(id);
}
/** Убрать жителя, заведённого набором (нужно редактору). */
export function removeCast(id: string): void {
  if (!added.has(id)) return;
  Reflect.deleteProperty(NPCS, id);
  Reflect.deleteProperty(LOOKS, id);
  added.delete(id);
}

/**
 * Применить набор к данным игры (в памяти, до старта). Возвращает замечания проверки;
 * если среди них есть ошибки — ничего не применено.
 */
export function applyPack(p: GamePack): Issue[] {
  const issues = checkPack(p);
  if (issues.some((i) => i.level === 'error')) return issues;
  // жители: облик и голос — копия образца; в «поговорить со всеми» не считаются
  for (const [id, c] of Object.entries(p.cast)) applyCast(id, c.like);
  for (const r of Object.values(p.rooms)) putRoom(JSON.parse(JSON.stringify(r)) as RoomDef);
  const values = new Map(valueEntries().map((e) => [e.key, e]));
  for (const [key, v] of Object.entries(p.values)) values.get(key)?.set(v);
  const texts = new Map(textEntries().map((e) => [e.key, e]));
  for (const [key, v] of Object.entries(p.texts)) texts.get(key)?.set(v);
  const talks = new Map<string, TalkEntry>(talkEntries().map((t) => [t.id, t]));
  for (const [id, t] of Object.entries(p.talks)) {
    const base = talks.get(id);
    if (!base) continue;
    if (t.lines) base.def.lines = t.lines.map(([w, x]) => [w, x]);
    if (t.when !== undefined) base.def.when = t.when;
  }
  for (const [npc, list] of Object.entries(p.idle)) if (own(NPCS, npc) && list.length) NPCS[npc]!.idle = [...list];
  // новые разговоры прошлого набора снимаются все и у всех: иначе остаётся и тот, что из набора убрали,
  // и старая копия того, что переехал к другому жителю
  for (const d of Object.values(NPCS)) {
    for (let i = d.talks.length - 1; i >= 0; i--) if (added.has('talk:' + d.talks[i]!.id)) d.talks.splice(i, 1);
  }
  for (const k of [...added]) if (k.startsWith('talk:')) added.delete(k);
  for (const e of p.extra) {
    const list = NPCS[e.npc]!.talks;
    const def = { id: e.id, when: e.when, lines: e.lines.map(([w, x]) => [w, x] as [string, string]), gift: e.coins || e.flag ? { coins: e.coins, flag: e.flag } : undefined };
    const at = e.before ? list.findIndex((t) => t.id === e.before) : -1;
    if (at >= 0) list.splice(at, 0, def);
    else list.push(def);
    added.add('talk:' + e.id);
  }
  return issues;
}
