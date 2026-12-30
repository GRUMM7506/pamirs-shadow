import { tugaiCityPair,tugaiCityGraphAllows } from './tugai-city-return';
import { expedition } from './expedition-mode';
import {watchRearAscentReserved} from './expedition-watch-rear';
import {RIM_NEON_END_LAYOUT as NEON_END_LAYOUT,RIM_NEON_END_ROOM,RIM_NEON_END_RECEIPT,isAuthoredRimNeonEnd} from './neon-rim-end-route';
import {neonEndPair,neonEndLinked} from '../story/expedition-neon-end-route';
import {replayNeonEnd,replayNeonEndEntrance,replayNeonEndReturn,replayNeonEndTeaReturn} from './neon-end-replay';
import {RIM_NEON_CACHE_LAYOUT as NEON_CACHE_LAYOUT,RIM_NEON_CACHE_ROOM,RIM_NEON_CACHE_RECEIPT,isAuthoredRimNeonCache} from './neon-rim-cache-route';
import {neonCachePair,neonCacheLinked} from '../story/expedition-neon-cache-route';
import {replayNeonCache,replayNeonCacheEntrance,replayNeonCacheReturn,replayNeonCacheClaimReturn} from './neon-cache-replay';
import {RIM_NEON_ROAD_LAYOUT as NEON_ROAD_LAYOUT,RIM_NEON_ROAD_ROOM,RIM_NEON_ROAD_RECEIPT,isAuthoredRimNeonRoad} from './neon-rim-road-route';
import {neonRoadPair,neonRoadLinked} from '../story/expedition-neon-road-route';
import {replayNeonRoad,replayNeonRoadEntrance,replayNeonRoadReturn,replayNeonRoadReadReturn} from './neon-road-replay';
import {RIM_ECHO_CACHE_LAYOUT as ECHO_CACHE_LAYOUT,RIM_ECHO_CACHE_ROOM,RIM_ECHO_CACHE_RECEIPT,isAuthoredRimEchoCache} from './echo-rim-cache-route';
import {echoCachePair,echoCacheLinked} from '../story/expedition-echo-cache-route';
import {replayEchoCache,replayEchoCacheEntrance,replayEchoCacheReturn,replayEchoCacheClaimReturn} from './echo-cache-replay';
import {RIM_ECHO_END_LAYOUT as ECHO_END_LAYOUT,RIM_ECHO_END_ROOM,RIM_ECHO_END_RECEIPT,isAuthoredRimEchoEnd} from './echo-rim-end-route';
import {echoEndPair,echoEndLinked} from '../story/expedition-echo-end-route';
import {replayEchoEndEntrance,replayEchoEndReturn,replayEchoEndControlReturn,replayEchoEndLowerReturn,replayEchoEndFarReturn} from './echo-end-replay';
import {replayEchoEndCombat} from './echo-end-combat-replay';
import {RIM_ECHO_ROAD_LAYOUT as ECHO_ROAD_LAYOUT,RIM_ECHO_ROAD_ROOM,RIM_ECHO_ROAD_RECEIPT,isAuthoredRimEchoRoad} from './echo-rim-road-route';
import {echoRoadPair,echoRoadLinked} from '../story/expedition-echo-road-route';
import {replayEchoRoad,replayEchoRoadEntrance,replayEchoRoadReturn,replayEchoRoadRetreat} from './echo-road-replay';
import {RIM_CLOUD_CACHE_LAYOUT as CLOUD_CACHE_LAYOUT,RIM_CLOUD_CACHE_ROOM,RIM_CLOUD_CACHE_RECEIPT,isAuthoredRimCloudCache} from './cloud-rim-cache-route';
import {cloudCachePair,cloudCacheLinked} from '../story/expedition-cloud-cache-route';
import {replayCloudCache,replayCloudCacheEntrance,replayCloudCacheReturn,replayCloudCacheGalleryReturn} from './cloud-cache-replay';
import {RIM_CLOUD_END_LAYOUT as CLOUD_END_LAYOUT,RIM_CLOUD_END_ROOM,RIM_CLOUD_END_RECEIPT,isAuthoredRimCloudEnd} from './cloud-rim-end-route';
import {cloudEndPair,cloudEndLinked} from '../story/expedition-cloud-end-route';
import {replayCloudEnd,replayCloudEndEntrance,replayCloudEndReturn,replayCloudEndTeaToStart} from './cloud-end-replay';
import {RIM_CLOUD_ROAD_LAYOUT as CLOUD_ROAD_LAYOUT,RIM_CLOUD_ROAD_ROOM,RIM_CLOUD_ROAD_RECEIPT,isAuthoredRimCloudRoad} from './cloud-rim-road-route';
import {CLOUD_PASTURE_ROOM,CLOUD_PASTURE_LAYOUT} from './cloud-pasture-route';
import {cloudRoadPair,cloudRoadLinked} from '../story/expedition-cloud-road-route';
import {replayCloudRoad,replayCloudRoadEntrance,replayCloudRoadReturn,replayCloudRoadRetreat} from './cloud-road-replay';
import {RIM_RIVER_CACHE_LAYOUT as RIVER_CACHE_LAYOUT,RIM_RIVER_CACHE_ROOM,RIM_RIVER_CACHE_RECEIPT,isAuthoredRimRiverCache} from './river-rim-cache-route';
import {riverCachePair,riverCacheLinked} from '../story/expedition-river-cache-route';
import {replayRiverCache,replayRiverCacheReturn,replayRiverCacheGalleryReturn} from './river-cache-replay';
import {RIM_RIVER_END_LAYOUT as RIVER_END_LAYOUT,RIM_RIVER_END_ROOM,RIM_RIVER_END_RECEIPT,isAuthoredRimRiverEnd} from './river-rim-end-route';
import {riverEndPair,riverEndLinked} from '../story/expedition-river-end-route';
import {replayRiverEnd,replayRiverEndEntrance,replayRiverEndReturn} from './river-end-replay';
import {RIM_RIVER_ROAD_LAYOUT as RIVER_ROAD_LAYOUT,RIM_RIVER_ROAD_ROOM,RIM_RIVER_ROAD_RECEIPT,isAuthoredRimRiverRoad} from './river-rim-road-route';
import {TUGAI_MOOR_ROOM} from './moor-route';
import {riverRoadPair,riverRoadLinked} from '../story/expedition-river-road-route';
import {replayRiverRoad,replayRiverRoadEntrance,replayRiverRoadReturn,replayRiverRoadRetreat} from './river-road-replay';
import {RIM_COURT_CACHE_LAYOUT as COURT_CACHE_LAYOUT,RIM_COURT_CACHE_ROOM,RIM_COURT_CACHE_RECEIPT,isAuthoredRimCourtCache} from './court-rim-cache-route';
import {courtCachePair,courtCacheLinked} from '../story/expedition-court-cache-route';
import {replayCourtCache,replayCourtCacheReturn,replayCourtCacheGalleryReturn} from './court-cache-replay';
import {RIM_COURT_END_LAYOUT as COURT_END_LAYOUT,RIM_COURT_END_ROOM,RIM_COURT_END_RECEIPT,isAuthoredRimCourtEnd} from './court-rim-end-route';
import {replayCourtEnd,replayCourtEndEntrance,replayCourtEndReturn,replayCourtEndRetreat} from './court-end-replay';
import {courtEndPair,courtEndLinked} from '../story/expedition-court-end-route';
import {RIM_COURT_ROAD_LAYOUT as COURT_ROAD_LAYOUT,RIM_COURT_ROAD_ROOM,RIM_COURT_ROAD_RECEIPT,isAuthoredRimCourtRoad} from './court-rim-road-route';
import {replayCourtRoad,replayCourtRoadEntrance,replayCourtRoadReturn,replayCourtRoadRetreat} from './court-road-replay';
import {courtRoadPair,courtRoadLinked} from '../story/expedition-court-road-route';
import {RIM_WIND_CACHE_LAYOUT as WIND_CACHE_LAYOUT,RIM_WIND_CACHE_ROOM,RIM_WIND_CACHE_RECEIPT,isAuthoredRimWindCache} from './wind-rim-cache-route';
import {replayWindCache,replayWindCacheReturn,replayWindCacheGalleryReturn} from './wind-cache-replay';
import {windCachePair,windCacheLinked} from '../story/expedition-wind-cache-route';
import {RIM_WIND_END_LAYOUT as WIND_END_LAYOUT,RIM_WIND_END_ROOM,RIM_WIND_END_RECEIPT,isAuthoredRimWindEnd} from './wind-rim-end-route';
import {replayWindEnd,replayWindEndEntrance,replayWindEndReturn,replayWindEndTeaToStart} from './wind-end-replay';
import {windEndPair,windEndLinked} from '../story/expedition-wind-end-route';
import {RIM_WIND_ROAD_LAYOUT as WIND_ROAD_LAYOUT,RIM_WIND_ROAD_ROOM,RIM_WIND_ROAD_RECEIPT,isAuthoredRimWindRoad} from './wind-rim-road-route';
import {PAMIR_TRACK07_ROOM,PAMIR_TRACK07_LAYOUT as TRACK07_LAYOUT} from './pamir-track07-route';
import {replayWindRoad,replayWindRoadEntrance,replayWindRoadReturn} from './wind-road-replay';
import {windRoadPair,windRoadLinked} from '../story/expedition-wind-road-route';
import {RIM_SHIFT_CACHE_LAYOUT as SHIFT_CACHE_LAYOUT,RIM_SHIFT_CACHE_ROOM,RIM_SHIFT_CACHE_RECEIPT,isAuthoredRimShiftCache} from './shift-rim-cache-route';
import {replayShiftCache,replayShiftCacheReturn} from './shift-cache-replay';
import {shiftCachePair,shiftCacheLinked} from '../story/expedition-shift-cache-route';
import {RIM_SHIFT_END_LAYOUT as SHIFT_END_LAYOUT,RIM_SHIFT_END_ROOM,RIM_SHIFT_END_RECEIPT,isAuthoredRimShiftEnd} from './shift-rim-end-route';
import {replayShiftEnd,replayShiftEndReturn} from './shift-end-replay';
import {shiftEndPair,shiftEndLinked} from '../story/expedition-shift-end-route';
import {RIM_SHIFT_ROAD_LAYOUT as SHIFT_ROAD_LAYOUT,RIM_SHIFT_ROAD_ROOM,RIM_SHIFT_ROAD_RECEIPT,isAuthoredRimShiftRoad} from './shift-rim-road-route';
import {replayShiftRoad,replayShiftRoadReturn} from './shift-road-replay';
import {shiftRoadPair,shiftRoadLinked} from '../story/expedition-shift-road-route';
import {RIM_KILN_CACHE_LAYOUT as KILN_CACHE_LAYOUT,RIM_KILN_CACHE_ROOM,RIM_KILN_CACHE_RECEIPT,isAuthoredRimKilnCache} from './kiln-rim-cache-route';
import {replayKilnCache,replayKilnCacheReturn} from './kiln-cache-replay';
import {kilnCachePair,kilnCacheLinked} from '../story/expedition-kiln-cache-route';
import {RIM_KILN_END_LAYOUT as KILN_END_LAYOUT,RIM_KILN_END_ROOM,RIM_KILN_END_RECEIPT,isAuthoredRimKilnEnd} from './kiln-rim-end-route';
import {replayKilnEnd,replayKilnEndReturn} from './kiln-end-replay';
import {RIM_KILN_ROAD_LAYOUT as KILN_ROAD_LAYOUT,RIM_KILN_ROAD_ROOM,RIM_KILN_ROAD_RECEIPT,isAuthoredRimKilnRoad} from './kiln-rim-road-route';
import {replayKilnRoad,replayKilnRoadReturn} from './kiln-road-replay';
import {RIM_MIRROR_CACHE_LAYOUT as MIRROR_CACHE_LAYOUT,RIM_MIRROR_CACHE_ROOM,RIM_MIRROR_CACHE_RECEIPT,isAuthoredRimMirrorCache} from './mirror-cache-route';
import {replayMirrorCache,replayMirrorCacheReturn} from './mirror-cache-replay';
import {mirrorCachePair,mirrorCacheLinked} from '../story/expedition-mirror-cache-route';
import {RIM_MIRROR_END_LAYOUT as MIRROR_END_LAYOUT,RIM_MIRROR_END_ROOM,RIM_MIRROR_END_RECEIPT,isAuthoredRimMirrorEnd} from './mirror-end-route';
import {replayMirrorEnd,replayMirrorEndReturn} from './mirror-end-replay';
import {RIM_MIRROR_ROAD_LAYOUT as MIRROR_ROAD_LAYOUT,RIM_MIRROR_ROAD_ROOM,RIM_MIRROR_ROAD_RECEIPT,isAuthoredRimMirrorRoad} from './mirror-road-route';
import {replayMirrorRoad,replayMirrorRoadReturn} from './mirror-road-replay';
import {RIM_RIDGE_CACHE_LAYOUT as RIDGE_CACHE_LAYOUT,RIM_RIDGE_CACHE_ROOM,RIM_RIDGE_CACHE_RECEIPT,isAuthoredRimRidgeCache} from './ridge-cache-route';
import {replayRidgeCache,replayRidgeCacheReturn} from './ridge-cache-replay';
import {ridgeCachePair} from '../story/expedition-ridge-cache-route';
import {RIM_RIDGE_END_LAYOUT as RIDGE_END_LAYOUT,RIM_RIDGE_PAYOFF,RIM_RIDGE_END_ROOM,isAuthoredRimRidgeEnd} from './ridge-end-route';
import {replayRidgeEnd,replayRidgeEndReturn} from './ridge-end-replay';
import {RIM_RIDGE_LAYOUT as RIDGE_LAYOUT,RIM_RIDGE_APPROACH,RIM_RIDGE_ROOM,isAuthoredRimRidge} from './ridge-route';
import {replayRidge,replayRidgeReturn} from './ridge-replay';
import {FANN_PAPER_LAYOUT as PAPER_LAYOUT,FANN_PAPER_ROOM,isAuthoredFannPaper,FANN_PAPER_EXIT_GATE} from './paper-route';
import {replayPaper} from './paper-replay';
import {TUGAI_WHISPER_LAYOUT as WHISPER_LAYOUT,TUGAI_WHISPER_ROOM,isAuthoredTugaiWhisper,TUGAI_WHISPER_EXIT_GATE} from './whisper-route';
import {replayWhisper} from './whisper-replay';
import {PAMIR_MAILBAG_LAYOUT as MAILBAG_LAYOUT,PAMIR_MAILBAG_ROOM,isAuthoredPamirMailbag,PAMIR_MAILBAG_EXIT_GATE} from './mailbag-route';
import {replayMailbag} from './mailbag-replay';
import {PAMIR_COPPER_LAYOUT as COPPER_LAYOUT,PAMIR_COPPER_ROOM,isAuthoredPamirCopper,PAMIR_COPPER_EXIT_GATE} from './copper-route';
import {replayCopper} from './copper-replay';
import {UNDER_NEGATIVE_LAYOUT as NEGATIVE_LAYOUT,UNDER_NEGATIVE_ROOM,isAuthoredUnderNegative,UNDER_NEGATIVE_EXIT_GATE} from './negative-route';
import {replayNegative} from './negative-replay';
import {FANN_GLASS_LAYOUT as GLASS_LAYOUT,FANN_GLASS_ROOM,isAuthoredFannGlass,FANN_GLASS_EXIT_GATE} from './glass-route';
import {replayGlass} from './glass-replay';
import {PAMIR_TRACK_LAYOUT as TRACK_LAYOUT,isAuthoredPamirTrack} from './pamir-track-route';
import {replayTrackSled} from './pamir-track-replay';
import {PAMIR_TRACK10_LAYOUT as SNOW_LAYOUT,PAMIR_TRACK10_ROOM,isAuthoredPamirTrack10} from './pamir-track10-route';
import {replayTrackSnow} from './pamir-track-snow-replay';
import {VARZOB_LINEN_LAYOUT as LINEN_LAYOUT,VARZOB_LINEN_ROOM,isAuthoredVarzobLinen,VARZOB_LINEN_EXIT_GATE} from './linen-route';
import {replayLinen} from './linen-replay';
import {ASHT_CLOSET_LAYOUT as CLOSET_LAYOUT,ASHT_CLOSET_ROOM,isAuthoredAshtCloset,ASHT_CLOSET_EXIT_GATE} from './asht-closet-route';
import {replayCloset} from './asht-closet-replay';
import {RUINS_PALM_LAYOUT as PALM_LAYOUT,RUINS_PALM_ROOM,isAuthoredRuinsPalm,RUINS_PALM_EXIT_GATE} from './palm-route';
import {replayPalm} from './palm-replay';
import {RUINS_COIN_LAYOUT as COIN_LAYOUT,RUINS_COIN_ROOM,isAuthoredRuinsCoin,RUINS_COIN_EXIT_GATE} from './coin-route';
import {replayCoin} from './coin-replay';
import {TRACK_SNOW_KEY} from '../story/expedition-pamir-track-ten-route';
import {lakeDoorHookMounted,LAKE_DOOR_ROOM_PROOF} from '../story/expedition-lake-door-route';
import { REED_LAYOUT,isAuthoredReedBundles } from './reed-bundles-route';
import { SPLIT_LAYOUT } from './split-route';
import { REED_SPLIT_HATCHES } from './expedition-reed-bundles';
import { LENS_GATE,LENS_LAYOUT,LENS_ROOM,isAuthoredLens } from './lens-route';
import { opticsShaftLinked } from '../story/expedition-optics-shaft-checkpoint';
import { MILL_ROOF_LAYOUT,isAuthoredMillRoof } from './expedition-mill-roof';
import { LOW_LAYOUT,isAuthoredLow } from './low-route';
import { isAuthoredBrake } from './brake-route';
import { FLUME_DRIVE_FLAG,FLUME_LAYOUT,FLUME_ROOM,isAuthoredFlume } from './flume-route';
import { flumeLinked } from '../story/expedition-flume-pairs';
import { isAuthoredSill,SILL_LAYOUT,SILL_WATERMARK } from './sill-route';
import { sharifShopPairLinked } from '../story/expedition-sharif-shop-receipt';
import { SHARIF_ARCH_ROOM } from './sharif-arch-route';
import { SHARIF_SHOP_LAYOUT, SHARIF_SHOP_OPEN, SHARIF_SHOP_ROOM } from './sharif-shop-route';
import {isAuthoredSurveyFork} from './tugai-survey-fork-route';
import {isAuthoredWatchSaddle,WATCH_SADDLE_BAG,WATCH_SADDLE_DONE,WATCH_SADDLE_LAYOUT} from './watch-saddle-route';
import { CAMP_LEDGE_SEAL,CAMP_LEDGE_SEAL_FLAG,isAuthoredPamirCamp,isPamirCampLedge,LEDGE_CAMP_FACE } from './pamir-camp-route';
import { FANN_BOLT_LEVER,isAuthoredFannBolt } from './fann-bolt';
import { FANN_DRAIN_LATCH } from './fann-drain';
import { FANN_ECHO_FLAG } from './fann-echo';
import { isAuthoredTrailRope } from './trail-rope-fixture';
import { isAuthoredTrailMirror } from './expedition-trail-mirror';
import { isAuthoredTrailFault } from './expedition-trail-fault';
import { isAuthoredTrailMarks } from './expedition-trail-marks';
import { isAuthoredBatHall } from './expedition-bat-hall';
import { isAuthoredMine, MINE_HATCH, MINE_HATCH_FLAG,MINE_COUNTERWEIGHT,mineCounterweightMounted,mineCounterweightRole,mineCounterweightExact,mineCounterweightUpperMouth } from './mine-hatch';
import { MEASURE_PIVOT_PIN } from './expedition-measure-pivot';
import { isAuthoredMeasureRoom } from './expedition-measure-workshop';
import { isAuthoredRuinsWell,RUINS_WELL_BOWL } from './expedition-ruins-well';
import { MILL_DRIVE_BRAKE,isAuthoredMillDrive } from './expedition-mill-drive';
import { CAISSON_LATCH,isAuthoredPierCaissons } from './expedition-pier-caissons';
import { isAuthoredHomeStairs,STAIRS_LAYOUT } from './expedition-home-stairs';
import { isAuthoredKitchen,KITCHEN_GUIDE_ROOM } from './expedition-home-kitchen';
import { SPILLWAY_LATCH,isAuthoredPierSpillway } from './expedition-pier-spillway';
import { BASIN_LATCHES,BASIN_RECORD,isAuthoredSettlingBasin } from './expedition-pier-settling-basin';
import { MILL_COUNTERWEIGHT_CLUTCH,MILL_COUNTERWEIGHT_LAYOUT,isAuthoredMillCounterweight } from './expedition-mill-counterweight';
import { MILL_SLUICE_LAYOUT,isAuthoredMillSluice } from './expedition-mill-sluice';
import { MILL_STORE_LAYOUT,isAuthoredMillStore } from './expedition-mill-store';
import { HISOR_GUARDIANS } from '../game/save';
import { HISOR_THRONE_READY,HISOR_THRONE_HATCH,hisorThroneHatchPaired } from '../game/hisor-throne-ending';
import { HISOR_THRONE_PROOF,isAuthoredHisorThrone } from './expedition-hisor-throne';
import { HISOR_HALL_COUNT,HISOR_HALL_LAMPS,isAuthoredHisorHall } from './expedition-hisor-hall';
import { isAuthoredHisorOpenLedger } from './expedition-hisor-ledger';
import { HISOR_WATCH_CHANGE_ROOM,HISOR_WATCH_CHANGE_KEPT,isAuthoredHisorWatchChange } from './expedition-hisor-watch-change';
import { HISOR_SEAL_TRIAL_READ,isAuthoredHisorSealTrial } from './expedition-hisor-seal-test';
import { isAuthoredTugaiCamp } from './expedition-tugai-camp';
import { surveyCampPasses,surveyCampRule } from './survey-camp-seam';
import { isAuthoredSurveyLookout,surveyLookoutHasQuestSource } from './expedition-survey-lookout';
import { isAuthoredPostBasket, POST_BASKET_FLAG } from './expedition-post-basket';
import { PostBasketMotion } from './post-basket-motion';
import { pamirScreeDropOnly } from './expedition-pamir-scree';
import { isAuthoredPamirPeak } from './expedition-pamir-peak';
import { isAuthoredObservatoryBeacon } from './observatory-beacon-route';
import { isAuthoredObservatoryShutter } from './observatory-shutter-route';
import { isAuthoredObservatory } from './expedition-observatory';
import { isAuthoredIceGully } from './expedition-ice-gully';
import { isAuthoredReturnVane,returnVaneHasClearPull } from './expedition-return-vane';
import { HOOK_SHRINE_LAYOUT, HOOK_SHRINE_PROOFS,isAuthoredHookShrine } from './expedition-hook-shrine';
import { watchGullyPasses, watchGullyRule } from './watch-gully-seam';
import { isAuthoredTurnPlatform, TURN_REAR_FLAG } from './expedition-turn-platform';
import { ladderDropOnly } from './expedition-ordinary-ladder';
import { isAuthoredBrokenSpur, spurGust } from './expedition-broken-spur';
import { isAuthoredFannBucket } from './fann-bucket';
import { isAuthoredFannScale } from './fann-scale';
import { FANN_SALT_LIFT_BRAKE, isAuthoredFannSaltLift, SALT_LIFT_LAYOUT } from './fann-salt-lift';
import { BEACH_OVERLOOK_CLIFF,isAuthoredBeachOverlook } from './expedition-beach-overlook';
import { UPPER_PIER_NET, isAuthoredUpperPier } from './expedition-upper-pier';
import { WATER_GAUGE_WEST, isAuthoredWaterGauge } from './expedition-water-gauge';
import { isAuthoredWingShrine } from './wing-shrine';
import { SOGD_PUBLIC } from './sogd-evacuation';
import { CAVE_BRACE, CAVE_BRACE_W } from './cave-brace';
import { ASHT_WATER as AW } from './asht-water';
import { THRESHOLD } from './panjakent-threshold';
import { LAST_CALL } from './last-call';
import { HISOR_LEDGER as HL } from './hisor-ledger';
import { PAMIR_RETURN as PR } from './pamir-return';
import { WATCH_ROUTE as W } from './pamir-watch-route';
import { OBSERVATORY as O } from './observatory';
import { FANN_TRAIL as F, FANN_RIM_DRY_DX, FANN_RIM_DRY_W } from './fann-trail';
import { CLIFF, CLIFF_STEP_WIDTH } from './varzob-cliff';
import { ROAD as D, ROAD_CARRIAGE_FIRST, ROAD_CARRIAGE_LAST, ROAD_CARRIAGE_W } from './road-to-varzob';
import { HOME as H, HOME_RAFT_W, HOME_RAFT_Y } from './flooded-home';
import { RATING as R, WHEEL_END_TILE } from './rafik-rating';
import { SURVEY as Q } from './tugai-survey';
import { MEASURE as M, MEASURE_PIVOT, measurePivotLinked } from './market-measure';
import { RAIL_STEPS, SOGD_RAIL, SOGD_SHUTTERS } from './sogd-shutters';
import { SOGD_EDICT, isAuthoredEdict } from './sogd-edict';
import { SOGD_CLOTH, isAuthoredCloth } from './sogd-cloth';
/**
 * Валидатор проходимости.
 * 1) Структура: размеры комнат, наложения на карте, согласованность проходов между соседями.
 * 2) Траектории: шаблоны прыжков/рывков/стен снимаются с НАСТОЯЩЕЙ физики героя (Player) для каждой
 *    комбинации способностей и проигрываются по тайлам каждой комнаты.
 * 3) Граф мира + прогрессия по «ключам» (способности, рычаги, боссы): игра проходима, способности достижимы
 *    до того, как нужны, нет софтлоков (из любой достижимой точки можно вернуться к чайхане), все комнаты достижимы.
 */
import { MOVE, TILE } from '../config';
import { Input, BIT, type Action } from '../engine/input';
import { T, Tilemap } from '../engine/tilemap';
import { Player, WIND_ANCHOR, WIND_LULL, WIND_PEAK, type Ability, type PlayerHost } from '../game/player';
import { ledgeCell, ledgeSpot, type LedgeCell } from './ledge';
import { CELL_H, CELL_W, ownsCell, ownsTile, boundaries, checkRoomShape, parseRoom, type EntDef, type RoomDef } from './room';

type Key = string;

interface Step {
  /** Диапазон тайлов, занятых хитбоксом (относительно стартового тайла). */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** Пиксель центра (относительно стартового пикселя). */
  cx: number;
  cy: number;
  /** Пересечение границы тайла вниз: строка опоры (относительная) или NaN. */
  landRow: number;
  /** Требуется стена с этой стороны (для траекторий от стены). */
  wall: number;
  /** Направление горизонтального движения (для захвата стены). */
  dir: number;
}

interface Template {
  steps: Step[];
  name: string;
}

/**
 * Размеры героя — значения набора игры (`move.hitboxW/H`), поэтому читаются при каждой проверке,
 * а не один раз при загрузке модуля: набор применяется позже.
 */
const heroW = (): number => MOVE.hitboxW;
const heroH = (): number => MOVE.hitboxH;

function mask(...a: Action[]): number {
  return a.reduce((m, x) => m | BIT[x], 0);
}

class SimHost implements PlayerHost {
  input = new Input();
  constructor(
    public map: Tilemap,
    public ab: Set<Ability>,
    /** Постоянный ветер: в ветреных комнатах прыжки проверяются при одной силе порыва (см. WIND_CHECKS). */
    public blow = 0,
  ) {}
  has(a: Ability): boolean {
    return this.ab.has(a);
  }
  anchors(): { x: number; y: number; active: boolean }[] {
    return [];
  }
  wind(): number {
    return this.blow;
  }
  current(): number {
    return 0;
  }
  event(): void {}
}

type StartKind = 'ground' | 'wallL' | 'wallR' | 'air' | 'airup' | 'pop' | 'water';

