import { DARK_MEMORY, DARK_MEMORY_GATE, darkMemoryMounted, darkWon, isAuthoredFannDark } from '../../world/fann-dark';
import { TUGAI_CITY_RETURN_GATE,tugaiCityGateProof } from '../../world/tugai-city-return';
import {neonEndGateProof,neonEndGateFace} from '../../story/expedition-neon-end-route';
import {RIM_NEON_END_GATE,RIM_NEON_END_ROOM} from '../../world/neon-rim-end-route';
import {neonCacheGateProof,neonCacheGateFace} from '../../story/expedition-neon-cache-route';
import {RIM_NEON_CACHE_GATE,RIM_NEON_CACHE_ROOM} from '../../world/neon-rim-cache-route';
import {neonRoadGateProof,neonRoadGateFace} from '../../story/expedition-neon-road-route';
import {RIM_NEON_ROAD_GATE,RIM_NEON_ROAD_ROOM} from '../../world/neon-rim-road-route';
import {echoCacheGateFace,echoCacheGateProof} from '../../story/expedition-echo-cache-route';
import {RIM_ECHO_CACHE_GATE,RIM_ECHO_CACHE_INNER_GATE,RIM_ECHO_CACHE_ROOM} from '../../world/echo-rim-cache-route';
import {echoEndGateFace,echoEndGateProof} from '../../story/expedition-echo-end-route';
import {RIM_ECHO_END_GATE,RIM_ECHO_END_ROOM} from '../../world/echo-rim-end-route';
import {echoRoadGateFace,echoRoadGateProof} from '../../story/expedition-echo-road-route';
import {RIM_ECHO_ROAD_GATE,RIM_ECHO_ROAD_ROOM} from '../../world/echo-rim-road-route';
import {cloudCacheGateFace,cloudCacheGateProof} from '../../story/expedition-cloud-cache-route';
import {RIM_CLOUD_CACHE_GATE,RIM_CLOUD_CACHE_ROOM} from '../../world/cloud-rim-cache-route';
import {cloudEndGateFace,cloudEndGateProof} from '../../story/expedition-cloud-end-route';
import {RIM_CLOUD_END_GATE,RIM_CLOUD_END_ROOM} from '../../world/cloud-rim-end-route';
import {cloudRoadGateFace,cloudRoadGateProof} from '../../story/expedition-cloud-road-route';
import {RIM_CLOUD_ROAD_GATE,RIM_CLOUD_ROAD_ROOM} from '../../world/cloud-rim-road-route';
import {riverCacheGateFace,riverCacheGateProof,riverCacheDiscovered} from '../../story/expedition-river-cache-route';
import {RIM_RIVER_CACHE_ROOM,RIM_RIVER_CACHE_GATE} from '../../world/river-rim-cache-route';
import {riverCacheRootGate} from '../../gfx/tugai-river-cache';
import {RIM_RIVER_END_ROOM,RIM_RIVER_END_GATE} from '../../world/river-rim-end-route';
import {riverEndGateFace,riverEndGateProof} from '../../story/expedition-river-end-route';
import {riverRoadGateFace,riverRoadGateProof} from '../../story/expedition-river-road-route';
import {RIM_RIVER_ROAD_ROOM,RIM_RIVER_ROAD_GATE} from '../../world/river-rim-road-route';
import {courtCacheGateFace,courtCacheGateProof,courtCacheDiscovered} from '../../story/expedition-court-cache-route';
import {RIM_COURT_CACHE_GATE,RIM_COURT_CACHE_ROOM} from '../../world/court-rim-cache-route';
import {courtCacheRockFrame} from '../../gfx/hisor-court-cache';
import {RIM_COURT_END_GATE,RIM_COURT_END_ROOM} from '../../world/court-rim-end-route';
import {courtEndGateFace,courtEndGateProof} from '../../story/expedition-court-end-route';
import {RIM_COURT_ROAD_GATE,RIM_COURT_ROAD_ROOM} from '../../world/court-rim-road-route';
import {courtRoadGateFace,courtRoadGateProof} from '../../story/expedition-court-road-route';
import {RIM_WIND_CACHE_GATE,RIM_WIND_CACHE_ROOM} from '../../world/wind-rim-cache-route';
import {windCacheGateFace,windCacheGateProof,windCacheDiscovered} from '../../story/expedition-wind-cache-route';
import {windCacheRockFrame} from '../../gfx/pamir-wind-cache';
import {RIM_WIND_END_ROOM,RIM_WIND_END_GATE} from '../../world/wind-rim-end-route';
import {windEndGateFace,windEndGateProof} from '../../story/expedition-wind-end-route';
import {RIM_WIND_ROAD_ROOM,RIM_WIND_ROAD_GATE} from '../../world/wind-rim-road-route';
import {windRoadGateFace,windRoadGateProof} from '../../story/expedition-wind-road-route';
import {RIM_SHIFT_CACHE_ROOM,RIM_SHIFT_CACHE_GATE} from '../../world/shift-rim-cache-route';
import {shiftCacheGateFace,shiftCacheGateProof} from '../../story/expedition-shift-cache-route';
import {shiftCacheRockFrame} from '../../gfx/fann-shift-cache';
import {RIM_SHIFT_END_ROOM,RIM_SHIFT_END_GATE} from '../../world/shift-rim-end-route';
import {shiftEndGateFace,shiftEndGateProof} from '../../story/expedition-shift-end-route';
import {RIM_SHIFT_ROAD_ROOM,RIM_SHIFT_ROAD_GATE} from '../../world/shift-rim-road-route';
import {shiftRoadGateFace,shiftRoadGateProof} from '../../story/expedition-shift-road-route';
import {RIM_KILN_CACHE_ROOM,RIM_KILN_CACHE_GATE} from '../../world/kiln-rim-cache-route';
import {kilnCacheGateFace,kilnCacheLinked,kilnCacheDiscovered} from '../../story/expedition-kiln-cache-route';
import {kilnRoadAllows} from '../../story/expedition-kiln-road-route';
import {kilnCacheRockFrame} from '../../gfx/ruins-kiln-cache';
import {RIM_KILN_END_ROOM,RIM_KILN_END_GATE} from '../../world/kiln-rim-end-route';
import {kilnEndGateFace,kilnEndGateProof} from '../../story/expedition-kiln-end-route';
import {KILN_ROOM} from '../../world/kiln-route';
import {RIM_KILN_ROAD_ROOM,RIM_KILN_ROAD_GATE} from '../../world/kiln-rim-road-route';
import {kilnRoadGateFace,kilnRoadGateProof} from '../../story/expedition-kiln-road-route';
import {RIM_MIRROR_CACHE_ROOM,RIM_MIRROR_CACHE_GATE} from '../../world/mirror-cache-route';
import {mirrorCacheGateFace,mirrorCacheLinked,mirrorCacheDiscovered} from '../../story/expedition-mirror-cache-route';
import {mirrorRoadAllows} from '../../story/expedition-mirror-road-route';
import {mirrorCacheRockFrame} from '../../gfx/lake-mirror-cache';
import {RIM_MIRROR_END_ROOM,RIM_MIRROR_END_GATE} from '../../world/mirror-end-route';
import {mirrorEndGateFace,mirrorEndGateProof} from '../../story/expedition-mirror-end-route';
import {RIM_MIRROR_ROAD_ROOM,RIM_MIRROR_ROAD_GATE} from '../../world/mirror-road-route';
import {mirrorRoadGateFace,mirrorRoadGateProof} from '../../story/expedition-mirror-road-route';
import {RIM_RIDGE_CACHE_ROOM,RIM_RIDGE_CACHE_GATE} from '../../world/ridge-cache-route';
import {ridgeCacheGateFace,ridgeCacheLinked,ridgeCacheDiscovered} from '../../story/expedition-ridge-cache-route';
import {ridgeAllows} from '../../story/expedition-ridge-route';
import {ridgeCacheRockFace} from '../../gfx/varzob-ridge-cache';
import {RIM_RIDGE_END_GATE,RIM_RIDGE_END_ROOM} from '../../world/ridge-end-route';
import {ridgeEndGateFace,ridgeEndGateProof} from '../../story/expedition-ridge-end-route';
import {RIM_RIDGE_ROOM,RIM_RIDGE_GATE} from '../../world/ridge-route';
import {ridgeGateFace,ridgeGateProof} from '../../story/expedition-ridge-route';
import {AVALANCHE_RIBS_ROOM} from '../../world/expedition-avalanche-ribs';
import {FANN_PAPER_ROOM,FANN_PAPER_ENTRY_GATE,FANN_PAPER_EXIT_GATE} from '../../world/paper-route';
import {paperGateFace,paperGateProof} from '../../story/expedition-paper-route';
import {TUGAI_WHISPER_ROOM,TUGAI_WHISPER_ENTRY_GATE,TUGAI_WHISPER_EXIT_GATE,TUGAI_WHISPER_CAMP_GATE} from '../../world/whisper-route';
import {whisperGateFace,whisperGateProof} from '../../story/expedition-whisper-route';
import {PAMIR_MAILBAG_ROOM,PAMIR_MAILBAG_ENTRY_GATE,PAMIR_MAILBAG_EXIT_GATE} from '../../world/mailbag-route';
import {mailbagGateFace,mailbagGateProof} from '../../story/expedition-mailbag-route';
import {PAMIR_COPPER_ROOM,PAMIR_COPPER_ENTRY_GATE,PAMIR_COPPER_EXIT_GATE} from '../../world/copper-route';
import {copperGateFace,copperGateProof} from '../../story/expedition-copper-route';
import {UNDER_NEGATIVE_ROOM,UNDER_NEGATIVE_ENTRY_GATE,UNDER_NEGATIVE_EXIT_GATE} from '../../world/negative-route';
import {negativeGateFace,negativeGateProof} from '../../story/expedition-negative-route';
import {FANN_GLASS_ROOM,FANN_GLASS_ENTRY_GATE,FANN_GLASS_EXIT_GATE} from '../../world/glass-route';
import {glassGateFace,glassGateProof} from '../../story/expedition-glass-route';
import {RUINS_COIN_ROOM,RUINS_COIN_ENTRY_GATE,RUINS_COIN_EXIT_GATE} from '../../world/coin-route';
import {coinGateProof,coinGateFace} from '../../story/expedition-coin-route';
import {RUINS_PALM_ROOM,RUINS_PALM_ENTRY_GATE,RUINS_PALM_EXIT_GATE} from '../../world/palm-route';
import {palmGateFace,palmGateProof} from '../../story/expedition-palm-route';
import {ASHT_CLOSET_ROOM,ASHT_CLOSET_ENTRY_GATE,ASHT_CLOSET_EXIT_GATE} from '../../world/asht-closet-route';
import {closetGateFace,closetGateProof} from '../../story/expedition-asht-closet-route';
import {VARZOB_LINEN_ROOM,VARZOB_LINEN_ENTRY_GATE,VARZOB_LINEN_EXIT_GATE} from '../../world/linen-route';
import {linenGateFace,linenGateProof} from '../../story/expedition-linen-route';
import {MILL_DRYING_ROOM} from '../../world/expedition-mill-drying';
import {MILL_ROOF_ROOM} from '../../world/expedition-mill-roof';
import {PAMIR_ROPE_ROOM,PAMIR_ROPE_GATE} from '../../world/pamir-rope-route';
import {ropeTrailGateFace,ropeTrailGateProof} from '../../story/expedition-pamir-rope-route';
import {trackSnowReleased} from '../../story/expedition-pamir-track-ten-route';
import {PAMIR_TRACK10_ROOM} from '../../world/pamir-track10-route';
import {trackTenGateFace,trackTenGateProof} from '../../story/expedition-pamir-track-ten-route';
import {PAMIR_TRACK09_ROOM} from '../../world/pamir-track09-route';
import {trackNineGateFace,trackNineGateProof} from '../../story/expedition-pamir-track-nine-route';
import {PAMIR_TRACK08_ROOM} from '../../world/pamir-track08-route';
import {trackEightGateFace,trackEightGateProof} from '../../story/expedition-pamir-track-eight-route';
import {PAMIR_TRACK07_ROOM} from '../../world/pamir-track07-route';
import {trackSevenGateFace,trackSevenGateProof} from '../../story/expedition-pamir-track-seven-route';
import {PAMIR_TRACK06_ROOM} from '../../world/pamir-track06-route';
import {trackSixGateFace,trackSixGateProof} from '../../story/expedition-pamir-track-six-route';
import {PAMIR_TRACK05_ROOM} from '../../world/pamir-track05-route';
import {trackFiveGateFace,trackFiveGateProof} from '../../story/expedition-pamir-track-five-route';
import {PAMIR_TRACK04_ROOM} from '../../world/pamir-track04-route';
import {trackFourGateFace,trackFourGateProof} from '../../story/expedition-pamir-track-four-route';
import {PAMIR_TRACK03_ROOM} from '../../world/pamir-track03-route';
import {trackThreeGateFace,trackThreeGateProof} from '../../story/expedition-pamir-track-three-route';
import {PAMIR_TRACK02_ROOM} from '../../world/pamir-track02-route';
import {trackTwoGateFace,trackTwoGateProof} from '../../story/expedition-pamir-track-two-route';
import {PAMIR_TRACK_ROOM,PAMIR_TRACK_GATE} from '../../world/pamir-track-route';
import {trackGateProof,trackGateFace,trackLeopardWon} from '../../story/expedition-pamir-track-route';
import {LAKE_CHIME_ROOM,LAKE_CHIME_GATE} from '../../world/lake-chime-route';
import {lakeChimeGateProof,lakeChimeHatch,type ChimeNeighbors} from '../../story/expedition-lake-chime-route';
import {BIRD_ROOM} from '../../world/bird-route';
import {LAKE_HORN_ROOM} from '../../world/lake-horn-route';
import {ASHT_WHEEL_ROOM,ASHT_WHEEL_GATE} from '../../world/asht-wheel-route';
import {ashtWheelGateProof,ashtWheelHatch,type WheelNeighbors} from '../../story/expedition-asht-wheel-route';
import {SHEARS_ROOM} from '../../world/shears-route';
import {SATCHEL_ROOM} from '../../world/satchel-route';
import {BROKEN_SPUR_ROOM} from '../../world/expedition-broken-spur';
import {TUGAI_MOOR_ROOM,TUGAI_MOOR_GATE,MOOR_FARE_GATE} from '../../world/moor-route';
import {moorGateProof} from '../../story/expedition-tugai-moor-route';
import {moorFareGateAllowed} from './tugai-moor-fare';
import {TUGAI_COTTON_ROOM,TUGAI_COTTON_GATE} from '../../world/cotton-route';
import {cottonGateProof} from '../../story/expedition-tugai-cotton-route';
import {TUGAI_NET_GATE,TUGAI_NET_ROOM} from '../../world/net-route';
import {SPOOR_ROOM} from '../../world/spoor-route';
import {netGateProof} from '../../story/expedition-tugai-net-route';
import {LAKE_DOOR_GATE,LAKE_DOOR_ROOM,LAKE_DOOR_LAYOUT} from '../../world/lake-door';
import {WATERLINE_ROCK_ROOM} from '../../world/expedition-waterline-rock';
import {STAIRS_ROOM} from '../../world/expedition-home-stairs';
import {lakeDoorGateProof,lakeDoorLinked} from '../../story/expedition-lake-door-route';
import {FANN_PIPE_ROOM} from '../../world/fann-pipe';
import {FANN_SIPHON_ROOM} from '../../world/fann-siphon';
import {pipeGateProof} from '../../story/expedition-fann-pipe-route';
import {FANN_TOOLS_ROOM} from '../../world/fann-tools';
import {FANN_SUMP_ROOM} from '../../world/fann-sump';
import {getRoom} from '../../world/world';
import {toolsGateProof} from '../../story/expedition-fann-tools-route';
import {sumpGateProof} from '../../story/expedition-fann-sump-route';
import {underLampGateProof} from '../../story/expedition-under-lamp-route';
import {underCutGateProof} from '../../story/expedition-under-cut-route';
import { underWavesGateProof } from '../../story/expedition-under-waves-route';
import { retakeGateProof } from '../../story/expedition-retake-route';
import { chalkGateProof } from '../../story/expedition-chalk-route';
import { frameGateProof } from '../../story/expedition-frame-route';
import { lakeHornGateProof } from '../../story/expedition-lake-horn-route';
import { birdGateProof } from '../../story/expedition-bird-route';
import { teaGateProof } from '../../story/expedition-tea-route';
import { hornGateProof } from '../../story/expedition-horn-route';
import { cloudPastureGateProof } from '../../story/expedition-cloud-pasture-route';
import { shearsGateProof } from '../../story/expedition-shears-route';
import { satchelGateProof } from '../../story/expedition-satchel-route';
import { saltStepGateProof } from '../../story/expedition-salt-step-route';
import { woolGateProof } from '../../story/expedition-wool-route';
import { kilnGateProof } from '../../story/expedition-kiln-route';
import { restGateProof } from '../../story/expedition-rest-route';
import { vaultGateProof } from '../../story/expedition-vault-route';
import { lineGateProof } from '../../story/expedition-line-route';
import { dyeGateProof } from '../../story/expedition-dye-route';
import { ashGateProof } from '../../story/expedition-ash-route';
import { clayGateProof } from '../../story/expedition-clay-route';
import { wavesGateProof } from '../../story/expedition-waves-checkpoint';
import { spoorGateProof } from '../../story/expedition-spoor-checkpoint';
import { willowGateProof } from '../../story/expedition-willow-checkpoint';
import { emptyNestGateProof } from '../../story/expedition-tugai-nest-checkpoint';
import { splitShoreGateProof } from '../../story/expedition-split-shore-checkpoint';
import { reedBundlesGateProof } from '../../story/expedition-reed-bundles-checkpoint';
import { opticsShaftGateProof } from '../../story/expedition-optics-shaft-checkpoint';
import { nestLedgeGateProof } from '../../story/expedition-nest-ledge-checkpoint';
import { shepherdVaneGateProof } from '../../story/expedition-shepherd-vane-checkpoint';
import { dryingBrakeGateProof } from '../../story/expedition-drying-brake-checkpoint';
import { flumeGateProof } from '../../story/expedition-flume-pairs';
import { SILL_ARCH_GATE,SILL_GALLERY_GATE,isAuthoredSill } from '../../world/sill-route';
import { isAuthoredFannGallery } from '../../world/fann-gallery';
import { WATERMARK_FLAG,watermarkOpened } from '../../story/expedition-watermark';
import { SHARIF_SHOP_OPEN,sharifShopOpened } from '../../story/expedition-sharif-shop-receipt';
import { isAuthoredSharifArch } from '../../world/sharif-arch-route';
import { isAuthoredSharifShop } from '../../world/sharif-shop-route';
import {ashtFoldKhurshedWon,isAuthoredAshtFold} from '../../world/asht-fold-route';
import {isAuthoredTugaiHeart,tugaiAlbastyWon} from '../../world/tugai-heart-route';
import {isAuthoredTugaiDen,tugaiBoarWon} from '../../world/tugai-den-route';
import {isAuthoredWatchSaddle,WATCH_SADDLE_LAYOUT,watchSaddleReturnReady} from '../../world/watch-saddle-route';
import {TURN_PLATFORM_ROOM} from '../../world/expedition-turn-platform';
import {guidanceLocale} from '../route-guidance';
import {isAuthoredObservatoryBeacon,OBSERVATORY_BACK_GATE,observatoryBackReady} from '../../world/observatory-beacon-route';
import {CAMP_LEDGE_SEAL_FLAG,campLedgeSealOpen,isAuthoredPamirCamp,isPamirCampLedge} from '../../world/pamir-camp-route';
import {GLACIER_LEDGE_GATE,GLACIER_SHRINE_GATE,glacierLedgeReady,glacierShrineReady,isAuthoredGlacier,isGlacierLedgeGateFace} from '../../world/pamir-glacier-route';
import {isPamirRoadDoorFace,PAMIR_ROAD_DOOR_RULE} from '../../world/expedition-pamir-road';
import { BAT_CRYSTAL_GATE, isBatCrystalFace } from '../../world/expedition-bat-hall';
import { isAuthoredWell, restoreWellBowlFlags, WELL_BOWL, wellBowlSolved } from '../../world/well-bowl';
import type { HitKind } from '../entity';
import { RUINS_WELL_REAR } from '../../world/expedition-ruins-well';
import { bronzeAlreadyWon } from '../../world/bronze-route';
import { CAISSON_LATCH, isAuthoredPierCaissons } from '../../world/expedition-pier-caissons';
import { SPILLWAY_LATCH, isAuthoredPierSpillway } from '../../world/expedition-pier-spillway';
import { isAuthoredMillStore } from '../../world/expedition-mill-store';
import { isAuthoredMillSluice,MILL_SLUICE_GATE } from '../../world/expedition-mill-sluice';
import { HISOR_HALL_COUNT,HISOR_HALL_HOLD,HISOR_HALL_LAMPS,HISOR_HALL_OPEN,hisorHallLampCount,isAuthoredHisorHall } from '../../world/expedition-hisor-hall';
import { HISOR_GATE_ALLEY_RULE,hisorSixWon,isLinkedHisorFace } from '../../world/expedition-hisor-gate';
import { isAuthoredTugaiEdge,TUGAI_EDGE_GATE } from '../../world/expedition-tugai-edge';
import { isAuthoredReedSea } from '../../world/expedition-reed-sea';
import { isSurveyCampRule,surveyCampPasses } from '../../world/survey-camp-seam';
import { isAuthoredPostBasket } from '../../world/expedition-post-basket';
import { PAMIR_SCREE_GATE,isAuthoredPamirScree,pamirScreeUnlocked } from '../../world/expedition-pamir-scree';
import { isAuthoredPamirChasm, PAMIR_CHASM_PEAK_GATE, pamirChasmPeakUnlocked } from '../../world/expedition-pamir-chasm';
import { isAuthoredPamirPeak,pamirLeopardWon } from '../../world/expedition-pamir-peak';
import { isAuthoredObservatory,OBSERVATORY_PEAK_GATE } from '../../world/expedition-observatory';
import { isAuthoredReliefLedge,RELIEF_LEDGE_GATE } from '../../world/expedition-relief-ledge';
import { HOOK_SHRINE_GATE, hookShrineUnlocked, isAuthoredHookShrine } from '../../world/expedition-hook-shrine';
import { isAuthoredWindLedge } from '../../world/expedition-wind-ledge';
import { isWatchGullyRule, watchGullyPasses } from '../../world/watch-gully-seam';
import { isAuthoredTurnPlatform } from '../../world/expedition-turn-platform';
import { isAuthoredSnowBowl } from '../../world/expedition-snow-bowl';
import { isAuthoredWatchRear,WATCH_REAR_ROOM } from '../../world/expedition-watch-rear';
import { isAuthoredWindWhistle } from '../../world/expedition-wind-whistle';
import { isAuthoredFabricSail } from '../../world/expedition-fabric-sail';
import { isAuthoredStoneShelter, shelterSailUnlocked, STONE_SHELTER_SAIL_GATE } from '../../world/expedition-stone-shelter';
import { phasedCurrent } from '../swim-current';
import { bellReady, diveMachine } from '../../gfx/submerged';
import { lakeControl, lampAligned } from '../../gfx/expedition-lake';
import { safetySwitch } from '../../gfx/city-hardware';
import { lineTerminal } from '../../gfx/line-terminal';
/** Механизмы мира: мигающие вывески, ворота, светильники-замки, рычаги, течение, камнепад, платформы. */
import { addressExchange, addressRoute, local } from '../../story/lost-address';
import { FANN_ECHO_FLAG } from '../../world/fann-echo';
import { fannPassageRoom, hasFannPassage } from '../../world/fann-well';
import { atlas, expedition } from '../../world/expedition-mode';
import { TEMPLE_LAMP, templeLampOpened, templeLampSolved } from '../../story/expedition-temple';
import { namesCopy } from '../../story/expedition-names';
import { isAuthoredNames, namesMissing, publicNames, SOGD_NAMES, SOGD_WITNESSES } from '../../world/sogd-names';
import { SOGD_PUBLIC } from '../../world/sogd-evacuation';
import { cryptLampToast } from '../../story/expedition-crypt';
import { CRYPT, cryptLampCount, cryptLampsSolved, isCryptLampKey } from '../../world/crypt-lamps';
import { DialogModal } from '../../ui/dialog';
import { TILE } from '../../config';
import { T } from '../../engine/tilemap';
import { drawSprite } from '../../gfx/atlas';
import { drawStoryProp } from '../../gfx/story-props';
import { platformVariant, platformTile } from '../../gfx/platform-art';
import { mix, rgba } from '../../gfx/canvas';
import { drawText, textWidth } from '../../gfx/font';
import { drawFittedNeonFace, neonFit } from '../../gfx/expedition-neon-fit';
import { PK } from '../../gfx/particles';
import { fillKeys } from '../../engine/input';
import { sound } from '../../audio/sound';
import type { Solid } from '../../engine/tilemap';
import { Entity } from '../entity';
import type { Play } from '../play';
import { FallingRock } from './items';
import { markLabel, promptLabel } from '../../ui/labels';
import { secretsFound } from '../completion';
import { amuletOn } from '../amulets';
import { FANN_DRAIN_LATCH } from '../../world/fann-drain';
import { siphonGateRoom, siphonUnlocked, FANN_SIPHON_GATE } from '../../world/fann-siphon';
import { isAuthoredFannBellows } from '../../world/fann-bellows';
import { isAuthoredFannSaltLift } from '../../world/fann-salt-lift';
import { isAuthoredFannBucket } from '../../world/fann-bucket';

function addSolid(p: Play, x: number, y: number, w: number, h: number, oneWay: boolean): Solid {
  const s: Solid = { x, y, w, h, active: true, oneWay, dx: 0, dy: 0 };
  p.map.solids.push(s);
  return s;
}

/** Неоновая вывеска: периодически гаснет. Пока горит — на ней можно стоять. */
export class NeonSign extends Entity {
  solid: Solid;
  on = true;
  constructor(
    p: Play,
    tx: number,
    ty: number,
    tw: number,
    readonly word: string,
    readonly color: string,
    readonly period: number,
    readonly offset: number,
    readonly always: boolean,
  ) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = tw * TILE;
    this.h = 14;
    this.solid = addSolid(p, this.x, this.y, this.w, 6, true);
  }
  phase(): number {
    return (this.t + this.offset) % this.period;
  }
  override update(p: Play): void {
    if (this.always) return;
    const ph = this.phase();
    const onTime = this.period * 0.62;
    const was = this.on;
    this.on = ph < onTime;
    this.solid.active = this.on;
    if (was !== this.on) {
      sound.sfx(this.on ? 'neon_on' : 'neon_off', 1, 0.4);
      if (!this.on) for (let i = 0; i < 6; i++) p.parts.spawn(this.x + p.rng.range(0, this.w), this.y + 4, p.rng.range(-0.5, 0.5), p.rng.range(0, 1), 20, this.color, 1, 0.1, PK.GLOW);
    }
  }
  /** Мигание-предупреждение перед отключением. */
  flicker(): boolean {
    if (this.always) return false;
    const ph = this.phase();
    const onTime = this.period * 0.62;
    return ph > onTime - 40 && ph < onTime && Math.floor(ph / 4) % 2 === 0;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const lit = this.on && !this.flicker();
    const fit=expedition ? neonFit(_p.def,this.x/TILE,this.y/TILE,this.w/TILE,this.word) : undefined;
    if (drawFittedNeonFace(ctx,fit,x,y,this.w,this.word,this.color,lit)) return;
    // каркас
    ctx.fillStyle = '#0a0618';
    ctx.fillRect(x, y, this.w, this.h);
    ctx.fillStyle = '#3a2a5e';
    ctx.fillRect(x, y, this.w, 1);
    ctx.fillRect(x, y + this.h - 1, this.w, 1);
    ctx.fillRect(x + 4, y + this.h, 1, 6);
    ctx.fillRect(x + this.w - 5, y + this.h, 1, 6);
    const col = lit ? this.color : '#2a1e3a';
    ctx.fillStyle = col;
    ctx.fillRect(x + 1, y + 1, this.w - 2, 1);
    const tw = textWidth(this.word);
    drawText(ctx, this.word, x + this.w / 2, y + 2, { align: 'center', color: lit ? '#ffffff' : '#3a2e4a', shadow: null });
    if (lit && tw < this.w) {
      ctx.fillStyle = rgba(this.color, 0.5);
      ctx.fillRect(x + 1, y + this.h - 2, this.w - 2, 1);
    }
  }
  override lights(p: Play): void {
    if (expedition && neonFit(p.def,this.x/TILE,this.y/TILE,this.w/TILE,this.word)==='alleyPlaque') return;
    if (this.on && !this.flicker()) p.lightLayer.add(this.cx, this.cy, Math.max(40, this.w * 0.8), this.color, 0.55, 0.05);
  }
}

/** Ворота: твёрдые, пока не выставлен флаг. */
function chimeNeighbors():ChimeNeighbors{
  return {chime:getRoom(LAKE_CHIME_ROOM),bird:getRoom(BIRD_ROOM),horn:getRoom(LAKE_HORN_ROOM),crown:undefined,threads:undefined,hornNeighbors:{}};
}
function ashtWheelNeighbors():WheelNeighbors{
  return {wheel:getRoom(ASHT_WHEEL_ROOM),shears:getRoom(SHEARS_ROOM),spur:getRoom(BROKEN_SPUR_ROOM),satchel:getRoom(SATCHEL_ROOM)};
}
export type GateStyle = 'bars' | 'stone' | 'light' | 'shutter';