/** Снять траекторию с настоящей физики. */
function record(ab: Set<Ability>, kind: StartKind, script: (f: number) => number, frames: number, name: string, popVx = 0, wind = 0): Template {
  const W = 60;
  const H = 60;
  const HW = heroW();
  const HH = heroH();
  /** Стандартное положение героя в тайле: по центру (x = tx*16+3 при ширине 10), низ хитбокса на нижней границе тайла ty. */
  const OFFX = Math.floor((TILE - HW) / 2);
  const map = new Tilemap(W, H);
  const sx = 30;
  const sy = 30; // стартовый тайл (ноги)
  if (kind === 'ground') map.set(sx, sy + 1, T.SOLID);
  if (kind === 'wallL') for (let y = 0; y < H; y++) map.set(sx - 1, y, T.SOLID);
  if (kind === 'wallR') for (let y = 0; y < H; y++) map.set(sx + 1, y, T.SOLID);
  const h = new SimHost(map, ab, wind);
  const p = new Player();
  const x0 = kind === 'wallL' ? sx * TILE : kind === 'wallR' ? sx * TILE + TILE - HW : sx * TILE + OFFX;
  const y0 = (sy + 1) * TILE - HH;
  p.place(x0, y0);
  if (kind === 'ground') {
    h.input.feed(0);
    p.update(h);
  } else if (kind === 'wallL' || kind === 'wallR') {
    p.onGround = false;
    p.body.vy = 1;
    p.wallStick = MOVE.wallStickFrames;
    p.wallDir = kind === 'wallL' ? -1 : 1;
  } else if (kind === 'airup') {
    p.body.vy = -MOVE.jumpVel * 1.25;
    p.onGround = false;
    p.coyote = 0;
  } else if (kind === 'pop') {
    p.body.vy = -MOVE.hookPop;
    p.body.vx = popVx;
    p.onGround = false;
    p.coyote = 0;
  } else if (kind === 'water') {
    p.body.vy = -MOVE.jumpVel * 0.95;
    p.onGround = false;
    p.coyote = 0;
  } else {
    p.onGround = false;
    p.coyote = 0;
  }
  const steps: Step[] = [];
  let prevBottom = p.y + HH;
  let last = '';
  const baseY = y0;
  for (let f = 0; f < frames; f++) {
    h.input.feed(script(f));
    p.update(h);
    // фактическое смещение хитбокса от левого края стартового тайла
    const rx = p.x - sx * TILE;
    const ry = p.y - baseY;
    // тайлы относительно стартового тайла (стартовый тайл: x ∈ [0,16), низ = 16)
    const ax = rx;
    const ay = ry + (TILE - HH);
    const t0x = Math.floor(ax / TILE);
    const t1x = Math.floor((ax + HW - 1) / TILE);
    const t0y = Math.floor(ay / TILE);
    const t1y = Math.floor((ay + HH - 1) / TILE);
    const bottom = p.y + HH;
    let landRow = NaN;
    if (p.body.vy >= 0 && Math.floor((bottom - 1) / TILE) > Math.floor((prevBottom - 1) / TILE)) {
      landRow = Math.floor((ay + HH) / TILE);
    }
    prevBottom = bottom;
    const wall = kind === 'wallL' || kind === 'wallR' ? (p.x <= sx * TILE + 1 && kind === 'wallL' ? -1 : p.x + HW >= sx * TILE + TILE - 1 && kind === 'wallR' ? 1 : 0) : 0;
    const dir = Math.sign(p.body.vx);
    const key = `${t0x},${t1x},${t0y},${t1y},${wall}`;
    if (key !== last || !Number.isNaN(landRow)) {
      steps.push({ x0: t0x, x1: t1x, y0: t0y, y1: t1y, cx: ax + HW / 2, cy: ay + HH / 2, landRow, wall, dir });
      last = key;
    }
    // упали в нашей «пустоте» слишком низко — дальше смысла нет
    if (ry > 14 * TILE) break;
  }
  return { steps, name };
}

const templateCache = new Map<string, Record<StartKind, Template[]>>();

export function templatesFor(ab: Set<Ability>, wind = 0): Record<StartKind, Template[]> {
  // шаблоны сняты с физики героя: другие числа движения (набор игры) — другие шаблоны
  const key = [...ab].sort().join(',') + (wind ? `@${wind}` : '') + '|' + Object.values(MOVE).join(',');
  const hit = templateCache.get(key);
  if (hit) return hit;
  const res: Record<StartKind, Template[]> = { ground: [], wallL: [], wallR: [], air: [], airup: [], pop: [], water: [] };
  const rec = (kind: StartKind, script: (f: number) => number, frames: number, name: string, popVx = 0): Template => record(ab, kind, script, frames, name, popVx, wind);
  const dirs: [number, Action | null][] = [
    [-1, 'left'],
    [0, null],
    [1, 'right'],
  ];
  const F = 110;
  for (const [d, act] of dirs) {
    const m = act ? mask(act) : 0;
    const name = d < 0 ? 'L' : d > 0 ? 'R' : 'U';
    // падение/сход с края
    if (d !== 0) res.ground.push(rec('ground', () => m, F, `walk${name}`));
    for (const hold of [3, 7, 12, 99]) {
      res.ground.push(rec('ground', (f) => m | (f < hold ? mask('jump') : 0), F, `jump${name}${hold}`));
    }
    if (d !== 0) {
      // прыжок вверх, потом в сторону
      for (const late of [10, 18]) res.ground.push(rec('ground', (f) => mask('jump') | (f >= late ? m : 0), F, `jumpLate${name}${late}`));
      // разбег на месте невозможен в шаблоне, но прыжок с разворотом полезен
      res.ground.push(rec('ground', (f) => (f < 99 ? mask('jump') : 0) | (f < 8 ? (d > 0 ? mask('left') : mask('right')) : m), F, `jumpTurn${name}`));
    }
    if (ab.has('dash') && d !== 0) {
      res.ground.push(rec('ground', (f) => m | (f === 0 ? mask('dash') : 0), F, `gdash${name}`));
      // Короткий прыжок под балкой: отпустить прыжок до рывка, не задевая потолок.
      res.ground.push(rec('ground', (f) => m | (f === 0 ? mask('jump') : f === 2 ? mask('dash') : 0), F, `tapdash${name}`));
      for (const at of [6, 14, 22, 28, 30]) res.ground.push(rec('ground', (f) => m | mask('jump') | (f === at ? mask('dash') : 0), F, `jdash${name}${at}`));
      res.ground.push(rec('ground', (f) => m | (f === 0 ? mask('dash') : 0) | (f >= 4 ? mask('jump') : 0), F, `dashjump${name}`));
    }
    if (ab.has('double')) {
      for (const at of [10, 18, 26]) {
        res.ground.push(rec('ground', (f) => m | (f < at - 2 || f >= at ? mask('jump') : 0), F, `dj${name}${at}`));
      }
      if (ab.has('dash') && d !== 0) {
        res.ground.push(rec('ground', (f) => m | (f < 14 || f >= 16 ? mask('jump') : 0) | (f === 26 ? mask('dash') : 0), F, `djdash${name}`));
        res.ground.push(rec('ground', (f) => m | (f < 10 || f >= 12 ? mask('jump') : 0) | (f === 8 ? mask('dash') : 0), F, `dashdj${name}`));
      }
    }
    // воздушные старты (вход через край комнаты)
    res.air.push(rec('air', () => m, F, `air${name}`));
    res.airup.push(rec('airup', () => m | mask('jump'), F, `airup${name}`));
    if (ab.has('double')) {
      res.air.push(rec('air', (f) => m | (f >= 2 ? mask('jump') : 0), F, `airdj${name}`));
      res.airup.push(rec('airup', (f) => m | (f < 18 || f >= 20 ? mask('jump') : 0), F, `airupdj${name}`));
    }
    if (ab.has('dash') && d !== 0) {
      res.air.push(rec('air', (f) => m | (f === 1 ? mask('dash') : 0), F, `airdash${name}`));
      res.airup.push(rec('airup', (f) => m | mask('jump') | (f === 14 ? mask('dash') : 0), F, `airupdash${name}`));
    }
    // выпрыгивание из воды
    res.water.push(rec('water', () => m | mask('jump'), F, `water${name}`));
    if (ab.has('double')) res.water.push(rec('water', (f) => m | (f < 16 || f >= 18 ? mask('jump') : 0), F, `waterdj${name}`));
    // крюк: «подброс» после притяжения
    for (const v of [MOVE.hookPopVx]) {
      res.pop.push(rec('pop', () => m, F, `pop${name}${v}`, d === 0 ? 0 : d * v));
      if (ab.has('double')) res.pop.push(rec('pop', (f) => m | (f >= 9 ? mask('jump') : 0), F, `popdj${name}${v}`, d === 0 ? 0 : d * v));
      if (ab.has('dash') && d !== 0) res.pop.push(rec('pop', (f) => m | (f === 8 ? mask('dash') : 0), F, `popdash${name}${v}`, d * v));
    }
  }
  if (ab.has('wall')) {
    for (const side of [-1, 1] as const) {
      const kind: StartKind = side < 0 ? 'wallL' : 'wallR';
      const toward = side < 0 ? mask('left') : mask('right');
      const away = side < 0 ? mask('right') : mask('left');
      const list = side < 0 ? res.wallL : res.wallR;
      // соскользнуть вниз
      list.push(rec(kind, () => toward, 90, 'slide'));
      // отпустить
      list.push(rec(kind, () => away, 90, 'release'));
      // «вдоль стены»: держим к стене и прыгаем — слабый отскок, возврат к той же стене
      list.push(rec(kind, () => mask('jump') | toward, 90, 'hop'));
      // прыжки от стены: от стены, потом снова к стене через k кадров
      for (const k of [99, 5, 9, 14]) {
        list.push(rec(kind, (f) => (f < 2 ? mask('jump') : f < 99 ? mask('jump') : 0) | (f < k ? away : toward), 90, `wj${k}`));
      }
      if (ab.has('double')) {
        for (const at of [12, 20]) list.push(rec(kind, (f) => (f < at - 2 || f >= at ? mask('jump') : 0) | away, 90, `wjdj${at}`));
        list.push(rec(kind, (f) => (f < 14 || f >= 16 ? mask('jump') : 0) | (f < 8 ? away : toward), 90, `wjdjback`));
      }
      if (ab.has('dash')) {
        list.push(rec(kind, (f) => mask('jump') | away | (f === 8 ? mask('dash') : 0), 90, `wjdash`));
        list.push(rec(kind, (f) => away | (f === 1 ? mask('dash') : 0), 90, `walldash`));
      }
    }
  }
  templateCache.set(key, res);
  return res;
}

// ───────────────────── Комната в терминах валидатора ─────────────────────

interface GateInfo {
  x: number;
  y: number;
  h: number;
  w: number;
  /** Все ключи, нужные для прохода (пусто — открыта всегда / арена босса). */
  need: Key[];
}

interface VRoom {
  def: RoomDef;
  w: number;
  h: number;
  /** Базовые тайлы. */
  tiles: Uint8Array;
  ents: EntDef[];
  gates: GateInfo[];
  /** Доп. опоры (вывески, платформы): ключи "x,y". */
  extraSupport: Map<string, Key | null>;
  anchors: { x: number; y: number; requires?: Key; vane?: boolean }[];
  /** Есть ли в комнате ломкие стены. */
  breaks: boolean;
}

function sealKey(room: string, e: EntDef): Key {
  return `flag:seal:${room}:${e.x},${e.y}`;
}

/** A closed directional seal is a structural passage only if both live faces
 * are exactly the cut controlled by its one shared progression proof. */
function matchesCampLedgeSeal(ledge: VRoom, camp: VRoom): boolean {
  const [x,top,bottom]=LEDGE_CAMP_FACE;
  const s=CAMP_LEDGE_SEAL;
  const gate=ledge.ents.filter(e=>e.type==='gate'&&e.flag===CAMP_LEDGE_SEAL_FLAG);
  const seal=camp.ents.filter(e=>e.type==='seal'&&e.x===s.x&&e.y===s.y);
  if(gate.length!==1||seal.length!==1)return false;
  const g=gate[0]!,a=seal[0]!;
  if(g.x!==x||g.y!==top||Number(g.w??1)!==1||Number(g.h)!==s.h||
    g.concealedCampSeal!==true||g.style!=='stone'||g.need!==undefined||
    Number(a.w??1)!==1||Number(a.h)!==s.h||a.side!=='right'||a.need!=='ab:double'||
    sealKey(camp.def.id,a)!=='flag:'+CAMP_LEDGE_SEAL_FLAG||
    bottom-top+1!==s.h||camp.def.x*CELL_W+s.x!==ledge.def.x*CELL_W+x+1||
    camp.def.y*CELL_H+s.y!==ledge.def.y*CELL_H+top)return false;
  for(let i=0;i<s.h;i++){
    if(ledge.tiles[(top+i)*ledge.w+x]!==T.FAKE||
      camp.tiles[(s.y+i)*camp.w+s.x]!==T.BREAK)return false;
  }
  // A wider clear aperture beside mismatched evidence could bypass the seal.
  return ledge.tiles[(top-1)*ledge.w+x]===T.SOLID&&ledge.tiles[(bottom+1)*ledge.w+x]===T.SOLID&&
    camp.tiles[(s.y-1)*camp.w+s.x]===T.SOLID&&camp.tiles[s.floor*camp.w+s.x]===T.SOLID;
}

/** The three native Up contacts form one action only on the continuous
 * dry sounding bank. Unopened bars and the purse are separate nodes. */
function hasSillSoundingBank(r:VRoom):boolean {
  if(!isAuthoredSill(r.def))return false;
  const {echoes,station,floor,gate:[gx,gt,gb]}=SILL_LAYOUT;
  const stations=r.ents.filter(e=>e.type==='sillEchoes');
  const bars=r.ents.filter(e=>e.type==='gate'&&e.flag===SILL_WATERMARK);
  if(stations.length!==1||stations[0]!.x!==station[0]||stations[0]!.y!==station[1]||
    bars.length!==1||bars[0]!.x!==gx||bars[0]!.y!==gt||(bars[0]!.w??1)!==1||
    bars[0]!.h!==gb-gt+1||bars[0]!.style!=='bars'||bars[0]!.need!==undefined)return false;
  for(let x=echoes[0][0];x<=echoes[2][0];x++){
    if(r.tiles[floor*r.w+x]!==T.SOLID||r.tiles[(floor-1)*r.w+x]!==T.EMPTY||
      r.tiles[(floor-2)*r.w+x]!==T.EMPTY)return false;
  }
  return true;
}

/** Клетка, с которой печать ломается: вплотную к ней с нужной стороны, у пола. */
function sealSpot(e: EntDef): { x: number; y: number } {
  const w = Number(e.w ?? 1);
  const h = Number(e.h ?? 2);
  if (e.side === 'left') return { x: e.x - 1, y: e.y + h - 1 };
  if (e.side === 'right') return { x: e.x + w, y: e.y + h - 1 };
  if (e.side === 'up') return { x: e.x, y: e.y - 1 };
  return { x: e.x, y: e.y + h };
}

function buildVRoom(def: RoomDef): VRoom {
  const pr = parseRoom(def);
  const gates: GateInfo[] = [];
  const extraSupport = new Map<string, Key | null>();
  const anchors: VRoom['anchors'] = [];
  // The optional ride has no progression role. Its native tests certify the
  // time saving; the validator must prove the map using the old dry stairs.
  // For a damaged authored mount model the same fallback closed upper face.
  const mineMounted=mineCounterweightMounted(def);
  const mineShutter=MINE_COUNTERWEIGHT.hatch;
  if(!mineMounted&&mineCounterweightUpperMouth(def))
    for(let y=mineShutter.y;y<mineShutter.y+mineShutter.h;y++)pr.map.set(mineShutter.x,y,T.SOLID);
  for (const e of pr.ents) {
    const mineRole=mineCounterweightRole(def,e);
    if(mineRole!==null){
      if(mineRole==='shutter'&&mineMounted&&mineCounterweightExact(e,'shutter'))
        gates.push({x:mineShutter.x,y:mineShutter.y,h:mineShutter.h,w:mineShutter.w,need:['flag:'+MINE_HATCH_FLAG]});
      continue;
    }
    if (e.type === 'gate') {
      const flag = String(e.flag ?? '');
      let need: Key[];
      if (typeof e.need === 'string') need = [e.need];
      else if (flag.startsWith('ab:')) need = [flag];
      else if (flag.startsWith('all:')) need = flag.slice(4).split(',').map(f => f.trim()).map(f => f.startsWith('ab:') ? f : 'flag:' + f);
      else if (flag.startsWith('boss:')) need = [];
      else need = ['flag:' + flag];
      gates.push({ x: e.x, y: e.y, h: Number(e.h ?? 3), w: Number(e.w ?? 1), need });
    }
    // печать: ломкая стена, которую открывают только с одной стороны — как ворота с рычагом за ними
    if (e.type === 'seal') gates.push({ x: e.x, y: e.y, h: Number(e.h ?? 2), w: Number(e.w ?? 1), need: [sealKey(def.id, e)] });
    if (e.type === 'marketLift')
      for (let i = 0; i < Number(e.w); i++) extraSupport.set(`${e.x + i},${e.y}`, 'flag:' + e.flag);
    if (e.type === 'neon' || e.type === 'platform') {
      const w = Number(e.w ?? 3);
      // A vertical lift carries the same feet through every clear height.
      // Timing and landing on it are exercised separately with live inputs.
      // Bucket/Scale have native vertical carriers, not visually suspended cradles.
      // Match the exact authored rooms and still derive every sampled floor from
      // the entity's real travel and its collision-checked player clearance.
      const hoist=MILL_STORE_LAYOUT.hoist;
      const millCarrier=isAuthoredMillStore(def)&&e.millHoist===true&&e.x===hoist.x&&e.y===hoist.y&&
        e.w===hoist.w&&e.dy===hoist.dy;
      const service=MILL_SLUICE_LAYOUT.serviceHoist;
      const sluiceCarrier=isAuthoredMillSluice(def)&&e.millHoist===true&&e.x===service.x&&e.y===service.y&&
        e.w===service.w&&e.dy===service.dy;
      const balance=MILL_COUNTERWEIGHT_LAYOUT.car;
      const counterCarrier=isAuthoredMillCounterweight(def)&&e.millBalance===true&&e.x===balance.x&&e.y===balance.y&&
        e.w===balance.w&&e.dy===balance.top-balance.y;
      const verticalCarrier=e.suspended||isAuthoredFannBucket(def)||isAuthoredFannScale(def)||millCarrier||sluiceCarrier||counterCarrier;
      const rise = e.type === 'platform' && !e.dx && verticalCarrier ? Number(e.dy ?? 0) : 0;
      const tray=MILL_SLUICE_LAYOUT.tray;
      // The measured horizontal ride delivers the same grounded courier
      // across a clear rail before they jump to the upper service gallery.
      if(isAuthoredMillSluice(def)&&e.millTray===true&&e.x===tray.x&&e.y===tray.y&&e.w===tray.w&&e.dx===tray.dx){
        for(let x=tray.x+tray.dx;x<tray.x+tray.w;x++)
          if(pr.map.get(x,tray.y-1)!==T.SOLID&&pr.map.get(x,tray.y-2)!==T.SOLID)
            extraSupport.set(`${x},${tray.y}`,null);
      }
      for (let i = 0; i < w; i++) {
        for (let h = 0; h <= Math.min(pr.map.h, Math.abs(rise)); h++) {
          const floor = e.y + h * Math.sign(rise);
          if (floor < 2 || floor >= pr.map.h || pr.map.get(e.x+i,floor-1) === T.SOLID || pr.map.get(e.x+i,floor-2) === T.SOLID) break;
          extraSupport.set(`${e.x + i},${floor}`, null);
        }
      }
    }
    if (e.type === 'fannSaltCage' && isAuthoredFannSaltLift(def)) {
      // Same discrete standing-envelope model as a vertical suspended platform.
      // The two top-side yards are reachable only after the live middle brake.
      const [low, middle, high] = SALT_LIFT_LAYOUT.docks;
      for (let x = e.x; x < e.x + Number(e.w ?? 8); x++)
        for (let y = high; y <= low; y++)
          if (pr.map.get(x,y-1) !== T.SOLID && pr.map.get(x,y-2) !== T.SOLID)
            extraSupport.set(`${x},${y}`, y < middle ? 'flag:' + FANN_SALT_LIFT_BRAKE : null);
    }
    if (e.type === 'roadCarriage')
      for (let i = 0; i < ROAD_CARRIAGE_W; i++) {
        extraSupport.set(`${ROAD_CARRIAGE_FIRST + i},${e.y}`, '!flag:' + D.crossed);
        extraSupport.set(`${ROAD_CARRIAGE_LAST + i},${e.y}`, 'flag:' + D.crossed);
      }
    if (e.type === 'caveBrace' && e.span === true)
      for (let i = 0; i < CAVE_BRACE_W; i++) extraSupport.set(`${e.x + i},${e.y}`, 'flag:' + CAVE_BRACE);
    if (e.type === 'cliffStep')
      for (let i = 0; i < CLIFF_STEP_WIDTH; i++) extraSupport.set(`${e.x + i},${e.y}`, 'flag:' + (e.manual === true ? CLIFF.crossing : CLIFF.braced));
    if (e.type === 'homeRaft') {
      const top=isAuthoredHomeStairs(def)?STAIRS_LAYOUT.raft.top:HOME_RAFT_Y;
      for (let i = 0; i < HOME_RAFT_W; i++) extraSupport.set(`${e.x + i},${top}`, 'flag:' + H.raised);
    }
    // Optional late upward-only Watch Rear rings are deliberately not credited
    // for progression: the unchanged original middle stairs must pass without
    // them. Native route tests, rather than generic bidirectional graph edges,
    // verify the new convenience and its strict real save/input gate.
    if (watchRearAscentReserved(def,e)) continue;
    if (e.type === 'anchor' || e.type === 'rescueAnchor' || e.type === 'returnVane')
      anchors.push({ x: e.x, y: e.y, ...(e.type==='returnVane'&&isAuthoredReturnVane(def)?{vane:true}: {}) });
    if (e.type === 'reliefReturnAnchor') anchors.push({ x: e.x, y: e.y, requires: 'flag:pamir_relief_done' });
  }
  return { def, w: pr.map.w, h: pr.map.h, tiles: pr.map.data, ents: pr.ents, gates, extraSupport, anchors, breaks: pr.map.data.includes(T.BREAK) };
}

/** Сетка проходимости для набора ключей: 0 — свободно, 1 — твёрдо, 2 — опасно, 3 — вода. */
function passGrid(r: VRoom, keys: Set<Key>): Uint8Array {
  const g = new Uint8Array(r.w * r.h);
  for (let i = 0; i < g.length; i++) {
    const t = r.tiles[i]!;
    // мелководье (вода в один тайл) — брод: герой по нему ходит и прыгает как по земле (см. ledgeCell).
    // Ломкая стена для путей открыта: её разбивают с любой стороны
    g[i] = t === T.BREAK ? 0 : ledgeCell(t, r.tiles[i - r.w], r.tiles[i + r.w]);
  }
  for (const gt of r.gates) {
    if (gt.need.some((k) => !keys.has(k)))
      for (let y = gt.y; y < gt.y + gt.h; y++) for (let x = gt.x; x < gt.x + gt.w; x++) if (y >= 0 && y < r.h && x >= 0 && x < r.w) g[y * r.w + x] = 1;
  }
  return g;
}

// ───────────────────── Граф ─────────────────────

export interface ValidationReport {
  errors: string[];
  warnings: string[];
  /** Порядок получения ключей. */
  order: string[];
  reachableRooms: number;
  totalRooms: number;
  /** Ключ → ключи, нужные для него. */
  stats: Record<string, number>;
}

/**
 * При какой силе ветра проверяется мир: самый сильный порыв, затишье и затишье в тяжёлых ботинках.
 * Попутный ветер помогает прыжку, встречный мешает — поэтому одного сильного порыва мало.
 */
export const WIND_CHECKS: readonly { gust: number; name: string }[] = [
  { gust: WIND_PEAK, name: 'сильный порыв' },
  { gust: WIND_LULL, name: 'затишье' },
  { gust: WIND_LULL * WIND_ANCHOR, name: 'затишье в тяжёлых ботинках' },
];

/**
 * Проверка мира при каждой силе ветра из WIND_CHECKS. Отчёт — от сильного порыва; ошибки остальных прогонов
 * добавлены к нему с пометкой. Порядок ключей должен совпасть: иначе путь зависит от того, дует ли в спину.
 * В мире без ветра прогон один.
 */
export function validateWinds(rooms: readonly RoomDef[], opts: Omit<NonNullable<Parameters<typeof validateWorld>[1]>, 'gust'> = {}): ValidationReport {
  const rep = validateWorld(rooms, opts);
  if (!rooms.some((r) => r.wind)) return rep;
  for (const c of WIND_CHECKS.slice(1)) {
    const { start, final } = opts;
    const weak = validateWorld(rooms, { start, final, gust: c.gust });
    for (const e of weak.errors) if (!rep.errors.includes(e)) rep.errors.push(`Ветер, ${c.name}: ${e}`);
    if (!weak.errors.length && weak.order.join('|') !== rep.order.join('|')) rep.warnings.push(`Ветер, ${c.name}: ключи находятся в другом порядке — ${weak.order.filter((k, i) => k !== rep.order[i]).join(', ')}`);
  }
  return rep;
}

interface NodeRef {
  room: number;
  kind: 'g' | 'w' | 'a' | 's' | 'air' | 'up' | 'post';
  x: number;
  y: number;
  side: number;
}

const ALL_MOVE: Ability[] = ['dash', 'wall', 'double', 'swim', 'hook'];