export function gateOpen(p: Play, flag: string, at?:readonly [number,number]): boolean {
  if(flag===TUGAI_CITY_RETURN_GATE)return expedition&&!atlas&&!p.rush&&!!p.def&&
    tugaiCityGateProof(p.def,getRoom(p.def.id==='c_underpass'?'t_edge':'c_underpass'),p.save,at);
  if(expedition&&!atlas&&p.def){
    if(!p.rush){
      if(flag===RIM_COURT_CACHE_GATE&&(p.def.id==='rim_court_road'||p.def.id===RIM_COURT_CACHE_ROOM)){if(!at&&p.def.id===RIM_COURT_CACHE_ROOM&&!courtCacheDiscovered(p.save))return false;const proof=courtCacheGateProof(p.def,p.save,at,getRoom(RIM_COURT_CACHE_ROOM),getRoom('rim_court_road'),p.courtCacheReturnArrival,p.courtCacheSeam?.gateReady);return proof===true;}
      if(flag===RIM_COURT_END_GATE){const proof=courtEndGateProof(p.def,p.save,at,getRoom(RIM_COURT_END_ROOM),getRoom('rim_court_road'),p.courtEndReturnArrival);if(proof!==undefined)return proof;}
      if(flag===RIM_COURT_ROAD_GATE){const proof=courtRoadGateProof(p.def,p.save,at,getRoom(RIM_COURT_ROAD_ROOM),getRoom('h_watch_change'),p.courtRoadReturnArrival);if(proof!==undefined)return proof;}
      if(flag===RIM_WIND_CACHE_GATE&&(p.def.id===RIM_WIND_ROAD_ROOM||p.def.id===RIM_WIND_CACHE_ROOM)){if(!at&&p.def.id===RIM_WIND_CACHE_ROOM&&!windCacheDiscovered(p.save))return false;const proof=windCacheGateProof(p.def,p.save,at,getRoom(RIM_WIND_CACHE_ROOM),getRoom(RIM_WIND_ROAD_ROOM),p.windCacheReturnArrival,p.windCacheSeam?.gateReady);if(proof!==undefined)return proof;}
      if(flag===RIM_WIND_END_GATE){const proof=windEndGateProof(p.def,p.save,at,getRoom(RIM_WIND_END_ROOM),getRoom(RIM_WIND_ROAD_ROOM),p.windEndReturnArrival);if(proof!==undefined)return proof;}
      if(flag===RIM_WIND_ROAD_GATE){const proof=windRoadGateProof(p.def,p.save,at,getRoom(RIM_WIND_ROAD_ROOM),getRoom('p_track_07'),p.windRoadReturnArrival);if(proof!==undefined)return proof;}
      if(flag===RIM_KILN_CACHE_GATE){
        if(!at&&p.def.id===RIM_KILN_CACHE_ROOM)return kilnCacheLinked(p.def,getRoom(RIM_KILN_ROAD_ROOM))&&kilnCacheDiscovered(p.save);
        const face=kilnCacheGateFace(p.def,at??[0,6],getRoom(RIM_KILN_CACHE_ROOM));if(face!==undefined)return face&&(p.kilnCacheReturnArrival||kilnRoadAllows(p.save));
      }
      if(flag===RIM_KILN_END_GATE){const v=kilnEndGateProof(p.def,p.save,at,getRoom(RIM_KILN_END_ROOM),getRoom(RIM_KILN_ROAD_ROOM),p.kilnEndReturnArrival);if(v!==undefined)return v;}
      if(flag===RIM_SHIFT_CACHE_GATE){const v=shiftCacheGateProof(p.def,p.save,at,getRoom(RIM_SHIFT_CACHE_ROOM),getRoom(RIM_SHIFT_ROAD_ROOM),p.shiftCacheReturnArrival,p.shiftCacheSeam?.gateReady);if(v!==undefined||p.def.id===RIM_SHIFT_ROAD_ROOM||p.def.id===RIM_SHIFT_CACHE_ROOM)return v===true;}
      if(flag===RIM_SHIFT_END_GATE){const v=shiftEndGateProof(p.def,p.save,at,getRoom(RIM_SHIFT_END_ROOM),getRoom(RIM_SHIFT_ROAD_ROOM),p.shiftEndReturnArrival);if(v!==undefined)return v;}
      if(flag===RIM_SHIFT_ROAD_GATE){const v=shiftRoadGateProof(p.def,p.save,at,getRoom(RIM_SHIFT_ROAD_ROOM),getRoom('k_tools'),p.shiftRoadReturnArrival);if(v!==undefined)return v;}
      if(flag===RIM_KILN_ROAD_GATE){const v=kilnRoadGateProof(p.def,p.save,at,getRoom(RIM_KILN_ROAD_ROOM),getRoom(KILN_ROOM),p.kilnRoadReturnArrival);if(v!==undefined)return v;}
      if(flag===RIM_MIRROR_CACHE_GATE){
        if(!at&&p.def.id===RIM_MIRROR_CACHE_ROOM)return mirrorCacheLinked(p.def,getRoom(RIM_MIRROR_ROAD_ROOM))&&mirrorCacheDiscovered(p.save);
        const face=mirrorCacheGateFace(p.def,at??[0,6],getRoom(RIM_MIRROR_CACHE_ROOM));if(face!==undefined)return face&&(p.mirrorCacheReturnArrival||mirrorRoadAllows(p.save));
      }
      if(flag===RIM_MIRROR_END_GATE){const v=mirrorEndGateProof(p.def,p.save,at,getRoom(RIM_MIRROR_END_ROOM),getRoom(RIM_MIRROR_ROAD_ROOM),p.mirrorEndReturnArrival);if(v!==undefined)return v;}
      if(flag===RIM_RIVER_END_GATE&&(p.def.id===RIM_RIVER_ROAD_ROOM||p.def.id===RIM_RIVER_END_ROOM))return riverEndGateProof(p.def,p.save,at,getRoom(RIM_RIVER_END_ROOM),getRoom(RIM_RIVER_ROAD_ROOM),p.riverEndReturnArrival)===true;
      if(flag===RIM_RIVER_CACHE_GATE){if(!at&&p.def.id===RIM_RIVER_CACHE_ROOM&&!riverCacheDiscovered(p.save))return false;const v=riverCacheGateProof(p.def,p.save,at,getRoom(RIM_RIVER_CACHE_ROOM),getRoom(RIM_RIVER_ROAD_ROOM),p.riverCacheReturnArrival,p.riverCacheSeam?.gateReady);if(v!==undefined)return v;}
      if(flag===RIM_NEON_CACHE_GATE)return neonCacheGateProof(p.def,p.save,at,getRoom(RIM_NEON_CACHE_ROOM),getRoom(RIM_NEON_ROAD_ROOM),p.neonCacheInbound,p.neonCacheSeam?.gateReady)===true;
      if(flag===RIM_NEON_END_GATE&&(p.def.id===RIM_NEON_ROAD_ROOM||p.def.id===RIM_NEON_END_ROOM))return neonEndGateProof(p.def,p.save,at,getRoom(RIM_NEON_END_ROOM),getRoom(RIM_NEON_ROAD_ROOM),p.neonEndReturnArrival,p.neonEndPreviewApproach)===true;
      if(flag===RIM_NEON_ROAD_GATE)return neonRoadGateProof(p.def,p.save,at,getRoom(RIM_NEON_ROAD_ROOM),getRoom('c_last_call'),p.neonRoadReturnArrival)===true;
      if(flag===RIM_ECHO_CACHE_GATE||flag===RIM_ECHO_CACHE_INNER_GATE)return echoCacheGateProof(p.def,p.save,flag,at,getRoom(RIM_ECHO_CACHE_ROOM),getRoom(RIM_ECHO_ROAD_ROOM),p.echoCacheInbound,p.echoCacheSeam?.gateReady,p.echoCacheTrial?.gateReady)===true;
      if(flag===RIM_ECHO_END_GATE&&(p.def.id==='rim_echo_road'||p.def.id===RIM_ECHO_END_ROOM))return echoEndGateProof(p.def,p.save,at,getRoom(RIM_ECHO_END_ROOM),getRoom('rim_echo_road'),p.echoEndReturnArrival,p.echoEndPreviewApproach)===true;
      if(flag===RIM_ECHO_ROAD_GATE&&(p.def.id==='x_cut'||p.def.id===RIM_ECHO_ROAD_ROOM))return echoRoadGateProof(p.def,p.save,at,getRoom(RIM_ECHO_ROAD_ROOM),getRoom('x_cut'),p.echoRoadReturnArrival)===true;
      if(flag===RIM_CLOUD_END_GATE&&(p.def.id===RIM_CLOUD_ROAD_ROOM||p.def.id===RIM_CLOUD_END_ROOM))return cloudEndGateProof(p.def,p.save,at,getRoom(RIM_CLOUD_END_ROOM),getRoom(RIM_CLOUD_ROAD_ROOM),p.cloudEndReturnArrival)===true;
      if(flag===RIM_CLOUD_CACHE_GATE){const v=cloudCacheGateProof(p.def,p.save,at,getRoom(RIM_CLOUD_CACHE_ROOM),getRoom(RIM_CLOUD_ROAD_ROOM),p.cloudCacheInbound,p.cloudCacheSeam?.gateReady);if(v!==undefined)return v;if(at&&(p.def.id===RIM_CLOUD_ROAD_ROOM||p.def.id===RIM_CLOUD_CACHE_ROOM))return false;}
      if(flag===RIM_CLOUD_ROAD_GATE){const v=cloudRoadGateProof(p.def,p.save,at,getRoom(RIM_CLOUD_ROAD_ROOM),getRoom('a_cloud'),p.cloudRoadReturnArrival);if(v!==undefined)return v;}
      if(flag===RIM_RIVER_ROAD_GATE){const v=riverRoadGateProof(p.def,p.save,at,getRoom(RIM_RIVER_ROAD_ROOM),getRoom(TUGAI_MOOR_ROOM),p.riverRoadReturnArrival);if(v!==undefined)return v;}
      if(flag===RIM_MIRROR_ROAD_GATE){const v=mirrorRoadGateProof(p.def,p.save,at,getRoom(RIM_MIRROR_ROAD_ROOM),getRoom(LAKE_CHIME_ROOM),p.mirrorRoadReturnArrival);if(v!==undefined)return v;}
      if(flag===RIM_RIDGE_CACHE_GATE){
        if(!at&&p.def.id===RIM_RIDGE_CACHE_ROOM)return ridgeCacheLinked(p.def,getRoom(RIM_RIDGE_ROOM))&&ridgeCacheDiscovered(p.save);
        const face=ridgeCacheGateFace(p.def,at??[30,6],getRoom(RIM_RIDGE_CACHE_ROOM));
        if(face!==undefined)return face&&(p.ridgeCacheReturnArrival||ridgeAllows(p.save)&&!!p.ridgeCacheSeam?.gateReady);
      }
      if(flag===RIM_RIDGE_END_GATE){const end=ridgeEndGateProof(p.def,p.save,at,getRoom(RIM_RIDGE_END_ROOM),getRoom(RIM_RIDGE_ROOM),p.ridgeEndReturnArrival);if(end!==undefined)return end;}
      if(flag===RIM_RIDGE_GATE){const ridge=ridgeGateProof(p.def,p.save,at,getRoom(RIM_RIDGE_ROOM),getRoom(AVALANCHE_RIBS_ROOM),p.ridgeReturnArrival);if(ridge!==undefined)return ridge;}
      if(flag===FANN_PAPER_ENTRY_GATE||flag===FANN_PAPER_EXIT_GATE)return paperGateProof(p.def,flag,p.save,at,getRoom(FANN_PAPER_ROOM),getRoom('k_entry'),getRoom('h_open_ledger'))===true;
      if(flag===TUGAI_WHISPER_ENTRY_GATE||flag===TUGAI_WHISPER_EXIT_GATE||flag===TUGAI_WHISPER_CAMP_GATE){const whisper=whisperGateProof(p.def,flag,p.save,at,getRoom(TUGAI_WHISPER_ROOM),getRoom('t_reeds'),getRoom('t_swamp'),getRoom('t_camp'));if(whisper!==undefined)return whisper;}
      if(flag===PAMIR_MAILBAG_ENTRY_GATE||flag===PAMIR_MAILBAG_EXIT_GATE){const mailbag=mailbagGateProof(p.def,flag,p.save,at,getRoom(PAMIR_MAILBAG_ROOM),getRoom('p_watch_board'),getRoom('p_scree'));if(mailbag!==undefined)return mailbag;}
      if(flag===PAMIR_COPPER_ENTRY_GATE||flag===PAMIR_COPPER_EXIT_GATE){const copper=copperGateProof(p.def,flag,p.save,at,getRoom(PAMIR_COPPER_ROOM),getRoom('p_star_shutter'),getRoom('p_return_vane'));if(copper!==undefined)return copper;}
      if(flag===UNDER_NEGATIVE_ENTRY_GATE||flag===UNDER_NEGATIVE_EXIT_GATE)return negativeGateProof(p.def,flag,p.save,at,getRoom(UNDER_NEGATIVE_ROOM),getRoom('k_fann_air'),getRoom('x_frame'))===true;
      if(flag===FANN_GLASS_ENTRY_GATE||flag===FANN_GLASS_EXIT_GATE){
        const glass=glassGateProof(p.def,flag,p.save,at,getRoom(FANN_GLASS_ROOM),getRoom('k_pool'),getRoom('k_glow'));
        if(glass!==undefined)return glass;
      }
      if(flag===RUINS_COIN_ENTRY_GATE||flag===RUINS_COIN_EXIT_GATE)return coinGateProof(p.def,flag,p.save,at,getRoom(RUINS_COIN_ROOM),getRoom('r_measure_pivot'),getRoom('k_scale'))===true;
      if(flag===RUINS_PALM_ENTRY_GATE||flag===RUINS_PALM_EXIT_GATE){
        const palm=palmGateProof(p.def,flag,p.save,at,getRoom(RUINS_PALM_ROOM),getRoom('r_shrine'),getRoom('r_frescoes'));
        if(palm!==undefined)return palm;
      }
      if(flag===ASHT_CLOSET_ENTRY_GATE||flag===ASHT_CLOSET_EXIT_GATE)return closetGateProof(p.def,flag,p.save,at,getRoom(ASHT_CLOSET_ROOM),getRoom(STAIRS_ROOM),getRoom('a_salt'))===true;
      if(flag===VARZOB_LINEN_ENTRY_GATE||flag===VARZOB_LINEN_EXIT_GATE)return linenGateProof(p.def,flag,p.save,at,getRoom(VARZOB_LINEN_ROOM),getRoom(MILL_DRYING_ROOM),getRoom(MILL_ROOF_ROOM))===true;
      if(flag===PAMIR_ROPE_GATE)return ropeTrailGateProof(p.def,p.save,at,getRoom(PAMIR_ROPE_ROOM),getRoom(PAMIR_TRACK10_ROOM),getRoom(PAMIR_TRACK_ROOM));
      if(flag===PAMIR_TRACK_GATE){
        const ten=trackTenGateProof(p.def,flag,p.save,at,getRoom(PAMIR_TRACK09_ROOM),getRoom(PAMIR_TRACK10_ROOM));
        if(ten!==undefined)return ten;
        const nine=trackNineGateProof(p.def,flag,p.save,at,getRoom(PAMIR_TRACK08_ROOM),getRoom(PAMIR_TRACK09_ROOM));
        if(nine!==undefined)return nine;
        const eight=trackEightGateProof(p.def,flag,p.save,at,getRoom(PAMIR_TRACK07_ROOM),getRoom(PAMIR_TRACK08_ROOM));
        if(eight!==undefined)return eight;
        const seven=trackSevenGateProof(p.def,flag,p.save,at,getRoom(PAMIR_TRACK06_ROOM),getRoom(PAMIR_TRACK07_ROOM));
        if(seven!==undefined)return seven;
        const six=trackSixGateProof(p.def,flag,p.save,at,getRoom(PAMIR_TRACK05_ROOM),getRoom(PAMIR_TRACK06_ROOM));
        if(six!==undefined)return six;
        const five=trackFiveGateProof(p.def,flag,p.save,at,getRoom(PAMIR_TRACK04_ROOM),getRoom(PAMIR_TRACK05_ROOM));
        if(five!==undefined)return five;
        const four=trackFourGateProof(p.def,flag,p.save,at,getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM));
        if(four!==undefined)return four;
        const three=trackThreeGateProof(p.def,flag,p.save,at,getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM));
        if(three!==undefined)return three;
        const two=trackTwoGateProof(p.def,flag,p.save,at,getRoom(PAMIR_TRACK_ROOM),getRoom(PAMIR_TRACK02_ROOM));
        if(two!==undefined)return two;
        const track=trackGateProof(p.def,flag,p.save,at,getRoom(WATCH_REAR_ROOM),getRoom(PAMIR_TRACK_ROOM));
        if(track!==undefined)return track;
      }
      if(flag===LAKE_CHIME_GATE){
        const chime=lakeChimeGateProof(p.def,flag,p.save,at,chimeNeighbors());
        if(chime!==undefined)return chime;
      }
      if(flag===ASHT_WHEEL_GATE){
        const wheel=ashtWheelGateProof(p.def,flag,p.save,at,ashtWheelNeighbors());
        if(wheel!==undefined)return wheel;
      }
      if(flag===MOOR_FARE_GATE)return moorFareGateAllowed(p,at);
      if(flag===TUGAI_MOOR_GATE){
        const moor=moorGateProof(p.def,flag,p.save,at,getRoom(TUGAI_MOOR_ROOM),getRoom(TUGAI_COTTON_ROOM));
        if(moor!==undefined)return moor;
      }
      if(flag===TUGAI_COTTON_GATE){
        const cotton=cottonGateProof(p.def,flag,p.save,at,getRoom(TUGAI_COTTON_ROOM),getRoom(TUGAI_NET_ROOM));
        if(cotton!==undefined)return cotton;
      }
      if(flag===TUGAI_NET_GATE){
        const net=netGateProof(p.def,flag,p.save,at,getRoom(TUGAI_NET_ROOM),getRoom(SPOOR_ROOM));
        if(net!==undefined)return net;
      }
      if(flag===LAKE_DOOR_GATE){
        const door=lakeDoorGateProof(p.def,flag,p.save,at,{door:getRoom(LAKE_DOOR_ROOM),rock:getRoom(WATERLINE_ROCK_ROOM),stairs:getRoom(STAIRS_ROOM)});
        if(door!==undefined)return door;
      }
      if(p.def.id===FANN_PIPE_ROOM||p.def.id===FANN_TOOLS_ROOM||p.def.id===FANN_SIPHON_ROOM){
        const pipe=pipeGateProof(p.def,flag,p.save,at,{pipe:getRoom(FANN_PIPE_ROOM),tools:getRoom(FANN_TOOLS_ROOM),siphon:getRoom(FANN_SIPHON_ROOM)});
        if(pipe!==undefined)return pipe;
      }
      const tools=toolsGateProof(p.def,flag,p.save,at,p.def.id===FANN_TOOLS_ROOM?getRoom(FANN_SUMP_ROOM):p.def.id===FANN_SUMP_ROOM?getRoom(FANN_TOOLS_ROOM):undefined);
      if(tools!==undefined)return tools;
      const sump=sumpGateProof(p.def,flag,p.save,at);
      if(sump!==undefined)return sump;
      const flume=flumeGateProof(p.def,flag,p.save);
      if(flume!==undefined)return flume;
      const brake=dryingBrakeGateProof(p.def,flag,p.save);
      if(brake!==undefined)return brake;
      const vane=shepherdVaneGateProof(p.def,flag,p.save);
      if(vane!==undefined)return vane;
      const low=nestLedgeGateProof(p.def,flag,p.save);
      if(low!==undefined)return low;
      const lens=opticsShaftGateProof(p.def,flag,p.save);
      if(lens!==undefined)return lens;
      const underLamp=underLampGateProof(p.def,flag,p.save,at);
      if(underLamp!==undefined)return underLamp;
      const underCut=underCutGateProof(p.def,flag,p.save,at);
      if(underCut!==undefined)return underCut;
      const underWaves=underWavesGateProof(p.def,flag,p.save,at);
      if(underWaves!==undefined)return underWaves;
      const retake=retakeGateProof(p.def,flag,p.save,at);
      if(retake!==undefined)return retake;
      const chalk=chalkGateProof(p.def,flag,p.save,at);
      if(chalk!==undefined)return chalk;
      const frame=frameGateProof(p.def,flag,p.save,at);
      if(frame!==undefined)return frame;
      const lakeHorn=lakeHornGateProof(p.def,flag,p.save,at);
      if(lakeHorn!==undefined)return lakeHorn;
      const bird=birdGateProof(p.def,flag,p.save,at);
      if(bird!==undefined)return bird;
      const tea=teaGateProof(p.def,flag,p.save,at);
      if(tea!==undefined)return tea;
      const horn=hornGateProof(p.def,flag,p.save,at);
      if(horn!==undefined)return horn;
      const cloudPasture=cloudPastureGateProof(p.def,flag,p.save,at);
      if(cloudPasture!==undefined)return cloudPasture;
      const shears=shearsGateProof(p.def,flag,p.save,at);
      if(shears!==undefined)return shears;
      const satchel=satchelGateProof(p.def,flag,p.save,at);
      if(satchel!==undefined)return satchel;
      const saltStep=saltStepGateProof(p.def,flag,p.save,at);
      if(saltStep!==undefined)return saltStep;
      const wool=woolGateProof(p.def,flag,p.save,at);
      if(wool!==undefined)return wool;
      const kiln=kilnGateProof(p.def,flag,p.save,at);
      if(kiln!==undefined)return kiln;
      const rest=restGateProof(p.def,flag,p.save);
      if(rest!==undefined)return rest;
      const vault=vaultGateProof(p.def,flag,p.save,at);
      if(vault!==undefined)return vault;
      const line=lineGateProof(p.def,flag,p.save);
      if(line!==undefined)return line;
      const dye=dyeGateProof(p.def,flag,p.save);
      if(dye!==undefined)return dye;
      const ash=ashGateProof(p.def,flag,p.save);
      if(ash!==undefined)return ash;
      const clay=clayGateProof(p.def,flag,p.save);
      if(clay!==undefined)return clay;
      const waves=wavesGateProof(p.def,flag,p.save);
      if(waves!==undefined)return waves;
      const spoor=spoorGateProof(p.def,flag,p.save);
      if(spoor!==undefined)return spoor;
      const willow=willowGateProof(p.def,flag,p.save);
      if(willow!==undefined)return willow;
      const emptyNest=emptyNestGateProof(p.def,flag,p.save);
      if(emptyNest!==undefined)return emptyNest;
      const split=splitShoreGateProof(p.def,flag,p.save);
      if(split!==undefined)return split;
      const reed=reedBundlesGateProof(p.def,flag,p.save);
      if(reed!==undefined)return reed;
    }
    if(!p.rush){
      const sill=isAuthoredSill(p.def);
      if(flag===SILL_ARCH_GATE&&(sill||isAuthoredSharifArch(p.def)))return p.has('double')&&p.has('dash');
      if(flag===SILL_GALLERY_GATE&&(sill||isAuthoredFannGallery(p.def)))return p.has('light')&&p.has('double');
      if(flag===WATERMARK_FLAG&&sill)return watermarkOpened(p.save.flags);
    }
    if(!p.rush&&(flag===SHARIF_SHOP_OPEN||flag==='ab:double')&&
        (isAuthoredSharifArch(p.def)||isAuthoredSharifShop(p.def)))
      return flag===SHARIF_SHOP_OPEN?sharifShopOpened(p.save.flags):p.has('double');
    if(flag===OBSERVATORY_BACK_GATE&&(isAuthoredObservatoryBeacon(p.def)||isAuthoredWatchRear(p.def)))
      return observatoryBackReady(p.save);
    if(flag===CAMP_LEDGE_SEAL_FLAG&&isPamirCampLedge(p.def))return !p.rush&&campLedgeSealOpen(p.save);
    if(flag===GLACIER_LEDGE_GATE&&isGlacierLedgeGateFace(p.def))return glacierLedgeReady(p.save,p.has('hook'));
    if(flag===GLACIER_SHRINE_GATE&&isAuthoredGlacier(p.def))return glacierShrineReady(p.save);
  }
  if (flag===RUINS_WELL_REAR && expedition && !atlas && p.def?.id==='r_boss' && p.def.w===8)
    return bronzeAlreadyWon(p.save.flags,p.save.bosses);
  if(flag===BAT_CRYSTAL_GATE&&expedition&&!atlas&&p.def&&isBatCrystalFace(p.def))
    return p.has('double')&&(p.save.flags[FANN_ECHO_FLAG]??0)>0;
  if(flag===PAMIR_ROAD_DOOR_RULE&&expedition&&!atlas&&p.def&&isPamirRoadDoorFace(p.def))return p.has('double');
  if(flag===HISOR_GATE_ALLEY_RULE&&expedition&&!atlas&&isLinkedHisorFace(p.def))
    return hisorSixWon(p.save.flags,p.save.bosses);
  if(isSurveyCampRule(flag))return expedition&&!atlas&&surveyCampPasses(flag,key=>(p.save.flags[key]??0)>0);
  if(isWatchGullyRule(flag))return expedition&&!atlas&&watchGullyPasses(flag,key=>(p.save.flags[key]??0)>0);
  if (flag === 'ab:dash') return p.has('dash');
  if (flag === 'ab:pogo') return p.has('pogo');
  if (flag === 'ab:wall') return p.has('wall');
  if (flag === 'ab:swim') return p.has('swim');
  if (flag===TUGAI_EDGE_GATE&&expedition&&!atlas&&p.def&&
      (isAuthoredReedSea(p.def)||isAuthoredTugaiEdge(p.def)||
        (flag===MILL_SLUICE_GATE&&(isAuthoredMillStore(p.def)||isAuthoredMillSluice(p.def))))) return p.has('double');
  if (flag === RELIEF_LEDGE_GATE && expedition && !atlas && p.def &&
      (isAuthoredHookShrine(p.def) || isAuthoredReliefLedge(p.def))) return p.has('hook');
  // An authentically opened public ledger need not earn its archived
  // papers again. This exception belongs only to the inner Hall grille.
  if (flag === SOGD_WITNESSES && expedition && !atlas && p.def && isAuthoredNames(p.def) && publicNames(p.save.flags)) return true;
  if (flag === FANN_ECHO_FLAG && expedition && !atlas && p.def && fannPassageRoom(p.def))
    return hasFannPassage(p.save.flags, p.save.bosses);
  if (flag === FANN_SIPHON_GATE && expedition && !atlas && p.def && (siphonGateRoom(p.def) || isAuthoredFannBellows(p.def) || isAuthoredFannBucket(p.def) || isAuthoredFannSaltLift(p.def))) return siphonUnlocked(p.save);
  if (flag === STONE_SHELTER_SAIL_GATE && expedition && !atlas && p.def &&
      (isAuthoredStoneShelter(p.def) || isAuthoredFabricSail(p.def) || isAuthoredWindWhistle(p.def) || isAuthoredSnowBowl(p.def) || isAuthoredWatchRear(p.def) || isAuthoredTurnPlatform(p.def))) return shelterSailUnlocked(p.save);
  if (flag === HOOK_SHRINE_GATE && expedition && !atlas && p.def &&
      (isAuthoredWindLedge(p.def) || isAuthoredHookShrine(p.def))) return hookShrineUnlocked(p.save);
  if (flag === PAMIR_CHASM_PEAK_GATE && expedition && !atlas && p.def &&
      (isAuthoredPamirChasm(p.def) || isAuthoredPamirPeak(p.def)||isAuthoredPamirCamp(p.def))) return pamirChasmPeakUnlocked(p.save);
  if(flag===PAMIR_SCREE_GATE&&expedition&&!atlas&&p.def&&
      (isAuthoredTurnPlatform(p.def)||isAuthoredPamirScree(p.def)||isAuthoredPostBasket(p.def)))return pamirScreeUnlocked(p.save);
  if(flag===OBSERVATORY_PEAK_GATE&&expedition&&!atlas&&p.def&&
      (isAuthoredPamirPeak(p.def)||isAuthoredObservatory(p.def)||isAuthoredPamirCamp(p.def)))return pamirLeopardWon(p.save);
  if(flag===DARK_MEMORY_GATE&&expedition&&!atlas&&!p.rush&&p.def&&isAuthoredFannDark(p.def)){
    const [x,y]=DARK_MEMORY.gate;
    return darkMemoryMounted(p.def)&&(!at||at[0]===x&&at[1]===y)&&!p.lockedDoors&&darkWon(p.save.flags,p.save.bosses);
  }
  if(flag==='all:boss:albasty'&&expedition&&!atlas&&!p.rush&&isAuthoredTugaiHeart(p.def))return tugaiAlbastyWon(p.save);
  if(flag==='all:boss:khurshed'&&expedition&&!atlas&&!p.rush&&p.def&&isAuthoredAshtFold(p.def))return ashtFoldKhurshedWon(p.save);
  if(flag==='all:boss:boar'&&expedition&&!atlas&&!p.rush&&isAuthoredTugaiDen(p.def))return tugaiBoarWon(p.save);
  if (flag.startsWith('all:')) return flag.slice(4).split(',').every(f => {
    const key = f.trim();
    return key.startsWith('ab:') ? gateOpen(p,key) : (p.save.flags[key] ?? 0) > 0;
  });
  if (flag.startsWith('boss:')) return !p.lockedDoors;
  return (p.save.flags[flag] ?? 0) > 0;
}