export function validateWorld(
  rooms: readonly RoomDef[],
  opts: {
    start?: string;
    final?: string;
    debug?: boolean;
    debugNode?: RegExp;
    /** Для инструментов: на каждом шаге — ключи и клетки, где герой может стоять (комната → «x,y»). */
    onReach?: (keys: ReadonlySet<string>, stand: Map<string, Set<string>>) => void;
    /** Сила порыва в ветреных комнатах, доля от ветра комнаты. По умолчанию самый сильный порыв. */
    gust?: number;
    /** false — разбирать все комнаты заново на каждом шаге (для сверки с повторным использованием). */
    memo?: boolean;
  } = {},
): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  // ── структура
  const ids = new Set<string>();
  const cell = new Map<string, number>();
  rooms.forEach((r, i) => {
    if (ids.has(r.id)) errors.push(`Повтор id комнаты: ${r.id}`);
    ids.add(r.id);
    errors.push(...checkRoomShape(r));
    for (let y = 0; y < r.h; y++)
      for (let x = 0; x < r.w; x++) {
        if (!ownsCell(r,x,y)) continue;
        const k = `${r.x + x},${r.y + y}`;
        if (cell.has(k)) errors.push(`Наложение комнат ${r.id} и ${rooms[cell.get(k)!]!.id} в клетке ${k}`);
        cell.set(k, i);
      }
  });
  if (errors.length) return { errors, warnings, order: [], reachableRooms: 0, totalRooms: rooms.length, stats: {} };
  const flume = rooms.find(r=>r.id===FLUME_ROOM);
  const lens = rooms.find(r=>r.id===LENS_ROOM);
  const measurePivot = rooms.find(r => r.id === MEASURE_PIVOT);
  const measureWorkshop = rooms.find(isAuthoredMeasureRoom);
  const vrooms = rooms.map(buildVRoom);
  const roomAt = (cx: number, cy: number): number => cell.get(`${cx},${cy}`) ?? -1;

  // ── согласованность проходов
  const campLedge=vrooms.find(r=>isPamirCampLedge(r.def));
  const pamirCamp=vrooms.find(r=>isAuthoredPamirCamp(r.def));
  const pairedCampSeal=campLedge&&pamirCamp&&matchesCampLedgeSeal(campLedge,pamirCamp);
  if(campLedge&&pamirCamp&&!pairedCampSeal)
    errors.push('v_ledge → p_camp: не совпадают обе стороны скрытой печати');
  const open = (r: VRoom, x: number, y: number): boolean => {
    const t = r.tiles[y * r.w + x]!;
    return t !== T.SOLID && t !== T.ICE && t !== T.BREAK && t !== T.SPIKE;
  };
  vrooms.forEach((r) => {
    const d = r.def;
    for (const b of boundaries(d)) {
      const ni=roomAt(d.x+b.i+b.dx,d.y+b.j+b.dy);
      for(let t=0;t<b.length;t++) {
        const x=b.x+(b.dx?0:t),y=b.y+(b.dy?0:t);
        if (!open(r,x,y)) continue;
        if (ni<0) {
          if (b.dx || ownsTile(d,x,y) && x+b.dx>=0 && x+b.dx<r.w && y+b.dy>=0 && y+b.dy<r.h)
            errors.push(d.id+' проход в пустоту '+x+','+y);
          continue;
        }
        const n=vrooms[ni]!;
        const u=x+b.dx+(d.x-n.def.x)*CELL_W,v=y+b.dy+(d.y-n.def.y)*CELL_H;
        const campSealTile=pairedCampSeal&&r===campLedge&&n===pamirCamp&&b.side==='r'&&
          x===LEDGE_CAMP_FACE[0]&&y>=LEDGE_CAMP_FACE[1]&&y<=LEDGE_CAMP_FACE[2];
        if(!open(n,u,v)&&!campSealTile) errors.push(d.id+' → '+n.def.id+' несогласованный проход '+x+','+y);
      }
    }
  });

  // ── ключи
  if (!rooms.length) {
    errors.push('В мире нет ни одной комнаты');
    return { errors, warnings, order: [], reachableRooms: 0, totalRooms: 0, stats: {} };
  }
  const startId = opts.start ?? rooms[0]!.id;
  const startIdx = rooms.findIndex((r) => r.id === startId);
  if (startIdx < 0) {
    errors.push('Нет стартовой комнаты ' + startId);
    return { errors, warnings, order: [], reachableRooms: 0, totalRooms: rooms.length, stats: {} };
  }
  const finalId = opts.final;

  // Что даёт каждая «ключевая» сущность
  interface KeyItem {
    room: number;
    x: number;
    y: number;
    key: Key;
    need?: Key | Key[];
    hookContact?: boolean;
    postCarry?: boolean;
    /** Некоторые действия завершаются только на опоре, а не при пролёте рядом. */
    stand?: { x: number; y: number; w?: number };
    standAll?: readonly (readonly [number, number])[];
  }
  const keyItems: KeyItem[] = [];
  const surveyQuestInstalled=surveyLookoutHasQuestSource(rooms);
  /**
   * Светильники: замок «<флаг>:open» открывает не первый зажжённый, а тот, что зажжён `need`-м по счёту
   * (как Lamp.onLit в игре: общий счётчик флага сравнивается с `need` зажигаемого светильника).
   */
  const lamps: { room: number; x: number; y: number; key: Key; need: number; requires: Key[]; stand?: boolean; lit: boolean }[] = [];
  const collectibles: { room: number; x: number; y: number; what: string }[] = [];
  const saves: { room: number; x: number; y: number }[] = [];
  vrooms.forEach((r, ri) => {
    const sill=hasSillSoundingBank(r);
    // The final trail award is not a generic lever or a distance trigger.
    // Only replaying the real Pogo, two Hook contacts, delayed Double and
    // fresh release interaction licenses this progression key.
    if(r.def.id===PAMIR_TRACK10_ROOM){
      const [x,y]=SNOW_LAYOUT.rope;
      if(isAuthoredPamirTrack10(r.def)&&replayTrackSnow(r.def,parseRoom(r.def).map,new Set<Ability>(['hook','pogo','double'])))
        keyItems.push({room:ri,x,y,key:'flag:'+TRACK_SNOW_KEY,
          need:['ab:hook','ab:pogo','ab:double','flag:boss:leopard'],standAll:[SNOW_LAYOUT.control,SNOW_LAYOUT.rope]});
      else errors.push(`${r.def.id}: серия испытаний не подтверждена реальным вводом`);
    }
    // Discovery must come from the real weighted canvas, its genuine moving
    // colliders and the correctly timed native Double. Visiting or reaching
    // the final shelf through the maintenance shaft is not the award.
    if(r.def.id===VARZOB_LINEN_ROOM){
      const [x,y]=LINEN_LAYOUT.read;
      if(isAuthoredVarzobLinen(r.def)&&replayLinen(r.def,parseRoom(r.def).map,new Set<Ability>(['double'])))
        keyItems.push({room:ri,x,y,key:'flag:'+VARZOB_LINEN_EXIT_GATE,
          need:['flag:mill_clutch','flag:mill_brake','ab:double'],standAll:[LINEN_LAYOUT.pickup,LINEN_LAYOUT.read]});
      else errors.push(`${r.def.id}: открытие скрытой сушильни не подтверждено реальным вводом`);
    }
    // A hidden door receipt requires physical illumination, real oxygen
    // depletion and recovery, and the final grounded chest interaction.
    if(r.def.id===ASHT_CLOSET_ROOM){
      const [x,y]=CLOSET_LAYOUT.chest;
      if(isAuthoredAshtCloset(r.def)&&replayCloset(r.def,parseRoom(r.def).map,new Set<Ability>(['light','swim'])))
        keyItems.push({room:ri,x,y,key:'flag:'+ASHT_CLOSET_EXIT_GATE,
          need:['flag:l_home_kitchen_seen','ab:light','ab:swim'],standAll:[CLOSET_LAYOUT.light,CLOSET_LAYOUT.chest]});
      else errors.push(`${r.def.id}: открытие антресоли не подтверждено реальным вводом`);
    }
    // The fixed local shadow is an authored sequence: no fake generic
    // light trigger, equipment override, or discovery by room visit.
    if(r.def.id===RUINS_PALM_ROOM){
      const [x,y]=PALM_LAYOUT.stance;
      if(isAuthoredRuinsPalm(r.def)&&replayPalm(r.def,parseRoom(r.def).map,new Set<Ability>(['light'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RUINS_PALM_EXIT_GATE,
          need:['ab:light'],standAll:[PALM_LAYOUT.control,PALM_LAYOUT.stance]});
      else errors.push(`${r.def.id}: тень ладони не подтверждена реальным вводом`);
    }
    // Both local measures and the physically loaded moving cage, its
    // actual rider travel, and the timed fresh jump/read license the proof.
    if(r.def.id===RUINS_COIN_ROOM){
      const [x,y]=COIN_LAYOUT.read;
      if(isAuthoredRuinsCoin(r.def)&&replayCoin(r.def,parseRoom(r.def).map,new Set<Ability>()))
        keyItems.push({room:ri,x,y,key:'flag:'+RUINS_COIN_EXIT_GATE,
          need:['flag:sogd_public:open','flag:design:lift','flag:r_measure_left','flag:r_measure_right'],
          standAll:[...COIN_LAYOUT.measures,COIN_LAYOUT.pickup,COIN_LAYOUT.read]});
      else errors.push(`${r.def.id}: гирька и прыжок не подтверждены реальным вводом`);
    }
    // A real dive and surface release, followed by an owned fresh double jump.
    if(r.def.id===FANN_GLASS_ROOM){
      const [x,y]=GLASS_LAYOUT.read;
      if(isAuthoredFannGlass(r.def)&&replayGlass(r.def,parseRoom(r.def).map,new Set<Ability>(['double','swim'])))
        keyItems.push({room:ri,x,y,key:'flag:'+FANN_GLASS_EXIT_GATE,need:['ab:double','ab:swim'],standAll:[GLASS_LAYOUT.control,GLASS_LAYOUT.read]});
      else errors.push(`${r.def.id}: нырок и второй прыжок не подтверждены реальным вводом`);
    }
    // The negative is physically supported only when the local reversal has finished.
    if(r.def.id===UNDER_NEGATIVE_ROOM){
      const [x,y]=NEGATIVE_LAYOUT.read;
      if(isAuthoredUnderNegative(r.def)&&replayNegative(r.def,parseRoom(r.def).map,new Set<Ability>(['double'])))
        keyItems.push({room:ri,x,y,key:'flag:'+UNDER_NEGATIVE_EXIT_GATE,need:['ab:double','flag:'+FANN_DRAIN_LATCH],standAll:[NEGATIVE_LAYOUT.control,NEGATIVE_LAYOUT.read]});
      else errors.push(`${r.def.id}: обратный след и проявившийся настил не подтверждены реальным вводом`);
    }
    // Real native lower-ring Hook and reverse gust, independently owned.
    if(r.def.id===PAMIR_COPPER_ROOM){
      const [x,y]=COPPER_LAYOUT.read;
      if(isAuthoredPamirCopper(r.def)&&replayCopper(r.def,parseRoom(r.def).map,new Set<Ability>(['hook'])))
        keyItems.push({room:ri,x,y,key:'flag:'+PAMIR_COPPER_EXIT_GATE,need:['ab:hook','flag:boss:leopard','flag:'+O.shutter],standAll:[COPPER_LAYOUT.control,COPPER_LAYOUT.read]});
      else errors.push(`${r.def.id}: нижнее кольцо и обратный порыв не подтверждены реальным вводом`);
    }
    // Real postal Hook, fresh airborne clasp release and actual bridge landing.
    if(r.def.id===PAMIR_MAILBAG_ROOM){
      const [x,y]=MAILBAG_LAYOUT.read;
      if(isAuthoredPamirMailbag(r.def)&&replayMailbag(r.def,parseRoom(r.def).map,new Set<Ability>(['hook'])))
        keyItems.push({room:ri,x,y,key:'flag:'+PAMIR_MAILBAG_EXIT_GATE,need:['ab:hook','flag:boss:leopard'],standAll:[MAILBAG_LAYOUT.control,MAILBAG_LAYOUT.read]});
      else errors.push(`${r.def.id}: почтовое кольцо и освобождение в полёте не подтверждены реальным вводом`);
    }
    // Genuine quiet root, far-side dive below the hard roots, fresh dry fence.
    if(r.def.id===TUGAI_WHISPER_ROOM){
      const [x,y]=WHISPER_LAYOUT.fence;
      if(isAuthoredTugaiWhisper(r.def)&&replayWhisper(r.def,parseRoom(r.def).map,new Set<Ability>(['double','swim'])))
        keyItems.push({room:ri,x,y,key:'flag:'+TUGAI_WHISPER_EXIT_GATE,need:['ab:double','ab:swim'],standAll:[WHISPER_LAYOUT.root,WHISPER_LAYOUT.fence]});
      else errors.push(`${r.def.id}: тихий корень и подводный обход не подтверждены реальным вводом`);
    }
    // Local lamp, actual carried sheet, and a grounded lower latch.
    if(r.def.id===FANN_PAPER_ROOM){
      const [x,y]=PAPER_LAYOUT.latch;
      if(isAuthoredFannPaper(r.def)&&replayPaper(r.def,parseRoom(r.def).map))
        keyItems.push({room:ri,x,y,key:'flag:'+FANN_PAPER_EXIT_GATE,need:['flag:boss:leopard','flag:'+HISOR_WATCH_CHANGE_KEPT,'flag:'+HL.done],standAll:[PAPER_LAYOUT.control,PAPER_LAYOUT.page,PAPER_LAYOUT.latch]});
      else errors.push(`${r.def.id}: лампа, лист и нижний засов не подтверждены реальным вводом`);
    }
    if(r.def.id===RIM_RIDGE_ROOM){
      const [x,y]=RIDGE_LAYOUT.read;
      if(isAuthoredRimRidge(r.def)&&replayRidge(r.def,parseRoom(r.def).map,new Set<Ability>(['wall'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_RIDGE_APPROACH,need:['ab:wall','flag:boss:dev'],standAll:[RIDGE_LAYOUT.control,RIDGE_LAYOUT.read]});
      else errors.push(`${r.def.id}: два настоящих отскока и прыжок с разбега не подтверждены реальным вводом`);
    }
    if(r.def.id===RIM_RIDGE_END_ROOM){
      const [x,y]=RIDGE_END_LAYOUT.claim;
      if(isAuthoredRimRidgeEnd(r.def)&&replayRidgeEnd(r.def,parseRoom(r.def).map))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_RIDGE_PAYOFF,need:'flag:'+RIM_RIDGE_APPROACH,standAll:[RIDGE_END_LAYOUT.control,RIDGE_END_LAYOUT.claim]});
      else errors.push(`${r.def.id}: победа в добровольном бою не подтверждена реальным вводом`);
    }
    if(r.def.id===RIM_RIDGE_CACHE_ROOM){
      const [x,y]=RIDGE_CACHE_LAYOUT.claim,road=rooms.find(d=>d.id===RIM_RIDGE_ROOM);
      if(road&&isAuthoredRimRidgeCache(r.def)&&replayRidgeCache(road,r.def,new Set<Ability>(['wall'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_RIDGE_CACHE_RECEIPT,need:['ab:wall','flag:boss:dev'],stand:{x,y}});
      else errors.push(`${r.def.id}: скрытый отскок и награда не подтверждены реальным вводом`);
    }
    if(r.def.id===RIM_MIRROR_ROAD_ROOM){
      const [x,y]=MIRROR_ROAD_LAYOUT.read;
      if(isAuthoredRimMirrorRoad(r.def)&&replayMirrorRoad(r.def,parseRoom(r.def).map,new Set<Ability>(['swim','double'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_MIRROR_ROAD_RECEIPT,need:['ab:swim','ab:double','flag:boss:nahang'],standAll:[MIRROR_ROAD_LAYOUT.control,MIRROR_ROAD_LAYOUT.read]});
      else errors.push(`${r.def.id}: истинное течение, карман воздуха и поздний прыжок не подтверждены реальным вводом`);
    }
    if(r.def.id===RIM_MIRROR_END_ROOM){
      const [x,y]=MIRROR_END_LAYOUT.claim;
      if(isAuthoredRimMirrorEnd(r.def)&&replayMirrorEnd(r.def,parseRoom(r.def).map,new Set<Ability>(['double'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_MIRROR_END_RECEIPT,need:['ab:double','flag:'+RIM_MIRROR_ROAD_RECEIPT],standAll:[MIRROR_END_LAYOUT.control,MIRROR_END_LAYOUT.claim]});
      else errors.push(`${r.def.id}: разворот после полного выхода и свежий двойной прыжок не подтверждены реальным вводом`);
    }
    if(r.def.id===RIM_MIRROR_CACHE_ROOM){
      const [x,y]=MIRROR_CACHE_LAYOUT.claim;
      if(isAuthoredRimMirrorCache(r.def)&&replayMirrorCache(r.def,parseRoom(r.def).map,new Set<Ability>(['swim','double'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_MIRROR_CACHE_RECEIPT,need:['ab:swim','ab:double','flag:boss:nahang'],standAll:[MIRROR_CACHE_LAYOUT.control,MIRROR_CACHE_LAYOUT.claim]});
      else errors.push(`${r.def.id}: скрытый водный маршрут и настоящая сухая посадка не подтверждены реальным вводом`);
    }
    if(r.def.id===RIM_NEON_CACHE_ROOM){
      const [x,y]=NEON_CACHE_LAYOUT.claim,road=rooms.find(d=>d.id===RIM_NEON_ROAD_ROOM);
      if(road&&neonCacheLinked(r.def,road)&&replayNeonCache(road,r.def,new Set<Ability>(['double'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_NEON_CACHE_RECEIPT,need:['ab:double','flag:c_dispatch_done'],stand:{x,y}});
      else errors.push(r.def.id+': отражение, настоящий второй прыжок, опора и скрытый чердак не подтверждены реальным вводом');
    }
    if(r.def.id===RIM_NEON_END_ROOM){
      const [x,y]=NEON_END_LAYOUT.samovar,road=rooms.find(d=>d.id===RIM_NEON_ROAD_ROOM);
      if(road&&neonEndLinked(r.def,road)&&replayNeonEnd(r.def,parseRoom(r.def).map,road))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_NEON_END_RECEIPT,need:'flag:'+RIM_NEON_ROAD_RECEIPT,stand:{x,y}});
      else errors.push(`${r.def.id}: три сухие лестницы и настоящий отдых не подтверждены реальным вводом`);
    }
    if(r.def.id===RIM_NEON_ROAD_ROOM){
      const [x,y]=NEON_ROAD_LAYOUT.read,call=rooms.find(d=>d.id==='c_last_call');
      if(call&&neonRoadLinked(r.def,call)&&replayNeonRoad(r.def,parseRoom(r.def).map,new Set<Ability>(['dash','double'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_NEON_ROAD_RECEIPT,need:['ab:dash','ab:double','flag:c_dispatch_done'],stand:{x,y}});
      else errors.push(`${r.def.id}: настоящий рывок, второй прыжок и сухой карниз не подтверждены реальным вводом`);
    }
    if(r.def.id===RIM_ECHO_CACHE_ROOM){
      const [x,y]=ECHO_CACHE_LAYOUT.claim,road=rooms.find(d=>d.id===RIM_ECHO_ROAD_ROOM);
      if(road&&echoCacheLinked(r.def,road)&&replayEchoCache(road,r.def,new Set<Ability>(['light','hook'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_ECHO_CACHE_RECEIPT,need:['ab:light','ab:hook'],stand:{x,y}});
      else errors.push(`${r.def.id}: настоящий поворот с чарогом, тень и скрытая комната не подтверждены реальным вводом`);
    }
    if(r.def.id===RIM_ECHO_END_ROOM){
      const [x,y]=ECHO_END_LAYOUT.claim,road=rooms.find(d=>d.id===RIM_ECHO_ROAD_ROOM);
      if(road&&echoEndLinked(r.def,road)&&replayEchoEndCombat(r.def,parseRoom(r.def).map,road))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_ECHO_END_RECEIPT,need:['flag:'+RIM_ECHO_ROAD_RECEIPT,'ab:hook'],stand:{x,y}});
      else errors.push(`${r.def.id}: настоящий дубль, смена маршрута и победа не подтверждены реальным вводом`);
    }
    if(r.def.id===RIM_ECHO_ROAD_ROOM){
      const [x,y]=ECHO_ROAD_LAYOUT.read,cut=rooms.find(d=>d.id==='x_cut');
      if(cut&&echoRoadLinked(r.def,cut)&&replayEchoRoad(r.def,parseRoom(r.def).map,new Set<Ability>(['light','hook'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_ECHO_ROAD_RECEIPT,need:['ab:light','ab:hook'],standAll:[ECHO_ROAD_LAYOUT.control,ECHO_ROAD_LAYOUT.read]});
      else errors.push(`${r.def.id}: настоящий свет, зацеп и посадка не подтверждены вводом`);
    }
    if(r.def.id===RIM_CLOUD_CACHE_ROOM){
      const [x,y]=CLOUD_CACHE_LAYOUT.note,road=rooms.find(d=>d.id===RIM_CLOUD_ROAD_ROOM);
      if(road&&cloudCacheLinked(r.def,road)&&replayCloudCache(road,r.def,new Set<Ability>(['double'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_CLOUD_CACHE_RECEIPT,need:['ab:double','flag:boss:khurshed'],stand:{x,y}});
      else errors.push(`${r.def.id}: тайный проход, поздний второй прыжок и записка не подтверждены реальным вводом`);
    }
    if(r.def.id===RIM_CLOUD_END_ROOM){
      const [x,y]=CLOUD_END_LAYOUT.samovar,road=rooms.find(d=>d.id===RIM_CLOUD_ROAD_ROOM);
      if(road&&cloudEndLinked(r.def,road)&&replayCloudEnd(r.def,parseRoom(r.def).map,road))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_CLOUD_END_RECEIPT,need:'flag:'+RIM_CLOUD_ROAD_RECEIPT,stand:{x,y}});
      else errors.push(`${r.def.id}: сухой подъём к чайхане и настоящий отдых не подтверждены вводом`);
    }
    if(r.def.id===RIM_CLOUD_ROAD_ROOM){
      const[x,y]=CLOUD_ROAD_LAYOUT.read,cloud=rooms.find(d=>d.id===CLOUD_PASTURE_ROOM);
      if(cloud&&cloudRoadLinked(r.def,cloud)&&replayCloudRoad(r.def,parseRoom(r.def).map,new Set<Ability>(['double'])))keyItems.push({room:ri,x,y,key:'flag:'+RIM_CLOUD_ROAD_RECEIPT,need:['ab:double','flag:boss:khurshed'],standAll:[CLOUD_ROAD_LAYOUT.control,CLOUD_ROAD_LAYOUT.read]});
      else errors.push(`${r.def.id}: настоящая тяга и своевременный двойной прыжок не подтверждены вводом`);
    }
    if(r.def.id===RIM_RIVER_ROAD_ROOM){
      const [x,y]=RIVER_ROAD_LAYOUT.read,moor=rooms.find(d=>d.id===TUGAI_MOOR_ROOM);
      if(moor&&riverRoadLinked(r.def,moor)&&replayRiverRoad(r.def,parseRoom(r.def).map,new Set<Ability>(['swim'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_RIVER_ROAD_RECEIPT,need:['ab:swim','flag:boss:boar'],standAll:[RIVER_ROAD_LAYOUT.control,RIVER_ROAD_LAYOUT.read]});
      else errors.push(`${r.def.id}: настоящий воздушный карман, второй нырок и сухая лестница не подтверждены вводом`);
    }
    if(r.def.id===RIM_RIVER_END_ROOM){
      const [x,y]=RIVER_END_LAYOUT.samovar,road=rooms.find(d=>d.id===RIM_RIVER_ROAD_ROOM);
      if(road&&riverEndLinked(r.def,road)&&replayRiverEnd(r.def,parseRoom(r.def).map,road))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_RIVER_END_RECEIPT,need:'flag:'+RIM_RIVER_ROAD_RECEIPT,standAll:[RIVER_END_LAYOUT.start,RIVER_END_LAYOUT.samovar]});
      else errors.push(`${r.def.id}: сухой берег и нативный отдых не подтверждены вводом`);
    }
    if(r.def.id===RIM_RIVER_CACHE_ROOM){
      const[x,y]=RIVER_CACHE_LAYOUT.claim,road=rooms.find(d=>d.id===RIM_RIVER_ROAD_ROOM);
      if(road&&riverCacheLinked(r.def,road)&&replayRiverCache(road,r.def,new Set<Ability>(['swim'])))keyItems.push({room:ri,x,y,key:'flag:'+RIM_RIVER_CACHE_RECEIPT,need:['ab:swim','flag:boss:boar'],stand:{x,y}});
      else errors.push(`${r.def.id}: подводный корень, тихий воздушный карман и секретный переход не подтверждены вводом`);
    }
    if(r.def.id===RIM_COURT_CACHE_ROOM){
      const [x,y]=COURT_CACHE_LAYOUT.claim,road=rooms.find(d=>d.id===RIM_COURT_ROAD_ROOM);
      if(road&&courtCacheLinked(r.def,road)&&replayCourtCache(road,r.def,new Set<Ability>(['hook','light'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_COURT_CACHE_RECEIPT,need:['ab:hook','ab:light','flag:'+HISOR_THRONE_HATCH],stand:{x,y}});
      else errors.push(`${r.def.id}: боковое кольцо, настоящий чарог и скрытый переход не подтверждены вводом`);
    }
    if(r.def.id===RIM_COURT_END_ROOM){
      const [x,y]=COURT_END_LAYOUT.claim,road=rooms.find(d=>d.id===RIM_COURT_ROAD_ROOM);
      if(road&&courtEndLinked(r.def,road)&&replayCourtEnd(r.def,parseRoom(r.def).map,new Set<Ability>(['hook'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_COURT_END_RECEIPT,need:['ab:hook','flag:'+RIM_COURT_ROAD_RECEIPT],standAll:[COURT_END_LAYOUT.control,COURT_END_LAYOUT.claim]});
      else errors.push(`${r.def.id}: поворот настоящим крюком, посадка и две линии отражения не подтверждены вводом`);
    }
    if(r.def.id===RIM_COURT_ROAD_ROOM){
      const [x,y]=COURT_ROAD_LAYOUT.read,watch=rooms.find(d=>d.id===HISOR_WATCH_CHANGE_ROOM),cache=rooms.find(d=>d.id===RIM_COURT_CACHE_ROOM);
      if(watch&&courtRoadLinked(r.def,watch)&&replayCourtRoad(r.def,parseRoom(r.def).map,new Set<Ability>(['hook']),cache))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_COURT_ROAD_RECEIPT,need:['ab:hook','flag:'+HISOR_THRONE_HATCH],standAll:[COURT_ROAD_LAYOUT.control,COURT_ROAD_LAYOUT.stop,COURT_ROAD_LAYOUT.read]});
      else errors.push(`${r.def.id}: два настоящих кольца с противоположным направлением и широкая остановка не подтверждены вводом`);
    }
    if(r.def.id===RIM_WIND_CACHE_ROOM){
      const [x,y]=WIND_CACHE_LAYOUT.claim,road=rooms.find(d=>d.id===RIM_WIND_ROAD_ROOM);
      if(road&&windCacheLinked(r.def,road)&&replayWindCache(road,r.def,new Set<Ability>(['hook']),opts.gust??WIND_PEAK))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_WIND_CACHE_RECEIPT,need:['ab:hook','flag:boss:leopard'],stand:{x,y}});
      else errors.push(`${r.def.id}: третье настоящее кольцо, посадка под бровкой и скрытый переход не подтверждены вводом`);
    }
    if(r.def.id===RIM_WIND_END_ROOM){
      const [x,y]=WIND_END_LAYOUT.samovar,road=rooms.find(d=>d.id===RIM_WIND_ROAD_ROOM);
      if(road&&windEndLinked(r.def,road)&&replayWindEnd(r.def,parseRoom(r.def).map,new Set<Ability>(['hook'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_WIND_END_RECEIPT,need:['ab:hook','flag:'+RIM_WIND_ROAD_RECEIPT],standAll:[WIND_END_LAYOUT.control,WIND_END_LAYOUT.lever,WIND_END_LAYOUT.samovar]});
      else errors.push(`${r.def.id}: последнее кольцо, настоящий рычаг и нативный отдых не подтверждены реальным вводом`);
    }
    if(r.def.id===RIM_WIND_ROAD_ROOM){
      const [x,y]=WIND_ROAD_LAYOUT.read,prior=rooms.find(d=>d.id===PAMIR_TRACK07_ROOM),cache=rooms.find(d=>d.id===RIM_WIND_CACHE_ROOM);
      if(prior&&windRoadLinked(r.def,prior)&&replayWindRoad(r.def,parseRoom(r.def).map,new Set<Ability>(['hook']),opts.gust??WIND_PEAK,cache))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_WIND_ROAD_RECEIPT,need:['ab:hook','flag:boss:leopard'],standAll:[WIND_ROAD_LAYOUT.control,WIND_ROAD_LAYOUT.stop,WIND_ROAD_LAYOUT.read]});
      else errors.push(`${r.def.id}: два настоящих кольца в разных фазах ветра, опора и отметка не подтверждены вводом`);
    }
    if(r.def.id===RIM_SHIFT_ROAD_ROOM){
      const [x,y]=SHIFT_ROAD_LAYOUT.read,tools=rooms.find(d=>d.id==='k_tools'),end=rooms.find(d=>d.id===RIM_SHIFT_END_ROOM);
      if(tools&&shiftRoadLinked(r.def,tools)&&replayShiftRoad(r.def,parseRoom(r.def).map,new Set<Ability>(['light','double']),end))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_SHIFT_ROAD_RECEIPT,need:['ab:light','ab:double','flag:fann_echo_addressed'],standAll:[SHIFT_ROAD_LAYOUT.control,SHIFT_ROAD_LAYOUT.read]});
      else errors.push(`${r.def.id}: два настоящих эха и три двойных прыжка не подтверждены вводом`);
    }
    if(r.def.id===RIM_SHIFT_CACHE_ROOM){
      const [x,y]=SHIFT_CACHE_LAYOUT.claim,road=rooms.find(d=>d.id===RIM_SHIFT_ROAD_ROOM);
      if(road&&shiftCacheLinked(r.def,road)&&replayShiftCache(road,r.def,new Set<Ability>(['light','double'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_SHIFT_CACHE_RECEIPT,need:['ab:light','ab:double','flag:fann_echo_addressed'],stand:{x,y}});
      else errors.push(`${r.def.id}: тихий отзвук, чарог, настоящий двойной прыжок и скрытый переход не подтверждены вводом`);
    }
    if(r.def.id===RIM_SHIFT_END_ROOM){
      const [x,y]=SHIFT_END_LAYOUT.claim,road=rooms.find(d=>d.id===RIM_SHIFT_ROAD_ROOM);
      if(road&&shiftEndLinked(r.def,road)&&replayShiftEnd(r.def,parseRoom(r.def).map))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_SHIFT_END_RECEIPT,need:'flag:'+RIM_SHIFT_ROAD_RECEIPT,standAll:[SHIFT_END_LAYOUT.control,SHIFT_END_LAYOUT.claim]});
      else errors.push(`${r.def.id}: осыпь по реальным ярусам и победа не подтверждены вводом`);
    }
    if(r.def.id===RIM_KILN_ROAD_ROOM){
      const [x,y]=KILN_ROAD_LAYOUT.read;
      if(isAuthoredRimKilnRoad(r.def)&&replayKilnRoad(r.def,parseRoom(r.def).map,new Set<Ability>(['light'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_KILN_ROAD_RECEIPT,need:['ab:light','flag:boss:bronze'],standAll:[KILN_ROAD_LAYOUT.control,KILN_ROAD_LAYOUT.read]});
      else errors.push(`${r.def.id}: две реальные тяги и сухие посадки не подтверждены вводом`);
    }
    if(r.def.id===RIM_KILN_CACHE_ROOM){
      const [x,y]=KILN_CACHE_LAYOUT.claim;
      if(isAuthoredRimKilnCache(r.def)&&replayKilnCache(r.def,parseRoom(r.def).map,new Set<Ability>(['light'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_KILN_CACHE_RECEIPT,need:['ab:light','flag:boss:bronze'],standAll:[KILN_CACHE_LAYOUT.control,KILN_CACHE_LAYOUT.claim]});
      else errors.push(`${r.def.id}: косой свет, две съёмные плитки и реальный тайник не подтверждены вводом`);
    }
    if(r.def.id===RIM_KILN_END_ROOM){
      const [x,y]=KILN_END_LAYOUT.claim;
      if(isAuthoredRimKilnEnd(r.def)&&replayKilnEnd(r.def,parseRoom(r.def).map,new Set<Ability>(['light'])))
        keyItems.push({room:ri,x,y,key:'flag:'+RIM_KILN_END_RECEIPT,need:['ab:light','flag:'+RIM_KILN_ROAD_RECEIPT],standAll:[KILN_END_LAYOUT.control,KILN_END_LAYOUT.claim]});
      else errors.push(`${r.def.id}: два одновременных реальных луча и физическая ниша не подтверждены вводом`);
    }
    for (const e of r.ents) {
      if (sill&&e.type==='sillEchoes') keyItems.push({room:ri,x:e.x,y:e.y,
        key:'flag:'+SILL_WATERMARK,standAll:SILL_LAYOUT.echoes});
      if (e.type === 'shrine') {
        const authoredWing = e.ability === 'double' && isAuthoredWingShrine(r.def);
        const authoredHook = e.ability === 'hook' && isAuthoredHookShrine(r.def);
        const need = authoredWing ? SOGD_PUBLIC : typeof e.need === 'string' ? e.need : '';
        keyItems.push({ room: ri, x: e.x, y: e.y, key: 'ab:' + String(e.ability),
          ...(authoredHook ? { need: HOOK_SHRINE_PROOFS.map(flag => 'flag:' + flag as Key) }
            : need ? { need: 'flag:' + need as Key } : {}),
          ...(authoredWing || authoredHook ? { stand: { x: e.x, y: e.y } } : {}),
        });
      }
      if (e.type === 'caveBrace' && e.span !== true) keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + CAVE_BRACE,
        ...(e.authored===true && r.def.id==='k_drip' ? {stand:{x:e.x,y:e.y}} : {}) });
      if (e.type === 'turnPedal' && isAuthoredTurnPlatform(r.def)) keyItems.push({
        room:ri,x:e.x,y:e.y,stand:{x:e.x,y:e.y},key:'flag:'+TURN_REAR_FLAG,need:'flag:boss:dark',
      });
      if (e.type === 'postBasketLever' && isAuthoredPostBasket(r.def)) keyItems.push({
        room:ri,x:e.x,y:e.y,stand:{x:e.x,y:e.y},key:'flag:'+POST_BASKET_FLAG,
        need:['ab:hook','flag:boss:leopard'],postCarry:true,
      });
      if(e.type==='lever'){
        const bolt=isAuthoredFannBolt(r.def)&&e.flag===FANN_DRAIN_LATCH&&e.x===FANN_BOLT_LEVER.x&&e.y===FANN_BOLT_LEVER.y;
        const millPogo=isAuthoredMillCounterweight(r.def)&&e.millPogo===true&&e.flag===MILL_COUNTERWEIGHT_CLUTCH;
        const hydraulicSwim=(isAuthoredPierCaissons(r.def)&&e.flag===CAISSON_LATCH)||
          (isAuthoredPierSpillway(r.def)&&e.flag===SPILLWAY_LATCH);
        keyItems.push({room:ri,x:e.x,y:e.y,key:'flag:'+String(e.flag),
          ...(bolt?{need:'flag:'+FANN_ECHO_FLAG,stand:{x:e.x-1,y:e.y,w:3}}:millPogo?{need:'ab:pogo' as const}:hydraulicSwim?{need:'ab:swim' as const}:
            isAuthoredMine(r.def)&&e.mineHatch===true&&e.flag===MINE_HATCH_FLAG&&e.x===MINE_HATCH.x&&e.y===MINE_HATCH.y
              ?{need:'ab:double' as const,stand:{x:e.x,y:e.y}}:{})});
      }
      if (e.type==='floodRecord' && e.display!==true && isAuthoredSettlingBasin(r.def))
        keyItems.push({room:ri,x:e.x,y:e.y,stand:{x:e.x,y:e.y},key:'flag:'+BASIN_RECORD,
          need:['ab:swim',...BASIN_LATCHES.map(flag=>'flag:'+flag)]});
      // Стопор бьют в прыжке сверху; боковой удар и свет его не освобождают.
      if (e.type === 'pamirWatchRoute' && e.part === 'pin')
        keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + W.clear, need: 'ab:pogo' });
      if (e.type === 'pamirWatchRoute' && e.part === 'ledger')
        keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + W.call, need: 'flag:' + W.clear });
      if (e.type === 'pamirWatchRoute' && e.part === 'handle')
        keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + W.ready, need: 'flag:' + W.call });
      if (e.type === 'returnVane') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + PR.raised, need: ['ab:hook', 'flag:pamir_relief_done'], hookContact:isAuthoredReturnVane(r.def) });
      if (e.type === 'returnWindow' && !e.hisor) keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + PR.sent, need: isAuthoredReturnVane(r.def)?['flag:'+PR.raised,'flag:pamir_relief_done']:'flag:' + PR.raised,
        ...(isAuthoredReturnVane(r.def)?{stand:{x:e.x,y:e.y}}:{}) });
      if (e.type === 'rescueAnchor') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:pamir_rope_set', need: 'ab:hook' });
      if (e.type === 'rescueWinch') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:pamir_relief_done', need: 'flag:pamir_rope_set' });
      if (e.type === 'hisorLedger') {
        const authored=isAuthoredHisorOpenLedger(r.def);
        const stance=authored?{stand:{x:e.x,y:e.y}}:{};
        if (e.part === 'duty' || e.part === 'receipt')
          keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + HL[e.part],...stance });
        if (e.part === 'desk')
          keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + HL.done,
            need: ['flag:' + HL.duty, 'flag:' + HL.receipt, 'flag:' + HISOR_WATCH_CHANGE_KEPT,
              ...(authored?['flag:' + HISOR_SEAL_TRIAL_READ]:[])],...stance });
      }
      if (e.type === 'sealTrial') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + HISOR_SEAL_TRIAL_READ, need: 'ab:light',
        ...(isAuthoredHisorSealTrial(r.def)?{stand:{x:e.x,y:e.y}}:{}) });
      if (e.type === 'watchRelief') keyItems.push({ room: ri, x: e.x, y: e.y,
        key: 'flag:' + HISOR_WATCH_CHANGE_KEPT, need: 'flag:' + HISOR_SEAL_TRIAL_READ,
        ...(isAuthoredHisorWatchChange(r.def)?{stand:{x:e.x,y:e.y}}:{}) });
      if (e.type === 'threshold') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + (e.weight ? THRESHOLD.lifted : THRESHOLD.witnessed), need: 'flag:' + (e.weight ? 'boss:nahang' : THRESHOLD.lifted) });
      if (e.type === 'lastCall') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + (e.crank ? LAST_CALL.open : LAST_CALL.met), need: 'flag:' + (e.crank ? 'c_dispatch_done' : LAST_CALL.open) });
      if (e.type === 'dispatchPad') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:c_dispatch_dash', need: 'ab:dash' });
      if (e.type === 'dispatchSprint') keyItems.push({ room: ri, x: e.x + 12, y: e.y, key: 'flag:c_dispatch_signal', need: 'flag:c_dispatch_dash' });
      if (e.type === 'dispatchBoard' && e.part === 'switch') {
        const paired = e.paired === true;
        if (paired) keyItems.push({ room: ri, x: e.x + 1, y: e.y, key: 'dispatch:pickup', need: 'flag:c_dispatch_signal', stand: { x: e.x + 1, y: e.y } });
        keyItems.push({ room: ri, x: e.x - Number(paired), y: e.y, key: 'flag:c_dispatch_called',
          need: paired ? 'dispatch:pickup' : 'flag:c_dispatch_signal',
          stand: paired ? { x: e.x - 1, y: e.y } : undefined });
      }
      if (e.type === 'dispatchBoard' && e.part === 'end') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:c_dispatch_done', need: 'flag:c_dispatch_called' });
      if (e.type === 'riverBrake') keyItems.push({ room: ri, x: e.x, y: e.y - 1, key: 'flag:v_river_sluice', need: 'ab:pogo' });
      // Время отскока и подвижная скоба отдельно проверяются через управление в браузере.
      if (e.type === 'cliffBrace' && e.part === 'anchor') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:v_cliff_tension', need: ['ab:pogo', 'flag:' + CLIFF.sluice] });
      if (e.type === 'cliffBrace' && e.part === 'catch') {
        keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + CLIFF.braced, need: 'flag:v_cliff_tension' });
        if (e.manual !== true)
          keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + CLIFF.crossing, need: 'flag:' + CLIFF.braced });
      }
      if (e.type === 'cliffStep' && e.manual === true)
        keyItems.push({ room: ri, x: e.x - 1, y: e.y - 1, key: 'flag:' + CLIFF.crossing, need: 'flag:' + CLIFF.braced });
      if (e.type === 'riverSignal' && e.part === 'beacon') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:v_upper_lantern', need: 'ab:wall' });
      if (e.type === 'lakeGuide' && e.part === 'bank') {
        keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:l_guide_line', need: 'ab:swim' });
        keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:l_guide_done', need: 'flag:l_guide_bell' });
      }
      if (e.type === 'lakeGuide' && e.part === 'bell') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:l_guide_bell', need: 'flag:l_guide_line' });
      if (e.type === 'roadCarriage') keyItems.push({ room: ri, x: ROAD_CARRIAGE_FIRST + 1, y: e.y - 1, key: 'flag:' + D.crossed, need: 'flag:' + D.brief });
      if (e.type === 'roadToVarzob') {
        if (e.part === 'nasiba') {
          keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + D.brief, need: 'flag:boss:serpent' });
          keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + D.done, need: 'flag:' + D.signal });
        }
        if (e.part === 'flag') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + D.signal, need: 'flag:' + D.crossed });
      }
      if (r.def.id === 'k_bats' && e.type === 'npc' && e.id === 'spelunker')
        keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + F.quest, need: 'ab:light',
          ...(isAuthoredBatHall(r.def) ? {stand:{x:e.x,y:e.y}} : {}) });
      if (r.def.id === 'p_star' && e.type === 'npc' && e.id === 'astronom')
        keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + O.quest, need: ['ab:hook', 'ab:light'],
          ...(isAuthoredObservatory(r.def)?{stand:{x:e.x,y:e.y}}:{}) });
      if(isAuthoredWatchSaddle(r.def)){
        if(e.type==='watchSaddle'&&e.x===WATCH_SADDLE_LAYOUT.watch[0]&&e.y===WATCH_SADDLE_LAYOUT.watch[1])
          keyItems.push({room:ri,x:e.x,y:e.y,key:'flag:'+WATCH_SADDLE_DONE,stand:{x:e.x,y:e.y},need:'ab:hook'});
        if(e.type==='watchSaddleBasket'&&e.x===WATCH_SADDLE_LAYOUT.basket[0]&&e.y===WATCH_SADDLE_LAYOUT.basket[1])
          keyItems.push({room:ri,x:e.x,y:e.y,key:'flag:'+WATCH_SADDLE_BAG,stand:{x:e.x,y:e.y},need:['flag:'+PR.sent,'flag:'+WATCH_SADDLE_DONE]});
      }
      if (e.type === 'observatory' && e.part === 'shutter')
        keyItems.push({ room:ri,x:e.x,y:e.y,key:'flag:'+O.shutter,
          need:isAuthoredObservatoryShutter(r.def)?['flag:'+O.quest,'ab:hook']:'flag:'+O.quest,
          ...(isAuthoredObservatoryShutter(r.def)?{stand:{x:e.x,y:e.y}}:{}) });
      if(e.type==='observatory'&&e.part==='beacon'){
        const authored=isAuthoredObservatoryBeacon(r.def);
        keyItems.push({room:ri,x:e.x,y:e.y,key:'flag:'+O.beacon,
          need:['ab:light','flag:'+O.shutter,...(authored?['flag:'+O.quest]:[])],
          ...(authored?{stand:{x:e.x,y:e.y}}:{})});
      }
      if (e.type === 'fannTrail') {
        if (e.part === 'chalk')
          keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + F.chalk, need: ['ab:light', 'flag:' + F.quest],
            ...(isAuthoredTrailMarks(r.def)?{stand:{x:e.x+1,y:e.y,w:2}}:{}) });
        if (e.part === 'rim') {
          const dry = { x: e.x + FANN_RIM_DRY_DX, y: e.y, w: FANN_RIM_DRY_W };
          for (let i = 0; i < dry.w; i++)
            if (r.tiles[(dry.y + 1) * r.w + dry.x + i] !== T.SOLID) errors.push(`Нет сухой опоры у обвала (${r.def.id})`);
          keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + F.rim,
            need: ['ab:light', 'flag:' + F.quest, ...(isAuthoredTrailFault(r.def)?['flag:'+F.chalk]:[])], stand: dry });
        }
        if (e.part === 'mirror') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + F.aligned,
          need: ['ab:light', 'flag:' + F.chalk, 'flag:' + F.rim],
          ...(isAuthoredTrailMirror(r.def)?{stand:{x:e.x+1,y:e.y}}:{}) });
        if (e.part === 'rope') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + F.rope, need: 'flag:' + F.aligned,
          ...(isAuthoredTrailRope(r.def)?{stand:{x:e.x,y:e.y,w:2}}:{}) });
      }
      if (e.type === 'npc' && e.id === 'umed') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + AW.quest, need: 'ab:swim' });
      if (e.type === 'ashtWater' && e.part === 'pin') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + AW.pin, need: ['ab:swim', 'flag:' + AW.quest] });
      if (e.type === 'ashtWater' && e.part === 'valve') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + AW.flowing, need: 'flag:' + AW.pin });
      if(e.type==='lakeDoorHook'&&lakeDoorHookMounted(r.def))
        keyItems.push({room:ri,x:e.x,y:e.y,stand:{x:e.x,y:e.y},key:'flag:'+LAKE_DOOR_ROOM_PROOF,need:'flag:'+H.quest});
      if (e.type === 'floodedHome') {
        if (e.part === 'gulchehra') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + H.quest, need: 'ab:swim',
          ...(r.def.id===KITCHEN_GUIDE_ROOM&&r.def.footprint?.[1]==='10'?{stand:{x:e.x,y:e.y}}:{}) });
        if (e.part === 'kitchen') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + H.kitchen,
          ...(isAuthoredKitchen(r.def)?{need:['ab:swim','flag:'+H.quest],stand:{x:e.x,y:e.y}}:{need:'flag:' + H.quest}) });
        if (e.part === 'pin') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + H.raised,
          need:isAuthoredHomeStairs(r.def)?['ab:swim','flag:'+H.quest,'flag:'+H.kitchen]:'flag:'+H.kitchen });
        if (e.part === 'rubbing') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + H.rubbing,
          ...(isAuthoredHomeStairs(r.def)?{need:['ab:swim','flag:'+H.quest,'flag:'+H.kitchen,'flag:'+H.raised],stand:{x:e.x,y:e.y}}:{need:'flag:'+H.raised}) });
      }
      if (e.type === 'rafikRating') {
        if (e.part === 'phone') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + R.quest });
        if (e.part === 'receipt') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + R.report, need: 'flag:' + R.quest });
        if (e.part === 'wheel') keyItems.push({ room: ri, x: WHEEL_END_TILE, y: e.y, key: 'flag:' + R.wheel, need: ['flag:' + R.report, 'flag:' + R.gate] });
      }
      if (e.type === 'tugaiSurvey') {
        if (e.part === 'arzu') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + Q.quest,
          ...(isAuthoredTugaiCamp(r.def)?{stand:{x:e.x,y:e.y}}:{}) });
        if (e.part === 'bridge' || e.part === 'reeds') {
          const authored=isAuthoredSurveyLookout(r.def);
          // Runtime still honors imported active quests. In a fresh authored
          // world these are dormant until an actual Camp installs Arzu.
          if(!authored||surveyQuestInstalled)
            keyItems.push({room:ri,x:e.x,y:e.y,key:'flag:'+Q[e.part],need:'flag:'+Q.quest,
              ...(authored?{stand:{x:e.x,y:e.y}}:{})});
        }
        if (e.part === 'bank') {
          const authored=isAuthoredSurveyFork(r.def);
          keyItems.push({room:ri,x:e.x,y:e.y,key:'flag:'+Q.route,
            need:[...(authored?['flag:'+Q.quest]:[]),'flag:'+Q.bridge,'flag:'+Q.reeds],
            ...(authored?{stand:{x:e.x,y:e.y}}:{})});
        }
      }
      if (e.type === 'marketMeasure') {
        if (e.part === 'zarrina') keyItems.push({
          room: ri, x: e.x, y: e.y, key: 'flag:' + M.quest,
          ...(r.def.id === 'r_market' && r.def.footprint?.length === 3 ? { need: 'ab:light' } : {}),
        });
        if (e.part === 'left' || e.part === 'right') {
          const authored = isAuthoredMeasureRoom(r.def);
          const stand = authored ? { stand:{x:e.x,y:e.y} } : {};
          keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + M[e.part], need: 'flag:' + M.quest, ...stand });
          // In the authored workshop a post-repair reading exists only after
          // both faces to the real Pivot are connected, matching MarketMeasure.
          if (!authored || measurePivotLinked(r.def, measurePivot))
            keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + M.verified,
              need: authored ? ['flag:' + M.quest, 'flag:' + M.left, 'flag:' + M.right, 'flag:' + M.pin] : 'flag:' + M.pin, ...stand });
        }
        if (e.part === 'pin') {
          const authored = r.def.id===MEASURE_PIVOT && r.def.x===-32 && r.def.y===0 && r.def.footprint?.join('/')==='10/11/10';
          if (!authored || (e.x===MEASURE_PIVOT_PIN.x && e.y===MEASURE_PIVOT_PIN.y && measurePivotLinked(measureWorkshop,r.def)))
            keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + M.pin,
              need: ['flag:' + M.left, 'flag:' + M.right, 'ab:pogo', ...(authored ? ['flag:' + M.quest] : [])],
              ...(authored ? { stand:{x:e.x,y:e.y} } : {}) });
        }
      }
      if (e.type === 'sogdRail') keyItems.push({
        room: ri, x: e.x - RAIL_STEPS, y: e.y, key: 'flag:' + SOGD_RAIL,
        need: r.def.id === SOGD_RAIL && r.def.footprint?.length === 3 ? ['ab:light', 'flag:temple:open'] : 'ab:light',
      });
      if (e.type === 'sogdDaylight') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + SOGD_SHUTTERS, need: 'flag:' + SOGD_RAIL });
      if (e.type === 'sogdMemory' && e.panel === 'cloth' && isAuthoredCloth(r.def)) {
        const x = SOGD_CLOTH.readTile, y = SOGD_CLOTH.floor - 1;
        keyItems.push({ room: ri, x, y, stand: { x, y },
          key: 'flag:' + SOGD_CLOTH.flag, need: ['ab:light', 'flag:boss:bronze'] });
      }
      if (e.type === 'sogdMemory' && e.panel === 'edict' && isAuthoredEdict(r.def)) keyItems.push({
        room: ri, x: e.x, y: e.y, stand: { x: e.x, y: e.y },
        key: 'flag:' + SOGD_EDICT.flag, need: ['ab:light', 'flag:boss:bronze'],
      });
      if (e.type === 'echoDial') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:fann_echo_addressed', need: ['ab:light', 'ab:double'] });
      if (e.type === 'fannSaltCall' && e.brake === true && isAuthoredFannSaltLift(r.def))
        keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + FANN_SALT_LIFT_BRAKE, need: 'flag:boss:dark' });
      if(e.type==='flumeDrive'&&e.x===FLUME_LAYOUT.drive[0]&&e.y===FLUME_LAYOUT.drive[1]&&
        r.ents.filter(x=>x.type==='flumeDrive').length===1&&flumeLinked(flume,r.def,'wheel')&&
        r.tiles[(e.y+1)*r.w+e.x]===T.SOLID&&r.tiles[e.y*r.w+e.x]===T.EMPTY&&r.tiles[(e.y-1)*r.w+e.x]===T.EMPTY)
        keyItems.push({room:ri,x:e.x,y:e.y,stand:{x:e.x,y:e.y},key:'flag:'+FLUME_DRIVE_FLAG,need:'ab:swim'});
      if(e.type==='lensShutterControl'&&isAuthoredObservatory(r.def)&&
        e.x===LENS_LAYOUT.control[0]&&e.y===LENS_LAYOUT.control[1]&&
        r.ents.filter(x=>x.type==='lensShutterControl').length===1&&opticsShaftLinked(lens,r.def,'star')&&
        r.tiles[(e.y+1)*r.w+e.x]===T.SOLID&&r.tiles[e.y*r.w+e.x]===T.EMPTY&&r.tiles[(e.y-1)*r.w+e.x]===T.EMPTY)
        keyItems.push({room:ri,x:e.x,y:e.y,stand:{x:e.x,y:e.y},key:'flag:'+LENS_GATE,need:'flag:boss:leopard'});
      if (e.type === 'beachSafety' && isAuthoredBeachOverlook(r.def)) keyItems.push({
        room:ri, x:e.x, y:e.y, stand:{x:e.x,y:e.y}, key:'flag:'+BEACH_OVERLOOK_CLIFF, need:'flag:'+UPPER_PIER_NET,
      });
      if (e.type === 'upperPierWinch' && isAuthoredUpperPier(r.def)) keyItems.push({
        room:ri, x:e.x, y:e.y, stand:{x:e.x,y:e.y}, key:'flag:'+UPPER_PIER_NET, need:'flag:'+WATER_GAUGE_WEST,
      });
      if (e.type === 'waterGaugeRope' && isAuthoredWaterGauge(r.def)) keyItems.push({
        room:ri, x:e.x, y:e.y, stand:{x:e.x,y:e.y}, key:'flag:'+WATER_GAUGE_WEST, need:'flag:'+FANN_SALT_LIFT_BRAKE,
      });
      if(e.type==='millBrake'){
        const authored=isAuthoredMillDrive(r.def)&&e.needsClutch===true;
        keyItems.push({room:ri,x:e.x,y:e.y-1,key:'flag:'+MILL_DRIVE_BRAKE,
          need:authored?['ab:pogo','flag:'+MILL_COUNTERWEIGHT_CLUTCH]:'ab:pogo'});
      }
      if (e.type==='lamp' && isAuthoredRuinsWell(r.def) && e.flag==='well' &&
          e.x===RUINS_WELL_BOWL.x && e.y===RUINS_WELL_BOWL.y && e.requiresLight===true)
        keyItems.push({room:ri,x:e.x,y:e.y,stand:{x:e.x,y:e.y},key:'flag:well:open',need:'ab:light'});
      if (e.type === 'lamp' && !isAuthoredRuinsWell(r.def)) {
        const hall = isAuthoredHisorHall(r.def) && e.flag===HISOR_HALL_COUNT;
        // One node per genuine authored bowl. Duplicate or misplaced imports
        // cannot substitute for one of the distinct persisted lamp identities.
        if (!hall || (e.need===HISOR_HALL_LAMPS.length && e.requiresLight===true && e.persist===true &&
          HISOR_HALL_LAMPS.some(([x,y,k])=>x===e.x&&y===e.y&&k===e.legacyKey) &&
          !lamps.some(l=>l.room===ri && l.stand && l.x===e.x && l.y===e.y))) {
          lamps.push({ room: ri, x: e.x, y: e.y, key: 'flag:' + String(e.flag ?? 'lamp') + ':open',
            need: Math.max(1, Number(e.need ?? 1) || 1),
            requires: Array.isArray(e.requires) ? e.requires.filter((f): f is string => typeof f === 'string').map(f => 'flag:' + f) : [],
            stand: hall, lit: false });
        }
      }
      if (e.type === 'seal') keyItems.push({ room: ri, ...sealSpot(e), key: sealKey(r.def.id, e),
        ...(e.need==='ab:double'?{need:'ab:double'}:{}) });
      if (e.type==='hisorThroneKeeper'&&isAuthoredHisorThrone(r.def))keyItems.push({
        room:ri,x:e.x,y:e.y,stand:{x:e.x,y:e.y},key:'flag:'+HISOR_THRONE_READY,
        need:['flag:boss:shadow',...HISOR_THRONE_PROOF.map(flag=>'flag:'+flag)],
      });
      if (e.type==='hisorThroneHatchLever'&&hisorThroneHatchPaired(r.def,rooms.find(room=>room.id==='h_gate')))keyItems.push({
        room:ri,x:e.x,y:e.y,stand:{x:e.x,y:e.y},key:'flag:'+HISOR_THRONE_HATCH,
        need:['flag:'+HISOR_THRONE_READY,'flag:boss:shadow'],
      });
      if (e.type === 'boss') keyItems.push({ room: ri, x: e.x, y: e.y, key: 'flag:boss:' + String(e.boss),
        ...(e.boss==='leopard' && isAuthoredPamirPeak(r.def)
          ? {need:['flag:pamir_relief_done','flag:p_return_report_sent','ab:hook']}
          : e.boss==='shadow'&&isAuthoredHisorThrone(r.def)
            ? {stand:{x:e.x,y:e.y},need:[...HISOR_GUARDIANS.map(id=>'flag:boss:'+id),...HISOR_THRONE_PROOF.map(flag=>'flag:'+flag)]}
            : {}) });
      if (e.type === 'heart' || e.type === 'vessel' || e.type === 'coins' || e.type === 'fresco' || e.type === 'npc' || (e.type === 'millCargo' && !e.display) || e.type === 'lamb' || e.type === 'qitem' || e.type === 'flagspot')
        collectibles.push({ room: ri, x: e.x, y: e.y, what: `${e.type}@${r.def.id}` });
      // тайник должен быть достижим: проверяем середину его пола
      if (e.type === 'secret') collectibles.push({ room: ri, x: e.x + Math.floor(Number(e.w ?? 2) / 2), y: e.y + Number(e.h ?? 2) - 1, what: `secret@${r.def.id}` });
      if (e.type === 'save') saves.push({ room: ri, x: e.x, y: e.y });
    }
  });

  const startEnt = vrooms[startIdx]!.ents.find((e) => e.type === 'start') ?? vrooms[startIdx]!.ents.find((e) => e.type === 'save');
  if (!startEnt) {
    errors.push('В стартовой комнате нет точки старта');
    return { errors, warnings, order: [], reachableRooms: 0, totalRooms: rooms.length, stats: {} };
  }
  const startPos = { x: startEnt.x, y: startEnt.y };
  const keys = new Set<Key>();
  const order: string[] = [];
  let reach = new Set<number>();
  let finalGraph: Graph | undefined;
  const pinKey = 'flag:' + W.clear;
  type SoftNode = { description: string; canAct: boolean };
  type SoftRooms = Map<number, SoftNode[]>;
  const reportSoftlocks = (iter: number, had: string, rooms: SoftRooms, returned = false) => {
    for (const nodes of rooms.values()) {
      const remaining = returned ? nodes.filter(node => !node.canAct) : nodes;
      if (remaining.length) errors.push(`Софтлок [итерация ${iter}] (${remaining.length} точек): ${remaining.slice(0, 3).map(n => n.description).join('; ')} (ключи: ${had})`);
    }
  };
  let pending: { iter: number; had: string; landing: string; soft: SoftRooms } | undefined;
  const contactPoints = [...keyItems.filter(ki=>!ki.hookContact&&!ki.postCarry), ...lamps, ...collectibles];
  const sharifOpen = 'flag:' + SHARIF_SHOP_OPEN;
  const canEarnShop = sharifShopPairLinked(rooms.find(r=>r.id===SHARIF_ARCH_ROOM),rooms.find(r=>r.id===SHARIF_SHOP_ROOM),'east');
  const stages = 1 + new Set([pinKey, ...(canEarnShop?[sharifOpen]:[]), ...keyItems.map(item => item.key), ...lamps.map(lamp => lamp.key)]).size;
  // Разобранная геометрия живёт ровно одну проверку: набор комнат, ветер и числа движения в ней неизменны.
  const memo = new StageMemo(vrooms, roomAt, contactPoints, opts.memo ?? true);
  for (let iter = 0; iter < stages; iter++) {
    // Do not retain completed stages while constructing their replacements.
    reach.clear();
    const graph = buildGraph(vrooms, keys, roomAt, opts.gust ?? WIND_PEAK, memo);
    const starts = graph.startNodes(startIdx, startPos.x, startPos.y);
    if (!starts.length) {
      errors.push(`Стартовая точка (${startPos.x},${startPos.y}) в комнате ${startId} не стоит на полу`);
      return { errors, warnings, order, reachableRooms: 0, totalRooms: rooms.length, stats: { nodes: graph.count } };
    }
    reach = graph.reachFrom(starts);
    if (opts.onReach) {
      const stand = new Map<string, Set<string>>();
      for (const id of reach) {
        const r = graph.refs[id]!;
        if (r.kind !== 'g') continue;
        const rid = rooms[r.room]!.id;
        if (!stand.has(rid)) stand.set(rid, new Set());
        stand.get(rid)!.add(`${r.x},${r.y}`);
      }
      opts.onReach(new Set(keys), stand);
    }
    // граф построен с этими ключами: их и называем в сообщении о софтлоке, без найденного на этом шаге
    const had = [...keys].join(', ') || 'нет';
    // The last-pass samovar is not a checkpoint before its genuine native rest.
    const availableSaves=saves.filter(s=>rooms[s.room]!.id!==RIM_WIND_END_ROOM||keys.has('flag:'+RIM_WIND_END_RECEIPT));
    const saveNodes=availableSaves.length?graph.saveNodes(availableSaves):starts;
    // A real stage transition is safe only if the exact post-action standing
    // node in the next graph can reach a save, without acquiring any further key.
    const [back, rescued] = graph.reachToBoth(saveNodes, graph.hurtShared());
    if (pending) {
      const landed = graph.ids.get(pending.landing);
      reportSoftlocks(pending.iter, pending.had, pending.soft,
        keys.has(pinKey) && landed !== undefined && reach.has(landed) && back.has(landed));
      pending = undefined;
    }
    const action = !keys.has(pinKey) && graph.watchPin && reach.has(graph.watchPin.from) ? graph.watchPin : undefined;
    let gained = false;
    if (action) {
      // Evaluate this irreversible pin as its own stage, never together with
      // another key acquired elsewhere. Neither the old gate nor its geometry
      // opens early, and unrelated progress cannot fund this escape.
      keys.add(pinKey);
      order.push(`${pinKey} (${rooms[graph.roomOf(action.from)]!.id})`);
      gained = true;
    } else {
      if(canEarnShop&&!keys.has(sharifOpen)&&[...graph.sharifEastOrigins].some(n=>reach.has(n))) {
        keys.add(sharifOpen);
        order.push(`${sharifOpen} (${SHARIF_SHOP_ROOM})`);
        gained=true;
      }
      for (const ki of keyItems) {
        if (keys.has(ki.key)) continue;
        if (ki.key === pinKey && isAuthoredIceGully(vrooms[ki.room]!.def)) continue;
        if (ki.need && !(Array.isArray(ki.need) ? ki.need : [ki.need]).every((key) => keys.has(key))) continue;
        if (ki.stand && !graph.stands(reach, ki.room, ki.stand.x, ki.stand.y, ki.stand.w)) continue;
        if (ki.standAll && !ki.standAll.every(([x,y])=>graph.stands(reach,ki.room,x,y))) continue;
        if (ki.hookContact ? graph.hooked(reach,ki.room,ki.x,ki.y)
          : ki.postCarry ? graph.deliveredPost(reach,ki.room,ki.x,ki.y) : !!ki.standAll || graph.touches(reach,ki.room,ki.x,ki.y)) {
          keys.add(ki.key);
          order.push(`${ki.key} (${rooms[ki.room]!.id})`);
          gained = true;
        }
      }
      if (keys.has('ab:light')) {
        for (const l of lamps) if (!l.lit && l.requires.every((key) => keys.has(key)) && (l.stand ? graph.stands(reach,l.room,l.x,l.y) : graph.touches(reach,l.room,l.x,l.y))) l.lit = true;
        for (const l of lamps) {
          if (!l.lit || keys.has(l.key)) continue;
          // зажигать можно в любом порядке: этот светильник — последним
          if (lamps.filter((o) => o.lit && o.key === l.key).length < l.need) continue;
          keys.add(l.key);
          order.push(`${l.key} (${rooms[l.room]!.id})`);
          gained = true;
        }
      }
    }
    const canAct = action && iter + 1 < stages ? graph.reachToBoth([action.from], [])[0] : undefined;
    const soft: SoftRooms = new Map();
    for (const n of reach) {
      if (!back.has(n) && !(graph.shared(n) && rescued.has(n))) {
        const rid = graph.roomOf(n);
        const l = soft.get(rid) ?? [];
        l.push({ description: graph.describe(n), canAct: canAct?.has(n) ?? false });
        soft.set(rid, l);
      }
    }
    if (action && canAct && [...soft.values()].some(nodes => nodes.some(n => n.canAct)))
      pending = { iter, had, landing: action.landing, soft };
    else reportSoftlocks(iter, had, soft);
    if (!gained) { finalGraph=graph; break; }
    if (iter + 1 === stages) throw new Error('Progression grew beyond its declared keys');
  }
  const g = finalGraph!;
  if (opts.debug) for (const n of reach) warnings.push('node ' + g.describe(n));
  if (opts.debugNode)
    for (let n = 0; n < g.count; n++) {
      const d = g.describe(n);
      if (opts.debugNode.test(d)) warnings.push(`edges ${d} -> ${g.adj[n]!.map((m) => g.describe(m)).join(' | ')}`);
    }
  const reachedRooms = new Set<number>();
  for (const n of reach) reachedRooms.add(g.roomOf(n));
  vrooms.forEach((r, i) => {
    if (!reachedRooms.has(i)) errors.push(`Комната недостижима: ${r.def.id}`);
  });
  for (const ab of ALL_MOVE) {
    if (vrooms.some((r) => r.ents.some((e) => e.type === 'shrine' && e.ability === ab)) && !keys.has('ab:' + ab)) errors.push(`Способность недостижима: ${ab}`);
  }
  for (const c of collectibles) if (!g.touches(reach, c.room, c.x, c.y)) warnings.push(`Предмет недостижим: ${c.what} (${c.x},${c.y})`);
  for (const ki of keyItems) if (!keys.has(ki.key)) errors.push(`Ключ недостижим: ${ki.key} в ${rooms[ki.room]!.id}`);
  for (const key of new Set(lamps.map((l) => l.key))) {
    if (keys.has(key)) continue;
    const mine = lamps.filter((l) => l.key === key);
    const lit = mine.filter((l) => l.lit).length;
    errors.push(`Ключ недостижим: ${key} в ${rooms[mine[0]!.room]!.id} (светильников достижимо ${lit} из ${mine.length}, нужно ${Math.min(...mine.map((l) => l.need))})`);
  }
  if (finalId) {
    const fi = rooms.findIndex((r) => r.id === finalId);
    if (fi < 0 || !reachedRooms.has(fi)) errors.push(`Финальная комната ${finalId} недостижима`);
  }
  return { errors, warnings, order, reachableRooms: reachedRooms.size, totalRooms: rooms.length, stats: { nodes: g.count } };
}