export class Gate extends Entity {
  solid: Solid;
  open = 0;
  constructor(
    p: Play,
    tx: number,
    ty: number,
    th: number,
    readonly flag: string,
    readonly style: GateStyle,
    tw = 1,
  ) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = tw * TILE;
    this.h = th * TILE;
    this.solid = addSolid(p, this.x, this.y, this.w, this.h, false);
    if (this.isOpen(p)) {
      this.open = 1;
      this.solid.active = false;
    }
  }
  isOpen(p: Play): boolean {
    return gateOpen(p, this.flag, [this.x/TILE,this.y/TILE]);
  }
  override update(p: Play): void {
    const want = this.isOpen(p) ? 1 : 0;
    const cacheFace=this.flag===RIM_RIDGE_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&ridgeCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_RIDGE_CACHE_ROOM))!==undefined;
    if(cacheFace&&want===1){this.open=1;this.solid.active=false;return;}
    if (want === 1 && this.open < 1) {
      if (this.open === 0) {
        sound.sfx('gate');
        p.shake(2, 20);
      }
      this.open = Math.min(1, this.open + 0.03);
      if (this.open > 0.6) this.solid.active = false;
    } else if (want === 0 && this.open > 0) {
      // закрыться (арена босса) — только если герой не внутри
      const pl = p.player;
      const overlapsX=pl.x<this.x+this.w&&pl.x+pl.body.w>this.x;
      // Door's two horizontal hatches have actual safe treads in the same
      // column. X alignment alone is not occupancy, but never close on a
      // body actually crossing the grate. Preserve all older gate behavior.
      const hatch=this.flag===LAKE_DOOR_GATE&&expedition&&!atlas&&!p.rush&&
        this.w===4*TILE&&this.h===TILE&&(
          p.def.id===LAKE_DOOR_ROOM&&this.x===LAKE_DOOR_LAYOUT.roof[0]*TILE&&
          this.y===LAKE_DOOR_LAYOUT.roof[2]*TILE&&lakeDoorLinked(p.def,getRoom(WATERLINE_ROCK_ROOM),'rock')||
          p.def.id===WATERLINE_ROCK_ROOM&&this.x===LAKE_DOOR_LAYOUT.rock[0]*TILE&&
          this.y===LAKE_DOOR_LAYOUT.rock[2]*TILE&&lakeDoorLinked(getRoom(LAKE_DOOR_ROOM),p.def,'rock')
        );
      const wheelHatch=this.flag===ASHT_WHEEL_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&
        ashtWheelHatch(p.def,[this.x/TILE,this.y/TILE],ashtWheelNeighbors())===true;
      const chimeHatch=this.flag===LAKE_CHIME_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&
        lakeChimeHatch(p.def,[this.x/TILE,this.y/TILE],chimeNeighbors())===true;
      const trackFace=this.flag===PAMIR_TRACK_GATE&&expedition&&!atlas&&!p.rush&&
        (trackGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(WATCH_REAR_ROOM),getRoom(PAMIR_TRACK_ROOM))===true||
          trackTwoGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK_ROOM),getRoom(PAMIR_TRACK02_ROOM))===true||
          trackThreeGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM))===true||
          trackFourGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM))===true||
          trackFiveGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK04_ROOM),getRoom(PAMIR_TRACK05_ROOM))===true||
          trackSixGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK05_ROOM),getRoom(PAMIR_TRACK06_ROOM))===true||
          trackSevenGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK06_ROOM),getRoom(PAMIR_TRACK07_ROOM))===true||
          trackEightGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK07_ROOM),getRoom(PAMIR_TRACK08_ROOM))===true||
          trackNineGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK08_ROOM),getRoom(PAMIR_TRACK09_ROOM))===true||
          trackTenGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK09_ROOM),getRoom(PAMIR_TRACK10_ROOM))===true);
      const ropeFace=this.flag===PAMIR_ROPE_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&
        ropeTrailGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_ROPE_ROOM),getRoom(PAMIR_TRACK10_ROOM),getRoom(PAMIR_TRACK_ROOM))!==undefined;
      const linenFace=(this.flag===VARZOB_LINEN_ENTRY_GATE||this.flag===VARZOB_LINEN_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&
        linenGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(VARZOB_LINEN_ROOM),getRoom(MILL_DRYING_ROOM),getRoom(MILL_ROOF_ROOM))!==undefined;
      const closetFace=(this.flag===ASHT_CLOSET_ENTRY_GATE||this.flag===ASHT_CLOSET_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&
        closetGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(ASHT_CLOSET_ROOM),getRoom(STAIRS_ROOM),getRoom('a_salt'))!==undefined;
      const palmFace=this.flag===RUINS_PALM_EXIT_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&
        palmGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RUINS_PALM_ROOM),getRoom('r_shrine'),getRoom('r_frescoes'))!==undefined;
      const coinFace=(this.flag===RUINS_COIN_ENTRY_GATE||this.flag===RUINS_COIN_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&
        coinGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RUINS_COIN_ROOM),getRoom('r_measure_pivot'),getRoom('k_scale'))!==undefined;
      const glassFace=(this.flag===FANN_GLASS_ENTRY_GATE||this.flag===FANN_GLASS_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&
        glassGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(FANN_GLASS_ROOM),getRoom('k_pool'),getRoom('k_glow'))!==undefined;
      const negativeFace=(this.flag===UNDER_NEGATIVE_ENTRY_GATE||this.flag===UNDER_NEGATIVE_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&
        negativeGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(UNDER_NEGATIVE_ROOM),getRoom('k_fann_air'),getRoom('x_frame'))!==undefined;
      const copperFace=(this.flag===PAMIR_COPPER_ENTRY_GATE||this.flag===PAMIR_COPPER_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&
        copperGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_COPPER_ROOM),getRoom('p_star_shutter'),getRoom('p_return_vane'))!==undefined;
      const mailbagFace=(this.flag===PAMIR_MAILBAG_ENTRY_GATE||this.flag===PAMIR_MAILBAG_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&
        (this.flag===PAMIR_MAILBAG_ENTRY_GATE?this.w===TILE&&this.h===5*TILE:this.w===4*TILE&&this.h===TILE)&&
        mailbagGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_MAILBAG_ROOM),getRoom('p_watch_board'),getRoom('p_scree'))!==undefined;
      const kilnCacheFace=this.flag===RIM_KILN_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&kilnCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_KILN_CACHE_ROOM))!==undefined;
      const kilnEndFace=this.flag===RIM_KILN_END_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&kilnEndGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_KILN_END_ROOM))!==undefined;
      const courtCacheFace=this.flag===RIM_COURT_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&courtCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_COURT_CACHE_ROOM))!==undefined;
      const courtEndFace=this.flag===RIM_COURT_END_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&courtEndGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_COURT_END_ROOM))!==undefined;
      const courtRoadFace=this.flag===RIM_COURT_ROAD_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&courtRoadGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_COURT_ROAD_ROOM))!==undefined;
      const windCacheFace=this.flag===RIM_WIND_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&windCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_WIND_CACHE_ROOM))!==undefined;
      const windEndFace=this.flag===RIM_WIND_END_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&windEndGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_WIND_END_ROOM))!==undefined;
      const windRoadFace=this.flag===RIM_WIND_ROAD_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&windRoadGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_WIND_ROAD_ROOM))!==undefined;
      const shiftCacheFace=this.flag===RIM_SHIFT_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&shiftCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_SHIFT_CACHE_ROOM))!==undefined;
      const shiftEndFace=this.flag===RIM_SHIFT_END_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&shiftEndGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_SHIFT_END_ROOM))!==undefined;
      const shiftRoadFace=this.flag===RIM_SHIFT_ROAD_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&shiftRoadGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_SHIFT_ROAD_ROOM))!==undefined;
      const kilnRoadFace=this.flag===RIM_KILN_ROAD_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&kilnRoadGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_KILN_ROAD_ROOM))!==undefined;
      const mirrorCacheFace=this.flag===RIM_MIRROR_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&mirrorCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_MIRROR_CACHE_ROOM))!==undefined;
      const mirrorEndFace=this.flag===RIM_MIRROR_END_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&mirrorEndGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_MIRROR_END_ROOM))!==undefined;
      const riverEndFace=this.flag===RIM_RIVER_END_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&riverEndGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_RIVER_END_ROOM))!==undefined;
      const riverCacheFace=this.flag===RIM_RIVER_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&riverCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_RIVER_CACHE_ROOM))!==undefined;
      const cloudCacheFace=this.flag===RIM_CLOUD_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&cloudCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_CLOUD_CACHE_ROOM))!==undefined;
      const echoCacheFace=(this.flag===RIM_ECHO_CACHE_GATE||this.flag===RIM_ECHO_CACHE_INNER_GATE)&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===(this.flag===RIM_ECHO_CACHE_GATE?5:7)*TILE&&echoCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_ECHO_CACHE_ROOM),getRoom(RIM_ECHO_ROAD_ROOM))===true;
      const echoEndFace=this.flag===RIM_ECHO_END_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&echoEndGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_ECHO_END_ROOM))!==undefined;
      const neonCacheFace=this.flag===RIM_NEON_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&neonCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_NEON_CACHE_ROOM))===true;
      const neonEndFace=this.flag===RIM_NEON_END_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&neonEndGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_NEON_END_ROOM))===true;
      const neonRoadFace=this.flag===RIM_NEON_ROAD_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&neonRoadGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_NEON_ROAD_ROOM))===true;
      const echoRoadFace=this.flag===RIM_ECHO_ROAD_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&echoRoadGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_ECHO_ROAD_ROOM))!==undefined;
      const cloudEndFace=this.flag===RIM_CLOUD_END_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&cloudEndGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_CLOUD_END_ROOM))!==undefined;
      const cloudRoadFace=this.flag===RIM_CLOUD_ROAD_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&cloudRoadGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_CLOUD_ROAD_ROOM))!==undefined;
      const riverRoadFace=this.flag===RIM_RIVER_ROAD_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&riverRoadGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_RIVER_ROAD_ROOM))!==undefined;
      const mirrorRoadFace=this.flag===RIM_MIRROR_ROAD_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&mirrorRoadGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_MIRROR_ROAD_ROOM))!==undefined;
      const ridgeEndFace=this.flag===RIM_RIDGE_END_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&ridgeEndGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_RIDGE_END_ROOM))!==undefined;
      const ridgeFace=this.flag===RIM_RIDGE_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&ridgeGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_RIDGE_ROOM))!==undefined;
      const paperFace=(this.flag===FANN_PAPER_ENTRY_GATE||this.flag===FANN_PAPER_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&
        (this.flag===FANN_PAPER_EXIT_GATE?this.w===TILE&&this.h===5*TILE:this.w===4*TILE&&this.h===TILE)&&
        paperGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(FANN_PAPER_ROOM),getRoom('k_entry'),getRoom('h_open_ledger'))!==undefined;
      const whisperFace=(this.flag===TUGAI_WHISPER_ENTRY_GATE||this.flag===TUGAI_WHISPER_EXIT_GATE||this.flag===TUGAI_WHISPER_CAMP_GATE)&&expedition&&!atlas&&!p.rush&&
        (this.flag===TUGAI_WHISPER_ENTRY_GATE?this.w===TILE&&this.h===5*TILE:this.w===4*TILE&&this.h===TILE)&&
        whisperGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(TUGAI_WHISPER_ROOM),getRoom('t_reeds'),getRoom('t_swamp'),getRoom('t_camp'))!==undefined;
      const overlaps=overlapsX&&(!(hatch||wheelHatch||chimeHatch||trackFace||ropeFace||linenFace||closetFace||palmFace||coinFace||glassFace||negativeFace||copperFace||mailbagFace||whisperFace||paperFace||ridgeFace||ridgeEndFace||cacheFace||mirrorRoadFace||mirrorEndFace||mirrorCacheFace||kilnRoadFace||kilnEndFace||kilnCacheFace||shiftRoadFace||shiftEndFace||shiftCacheFace||windRoadFace||windEndFace||windCacheFace||courtRoadFace||courtEndFace||courtCacheFace||riverRoadFace||riverEndFace||riverCacheFace||cloudRoadFace||cloudEndFace||cloudCacheFace||echoCacheFace||echoRoadFace||echoEndFace||neonRoadFace||neonCacheFace||neonEndFace)||pl.y<this.y+this.h&&pl.bottom>this.y);
      if (!overlaps) {
        this.open = 0;
        this.solid.active = true;
        sound.sfx('gate');
        p.shake(3, 12);
      }
    }
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    // One service seal, not ten noisy puzzle lights. Render the true paired
    // permission (including old-list victories), rather than raw flag truthiness.
    if(this.flag===TUGAI_CITY_RETURN_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===4*TILE){
      this.drawPanel(ctx,p,x,y);
      const inner=p.def.id==='c_underpass'?x-4:x+TILE;
      ctx.fillStyle='#394451';ctx.fillRect(inner,y,4,this.h);
      ctx.fillStyle='#8f8069';ctx.fillRect(inner+1,y+4,2,this.h-8);
      const lamp=p.def.id==='c_underpass'?x-16:x+TILE+6;
      ctx.fillStyle='#302a27';ctx.fillRect(lamp,y+4,10,9);
      ctx.fillStyle='#9a8060';ctx.fillRect(lamp+1,y+5,8,7);
      ctx.fillStyle=this.isOpen(p)?'#76c9a8':'#bf8960';ctx.fillRect(lamp+3,y+7,4,3);
      return;
    }
    if(this.flag===RIM_NEON_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&neonCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_NEON_CACHE_ROOM))===true){if(this.solid.active){const z=p.zone;ctx.fillStyle=z.rock[1];ctx.fillRect(x,y,TILE,this.h);for(let yy=1;yy<this.h;yy+=5){const k=(yy*7)%11;ctx.fillStyle=z.rock[2];ctx.fillRect(x+1,y+yy,TILE-2,2);ctx.fillStyle=z.rock[3];ctx.fillRect(x+k,y+yy+1,Math.min(5,TILE-k),1);}}return;}
    if(this.flag===RIM_ECHO_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&echoCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_ECHO_CACHE_ROOM),getRoom(RIM_ECHO_ROAD_ROOM))===true){if(this.solid.active){const z=p.zone;ctx.fillStyle=z.rock[1];ctx.fillRect(x,y,TILE,this.h);for(let yy=1;yy<this.h;yy+=5){const k=(yy*7)%11;ctx.fillStyle=z.rock[2];ctx.fillRect(x+1,y+yy,TILE-2,2);ctx.fillStyle=z.rock[3];ctx.fillRect(x+k,y+yy+1,Math.min(5,TILE-k),1);}}return;}
    if(this.flag===RIM_CLOUD_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&cloudCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_CLOUD_CACHE_ROOM))!==undefined){
      if(this.solid.active){const z=p.zone;ctx.fillStyle=z.rock[1];ctx.fillRect(x,y,TILE,this.h);for(let yy=1;yy<this.h;yy+=5){const k=(yy*7)%11;ctx.fillStyle=z.rock[2];ctx.fillRect(x+1,y+yy,TILE-2,2);ctx.fillStyle=z.rock[3];ctx.fillRect(x+k,y+yy+1,Math.min(5,TILE-k),1);}}
      return;
    }
    if(this.flag===RIM_RIVER_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&riverCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_RIVER_CACHE_ROOM))===true){if(this.solid.active)riverCacheRootGate(ctx,x,y);return;}
    if(this.flag===RIM_COURT_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===TILE&&this.h===5*TILE&&courtCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_COURT_CACHE_ROOM))===true){if(this.solid.active)courtCacheRockFrame(ctx,x,y);return;}
    if(this.flag===RIM_WIND_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&windCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_WIND_CACHE_ROOM))===true){if(this.solid.active)windCacheRockFrame(ctx,x,y);return;}
    if(this.flag===RIM_SHIFT_CACHE_GATE&&expedition&&!atlas&&!p.rush&&this.w===4*TILE&&this.h===TILE&&shiftCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_SHIFT_CACHE_ROOM))===true){if(this.solid.active)shiftCacheRockFrame(ctx,x,y);return;}
    if(this.flag===RIM_KILN_CACHE_GATE&&expedition&&!atlas&&!p.rush&&kilnCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_KILN_CACHE_ROOM))===true){if(this.solid.active)kilnCacheRockFrame(ctx,x,y);return;}
    if(this.flag===RIM_MIRROR_CACHE_GATE&&expedition&&!atlas&&!p.rush&&mirrorCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_MIRROR_CACHE_ROOM))===true){if(this.solid.active)mirrorCacheRockFrame(ctx,x,y);return;}
    if(this.flag===RIM_RIDGE_CACHE_GATE&&expedition&&!atlas&&!p.rush&&ridgeCacheGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_RIDGE_CACHE_ROOM))===true){if(this.solid.active)ridgeCacheRockFace(ctx,x,y);return;}
    this.drawPanel(ctx, p, x, y);
    if (expedition && (p.def.zone === 'city' || p.def.zone === 'varzob' || p.def.zone === 'lake') && (this.w > TILE || this.style === 'bars' || this.style === 'shutter')) {
      // Fixed masonry sockets and machinery remain after the moving grille retracts.
      const hatch = this.w > TILE;
      const metal = (left: number, top: number, w: number, h: number): void => {
        ctx.fillStyle = '#100e19';
        ctx.fillRect(left - 1, top - 1, w + 2, h + 2);
        ctx.fillStyle = '#394451';
        ctx.fillRect(left, top, w, h);
        ctx.fillStyle = '#89918b';
        ctx.fillRect(left, top, w, 1);
        ctx.fillStyle = '#222a38';
        ctx.fillRect(left + w - 2, top + 1, 2, h - 1);
        ctx.fillStyle = '#bd9e78';
        for (const bx of [left + 1, left + w - 3]) {
          ctx.fillRect(bx, top + 2, 1, 1);
          ctx.fillRect(bx, top + h - 3, 1, 1);
        }
      };
      if (hatch) {
        for (const left of [x - 9, x + this.w]) {
          metal(left, y - 2, 9, 19);
          ctx.fillStyle = '#141b29';
          ctx.fillRect(left + 3, y + 3, 3, 9);
          ctx.fillStyle = '#a2825d';
          for (let yy = 4; yy < 12; yy += 3) ctx.fillRect(left + 3, y + yy, 3, 1);
        }
        // Leave open air between the sockets when the hatch is retracted.
        for (const left of [x, x + this.w - 4]) {
          ctx.fillStyle = '#555f69';
          ctx.fillRect(left, y + 15, 4, 2);
        }
      } else {
        metal(x - 5, y, 26, 10);
        for (const left of [x - 4, x + 16]) {
          metal(left, y + 8, 4, this.h - 8);
          ctx.fillStyle = '#141927';
          ctx.fillRect(left + 1, y + 10, 1, this.h - 10);
        }
        metal(x - 4, y + this.h - 2, 24, 4);
        ctx.fillStyle = '#10121d';
        ctx.fillRect(x, y + this.h, 16, 2);
        ctx.fillStyle = '#b38d61';
        ctx.fillRect(x + 5, y + 2, 6, 5);
        ctx.fillStyle = '#3c3840';
        for (let xx = 6; xx < 11; xx += 2) ctx.fillRect(x + xx, y + 2, 1, 5);
      }
      // The underpass already has its own pair of fixed condition lamps below.
      if (!(p.def.id === 'c_underpass' && this.flag === 'all:c_dispatch_done,c_caller_met')) {
        const conditions = this.flag.startsWith('all:') ? this.flag.slice(4).split(',').map(f => f.trim()) : [this.flag];
        const labelWidth = this.flag === 'ab:dash' ? 11 : Math.max(9, conditions.length * 5 + 4);
        const left = hatch ? x + this.w + 1
          : this.x + 21 + labelWidth > p.def.w * 30 * TILE ? x - 5 - labelWidth : x + 21;
        const top = hatch ? y - 11 : y;
        metal(left, top, labelWidth, 10);
        if (this.flag === 'ab:dash') {
          ctx.fillStyle = p.has('dash') ? '#79e7c6' : '#e6af72';
          ctx.fillRect(left + 2, top + 4, 5, 2);
          ctx.fillRect(left + 5, top + 2, 2, 2);
          ctx.fillRect(left + 7, top + 4, 2, 2);
          ctx.fillRect(left + 5, top + 6, 2, 2);
        } else {
          conditions.forEach((flag, i) => {
            const wheel=this.flag===ASHT_WHEEL_GATE&&expedition&&!atlas&&!p.rush&&
              ashtWheelHatch(p.def,[this.x/TILE,this.y/TILE],ashtWheelNeighbors())===true;
            const chime=this.flag===LAKE_CHIME_GATE&&expedition&&!atlas&&!p.rush&&
              lakeChimeHatch(p.def,[this.x/TILE,this.y/TILE],chimeNeighbors())===true;
            const track=this.flag===PAMIR_TRACK_GATE&&expedition&&!atlas&&!p.rush&&
              (trackGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(WATCH_REAR_ROOM),getRoom(PAMIR_TRACK_ROOM))===true||
          trackTwoGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK_ROOM),getRoom(PAMIR_TRACK02_ROOM))===true||
          trackThreeGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM))===true||
          trackFourGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM))===true||
          trackFiveGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK04_ROOM),getRoom(PAMIR_TRACK05_ROOM))===true||
          trackSixGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK05_ROOM),getRoom(PAMIR_TRACK06_ROOM))===true||
          trackSevenGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK06_ROOM),getRoom(PAMIR_TRACK07_ROOM))===true||
          trackEightGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK07_ROOM),getRoom(PAMIR_TRACK08_ROOM))===true||
          trackNineGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK08_ROOM),getRoom(PAMIR_TRACK09_ROOM))===true||
          trackTenGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_TRACK09_ROOM),getRoom(PAMIR_TRACK10_ROOM))===true);
            const rope=this.flag===PAMIR_ROPE_GATE&&expedition&&!atlas&&!p.rush&&
              ropeTrailGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_ROPE_ROOM),getRoom(PAMIR_TRACK10_ROOM),getRoom(PAMIR_TRACK_ROOM))===true;
            const linen=(this.flag===VARZOB_LINEN_ENTRY_GATE||this.flag===VARZOB_LINEN_EXIT_GATE)&&expedition&&!atlas&&!p.rush;
            const closet=(this.flag===ASHT_CLOSET_ENTRY_GATE||this.flag===ASHT_CLOSET_EXIT_GATE)&&expedition&&!atlas&&!p.rush;
            const palm=this.flag===RUINS_PALM_EXIT_GATE&&expedition&&!atlas&&!p.rush;
            const coin=(this.flag===RUINS_COIN_ENTRY_GATE||this.flag===RUINS_COIN_EXIT_GATE)&&expedition&&!atlas&&!p.rush;
            const glass=(this.flag===FANN_GLASS_ENTRY_GATE||this.flag===FANN_GLASS_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&glassGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(FANN_GLASS_ROOM),getRoom('k_pool'),getRoom('k_glow'))!==undefined;
            const negative=(this.flag===UNDER_NEGATIVE_ENTRY_GATE||this.flag===UNDER_NEGATIVE_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&negativeGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(UNDER_NEGATIVE_ROOM),getRoom('k_fann_air'),getRoom('x_frame'))!==undefined;
            const copper=(this.flag===PAMIR_COPPER_ENTRY_GATE||this.flag===PAMIR_COPPER_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&copperGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_COPPER_ROOM),getRoom('p_star_shutter'),getRoom('p_return_vane'))!==undefined;
            const mailbag=(this.flag===PAMIR_MAILBAG_ENTRY_GATE||this.flag===PAMIR_MAILBAG_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&mailbagGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(PAMIR_MAILBAG_ROOM),getRoom('p_watch_board'),getRoom('p_scree'))!==undefined;
            const ridgeEnd=this.flag===RIM_RIDGE_END_GATE&&expedition&&!atlas&&!p.rush&&ridgeEndGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_RIDGE_END_ROOM))!==undefined;
            const ridge=this.flag===RIM_RIDGE_GATE&&expedition&&!atlas&&!p.rush&&ridgeGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(RIM_RIDGE_ROOM))!==undefined;
            const paper=(this.flag===FANN_PAPER_ENTRY_GATE||this.flag===FANN_PAPER_EXIT_GATE)&&expedition&&!atlas&&!p.rush&&paperGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(FANN_PAPER_ROOM),getRoom('k_entry'),getRoom('h_open_ledger'))!==undefined;
            const whisper=(this.flag===TUGAI_WHISPER_ENTRY_GATE||this.flag===TUGAI_WHISPER_EXIT_GATE||this.flag===TUGAI_WHISPER_CAMP_GATE)&&expedition&&!atlas&&!p.rush&&whisperGateFace(p.def,[this.x/TILE,this.y/TILE],getRoom(TUGAI_WHISPER_ROOM),getRoom('t_reeds'),getRoom('t_swamp'),getRoom('t_camp'))!==undefined;
            const lit = (linen||closet||palm||coin||glass||negative||copper||mailbag||whisper||paper||ridge||ridgeEnd)?this.isOpen(p):rope?(flag==='ab:hook'?p.has('hook'):flag==='boss:leopard'?trackLeopardWon(p.save):trackSnowReleased(p.save)):track?(flag==='ab:hook'?p.has('hook'):trackLeopardWon(p.save)):(wheel||chime)?this.isOpen(p):this.flag.startsWith('all:') && !flag.startsWith('ab:') ? (p.save.flags[flag] ?? 0) > 0 : gateOpen(p,flag);
            ctx.fillStyle = '#111622';
            ctx.fillRect(left + 2 + i * 5, top + 3, 4, 5);
            ctx.fillStyle = lit ? '#6ee3bd' : '#d5855e';
            ctx.fillRect(left + 3 + i * 5, top + 4, 2, 3);
            ctx.fillStyle = lit ? '#d7ffe1' : '#f4c193';
            ctx.fillRect(left + 3 + i * 5, top + 4, 1, 1);
          });
        }
      }
    }
  }

  private drawPanel(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (this.w > TILE) {
      // The two fixed indicator lamps stay visible when the shutter retracts.
      if (this.flag === 'all:c_dispatch_done,c_caller_met' && p.def.id === 'c_underpass') {
        for (const [i, flag] of ['c_dispatch_done', 'c_caller_met'].entries()) {
          const left = x + (i ? this.w : -12);
          const top = y - 14;
          const lit = p.save.flags[flag];
          ctx.fillStyle = '#130e26';
          ctx.fillRect(left, top - 2, 12, 15);
          ctx.fillStyle = '#956a51';
          ctx.fillRect(left + 1, top - 1, 10, 11);
          ctx.fillStyle = '#302139';
          ctx.fillRect(left + 2, top, 8, 9);
          ctx.fillStyle = lit ? '#51ffcf' : '#ff7558';
          ctx.fillRect(left + 3, top + 3, 6, 3);
          if (lit) ctx.fillRect(left + 4, top + 1, 4, 7);
          ctx.fillStyle = lit ? '#eaffde' : '#ffd9ac';
          ctx.fillRect(left + 4, top + 3, 3, 1);
        }
      }
      // люк: решётка уезжает вбок
      const vw = Math.round(this.w * (1 - this.open));
      if (vw <= 0) return;
      ctx.fillStyle = '#07040c';
      ctx.fillRect(x - 1, y + 1, vw + 2, 14);
      ctx.fillStyle = 'rgba(20,14,32,0.75)';
      ctx.fillRect(x, y + 3, vw, 10);
      for (let i = 2; i < vw; i += 4) {
        ctx.fillStyle = '#8a8aa8';
        ctx.fillRect(x + i, y + 3, 1, 10);
        ctx.fillStyle = '#4a4a66';
        ctx.fillRect(x + i + 1, y + 3, 1, 10);
      }
      ctx.fillStyle = '#c8c8e0';
      ctx.fillRect(x, y + 2, vw, 1);
      ctx.fillRect(x, y + 12, vw, 1);
      ctx.fillStyle = '#6a6a88';
      ctx.fillRect(x, y + 3, vw, 1);
      ctx.fillRect(x, y + 13, vw, 1);
      return;
    }
    const vis = Math.round(this.h * (1 - this.open));
    if (vis <= 0) return;
    const top = y;
    ctx.fillStyle = '#07040c';
    ctx.fillRect(x, top, 16, vis + 1);
    if (this.style === 'light') {
      // золотая решётка-гирих со светящимся стержнем
      ctx.fillStyle = '#2a1e14';
      ctx.fillRect(x + 1, top, 14, vis);
      for (let yy = 0; yy < vis; yy++) {
        const k = yy % 8;
        const d = k < 4 ? k : 8 - k;
        ctx.fillStyle = '#a8741f';
        ctx.fillRect(x + 4 - d, top + yy, 1, 1);
        ctx.fillRect(x + 11 + d, top + yy, 1, 1);
        if (k === 0) {
          ctx.fillStyle = '#ffd46b';
          ctx.fillRect(x + 1, top + yy, 14, 1);
        }
      }
      ctx.fillStyle = rgba('#ffcf5a', 0.6 + 0.3 * Math.sin(this.t * 0.1));
      ctx.fillRect(x + 7, top + 2, 2, Math.max(0, vis - 4));
      ctx.fillStyle = rgba('#ffffff', 0.5 + 0.3 * Math.sin(this.t * 0.1));
      ctx.fillRect(x + 7, top + 2, 1, Math.max(0, vis - 4));
    } else if (this.style === 'shutter') {
      // Surfaces run across the throat of the gallery; the linked slats retract into its lintel.
      ctx.fillStyle = '#415367';
      ctx.fillRect(x + 1, top, 14, vis);
      ctx.fillStyle = '#8e9da8';
      for (let yy = 2; yy < vis; yy += 5) ctx.fillRect(x + 1, top + yy, 14, 1);
      ctx.fillStyle = '#2c3546';
      ctx.fillRect(x + 12, top, 3, vis);
      ctx.fillStyle = '#a38665';
      ctx.fillRect(x, top + vis - 2, 16, 2);
    } else if (this.style === 'stone') {
      // плита с фаской и резной розеткой на каждые два тайла
      const z = p.zone;
      ctx.fillStyle = z.rock[2];
      ctx.fillRect(x + 1, top, 14, vis);
      ctx.fillStyle = z.rock[3];
      ctx.fillRect(x + 1, top, 2, vis);
      ctx.fillStyle = z.rock[1];
      ctx.fillRect(x + 13, top, 2, vis);
      for (let yy = 0; yy < vis; yy += 16) {
        ctx.fillStyle = z.rock[0];
        ctx.fillRect(x + 1, top + yy, 14, 1);
        ctx.fillStyle = z.rock[4];
        ctx.fillRect(x + 1, top + yy + 1, 14, 1);
        if (yy + 12 < vis) {
          ctx.fillStyle = z.rock[0];
          ctx.fillRect(x + 6, top + yy + 5, 4, 6);
          ctx.fillRect(x + 5, top + yy + 6, 6, 4);
          ctx.fillStyle = z.accent;
          ctx.fillRect(x + 7, top + yy + 7, 2, 2);
        }
      }
    } else {
      // кованая решётка: прутья с бликом, поперечины с заклёпками, острия внизу.
      // За прутьями — глухая тёмная ниша: фон зоны сквозь закрытые ворота не просвечивает
      ctx.fillStyle = '#120c1c';
      ctx.fillRect(x + 1, top, 14, vis);
      ctx.fillStyle = '#1c1428';
      for (let yy = 3; yy < vis; yy += 8) ctx.fillRect(x + 4 + ((yy >> 3) % 2) * 5, top + yy, 3, 2);
      for (const bx of [2, 7, 12]) {
        ctx.fillStyle = '#c8c8e0';
        ctx.fillRect(x + bx, top, 1, vis);
        ctx.fillStyle = '#5a5a78';
        ctx.fillRect(x + bx + 1, top, 1, vis);
      }
      for (let yy = 6; yy < vis - 4; yy += 14) {
        ctx.fillStyle = '#3a3a52';
        ctx.fillRect(x + 1, top + yy, 14, 3);
        ctx.fillStyle = '#8a8aa8';
        ctx.fillRect(x + 1, top + yy, 14, 1);
        ctx.fillStyle = '#e8e8ff';
        for (const bx of [2, 7, 12]) ctx.fillRect(x + bx, top + yy + 1, 1, 1);
      }
      // острия
      for (const bx of [2, 7, 12]) {
        ctx.fillStyle = '#07040c';
        ctx.fillRect(x + bx - 1, top + vis - 3, 4, 3);
        ctx.fillStyle = '#e8e8ff';
        ctx.fillRect(x + bx, top + vis - 3, 2, 2);
        ctx.fillRect(x + bx, top + vis - 1, 1, 1);
      }
    }
  }
}

/** Светильник-замок: загорается от света чароға и выставляет флаг. */
export class Lamp extends Entity {
  lit = false;
  charge = 0;
  private readonly expeditionTemple: boolean;
  private readonly expeditionCrypt: boolean;
  private readonly expeditionNames: boolean;
  private lastNamesLight = -Infinity;
  private readonly expeditionHall: boolean;
  private lastHallLight = -Infinity;
  private readonly expeditionWell: boolean;
  private readonly invalidExpeditionWell: boolean;
  private lastWellLight = -Infinity;
  constructor(
    p: Play,
    tx: number,
    ty: number,
    readonly flag: string,
    readonly need: number,
    readonly requires: readonly string[] = [],
    readonly requiresLight = false,
    readonly persist = false,
    legacyKey = '',
  ) {
    super();
    this.x = tx * TILE + 3;
    this.y = ty * TILE;
    this.w = 10;
    this.h = 16;
    const scoped = expedition && !atlas && requiresLight && persist;
    this.expeditionCrypt = scoped && p.def.id === CRYPT.room && flag === CRYPT.count &&
      need === 2 && isCryptLampKey(legacyKey);
    this.expeditionNames = scoped && isAuthoredNames(p.def) && flag === SOGD_NAMES.lamp &&
      need === 1 && legacyKey === SOGD_NAMES.lampKey;
    this.expeditionHall = scoped && isAuthoredHisorHall(p.def) && flag === HISOR_HALL_COUNT &&
      need === HISOR_HALL_LAMPS.length && HISOR_HALL_LAMPS.some(([x,y,key])=>x===tx&&y===ty&&key===legacyKey);
    const authoredWell = expedition && !atlas && isAuthoredWell(p.def) && flag === WELL_BOWL.count;
    this.expeditionWell = authoredWell && requiresLight && persist && !p.rush &&
      need === 1 && legacyKey === WELL_BOWL.key && tx === WELL_BOWL.x && ty === WELL_BOWL.y;
    this.invalidExpeditionWell = authoredWell && !this.expeditionWell;
    this.key = this.expeditionCrypt || this.expeditionNames || this.expeditionHall || this.expeditionWell
      ? legacyKey : `lamp:${p.def.id}:${tx},${ty}`;
    this.expeditionTemple = scoped && p.def.id === 'r_temple' && flag === TEMPLE_LAMP && need === 1;
    this.lit = this.expeditionWell ? wellBowlSolved(p.save.flags)
      : this.expeditionNames ? publicNames(p.save.flags)
      : this.expeditionTemple ? templeLampSolved(p.save)
      : (this.expeditionCrypt && cryptLampsSolved(p.save.flags)) ||
        (this.expeditionHall && (p.save.flags[HISOR_HALL_OPEN]??0)>0) || (p.save.flags[this.key] ?? 0) > 0;
    if (this.expeditionWell && this.lit) restoreWellBowlFlags(p.save.flags);
  }
  key: string;
  private seesHeldLight(p: Play): boolean {
    if (!p.has('light') || !p.input.down('light')) return false;
    return this.clearLightLine(p, this.expeditionNames || this.expeditionHall || this.expeditionWell ? 1 : 5);
  }
  private clearLightLine(p: Play, spacing: number): boolean {
    const dx = this.cx - p.player.cx, dy = this.cy - p.player.cy;
    // Archive lamps keep their original spacing. Authored bowls cannot take
    // even a tiny light-ray shortcut through an active shutter.
    const samples = Math.max(1, Math.ceil(Math.hypot(dx, dy) / spacing));
    for (let i = 1; i < samples; i++) {
      const t = i / samples;
      if (p.map.solidRect(p.player.cx + dx * t, p.player.cy + dy * t, 1, 1)) return false;
    }
    return true;
  }
  private nearNames(p: Play): boolean {
    return p.player.onGround && Math.abs(p.player.bottom - (this.y + TILE)) < 8 &&
      Math.abs(p.player.cx - this.cx) <= SOGD_NAMES.range;
  }
  private chargeNames(p: Play): void {
    if (this.lit || publicNames(p.save.flags) || p.modal || !p.lighting || this.lastNamesLight === p.time ||
        namesMissing(p.save.flags) || !this.nearNames(p) || !this.seesHeldLight(p)) return;
    if (p.time !== this.lastNamesLight + 1) this.charge = 0;
    this.lastNamesLight = p.time;
    if (++this.charge < SOGD_NAMES.holdTicks) return;
    this.lit = true;
    p.save.flags[this.key] = 1;
    p.save.flags[SOGD_NAMES.lamp] = Math.max(1, p.save.flags[SOGD_NAMES.lamp] ?? 0);
    p.save.flags[SOGD_PUBLIC] = 1;
    p.autosave();
    p.toastMsg(namesCopy[p.game.settings.lang].opened, '#f3d19c');
    sound.sfx('lamp');
    p.parts.burst(this.cx, this.cy, 16, '#e4b37a', 1.15, p.rng, 26, 0, 1, PK.GLOW);
  }
  private nearHall(p: Play): boolean {
    const hero=p.player;
    return hero.state==='normal' && hero.onGround && hero.body.vy>=0 &&
      Math.abs(hero.bottom-(this.y+TILE))<8 && Math.abs(hero.cx-this.cx)<=TILE*1.45;
  }
  private chargeHall(p: Play): void {
    if (this.lit || p.modal || !p.lighting || p.light<=0 || this.lastHallLight===p.time ||
        !this.nearHall(p) || !this.seesHeldLight(p)) return;
    if (p.time!==this.lastHallLight+1) this.charge=0;
    this.lastHallLight=p.time;
    if (++this.charge<HISOR_HALL_HOLD) return;
    this.lit=true;
    p.save.flags[this.key]=1;
    const count=hisorHallLampCount(p.save.flags);
    p.save.flags[HISOR_HALL_COUNT]=count;
    if(count===HISOR_HALL_LAMPS.length){
      p.save.flags[HISOR_HALL_OPEN]=Math.max(1,p.save.flags[HISOR_HALL_OPEN]??0);
      p.toastMsg(local('Горят все три чаши.','Ҳар се коса фурӯзон аст.','All three bowls are lit.'),'#ffd46b');
    } else {
      const tally=`${count}/${HISOR_HALL_LAMPS.length}`;
      p.toastMsg(local(`Чаши: ${tally}.`,`Косаҳо: ${tally}.`,`Bowls: ${tally}.`),'#ffd46b');
    }
    p.autosave();
    sound.sfx('lamp');
    p.parts.burst(this.cx,this.cy,16,'#ffd46b',1.25,p.rng,26,0,1,PK.GLOW);
  }
  private nearWell(p: Play): boolean {
    return p.player.state === 'normal' && p.player.onGround && !p.player.inWater &&
      Math.abs(p.player.bottom - (this.y + TILE)) < 8 &&
      Math.abs(p.player.cx - this.cx) <= TILE * 1.45;
  }
  private chargeWell(p: Play): void {
    if (this.lit || p.modal || !p.lighting || p.light <= 0 || this.lastWellLight === p.time ||
        !this.nearWell(p) || !this.seesHeldLight(p) ||
        !this.requires.every(flag => (p.save.flags[flag] ?? 0) > 0)) return;
    if (p.time !== this.lastWellLight + 1) this.charge = 0;
    this.lastWellLight = p.time;
    if (++this.charge < WELL_BOWL.hold) return;
    this.lit = true;
    restoreWellBowlFlags(p.save.flags);
    p.autosave();
    p.toastMsg(local('В нижней чаше горит огонь.', 'Дар косаи поён оташ фурӯзон аст.', 'The lower bowl is lit.'), '#edb985');
    sound.sfx('lamp');
    p.parts.burst(this.cx, this.cy, 12, '#edb985', 1.15, p.rng, 24, 0, 1, PK.GLOW);
  }
  override onLit(p: Play): void {
    if (this.invalidExpeditionWell) return;
    if (this.expeditionWell) { this.chargeWell(p); return; }
    if (this.expeditionNames) { this.chargeNames(p); return; }
    if (this.expeditionHall) { this.chargeHall(p); return; }
    if (this.lit || (this.expeditionCrypt && (p.save.flags[this.key] ?? 0) > 0) ||
        !this.requires.every((flag) => (p.save.flags[flag] ?? 0) > 0)) return;
    if (this.requiresLight && !this.seesHeldLight(p)) return;
    this.charge += 2;
    if (this.t % 6 === 0) p.parts.spawn(this.cx + p.rng.range(-3, 3), this.cy, 0, -0.6, 20, '#ffd46b', 1, 0, PK.GLOW);
    if (this.charge > 60) {
      this.lit = true;
      p.save.flags[this.key] = 1;
      const already = p.save.flags[this.flag] ?? 0;
      const count = this.expeditionCrypt ? cryptLampCount(p.save.flags) : this.expeditionTemple ? Math.max(1, already) : already + 1;
      p.save.flags[this.flag] = count;
      // A historic Crypt total isn't proof that two different fixtures were lit.
      if (count >= this.need) p.save.flags[this.flag + ':open'] = 1;
      if (this.persist) p.autosave();
      if (this.expeditionTemple) p.toastMsg(templeLampOpened(), '#ffd46b');
      if (this.expeditionCrypt) p.toastMsg(cryptLampToast(count), '#ffd46b');
      sound.sfx('lamp');
      sound.sfx('ignite', 1, 0.8);
      p.parts.burst(this.cx, this.cy, 20, '#ffd46b', 2.5, p.rng, 30, 0, 1, PK.GLOW);
      p.shake(1.5, 10);
    }
  }
  override update(p: Play): void {
    if (this.expeditionWell || this.expeditionNames || this.expeditionHall) {
      if (!this.lit && p.time > (this.expeditionWell ? this.lastWellLight : this.expeditionHall ? this.lastHallLight : this.lastNamesLight) + 1)
        this.charge = 0;
      return;
    }
    if (!this.lit && this.charge > 0) this.charge -= 0.5;
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    drawSprite(ctx, this.lit ? 'lamp_on' : 'lamp_off', x + 5, y + 16);
    if (this.expeditionWell) {
      // A terracotta rim and two teal painted bands distinguish the working
      // bowl from the bronze mechanism and ordinary ruin lanterns.
      ctx.fillStyle = '#4a2b29'; ctx.fillRect(x - 4, y + 9, 18, 6);
      ctx.fillStyle = this.lit ? '#d39162' : '#a36a54'; ctx.fillRect(x - 3, y + 9, 16, 2);
      ctx.fillStyle = '#786859'; ctx.fillRect(x - 1, y + 14, 12, 2);
      ctx.fillStyle = '#4a9090'; ctx.fillRect(x - 2, y + 12, 2, 1); ctx.fillRect(x + 10, y + 12, 2, 1);
      if (!this.lit && this.charge > 0) {
        ctx.fillStyle = '#edb985';
        ctx.fillRect(x, y - 4, Math.round((this.charge / WELL_BOWL.hold) * 10), 2);
      }
      if (!this.lit && !p.modal && this.nearWell(p) && this.clearLightLine(p, 1)) {
        const words = !p.has('light')
          ? local('Нужен дар Света', 'Бахши Нур лозим аст', 'The Light ability is needed')
          : p.light <= 0 ? local('Чароғ пуст', 'Чароғ холист', 'Your charog is empty')
          : fillKeys(local('Держи {light} у чаши', 'Назди коса {light}-ро нигоҳ дор', 'Hold {light} by the bowl'), p.input);
        promptLabel(p, x + 5, y - 30, words, null);
      }
      return;
    }
    if (!this.lit && this.charge > 0) {
      ctx.fillStyle = '#ffd46b';
      ctx.fillRect(x, y - 4, Math.round((this.charge / (this.expeditionNames ? SOGD_NAMES.holdTicks : this.expeditionHall ? HISOR_HALL_HOLD : 60)) * 10), 2);
    }
    if (this.expeditionNames) {
      if (!this.lit && !p.modal && this.nearNames(p)) {
        const c = namesCopy[p.game.settings.lang];
        const words = !p.has('light') ? c.noLight : p.input.device === 'touch' ? c.touch : fillKeys(c.hold, p.input);
        promptLabel(p, x + 5, y - 35, words, null);
      }
      return;
    }
    if(this.expeditionHall){
      if(!this.lit && !p.modal && this.nearHall(p)){
        const words=!p.has('light')
          ? local('Нужен дар Света','Бахши Нур лозим аст','The Light ability is needed')
          : p.light<=0
          ? local('Чароғ пуст. Кристалл у входа','Чароғ холист. Булӯр назди даромад','Empty charog. Crystal at entrance')
          : fillKeys(local('Держи {light}','{light}-ро нигоҳ дор','Hold {light}'),p.input);
        promptLabel(p,x+5,y-31,words,null);
      }
      return;
    }
    if (!this.lit && !p.has('light') && !p.lighting && Math.abs(p.player.cx - this.cx) < 40) {
      markLabel(p, x + 5, y - 14, '?', '#b8a8d8');
    }
  }
  override lights(p: Play): void {
    if (this.expeditionWell) {
      if (this.lit) p.lightLayer.add(this.cx, this.cy, 53, '#edb985', 0.46, 0.08, true);
      else p.lightLayer.add(this.cx, this.cy, 12, '#87614d', 0.12, 0, true);
      return;
    }
    if (this.lit) p.lightLayer.add(this.cx, this.cy, 80, '#ffcf5a', 0.55, 0.1);
    else p.lightLayer.add(this.cx, this.cy, 18, '#8a6a3a', 0.2);
  }
}