// ───────────────────── Построение графа ─────────────────────

type ContactPoint = { room: number; x: number; y: number };

/** Only keys, lamps and collectibles ever query contacts. Number the exact
 * previous y±1 evidence cells of those positions once per validation; each
 * stage then stores its own witnesses. Other swept tiles still use the same
 * collision/exit checks. */
class ContactCells {
  private readonly inside: (Int32Array | undefined)[];
  /** Points an imported map may place outside its own room. */
  private readonly outside = new Map<string, number>();
  count = 0;

  constructor(private readonly rooms: readonly VRoom[], points: readonly ContactPoint[]) {
    this.inside = rooms.map(() => undefined);
    for (const { room, x, y } of points)
      for (const t of [y, y - 1, y + 1]) {
        if (this.slot(room, x, t) >= 0) continue;
        const r = rooms[room]!;
        if (inRoom(r, x, t)) (this.inside[room] ??= new Int32Array(r.w * r.h))[t * r.w + x] = ++this.count;
        else this.outside.set(`${room}|${x},${t}`, ++this.count);
      }
  }

  /** Number of the evidence cell, or −1 when nothing ever asks about it. */
  slot(room: number, x: number, y: number): number {
    const r = this.rooms[room]!;
    if (inRoom(r, x, y)) return (this.inside[room]?.[y * r.w + x] ?? 0) - 1;
    return this.outside.size ? (this.outside.get(`${room}|${x},${y}`) ?? 0) - 1 : -1;
  }
}