/** Рычаг: удар открывает срезку (флаг сохраняется). */
export class Lever extends Entity {
  on: boolean;
  constructor(
    p: Play,
    tx: number,
    ty: number,
    readonly flag: string,
    readonly millPogo=false,
    readonly millPrep=false,
  ) {
    super();
    this.x = tx * TILE + 3;
    this.y = ty * TILE + 2;
    this.w = 10;
    this.h = 14;
    this.hittable = true;
    this.on = (p.save.flags[flag] ?? 0) > 0;
  }
  override update(p: Play): void {
    if (this.flag !== 'c_rating_start' || this.on || p.modal) return;
    const phase = p.time % 180;
    if ((phase === 5 || phase === 16) && Math.abs(p.player.cx - this.cx) < TILE * 24)
      sound.sfx('menu', phase === 5 ? 1.27 : 1.52, 0.38);
  }
  override onHit(p:Play,_dmg?:number,_dir?:number,kind?:HitKind):boolean {
    if (this.on) return false;
    const caisson = expedition && !atlas && this.flag === CAISSON_LATCH && isAuthoredPierCaissons(p.def);
    const spillway = expedition && !atlas && this.flag === SPILLWAY_LATCH && isAuthoredPierSpillway(p.def);
    if ((caisson || spillway) && !p.has('swim')) return false;
    if(this.millPogo&&(kind!=='pogo'||!p.has('pogo'))){
      p.toastMsg(local('Рукоять поддаётся удару сверху.','Даста танҳо бо зарбаи боло поён меравад.','Strike the handle from above.'),'#d4ad79');
      return false;
    }
    if (expedition && this.flag === 'l_guide_done' && !bellReady(p.time)) {
      sound.sfx('neon_off');
      p.toastMsg(local('Ударь, когда язык коснётся правой метки.', 'Вақте забона ба аломати рост мерасад, бизан.', 'Strike as the clapper touches the right mark.'),'#ffe199');
      return true;
    }
    if (expedition && this.flag === 'l_lantern_lit' && !lampAligned(p.time)) {
      sound.sfx('neon_off');
      p.toastMsg(local('Ударь, когда стрелка войдёт в зелёную полосу.', 'Вақте тирча ба хати сабз мерасад, бизан.', 'Strike when the needle enters the green band.'), '#ffca77');
      return true;
    }
    this.on = true;
    p.save.flags[this.flag] = 1;
    sound.sfx('lever');
    if (caisson || spillway) {
      p.toastMsg(spillway
        ? local('Колесо встало. Нижний отвод работает.', 'Чарх истод. Ҷӯйи поён кор мекунад.', 'The wheel has stopped. The lower outflow still runs.')
        : local('Верхняя струя стихла.', 'Ҷараёни боло ором шуд.', 'The upper stream is still.'), '#9ae8ff');
      p.autosave();
      return true;
    }
    if (expedition && (this.flag === 'l_guide_done' || this.flag === 'l_hold_drained')) {
      const bell=this.flag === 'l_guide_done';
      sound.sfx(bell?'chest':'gate');
      p.ring(this.cx,this.cy-(bell?60:10),88,'#7af3db',38);
      p.toastMsg(bell
        ? local('Три удара в ответ! Нижний ход в Пещере пловца открыт.', 'Се зарба! Роҳи поёни ғори шиновар боз шуд.', 'Three knocks answered! The lower cave passage is open.')
        : local('Трюм осушен. Вернись к Саодат за путевым листом.', 'Об берун шуд. Барои роҳхат назди Саодат баргард.', 'Hold drained. Return to Saodat for the route sheet.'),'#92fade');
      p.autosave();
      return true;
    }
    if (expedition && (this.flag === 'l_lantern_lit' || this.flag === 'l_supply_live')) {
      if (this.flag === 'l_lantern_lit') {
        p.modal = new DialogModal([
          {who:'hero',text:local('Вижу огонь на воде. Два коротких… Мне отвечают.', 'Дар рӯи об чароғеро мебинам. Ду дурахш… Ҷавоб медиҳанд.', 'There’s a light on the water. Two short flashes… Someone’s answering.')},
          {who:'hero',text:local('Манижа, я оставлю твой фонарь гореть. Пусть видят берег.', 'Манижа, чароғатро фурӯзон мемонам. Бигзор соҳилро бинанд.', 'Manizha, I’ll leave your light on so they can see the shore.')},
        ]);
      } else p.toastMsg(local('Есть ток. Верхний люк на востоке открыт.', 'Барқ омад. Даричаи болоӣ дар шарқ кушода шуд.', 'Power restored. The upper eastern hatch is open.'),'#ffd78e');
      p.autosave();
      return true;
    }
    const exchange = expedition && addressExchange(this.flag, p.save);
    if (exchange) {
      if (!addressRoute(p.save).room) p.save.flags.c_house_lit = 1;
      if (exchange.length) p.modal = new DialogModal(exchange);
      else p.toastMsg(this.flag === 'c_service_bridge_hatch'
        ? local('Люк на Площадь открыт.', 'Сарпӯши майдон кушода шуд.', 'Hatch to the Square open.')
        : this.flag === 'c_rating_wheel'
          ? local('Подъём на мост открыт.', 'Роҳ ба пул кушода шуд.', 'The bridge stairs are open.')
          : local('Засов у колеса поднят.', 'Қулфи чарх кушода шуд.', 'The wheel is unlocked.'), '#9ae8ff');
      p.autosave();
      return true;
    }
    const line = this.flag === 'v_float_line' ? local('Леска подалась. На конце синий поплавок. Отнеси его рыбаку на стоянку.', 'Аз нӯги ресмон шиновараки кабуд баромад. Ба моҳигир баргардон.', 'The line comes loose. Take the blue float to the fisherman at camp.') : this.flag === 'v_road_signal' ? local('Флаг поднят. Вернись к Насибе под навесами.', 'Парчам боло шуд. Ба назди Насиба баргард.', 'The flag is up. Return to Nasiba under the awnings.') : this.flag === 'market_awning' ? 'Настил поднят.' : this.flag === 'mill_clutch'
      ? this.millPogo
        ? p.save.flags.mill_brake
          ? local('Муфта держит. Старый стопор уже снят.','Муфта кашишро нигоҳ медорад. Боздор аллакай озод аст.','The coupling holds. The old chock is already clear.')
          : local('Ремень натянулся. У колеса ещё держит стопор.','Тасма кашида шуд. Боздор ҳанӯз чархро нигоҳ медорад.','The belt is taut. The chock still holds the wheel.')
        : p.save.flags.mill_brake ? 'Ремень натянулся. Колесо пошло.' : 'Ремень натянулся. Под колесом ещё держит стопор.'
      : this.flag === 'mill_return' ? this.millPrep
        ? local('Тяга заведена.','Фишанг омода аст.','Linkage set.')
        : 'Засов мешочного спуска открыт.'
      : this.flag === FANN_DRAIN_LATCH ? 'Люк наверху и сухая дверь внизу открылись.' : 'Где-то открылся проход.';
    p.toastMsg(line, '#9ae8ff');
    p.autosave();
    return true;
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (expedition && (this.flag === 'l_guide_done' || this.flag === 'l_hold_drained')) {
      diveMachine(ctx,x+5,y+14,this.flag === 'l_guide_done',this.on,p.time);
      return;
    }
    if (expedition && (this.flag === 'l_lantern_lit' || this.flag === 'l_supply_live')) {
      lakeControl(ctx,x+5,y+14,this.flag === 'l_lantern_lit',this.on,p.time);
      return;
    }
    if (this.flag === 'v_float_line' && !this.on) {
      const end = y + 52 + Math.round(2 * Math.sin(p.time / 19));
      ctx.fillStyle = '#afbdba';
      ctx.fillRect(x + 5, y + 7, 14, 1);
      ctx.fillRect(x + 18, y + 7, 1, end - y - 7);
      ctx.fillStyle = '#132841';
      ctx.fillRect(x + 15, end - 2, 7, 10);
      ctx.fillStyle = '#328fe6';
      ctx.fillRect(x + 16, end, 5, 7);
      ctx.fillStyle = '#c1f8ff';
      ctx.fillRect(x + 16, end + 2, 5, 2);
      ctx.fillRect(x + 18, end - 4, 1, 4);
    }
    if (this.flag === 'mill_clutch' || this.flag === 'mill_return') {
      if (this.flag === 'mill_clutch' && !this.millPogo) {
        const rope = x + 5 - 121, top = y - 20, lower = y + (this.on ? 123 : 82);
        ctx.fillStyle = '#3d3037';
        ctx.fillRect(rope - 1, top, 4, lower - 31 - top);
        ctx.fillStyle = '#a28362';
        ctx.fillRect(rope, top, 1, lower - 31 - top);
        drawStoryProp(ctx, 'millCounterweight', rope, lower);
      }
      drawStoryProp(ctx, this.flag === 'mill_clutch' ? 'millCoupler' : 'lever', x + 5, y + 14, +this.on);
      return;
    }
    if (this.flag === 'c_rating_wheel') {
      const cx = x + 5, cy = y + 2;
      ctx.fillStyle = '#150f22';
      ctx.fillRect(cx - 4, cy, 9, 13);
      for (let i = 0; i < 64; i++) {
        const a = i * Math.PI / 32;
        const dx = Math.round(Math.cos(a) * 11), dy = Math.round(Math.sin(a) * 11);
        ctx.fillStyle = this.on ? '#55efdb' : '#cf815b';
        ctx.fillRect(cx + dx - 1, cy + dy - 1, 3, 3);
        if (i % 8 === (this.on ? 4 : 0)) {
          for (let j = 1; j < 11; j++) ctx.fillRect(cx + Math.round(dx*j/11), cy + Math.round(dy*j/11), 2, 2);
        }
      }
    }
    if (this.flag === 'c_rating_start') {
      lineTerminal(ctx, x + 5, y + 3, this.on ? 'linked' : 'call', p.time, 'panel');
    }
    if (expedition && p.def.zone === 'city') {
      safetySwitch(ctx, x + 5, y + 15, this.on, p.time);
      return;
    }
    // основание на болтах
    ctx.fillStyle = '#0d0716';
    ctx.fillRect(x - 1, y + 9, 12, 6);
    ctx.fillStyle = '#4a4a66';
    ctx.fillRect(x, y + 10, 10, 4);
    ctx.fillStyle = '#8a8aa8';
    ctx.fillRect(x, y + 10, 10, 1);
    ctx.fillStyle = '#d8d8f0';
    ctx.fillRect(x + 1, y + 12, 1, 1);
    ctx.fillRect(x + 8, y + 12, 1, 1);
    // рукоять: тёмный контур и светлая сталь
    const tx = x + (this.on ? 9 : 1);
    for (const [col, w] of [
      ['#0d0716', 4],
      ['#b8b8d0', 2],
    ] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x + 5, y + 10);
      ctx.lineTo(tx, y + 1);
      ctx.stroke();
    }
    ctx.fillStyle = '#2a2a3e';
    ctx.fillRect(x + 4, y + 9, 3, 2);
    // набалдашник: пока рычаг не тронут — пульсирует
    const pulse = this.on ? 0 : 0.5 + 0.5 * Math.sin(p.time * 0.12);
    const kx = x + (this.on ? 7 : -1);
    ctx.fillStyle = '#0d0716';
    ctx.fillRect(kx - 1, y - 2, 6, 6);
    ctx.fillStyle = this.on ? '#3fe0d0' : mix('#c8205a', '#ff7aa8', pulse);
    ctx.fillRect(kx, y - 1, 4, 4);
    ctx.fillStyle = this.on ? '#bff8ff' : '#ffd0e0';
    ctx.fillRect(kx, y - 1, 2, 1);
  }
  override lights(p: Play): void {
    if (this.flag === 'mill_clutch' || this.flag === 'mill_return') {
      p.lightLayer.add(this.cx, this.y - 2, 26, this.on ? '#a2caa0' : '#dab379', 0.35, 0.04);
      return;
    }
    if (expedition && this.on && (this.flag === 'l_lantern_lit' || this.flag === 'l_supply_live')) {
      const lamp = this.flag === 'l_lantern_lit';
      p.lightLayer.add(this.cx, this.y - (lamp ? 41 : 27), 68, lamp ? '#ff3349' : '#ffc353', 0.76, 0.06);
      return;
    }
    if (!this.on) p.lightLayer.add(this.x + 1, this.y + 1, 22, '#ff3d8b', 0.3, 0.2);
    else p.lightLayer.add(this.x + 9, this.y + 1, 16, '#3fe0d0', 0.25);
  }
}

/** Течение реки: сносит героя. */
export class Current extends Entity {
  private readonly initialFlow: number;
  private phaseTravel = 0;
  constructor(
    tx: number,
    ty: number,
    tw: number,
    th: number,
    public flow: number,
    readonly stopFlag: string | null = null,
    readonly reverseFlag: string | null = null,
    readonly readable = false,
    private readonly period = 0,
  ) {
    super();
    this.initialFlow = flow;
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = tw * TILE;
    this.h = th * TILE;
  }
  override update(p: Play): void {
    if (this.stopFlag && p.save.flags[this.stopFlag]) this.flow = 0;
    else if (this.reverseFlag) this.flow = (p.save.flags[this.reverseFlag] ? -1 : 1) * this.initialFlow;
    else if (this.period > 0) this.flow = phasedCurrent(this.initialFlow, this.period, this.t);
    if (this.period > 0) this.phaseTravel = (this.phaseTravel + this.flow) % (this.w * 4096);
    if (this.flow === 0 || this.readable) return;
    if (this.t % 3 === 0) {
      p.parts.spawn(this.x + p.rng.range(0, this.w), this.y + this.h - p.rng.range(2, 10), this.flow * 1.5, 0, 30, '#e0f8ff', 1, 0, PK.STREAK, 1);
    }
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    if (this.flow === 0 || this.readable) return;
    // сама вода — тайлы; здесь только бегущие по ней штрихи
    for (let i = 0; i < this.w; i += 6) {
      const o = Math.round(((this.t * this.flow * 2 + i) % this.w) + this.w) % this.w;
      ctx.fillStyle = rgba('#dffcff', 0.35 + 0.4 * (((i * 7) % 5) / 4));
      ctx.fillRect(x + o, y + 5 + ((i * 3) % 9), i % 12 === 0 ? 5 : 3, 1);
    }
  }