const inRoom = (r: VRoom, x: number, y: number): boolean =>
  Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < r.w && y >= 0 && y < r.h;

/** Узлы по клеткам: числовые плоскости вместо строк на каждый узел. Строковый ключ остаётся для точечных запросов. */
const NODE_PLANES = ['g', 'air', 'up', 's', 'a', 'post'] as const;
class NodeIds {
  private readonly planes: (Int32Array | undefined)[] = [];
  private readonly outside = new Map<string, number>();

  constructor(private readonly rooms: readonly VRoom[]) {}

  private plane(kind: NodeRef['kind'], side: number): number {
    if (kind === 'w') return side === -1 ? 6 : side === 1 ? 7 : -1;
    return side === 0 ? NODE_PLANES.indexOf(kind) : -1;
  }
  find(room: number, kind: NodeRef['kind'], x: number, y: number, side: number): number | undefined {
    const r = this.rooms[room], p = this.plane(kind, side);
    if (!r || p < 0 || !inRoom(r, x, y)) return this.outside.get(`${room}|${kind}|${x},${y},${side}`);
    const v = this.planes[room * 8 + p]?.[y * r.w + x];
    return v ? v - 1 : undefined; // в плоскости номер + 1: ноль — «узла нет»
  }
  add(room: number, kind: NodeRef['kind'], x: number, y: number, side: number, id: number): void {
    const r = this.rooms[room]!, p = this.plane(kind, side);
    if (p < 0 || !inRoom(r, x, y)) this.outside.set(`${room}|${kind}|${x},${y},${side}`, id);
    else (this.planes[room * 8 + p] ??= new Int32Array(r.w * r.h))[y * r.w + x] = id + 1;
  }
  get(key: string): number | undefined {
    const [room, kind, at] = key.split('|');
    const [x, y, side] = at!.split(',');
    return this.find(Number(room), kind as NodeRef['kind'], Number(x), Number(y), Number(side));
  }
  has(key: string): boolean {
    return this.get(key) !== undefined;
  }
}

interface NodeSet {
  has(n: number): boolean;
}

class Graph {
  readonly ids: NodeIds;
  refs: NodeRef[] = [];
  adj: number[][] = [];
  /**
   * Последняя твёрдая опора, на которую вернёт урон от шипов/пропасти: у опоры и точки входа — она сама,
   * у общих узлов (стена, вода, якорь) — опора того пути, что нашёл узел первым. У других путей она своя,
   * поэтому рёбер «урон → опора» в графе нет: см. `harm` и проверку софтлоков.
   */
  home: number[] = [];
  /** Из узла можно получить урон с возвратом на опору (шипы, пропасть, глубина без умения плавать). */
  hurt: boolean[] = [];
  /** Узел-источник для назначения home новым узлам. */
  ctx = -1;
  /** Для каждой клетки-свидетеля — узлы, чей путь через неё проходит. */
  private readonly witnesses: number[][];

  constructor(rooms: readonly VRoom[], private readonly contacts: ContactCells) {
    this.ids = new NodeIds(rooms);
    this.witnesses = Array.from({ length: contacts.count }, () => []);
  }
  count = 0;
  watchPin?: { from: number; landing: string };
  readonly sharifEastOrigins = new Set<number>();

  node(room: number, kind: NodeRef['kind'], x: number, y: number, side = 0): number {
    const known = this.ids.find(room, kind, x, y, side);
    if (known !== undefined) return known;
    const id = this.refs.length;
    this.ids.add(room, kind, x, y, side, id);
    this.refs.push({ room, kind, x, y, side });
    this.home.push(kind === 'g' || kind === 'air' || kind === 'up' || this.ctx < 0 ? id : this.home[this.ctx]!);
    this.hurt.push(false);
    this.adj.push([]);
    this.count++;
    return id;
  }
  edge(a: number, b: number): void {
    const edges=this.adj[a]!;
    if (a !== b && !edges.includes(b)) edges.push(b);
  }
  /**
   * Урон с возвратом. Герой возвращается туда, откуда пришёл, — нового в достижимости это не даёт,
   * а ребро к «первой нашедшей» опоре спасало бы чужие пути (берег в яме → вода → шипы → уступ с чайханой).
   */
  harm(n: number): void {
    this.hurt[n] = true;
  }
  /** Общий узел: своей опоры для возврата у него нет (стена, вода, якорь, воздух под настилом). */
  shared(n: number): boolean {
    return this.home[n] !== n;
  }
  /** Общие узлы, из которых можно получить урон с возвратом. */
  hurtShared(): number[] {
    const out: number[] = [];
    for (let n = 0; n < this.count; n++) if (this.hurt[n] && this.shared(n)) out.push(n);
    return out;
  }
  touch(n: number, room: number, x: number, y: number): void {
    const slot = this.contacts.slot(room, x, y);
    if (slot >= 0) this.witness(n, slot);
  }
  witness(n: number, slot: number): void {
    this.witnesses[slot]!.push(n);
  }
  roomOf(n: number): number {
    return this.refs[n]!.room;
  }
  describe(n: number): string {
    const r = this.refs[n]!;
    return `${ROOM_NAMES[r.room]} (${r.x},${r.y}) [${r.kind}]`;
  }
  reachFrom(starts: number[]): Set<number> {
    const seen = new Set<number>(starts);
    const q = [...starts];
    while (q.length) {
      const n = q.pop()!;
      for (const m of this.adj[n]!) if (!seen.has(m)) {
        seen.add(m);
        q.push(m);
      }
    }
    return seen;
  }
  /** Откуда можно дойти до first и откуда — до second. Обратные рёбра лежат подряд: по узлам назначения. */
  reachToBoth(first: number[], second: number[]): [NodeSet, NodeSet] {
    const at = new Int32Array(this.count + 1);
    for (const list of this.adj) for (const b of list) at[b + 1]!++;
    for (let n = 0; n < this.count; n++) at[n + 1]! += at[n]!;
    const next = at.slice();
    const from = new Int32Array(at[this.count]!);
    this.adj.forEach((list, a) => {
      for (const b of list) from[next[b]!++] = a;
    });
    const reach = (targets: number[]): NodeSet => {
      const seen = new Uint8Array(this.count);
      const q = [...targets];
      for (const n of targets) seen[n] = 1;
      while (q.length) {
        const n = q.pop()!;
        for (let i = at[n]!; i < at[n + 1]!; i++) {
          const m = from[i]!;
          if (seen[m]) continue;
          seen[m] = 1;
          q.push(m);
        }
      }
      return { has: (n) => seen[n] === 1 };
    };
    return [reach(first), reach(second)];
  }
  startNodes(room: number, x: number, y: number): number[] {
    const id = this.ids.get(`${room}|g|${x},${y},0`);
    // не на полу — пусто: об этом скажет validateWorld (ошибкой в отчёте, а не исключением)
    return id === undefined ? [] : [id];
  }
  saveNodes(saves: { room: number; x: number; y: number }[]): number[] {
    const out: number[] = [];
    for (const s of saves) {
      const k = `${s.room}|g|${s.x},${s.y},0`;
      const id = this.ids.get(k);
      if (id !== undefined) out.push(id);
    }
    return out;
  }
  touches(reach: Set<number>, room: number, x: number, y: number): boolean {
    for (const t of [y, y - 1, y + 1]) {
      const slot = this.contacts.slot(room, x, t);
      if (slot >= 0 && this.witnesses[slot]!.some((n) => reach.has(n))) return true;
    }
    return false;
  }

  hooked(reach:Set<number>,room:number,x:number,y:number):boolean {
    const id=this.ids.get(`${room}|a|${x},${y},0`);
    return id!==undefined&&reach.has(id);
  }

  deliveredPost(reach:Set<number>,room:number,x:number,y:number):boolean {
    const id=this.ids.get(`${room}|post|${x},${y},0`);
    return id!==undefined&&reach.has(id);
  }

  stands(reach: Set<number>, room: number, x: number, y: number, width = 1): boolean {
    for (let i = 0; i < width; i++) {
      const node = this.ids.get(`${room}|g|${x + i},${y},0`);
      if (node !== undefined && reach.has(node)) return true;
    }
    return false;
  }
}

let ROOM_NAMES: string[] = [];

/** Разобранная геометрия одной комнаты при одном сочетании способностей, ворот и условных опор. */
interface RoomState {
  /** Шаблоны движений. Тот же объект — те же способности, та же сила ветра и те же числа движения. */
  tpl: Record<StartKind, Template[]>;
  /** Закрытые ворота, действующие условные опоры и включённые якоря. */
  signature: string;
  /** Клетки шва верхних выходов: зависят и от ворот соседа. */
  seam: Set<number> | undefined;
  seamKey: string;
  grid: Uint8Array;
  /** Та же сетка битами: 1 << клетка; TRACKED — через клетку кто-то проверяет касание. */
  bits: Uint8Array;
  /** Опоры вне тайлов, действующие при этих ключах. */
  extra: Uint8Array;
  /** Где герой может стоять. */
  stand: Uint8Array;
  /** Метка связной воды для каждой клетки; нет воды — нет и таблицы. */
  water: Int32Array | undefined;
  /** Записанные пути: `trackKey` → действия над графом. */
  tracks: Map<number, number[]>;
}

/** Действия записанного пути. В числе: младшие три бита — вид, остальное — клетка или номер. */
const TRACK = { stand: 0, water: 1, wallL: 2, wallR: 3, anchor: 4, harm: 5, touch: 6, exit: 7 } as const;
const EXITS = ['l', 'r', 'u', 'd'] as const;
const ROCK = 1 << 1, HAZARD = 1 << 2, WATER = 1 << 3, TRACKED = 1 << 5;
const START_KINDS: readonly StartKind[] = ['ground', 'wallL', 'wallR', 'air', 'airup', 'pop', 'water'];

/**
 * Что сохраняется между шагами прогрессии внутри ОДНОЙ проверки мира.
 *
 * Ключ открывает ворота в одной-двух комнатах, а разбирались заново все. Сетка, опоры, вода и пути по шаблонам
 * зависят только от тайлов (они неизменны) и от входов, перечисленных в RoomState: шаблоны (способности, ветер),
 * ворота, условные опоры, якоря, шов. Любой из них изменился — комната разбирается заново. Прежнее состояние
 * не хранится, поэтому памяти нужно на один экземпляр мира, сколько бы ни было шагов.
 *
 * НЕ сохраняются: прогоны настоящего героя (`replay*`: движущиеся платформы, ветровые испытания, сценарные ходы),
 * переходы между комнатами (`exitTo` — зависят от ключей и соседа), сам граф, его порядок и достижимость.
 */
class StageMemo {
  private readonly rooms: (RoomState | undefined)[];
  readonly contacts: ContactCells;
  /** Где у комнаты с вырезом возможен шов: своя клетка, клетка соседа, клетка шва. */
  readonly seams: { x: number; y: number; ni: number; tx: number; ty: number; at: number }[][];
  /** Горящие буквы, сквозь которые можно спрыгнуть. */
  readonly neon: EntDef[][];

  constructor(readonly vrooms: readonly VRoom[], roomAt: (cx: number, cy: number) => number, points: readonly ContactPoint[], readonly reuse: boolean) {
    this.rooms = vrooms.map(() => undefined);
    this.contacts = new ContactCells(vrooms, points);
    this.neon = vrooms.map((r) => r.ents.filter((e) => e.type === 'neon'));
    this.seams = vrooms.map(({ def: d, w }) => {
      const out: StageMemo['seams'][number] = [];
      if (!d.footprint || d.h < 2) return out;
      for (const b of boundaries(d)) {
        if (b.dy !== -1 || b.j === 0) continue;
        const ni = roomAt(d.x + b.i, d.y + b.j - 1);
        if (ni < 0) continue;
        const dest = vrooms[ni]!.def;
        for (let x = b.x; x < b.x + b.length; x++)
          out.push({ x, y: b.y, ni, tx: x + (d.x - dest.x) * CELL_W, ty: b.y - 1 + (d.y - dest.y) * CELL_H, at: (b.y - 1) * w + x });
      }
      return out;
    });
  }

  room(ri: number, keys: Set<Key>, tpl: Record<StartKind, Template[]>): RoomState {
    const r = this.vrooms[ri]!;
    let signature = '';
    for (const gate of r.gates) signature += gate.need.some((k) => !keys.has(k)) ? '1' : '0';
    signature += '|';
    for (const key of r.extraSupport.values()) if (key !== null) signature += holds(key, keys) ? '1' : '0';
    signature += '|';
    for (const a of r.anchors) if (a.requires) signature += keys.has(a.requires) ? '1' : '0';
    const old = this.rooms[ri];
    if (this.reuse && old && old.tpl === tpl && old.signature === signature) return old;
    const grid = passGrid(r, keys);
    const extra = new Uint8Array(r.w * r.h);
    for (const [at, key] of r.extraSupport) {
      const [x, y] = at.split(',').map(Number) as [number, number];
      if (inRoom(r, x, y) && holds(key, keys)) extra[y * r.w + x] = 1;
    }
    return this.rooms[ri] = {
      tpl, signature, seam: undefined, seamKey: '', grid, extra,
      bits: grid.map((c, i) => 1 << c | (this.contacts.slot(ri, i % r.w, Math.floor(i / r.w)) >= 0 ? TRACKED : 0)),
      stand: standGrid(r, grid, extra), water: waterLabels(r, grid), tracks: new Map(),
    };
  }
}

/** Записать действие, если из этой точки его ещё не было. */
function emit(out: number[], seen: Set<number>, code: number): void {
  if (seen.has(code)) return;
  seen.add(code);
  out.push(code);
}

/** Биты всех клеток под хитбоксом. За краем комнаты тайлы продолжаются; клетки шва (если задан) не в счёт. */
function sweep(bits: Uint8Array, w: number, h: number, x0: number, x1: number, y0: number, y1: number, seam?: Set<number>): number {
  let all = 0;
  for (let y = y0; y <= y1; y++) {
    const row = (y < 0 ? 0 : y >= h ? h - 1 : y) * w;
    for (let x = x0; x <= x1; x++) {
      if (seam && x >= 0 && x < w && seam.has(y * w + x)) continue;
      all |= bits[row + (x < 0 ? 0 : x >= w ? w - 1 : x)]!;
    }
  }
  return all;
}

/** Действует ли условная опора: null — всегда, «!ключ» — пока ключа нет. */
const holds = (key: Key | null, keys: Set<Key>): boolean =>
  key === null || (key.startsWith('!') ? !keys.has(key.slice(1)) : keys.has(key));

/** Клетки, где герой стоит: место для тела и опора под ногами. */
function standGrid(r: VRoom, grid: Uint8Array, extra: Uint8Array): Uint8Array {
  const out = new Uint8Array(r.w * r.h);
  for (let y = 0; y < r.h; y++)
    for (let x = 0; x < r.w; x++) {
      const i = y * r.w + x;
      const c0 = grid[i]!;
      // за краем комнаты тайлы продолжаются (см. Tilemap.get)
      const c1 = y > 0 ? grid[i - r.w]! : c0;
      if (!(c0 === 0 || c0 === 4 || c0 === 3) || !(c1 === 0 || c1 === 4)) continue;
      const under = y + 1 < r.h ? grid[i + r.w]! : c0;
      if (under === 3) continue;
      if (under === 1 || under === 4 || (y + 1 < r.h && extra[i + r.w])) out[i] = 1;
    }
  return out;
}

/** Водоёмы: метка связной воды (первая её клетка в порядке чтения) для каждой клетки, −1 — не вода. */
function waterLabels(r: VRoom, grid: Uint8Array): Int32Array | undefined {
  if (!grid.includes(3)) return undefined;
  const lab = new Int32Array(r.w * r.h).fill(-1);
  const q: number[] = [];
  for (let start = 0; start < grid.length; start++) {
    if (lab[start]! >= 0 || grid[start] !== 3) continue;
    q.push(start);
    while (q.length) {
      const i = q.pop()!;
      if (lab[i]! >= 0 || grid[i] !== 3) continue;
      lab[i] = start;
      const x = i % r.w;
      if (x + 1 < r.w) q.push(i + 1);
      if (x > 0) q.push(i - 1);
      if (i + r.w < grid.length) q.push(i + r.w);
      if (i >= r.w) q.push(i - r.w);
    }
  }
  return lab;
}

function buildGraph(vrooms: VRoom[], keys: Set<Key>, roomAt: (cx: number, cy: number) => number, gust: number, memo: StageMemo): Graph {
  ROOM_NAMES = vrooms.map((r) => r.def.id);
  const ab = new Set<Ability>();
  for (const k of keys) if (k.startsWith('ab:')) ab.add(k.slice(3) as Ability);
  const moves = new Set([...ab].filter((a) => ALL_MOVE.includes(a)));
  // ветреная комната: шаблоны сняты при одной силе порыва; остальные — отдельными прогонами (validateWinds)
  const tplOf = vrooms.map(r => {
    const wind=isAuthoredBrokenSpur(r.def) ? 0 : (r.def.wind ?? 0)*gust;
    const usual=templatesFor(moves,wind);
    if(!isAuthoredSill(r.def)||!moves.has('double')||!moves.has('dash'))return usual;
    // Sample the calibrated late burst with real Player physics, rather than
    // injecting an edge or declaring the authored spike bed walkable.
    const late=record(moves,'ground',f=>mask('right')|
      (f<21||f>=22&&f<=50?mask('jump'):0)|(f===51?mask('dash'):0),100,'sillLateBurst',0,wind);
    return {...usual,ground:[...usual.ground,late]};
  });
  const g = new Graph(vrooms, memo.contacts);
  const states = vrooms.map((_r, ri) => memo.room(ri, keys, tplOf[ri]!));
  const grids = states.map((s) => s.grid);
  const HH = heroH();

  const cellAt = (ri: number, x: number, y: number): number => {
    const r = vrooms[ri]!;
    const cx = x < 0 ? 0 : x >= r.w ? r.w - 1 : x;
    const cy = y < 0 ? 0 : y >= r.h ? r.h - 1 : y;
    return grids[ri]![cy * r.w + cx]!;
  };
  const extra = (ri: number, x: number, y: number): boolean => {
    const r = vrooms[ri]!;
    if (inRoom(r, x, y)) return states[ri]!.extra[y * r.w + x] === 1;
    const key = r.extraSupport.get(`${x},${y}`);
    return key !== undefined && holds(key, keys);
  };
  const support = (ri: number, x: number, y: number): boolean => {
    const c = cellAt(ri, x, y);
    if (c === 1 || c === 4) return true;
    if (y >= vrooms[ri]!.h) return false;
    return extra(ri, x, y);
  };
  const free = (ri: number, x: number, y: number, swim: boolean): boolean => {
    const c = cellAt(ri, x, y);
    return c === 0 || c === 4 || (c === 3 && swim);
  };
  const standable = (ri: number, x: number, y: number): boolean => {
    const r = vrooms[ri]!;
    if (inRoom(r, x, y)) return states[ri]!.stand[y * r.w + x] === 1;
    // An imported explicit hook may sit between tiles. Preserve the original point
    // queries, including the same Tilemap indexing: flooring loses legal transitions.
    if (x < 0 || x >= r.w || y < 0 || y >= r.h) return false;
    const foot = cellAt(ri, x, y), head = cellAt(ri, x, y - 1);
    return (foot === 0 || foot === 4 || foot === 3) && (head === 0 || head === 4) &&
      support(ri, x, y + 1) && cellAt(ri, x, y + 1) !== 3;
  };

  /** Клетка-представитель водоёма, которому принадлежит клетка. */
  const waterCell = (ri: number, x: number, y: number): number => {
    const r = vrooms[ri]!;
    const cx = Math.max(0, Math.min(r.w - 1, x));
    const cy = Math.max(0, Math.min(r.h - 1, y));
    const rep = states[ri]!.water?.[cy * r.w + cx] ?? -1;
    return rep < 0 ? cy * r.w + cx : rep;
  };
  const swimNode = (ri: number, x: number, y: number): number => {
    const { w } = vrooms[ri]!;
    const rep = waterCell(ri, x, y);
    return g.node(ri, 's', rep % w, Math.floor(rep / w));
  };

  // Узлы стояния
  vrooms.forEach((r, ri) => {
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (standable(ri, x, y)) g.node(ri, 'g', x, y);
  });
  vrooms.forEach((r,ri)=>{
    const car=MILL_COUNTERWEIGHT_LAYOUT.car;
    if(!isAuthoredMillCounterweight(r.def)||!r.ents.some(e=>e.type==='platform'&&e.millBalance===true&&
      e.x===car.x&&e.y===car.y&&e.w===car.w&&e.dy===car.top-car.y))return;
    for(let x=car.x;x<car.x+car.w;x++){
      const path=Array.from({length:car.y-car.top+1},(_v,i)=>car.top+i);
      // Project only the exact, collision-clear cabin path. States midway
      // are a rider on the moving floor, not unsupported static perches.
      // A rider reaches a dock in either phase, then can call the return.
      if(path.some(f=>!extra(ri,x,f)||!standable(ri,x,f-1)))continue;
      const stop=(f:number)=>g.node(ri,'g',x,f-1);
      for(const f of path){
        g.edge(stop(f),stop(car.y));g.edge(stop(f),stop(car.top));
      }
    }
  });
  vrooms.forEach((r,ri)=>{
    const lifts=isAuthoredFlume(r.def)?[FLUME_LAYOUT.upper,FLUME_LAYOUT.lower]:
      isAuthoredLow(r.def)?[LOW_LAYOUT.upper,LOW_LAYOUT.lower]:
      isAuthoredBrake(r.def)?[LOW_LAYOUT.brakeCabin]:
      isAuthoredLens(r.def)?[LENS_LAYOUT.cabin]:
      isAuthoredPostBasket(r.def)?[REED_LAYOUT.basketCabin]:
      isAuthoredReedBundles(r.def)?[SPLIT_LAYOUT.reedUpper,SPLIT_LAYOUT.reedLower]:[];
    for(const car of lifts){
      const actor=r.ents.filter(e=>e.type==='platform'&&e.suspended===true&&
        e.x===car.x&&e.y===car.y&&e.w===car.w&&e.dy===car.dy&&e.period===car.period&&
        (e.dx===undefined||e.dx===0));
      if(actor.length!==1)continue;
      const top=car.y+car.dy;
      const path=Array.from({length:car.y-top+1},(_v,i)=>top+i);
      for(let x=car.x;x<car.x+car.w;x++){
        // The swept supports are positions of an oscillating platform, not
        // separate perches. Staying aboard carries this same footing to either
        // dock. Only project a complete, dry, collision-clear native column.
        if(path.some(f=>!extra(ri,x,f)||!standable(ri,x,f-1)||
          ![f,f-1,f-2].every(y=>free(ri,x,y,false))))continue;
        const feet=(f:number)=>g.node(ri,'g',x,f-1);
        for(const f of path){
          g.edge(feet(f),feet(top));
          g.edge(feet(f),feet(car.y));
        }
      }
    }
  });
  // Replay the authored test on this exact map. Never grant a key, teleport or
  // mark a node reached: both ends must already exist as standing nodes.
  type ReplayStep = (input: number, ticks?: number) => void;
  type ReplayScript = (z: Player, step: ReplayStep) => boolean;
  function replay(ri: number, startX: number, startY: number,
    run?: { dir: number; lead: number; jump: number; coast: number } | ReplayScript, watchPin = false): void {
    const r = vrooms[ri]!;
    const from = g.ids.get(ri + '|g|' + startX + ',' + startY + ',0');
    if (from === undefined) return;
    const map = parseRoom(r.def).map;
    grids[ri]!.forEach((v, i) => {
      if (v === 1) map.set(i % r.w, Math.floor(i / r.w), T.SOLID);
    });
    // This replay checks geometry in the lit phase. Browser tests cover the blackout.
    if (r.def.id === 'c_underpass' || (r.def.id === 'c_tower' && r.def.footprint)) {
      for (const e of r.ents) if (e.type === 'neon')
        for (let i = 0; i < Number(e.w); i++) map.set(e.x + i, e.y, T.ONEWAY);
    }
    const host = new SimHost(map, ab, (r.def.wind ?? 0) * gust);
    const z = new Player();
    z.place(startX * TILE + 8 - z.body.w / 2, (startY + 1) * TILE - z.body.h);
    let spurTime=236;
    if (isAuthoredBrokenSpur(r.def)) host.wind=()=>spurGust(z.cx,z.cy,spurTime++);
    if (run && !z.body.onGround(map)) return;
    let safe = !map.solidRect(z.x, z.y, z.body.w, z.body.h);
    const step = (value: number, ticks = 1) => {
      for (let i = 0; safe && i < ticks; i++) {
        host.input.feed(value);
        z.update(host);
        if (z.x < 0 || z.y < 0 || z.cx >= map.pw || z.bottom >= map.ph ||
          map.spikeHit(z.x, z.y, z.body.w, z.body.h) ||
          grids[ri]![Math.floor(z.cy / TILE) * r.w + Math.floor(z.cx / TILE)] === 2) safe = false;
      }
    };
    const at = (x: number) => {
      for (let i = 0; i < 110 && Math.abs(z.cx - x) > 1; i++) step(z.cx < x ? BIT.right : BIT.left);
      step(0, 10);
    };
    const leap = (dir: number, lead: number, dash: number, hold: number) => {
      step(dir, lead);
      for (let i = 0; i < hold; i++) step(dir | BIT.jump | (i === dash ? BIT.dash : 0));
      step(0, 19);
    };
    if (typeof run === 'function') {
      if (!run(z, step)) return;
    } else if (run) {
      step(0, 10);
      step(run.dir, run.lead);
      step(run.dir | BIT.jump, run.jump);
      step(run.dir | BIT.dash, 11);
      step(run.dir, run.coast);
      step(0, 16);
    } else {
      // The original room requires a ceiling slide and reversal in a shaft.
      step(0, 2);
      step(BIT.jump, 43);
      step(0, 14);
      at(215);
      leap(BIT.left, 6, 27, 47);
      at(59);
      leap(BIT.right, 5, 27, 47);
      at(243);
      leap(BIT.right, 0, 0, 29);
      for (let i = 0; i < 110 && z.cx < 452; i++) step(BIT.right);
      for (let i = 0; i < 15 && z.bottom < 122; i++) step(BIT.right);
      for (let i = 0; i < 80 && z.cx > 409; i++) step(BIT.left);
      step(BIT.jump, 43);
      step(0, 12);
    }
    if (!safe || !z.body.onGround(map) || z.body.vy < 0) return;
    const landing = ri + '|g|' + Math.floor(z.cx / TILE) + ',' + Math.floor((z.bottom - 1) / TILE) + ',0';
    const to = g.ids.get(landing);
    if (to === undefined) return;
    if (watchPin) g.watchPin = { from, landing };
    else g.edge(from, to);
  }
  vrooms.forEach((r, ri) => {
    if(isAuthoredMillRoof(r.def)&&ab.has('wall')&&!ab.has('double')){
      const [,right,catchFloor]=MILL_ROOF_LAYOUT.catch;
      const [gearLeft,gearRight,gearFloor]=MILL_ROOF_LAYOUT.gear;
      // Nest Ledge can lead to the Wheel before Double Jump. Reproduce the
      // already possible Wall Grip climb out of the Roof catch on real tiles.
      replay(ri,right-3,catchFloor-1,(p,step)=>{
        const atGear=()=>p.cx>=(gearLeft+.25)*TILE&&p.cx<(gearRight+1)*TILE&&p.bottom===gearFloor*TILE;
        const lip=(right+.6)*TILE;
        for(let i=0;i<32&&p.cx<lip;i++)step(BIT.right);
        if(p.cx<lip)return false;
        for(let i=0;i<144&&!atGear();i++)step(i%12===11?BIT.right:BIT.right|BIT.jump);
        return atGear();
      });
    }
    if(isAuthoredMillSluice(r.def)&&r.ents.some(e=>e.type==='platform'&&e.millHoist===true)&&r.def.rows[0]?.[14]==='.'){
      // Wait at the roof lip until the real service lift is below, then
      // release the one-way deck. Swept support nodes model the ascent,
      // but cannot model this dry free fall while the cabin is elsewhere.
      replay(ri,14,2,(p,step)=>{
        step(0,4);step(BIT.down|BIT.jump);step(0,145);
        return p.bottom===39*TILE;
      });
    }
    if (ab.has('pogo') && !keys.has('flag:' + W.clear) && isAuthoredIceGully(r.def)) {
      const pin = r.ents.find(e => e.type === 'pamirWatchRoute' && e.part === 'pin');
      if (pin) replay(ri, pin.x, pin.y, (z, step) => {
        step(0, 3);
        step(BIT.jump, 30);
        // Exact ordinary down-strike window from Play.updateCombat and the
        // PamirWatchRoute pin's rectangle, on Player's real collision map.
        // Require the first overlap while airborne with an owned Pogo.
        const px = pin.x * TILE - 4, py = pin.y * TILE + 6;
        for (let i = 0; i < 13; i++) {
          step(BIT.down | (i === 0 ? BIT.attack : 0));
          if (z.onGround || z.inWater || z.state !== 'normal') return false;
          if (z.cx - 12 < px + 24 && z.cx + 12 > px && z.bottom - 4 < py + 10 && z.bottom + 20 > py) {
            if (z.body.vy <= 0) return false;
            z.pogo();
            step(0, 48);
            return true;
          }
        }
        return false;
      }, true);
    }
    if (!ab.has('dash')) return;
    if (isAuthoredBrokenSpur(r.def) && ab.has('double')) {
      // Localized wind cannot be represented by the whole-room jump table.
      // Replay the real lull from the supported launch, with the timed second
      // impulse past the stone nose. The dry shaft uses sheltered templates.
      replay(ri,85,10,(z,step)=>{
        step(0,3);
        step(BIT.right|BIT.jump,12);step(BIT.right,2);
        step(BIT.right|BIT.dash,11);step(BIT.right,10);
        step(BIT.right|BIT.jump,49);step(0,20);
        return z.bottom===10*TILE&&z.cx>94*TILE;
      });
    }
    if (r.def.id === 'v_wall' && r.def.footprint && ab.has('wall')) {
      // A centered wall-jump template can't enter this staggered shaft: the
      // successful takeoff carries momentum from a jump back into the wall
      // before turning outward. Reproduce the keyboard traversal with Player
      // on this exact collision grid, one real landing at a time.
      const combos = [
        [9.75, 39, -1, 21, 23, 12, 38, 31],
        [23.9, 31, 1, 18, 22, -1, 40, 24],
        [24.3, 24, 1, 18, 0, 13, 32, 18],
        [7.1, 18, -1, 18, 22, 10, 37, 11],
        [7.75, 11, -1, 18, 0, 10, 25, 5],
      ] as const;
      for (const [x, floor, side, approach, hop, dash, hold, landing] of combos) {
        for (const startX of [Math.floor(x), Math.floor(x) + Math.sign(x % 1 - .5)]) {
          replay(ri, startX, floor - 1, (z, step) => {
            step(0, 10);
            for (let i = 0; i < 32; i++) {
              const delta = x - z.cx / TILE;
              if (Math.abs(delta) < .04) break;
              step(delta < 0 ? BIT.left : BIT.right, Math.max(1, Math.floor((Math.abs(delta) - .04) * 6)));
              step(0, 7);
            }
            const into = side < 0 ? BIT.left : BIT.right;
            const away = side < 0 ? BIT.right : BIT.left;
            step(into | BIT.jump, approach);
            step(into);
            if (hop) {
              step(into | BIT.jump, hop);
              step(into);
            }
            for (let i = 0; i < 3 && landing === 31 && z.bottom > 33 * TILE; i++) {
              step(into | BIT.jump, 23);
              step(into);
            }
            if (z.wallDir !== side) return false;
            for (let i = 0; i < hold; i++)
              step(away | BIT.jump | (i === dash ? BIT.dash : 0));
            if (landing === 31) step(away, 22);
            step(0, landing === 31 ? 15 : 12);
            // At y=11 the hitbox catches the last board with its left
            // edge; take a short step in so the center is on the board too.
            if (landing === 11) {
              step(BIT.left, 7);
              step(0, 8);
            }
            return z.bottom === landing * TILE;
          });
        }
      }
    }
    // The coarse jump library starts from rest. Recheck the long city spans
    // with a running takeoff in both directions, using the actual player body.
    if (r.def.footprint && r.def.zone === 'city') {
      for (const [y, row] of r.def.rows.entries()) {
        for (const pit of row.matchAll(/\^{9,10}/g)) {
          const left = pit.index! - 1, right = pit.index! + pit[0].length;
          for (let floor = y - 4; floor <= y - 2; floor++) {
            for (const dir of [BIT.right, BIT.left]) {
              const start = dir === BIT.right ? left - 1 : right + 1;
              replay(ri, start, floor - 1, { dir, lead: 12, jump: 25, coast: 21 });
            }
          }
        }
      }
    }
    if (r.def.id === 'c_tower' && r.def.footprint) {
      replay(ri, 34, 10, { dir: BIT.left, lead: 15, jump: 25, coast: 21 });
    }
    if (r.def.id === 'c_underpass' && r.w === 2 * CELL_W && r.def.footprint) {
      replay(ri, 18, 12, { dir: BIT.right, lead: 26, jump: 29, coast: 20 });
      replay(ri, 32, 10, { dir: BIT.right, lead: 11, jump: 21, coast: 28 });
      replay(ri, 43, 11, { dir: BIT.left, lead: 9, jump: 22, coast: 24 });
      replay(ri, 32, 10, { dir: BIT.left, lead: 14, jump: 21, coast: 24 });
    }
    if (r.def.id === 'c_dispatch_shaft' && r.w === 2 * CELL_W) {
      replay(ri, 15, 12, { dir: BIT.right, lead: 26, jump: 29, coast: 20 });
      replay(ri, 29, 9, { dir: BIT.right, lead: 11, jump: 21, coast: 28 });
      replay(ri, 40, 11, { dir: BIT.left, lead: 9, jump: 22, coast: 24 });
      replay(ri, 29, 9, { dir: BIT.left, lead: 14, jump: 21, coast: 24 });
    }
    if (r.def.id !== 'c_last_call') return;
    if (r.h === 2 * CELL_H && r.ents.some(e => e.type === 'lastCall' && e.crank)) {
      replay(ri, 28, 27, { dir: BIT.right, lead: 22, jump: 28, coast: 20 });
    } else replay(ri, 14, 14);
  });

  // Author-specific replay: an actual grounded approach must latch the
  // reachable ring, land in the moving basket, ride it fully west and reach
  // the lever on dry ground. An ordinary west-bank contact is not sufficient.
  if(ab.has('hook')&&keys.has('flag:boss:leopard'))vrooms.forEach((r,ri)=>{
    if(!isAuthoredPostBasket(r.def))return;
    const pull=r.ents.find(e=>e.type==='postBasket'),lever=r.ents.find(e=>e.type==='postBasketLever');
    if(!pull||!lever)return;
    const to=g.ids.get(`${ri}|g|${lever.x},${lever.y},0`);
    if(to===undefined)return;
    for(const x of [61,62]){
      const from=g.ids.get(`${ri}|g|${x},10,0`);
      if(from===undefined)continue;
      const {map}=parseRoom(r.def);
      grids[ri]!.forEach((v,i)=>{if(v===1)map.set(i%r.w,Math.floor(i/r.w),T.SOLID);});
      const z=new Player(),motion=new PostBasketMotion(map,pull.x,pull.y);
      const h=new class extends SimHost {
        override anchors(){return motion.anchor?[{x:motion.ringX,y:motion.ringY,active:true}]:[];}
      }(map,ab);
      z.place(x*TILE+8-z.body.w/2,11*TILE-z.body.h);
      let safe=!map.solidRect(z.x,z.y,z.body.w,z.body.h);
      const step=(value:number,ticks=1)=>{
        for(let i=0;safe&&i<ticks;i++){
          h.input.feed(value);z.update(h);motion.update(z,map,true);
          safe=z.x>=0&&z.y>=0&&z.cx<map.pw&&z.bottom<map.ph&&
            !map.spikeHit(z.x,z.y,z.body.w,z.body.h)&&!z.inWater;
        }
      };
      const align=(goal:number)=>{
        for(let i=0;i<45&&Math.abs(z.cx/TILE-goal)>.22;i++){
          const d=goal-z.cx/TILE;
          step(d>0?BIT.right:BIT.left,Math.max(1,Math.min(70,Math.floor((Math.abs(d)-.22)*7))));step(0,8);
        }
      };
      step(0,5);align(61.3);
      if(!z.onGround||z.bottom!==11*TILE)continue;
      step(BIT.left|BIT.dash,1);
      for(let i=0;i<55&&motion.deck.dx===0;i++)step(0);
      if(!z.onGround||z.bottom!==motion.deck.y)continue;
      step(0,83);
      if(!motion.delivered||z.bottom!==motion.deck.y)continue;
      for(let i=0;i<16&&z.cx/TILE>40.6;i++)step(BIT.left,3);
      step(0,6);step(BIT.jump,5);step(BIT.left|BIT.jump,33);step(0,25);
      align(lever.x+.5);
      if(!safe||!z.onGround||z.state!=='normal'||z.bottom!==(lever.y+1)*TILE||
          Math.abs(z.cx-(lever.x+.5)*TILE)>4)continue;
      const ready=g.node(ri,'post',lever.x,lever.y);
      g.edge(from,ready);g.edge(ready,to);
    }
  });

  // The forward trail is reached by the real sled and folding deck, not a
  // static rail or a free graph edge. Both endpoints must be actual standing
  // nodes; replay the complete local runtime from the grounded winch.
  if(ab.has('hook')&&keys.has('flag:boss:leopard'))vrooms.forEach((r,ri)=>{
    if(!isAuthoredPamirTrack(r.def))return;
    const [sx,sy]=TRACK_LAYOUT.control,[mx,my]=TRACK_LAYOUT.marker;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(from===undefined||to===undefined)return;
    const {map}=parseRoom(r.def);
    grids[ri]!.forEach((v,i)=>{if(v===1)map.set(i%r.w,Math.floor(i/r.w),T.SOLID);});
    if(replayTrackSled(r.def,map,ab,(r.def.wind??0)*gust))g.edge(from,to);
  });

  // The authored snow sequence uses real ice and native anchors, so do
  // not replace the parsed tiles with the simplified pass-grid. License
  // this edge only when both real standing endpoints and the full native
  // replay exist with the currently earned abilities.
  if(ab.has('hook')&&ab.has('pogo')&&ab.has('double')&&keys.has('flag:boss:leopard'))vrooms.forEach((r,ri)=>{
    if(!isAuthoredPamirTrack10(r.def))return;
    const [sx,sy]=SNOW_LAYOUT.control,[mx,my]=SNOW_LAYOUT.rope;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(from===undefined||to===undefined)return;
    if(replayTrackSnow(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
  });

  // Both endpoints must be genuine grounded graph nodes; the moving
  // linen support is not promoted to a static platform by the graph.
  if(ab.has('double')&&keys.has('flag:mill_clutch')&&keys.has('flag:mill_brake'))vrooms.forEach((r,ri)=>{
    if(!isAuthoredVarzobLinen(r.def))return;
    const [sx,sy]=LINEN_LAYOUT.pickup,[mx,my]=LINEN_LAYOUT.read;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(from===undefined||to===undefined)return;
    if(replayLinen(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
  });

  if(ab.has('light')&&ab.has('swim')&&keys.has('flag:l_home_kitchen_seen'))vrooms.forEach((r,ri)=>{
    if(!isAuthoredAshtCloset(r.def))return;
    const [sx,sy]=CLOSET_LAYOUT.light,[mx,my]=CLOSET_LAYOUT.chest;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(from===undefined||to===undefined)return;
    if(replayCloset(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
  });

  if(ab.has('light'))vrooms.forEach((r,ri)=>{
    if(!isAuthoredRuinsPalm(r.def))return;
    const [sx,sy]=PALM_LAYOUT.control,[mx,my]=PALM_LAYOUT.stance;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(from===undefined||to===undefined)return;
    if(replayPalm(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
  });

  if(['flag:sogd_public:open','flag:design:lift','flag:r_measure_left','flag:r_measure_right'].every(k=>keys.has(k as Key)))vrooms.forEach((r,ri)=>{
    if(!isAuthoredRuinsCoin(r.def))return;
    const [sx,sy]=COIN_LAYOUT.measures[0],[mx,my]=COIN_LAYOUT.read;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(from===undefined||to===undefined)return;
    if(replayCoin(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
  });

  // Actual directed squeeze/jump proof and independent dry reverse escape.
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimRidge(r.def))return;
    const [sx,sy]=RIDGE_LAYOUT.control,[mx,my]=RIDGE_LAYOUT.read;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(ab.has('wall')&&keys.has('flag:boss:dev')&&from!==undefined&&to!==undefined&&replayRidge(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
    const ribs=vrooms.findIndex(v=>v.def.id==='v_ribs');
    const [rx,ry]=RIDGE_LAYOUT.start,escape=g.ids.get(`${ri}|g|${rx},${ry},0`),land=g.ids.get(`${ribs}|g|75,18,0`);
    if(ribs>=0&&escape!==undefined&&land!==undefined&&replayRidgeReturn(r.def,vrooms[ribs]!.def,ab))g.edge(escape,land);
  });

  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimRidgeEnd(r.def))return;
    const [sx,sy]=RIDGE_END_LAYOUT.control,[mx,my]=RIDGE_END_LAYOUT.claim;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(keys.has('flag:'+RIM_RIDGE_APPROACH)&&from!==undefined&&to!==undefined&&replayRidgeEnd(r.def,parseRoom(r.def).map))g.edge(from,to);
    const road=vrooms.findIndex(v=>v.def.id===RIM_RIDGE_ROOM);
    const [rx,ry]=RIDGE_END_LAYOUT.start,escape=g.ids.get(`${ri}|g|${rx},${ry},0`),land=g.ids.get(`${road}|g|74,7,0`);
    if(road>=0&&escape!==undefined&&land!==undefined&&replayRidgeEndReturn(r.def,vrooms[road]!.def,ab))g.edge(escape,land);
  });

  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimRidgeCache(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_RIDGE_ROOM);if(road<0)return;
    const [cx,cy]=RIDGE_CACHE_LAYOUT.control,[mx,my]=RIDGE_CACHE_LAYOUT.claim,[sx,sy]=RIDGE_CACHE_LAYOUT.start;
    const from=g.ids.get(`${road}|g|${cx},${cy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    // Only the actual authored wall-jump can license this hidden directed edge.
    if(ab.has('wall')&&keys.has('flag:boss:dev')&&from!==undefined&&to!==undefined&&replayRidgeCache(vrooms[road]!.def,r.def,ab))g.edge(from,to);
    const escape=g.ids.get(`${ri}|g|${sx},${sy},0`),land=g.ids.get(`${road}|g|34,14,0`);
    if(escape!==undefined&&land!==undefined&&replayRidgeCacheReturn(r.def,vrooms[road]!.def,ab))g.edge(escape,land);
  });

  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimMirrorRoad(r.def))return;
    const [sx,sy]=MIRROR_ROAD_LAYOUT.control,[mx,my]=MIRROR_ROAD_LAYOUT.read;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(ab.has('swim')&&ab.has('double')&&keys.has('flag:boss:nahang')&&from!==undefined&&to!==undefined&&replayMirrorRoad(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
    const chime=vrooms.findIndex(v=>v.def.id==='l_chime');
    const [rx,ry]=MIRROR_ROAD_LAYOUT.start,escape=g.ids.get(`${ri}|g|${rx},${ry},0`),land=g.ids.get(`${chime}|g|9,10,0`);
    if(chime>=0&&escape!==undefined&&land!==undefined&&replayMirrorRoadReturn(r.def,vrooms[chime]!.def,ab))g.edge(escape,land);
  });

  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimMirrorEnd(r.def))return;
    const [sx,sy]=MIRROR_END_LAYOUT.control,[mx,my]=MIRROR_END_LAYOUT.claim;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(ab.has('double')&&keys.has('flag:'+RIM_MIRROR_ROAD_RECEIPT)&&from!==undefined&&to!==undefined&&replayMirrorEnd(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
    const road=vrooms.findIndex(v=>v.def.id===RIM_MIRROR_ROAD_ROOM);
    const [rx,ry]=MIRROR_END_LAYOUT.start,escape=g.ids.get(`${ri}|g|${rx},${ry},0`),land=g.ids.get(`${road}|g|44,14,0`);
    if(road>=0&&escape!==undefined&&land!==undefined&&replayMirrorEndReturn(r.def,vrooms[road]!.def,ab))g.edge(escape,land);
  });

  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimMirrorCache(r.def))return;
    const [sx,sy]=MIRROR_CACHE_LAYOUT.control,[mx,my]=MIRROR_CACHE_LAYOUT.claim;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(ab.has('swim')&&ab.has('double')&&keys.has('flag:boss:nahang')&&from!==undefined&&to!==undefined&&replayMirrorCache(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
    const road=vrooms.findIndex(v=>v.def.id===RIM_MIRROR_ROAD_ROOM);
    const [rx,ry]=MIRROR_CACHE_LAYOUT.start,escape=g.ids.get(`${ri}|g|${rx},${ry},0`),land=g.ids.get(`${road}|g|9,10,0`);
    if(road>=0&&escape!==undefined&&land!==undefined&&replayMirrorCacheReturn(r.def,vrooms[road]!.def,ab))g.edge(escape,land);
  });
  const mirrorCacheGraphAllows=(d:RoomDef,n:RoomDef):boolean=>{
    if(!mirrorCachePair(d,n))return true;const out=d.id===RIM_MIRROR_ROAD_ROOM;
    return mirrorCacheLinked(out?n:d,out?d:n)&&(!out||(ab.has('swim')&&ab.has('double')&&keys.has('flag:boss:nahang')));
  };

  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimWindRoad(r.def))return;
    const prior=vrooms.findIndex(v=>v.def.id===PAMIR_TRACK07_ROOM);
    if(prior<0||!windRoadLinked(r.def,vrooms[prior]!.def))return;
    const [sx,sy]=WIND_ROAD_LAYOUT.start,[px,py]=TRACK07_LAYOUT.start,[cx,cy]=WIND_ROAD_LAYOUT.control,[mx,my]=WIND_ROAD_LAYOUT.read;
    const old=g.ids.get(`${prior}|g|${px},${py},0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`);
    const [wx,wy]=WIND_ROAD_LAYOUT.stop,from=g.ids.get(`${ri}|g|${cx},${cy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`),wait=g.ids.get(`${ri}|g|${wx},${wy},0`);
    // These reciprocal native crossings are the only graph edges for the authored gate.
    if(old!==undefined&&entry!==undefined){
      if(ab.has('hook')&&keys.has('flag:boss:leopard')&&replayWindRoadEntrance(vrooms[prior]!.def,r.def,ab))g.edge(old,entry);
      if(replayWindRoadReturn(r.def,vrooms[prior]!.def,ab))g.edge(entry,old);
    }
    const cache=vrooms.find(v=>v.def.id===RIM_WIND_CACHE_ROOM)?.def;
    if(ab.has('hook')&&keys.has('flag:boss:leopard')&&from!==undefined&&to!==undefined&&wait!==undefined&&replayWindRoad(r.def,parseRoom(r.def).map,ab,gust,cache)){g.edge(from,wait);g.edge(from,to);}
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimNeonCache(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_NEON_ROAD_ROOM);if(road<0||!neonCacheLinked(r.def,vrooms[road]!.def))return;
    const[cx,cy]=NEON_CACHE_LAYOUT.control,[sx,sy]=NEON_CACHE_LAYOUT.start,[mx,my]=NEON_CACHE_LAYOUT.claim;
    const old=g.ids.get(road+'|g|'+cx+','+cy+',0'),entry=g.ids.get(ri+'|g|'+sx+','+sy+',0'),claim=g.ids.get(ri+'|g|'+mx+','+my+',0');
    if(old!==undefined&&ab.has('double')&&keys.has('flag:c_dispatch_done')){
      if(entry!==undefined&&replayNeonCacheEntrance(vrooms[road]!.def,r.def,new Set<Ability>(['double'])))g.edge(old,entry);
      if(claim!==undefined&&replayNeonCache(vrooms[road]!.def,r.def,new Set<Ability>(['double'])))g.edge(old,claim);
    }
    if(entry!==undefined&&old!==undefined&&replayNeonCacheReturn(r.def,vrooms[road]!.def))g.edge(entry,old);
    if(claim!==undefined&&entry!==undefined&&replayNeonCacheClaimReturn(r.def,vrooms[road]!.def))g.edge(claim,entry);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimNeonEnd(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_NEON_ROAD_ROOM);if(road<0||!neonEndLinked(r.def,vrooms[road]!.def))return;
    const [ox,oy]=NEON_ROAD_LAYOUT.read,[sx,sy]=NEON_END_LAYOUT.start,[mx,my]=NEON_END_LAYOUT.samovar;
    const old=g.ids.get(`${road}|g|${ox},${oy},0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`),tea=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(old!==undefined&&entry!==undefined&&keys.has('flag:'+RIM_NEON_ROAD_RECEIPT)&&replayNeonEndEntrance(vrooms[road]!.def,r.def))g.edge(old,entry);
    if(entry!==undefined&&tea!==undefined&&keys.has('flag:'+RIM_NEON_ROAD_RECEIPT)&&replayNeonEnd(r.def,parseRoom(r.def).map,vrooms[road]!.def))g.edge(entry,tea);
    if(entry!==undefined&&old!==undefined&&replayNeonEndReturn(r.def,vrooms[road]!.def))g.edge(entry,old);
    if(tea!==undefined&&old!==undefined&&replayNeonEndTeaReturn(r.def,vrooms[road]!.def))g.edge(tea,old);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimNeonRoad(r.def))return;
    const call=vrooms.findIndex(v=>v.def.id==='c_last_call');if(call<0||!neonRoadLinked(r.def,vrooms[call]!.def))return;
    const [cx,cy]=NEON_ROAD_LAYOUT.oldStart,[sx,sy]=NEON_ROAD_LAYOUT.start,[mx,my]=NEON_ROAD_LAYOUT.read;
    const old=g.ids.get(`${call}|g|${cx},${cy},0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`),read=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(old!==undefined&&entry!==undefined&&ab.has('dash')&&ab.has('double')&&keys.has('flag:c_dispatch_done')&&replayNeonRoadEntrance(vrooms[call]!.def,r.def,ab))g.edge(old,entry);
    if(entry!==undefined&&read!==undefined&&ab.has('dash')&&ab.has('double')&&keys.has('flag:c_dispatch_done')&&replayNeonRoad(r.def,parseRoom(r.def).map,ab,gust))g.edge(entry,read);
    if(entry!==undefined&&old!==undefined&&replayNeonRoadReturn(r.def,vrooms[call]!.def))g.edge(entry,old);
    if(read!==undefined&&old!==undefined&&replayNeonRoadReadReturn(r.def,vrooms[call]!.def))g.edge(read,old);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimEchoCache(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_ECHO_ROAD_ROOM);if(road<0||!echoCacheLinked(r.def,vrooms[road]!.def))return;
    const [cx,cy]=ECHO_ROAD_LAYOUT.read,[sx,sy]=ECHO_CACHE_LAYOUT.start,[mx,my]=ECHO_CACHE_LAYOUT.claim;
    const old=g.ids.get(`${road}|g|${cx},${cy},0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`),claim=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(old!==undefined&&ab.has('light')&&ab.has('hook')){
      if(entry!==undefined&&replayEchoCacheEntrance(vrooms[road]!.def,r.def,ab))g.edge(old,entry);
      if(claim!==undefined&&replayEchoCache(vrooms[road]!.def,r.def,ab))g.edge(old,claim);
    }
    if(entry!==undefined&&old!==undefined&&replayEchoCacheReturn(r.def,vrooms[road]!.def))g.edge(entry,old);
    if(claim!==undefined&&old!==undefined&&replayEchoCacheClaimReturn(r.def,vrooms[road]!.def))g.edge(claim,old);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimEchoEnd(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_ECHO_ROAD_ROOM);if(road<0||!echoEndLinked(r.def,vrooms[road]!.def))return;
    const [ox,oy]=ECHO_ROAD_LAYOUT.read,[rx,ry]=ECHO_ROAD_LAYOUT.start,[sx,sy]=ECHO_END_LAYOUT.start,[cx,cy]=ECHO_END_LAYOUT.control,[mx,my]=ECHO_END_LAYOUT.claim;
    const old=g.ids.get(`${road}|g|${ox},${oy},0`),back=g.ids.get(`${road}|g|${rx},${ry},0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`),control=g.ids.get(`${ri}|g|${cx},${cy},0`),claim=g.ids.get(`${ri}|g|${mx},${my},0`),lower=g.ids.get(`${ri}|g|45,48,0`);
    if(old!==undefined&&control!==undefined&&keys.has('flag:'+RIM_ECHO_ROAD_RECEIPT)&&replayEchoEndEntrance(vrooms[road]!.def,r.def))g.edge(old,control);
    if(entry!==undefined&&back!==undefined&&replayEchoEndReturn(r.def,vrooms[road]!.def))g.edge(entry,back);
    if(control!==undefined&&back!==undefined&&replayEchoEndControlReturn(r.def,vrooms[road]!.def))g.edge(control,back);
    if(lower!==undefined&&back!==undefined&&replayEchoEndLowerReturn(r.def,vrooms[road]!.def))g.edge(lower,back);
    if(claim!==undefined&&back!==undefined&&replayEchoEndFarReturn(r.def,vrooms[road]!.def))g.edge(claim,back);
    if(control!==undefined&&claim!==undefined&&ab.has('hook')&&keys.has('flag:'+RIM_ECHO_ROAD_RECEIPT)&&replayEchoEndCombat(r.def,parseRoom(r.def).map,vrooms[road]!.def))g.edge(control,claim);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimEchoRoad(r.def))return;
    const cut=vrooms.findIndex(v=>v.def.id==='x_cut');if(cut<0||!echoRoadLinked(r.def,vrooms[cut]!.def))return;
    const[sx,sy]=ECHO_ROAD_LAYOUT.start,[cx,cy]=ECHO_ROAD_LAYOUT.control,[mx,my]=ECHO_ROAD_LAYOUT.read;
    const old=g.ids.get(`${cut}|g|135,10,0`),oldReturn=g.ids.get(`${cut}|g|78,10,0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`),from=g.ids.get(`${ri}|g|${cx},${cy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(old!==undefined&&entry!==undefined&&ab.has('light')&&ab.has('hook')&&replayEchoRoadEntrance(vrooms[cut]!.def,r.def,ab))g.edge(old,entry);
    if(entry!==undefined&&oldReturn!==undefined&&replayEchoRoadReturn(r.def,vrooms[cut]!.def))g.edge(entry,oldReturn);
    if(ab.has('light')&&ab.has('hook')&&from!==undefined&&to!==undefined&&replayEchoRoad(r.def,parseRoom(r.def).map,new Set<Ability>(['light','hook'])))g.edge(from,to);
    if(to!==undefined&&entry!==undefined&&replayEchoRoadRetreat(r.def,parseRoom(r.def).map))g.edge(to,entry);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimCloudCache(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_CLOUD_ROAD_ROOM);if(road<0||!cloudCacheLinked(r.def,vrooms[road]!.def))return;
    const[cx,cy]=CLOUD_CACHE_LAYOUT.control,[mx,my]=CLOUD_CACHE_LAYOUT.note,[sx,sy]=CLOUD_CACHE_LAYOUT.start;
    const old=g.ids.get(`${road}|g|${cx},${cy},0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`),note=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(ab.has('double')&&keys.has('flag:boss:khurshed')&&old!==undefined){
      if(entry!==undefined&&replayCloudCacheEntrance(vrooms[road]!.def,r.def,ab))g.edge(old,entry);
      if(note!==undefined&&replayCloudCache(vrooms[road]!.def,r.def,ab))g.edge(old,note);
    }
    if(entry!==undefined&&old!==undefined&&replayCloudCacheReturn(r.def,vrooms[road]!.def))g.edge(entry,old);
    if(note!==undefined&&entry!==undefined&&replayCloudCacheGalleryReturn(r.def,vrooms[road]!.def))g.edge(note,entry);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimCloudEnd(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_CLOUD_ROAD_ROOM);if(road<0||!cloudEndLinked(r.def,vrooms[road]!.def))return;
    const [sx,sy]=CLOUD_END_LAYOUT.start,[px,py]=CLOUD_ROAD_LAYOUT.read,[mx,my]=CLOUD_END_LAYOUT.samovar;
    const old=g.ids.get(`${road}|g|${px},${py},0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`),tea=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(old!==undefined&&entry!==undefined){
      if(keys.has('flag:'+RIM_CLOUD_ROAD_RECEIPT)&&replayCloudEndEntrance(vrooms[road]!.def,r.def))g.edge(old,entry);
      if(replayCloudEndReturn(r.def,vrooms[road]!.def))g.edge(entry,old);
    }
    if(entry!==undefined&&tea!==undefined){
      if(replayCloudEnd(r.def,parseRoom(r.def).map,vrooms[road]!.def))g.edge(entry,tea);
      if(replayCloudEndTeaToStart(r.def,parseRoom(r.def).map,vrooms[road]!.def))g.edge(tea,entry);
    }
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimCloudRoad(r.def))return;
    const cloud=vrooms.findIndex(v=>v.def.id===CLOUD_PASTURE_ROOM);if(cloud<0||!cloudRoadLinked(r.def,vrooms[cloud]!.def))return;
    const[sx,sy]=CLOUD_ROAD_LAYOUT.start,[cx,cy]=CLOUD_ROAD_LAYOUT.control,[mx,my]=CLOUD_ROAD_LAYOUT.read,[px,py]=CLOUD_PASTURE_LAYOUT.lookout;
    const old=g.ids.get(`${cloud}|g|${px},${py},0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`),from=g.ids.get(`${ri}|g|${cx},${cy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(old!==undefined&&entry!==undefined){if(ab.has('double')&&keys.has('flag:boss:khurshed')&&replayCloudRoadEntrance(vrooms[cloud]!.def,r.def,ab,gust))g.edge(old,entry);if(replayCloudRoadReturn(r.def,vrooms[cloud]!.def,gust))g.edge(entry,old);}
    if(ab.has('double')&&keys.has('flag:boss:khurshed')&&from!==undefined&&to!==undefined&&replayCloudRoad(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
    if(to!==undefined&&entry!==undefined&&replayCloudRoadRetreat(r.def,parseRoom(r.def).map))g.edge(to,entry);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimRiverRoad(r.def))return;
    const moor=vrooms.findIndex(v=>v.def.id===TUGAI_MOOR_ROOM);
    if(moor<0||!riverRoadLinked(r.def,vrooms[moor]!.def))return;
    const [sx,sy]=RIVER_ROAD_LAYOUT.start,[cx,cy]=RIVER_ROAD_LAYOUT.control,[mx,my]=RIVER_ROAD_LAYOUT.read;
    const old=g.ids.get(`${moor}|g|14,10,0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`),from=g.ids.get(`${ri}|g|${cx},${cy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(old!==undefined&&entry!==undefined){
      if(ab.has('swim')&&keys.has('flag:boss:boar')&&replayRiverRoadEntrance(vrooms[moor]!.def,r.def,ab))g.edge(old,entry);
      if(replayRiverRoadReturn(r.def,vrooms[moor]!.def,ab))g.edge(entry,old);
    }
    if(ab.has('swim')&&keys.has('flag:boss:boar')&&from!==undefined&&to!==undefined&&replayRiverRoad(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
    if(to!==undefined&&entry!==undefined&&replayRiverRoadRetreat(r.def,parseRoom(r.def).map))g.edge(to,entry);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimRiverEnd(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_RIVER_ROAD_ROOM);if(road<0||!riverEndLinked(r.def,vrooms[road]!.def))return;
    const [sx,sy]=RIVER_END_LAYOUT.start,[px,py]=RIVER_ROAD_LAYOUT.read,[mx,my]=RIVER_END_LAYOUT.samovar;
    const old=g.ids.get(`${road}|g|${px},${py},0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`),tea=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(old!==undefined&&entry!==undefined){
      if(keys.has('flag:'+RIM_RIVER_ROAD_RECEIPT)&&replayRiverEndEntrance(vrooms[road]!.def,r.def))g.edge(old,entry);
      if(replayRiverEndReturn(r.def,vrooms[road]!.def))g.edge(entry,old);
    }
    if(entry!==undefined&&tea!==undefined&&replayRiverEnd(r.def,parseRoom(r.def).map,vrooms[road]!.def))g.edge(entry,tea);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimRiverCache(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_RIVER_ROAD_ROOM);if(road<0||!riverCacheLinked(r.def,vrooms[road]!.def))return;
    const[cx,cy]=RIVER_CACHE_LAYOUT.control,[mx,my]=RIVER_CACHE_LAYOUT.claim,[sx,sy]=RIVER_CACHE_LAYOUT.start;
    const from=g.ids.get(`${road}|g|${cx},${cy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`),escape=g.ids.get(`${ri}|g|${sx},${sy},0`);
    if(ab.has('swim')&&keys.has('flag:boss:boar')&&from!==undefined&&to!==undefined&&replayRiverCache(vrooms[road]!.def,r.def,ab))g.edge(from,to);
    if(escape!==undefined&&from!==undefined&&replayRiverCacheReturn(r.def,vrooms[road]!.def))g.edge(escape,from);
    if(to!==undefined&&escape!==undefined&&replayRiverCacheGalleryReturn(r.def,vrooms[road]!.def))g.edge(to,escape);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimCourtCache(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_COURT_ROAD_ROOM);
    if(road<0||!courtCacheLinked(r.def,vrooms[road]!.def))return;
    const [cx,cy]=COURT_CACHE_LAYOUT.control,[mx,my]=COURT_CACHE_LAYOUT.claim,[sx,sy]=COURT_CACHE_LAYOUT.start;
    const from=g.ids.get(`${road}|g|${cx},${cy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`),escape=g.ids.get(`${ri}|g|${sx},${sy},0`);
    if(ab.has('hook')&&ab.has('light')&&keys.has('flag:'+HISOR_THRONE_HATCH)&&from!==undefined&&to!==undefined&&replayCourtCache(vrooms[road]!.def,r.def,ab))g.edge(from,to);
    if(escape!==undefined&&from!==undefined&&replayCourtCacheReturn(r.def,vrooms[road]!.def,ab))g.edge(escape,from);
    if(to!==undefined&&escape!==undefined&&replayCourtCacheGalleryReturn(r.def,vrooms[road]!.def))g.edge(to,escape);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimCourtEnd(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_COURT_ROAD_ROOM);
    if(road<0||!courtEndLinked(r.def,vrooms[road]!.def))return;
    const [sx,sy]=COURT_END_LAYOUT.start,[cx,cy]=COURT_END_LAYOUT.control,[mx,my]=COURT_END_LAYOUT.claim;
    const old=g.ids.get(`${road}|g|45,10,0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`),from=g.ids.get(`${ri}|g|${cx},${cy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(old!==undefined&&entry!==undefined){
      if(keys.has('flag:'+RIM_COURT_ROAD_RECEIPT)&&replayCourtEndEntrance(vrooms[road]!.def,r.def,ab))g.edge(old,entry);
      if(replayCourtEndReturn(r.def,vrooms[road]!.def,ab))g.edge(entry,old);
    }
    if(ab.has('hook')&&keys.has('flag:'+RIM_COURT_ROAD_RECEIPT)&&from!==undefined&&to!==undefined&&replayCourtEnd(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
    if(to!==undefined&&entry!==undefined&&replayCourtEndRetreat(r.def,parseRoom(r.def).map))g.edge(to,entry);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimCourtRoad(r.def))return;
    const watch=vrooms.findIndex(v=>v.def.id===HISOR_WATCH_CHANGE_ROOM);
    if(watch<0||!courtRoadLinked(r.def,vrooms[watch]!.def))return;
    const [sx,sy]=COURT_ROAD_LAYOUT.start,[cx,cy]=COURT_ROAD_LAYOUT.control,[wx,wy]=COURT_ROAD_LAYOUT.stop,[mx,my]=COURT_ROAD_LAYOUT.read;
    const old=g.ids.get(`${watch}|g|18,12,0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`),from=g.ids.get(`${ri}|g|${cx},${cy},0`),wait=g.ids.get(`${ri}|g|${wx},${wy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(old!==undefined&&entry!==undefined){
      if(ab.has('hook')&&keys.has('flag:'+HISOR_THRONE_HATCH)&&replayCourtRoadEntrance(vrooms[watch]!.def,r.def,ab))g.edge(old,entry);
      if(replayCourtRoadReturn(r.def,vrooms[watch]!.def,ab))g.edge(entry,old);
    }
    const cache=vrooms.find(v=>v.def.id===RIM_COURT_CACHE_ROOM)?.def;
    if(ab.has('hook')&&keys.has('flag:'+HISOR_THRONE_HATCH)&&from!==undefined&&wait!==undefined&&to!==undefined&&replayCourtRoad(r.def,parseRoom(r.def).map,ab,cache)){g.edge(from,wait);g.edge(from,to);}
    if(to!==undefined&&entry!==undefined&&replayCourtRoadRetreat(r.def,parseRoom(r.def).map,cache))g.edge(to,entry);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimWindCache(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_WIND_ROAD_ROOM);
    if(road<0||!windCacheLinked(r.def,vrooms[road]!.def))return;
    const [cx,cy]=WIND_CACHE_LAYOUT.control,[mx,my]=WIND_CACHE_LAYOUT.claim,[sx,sy]=WIND_CACHE_LAYOUT.start;
    const from=g.ids.get(`${road}|g|${cx},${cy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`),escape=g.ids.get(`${ri}|g|${sx},${sy},0`);
    // A secret is a real directed native crossing; generic adjacent room edges cannot grant it.
    if(ab.has('hook')&&keys.has('flag:boss:leopard')&&from!==undefined&&to!==undefined&&replayWindCache(vrooms[road]!.def,r.def,ab,gust))g.edge(from,to);
    if(escape!==undefined&&from!==undefined&&replayWindCacheReturn(r.def,vrooms[road]!.def,ab,gust))g.edge(escape,from);
    if(to!==undefined&&escape!==undefined&&replayWindCacheGalleryReturn(r.def,vrooms[road]!.def))g.edge(to,escape);
  });
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimWindEnd(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_WIND_ROAD_ROOM);
    if(road<0||!windEndLinked(r.def,vrooms[road]!.def))return;
    const [sx,sy]=WIND_END_LAYOUT.start,[px,py]=WIND_ROAD_LAYOUT.rest,[cx,cy]=WIND_END_LAYOUT.control,[mx,my]=WIND_END_LAYOUT.samovar,[lx,ly]=WIND_END_LAYOUT.lever;
    const old=g.ids.get(`${road}|g|${px},${py},0`),entry=g.ids.get(`${ri}|g|${sx},${sy},0`);
    const from=g.ids.get(`${ri}|g|${cx},${cy},0`),tea=g.ids.get(`${ri}|g|${mx},${my},0`),lever=g.ids.get(`${ri}|g|${lx},${ly},0`);
    if(old!==undefined&&entry!==undefined){
      if(keys.has('flag:'+RIM_WIND_ROAD_RECEIPT)&&replayWindEndEntrance(vrooms[road]!.def,r.def,ab))g.edge(old,entry);
      if(replayWindEndReturn(r.def,vrooms[road]!.def,ab))g.edge(entry,old);
    }
    // The real last ring and native rest prove both supported tea nodes;
    // the ordinary no-kit retreat is separately simulated before deployment.
    if(ab.has('hook')&&keys.has('flag:'+RIM_WIND_ROAD_RECEIPT)&&from!==undefined&&tea!==undefined&&lever!==undefined&&replayWindEnd(r.def,parseRoom(r.def).map,ab)){g.edge(from,lever);g.edge(from,tea);}
    if(tea!==undefined&&entry!==undefined&&replayWindEndTeaToStart(r.def,parseRoom(r.def).map,ab))g.edge(tea,entry);
  });
  const shiftRoadGraphAllows=(d:RoomDef,n:RoomDef,dir:'l'|'r'|'u'|'d',x:number,y:number):boolean=>{
    if(!shiftRoadPair(d,n))return true;
    // Return is licensed by the native replay edge, not a generic reverse gate.
    if(d.id!=='k_tools'||dir!=='d'||!shiftRoadLinked(n,d))return false;
    const [l,r,e]=SHIFT_ROAD_LAYOUT.tools;
    return x>=l&&x<=r&&(y===e||y===e+1)&&ab.has('light')&&ab.has('double')&&keys.has('flag:fann_echo_addressed');
  };
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimShiftRoad(r.def))return;
    const tools=vrooms.findIndex(v=>v.def.id==='k_tools');if(tools<0||!shiftRoadLinked(r.def,vrooms[tools]!.def))return;
    const end=vrooms.find(v=>v.def.id===RIM_SHIFT_END_ROOM)?.def;
    const [sx,sy]=SHIFT_ROAD_LAYOUT.control,[mx,my]=SHIFT_ROAD_LAYOUT.read;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(ab.has('light')&&ab.has('double')&&keys.has('flag:fann_echo_addressed')&&from!==undefined&&to!==undefined&&replayShiftRoad(r.def,parseRoom(r.def).map,ab,end))g.edge(from,to);
    const [rx,ry]=SHIFT_ROAD_LAYOUT.start,escape=g.ids.get(`${ri}|g|${rx},${ry},0`),land=g.ids.get(`${tools}|g|18,10,0`);
    if(escape!==undefined&&land!==undefined&&replayShiftRoadReturn(r.def,vrooms[tools]!.def,ab))g.edge(escape,land);
  });

  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimShiftCache(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_SHIFT_ROAD_ROOM);
    if(road<0||!shiftCacheLinked(r.def,vrooms[road]!.def))return;
    const [cx,cy]=SHIFT_CACHE_LAYOUT.control,[mx,my]=SHIFT_CACHE_LAYOUT.claim,[sx,sy]=SHIFT_CACHE_LAYOUT.start;
    const from=g.ids.get(`${road}|g|${cx},${cy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    // Discovery is a native directed action sequence, never the generic
    // all-of gate's raw flags or a fall through a visually concealed opening.
    if(ab.has('light')&&ab.has('double')&&keys.has('flag:fann_echo_addressed')&&from!==undefined&&to!==undefined&&replayShiftCache(vrooms[road]!.def,r.def,ab))g.edge(from,to);
    const escape=g.ids.get(`${ri}|g|${sx},${sy},0`),land=g.ids.get(`${road}|g|${cx},${cy},0`);
    if(escape!==undefined&&land!==undefined&&replayShiftCacheReturn(r.def,vrooms[road]!.def,ab))g.edge(escape,land);
  });
  const shiftEndGraphAllows=(d:RoomDef,n:RoomDef,dir:'l'|'r'|'u'|'d',x:number,y:number):boolean=>{
    if(!shiftEndPair(d,n))return true;
    if(d.id!==RIM_SHIFT_ROAD_ROOM||dir!=='d'||!shiftEndLinked(n,d))return false;
    const [l,r,e]=SHIFT_END_LAYOUT.road;
    return x>=l&&x<=r&&(y===e||y===e+1)&&keys.has('flag:'+RIM_SHIFT_ROAD_RECEIPT);
  };
  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimShiftEnd(r.def))return;
    const road=vrooms.findIndex(v=>v.def.id===RIM_SHIFT_ROAD_ROOM);if(road<0||!shiftEndLinked(r.def,vrooms[road]!.def))return;
    const [sx,sy]=SHIFT_END_LAYOUT.control,[mx,my]=SHIFT_END_LAYOUT.claim;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(keys.has('flag:'+RIM_SHIFT_ROAD_RECEIPT)&&from!==undefined&&to!==undefined&&replayShiftEnd(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
    const [rx,ry]=SHIFT_END_LAYOUT.start,escape=g.ids.get(`${ri}|g|${rx},${ry},0`),land=g.ids.get(`${road}|g|18,30,0`);
    if(escape!==undefined&&land!==undefined&&replayShiftEndReturn(r.def,vrooms[road]!.def,ab))g.edge(escape,land);
  });

  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimKilnRoad(r.def))return;
    const [sx,sy]=KILN_ROAD_LAYOUT.control,[mx,my]=KILN_ROAD_LAYOUT.read;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(ab.has('light')&&keys.has('flag:boss:bronze')&&from!==undefined&&to!==undefined&&replayKilnRoad(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
    const kiln=vrooms.findIndex(v=>v.def.id==='r_kiln');
    const [rx,ry]=KILN_ROAD_LAYOUT.start,escape=g.ids.get(`${ri}|g|${rx},${ry},0`),land=g.ids.get(`${kiln}|g|18,10,0`);
    if(kiln>=0&&escape!==undefined&&land!==undefined&&replayKilnRoadReturn(r.def,vrooms[kiln]!.def,ab))g.edge(escape,land);
  });

  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimKilnEnd(r.def))return;
    const [sx,sy]=KILN_END_LAYOUT.control,[mx,my]=KILN_END_LAYOUT.claim;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(ab.has('light')&&keys.has('flag:'+RIM_KILN_ROAD_RECEIPT)&&from!==undefined&&to!==undefined&&replayKilnEnd(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
    const road=vrooms.findIndex(v=>v.def.id===RIM_KILN_ROAD_ROOM);
    const [rx,ry]=KILN_END_LAYOUT.start,escape=g.ids.get(`${ri}|g|${rx},${ry},0`),land=g.ids.get(`${road}|g|41,10,0`);
    if(road>=0&&escape!==undefined&&land!==undefined&&replayKilnEndReturn(r.def,vrooms[road]!.def,ab))g.edge(escape,land);
  });

  vrooms.forEach((r,ri)=>{
    if(!isAuthoredRimKilnCache(r.def))return;
    const [sx,sy]=KILN_CACHE_LAYOUT.control,[mx,my]=KILN_CACHE_LAYOUT.claim;
    const from=g.ids.get(`${ri}|g|${sx},${sy},0`),to=g.ids.get(`${ri}|g|${mx},${my},0`);
    if(ab.has('light')&&keys.has('flag:boss:bronze')&&from!==undefined&&to!==undefined&&replayKilnCache(r.def,parseRoom(r.def).map,ab))g.edge(from,to);
    const road=vrooms.findIndex(v=>v.def.id===RIM_KILN_ROAD_ROOM);
    const [rx,ry]=KILN_CACHE_LAYOUT.start,escape=g.ids.get(`${ri}|g|${rx},${ry},0`),land=g.ids.get(`${road}|g|9,10,0`);
    if(road>=0&&escape!==undefined&&land!==undefined&&replayKilnCacheReturn(r.def,vrooms[road]!.def,ab))g.edge(escape,land);
  });
  const kilnCacheGraphAllows=(d:RoomDef,n:RoomDef):boolean=>{
    if(!kilnCachePair(d,n))return true;const out=d.id===RIM_KILN_ROAD_ROOM;
    return kilnCacheLinked(out?n:d,out?d:n)&&(!out||(ab.has('light')&&keys.has('flag:boss:bronze')));
  };

  // прогулка влево/вправо
  for (let n = 0; n < g.refs.length; n++) {
    const r = g.refs[n]!;
    if (r.kind !== 'g') continue;
    for (const d of [-1, 1]) {
      const id = g.ids.get(`${r.room}|g|${r.x + d},${r.y},0`);
      if (id !== undefined) g.edge(n, id);
    }
    g.touch(n, r.room, r.x, r.y);
    g.touch(n, r.room, r.x, r.y - 1);
    // спрыгнуть сквозь платформу (вниз + прыжок)
    if (cellAt(r.room, r.x, r.y + 1) === 4 && r.y + 1 < vrooms[r.room]!.h) {
      const fresh = !g.ids.has(`${r.room}|air|${r.x},${r.y + 1},0`);
      const a = g.node(r.room, 'air', r.x, r.y + 1);
      if (fresh) g.home[a] = n;
      g.edge(n, a);
    }
  }

  // Mirror openSeams for upward jumps into an inset cell. A single row
  // must admit the head before the player's centre crosses the seam.
  states.forEach((state, ri) => {
    const collar: number[] = [];
    for (const s of memo.seams[ri]!) if (cellAt(ri, s.x, s.y) === 0 && cellAt(s.ni, s.tx, s.ty) === 0) collar.push(s.at);
    const seamKey = collar.join();
    if (seamKey === state.seamKey) return;
    state.seam = collar.length ? new Set(collar) : undefined;
    state.seamKey = seamKey;
    state.tracks.clear();
  });

  /** Проиграть все шаблоны вида kind из позиции (ri, sx, sy) — или повторить запись того же пути. */
  const play = (from: number, ri: number, sx: number, sy: number, kind: StartKind): void => {
    const state = states[ri]!, list = state.tpl[kind];
    if (!list.length) return;
    g.ctx = from;
    const { w, h, anchors } = vrooms[ri]!;
    const trackKey = ((sy * w) + sx) * START_KINDS.length + START_KINDS.indexOf(kind);
    // якорь за пределами комнаты (набор с ошибкой) не имеет однозначного номера клетки
    const fractional = !Number.isInteger(sx) || !Number.isInteger(sy);
    const own = memo.reuse && !fractional && sx >= 0 && sx < w && sy >= 0 && sy <= h;
    let track = own ? state.tracks.get(trackKey) : undefined;
    if (!track) {
      track = [];
      const seen = new Set<number>();
      for (const t of list) trace(track, seen, ri, sx, sy, t, fractional);
      if (own) state.tracks.set(trackKey, track);
    }
    for (let i = 0; i < track.length; i++) {
      const code = track[i]!, at = code >>> 3;
      // Packed tile numbers alias different fractional points. Only non-integral
      // trajectories need these literal (kind,x,y) operations; they are never cached.
      if (code < 0) {
        const k = -1 - code, x = track[++i]!, y = track[++i]!;
        g.edge(from, g.node(ri, k === TRACK.stand ? 'g' : 'w', x, y, k === TRACK.wallL ? -1 : k === TRACK.wallR ? 1 : 0));
        continue;
      }
      switch (code & 7) {
        case TRACK.stand: g.edge(from, g.node(ri, 'g', at % w, Math.floor(at / w))); break;
        case TRACK.water: g.edge(from, g.node(ri, 's', at % w, Math.floor(at / w))); break;
        case TRACK.wallL: g.edge(from, g.node(ri, 'w', at % w, Math.floor(at / w), -1)); break;
        case TRACK.wallR: g.edge(from, g.node(ri, 'w', at % w, Math.floor(at / w), 1)); break;
        case TRACK.anchor: g.edge(from, g.node(ri, 'a', anchors[at]!.x, anchors[at]!.y)); break;
        case TRACK.harm: g.harm(from); break;
        case TRACK.touch: g.witness(from, at); break;
        case TRACK.exit: exitTo(from, ri, track[++i]!, track[++i]!, EXITS[at & 3]!, at > 3); break;
      }
    }
  };

  /**
   * Проиграть шаблон из позиции (ri, sx0, sy) и записать, что он даёт графу, в порядке появления.
   * Повтор того же ребра, касания или урона из одной точки граф не меняет, поэтому записан один раз.
   */
  const trace = (out: number[], seen: Set<number>, ri: number, sx0: number, sy: number, t: Template, fractional: boolean): void => {
    const r = vrooms[ri]!;
    const { w, h } = r;
    const swim = ab.has('swim');
    const wall = ab.has('wall');
    const hook = ab.has('hook');
    const { bits, seam } = states[ri]!;
    let prevStep: Step | null = null;
    let shift = 0;
    let wallGone = false;
    for (const s of t.steps) {
      let sx = sx0 + shift;
      let ax0 = sx + s.x0;
      let ax1 = sx + s.x1;
      const ay0 = sy + s.y0;
      const ay1 = sy + s.y1;
      // приземление проверяем до блокировки: низ хитбокса только что вошёл в строку опоры
      if (!Number.isNaN(s.landRow)) {
        const row = sy + s.landRow;
        const ccol = Math.floor((sx * TILE + s.cx) / TILE);
        for (const c of [ccol, ax0, ax1]) {
          if (standable(ri, c, row - 1) && support(ri, c, row) && !(sweep(bits, w, h, c, c, row - 2, row - 1, seam) & (ROCK | HAZARD))) {
            if (fractional) out.push(-1 - TRACK.stand, c, row - 1);
            else emit(out, seen, ((row - 1) * w + c) * 8 + TRACK.stand);
            return;
          }
        }
      }
      let cells = sweep(bits, w, h, ax0, ax1, ay0, ay1);
      if (cells & (ROCK | HAZARD) && (!seam || sweep(bits, w, h, ax0, ax1, ay0, ay1, seam) & (ROCK | HAZARD))) {
        // упёрлись боком — «скользим» вдоль стены (сдвиг на тайл назад)
        let ok = false;
        if (s.dir !== 0 || (prevStep && prevStep.dir !== 0)) {
          const d = s.dir !== 0 ? s.dir : prevStep!.dir;
          if (wall && prevStep) {
            const side = d;
            const px = sx0 + shift + (side > 0 ? prevStep.x1 : prevStep.x0);
            const py = sy + prevStep.y1;
            const wx = px + side;
            if (py >= 1 && py < h && px >= 0 && px < w && cellAt(ri, wx, py) === 1 && cellAt(ri, wx, py - 1) === 1 && free(ri, px, py, swim) && free(ri, px, py - 1, swim)) {
              const kind = side < 0 ? TRACK.wallL : TRACK.wallR;
              if (fractional) out.push(-1 - kind, px, py);
              else emit(out, seen, (py * w + px) * 8 + kind);
            }
          }
          if (!(sweep(bits, w, h, ax0 - d, ax1 - d, ay0, ay1, seam) & (ROCK | HAZARD))) {
            shift -= d;
            sx -= d;
            ax0 -= d;
            ax1 -= d;
            ok = true;
          }
        }
        if (!ok) {
          // шипы — урон и возврат на последнюю опору
          if (cells & HAZARD) emit(out, seen, TRACK.harm);
          return;
        }
        cells = sweep(bits, w, h, ax0, ax1, ay0, ay1);
      }
      // выход за край комнаты
      const pcx = sx * TILE + s.cx;
      const pcy = sy * TILE + s.cy;
      if (seam && pcx >= 0 && pcx < w * TILE &&
          seam.has(Math.floor(pcy / TILE) * w + Math.floor(pcx / TILE))) {
        out.push((EXITS.indexOf('u') + 4) * 8 + TRACK.exit, pcx, pcy);
        return;
      }
      if (pcx < 0 || pcx >= w * TILE || pcy + HH / 2 < 0 || pcy - HH / 2 > h * TILE) {
        const dir = pcy + HH / 2 < 0 ? 'u' : pcy - HH / 2 > h * TILE ? 'd' : pcx < 0 ? 'l' : 'r';
        out.push(EXITS.indexOf(dir) * 8 + TRACK.exit, pcx, pcy);
        return;
      }
      if (cells & WATER) {
        const topWater = cellAt(ri, ax0, ay0) === 3 || cellAt(ri, ax1, ay0) === 3;
        if (swim && topWater) {
          let wx = -1;
          let wy = -1;
          for (let y = ay0; y <= ay1 && wx < 0; y++)
            for (let x = ax0; x <= ax1; x++)
              if (cellAt(ri, x, y) === 3) {
                wx = x;
                wy = y;
                break;
              }
          emit(out, seen, waterCell(ri, wx, wy) * 8 + TRACK.water);
          return;
        }
        if (topWater) {
          // глубоко без умения плавать — утонул, возврат на опору
          emit(out, seen, TRACK.harm);
          return;
        }
      }
      // стена из шаблона должна существовать
      if (s.wall !== 0 && !wallGone) {
        const wx = s.wall < 0 ? ax0 - 1 : ax1 + 1;
        let has = false;
        for (let y = ay0; y <= ay1; y++) if (cellAt(ri, wx, y) === 1) has = true;
        if (!has) {
          // стена кончилась: в начале — шаблон невозможен, дальше — просто падаем
          if (prevStep === null) return;
          wallGone = true;
        }
      }
      // бит — только у клеток комнаты; хитбокс, вышедший за край, сверяем поклеточно
      if (fractional || cells & TRACKED || ax0 < 0 || ax1 >= w || ay0 < 0 || ay1 >= h) for (let y = ay0; y <= ay1; y++) for (let x = ax0; x <= ax1; x++) {
        const slot = memo.contacts.slot(ri, x, y);
        if (slot >= 0) emit(out, seen, slot * 8 + TRACK.touch);
      }
      // крюк в полёте
      if (hook) {
        for (let i = 0; i < r.anchors.length; i++) {
          const a = r.anchors[i]!, code = i * 8 + TRACK.anchor;
          if (seen.has(code) || a.requires && !keys.has(a.requires)) continue;
          if (Math.hypot(a.x * TILE + 8 - pcx, a.y * TILE + 8 - pcy) < MOVE.grappleRange - 8 && anchorSight(ri,a,pcx,pcy)) emit(out, seen, code);
        }
      }
      prevStep = s;
    }
  };

  const los = (ri: number, x0: number, y0: number, x1: number, y1: number): boolean => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      const c = cellAt(ri, Math.floor(x / TILE), Math.floor(y / TILE));
      if (c === 1) return false;
    }
    return true;
  };

  const anchorSight=(ri:number,a:VRoom['anchors'][number],x:number,y:number):boolean=>{
    const tx=a.x*TILE+8,ty=a.y*TILE+8;
    if(!a.vane)return los(ri,x,y,tx,ty);
    // The native Vane's short final pull must approach through open air;
    // sweep both hero edges to exclude a hook fantasy through a corner.
    const map={at:(px:number,py:number)=>cellAt(ri,Math.floor(px/TILE),Math.floor(py/TILE))===1?T.SOLID:T.EMPTY};
    const halfW=heroW()/2-1,halfH=heroH()/2-1;
    return returnVaneHasClearPull(map,x,y,tx,ty)&&
      [-halfW,halfW].every(dx=>[-halfH,halfH].every(dy=>returnVaneHasClearPull(map,x+dx,y+dy,tx+dx,ty+dy)));
  };

  const exitTo = (from: number, ri: number, pcx: number, pcy: number, dir: 'l' | 'r' | 'u' | 'd', inset = false): void => {
    const d = vrooms[ri]!.def;
    const wx = d.x * CELL_W * TILE + pcx;
    const wy = d.y * CELL_H * TILE + pcy;
    let cx = Math.floor(wx / (CELL_W * TILE));
    let cy = Math.floor(wy / (CELL_H * TILE));
    if (dir === 'l' && !inset) cx = d.x - 1;
    if (dir === 'r' && !inset) cx = d.x + d.w;
    if (dir === 'u' && (ladderDropOnly(d,Math.floor(pcx/TILE))||pamirScreeDropOnly(d,Math.floor(pcx/TILE)))) return;
    if (dir === 'u' && !inset) cy = d.y - 1;
    if (dir === 'd' && !inset) cy = d.y + d.h;
    const ni = roomAt(cx, cy);
    if (ni < 0) {
      // пропасть без комнаты снизу — урон и возврат
      if (dir === 'd') g.harm(from);
      return;
    }
    const n = vrooms[ni]!.def;
    if(ridgeCachePair(d,n)||shiftCachePair(d,n)||windRoadPair(d,n)||windEndPair(d,n)||windCachePair(d,n)||courtRoadPair(d,n)||courtEndPair(d,n)||courtCachePair(d,n)||riverRoadPair(d,n)||riverEndPair(d,n)||riverCachePair(d,n)||cloudRoadPair(d,n)||cloudEndPair(d,n)||cloudCachePair(d,n)||echoRoadPair(d,n)||echoEndPair(d,n)||echoCachePair(d,n)||neonRoadPair(d,n)||neonCachePair(d,n)||neonEndPair(d,n))return; // explicit native directed replay above, never a generic walk-through
    if(!mirrorCacheGraphAllows(d,n)||!kilnCacheGraphAllows(d,n)||!shiftRoadGraphAllows(d,n,dir,Math.floor(pcx/TILE),Math.floor(pcy/TILE))||!shiftEndGraphAllows(d,n,dir,Math.floor(pcx/TILE),Math.floor(pcy/TILE)))return;
    if(expedition&&tugaiCityPair(d,n)&&!tugaiCityGraphAllows(d,n,dir,Math.floor(pcy/TILE),keys))return;
    const watchRule=watchGullyRule(d,n,dir,Math.floor(pcy/TILE));
    const campRule=surveyCampRule(d,n,dir,Math.floor(pcy/TILE));
    const hasFlag=(key:string)=>keys.has('flag:'+key);
    if((watchRule&&!watchGullyPasses(watchRule,hasFlag))||(campRule&&!surveyCampPasses(campRule,hasFlag)))return;
    let lx = wx - n.x * CELL_W * TILE;
    let ly = wy - n.y * CELL_H * TILE;
    const nw = (cx-n.x+1) * CELL_W * TILE;
    const nh = (cy-n.y+1) * CELL_H * TILE;
    if (dir === 'l') lx = nw - 8;
    if (dir === 'r') lx = nw - CELL_W*TILE + 8;
    if (dir === 'u') ly = nh - HH / 2 - 2;
    if (dir === 'd') ly = nh - CELL_H*TILE + HH / 2 + 1;
    const tx = Math.max(0, Math.min(vrooms[ni]!.w - 1, Math.floor(lx / TILE)));
    const ty = Math.max(1, Math.min(vrooms[ni]!.h - 1, Math.floor((ly + HH / 2 - 1) / TILE)));
    // вплыли в воду соседней комнаты
    if (ab.has('swim')) {
      for (const yy of [ty - 1, ty]) {
        if (cellAt(ni, tx, yy) === 3) {
          g.edge(from, swimNode(ni, tx, yy));
          return;
        }
      }
    }
    // вход перекрыт (закрытый люк, ворота или печать в крайнем столбце соседа) — как удар о потолок или стену
    if (cellAt(ni, tx, ty) === 1 || cellAt(ni, tx, ty - 1) === 1) return;
    // вылез из ямы — игра ставит на край у проёма (world/ledge.ts); сторона — куда смотрит герой, то есть любая
    if (dir === 'u') {
      const room = vrooms[ni]!;
      const perch = (x: number, y: number): boolean => extra(ni, x, y);
      // ломкая стена у проёма бывает целой (тогда она скала, как в игре) и уже разбитой: считаем оба случая
      const cases = room.breaks ? [true, false] : [false];
      let found = false;
      for (const whole of cases) {
        const cell = (x: number, y: number): LedgeCell => {
          if (x < 0 || x >= room.w || y < 0 || y >= room.h) return 1;
          return whole && room.tiles[y * room.w + x] === T.BREAK ? 1 : (cellAt(ni, x, y) as LedgeCell);
        };
        for (const side of [-1, 1] as const) {
          const sp = ledgeSpot(tx, ty, side, room.h, cell, perch);
          if (!sp) continue;
          found = true;
          // край на целой ломкой стене: для путей она открыта, так что отсюда герой уже летит
          g.edge(from, g.node(ni, standable(ni, sp.tx, sp.ty) ? 'g' : 'air', sp.tx, sp.ty));
        }
      }
      if (found) return;
    }
    g.edge(from, g.node(ni, dir === 'u' ? 'up' : 'air', tx, ty));
  };

  /** The flat synthetic pop can hit the Shrine's canopy and forget the
   * resulting fall. Witness an actual Dash attachment and native release
   * from BOTH directions: the shared anchor node does not retain facing.
   * Both executions must reach the same real standing node, not merely
   * touch a tile or pass through an arbitrary return checkpoint. */
  const shrineRingLanding = (ri: number, ax: number, ay: number): number | undefined => {
    const room = vrooms[ri]!;
    const layout = HOOK_SHRINE_LAYOUT;
    if (!ab.has('hook') || !isAuthoredHookShrine(room.def) || ax !== layout.practice[0] || ay !== layout.practice[1] ||
        !room.ents.some(e => e.type === 'anchor' && e.x === ax && e.y === ay)) return;
    const y = layout.altar[1];
    const landing = g.ids.get(`${ri}|g|${ax},${y},0`);
    if (landing === undefined) return;
    const map = parseRoom(room.def).map;
    grids[ri]!.forEach((v, i) => {
      if (v === 1) map.set(i % room.w, Math.floor(i / room.w), T.SOLID);
    });
    const ring = { x: ax * TILE + 8, y: ay * TILE + 8, active: true };
    for (const sx of [ax - 5, ax + 5]) {
      if (!g.ids.has(`${ri}|g|${sx},${y},0`)) return;
      const host = new SimHost(map, ab, (room.def.wind ?? 0) * gust);
      host.anchors = () => [ring];
      const p = new Player();
      p.place(sx * TILE + 8 - p.body.w / 2, (y + 1) * TILE - p.body.h);
      let safe = p.body.onGround(map) && !map.solidRect(p.x, p.y, p.body.w, p.body.h);
      const tick = (input = 0) => {
        if (!safe) return;
        host.input.feed(input);
        p.update(host);
        safe = !p.inWater && p.x >= 0 && p.y >= 0 && p.x + p.body.w <= map.pw && p.bottom < map.ph &&
          !map.spikeHit(p.x, p.y, p.body.w, p.body.h);
      };
      const state = () => p.state;
      for (let i = 0; i < 3; i++) tick();
      tick(BIT.dash);
      if (!safe || state() !== 'hook' || p.hookTarget !== ring) return;
      for (let i = 0; safe && state() === 'hook' && i < 55; i++) tick();
      // An approach timeout or a collision that never reaches the ring is
      // NOT evidence for the abstract anchor node.
      if (!safe || state() !== 'normal' || Math.abs(p.cx - ring.x) > .5 || Math.abs(p.cy - ring.y) > .5 ||
          p.body.vy !== -MOVE.hookPop) return;
      for (let i = 0; safe && i < 80; i++) tick();
      if (!safe || !p.onGround || p.bottom !== (y + 1) * TILE) return;
      for (let i = 0; safe && Math.abs(p.cx - ring.x) > 4 && i < 90; i++) tick(p.cx < ring.x ? BIT.right : BIT.left);
      for (let i = 0; safe && i < 10; i++) tick();
      if (!safe || !p.onGround || p.bottom !== (y + 1) * TILE || Math.floor(p.cx / TILE) !== ax) return;
    }
    return landing;
  };

  // Обработка узлов (очередь: узлы добавляются по ходу)
  for (let n = 0; n < g.refs.length; n++) {
    const r = g.refs[n]!;
    const ri = r.room;
    switch (r.kind) {
      case 'g':
        play(n, ri, r.x, r.y, 'ground');
        // A lit neon letter is a one-way Solid in the game. Down + Jump
        // drops through it, just like a wooden deck, onto the floor below.
        // Do not apply this to arbitrary supports or make a new exit at a seam.
        if (cellAt(ri, r.x, r.y + 1) === 4 || memo.neon[ri]!.some((e) =>
          e.y === r.y + 1 && r.x >= e.x && r.x < e.x + Number(e.w ?? 3))) {
          for (let y = r.y + 1; y < vrooms[ri]!.h; y++) {
            const tile = cellAt(ri, r.x, y);
            if (tile !== 0 && tile !== 4) break;
            if (!standable(ri, r.x, y)) continue;
            g.edge(n, g.node(ri, 'g', r.x, y));
            break;
          }
        }
        // parseRoom seals cutouts. At runtime openSeams removes one tile of
        // collar at paired exits. A landing on that row falls into the next
        // room instead of standing on the artificial floor of the mask.
        if (vrooms[ri]!.def.footprint && (r.y+1)%CELL_H===0) {
          const d=vrooms[ri]!.def;
          const row=(r.y+1)/CELL_H;
          if(row<d.h && !ownsTile(d,r.x,r.y+1) && ownsTile(d,r.x,r.y)){
            const ni=roomAt(d.x+Math.floor(r.x/CELL_W),d.y+row);
            if(ni>=0){
              const dest=vrooms[ni]!.def;
              const tx=r.x+(d.x-dest.x)*CELL_W,ty=(d.y+row-dest.y)*CELL_H;
              if(!ridgeCachePair(d,dest)&&!shiftCachePair(d,dest)&&!windRoadPair(d,dest)&&!windEndPair(d,dest)&&!windCachePair(d,dest)&&!courtRoadPair(d,dest)&&!courtEndPair(d,dest)&&!courtCachePair(d,dest)&&!riverRoadPair(d,dest)&&!riverEndPair(d,dest)&&!riverCachePair(d,dest)&&!cloudRoadPair(d,dest)&&!cloudEndPair(d,dest)&&!cloudCachePair(d,dest)&&!echoRoadPair(d,dest)&&!echoEndPair(d,dest)&&!echoCachePair(d,dest)&&!neonRoadPair(d,dest)&&!neonCachePair(d,dest)&&!neonEndPair(d,dest)&&mirrorCacheGraphAllows(d,dest)&&kilnCacheGraphAllows(d,dest)&&shiftRoadGraphAllows(d,dest,'d',r.x,r.y+1)&&shiftEndGraphAllows(d,dest,'d',r.x,r.y+1)&&cellAt(ni,tx,ty)===0 && cellAt(ni,tx,ty+1)===0)
                g.edge(n,g.node(ni,'air',tx,ty+1));
            }
          }
        }
        // Walkable horizontal doors on a cut-out. Outer doors use the normal trajectory path.
        if (vrooms[ri]!.def.footprint) for (const dx of [-1,1]) {
          const d=vrooms[ri]!.def, x=r.x+dx;
          if(x<0||x>=d.w*CELL_W||ownsTile(d,x,r.y)) continue;
          const ni=roomAt(d.x+Math.floor(x/CELL_W),d.y+Math.floor(r.y/CELL_H));
          if(ni<0)continue;
          const dest=vrooms[ni]!.def,tx=x+(d.x-dest.x)*CELL_W,ty=r.y+(d.y-dest.y)*CELL_H;
          if(ridgeCachePair(d,dest)||shiftCachePair(d,dest)||windRoadPair(d,dest)||windEndPair(d,dest)||windCachePair(d,dest)||courtRoadPair(d,dest)||courtEndPair(d,dest)||courtCachePair(d,dest)||riverRoadPair(d,dest)||riverEndPair(d,dest)||riverCachePair(d,dest)||cloudRoadPair(d,dest)||cloudEndPair(d,dest)||cloudCachePair(d,dest)||echoRoadPair(d,dest)||echoEndPair(d,dest)||echoCachePair(d,dest)||neonRoadPair(d,dest)||neonCachePair(d,dest)||neonEndPair(d,dest))continue; // hidden seam requires the explicit native replay
          if(!mirrorCacheGraphAllows(d,dest)||!kilnCacheGraphAllows(d,dest)||shiftRoadPair(d,dest)||shiftEndPair(d,dest))continue;
          if(standable(ni,tx,ty)) {
            g.edge(n,g.node(ni,'g',tx,ty));
            // Record the actual dry inset edge, never a Shop start node
            // or a generic arrival on an arbitrary reachable coordinate.
            if(dx===-1&&d.id===SHARIF_ARCH_ROOM&&dest.id===SHARIF_SHOP_ROOM&&ab.has('double')) {
              const [sx,top,bottom]=SHARIF_SHOP_LAYOUT.east.shop;
              if(tx===sx&&ty>=top&&ty<=bottom&&sharifShopPairLinked(d,dest,'east'))g.sharifEastOrigins.add(n);
            }
          }
        }
        break;
      case 'w': {
        // Releasing both directions permits a straight fall at the wall.
        // Keep the occupied column and require a real dry landing with room
        // for the hitbox; corner templates can otherwise drop the landing.
        for (let y = r.y; y < vrooms[ri]!.h; y++) {
          const tile = cellAt(ri, r.x, y);
          if (tile !== 0 && tile !== 4) break;
          if (!standable(ri, r.x, y)) continue;
          g.edge(n, g.node(ri, 'g', r.x, y));
          break;
        }
        play(n, ri, r.x, r.y, r.side < 0 ? 'wallL' : 'wallR');
        break;
      }
      case 'air': {
        if (standable(ri, r.x, r.y)) g.edge(n, g.node(ri, 'g', r.x, r.y));
        const room=vrooms[ri]!.def;
        const highDrop=isAuthoredLens(room)?LENS_LAYOUT.frame.boards:
          isAuthoredReedBundles(room)?REED_SPLIT_HATCHES.slice(0,2):[];
        const bottom=isAuthoredLens(room)?LENS_LAYOUT.frame.catch:vrooms[ri]!.h-1;
        if(cellAt(ri,r.x,r.y)===4&&highDrop.some(([l,right,f])=>r.y===f&&r.x>=l&&r.x<=right)){
          // Authored long release: the free-fall template alone may end
          // before landing. Follow the real dry column to its first floor.
          for(let y=r.y+1;y<bottom;y++){
            if(!free(ri,r.x,y,false)||!free(ri,r.x,y-1,false))break;
            const floor=cellAt(ri,r.x,y+1);
            if((floor===1||floor===4)&&standable(ri,r.x,y)){
              g.edge(n,g.node(ri,'g',r.x,y));
              break;
            }
          }
        }
        play(n, ri, r.x, r.y, 'air');
        break;
      }
      case 'up':
        play(n, ri, r.x, r.y, 'airup');
        break;
      case 'post': break; // The replay already recorded its real dry landing.
      case 'a': {
        const room = vrooms[ri]!;
        play(n, ri, r.x, r.y + 1, 'pop');
        const nativeLanding = shrineRingLanding(ri, r.x, r.y);
        if (nativeLanding !== undefined) g.edge(n, nativeLanding);
        for (const a of room.anchors) {
          if (a.requires && !keys.has(a.requires)) continue;
          if (a.x === r.x && a.y === r.y) continue;
          if (Math.hypot(a.x - r.x, a.y - r.y) * TILE < MOVE.grappleRange && anchorSight(ri,a,r.x*TILE+8,r.y*TILE+8)) g.edge(n, g.node(ri, 'a', a.x, a.y));
        }
        g.touch(n, ri, r.x, r.y);
        break;
      }
      case 's': {
        // плавание: вся связная вода доступна, у поверхности — выпрыгнуть
        const room = vrooms[ri]!;
        const seen = new Set<string>();
        const q: [number, number][] = [[r.x, r.y]];
        const insets = new Map<number, {dx:number;dy:number;side:'l'|'r'|'u'|'d'}>();
        for (const b of boundaries(room.def)) {
          const i = b.i + b.dx, j = b.j + b.dy;
          if (i < 0 || j < 0 || i >= room.def.w || j >= room.def.h) continue;
          for (let t = 0; t < b.length; t++) {
            const x = b.x + (b.dx ? 0 : t), y = b.y + (b.dy ? 0 : t);
            if (cellAt(ri,x,y) === 3) insets.set(y*room.w+x,b);
          }
        }
        while (q.length) {
          const [x, y] = q.pop()!;
          const k = `${x},${y}`;
          if (seen.has(k) || seen.size > 6000) continue;
          if (x < 0 || y < 0 || x >= room.w || y >= room.h) continue;
          if (cellAt(ri, x, y) !== 3) continue;
          seen.add(k);
          g.touch(n, ri, x, y);
          q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
          const above = cellAt(ri, x, y - 1);
          if (above === 0 || above === 4) {
            play(n, ri, x, y, 'water');
            if (standable(ri, x, y)) g.edge(n, g.node(ri, 'g', x, y));
          }
          // под водой пусто (ложное дно) — герой проваливается сквозь него
          if (y + 1 < room.h && cellAt(ri, x, y + 1) === 0) {
            let yy = y + 1;
            while (yy < room.h && cellAt(ri, x, yy) === 0) yy++;
            if (yy >= room.h) exitTo(n, ri, (x + 0.5) * TILE, room.h * TILE + TILE * 2, 'd');
            else if (yy - y > 2) g.edge(n, g.node(ri, 'air', x, y + 2));
          }
                    for (const d of [-1, 1]) if (standable(ri, x + d, y) || standable(ri, x + d, y - 1)) g.edge(n, g.node(ri, 'g', x + d, standable(ri, x + d, y) ? y : y - 1));
          const seam = insets.get(y*room.w+x);
          if (seam) exitTo(n,ri,(x+.5+seam.dx)*TILE,(y+.5+seam.dy)*TILE,seam.side,true);
          // выход из воды через край комнаты
          if (x === 0) exitTo(n, ri, -TILE / 2, y * TILE + 4, 'l');
          if (x === room.w - 1) exitTo(n, ri, room.w * TILE + TILE / 2, y * TILE + 4, 'r');
          if (y === room.h - 1) exitTo(n, ri, (x + 0.5) * TILE, room.h * TILE + TILE * 2, 'd');
          if (y === 0) exitTo(n, ri, (x + 0.5) * TILE, -TILE * 2, 'u');
        }
        break;
      }
    }
  }
  return g;
}