  // Draw after the water pass: flowing, broken ribbons stay legible at depth.
  renderEmit(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (!this.readable || this.flow === 0) return;
    const dir = Math.sign(this.flow);
    const wrap = (v: number, span: number): number => ((v % span) + span) % span;
    const blockers = [
      ...p.map.solids.filter(s => s.active),
      ...p.ents.filter(e => !e.dead && e.enemy),
      { x: p.player.x, y: p.player.y, w: p.player.body.w, h: p.player.body.h },
    ];
    ctx.save();
    // The current volume may overlap banks, islands and dry ledges.
    ctx.beginPath();
    for (let ty = Math.floor(this.y / TILE); ty < Math.ceil((this.y + this.h) / TILE); ty++) {
      for (let tx = Math.floor(this.x / TILE); tx < Math.ceil((this.x + this.w) / TILE); tx++) {
        if (p.map.raw(tx, ty) !== T.WATER) continue;
        const left = Math.max(this.x, tx * TILE), top = Math.max(this.y, ty * TILE);
        const right = Math.min(this.x + this.w, (tx + 1) * TILE);
        const bottom = Math.min(this.y + this.h, (ty + 1) * TILE);
        ctx.rect(x + left - this.x, y + top - this.y, right - left, bottom - top);
      }
    }
    ctx.clip();
    const pixel = (px: number, py: number, w: number, h: number, color: string): void => {
      px = Math.round(px); py = Math.round(py);
      const wx = this.x + px, wy = this.y + py;
      if (px < 1 || py < 1 || px + w >= this.w || py + h >= this.h) return;
      // Leave breathing room around silhouettes, including moving gates.
      if (blockers.some(b => wx < b.x + b.w + 3 && wx + w > b.x - 3 && wy < b.y + b.h + 3 && wy + h > b.y - 3)) return;
      ctx.fillStyle = color;
      ctx.fillRect(x + px, y + py, w, h);
    };
    // Layered advection: broad dim ribbons, silver threads and faster foam.
    // Long dissolving tails and bright leading droplets communicate direction.
    for (let row = 0; row < Math.ceil(this.h / 15); row++) {
      const baseline = 7 + row * 15;
      for (let i = 0; i < Math.ceil(this.w / 56); i++) {
        const seed = row * 37 + i * 71;
        const head = wrap(i * 56 + row * 23 + (seed * 13 % 31) + (this.period ? this.phaseTravel : this.t * this.flow) * (1.4 + row%3 * 0.15), this.w);
        const bend = (at: number): number => baseline + Math.sin((at + seed) * 0.058) * 2 + Math.cos(seed*3+this.t*0.032)*3;
        for (let k = 0; k < 6 + (seed%11); k++) {
          const px = head - dir * k * 3;
          pixel(px, bend(px), 4, 2, 'rgba(60,158,178,0.18)');
          if (k < 6) pixel(px, bend(px) - 1, 3, 1, k < 2 ? 'rgba(181,230,225,0.48)' : 'rgba(121,199,207,0.25)');
        }
        // A small rolling eddy opens into the streaming tail, never an arrow.
        if (seed % 7 === 0) {
          const cx = head - dir * 18, cy = bend(cx) + 2;
          for (let k = 0; k < 12; k++) {
            const angle = k * 0.38 + this.t * 0.035 * dir;
            const r = 1.5 + k * 0.26;
            pixel(cx + Math.cos(angle) * r * 1.6, cy + Math.sin(angle) * r, 2, 1, 'rgba(137,213,215,0.28)');
          }
        }
        const bx = wrap(i * 56 + seed + (this.period ? this.phaseTravel : this.t * this.flow) * 2.8, this.w);
        const by = baseline + 5 + Math.sin(this.t * 0.045 + seed) * 2;
        pixel(bx - dir * 7, by + 1, 5, 1, 'rgba(128,206,215,0.23)');
        pixel(bx - dir * 3, by, 3, 1, 'rgba(190,237,232,0.48)');
        pixel(bx, by, 1, 2, 'rgba(229,250,233,0.72)');
        if ((i + row) % 2 === 0) pixel(bx - dir * 2, by - 1, 2, 1, 'rgba(212,246,235,0.54)');
      }
    }
    ctx.restore();
  }
}

/** Камнепад: сверху периодически падают камни (с предупреждением). */
export class RockSpawner extends Entity {
  constructor(
    tx: number,
    ty: number,
    tw: number,
    readonly every: number,
    readonly stopFlag: string | null = null,
  ) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = tw * TILE;
    this.h = 8;
  }
  override update(p: Play): void {
    if ((!this.stopFlag || !p.save.flags[this.stopFlag]) && this.t % this.every === 0) {
      // целимся примерно в героя, если он под зоной
      const pl = p.player;
      let rx = this.x + p.rng.range(0, this.w - 10);
      if (pl.cx > this.x && pl.cx < this.x + this.w && p.rng.chance(0.6)) rx = pl.cx - 5 + p.rng.range(-20, 20);
      p.ents.push(new FallingRock(rx, this.y));
    }
  }
}

/**
 * Кадр, в который героя вёз какой-нибудь настил. Остальные настилы в этот кадр его разгон не трогают:
 * иначе тот, что стоит в списке позже, обнулял разгон, и прыжок с движущегося настила терял скорость.
 */
const carried = new WeakMap<Play, number>();

/** Движущаяся платформа (туда-обратно), переносит героя. */
export class MovingPlatform extends Entity {
  solid: Solid;
  ox: number;
  oy: number;
  constructor(
    p: Play,
    tx: number,
    ty: number,
    tw: number,
    readonly dxT: number,
    readonly dyT: number,
    readonly period: number,
  ) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.ox = this.x;
    this.oy = this.y;
    this.w = tw * TILE;
    this.h = 8;
    this.solid = addSolid(p, this.x, this.y, this.w, this.h, true);
  }
  override update(p: Play): void {
    const k = (1 - Math.cos((this.t / this.period) * Math.PI * 2)) / 2;
    const nx = Math.round(this.ox + this.dxT * TILE * k);
    const ny = Math.round(this.oy + this.dyT * TILE * k);
    const dx = nx - this.x;
    const dy = ny - this.y;
    const pl = p.player;
    const riding = pl.bottom === this.y && pl.x + pl.body.w > this.x && pl.x < this.x + this.w && pl.body.vy >= 0;
    this.x = nx;
    this.y = ny;
    this.solid.x = nx;
    this.solid.y = ny;
    this.solid.dx = dx;
    this.solid.dy = dy;
    if (riding) {
      if (dy !== 0) pl.body.moveY(p.map, dy);
      if (dx !== 0) pl.body.moveX(p.map, dx);
      if (dy < 0) pl.body.y = this.y - pl.body.h;
      pl.platformDx = dx;
      carried.set(p, p.time);
    } else if (carried.get(p) !== p.time) pl.platformDx = 0;
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    ctx.fillStyle='#0d0716';
    ctx.fillRect(x-1,y-1,this.w+2,this.h+2);
    const count=Math.ceil(this.w/TILE);
    for(let i=0;i<count;i++){
      const v=platformVariant(this.ox/TILE,this.oy/TILE,i,137);
      ctx.drawImage(platformTile(p.zone.id,i===0,i===count-1,v,true),x+i*TILE,y);
    }
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.y, 30, p.zone.top[0], 0.25);
  }
  /** В тёмных залах кромка светится сама, как у настилов (drawEdges в tiles.ts). */
  renderEmit(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const dark = p.lightLayer.darkness;
    if (dark < 0.45) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = mix(p.zone.top[0], '#ffffff', 0.4);
    ctx.globalAlpha = 0.6 * dark;
    ctx.fillRect(x, y, this.w, 1);
    ctx.globalAlpha = 0.22 * dark;
    ctx.fillRect(x, y + 1, this.w, 1);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}

/** Триггер-надпись в мире (короткая подсказка при входе в зону). */
export class HintZone extends Entity {
  shown = false;
  constructor(
    tx: number,
    ty: number,
    tw: number,
    th: number,
    readonly text: string,
    readonly needAbility: string | null,
    readonly afterBoss: string | null = null,
    readonly unlessFlag: string | null = null,
  ) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = tw * TILE;
    this.h = th * TILE;
  }
  /** Сколько кадров подсказка уже висит, пока герой стоит в зоне. */
  private held = 0;
  override onTouch(p: Play): void {
    if (this.unlessFlag && p.save.flags[this.unlessFlag]) return;
    if (this.shown) {
      // пока герой в зоне, подсказка не гаснет (новичку нужно время прочитать и попробовать) — но не вечно
      const t = p.toast;
      if (t && (t.raw ?? t.text) === this.text && t.t > 60 && ++this.held < 900) t.t = 60;
      return;
    }
    if (this.needAbility && !p.save.abilities.includes(this.needAbility as never)) return;
    if (this.afterBoss && (p.rush || (!p.save.bosses.includes(this.afterBoss) && !p.save.flags['boss:' + this.afterBoss]))) return;
    this.shown = true;
    p.toastMsg(this.text, '#9ae8ff');
  }
}

/**
 * Метка вертикального прохода в соседнюю комнату: бегущие шевроны в проёме пола или потолка.
 * Дыра в полу без метки — пропасть; с меткой — дорога. Над настилом подсказывает, как спрыгнуть.
 */
export class ExitMark extends Entity {
  /** Верх настила над проёмом (px) или -1. */
  private plank = -1;
  private tip = 0;
  /** Видимость шевронов 0..1. */
  private vis = 0;
  private nearT = 0;
  constructor(
    p: Play,
    cx: number,
    readonly dir: 1 | -1,
    /** Комната за проёмом. */
    readonly to = '',
    private readonly edgeY = dir > 0 ? p.map.ph : 0,
    private readonly available?: (p:Play)=>boolean,
  ) {
    super();
    this.w = 4 * TILE;
    this.h = 3 * TILE;
    this.x = cx - this.w / 2;
    this.y = edgeY - (dir > 0 ? this.h : 0);
    this.z = -1;
    if (dir > 0) {
      const tx = Math.floor(cx / TILE);
      for (let ty = edgeY / TILE - 1; ty >= edgeY / TILE - 6; ty--) if (p.map.get(tx, ty) === T.ONEWAY) this.plank = ty * TILE;
    }
  }
  private saddleHatch(p:Play):boolean{
    const [left,right,floor]=WATCH_SADDLE_LAYOUT.turn;
    return expedition&&!atlas&&!p.rush&&this.dir===1&&this.to===TURN_PLATFORM_ROOM&&this.edgeY===(floor+1)*TILE&&
      this.cx>=left*TILE&&this.cx<(right+1)*TILE&&isAuthoredWatchSaddle(p.def);
  }

  /**
   * Шевроны — подсказка для того, кто застрял, а не указатель с порога:
   * появляются, если герой давно в комнате или мнётся у самого проёма, и только пока за проёмом не был.
   */
  override update(p: Play): void {
    if((this.saddleHatch(p)&&!watchSaddleReturnReady(p.save))||this.available?.(p)===false){
      this.vis=this.tip=this.nearT=0;
      return;
    }
    this.t++;
    const pl = p.player;
    const known = p.save.visited.includes(this.to);
    const inward = this.dir * (this.edgeY - (this.dir > 0 ? pl.bottom : pl.y));
    const edge = inward >= -2 * TILE && inward < 7 * TILE;
    const near = Math.abs(pl.cx - this.cx) < EXIT_NEAR && edge;
    this.nearT = near ? this.nearT + 1 : 0;
    const show = !known && (p.roomTime > EXIT_PATIENCE || this.nearT > EXIT_LINGER);
    this.vis += ((show ? 1 : 0) - this.vis) * 0.06;
    const on = !known && this.plank >= 0 && pl.onGround && Math.abs(pl.cx - this.cx) < 30 && Math.abs(pl.bottom - this.plank) < 3 && this.nearT > EXIT_LINGER;
    this.tip += ((on ? 1 : 0) - this.tip) * 0.15;
  }
  /** Видны ли шевроны (для тестов и снимков). */
  get exitShown(): boolean {
    return this.vis > 0.5;
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const saddle=this.saddleHatch(p);
    if((saddle&&!watchSaddleReturnReady(p.save))||this.available?.(p)===false)return;
    const cx = Math.round(x + this.w / 2);
    if (this.vis > 0.03)
      for (let i = 0; i < 3; i++) {
        const a = (0.3 + 0.7 * Math.max(0, Math.sin(this.t * 0.09 - i * 0.9))) * this.vis;
        const yy = Math.round(this.dir > 0 ? y + this.h - 38 + i * 10 : y + 30 - i * 10);
        for (const [col, oy] of [
          [`rgba(12,6,22,${(0.6 * this.vis).toFixed(2)})`, 1],
          [rgba('#ffe9a8', a), 0],
        ] as const) {
          ctx.fillStyle = col;
          for (let k = 0; k < 6; k++) {
            const dy = (this.dir > 0 ? k : 5 - k) + oy;
            ctx.fillRect(cx - 6 + k, yy + dy, 2, 2);
            ctx.fillRect(cx + 4 - k, yy + dy, 2, 2);
          }
        }
      }
    if (this.tip > 0.05) {
      const ty = Math.round(this.plank - p.cam.y - 44 + (y - (this.y - p.cam.y)));
      const text=saddle||this.available?guidanceLocale(p.game.settings.lang,[
        'Удерживай {down}, чтобы спуститься',
        'Барои фуромадан {down}-ро нигоҳ дор',
        'Hold {down} to drop',
      ]):'Держи {down} — вниз';
      promptLabel(p, cx, ty, fillKeys(text, p.input), null, this.tip);
    }
  }
  override lights(p: Play): void {
    if(this.saddleHatch(p)&&!watchSaddleReturnReady(p.save))return;
    if (this.vis > 0.05) p.lightLayer.add(this.cx, this.dir > 0 ? this.y + this.h - 22 : 22, 34, '#ffd46b', 0.35 * this.vis, 0.1);
  }
}

/** Сколько кадров герой должен пробыть в комнате, чтобы шевроны показались сами (25 с). */
export const EXIT_PATIENCE = 60 * 25;
/** Сколько кадров помяться у самого проёма (1,2 с). */
export const EXIT_LINGER = 70;
const EXIT_NEAR = 44;

/** Тайник: первый вход засчитывается и остаётся в сохранении. */
export class SecretZone extends Entity {
  readonly key: string;
  constructor(p: Play, tx: number, ty: number, tw: number, th: number, key = "",readonly concealSense=false,
    private readonly entered?: (p:Play)=>boolean,private readonly notice?: (p:Play)=>string) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = tw * TILE;
    this.h = th * TILE;
    this.key = key || `secret:${p.def.id}:${tx},${ty}`;
  }
  override update(p: Play): void {
    if(this.entered&&!this.entered(p))return;
    if(!this.concealSense||p.fakeAlpha<.9)senseSpark(p,this,this.key);
  }
  override onTouch(p: Play): void {
    if((this.entered&&!this.entered(p))||p.save.collected.includes(this.key))return;
    p.save.collected.push(this.key);
    const [n, total] = secretsFound(p.save);
    p.toastMsg(this.notice?.(p)??`Тайник! Найдено ${n} из ${total}`, '#ffd46b');
    p.ring(this.cx, this.cy, 30, '#ffd46b', 20);
    sound.sfx('secret');
    if(this.entered)p.autosave();
  }
}

/** На каком расстоянии (px) «Чуткий фитиль» чует тайник. */
export const SENSE_R = 88;

/** «Чуткий фитиль»: рядом с ненайденным тайником от лампы летят искры — в его сторону — и тихо звенит. */
function senseSpark(p: Play, e: Entity, key: string): void {
  if (e.t % 10 !== 0 || !amuletOn(p, 'sense') || p.save.collected.includes(key)) return;
  const pl = p.player;
  const dx = Math.max(e.x, Math.min(e.x + e.w, pl.cx)) - pl.cx;
  const dy = Math.max(e.y, Math.min(e.y + e.h, pl.cy)) - pl.cy;
  const d = Math.hypot(dx, dy);
  if (d > SENSE_R) return;
  const k = d > 1 ? 1 / d : 0;
  p.parts.spawn(pl.cx + p.rng.range(-3, 3), pl.y + 4 + p.rng.range(-2, 2), dx * k * 1.1 + p.rng.range(-0.25, 0.25), dy * k * 1.1 - 0.2, 26, '#7dffb0', 1, 0, PK.GLOW, 0.96, 2);
  if (e.t % 80 === 0) sound.sfx('coin', 1.5 + (1 - d / SENSE_R) * 0.7, 0.16);
}

/** Вход в тайный ход, который числится за соседней комнатой: фитиль чует и его. */
export class Whisper extends Entity {
  constructor(tx: number, ty: number, tw: number, th: number, readonly key: string) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = tw * TILE;
    this.h = th * TILE;
  }
  override update(p: Play): void {
    senseSpark(p, this, this.key);
  }
}

/** Пузыри со дна: вода куда-то уходит. Единственная примета ложного дна. */
export class Bubbles extends Entity {
  constructor(tx: number, ty: number, tw: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = tw * TILE;
    this.h = TILE;
  }
  override update(p: Play): void {
    if (this.t % 11 !== 0) return;
    const cx = this.x + this.w / 2;
    p.parts.spawn(cx + p.rng.range(-9, 9), this.y + TILE - 2, p.rng.range(-0.06, 0.06), p.rng.range(-0.55, -0.35), 90, '#e4f6ff', this.t % 44 === 0 ? 2 : 1, -0.001, PK.SQUARE, 0.995, 2);
  }
}

/** Горячий ключ: над водой пар; постоишь в воде — она возвращает сердца. */
export class HotSpring extends Entity {
  private soak = 0;
  constructor(tx: number, ty: number, tw: number, th: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = tw * TILE;
    this.h = th * TILE;
  }
  override update(p: Play): void {
    if (this.t % 4 === 0) {
      p.parts.spawn(this.x + p.rng.range(3, this.w - 3), this.y + 5, p.rng.range(-0.12, 0.12), p.rng.range(-0.55, -0.25), 70, '#e8f6ff', 1, -0.002, PK.GLOW, 0.98, 2);
    }
    const pl = p.player;
    const inside = pl.inWater && pl.cx >= this.x && pl.cx < this.x + this.w && pl.bottom > this.y && pl.bottom <= this.y + this.h + 2;
    if (!inside || p.hp >= p.maxHearts) {
      this.soak = 0;
      return;
    }
    if (++this.soak < 60) return;
    this.soak = 0;
    p.heal(1);
    sound.sfx('healed');
    p.ring(pl.cx, pl.cy, 22, '#9ae8ff', 18);
    for (let i = 0; i < 10; i++) p.parts.spawn(pl.cx + p.rng.range(-8, 8), pl.bottom - p.rng.range(0, 12), 0, p.rng.range(-1.2, -0.4), 30, '#bff8ff', 1, 0, PK.GLOW);
    const lang = expedition && p.def.id === 'v_spring' ? p.game.settings.lang : 'ru';
    p.hintOnce('hint:spring', lang === 'tg' ? 'Чашмаи гарм шифо медиҳад. Дар об каме ист.'
      : lang === 'en' ? 'The hot spring heals. Stand in the water a little longer.'
      : 'Горячий ключ лечит. Постой в воде.', '#9ae8ff');
  }
}
