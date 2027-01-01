import {watchRearAscentReserved,watchRearAscentRing} from '../world/expedition-watch-rear';
import {trackAllows} from '../story/expedition-pamir-track-route';
import {RoofContact,RoofHardware,RoofMoonPanel,MOON_PURSE,MOON_SECRET,ROOF_FITTINGS,atRoofBench,roofWorkshopMounted,type RoofFitting} from './entities/roof-workshop';
import {spawnTugaiRework} from './entities/tugai-rework';
import {NeonEndSavePoint,neonEndMounted} from './entities/rim-neon-end';
import {NeonEndKeeper,neonEndKeeperMounted} from './entities/rim-neon-end-keeper';
import {RIM_NEON_END_ROOM,RIM_NEON_END_LAYOUT as NE241} from '../world/neon-rim-end-route';
import {RimNeonCacheSeam,RimNeonCacheClaim,neonCacheSeamMounted,neonCacheClaimMounted} from './entities/rim-neon-cache';
import {RIM_NEON_CACHE_ROOM,RIM_NEON_CACHE_LAYOUT as NC242} from '../world/neon-rim-cache-route';
import {RimNeonRoadTrial,neonRoadMounted} from './entities/rim-neon-road';
import {RIM_NEON_ROAD_LAYOUT as NR240} from '../world/neon-rim-road-route';
import {neonRoadLinked} from '../story/expedition-neon-road-route';
import {RimEchoCacheSeam,RimEchoCacheTrial,echoCacheSeamMounted,echoCacheTrialMounted} from './entities/rim-echo-cache';
import {RIM_ECHO_CACHE_ROOM,RIM_ECHO_CACHE_LAYOUT as EC239} from '../world/echo-rim-cache-route';
import {RimEchoEndTrial,echoEndMounted} from './entities/rim-echo-end';
import {RIM_ECHO_END_LAYOUT as EE238} from '../world/echo-rim-end-route';
import {RimEchoRoadTrial,echoRoadMounted} from './entities/rim-echo-road';
import {RIM_ECHO_ROAD_LAYOUT as ER237} from '../world/echo-rim-road-route';
import {RimCloudCacheSeam,RimCloudCacheTrial,cloudCacheSeamMounted,cloudCacheTrialMounted} from './entities/rim-cloud-cache';
import {RIM_CLOUD_CACHE_ROOM,RIM_CLOUD_CACHE_LAYOUT as CC236} from '../world/cloud-rim-cache-route';
import {CloudEndKeeper,cloudEndKeeperMounted} from './entities/rim-cloud-end-keeper';
import {RIM_CLOUD_END_ROOM,RIM_CLOUD_END_LAYOUT as CE235} from '../world/cloud-rim-end-route';
import {CloudEndSavePoint,cloudEndMounted} from './entities/rim-cloud-end';
import {RimCloudRoadTrial,cloudRoadTrialMounted} from './entities/rim-cloud-road-trial';
import {RIM_CLOUD_ROAD_LAYOUT as CL} from '../world/cloud-rim-road-route';
import {RimRiverCacheSeam,RimRiverCacheClaim,riverCacheSeamMounted,riverCacheClaimMounted} from './entities/rim-river-cache';
import {RIM_RIVER_CACHE_ROOM,RIM_RIVER_CACHE_LAYOUT as RVC} from '../world/river-rim-cache-route';
import {RIM_RIVER_END_ROOM,RIM_RIVER_END_LAYOUT as RE} from '../world/river-rim-end-route';
import {RiverEndSavePoint,riverEndMounted} from './entities/rim-river-end';
import {RiverEndFerryman,riverEndFerrymanMounted} from './entities/rim-river-end-ferryman';
import {RimRiverRoadTrial,riverRoadTrialMounted} from './entities/rim-river-road-trial';
import {RIM_RIVER_ROAD_LAYOUT as RR} from '../world/river-rim-road-route';
import {RimCourtCacheSeam,RimCourtCacheClaim,courtCacheSeamMounted,courtCacheClaimMounted} from './entities/rim-court-cache';
import {RIM_COURT_CACHE_ROOM,RIM_COURT_CACHE_LAYOUT as CC} from '../world/court-rim-cache-route';
import {RimCourtEndTrial,courtEndMounted} from './entities/rim-court-end';
import {RIM_COURT_END_LAYOUT as CE} from '../world/court-rim-end-route';
import {RimCourtRoadTrial,courtRoadMounted} from './entities/rim-court-road';
import {RIM_COURT_ROAD_LAYOUT as CR} from '../world/court-rim-road-route';
import {RimWindCacheSeam,RimWindCacheClaim,windCacheSeamMounted,windCacheClaimMounted} from './entities/rim-wind-cache';
import {RIM_WIND_CACHE_ROOM,RIM_WIND_CACHE_LAYOUT as WC} from '../world/wind-rim-cache-route';
import {RIM_WIND_END_ROOM,RIM_WIND_END_LAYOUT as WE} from '../world/wind-rim-end-route';
import {RimWindEndTrial,WindEndSavePoint,windEndMounted} from './entities/rim-wind-end';
import {RIM_WIND_ROAD_LAYOUT as WR} from '../world/wind-rim-road-route';
import {RimWindRoadTrial,windRoadMounted} from './entities/rim-wind-road';
import {RIM_SHIFT_CACHE_LAYOUT as SC} from '../world/shift-rim-cache-route';
import {RimShiftCacheSeam,RimShiftCacheClaim,shiftCacheSeamMounted,shiftCacheClaimMounted} from './entities/rim-shift-cache';
import {getRoom} from '../world/world';
import {RIM_SHIFT_END_ROOM,RIM_SHIFT_END_LAYOUT as SE} from '../world/shift-rim-end-route';
import {RimShiftGul,shiftGulMounted} from './entities/rim-shift-gul';
import {RIM_SHIFT_ROAD_LAYOUT as SR} from '../world/shift-rim-road-route';
import {RimShiftRoadTrial,shiftRoadTrialMounted} from './entities/rim-shift-road-trial';
import {RIM_KILN_CACHE_LAYOUT as KC} from '../world/kiln-rim-cache-route';
import {RimKilnCacheTrial,kilnCacheTrialMounted} from './entities/rim-kiln-cache-trial';
import {RIM_KILN_END_LAYOUT as KE} from '../world/kiln-rim-end-route';
import {RimKilnEndTrial,kilnEndTrialMounted} from './entities/rim-kiln-end-trial';
import {RIM_KILN_ROAD_LAYOUT as KR} from '../world/kiln-rim-road-route';
import {RimKilnRoadTrial,kilnRoadTrialMounted} from './entities/rim-kiln-road-trial';
import {RIM_MIRROR_CACHE_LAYOUT as MC} from '../world/mirror-cache-route';
import {RimMirrorCacheTrial,mirrorCacheTrialMounted} from './entities/rim-mirror-cache-trial';
import {RIM_MIRROR_END_LAYOUT as ME} from '../world/mirror-end-route';
import {RimMirrorEndTrial,mirrorEndTrialMounted} from './entities/rim-mirror-end-trial';
import {RIM_MIRROR_ROAD_LAYOUT as MR} from '../world/mirror-road-route';
import {RimMirrorRoadTrial,mirrorRoadTrialMounted} from './entities/rim-mirror-road-trial';
import {RIM_RIDGE_CACHE_LAYOUT as RC} from '../world/ridge-cache-route';
import {RimRidgeCacheSeam,RimRidgeCacheClaim,ridgeCacheSeamMounted,ridgeCacheClaimMounted} from './entities/rim-ridge-cache';
import {RIM_RIDGE_END_LAYOUT} from '../world/ridge-end-route';
import {RimRidgeCapricorn,ridgeBossMounted} from './entities/rim-ridge-boss';
import {RIM_RIDGE_LAYOUT} from '../world/ridge-route';
import {RimRidgeTrial,ridgeTrialMounted} from './entities/rim-ridge-trial';
import {FannPaperTrial,paperTrialMounted} from './entities/fann-paper-trial';
import {FANN_PAPER_LAYOUT} from '../world/paper-route';
import {TugaiWhisperTrial,whisperTrialMounted} from './entities/tugai-whisper-trial';
import {TUGAI_WHISPER_LAYOUT} from '../world/whisper-route';
import {PamirMailbagTrial,mailbagTrialMounted} from './entities/pamir-mailbag-trial';
import {PAMIR_MAILBAG_LAYOUT} from '../world/mailbag-route';
import {PamirCopperTrial,copperTrialMounted} from './entities/pamir-copper-trial';
import {PAMIR_COPPER_LAYOUT} from '../world/copper-route';
import {UnderNegativeTrial,negativeTrialMounted} from './entities/under-negative-trial';
import {UNDER_NEGATIVE_LAYOUT} from '../world/negative-route';
import {FannGlassTrial,glassTrialMounted} from './entities/fann-glass-trial';
import {FANN_GLASS_LAYOUT} from '../world/glass-route';
import {RuinsCoinTrial,coinTrialMounted} from './entities/ruins-coin-trial';
import {RUINS_COIN_LAYOUT} from '../world/coin-route';
import {RuinsPalmTrial,palmTrialMounted} from './entities/ruins-palm-trial';
import {RUINS_PALM_LAYOUT} from '../world/palm-route';
import {AshtClosetTrial,closetTrialMounted} from './entities/asht-closet-trial';
import {ASHT_CLOSET_LAYOUT} from '../world/asht-closet-route';
import {VarzobLinenTrial,linenTrialMounted} from './entities/varzob-linen-trial';
import {VARZOB_LINEN_LAYOUT} from '../world/linen-route';
import {PamirTrackSnow,trackSnowMounted} from './entities/pamir-track-snow';
import {PAMIR_TRACK10_LAYOUT} from '../world/pamir-track10-route';
import {PamirTrackLee,trackLeeMounted} from './entities/pamir-track-lee';
import {PAMIR_TRACK09_LAYOUT} from '../world/pamir-track09-route';
import {PamirTrackShadow,trackShadowMounted} from './entities/pamir-track-shadow';
import {PAMIR_TRACK08_LAYOUT} from '../world/pamir-track08-route';
import {PamirTrackContinuous,trackContinuousMounted} from './entities/pamir-track-continuous';
import {PAMIR_TRACK07_LAYOUT} from '../world/pamir-track07-route';
import {PamirTrackRings,trackRingsMounted} from './entities/pamir-track-rings';
import {PAMIR_TRACK06_LAYOUT} from '../world/pamir-track06-route';
import {PamirTrackIceRebound,trackIceReboundMounted} from './entities/pamir-track-ice-rebound';
import {PAMIR_TRACK05_LAYOUT} from '../world/pamir-track05-route';
import {PamirTrackOverhang,trackOverhangMounted} from './entities/pamir-track-overhang';
import {PAMIR_TRACK04_LAYOUT} from '../world/pamir-track04-route';
import {PAMIR_TRACK03_LAYOUT} from '../world/pamir-track03-route';
import {PamirTrackGlove,trackGloveMounted} from './entities/pamir-track-glove';
import {PAMIR_TRACK02_LAYOUT} from '../world/pamir-track02-route';
import {PamirTrackGust,trackGustMounted} from './entities/pamir-track-gust';
import {PAMIR_TRACK_LAYOUT} from '../world/pamir-track-route';
import {PamirTrackTrial,trackTrialMounted} from './entities/pamir-track-trial';
import {LAKE_CHIME_LAYOUT} from '../world/lake-chime-route';
import {LakeChimeTrial,lakeChimeMounted} from './entities/lake-chime-trial';
import {ASHT_WHEEL_LAYOUT} from '../world/asht-wheel-route';
import {AshtWheelTrial,ashtWheelTrialMounted} from './entities/asht-wheel-trial';
import {TUGAI_MOOR_LAYOUT} from '../world/moor-route';
import {TugaiMoorTrial,moorTrialMounted} from './entities/tugai-moor-trial';
import {MoorFare,moorFareMounted} from './entities/tugai-moor-fare';
import {TUGAI_COTTON_LAYOUT} from '../world/cotton-route';
import {TugaiCottonTrial,cottonTrialMounted} from './entities/tugai-cotton-trial';
import {TUGAI_NET_LAYOUT} from '../world/net-route';
import {TugaiNetTrial,netTrialMounted} from './entities/tugai-net-trial';
import {LAKE_DOOR_LAYOUT,isAuthoredLakeDoor} from '../world/lake-door';
import {LakeDoorHook,LakeDoorTrial,lakeDoorTrialMounted} from './entities/lake-door-trial';
import {lakeDoorHookMounted} from '../story/expedition-lake-door-route';
import {FANN_WAVES_LAYOUT,isAuthoredFannWaves} from '../world/fann-waves';
import {FannWavesTrial,fannWavesMountValid} from './entities/fann-waves-trial';
import {FANN_CHAIN_LAYOUT,isAuthoredFannChain} from '../world/fann-chain';
import {FannChainTrial} from './entities/fann-chain-trial';
import {FANN_PIPE_LAYOUT,isAuthoredFannPipe} from '../world/fann-pipe';
import {FannPipeTrial} from './entities/fann-pipe-trial';
import {FANN_TOOLS_LAYOUT,isAuthoredFannTools} from '../world/fann-tools';
import {FannToolsSort} from './entities/fann-tools-sort';
import {isAuthoredFannSump,FANN_SUMP_LAYOUT,FANN_SUMP_SERVICE,fannSumpServiceMounted,fannSumpServiceSignRole} from '../world/fann-sump';
import {isAuthoredUnderLamp,UNDER_LAMP_LAYOUT} from '../world/under-lamp-route';
import {UnderLampTrial} from './entities/under-lamp-trial';
import {isAuthoredUnderCut,UNDER_CUT_LAYOUT} from '../world/under-cut-route';
import {UnderCutRecords} from './entities/under-cut-records';
import { isAuthoredUnderWaves,UNDER_WAVES_LAYOUT } from '../world/under-waves-route';
import { UnderWavesTrial } from './entities/under-waves-trial';
import { isAuthoredRetake,RETAKE_LAYOUT } from '../world/retake-route';
import { RetakeTrace } from './entities/retake-trace';
import { isAuthoredChalk,CHALK_LAYOUT } from '../world/chalk-route';
import { ChalkEcho } from './entities/chalk-echo';
import { isAuthoredFrame,FRAME_LAYOUT } from '../world/frame-route';
import { FrameView } from './entities/frame-view';
import { isAuthoredLakeHorn,LAKE_HORN_LAYOUT } from '../world/lake-horn-route';
import { LakeHornEcho } from './entities/lake-horn-echo';
import { isAuthoredBird,BIRD_LAYOUT } from '../world/bird-route';
import { BirdLookout } from './entities/bird-lookout';
import { TEA_LAYOUT,isAuthoredTea } from '../world/tea-route';
import { TeaRest } from './entities/tea-rest';
import { HORN_LAYOUT,isAuthoredHorn } from '../world/horn-route';
import { HornCall } from './entities/horn-call';
import { CLOUD_PASTURE_LAYOUT,isAuthoredCloudPasture } from '../world/cloud-pasture-route';
import { CloudLookout } from './entities/cloud-lookout';
import { SHEARS_LAYOUT,isAuthoredShears } from '../world/shears-route';
import { ShearsYard } from './entities/shears-yard';
import { SATCHEL_LAYOUT,isAuthoredSatchel } from '../world/satchel-route';
import { ShepherdSatchel } from './entities/shepherd-satchel';
import { STEP_LAYOUT,isAuthoredSaltStep } from '../world/salt-step-route';
import { SaltStudy } from './entities/salt-study';
import { WOOL_LAYOUT,isAuthoredWool } from '../world/wool-route';
import { WoolYard } from './entities/wool-yard';
import { KILN_LAYOUT,isAuthoredKiln } from '../world/kiln-route';
import { KilnTrial } from './entities/kiln-trial';
import { REST_LAYOUT,isAuthoredRest } from '../world/rest-route';
import { PotterRest } from './entities/potter-rest';
import { VAULT_LAYOUT,isAuthoredVault } from '../world/vault-route';
import { VaultWorkshop } from './entities/vault-workshop';
import { LINE_LAYOUT,isAuthoredLine } from '../world/line-route';
import { LineSighting } from './entities/line-sighting';
import { DYE_LAYOUT,isAuthoredDye } from '../world/dye-route';
import { isAuthoredGateInside } from '../world/sogd-evacuation';
import { DyeTable,DyeWestNotice } from './entities/dye-table';
import { ASH_LAYOUT,isAuthoredAsh } from '../world/ash-route';
import { AshSamples,AshWorkbench } from './entities/ash-workbench';
import { claySkin } from '../story/expedition-clay-route';
import { CLAY_LAYOUT,isAuthoredClay } from '../world/clay-route';
import { ClayMatrix } from './entities/clay-matrix';
import { HISOR_TOWER_LAYOUT,hisorTowerStorySeal,TOWER_SIGNAL,TOWER_SIGNAL_ENTS,towerSignalMounted,towerSignalRole,towerSignalDescriptor } from '../world/expedition-hisor-tower';
import { TowerSignalBasket,towerSignalEntered } from './entities/tower-signal';
import { WAVES_LAYOUT,isAuthoredWaves } from '../world/waves-route';
import { TugaiWavesTrial } from './entities/tugai-waves';
import { SHEARS_TALLY,shearsTallyMounted,shearsTallyEntered } from '../world/expedition-shears';
import { SPOOR_LAYOUT,isAuthoredSpoor } from '../world/spoor-route';
import { TugaiNestBoar, TugaiNestPerch, TugaiNestTwigs } from './entities/tugai-nest';
import { EMPTY_NEST_LAYOUT, isAuthoredEmptyNest } from '../world/empty-nest-route';
import { SplitShoreMark } from './entities/split-shore-mark';
import { SPLIT_LAYOUT, isAuthoredSplit } from '../world/split-route';
import { ReedBundle } from './entities/reed-bundle';
import { REED_LAYOUT, isAuthoredReedBundles } from '../world/reed-bundles-route';
import { OpticsShaftControl, OpticsShaftStatus } from './entities/optics-shaft';
import { LENS_GATE, LENS_LAYOUT, isAuthoredLens } from '../world/lens-route';
import { isAuthoredObservatory } from '../world/expedition-observatory';
import { NestLedgeLantern } from './entities/nest-ledge-lantern';
import { LOW_LAYOUT, isAuthoredLow } from '../world/low-route';
import { VaneDock, VaneMeasure } from './entities/shepherd-vane';
import { VANE_LAYOUT, isAuthoredVane } from '../world/vane-route';
import { DryerBelt, DryerGear, DryerLadder } from './entities/dryer-mechanism';
import { BRAKE_LAYOUT, isAuthoredBrake } from '../world/brake-route';
import { FlumeDrive,FlumeLowerShaft } from './entities/flume-drive';
import { isAuthoredCloudWheel } from '../world/expedition-cloud-wheel';
import { FLUME_LAYOUT,isAuthoredFlume } from '../world/flume-route';
import { SitoraLens,SpyShoreGate } from './entities/sitora-lens';
import { SPY_LAYOUT,isAuthoredSpy } from '../world/spy-route';
import { RiggerKnot,RiggerFloatPost } from './entities/rigger';
import { RIGGER_LAYOUT,isAuthoredRigger } from '../world/rigger-route';
import { FannOiler,FannOilerBell } from './entities/fann-oiler';
import { OILER_LAYOUT,isAuthoredOiler } from '../world/oiler-route';
import { SILL_LAYOUT, isAuthoredSill } from '../world/sill-route';
import { WATERMARK_COINS,WATERMARK_PURSE,watermarkOpened } from '../story/expedition-watermark';
import { SillEchoes } from './entities/sill-echoes';
import { RESONANCE_LIFT_LAYOUT, isAuthoredResonanceLift } from '../world/resonance-lift-route';
import { ResonanceLift } from './entities/resonance-lift';
import {UNDER_HALL_LAYOUT,UNDER_HALL_PURSE,isAuthoredUnderHall,underHallCacheEntered} from '../world/under-hall-route';
import {ASHT_FOLD_HEART,ASHT_FOLD_LAYOUT,ashtFoldHeartEntered,ashtFoldKhurshedWon,isAuthoredAshtFold} from '../world/asht-fold-route';
import {ASHT_ORCHARD_PURSES,ashtOrchardCacheEntered,isAuthoredAshtOrchard} from '../world/asht-orchard-route';
import {ASHT_SALT_LAYOUT,ASHT_SALT_PURSE,ashtSaltCacheEntered,isAuthoredAshtSalt} from '../world/asht-salt-route';
import {ASHT_PASTURE_LAYOUT,ASHT_PASTURE_PURSE,ashtPastureCacheEntered,isAuthoredAshtPasture} from '../world/asht-pasture-route';
import {isAuthoredAshtTrail,ashtTrailEntered,ASHT_TRAIL_LAYOUT,ASHT_TRAIL_SECRET} from '../world/asht-trail-route';
import {isAuthoredTugaiHeart,tugaiAlbastyWon,tugaiHeartCacheEntered,TUGAI_HEART_COINS,TUGAI_HEART_LAYOUT,TUGAI_HEART_VESSEL} from '../world/tugai-heart-route';
import {isAuthoredTugaiOxbow,oxbowCacheEntered,oxbowVesselEntered,TUGAI_OXBOW_COINS,TUGAI_OXBOW_LAYOUT,TUGAI_OXBOW_SECRET,TUGAI_OXBOW_VESSEL} from '../world/tugai-oxbow-route';
import {isAuthoredTugaiDen,tugaiBoarWon,tugaiDenHeartEntered,TUGAI_DEN_HEART,TUGAI_DEN_LAYOUT} from '../world/tugai-den-route';
import {isAuthoredTugaiSwamp,swampHeartEntered,TUGAI_SWAMP_HEART,TUGAI_SWAMP_LAYOUT} from '../world/tugai-swamp-route';
import {isAuthoredTugaiPoplars,poplarCacheEntered,TUGAI_POPLAR_PURSES} from '../world/tugai-poplar-route';
import {CAMP_LEDGE_SEAL_FLAG,isPamirCampLedge,LEDGE_CAMP_FACE} from '../world/pamir-camp-route';
import {CAMP_REST,isAuthoredRestCamp} from '../world/pamir-camp-rest';
import {PamirCampCloth} from './entities/pamir-camp-cloth';
import {GLACIER_HEART,glacierHeartRevealed,isAuthoredGlacier} from '../world/expedition-glacier-heart';
import {MADINA_LETTER_WORDS} from '../story/expedition-pamir-road';
import {PamirRoadTruck} from './entities/pamir-road-truck';
import {PAMIR_ROAD_CACHE,PAMIR_ROAD_TRUCK,isAuthoredPamirRoad,pamirRoadCacheEntered} from '../world/pamir-road-letter';
import {FANN_BOLT_LEVER,isAuthoredFannBolt} from '../world/fann-bolt';
import {FANN_DRAIN_LATCH} from '../world/fann-drain';
import {FannBoltLever} from './entities/fann-bolt-lever';
import {FANN_AIR_EMITTER,isAuthoredFannAir} from '../world/fann-air-pockets';
import {FannAirBubbles} from './entities/fann-air-bubbles';
import {CHASM_SENTRY,isAuthoredChasm} from '../world/chasm-route';
import {GLOW_CACHE,glowCacheEntered,isAuthoredGlow} from '../world/glow-canonical';
import { BAT_HALL_LAYOUT, BAT_PURSE, isAuthoredBatHall } from '../world/expedition-bat-hall';
import { isAuthoredMine,mineCacheEntered,MINE_CACHE,MINE_HATCH,MINE_HATCH_FLAG,mineCounterweightRole,mineCounterweightExact,mineCounterweightMounted } from '../world/mine-hatch';
import { MineCounterweight,MineCounterweightGate } from './entities/mine-counterweight';
import { MineHatchLever } from './entities/mine-hatch-lever';
import { isAuthoredPool,POOL_HEART,POOL_HEART_KEY,poolHeartRevealed } from '../world/pool-heart';
import { isAuthoredPierCaissons } from '../world/expedition-pier-caissons';
import { isAuthoredRuinsWell } from '../world/expedition-ruins-well';
import { isAuthoredEagleNest } from '../world/expedition-eagle-nest';
import { MILL_DRIVE_RETURN,isAuthoredMillDrive } from '../world/expedition-mill-drive';
import { MILL_COUNTERWEIGHT_CLUTCH,isAuthoredMillCounterweight } from '../world/expedition-mill-counterweight';
import { isAuthoredMillSluice } from '../world/expedition-mill-sluice';
import { isAuthoredMillStore } from '../world/expedition-mill-store';
import { MillBalance,MillHoist,MillTray } from './entities/mill';
import { ReedRustle } from './entities/reed-rustle';
import { isAuthoredReedSea } from '../world/expedition-reed-sea';
import { PostBasket,PostBasketLever } from './entities/post-basket';
import { isAuthoredPostBasket } from '../world/expedition-post-basket';
import { WatchGullyFlap } from './entities/watch-gully-flap';
import { GullyReliefVent } from './entities/gully-relief-vent';
import { GULLY_VENTS,gullyReliefMounted,isAuthoredIceGully } from '../world/expedition-ice-gully';
import { isAuthoredTurnPlatform } from '../world/expedition-turn-platform';
import { TurnDeck, TurnPedal } from './entities/turn-platform';
import { isAuthoredFabricSail } from '../world/expedition-fabric-sail';
import { FabricSail } from './entities/fabric-sail';
import { atlas, expedition } from '../world/expedition-mode';
import { isAuthoredCrystal } from '../world/crystal-route';
import { MarketLift, Cloth, PostCradle } from './entities/expedition';
import { isAuthoredFannSaltLift } from '../world/fann-salt-lift';
import { isAuthoredWaterGauge } from '../world/expedition-water-gauge';
import {isAuthoredSharifShop,SHARIF_SHOP_LAYOUT} from '../world/sharif-shop-route';
import {ExpeditionSharif} from './entities/sharif';
import { isAuthoredMillRoof } from '../world/expedition-mill-roof';
import { MillRoofRig } from './entities/mill-roof-rig';
import { isAuthoredWindWhistle } from '../world/expedition-wind-whistle';
import { WindWhistlePost, WindWhistleVeil } from './entities/wind-whistle-post';
import { SHELTER_REPAIR_NOOK,isAuthoredStoneShelter,shelterRepairNookMounted } from '../world/expedition-stone-shelter';
import { ShelterRepairMarks,ShelterRibbons } from './entities/shelter-ribbons';
import { isAuthoredBeachOverlook } from '../world/expedition-beach-overlook';
import { BeachSafety, BeachShoreWindow } from './entities/beach-safety';
import { isAuthoredUpperPier,UPPER_PIER_NET } from '../world/expedition-upper-pier';
import { UpperPierCrane } from './entities/upper-pier-crane';
import { WaterGaugeRope } from './entities/water-gauge-rope';
import { FannSaltCage, FannSaltCall } from './entities/fann-salt-lift';
import { BELLOWS_HAUL,isAuthoredFannBellows } from '../world/fann-bellows';
import { BellowsHaul,BellowsHaulRail } from './entities/bellows-haul';
import { FannBellows } from './entities/fann-bellows';
/** Фабрика сущностей по описанию из данных комнаты. */
import { TILE } from '../config';
import type { EntDef } from '../world/room';
import type { Entity } from './entity';
import type { Play } from './play';
import type { Ability } from './player';
import { Bat, CrystalBug, ENEMY_TYPES, Wisp } from './entities/enemies';
import { ELITE_KINDS } from './entities/elites';
import { Anchor, RearAscentAnchor, CoinCache, Crystal, itemKey, LightBolt, SavePoint, ShadeCoins, Shrine, Sign, Upgrade } from './entities/items';
import { Current, Gate, HintZone, Lamp, Lever, MovingPlatform, NeonSign, RockSpawner, Bubbles, HotSpring, Whisper, SecretZone, type GateStyle } from './entities/mech';
import { spawnExtra } from './spawnextra';
import { isSolid, T } from '../engine/tilemap';
import { tuneEnemy } from './tune';

const num = (v: unknown, d: number): number => (typeof v === 'number' ? v : d);
const str = (v: unknown, d: string): string => (typeof v === 'string' ? v : d);

export function spawnEntity(def: EntDef, p: Play): Entity | null {
  const { x, y } = def;
  if(watchRearAscentReserved(p.def,def))return def.type==='anchor'&&def.watchRearAscent===true&&
    expedition&&!atlas&&!p.rush&&trackAllows(p.save)&&watchRearAscentRing(p.def,x,y)?new RearAscentAnchor(x,y):null;
  const collected = (kind: string): string | null => {
    const key = str(def.key, itemKey(p, x, y, kind));
    return p.save.collected.includes(key) ? null : key;
  };
  const signalRole=towerSignalRole(p.def,def);
  if(signalRole){
    if(!expedition||atlas||p.rush||!towerSignalMounted(p.def)||!towerSignalDescriptor(def,signalRole))return null;
    if(signalRole==='basket')return new TowerSignalBasket(p);
    if(signalRole==='purse'){
      const key=collected('coins');
      return key?new CoinCache(x,y,TOWER_SIGNAL.amount,key,true,host=>
        !host.save.collected.includes(key)&&towerSignalEntered(host)):null;
    }
    const n=TOWER_SIGNAL_ENTS.note,lang=p.game?.settings.lang;
    return new Sign(x,y,lang==='tg'?n.textTg:lang==='en'?n.textEn:n.text,true,null,towerSignalEntered);
  }
  switch (def.type) {
    case 'tugaiRework': return expedition&&!atlas&&!p.rush?spawnTugaiRework(p,def.part,x,y):null;
    case 'rimShiftCacheSeam':
      return expedition&&!atlas&&!p.rush&&x===SC.control[0]&&y===SC.control[1]&&p.def.ents?.filter(e=>e.type==='rimShiftCacheSeam').length===1&&shiftCacheSeamMounted(p)?new RimShiftCacheSeam():null;
    case 'rimShiftCacheClaim':
      return expedition&&!atlas&&!p.rush&&x===SC.claim[0]&&y===SC.claim[1]&&p.def.ents?.filter(e=>e.type==='rimShiftCacheClaim').length===1&&shiftCacheClaimMounted(p)?new RimShiftCacheClaim(p):null;
    case 'rimCourtEndTrial':
      return expedition&&!atlas&&!p.rush&&x===CE.control[0]&&y===CE.control[1]&&p.def.ents?.filter(e=>e.type==='rimCourtEndTrial').length===1&&courtEndMounted(p)?new RimCourtEndTrial():null;
    case 'rimCourtCacheSeam': {const cache=getRoom(RIM_COURT_CACHE_ROOM);return expedition&&!atlas&&!p.rush&&x===CC.control[0]&&y===CC.control[1]&&p.def.ents?.filter(e=>e.type==='rimCourtCacheSeam').length===1&&courtCacheSeamMounted(p,cache)?new RimCourtCacheSeam(cache):null;}
    case 'rimCourtCacheClaim': {const road=getRoom('rim_court_road');return expedition&&!atlas&&!p.rush&&x===CC.claim[0]&&y===CC.claim[1]&&p.def.ents?.filter(e=>e.type==='rimCourtCacheClaim').length===1&&courtCacheClaimMounted(p,road)?new RimCourtCacheClaim(p,road):null;}
    case 'rimCourtRoadTrial':
      return expedition&&!atlas&&!p.rush&&x===CR.control[0]&&y===CR.control[1]&&p.def.ents?.filter(e=>e.type==='rimCourtRoadTrial').length===1&&courtRoadMounted(p,getRoom(RIM_COURT_CACHE_ROOM))?new RimCourtRoadTrial(getRoom(RIM_COURT_CACHE_ROOM)):null;
    case 'rimWindCacheSeam': {const cache=getRoom(RIM_WIND_CACHE_ROOM);return expedition&&!atlas&&!p.rush&&x===WC.control[0]&&y===WC.control[1]&&p.def.ents?.filter(e=>e.type==='rimWindCacheSeam').length===1&&windCacheSeamMounted(p,cache)?new RimWindCacheSeam(cache):null;}
    case 'rimWindCacheClaim': {const road=getRoom('rim_wind_road');return expedition&&!atlas&&!p.rush&&x===WC.claim[0]&&y===WC.claim[1]&&p.def.ents?.filter(e=>e.type==='rimWindCacheClaim').length===1&&windCacheClaimMounted(p,road)?new RimWindCacheClaim(p,road):null;}
    case 'rimWindEndTrial':
      return expedition&&!atlas&&!p.rush&&x===WE.control[0]&&y===WE.control[1]&&p.def.ents?.filter(e=>e.type==='rimWindEndTrial').length===1&&windEndMounted(p)?new RimWindEndTrial(p):null;
    case 'rimWindRoadTrial':
      return expedition&&!atlas&&!p.rush&&x===WR.control[0]&&y===WR.control[1]&&p.def.ents?.filter(e=>e.type==='rimWindRoadTrial').length===1&&windRoadMounted(p,getRoom(RIM_WIND_CACHE_ROOM))?new RimWindRoadTrial(getRoom(RIM_WIND_CACHE_ROOM)):null;
    case 'rimShiftGul':
      return expedition&&!atlas&&!p.rush&&x===SE.boss[0]&&y===SE.boss[1]&&p.def.ents?.filter(e=>e.type==='rimShiftGul').length===1&&shiftGulMounted(p)?new RimShiftGul(p):null;
    case 'rimShiftRoadTrial': {
      const end=getRoom(RIM_SHIFT_END_ROOM);
      return expedition&&!atlas&&!p.rush&&x===SR.control[0]&&y===SR.control[1]&&p.def.ents?.filter(e=>e.type==='rimShiftRoadTrial').length===1&&shiftRoadTrialMounted(p,end)?new RimShiftRoadTrial(p,end):null;
    }
    case 'rimKilnCacheTrial':
      return expedition&&!atlas&&!p.rush&&x===KC.control[0]&&y===KC.control[1]&&p.def.ents?.filter(e=>e.type==='rimKilnCacheTrial').length===1&&kilnCacheTrialMounted(p)?new RimKilnCacheTrial(p):null;
    case 'rimKilnEndTrial':
      return expedition&&!atlas&&!p.rush&&x===KE.control[0]&&y===KE.control[1]&&p.def.ents?.filter(e=>e.type==='rimKilnEndTrial').length===1&&kilnEndTrialMounted(p)?new RimKilnEndTrial(p):null;
    case 'rimKilnRoadTrial':
      return expedition&&!atlas&&!p.rush&&x===KR.control[0]&&y===KR.control[1]&&p.def.ents?.filter(e=>e.type==='rimKilnRoadTrial').length===1&&kilnRoadTrialMounted(p)?new RimKilnRoadTrial():null;
    case 'rimMirrorCacheTrial':
      return expedition&&!atlas&&!p.rush&&x===MC.control[0]&&y===MC.control[1]&&p.def.ents?.filter(e=>e.type==='rimMirrorCacheTrial').length===1&&mirrorCacheTrialMounted(p)?new RimMirrorCacheTrial():null;
    case 'rimMirrorEndTrial':
      return expedition&&!atlas&&!p.rush&&x===ME.control[0]&&y===ME.control[1]&&p.def.ents?.filter(e=>e.type==='rimMirrorEndTrial').length===1&&mirrorEndTrialMounted(p)?new RimMirrorEndTrial():null;
    case 'rimRiverEndFerryman':
      return expedition&&!atlas&&!p.rush&&x===RE.ferryman[0]&&y===RE.ferryman[1]&&riverEndFerrymanMounted(p)?new RiverEndFerryman():null;
    case 'rimNeonRoadTrial': return expedition&&!atlas&&!p.rush&&x===NR240.control[0]&&y===NR240.control[1]&&p.def.ents?.filter(e=>e.type==='rimNeonRoadTrial').length===1&&neonRoadLinked(p.def,getRoom('c_last_call'))&&neonRoadMounted(p)?new RimNeonRoadTrial():null;
    case 'rimNeonCacheSeam':{const cache=getRoom(RIM_NEON_CACHE_ROOM);return expedition&&!atlas&&!p.rush&&x===NC242.control[0]&&y===NC242.control[1]&&neonCacheSeamMounted(p,cache)?new RimNeonCacheSeam(cache):null;}
    case 'rimNeonCacheClaim':{const road=getRoom('rim_neon_road');return expedition&&!atlas&&!p.rush&&x===NC242.claim[0]&&y===NC242.claim[1]&&neonCacheClaimMounted(p,road)?new RimNeonCacheClaim(p.neonCacheArrival,road):null;}
    case 'rimEchoCacheSeam': {const cache=getRoom(RIM_ECHO_CACHE_ROOM);return expedition&&!atlas&&!p.rush&&x===EC239.controlRoad[0]&&y===EC239.controlRoad[1]&&p.def.ents?.filter(e=>e.type==='rimEchoCacheSeam').length===1&&echoCacheSeamMounted(p,cache)?new RimEchoCacheSeam(cache):null;}
    case 'rimEchoCacheTrial': {const road=getRoom('rim_echo_road');return expedition&&!atlas&&!p.rush&&x===EC239.turn[0]&&y===EC239.turn[1]&&p.def.ents?.filter(e=>e.type==='rimEchoCacheTrial').length===1&&echoCacheTrialMounted(p,road)?new RimEchoCacheTrial(p.echoCacheArrival,road):null;}
    case 'rimEchoEndTrial': {const road=getRoom('rim_echo_road');return expedition&&!atlas&&!p.rush&&x===EE238.control[0]&&y===EE238.control[1]&&p.def.ents?.filter(e=>e.type==='rimEchoEndTrial').length===1&&echoEndMounted(p,road)?new RimEchoEndTrial(p,road):null;}
    case 'rimEchoRoadTrial':
      return expedition&&!atlas&&!p.rush&&x===ER237.control[0]&&y===ER237.control[1]&&p.def.ents?.filter(e=>e.type==='rimEchoRoadTrial').length===1&&echoRoadMounted(p)?new RimEchoRoadTrial():null;
    case 'rimCloudCacheSeam': {const cache=getRoom(RIM_CLOUD_CACHE_ROOM);return expedition&&!atlas&&!p.rush&&x===CC236.control[0]&&y===CC236.control[1]&&p.def.ents?.filter(e=>e.type==='rimCloudCacheSeam').length===1&&cloudCacheSeamMounted(p,cache)?new RimCloudCacheSeam(cache):null;}
    case 'rimCloudCacheTrial': {const road=getRoom('rim_cloud_road');return expedition&&!atlas&&!p.rush&&x===CC236.belt[0]&&y===CC236.belt[1]&&p.def.ents?.filter(e=>e.type==='rimCloudCacheTrial').length===1&&cloudCacheTrialMounted(p,road)?new RimCloudCacheTrial(p.cloudCacheArrival,road):null;}
    case 'rimRiverCacheSeam': {const cache=getRoom(RIM_RIVER_CACHE_ROOM);return expedition&&!atlas&&!p.rush&&x===RVC.control[0]&&y===RVC.control[1]&&p.def.ents?.filter(e=>e.type==='rimRiverCacheSeam').length===1&&riverCacheSeamMounted(p,cache)?new RimRiverCacheSeam(cache):null;}
    case 'rimRiverCacheClaim': {const road=getRoom('rim_river_road');return expedition&&!atlas&&!p.rush&&x===RVC.claim[0]&&y===RVC.claim[1]&&p.def.ents?.filter(e=>e.type==='rimRiverCacheClaim').length===1&&riverCacheClaimMounted(p,road)?new RimRiverCacheClaim(p.riverCacheArrival,road):null;}
    case 'rimNeonEndKeeper':return expedition&&!atlas&&!p.rush&&x===NE241.host[0]&&y===NE241.host[1]&&neonEndKeeperMounted(p)?new NeonEndKeeper():null;
    case 'rimCloudEndKeeper':
      return expedition&&!atlas&&!p.rush&&x===CE235.host[0]&&y===CE235.host[1]&&cloudEndKeeperMounted(p)?new CloudEndKeeper():null;
    case 'rimCloudRoadTrial':
      return expedition&&!atlas&&!p.rush&&x===CL.control[0]&&y===CL.control[1]&&p.def.ents?.filter(e=>e.type==='rimCloudRoadTrial').length===1&&cloudRoadTrialMounted(p)?new RimCloudRoadTrial():null;
    case 'rimRiverRoadTrial':
      return expedition&&!atlas&&!p.rush&&x===RR.control[0]&&y===RR.control[1]&&p.def.ents?.filter(e=>e.type==='rimRiverRoadTrial').length===1&&riverRoadTrialMounted(p)?new RimRiverRoadTrial():null;
    case 'rimMirrorRoadTrial':
      return expedition&&!atlas&&!p.rush&&x===MR.control[0]&&y===MR.control[1]&&p.def.ents?.filter(e=>e.type==='rimMirrorRoadTrial').length===1&&mirrorRoadTrialMounted(p)?new RimMirrorRoadTrial():null;
    case 'rimRidgeCacheSeam':
      return expedition&&!atlas&&!p.rush&&x===RC.control[0]&&y===RC.control[1]&&p.def.ents?.filter(e=>e.type==='rimRidgeCacheSeam').length===1&&ridgeCacheSeamMounted(p)?new RimRidgeCacheSeam():null;
    case 'rimRidgeCacheClaim':
      return expedition&&!atlas&&!p.rush&&x===RC.claim[0]&&y===RC.claim[1]&&p.def.ents?.filter(e=>e.type==='rimRidgeCacheClaim').length===1&&ridgeCacheClaimMounted(p)?new RimRidgeCacheClaim(p):null;
    case 'rimRidgeBoss': {
      const [sx,sy]=RIM_RIDGE_END_LAYOUT.boss;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='rimRidgeBoss').length!==1||!ridgeBossMounted(p))return null;
      return new RimRidgeCapricorn(p);
    }
    case 'rimRidgeTrial': {
      const [sx,sy]=RIM_RIDGE_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='rimRidgeTrial').length!==1||!ridgeTrialMounted(p))return null;
      return new RimRidgeTrial(p);
    }
    case 'fannPaperTrial': {
      const [sx,sy]=FANN_PAPER_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='fannPaperTrial').length!==1||!paperTrialMounted(p))return null;
      return new FannPaperTrial(p);
    }
    case 'tugaiWhisperTrial': {
      const [sx,sy]=TUGAI_WHISPER_LAYOUT.root;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='tugaiWhisperTrial').length!==1||!whisperTrialMounted(p))return null;
      return new TugaiWhisperTrial(p);
    }
    case 'pamirMailbagTrial': {
      const [sx,sy]=PAMIR_MAILBAG_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='pamirMailbagTrial').length!==1||!mailbagTrialMounted(p))return null;
      return new PamirMailbagTrial(p);
    }
    case 'pamirCopperTrial': {
      const [sx,sy]=PAMIR_COPPER_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='pamirCopperTrial').length!==1||!copperTrialMounted(p))return null;
      return new PamirCopperTrial();
    }
    case 'underNegativeTrial': {
      const [sx,sy]=UNDER_NEGATIVE_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='underNegativeTrial').length!==1||!negativeTrialMounted(p))return null;
      return new UnderNegativeTrial(p);
    }
    case 'fannGlassTrial': {
      const [sx,sy]=FANN_GLASS_LAYOUT.read;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='fannGlassTrial').length!==1||!glassTrialMounted(p))return null;
      return new FannGlassTrial();
    }
    case 'ruinsCoinTrial': {
      const [sx,sy]=RUINS_COIN_LAYOUT.pickup;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='ruinsCoinTrial').length!==1||!coinTrialMounted(p))return null;
      return new RuinsCoinTrial(p);
    }
    case 'ruinsPalmTrial': {
      const [sx,sy]=RUINS_PALM_LAYOUT.stance;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='ruinsPalmTrial').length!==1||!palmTrialMounted(p))return null;
      return new RuinsPalmTrial();
    }
    case 'ashtClosetTrial': {
      const [sx,sy]=ASHT_CLOSET_LAYOUT.hinge;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='ashtClosetTrial').length!==1||!closetTrialMounted(p))return null;
      return new AshtClosetTrial();
    }
    case 'varzobLinenTrial': {
      const [sx,sy]=VARZOB_LINEN_LAYOUT.pickup;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='varzobLinenTrial').length!==1||!linenTrialMounted(p))return null;
      return new VarzobLinenTrial(p);
    }
    case 'pamirTrackSnow': {
      const [sx,,sy]=PAMIR_TRACK10_LAYOUT.facet;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||p.def.ents?.filter(e=>e.type==='pamirTrackSnow').length!==1||!trackSnowMounted(p))return null;
      return new PamirTrackSnow();
    }
    case 'pamirTrackLee': {
      const [sx,sy]=PAMIR_TRACK09_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='pamirTrackLee').length!==1||!trackLeeMounted(p))return null;
      return new PamirTrackLee();
    }
    case 'pamirTrackShadow': {
      const [sx,sy]=PAMIR_TRACK08_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='pamirTrackShadow').length!==1||!trackShadowMounted(p))return null;
      return new PamirTrackShadow();
    }
    case 'pamirTrackContinuous': {
      const [sx,,sy]=PAMIR_TRACK07_LAYOUT.facet;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='pamirTrackContinuous').length!==1||!trackContinuousMounted(p))return null;
      return new PamirTrackContinuous();
    }
    case 'pamirTrackRings': {
      const [sx,sy]=PAMIR_TRACK06_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='pamirTrackRings').length!==1||!trackRingsMounted(p))return null;
      return new PamirTrackRings();
    }
    case 'pamirTrackIceRebound': {
      const [sx,,sy]=PAMIR_TRACK05_LAYOUT.facet;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='pamirTrackIceRebound').length!==1||!trackIceReboundMounted(p))return null;
      return new PamirTrackIceRebound();
    }
    case 'pamirTrackOverhang': {
      const [sx,sy]=PAMIR_TRACK04_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='pamirTrackOverhang').length!==1||!trackOverhangMounted(p))return null;
      return new PamirTrackOverhang(p);
    }
    case 'pamirTrackGlove': {
      const [sx,sy]=PAMIR_TRACK03_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='pamirTrackGlove').length!==1||!trackGloveMounted(p))return null;
      return new PamirTrackGlove();
    }
    case 'pamirTrackGust': {
      const [sx,sy]=PAMIR_TRACK02_LAYOUT.first;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='pamirTrackGust').length!==1||!trackGustMounted(p))return null;
      return new PamirTrackGust();
    }
    case 'pamirTrackTrial': {
      const [sx,sy]=PAMIR_TRACK_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='pamirTrackTrial').length!==1||!trackTrialMounted(p))return null;
      return new PamirTrackTrial(p);
    }
    case 'lakeChimeTrial': {
      const [sx,sy]=LAKE_CHIME_LAYOUT.receiver;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='lakeChimeTrial').length!==1||!lakeChimeMounted(p))return null;
      return new LakeChimeTrial();
    }
    case 'ashtWheelTrial': {
      const [sx,sy]=ASHT_WHEEL_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='ashtWheelTrial').length!==1||!ashtWheelTrialMounted(p))return null;
      return new AshtWheelTrial(p);
    }
    case 'moorFare': {
      const [sx,sy]=TUGAI_MOOR_LAYOUT.fareControl;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||!moorFareMounted(p))return null;
      return new MoorFare(p);
    }
    case 'tugaiMoorTrial': {
      const [sx,sy]=TUGAI_MOOR_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='tugaiMoorTrial').length!==1||!moorTrialMounted(p))return null;
      return new TugaiMoorTrial(p);
    }
    case 'cottonBaleTrial': {
      const [sx,sy]=TUGAI_COTTON_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='cottonBaleTrial').length!==1||!cottonTrialMounted(p))return null;
      return new TugaiCottonTrial(p);
    }
    case 'tugaiNetTrial': {
      const [sx,sy]=TUGAI_NET_LAYOUT.control;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='tugaiNetTrial').length!==1||!netTrialMounted(p))return null;
      return new TugaiNetTrial(p);
    }
    case 'lakeDoorHook': {
      const [sx,sy]=LAKE_DOOR_LAYOUT.hook;
      if(!expedition||atlas||p.rush||x!==sx||y!==sy||!lakeDoorHookMounted(p.def))return null;
      return new LakeDoorHook();
    }
    case 'lakeDoorTrial': {
      const [sx,sy]=LAKE_DOOR_LAYOUT.cord;
      if(!expedition||atlas||p.rush||!isAuthoredLakeDoor(p.def)||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='lakeDoorTrial').length!==1||!lakeDoorTrialMounted(p))return null;
      return new LakeDoorTrial(p);
    }
    case 'fannWavesTrial': {
      const [sx,sy]=FANN_WAVES_LAYOUT.control;
      if(!expedition||atlas||p.rush||!isAuthoredFannWaves(p.def)||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='fannWavesTrial').length!==1||
        !fannWavesMountValid(p))return null;
      return new FannWavesTrial(p);
    }
    case 'fannChainTrial': {
      const [sx,sy]=FANN_CHAIN_LAYOUT.control;
      if(!expedition||atlas||p.rush||!isAuthoredFannChain(p.def)||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='fannChainTrial').length!==1||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new FannChainTrial();
    }
    case 'fannPipeTrial': {
      const [sx,sy,w]=FANN_PIPE_LAYOUT.strike;
      if(!expedition||atlas||p.rush||!isAuthoredFannPipe(p.def)||x!==sx||y!==sy||def.w!==w||
        p.def.ents?.filter(e=>e.type==='fannPipeTrial').length!==1||p.map.get(x,y)!==T.EMPTY)return null;
      return new FannPipeTrial();
    }
    case 'fannToolsSort': {
      const [sx,sy]=FANN_TOOLS_LAYOUT.tools[0];
      if(!expedition||atlas||p.rush||!isAuthoredFannTools(p.def)||x!==sx||y!==sy||
        p.def.ents?.filter(e=>e.type==='fannToolsSort').length!==1||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new FannToolsSort();
    }
    case 'underLampTrial': {
      const [sx,sy]=UNDER_LAMP_LAYOUT.control;
      if(!expedition||atlas||p.rush||!isAuthoredUnderLamp(p.def)||!p.def.secret||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new UnderLampTrial();
    }
    case 'underCutRecords': {
      const [sx,sy]=UNDER_CUT_LAYOUT.choice;
      if(!expedition||atlas||p.rush||!isAuthoredUnderCut(p.def)||!p.def.secret||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new UnderCutRecords();
    }
    case 'underWavesTrial': {
      const [sx,sy]=UNDER_WAVES_LAYOUT.clapper;
      if(!expedition||atlas||p.rush||!isAuthoredUnderWaves(p.def)||!p.def.secret||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new UnderWavesTrial();
    }
    case 'retakeTrace': {
      const [sx,sy]=RETAKE_LAYOUT.trace;
      if(!expedition||atlas||p.rush||!isAuthoredRetake(p.def)||!p.def.secret||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY)return null;
      return new RetakeTrace();
    }
    case 'chalkEcho': {
      const [sx,sy]=CHALK_LAYOUT.observer;
      if(!expedition||atlas||p.rush||!isAuthoredChalk(p.def)||!p.def.secret||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new ChalkEcho();
    }
    case 'frameView': {
      const [sx,sy]=FRAME_LAYOUT.view;
      if(!expedition||atlas||p.rush||!isAuthoredFrame(p.def)||!p.def.secret||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new FrameView();
    }
    case 'lakeHornEcho': {
      const [sx,sy]=LAKE_HORN_LAYOUT.horn;
      if(!expedition||atlas||p.rush||!isAuthoredLakeHorn(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new LakeHornEcho();
    }
    case 'birdLookout': {
      const [sx,sy]=BIRD_LAYOUT.perch;
      if(!expedition||atlas||p.rush||!isAuthoredBird(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new BirdLookout();
    }
    case 'teaRest': {
      const [sx,sy]=TEA_LAYOUT.kettle;
      if(!expedition||atlas||p.rush||!isAuthoredTea(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new TeaRest();
    }
    case 'hornCall': {
      if(def.part!=='upper'&&def.part!=='lower')return null;
      const [sx,sy]=def.part==='upper'?HORN_LAYOUT.upperCall:HORN_LAYOUT.lowerCall;
      if(!expedition||atlas||p.rush||!isAuthoredHorn(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new HornCall(def.part);
    }
    case 'cloudLookout': {
      const [sx,sy]=CLOUD_PASTURE_LAYOUT.lookout;
      if(!expedition||atlas||p.rush||!isAuthoredCloudPasture(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new CloudLookout();
    }
    case 'shearsYard': {
      const [sx,sy]=SHEARS_LAYOUT.station;
      if(!expedition||atlas||p.rush||!isAuthoredShears(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new ShearsYard();
    }
    case 'shepherdSatchel': {
      const [sx,sy]=SATCHEL_LAYOUT.bag;
      if(!expedition||atlas||p.rush||!isAuthoredSatchel(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new ShepherdSatchel();
    }
    case 'saltStudy': {
      const [sx,sy]=STEP_LAYOUT.study;
      if(!expedition||atlas||p.rush||!isAuthoredSaltStep(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new SaltStudy();
    }
    case 'woolYarn': {
      const [sx,sy]=WOOL_LAYOUT.loom;
      if(!expedition||atlas||p.rush||!isAuthoredWool(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new WoolYard();
    }
    case 'kilnTrial': {
      const [sx,sy]=KILN_LAYOUT.gong;
      if(!expedition||atlas||p.rush||!isAuthoredKiln(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new KilnTrial();
    }
    case 'potterRest': {
      const [sx,sy]=REST_LAYOUT.bench;
      if(!expedition||atlas||p.rush||!isAuthoredRest(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new PotterRest();
    }
    case 'vaultWorkshop': {
      const [sx,sy]=VAULT_LAYOUT.challenge.aim;
      if(!expedition||atlas||p.rush||!isAuthoredVault(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new VaultWorkshop();
    }
    case 'lineSighting': {
      const [sx,sy]=LINE_LAYOUT.station;
      if(!expedition||atlas||p.rush||!isAuthoredLine(p.def)||x!==sx||y!==sy||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new LineSighting();
    }
    case 'dyeTable': {
      const [fx,fy]=DYE_LAYOUT.frame;
      if(!expedition||atlas||p.rush||!isAuthoredDye(p.def)||x!==fx||y!==fy)return null;
      const supported=([tx,ty]:readonly [number,number])=>p.map.get(tx,ty)===T.EMPTY&&p.map.get(tx,ty+1)===T.SOLID;
      if(![DYE_LAYOUT.basin,DYE_LAYOUT.frame,DYE_LAYOUT.copy].every(supported))return null;
      return new DyeTable();
    }
    case 'dyeRoute':{
      const [sx,sy]=DYE_LAYOUT.insideNotice;
      return expedition&&!atlas&&!p.rush&&isAuthoredGateInside(p.def)&&p.def.x===-28&&p.def.y===10&&x===sx&&y===sy
        ?new DyeWestNotice(x,y,p):null;
    }
    case 'ashSamples':
    case 'ashWorkbench': {
      if(!expedition||atlas||p.rush)return null;
      const samples=def.type==='ashSamples';
      const [ax,ay]=samples?ASH_LAYOUT.charred:ASH_LAYOUT.gloss;
      if(x!==ax||y!==ay||!(samples?isAuthoredAsh(p.def):isAuthoredClay(p.def)))return null;
      const supported=(px:number,py:number)=>p.map.get(px,py)===T.EMPTY&&p.map.get(px,py+1)===T.SOLID;
      if(!supported(ax,ay)||samples&&!supported(...ASH_LAYOUT.shard))return null;
      return samples?new AshSamples():new AshWorkbench();
    }
    case 'clayMatrix': {
      const [mx,my]=CLAY_LAYOUT.matrix;
      if(!expedition||atlas||p.rush||!isAuthoredClay(p.def)||x!==mx||y!==my||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return null;
      return new ClayMatrix(x,y);
    }
    case 'tugaiWaves': {
      const [gx,gy]=WAVES_LAYOUT.gong,[rx,ry]=WAVES_LAYOUT.rope;
      if(!expedition||atlas||p.rush||!isAuthoredWaves(p.def)||x!==gx||y!==gy)return null;
      if(p.map.get(gx,gy)!==T.EMPTY||p.map.get(gx,gy+1)!==T.SOLID||
         p.map.get(rx,ry)!==T.EMPTY||p.map.get(rx,ry+1)!==T.SOLID)return null;
      return new TugaiWavesTrial();
    }
    case 'tugaiSpoorBoar': {
      const [bx,by]=SPOOR_LAYOUT.boar,[l,r,f]=SPOOR_LAYOUT.boarLane;
      if(!expedition||atlas||p.rush||!isAuthoredSpoor(p.def)||x!==bx||y!==by||y+1!==f||p.map.get(x,y)!==T.EMPTY)return null;
      for(let tx=l;tx<=r;tx++)if(p.map.get(tx,f)!==T.SOLID||p.map.get(tx,f-1)!==T.EMPTY)return null;
      return new TugaiNestBoar(x,y,[l,r]);
    }
    case 'tugaiNestTwigs':
    case 'tugaiNestPerch':
    case 'tugaiNestBoar': {
      if(!expedition||atlas||p.rush||!isAuthoredEmptyNest(p.def))return null;
      const layout=EMPTY_NEST_LAYOUT;
      const anchor=def.type==='tugaiNestTwigs'?layout.twigs:def.type==='tugaiNestPerch'?layout.perch:layout.boar;
      if(x!==anchor[0]||y!==anchor[1]||p.map.get(x,y)!==T.EMPTY)return null;
      const ground=p.map.get(x,y+1);
      if(!isSolid(ground)&&ground!==T.ONEWAY)return null;
      if(def.type==='tugaiNestTwigs')return new TugaiNestTwigs();
      if(def.type==='tugaiNestPerch')return new TugaiNestPerch();
      return new TugaiNestBoar(x,y,[layout.boarLane[0],layout.boarLane[1]]);
    }
    case 'splitShoreMark': {
      const [tx,ty]=SPLIT_LAYOUT.shoreMark;
      return expedition&&!atlas&&!p.rush&&isAuthoredSplit(p.def)&&x===tx&&y===ty&&
        p.map.get(x,y)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID?new SplitShoreMark(x,y):null;
    }
    case 'splitRootCurrent': {
      const {left,right,row}=SPLIT_LAYOUT.shallows,width=right-left+1;
      return expedition&&!atlas&&!p.rush&&isAuthoredSplit(p.def)&&x===left&&y===row&&def.w===width&&def.h===1&&
        Array.from({length:width},(_,i)=>p.map.get(x+i,y)).every(t=>t===T.WATER)
        ?new Current(x,y,width,1,.3,null,null,true):null;
    }
    case 'reedHeavyBundle':
    case 'reedLightBundle': {
      if(!expedition||atlas||p.rush||!isAuthoredReedBundles(p.def))return null;
      const kind=def.type==='reedHeavyBundle'?'heavy':'light',anchor=REED_LAYOUT[kind];
      return x===anchor.x&&y===anchor.y&&def.w===anchor.w
        ?new ReedBundle(p,x,y,anchor.w,REED_LAYOUT.pool.surface,kind,
          kind==='heavy'?REED_LAYOUT.west:REED_LAYOUT.east):null;
    }
    case 'lensShutterControl': {
      const [tx,ty]=LENS_LAYOUT.control,[left,right,row]=LENS_LAYOUT.star.star;
      return expedition&&!atlas&&!p.rush&&isAuthoredObservatory(p.def)&&x===tx&&y===ty&&
        p.def.ents?.some(e=>e.type==='gate'&&e.flag===LENS_GATE&&e.x===left&&e.y===row&&e.w===right-left+1)
        ?new OpticsShaftControl(LENS_LAYOUT.control):null;
    }
    case 'lensShaftSignal':
    case 'lensShaftShutter': {
      const [tx,ty]=def.type==='lensShaftSignal'?LENS_LAYOUT.signal:LENS_LAYOUT.shutter;
      return expedition&&!atlas&&!p.rush&&isAuthoredLens(p.def)&&x===tx&&y===ty&&
        isSolid(p.map.get(x,y+1))?new OpticsShaftStatus(x,y):null;
    }
    case 'nestLedgeLantern': {
      const [tx,ty]=LOW_LAYOUT.lantern;
      return expedition&&!atlas&&!p.rush&&isAuthoredLow(p.def)&&x===tx&&y===ty?new NestLedgeLantern():null;
    }
    case 'vaneMeasure':
    case 'vaneWeight':
    case 'vaneCounterweight': {
      if (!expedition || atlas || p.rush || !isAuthoredVane(p.def)) return null;
      const station = VANE_LAYOUT;
      if (def.type === 'vaneMeasure') return x === station.vane[0] && y === station.vane[1]
        ? new VaneMeasure(p, station.vane, station.weight, station.deposit) : null;
      const source = def.type === 'vaneWeight';
      const dock = source ? station.weight : station.deposit;
      return x === dock[0] && y === dock[1] ? new VaneDock(x, y, source ? 'source' : 'receiver') : null;
    }
    case 'dryerBelt':
    case 'dryerGear':
    case 'dryerLadder': {
      if (!expedition || atlas || p.rush || !isAuthoredBrake(p.def)) return null;
      if (def.type === 'dryerBelt')
        return x === BRAKE_LAYOUT.belt[0] && y === BRAKE_LAYOUT.belt[1] ? new DryerBelt(x, y) : null;
      if (def.type === 'dryerGear')
        return x === BRAKE_LAYOUT.gear[0] && y === BRAKE_LAYOUT.gear[1] ? new DryerGear(x, y) : null;
      const { span, treads } = BRAKE_LAYOUT.ladder;
      return x === span[0] && y === treads.at(-1) ? new DryerLadder(p, span, treads) : null;
    }
    case 'flumeDrive': {
      const [tx,ty]=FLUME_LAYOUT.drive;
      return expedition&&!atlas&&!p.rush&&isAuthoredCloudWheel(p.def)&&x===tx&&y===ty?new FlumeDrive(x,y):null;
    }
    case 'flumeLowerShaft': {
      const [tx,ty]=FLUME_LAYOUT.shaft;
      return expedition&&!atlas&&!p.rush&&isAuthoredFlume(p.def)&&x===tx&&y===ty?new FlumeLowerShaft(x,y):null;
    }
    case 'spyLens': {
      const [tx,ty]=SPY_LAYOUT.lens;
      return expedition&&!atlas&&!p.rush&&isAuthoredSpy(p.def)&&x===tx&&y===ty?new SitoraLens(x,y):null;
    }
    case 'riggerKnot': {
      const [tx,ty]=RIGGER_LAYOUT.knot;
      return expedition&&!atlas&&!p.rush&&isAuthoredRigger(p.def)&&x===tx&&y===ty?new RiggerKnot(x,y):null;
    }
    case 'riggerFloatPost': {
      const [tx,ty]=RIGGER_LAYOUT.float;
      return expedition&&!atlas&&!p.rush&&isAuthoredUpperPier(p.def)&&x===tx&&y===ty?new RiggerFloatPost(x,y):null;
    }
    case 'fannOiler': {
      const [tx,ty]=OILER_LAYOUT.bench;
      return expedition&&!atlas&&!p.rush&&isAuthoredOiler(p.def)&&x===tx&&y===ty?new FannOiler(x,y):null;
    }
    case 'fannOilerBell': {
      const [tx,ty]=OILER_LAYOUT.bell;
      return expedition&&!atlas&&!p.rush&&isAuthoredFannSaltLift(p.def)&&x===tx&&y===ty?new FannOilerBell(x,y):null;
    }
    case 'sillEchoes': {
      const [tx,ty]=SILL_LAYOUT.echoes[1];
      return expedition&&!atlas&&!p.rush&&isAuthoredSill(p.def)&&x===tx&&y===ty?new SillEchoes(x,y):null;
    }
    case 'sharifWorkshop':
      return expedition&&!atlas&&!p.rush&&isAuthoredSharifShop(p.def)&&x===SHARIF_SHOP_LAYOUT.workbench[0]&&y===SHARIF_SHOP_LAYOUT.workbench[1]
        ?new ExpeditionSharif(x,y):null;
    case 'pamirRoadTruck':
      return expedition&&!atlas&&!p.rush&&isAuthoredPamirRoad(p.def)&&x===PAMIR_ROAD_TRUCK.x&&y===PAMIR_ROAD_TRUCK.y
        ?new PamirRoadTruck(x,y):null;
    case 'reedRustle': return expedition&&!atlas&&isAuthoredReedSea(p.def)?new ReedRustle(x,y):null;
    case 'postBasket':
      return expedition&&!atlas&&isAuthoredPostBasket(p.def)?new PostBasket(p,x,y):null;
    case 'postBasketLever':
      return expedition&&!atlas&&isAuthoredPostBasket(p.def)?new PostBasketLever(x,y,def.linked===true):null;
    case 'fabricSail':
      return expedition && !atlas && isAuthoredFabricSail(p.def) ? new FabricSail(x,y,def.part==='fold'||def.part==='lip'?def.part:'mast') : null;
    case 'windWhistlePost':
      return expedition && !atlas && isAuthoredWindWhistle(p.def) ? new WindWhistlePost(x,y) : null;
    case 'windWhistleVeil':
      return expedition && !atlas && isAuthoredWindWhistle(p.def) ? new WindWhistleVeil(x,y,def.second===true) : null;
    case 'shelterRibbons':
      // The static wall fitting uses the existing editor-recognised actor
      // descriptor. A misplaced fitting must never become interactive ribbons.
      if(def.part==='repair-marks')
        return expedition&&!p.rush&&x===SHELTER_REPAIR_NOOK.art[0]&&y===SHELTER_REPAIR_NOOK.art[1]&&shelterRepairNookMounted(p.def)
          ?new ShelterRepairMarks():null;
      return expedition && !atlas && isAuthoredStoneShelter(p.def) ? new ShelterRibbons(x,y) : null;
    case 'millRoofRig':
      return expedition && !atlas && isAuthoredMillRoof(p.def) &&
        (def.part==='belt'||def.part==='gear'||def.part==='linen'||def.part==='rim')
        ? new MillRoofRig(x,y,def.part) : null;
    case 'beachSafety':
      return expedition && !atlas && isAuthoredBeachOverlook(p.def) ? new BeachSafety(x,y) : null;
    case 'beachShoreWindow':
      return expedition && !atlas && isAuthoredBeachOverlook(p.def) ? new BeachShoreWindow(x,y,num(def.mark,0)) : null;
    case 'upperPierCrane':
    case 'upperPierWinch':
      return expedition && !atlas && isAuthoredUpperPier(p.def) ? new UpperPierCrane(x,y,def.type==='upperPierWinch') : null;
    case 'waterGaugeRope':
      return expedition && !atlas && isAuthoredWaterGauge(p.def) ? new WaterGaugeRope(x,y) : null;
    case 'fannSaltCage':
      return expedition && !atlas && isAuthoredFannSaltLift(p.def) ? new FannSaltCage(p,x,y,num(def.w,8)) : null;
    case 'fannSaltCall':
      return expedition && !atlas && isAuthoredFannSaltLift(p.def)
        ? new FannSaltCall(x,y,def.dock === 2 ? 2 : def.dock === 1 ? 1 : 0,def.brake === true) : null;
    case 'bellowsHaulRail':
      return expedition&&!atlas&&!p.rush&&isAuthoredFannBellows(p.def)&&
        x===BELLOWS_HAUL[0].x&&y===BELLOWS_HAUL[0].y?new BellowsHaulRail(x,y):null;
    case 'fannBellows':
      return expedition && !atlas && p.def.id === 'k_bellows' && (def.part === 'left' || def.part === 'right' || def.part === 'tank')
        ? new FannBellows(x,y,num(def.w,3),def.part) : null;
    case 'marketLift':
      return new MarketLift(p, x, y, num(def.w, 4), String(def.flag));
    case 'pamirCampCloth':
      return expedition&&!atlas&&!p.rush&&isAuthoredRestCamp(p.def)&&x===CAMP_REST.cloth.x&&y===CAMP_REST.cloth.y&&def.w===CAMP_REST.cloth.w
        ?new PamirCampCloth():null;
    case 'cloth':
      if (typeof def.kind==='string' && Object.hasOwn(ROOF_FITTINGS,def.kind)) {
        const kind=def.kind as RoofFitting,[tx,ty,w]=ROOF_FITTINGS[kind];
        return expedition&&!p.rush&&roofWorkshopMounted(p.def)&&x===tx&&y===ty&&def.w===w?new RoofHardware(kind):null;
      }
      return new Cloth(x, y, num(def.w, 6), String(def.kind));
    case 'turnPedal':
      return expedition && !atlas && isAuthoredTurnPlatform(p.def) ? new TurnPedal(x,y,def.boardLink===true) : null;
    case 'turnDeck':
      return expedition && !atlas && isAuthoredTurnPlatform(p.def) ? new TurnDeck(p,x,y,num(def.w,8)) : null;
    case 'gullyReliefVent':
      return expedition&&!atlas&&!p.rush&&gullyReliefMounted(p.def)&&GULLY_VENTS.some(([tx,ty])=>tx===x&&ty===y)
        ?new GullyReliefVent(x,y):null;
    case 'watchGullyFlap':
      return expedition&&!atlas&&isAuthoredIceGully(p.def) ? new WatchGullyFlap(x,y) : null;
    case 'start':
      return null;
    case 'save':
      if(expedition&&!atlas&&!p.rush&&p.def.id===RIM_NEON_END_ROOM)return x===NE241.samovar[0]&&y===NE241.samovar[1]&&str(def.id,p.def.id)===RIM_NEON_END_ROOM&&neonEndMounted(p)?new NeonEndSavePoint(x,y,RIM_NEON_END_ROOM):null;
      if(expedition&&!atlas&&!p.rush&&p.def.id===RIM_CLOUD_END_ROOM)return x===CE235.samovar[0]&&y===CE235.samovar[1]&&str(def.id,p.def.id)===RIM_CLOUD_END_ROOM&&cloudEndMounted(p)?new CloudEndSavePoint(x,y,RIM_CLOUD_END_ROOM):null;
      if(expedition&&!atlas&&!p.rush&&p.def.id===RIM_RIVER_END_ROOM)return x===RE.samovar[0]&&y===RE.samovar[1]&&str(def.id,p.def.id)===RIM_RIVER_END_ROOM&&riverEndMounted(p)?new RiverEndSavePoint(x,y,RIM_RIVER_END_ROOM):null;
      if(expedition&&!atlas&&!p.rush&&p.def.id===RIM_WIND_END_ROOM)return x===WE.samovar[0]&&y===WE.samovar[1]&&str(def.id,p.def.id)===RIM_WIND_END_ROOM&&windEndMounted(p)?new WindEndSavePoint(x,y,RIM_WIND_END_ROOM):null;
      return new SavePoint(x, y, str(def.id, p.def.id));
    case 'coins': {
      const key = collected('coins');
      if(!key)return null;
      if(key===SHEARS_TALLY.key)return expedition&&!atlas&&!p.rush&&shearsTallyMounted(p.def)&&
        x===SHEARS_TALLY.purse[0]&&y===SHEARS_TALLY.purse[1]&&def.amount===SHEARS_TALLY.amount&&def.purse===true&&def.concealed===true
        ?new CoinCache(x,y,SHEARS_TALLY.amount,key,true,host=>shearsTallyEntered(host.def,host.map,host.player)):null;
      if(def.roofWorkshop===true) return expedition&&!atlas&&!p.rush&&roofWorkshopMounted(p.def)&&key===MOON_PURSE&&x===55&&y===28&&def.amount===15&&def.purse===true?new RoofContact():null;
      if(expedition&&!atlas&&isAuthoredSill(p.def)){
        const [tx,ty]=SILL_LAYOUT.cache;
        if(p.rush||key!==WATERMARK_PURSE||x!==tx||y!==ty||def.amount!==WATERMARK_COINS||def.purse!==true||def.concealed!==true)return null;
        return new CoinCache(x,y,WATERMARK_COINS,key,true,host=>{
          const [gate,top,bottom]=SILL_LAYOUT.gate,pl=host.player;
          return watermarkOpened(host.save.flags)&&pl.x>=(gate+1)*TILE&&
            pl.cx<(tx+2)*TILE&&pl.cy>=top*TILE&&pl.bottom<=(bottom+1)*TILE;
        });
      }
      const poplar=expedition&&!atlas&&isAuthoredTugaiPoplars(p.def)?TUGAI_POPLAR_PURSES.find(a=>a.key===key):undefined;
      if(poplar)
        return !p.rush&&def.concealed===true&&def.purse===true&&poplar.x===x&&poplar.y===y&&poplar.amount===def.amount
          ?new CoinCache(x,y,poplar.amount,key,true,host=>poplarCacheEntered(host.player)):null;
      const orchard=expedition&&!atlas&&isAuthoredAshtOrchard(p.def)?ASHT_ORCHARD_PURSES.find(purse=>purse.key===key):undefined;
      if(orchard){
        if(p.rush||x!==orchard.x||y!==orchard.y||def.amount!==5||def.purse!==true||def.concealed!==true)return null;
        return new CoinCache(x,y,5,key,true,host=>ashtOrchardCacheEntered(host.player,orchard));
      }
      if(key===ASHT_SALT_PURSE&&expedition&&!atlas&&isAuthoredAshtSalt(p.def)){
        const [px,py]=ASHT_SALT_LAYOUT.purse;
        if(p.rush||x!==px||y!==py||def.amount!==5||def.purse!==true||def.concealed!==true)return null;
        return new CoinCache(x,y,5,key,true,host=>ashtSaltCacheEntered(host.player));
      }
      if(key===ASHT_PASTURE_PURSE&&expedition&&!atlas&&isAuthoredAshtPasture(p.def)){
        const [px,py]=ASHT_PASTURE_LAYOUT.purse;
        if(p.rush||x!==px||y!==py||def.amount!==5||def.purse!==true||def.concealed!==true)return null;
        return new CoinCache(x,y,5,key,true,host=>ashtPastureCacheEntered(host.player));
      }
      if(key===UNDER_HALL_PURSE&&expedition&&!atlas&&isAuthoredUnderHall(p.def)){
        const [px,py]=UNDER_HALL_LAYOUT.purse;
        if(p.rush||x!==px||y!==py||def.amount!==15||def.purse!==true||def.concealed!==true)return null;
        return new CoinCache(x,y,15,key,true,host=>underHallCacheEntered(host.player));
      }
      if(key===TUGAI_HEART_COINS&&expedition&&!atlas&&isAuthoredTugaiHeart(p.def)){
        const [px,py]=TUGAI_HEART_LAYOUT.coins;
        if(p.rush||x!==px||y!==py||def.amount!==5||def.purse!==true||def.concealed!==true)return null;
        return new CoinCache(x,y,5,key,true,host=>tugaiAlbastyWon(host.save)&&tugaiHeartCacheEntered(host.player));
      }
      if(key===TUGAI_OXBOW_COINS&&expedition&&!atlas&&isAuthoredTugaiOxbow(p.def)){
        const [px,py]=TUGAI_OXBOW_LAYOUT.purse;
        if(p.rush||x!==px||y!==py||def.amount!==40||def.purse!==true||def.concealed!==true)return null;
        return new CoinCache(x,y,40,key,true,host=>oxbowCacheEntered(host.player));
      }
      if(key===MINE_CACHE.purse.key&&expedition&&!atlas&&!p.rush&&isAuthoredMine(p.def)) {
        if(x!==MINE_CACHE.purse.x||y!==MINE_CACHE.purse.y||def.purse!==true||def.amount!==MINE_CACHE.purse.amount)return null;
        return new CoinCache(x,y,MINE_CACHE.purse.amount,key,true,host=>mineCacheEntered(host.player));
      }
      if(key===GLOW_CACHE.key&&expedition&&!atlas&&!p.rush&&isAuthoredGlow(p.def)){
        if(x!==GLOW_CACHE.x||y!==GLOW_CACHE.y||def.amount!==GLOW_CACHE.amount||def.purse!==true||def.concealed!==true)return null;
        return new CoinCache(x,y,GLOW_CACHE.amount,key,true,host=>glowCacheEntered(host.player));
      }
      if(key===BAT_PURSE&&expedition&&!atlas&&!p.rush&&isAuthoredBatHall(p.def)) {
        if(x!==BAT_HALL_LAYOUT.purse.x||y!==BAT_HALL_LAYOUT.purse.y||def.purse!==true||def.amount!==5)return null;
        const [l,t,r,b]=BAT_HALL_LAYOUT.cache;
        return new CoinCache(x,y,5,key,true,host=>host.player.cx>=l*TILE&&host.player.cx<(r+1)*TILE&&
          host.player.cy>=t*TILE&&host.player.cy<(b+1)*TILE);
      }
      return new CoinCache(x, y, num(def.amount, 5), key, def.purse === true);
    }
    case 'heart':
    case 'vessel': {
      const key = collected(def.type);
      if(!key)return null;
      if(def.type==='vessel'&&key===TUGAI_HEART_VESSEL&&expedition&&!atlas&&isAuthoredTugaiHeart(p.def)){
        const [vx,vy]=TUGAI_HEART_LAYOUT.vessel;
        if(p.rush||x!==vx||y!==vy||def.concealed!==true)return null;
        return new Upgrade(x,y,'vessel',key,host=>tugaiAlbastyWon(host.save)&&tugaiHeartCacheEntered(host.player));
      }
      if(def.type==='vessel'&&key===TUGAI_OXBOW_VESSEL&&expedition&&!atlas&&isAuthoredTugaiOxbow(p.def)){
        const [vx,vy]=TUGAI_OXBOW_LAYOUT.vessel;
        if(p.rush||x!==vx||y!==vy||def.concealed!==true)return null;
        return new Upgrade(x,y,'vessel',key,host=>host.has('swim')&&oxbowVesselEntered(host.player));
      }
      if(def.type==='heart'&&key===ASHT_FOLD_HEART&&expedition&&!atlas&&isAuthoredAshtFold(p.def)){
        const [hx,hy]=ASHT_FOLD_LAYOUT.heart;
        if(p.rush||def.concealed!==true||x!==hx||y!==hy)return null;
        return new Upgrade(x,y,'heart',key,host=>ashtFoldKhurshedWon(host.save)&&ashtFoldHeartEntered(host.player));
      }
      if(def.type==='heart'&&key===TUGAI_DEN_HEART&&expedition&&!atlas&&isAuthoredTugaiDen(p.def)){
        const [hx,hy]=TUGAI_DEN_LAYOUT.heart;
        if(p.rush||def.concealed!==true||x!==hx||y!==hy)return null;
        return new Upgrade(x,y,'heart',key,host=>tugaiBoarWon(host.save)&&!host.save.collected.includes(key)&&tugaiDenHeartEntered(host.player));
      }
      if(def.type==='heart'&&key===TUGAI_SWAMP_HEART&&expedition&&!atlas&&isAuthoredTugaiSwamp(p.def)){
        const [hx,hy]=TUGAI_SWAMP_LAYOUT.heart;
        if(p.rush||def.concealed!==true||x!==hx||y!==hy)return null;
        return new Upgrade(x,y,'heart',key,host=>!host.save.collected.includes(key)&&swampHeartEntered(host.player));
      }
      if(def.type==='heart'&&key===GLACIER_HEART.key&&expedition&&!atlas){
        if(p.rush||!isAuthoredGlacier(p.def)||x!==GLACIER_HEART.x||y!==GLACIER_HEART.y)return null;
        return new Upgrade(x,y,'heart',key,host=>!host.save.collected.includes(key)&&glacierHeartRevealed(host.player,host.map));
      }
      if(def.type==='heart'&&key===POOL_HEART_KEY&&expedition&&!atlas&&!p.rush&&isAuthoredPool(p.def)) {
        if(def.concealed!==true||x!==POOL_HEART.x||y!==POOL_HEART.y)return null;
        return new Upgrade(x,y,'heart',key,host=>poolHeartRevealed(host.player));
      }
      return new Upgrade(x, y, def.type, key);
    }
    case 'shrine':
      return new Shrine(x, y, def.ability as Ability, p, str(def.need, ''));
    case 'anchor':
      return new Anchor(x, y);
    case 'crystal':
      return new Crystal(x, y, expedition && !atlas && def.reflect === 'fann-upper' && isAuthoredCrystal(p.def));
    case 'sign': {
      const after = def.afterBoss, unless = def.unlessBoss;
      const beaten = (p: Play, boss: string) => !!p.save.flags['boss:' + boss] || p.save.bosses.some((b) => b === boss);
      const { afterFlag, unlessFlag } = def;
      const [sx,sy]=SPOOR_LAYOUT.sketch,[plugX,plugTop,,plugBottom]=SPOOR_LAYOUT.plug;
      const shearsTallyInside=def.shearsTallyInside===true;
      if(shearsTallyInside&&(!expedition||atlas||p.rush||!shearsTallyMounted(p.def)||x!==SHEARS_TALLY.note[0]||y!==SHEARS_TALLY.note[1]||def.wall!==true))return null;
      const spoorInside=def.spoorInside===true;
      if(spoorInside&&(!expedition||atlas||p.rush||!isAuthoredSpoor(p.def)||x!==sx||y!==sy))return null;
      const towerInside=def.towerInside===true;
      if(towerInside&&(!expedition||atlas||p.rush||!hisorTowerStorySeal(p.def)||
          x!==HISOR_TOWER_LAYOUT.sealTrace[0]||y!==HISOR_TOWER_LAYOUT.sealTrace[1]))return null;
      const [towerX,towerTop,towerBottom]=HISOR_TOWER_LAYOUT.seal;
      const sumpService=fannSumpServiceSignRole(def.sumpService);
      if(def.sumpService!==undefined&&(!sumpService||!expedition||atlas||p.rush||!fannSumpServiceMounted(p.def)||
        x!==FANN_SUMP_SERVICE[sumpService][0]||y!==FANN_SUMP_SERVICE[sumpService][1]||def.wall!==true))return null;
      const sumpChainInside=def.sumpChainInside===true;
      if(sumpChainInside&&(!expedition||atlas||p.rush||!isAuthoredFannSump(p.def)||
        x!==FANN_SUMP_LAYOUT.chain[0]||y!==FANN_SUMP_LAYOUT.chain[1]||
        p.map.get(x,y)!==T.EMPTY||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID))return null;
      const clayInside=def.clayInside===true;
      if(clayInside&&(!expedition||atlas||p.rush||!claySkin(p.def)||x!==CLAY_LAYOUT.trace[0]||y!==CLAY_LAYOUT.trace[1]))return null;
      const [clayX,clayTop,,clayBottom]=CLAY_LAYOUT.plug;
      const visible = def.roofNote===true&&expedition&&!p.rush&&roofWorkshopMounted(p.def)
        ? (host:Play)=>host.player.cx>=11*TILE&&host.player.cx<15*TILE&&host.player.cy>=20*TILE&&host.player.bottom<=22*TILE
        : shearsTallyInside ? (host:Play)=>shearsTallyEntered(host.def,host.map,host.player)
        : sumpService ? (host:Play)=>{
          const q=host.player,point=(x+.5)*TILE;
          if(!q.body.onGround(host.map)||q.body.vy<0||q.inWater||q.bottom!==(y+1)*TILE||
            Math.abs(q.cx-point)>32||q.x<112*TILE||q.x+q.body.w>118*TILE)return false;
          const dx=point-q.cx,dy=(y+1)*TILE-14-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
          for(let i=1;i<=n;i++)if(host.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
          return true;
        } : sumpChainInside
        ? (host:Play)=>{
          const q=host.player,cx=(x+.5)*TILE,cy=(y+1)*TILE-14;
          if(!q.onGround||q.inWater||q.bottom!==(y+1)*TILE||Math.abs(q.cx-cx)>42)return false;
          const dx=cx-q.cx,dy=cy-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
          for(let i=1;i<=n;i++)if(host.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
          return true;
        }
        : clayInside
        ? (host:Play)=>host.player.onGround&&!host.player.inWater&&host.player.bottom===(y+1)*TILE&&
            host.player.x>=21*TILE&&host.player.x+host.player.body.w<=clayX*TILE&&
            host.map.get(clayX,clayTop)===T.EMPTY&&host.map.get(clayX,clayBottom)===T.EMPTY
        : towerInside
        ? (host:Play)=>host.player.onGround&&!host.player.inWater&&host.player.bottom===(y+1)*TILE&&
            host.player.x>=TILE&&host.player.x+host.player.body.w<=towerX*TILE&&
            host.map.get(towerX,towerTop)===T.EMPTY&&host.map.get(towerX,towerBottom)===T.EMPTY
        : spoorInside
        ? (host:Play)=>host.player.onGround&&host.player.bottom===(sy+1)*TILE&&host.player.x+host.player.body.w<=plugX*TILE&&
            Array.from({length:plugBottom-plugTop+1},(_,i)=>host.map.get(plugX,plugTop+i)).every(t=>t===T.EMPTY)
        : [after, unless, afterFlag, unlessFlag].some((v) => typeof v === 'string')
        ? (p: Play) =>
          (typeof after !== 'string' || beaten(p, after)) && (typeof unless !== 'string' || !beaten(p, unless)) &&
          (typeof afterFlag !== 'string' || (p.save.flags[afterFlag] ?? 0) > 0) &&
          (typeof unlessFlag !== 'string' || (p.save.flags[unlessFlag] ?? 0) <= 0)
        : undefined;
      const lang = p.game?.settings.lang;
      const translated = lang === 'tg' ? def.textTg : lang === 'en' ? def.textEn : def.text;
      return new Sign(x, y, str(translated, str(def.text, '...')), def.wall === true,
        (def.dir as 'down' | 'up' | 'left' | 'right' | undefined) ?? null, visible);
    }
    case 'enemy': {
      if (typeof def.unlessBoss === 'string' && (p.save.flags['boss:' + def.unlessBoss] || p.save.bosses.includes(def.unlessBoss))) return null;
      const kind = ngKind(p, str(def.kind, 'crawler'), x, y);
      const C = ENEMY_TYPES[kind];
      // побеждённый полубосс не возвращается
      if (!C || p.save.flags['elite:' + kind]) return null;
      const enemy = new C(p, x, y);
      if (typeof def.patrol === 'number') enemy.patrolRadius = def.patrol * TILE;
      if (enemy instanceof Bat && def.hallRoost===true && expedition && !atlas && isAuthoredBatHall(p.def) &&
          BAT_HALL_LAYOUT.roosts.some(([rx,ry])=>x===rx&&y===ry)) enemy.hallRoost=true;
      if(enemy instanceof CrystalBug&&x===CHASM_SENTRY.x&&y===CHASM_SENTRY.y&&expedition&&!atlas&&!p.rush&&isAuthoredChasm(p.def)){
        enemy.chasmSentry=true;
        enemy.patrolRadius=CHASM_SENTRY.patrol*TILE;
      }
      if (enemy instanceof Wisp && y===7 && (x===34 || x===95) && expedition && !atlas && !p.rush && isAuthoredGlow(p.def))
        enemy.grottoRoost=true;
      return tuneEnemy(kind, enemy);
    }
    case 'neon':
      if(def.roofFixture==='moon'&&expedition&&!p.rush&&roofWorkshopMounted(p.def)&&x===54&&y===22&&def.w===4)
        return new RoofMoonPanel(p,x,y,4,'МОҲ','#87e8d5',240,0,true);
      return new NeonSign(p, x, y, num(def.w, 3), str(def.word, 'НОН'), str(def.color, '#ff3d8b'), num(def.period, 240), num(def.offset, 0),
        def.always === true || (typeof def.steadyFlag === 'string' && !!p.save.flags[def.steadyFlag]));
    case 'gate': {
      if(mineCounterweightRole(p.def,def)==='shutter')
        return expedition&&!atlas&&!p.rush&&mineCounterweightMounted(p.def)&&mineCounterweightExact(def,'shutter')?new MineCounterweightGate(p):null;
      if(expedition&&!atlas&&!p.rush&&def.flag===UPPER_PIER_NET){
        const face=isAuthoredSpy(p.def)?SPY_LAYOUT.beach.spy:isAuthoredBeachOverlook(p.def)?SPY_LAYOUT.beach.beach:null;
        if(face&&x===face[0]&&y===face[1]&&def.h===face[2]-y+1&&(def.w??1)===1)
          return new SpyShoreGate(p,x,y,face[2]-y+1,UPPER_PIER_NET,'shutter');
      }
      if(def.concealedCampSeal===true&&def.flag===CAMP_LEDGE_SEAL_FLAG&&expedition&&!atlas&&
        isPamirCampLedge(p.def)&&x===LEDGE_CAMP_FACE[0]&&y===LEDGE_CAMP_FACE[1])
        return new ConcealedCampGate(p,x,y,LEDGE_CAMP_FACE[2]-y+1,CAMP_LEDGE_SEAL_FLAG,'stone');
      const legacy =
        // Saves predating the final call can already have reached the square.
        (!expedition && def.flag === 'all:c_dispatch_done,c_caller_met' && p.save.visited.includes('c_boss')) ||
        (typeof def.onlyWithFlag === 'string' && !p.save.flags[def.onlyWithFlag]) ||
        (typeof def.unlessAbility === 'string' && p.save.abilities.some((a) => a === def.unlessAbility)) ||
        (Array.isArray(def.unlessVisited) && def.unlessVisited.some((id) => typeof id === 'string' && p.save.visited.includes(id))) ||
        (typeof def.unlessBoss === 'string' && (p.save.flags['boss:' + def.unlessBoss] || p.save.bosses.includes(def.unlessBoss)));
      const flag = legacy ? str(def.fallbackFlag, '') : str(def.flag, 'gate');
      return flag ? new Gate(p, x, y, num(def.h, 3), flag, (def.style as GateStyle) ?? 'bars', num(def.w, 1)) : null;
    }
    case 'lamp':
      return new Lamp(p, x, y, str(def.flag, 'lamp'), num(def.need, 1),
        Array.isArray(def.requires) ? def.requires.filter((f): f is string => typeof f === 'string') : [],
        def.requiresLight === true, def.persist === true, str(def.legacyKey, ''));
    case 'lever':
      if(expedition&&!atlas&&def.flag===FANN_DRAIN_LATCH)
        return !p.rush&&isAuthoredFannBolt(p.def)&&x===FANN_BOLT_LEVER.x&&y===FANN_BOLT_LEVER.y?new FannBoltLever():null;
      if(expedition&&!atlas&&def.flag===MINE_HATCH_FLAG&&(def.mineHatch===true||isAuthoredMine(p.def)))
        return !p.rush&&isAuthoredMine(p.def)&&def.mineHatch===true&&x===MINE_HATCH.x&&y===MINE_HATCH.y?new MineHatchLever():null;
      return new Lever(p,x,y,str(def.flag,'lever'),def.millPogo===true&&def.flag===MILL_COUNTERWEIGHT_CLUTCH&&
        expedition&&!atlas&&isAuthoredMillCounterweight(p.def),def.millPrep===true&&def.flag===MILL_DRIVE_RETURN&&
        expedition&&!atlas&&isAuthoredMillDrive(p.def));
    case 'current':
      return new Current(x, y, num(def.w, 4), num(def.h, 2), num(def.flow, 1), str(def.stopFlag, '') || null, str(def.reverseFlag, '') || null, def.readable === true, num(def.period, 0));
    case 'rocks':
      return new RockSpawner(x, y, num(def.w, 6), num(def.every, 90), str(def.stopFlag, '') || null);
    case 'platform': {
      if(mineCounterweightRole(p.def,def)==='cage')
        return expedition&&!atlas&&!p.rush&&mineCounterweightMounted(p.def)&&mineCounterweightExact(def,'cage')?new MineCounterweight(p):null;
      if(def.bellowsHaul===true){
        const track=BELLOWS_HAUL.find(a=>a.x===x&&a.y===y&&a.w===def.w&&a.dx===def.dx&&
          a.period===def.period&&(def.dy===undefined||def.dy===0));
        return expedition&&!atlas&&!p.rush&&isAuthoredFannBellows(p.def)&&track
          ?new BellowsHaul(p,x,y,track.w,track.dx,0,track.period):null;
      }
      if(def.liftResonance===true){
        const lift=RESONANCE_LIFT_LAYOUT.lift;
        return expedition&&!atlas&&!p.rush&&isAuthoredResonanceLift(p.def)&&x===lift.x&&y===lift.y&&
          def.w===lift.w&&def.dy===lift.dy&&def.period===lift.period&&(def.dx===undefined||def.dx===0)
          ?new ResonanceLift(p,x,y,lift.w,lift.dy,lift.period):null;
      }
      if(def.millBalance===true&&expedition&&!atlas&&isAuthoredMillCounterweight(p.def))return new MillBalance(p);
      const Platform = def.millTray===true&&expedition&&!atlas&&isAuthoredMillSluice(p.def)
        ? MillTray : def.millHoist===true&&expedition&&!atlas&&(isAuthoredMillStore(p.def)||isAuthoredMillSluice(p.def)) ? MillHoist
          : def.suspended ? PostCradle : MovingPlatform;
      return new Platform(p, x, y, num(def.w, 3), num(def.dx, 0), num(def.dy, 0), num(def.period, 240));
    }
    case 'spring':
      return new HotSpring(x, y, num(def.w, 4), num(def.h, 1));
    case 'fannAirBubbles':
      return expedition&&!atlas&&!p.rush&&(
        isAuthoredFannAir(p.def)&&x===FANN_AIR_EMITTER.x&&y===FANN_AIR_EMITTER.y||
        isAuthoredFannSump(p.def)&&x===FANN_SUMP_LAYOUT.bubbles[0]&&y===FANN_SUMP_LAYOUT.bubbles[1]&&p.map.raw(x,y)===T.WATER)
        ?new FannAirBubbles(x,y):null;
    case 'bubbles':
      return new Bubbles(x, y, num(def.w, 2));
    case 'seal':
      return null;
    case 'whisper':
      return new Whisper(x, y, num(def.w, 1), num(def.h, 2), str(def.key, ''));
    case 'secret': {
      const key=str(def.key,""),w=num(def.w,2),h=num(def.h,2);
      if(def.roofWorkshop===true)return expedition&&!atlas&&!p.rush&&roofWorkshopMounted(p.def)&&key===MOON_SECRET&&x===54&&y===26&&w===4&&h===3
        ?new SecretZone(p,x,y,w,h,key,true,host=>atRoofBench(host)&&host.save.collected.includes(MOON_PURSE),host=>host.game.settings.lang==='en'?'The sign painter’s bench.':host.game.settings.lang==='tg'?'Мизи устои лавҳаҳо.':'Верстак мастера вывесок.'):null;
      if(key===ASHT_TRAIL_SECRET&&expedition&&!atlas&&isAuthoredAshtTrail(p.def)){
        const [l,t,r,b]=ASHT_TRAIL_LAYOUT.veil;
        if(p.rush||x!==l||y!==t||w!==r-l+1||h!==b-t+1||def.concealSense!==true)return null;
        return new SecretZone(p,x,y,w,h,key,true,host=>ashtTrailEntered(host.player));
      }
      if(key===TUGAI_OXBOW_SECRET&&expedition&&!atlas&&isAuthoredTugaiOxbow(p.def)){
        const [l,t,r,b]=TUGAI_OXBOW_LAYOUT.blind;
        if(p.rush||x!==l||y!==t||w!==r-l+1||h!==b-t+1||def.concealSense!==true)return null;
        return new SecretZone(p,x,y,w,h,key,true,host=>oxbowCacheEntered(host.player));
      }
      if(key===PAMIR_ROAD_CACHE.zone.key&&expedition&&!atlas) {
        const a=PAMIR_ROAD_CACHE.zone;
        if(p.rush||!isAuthoredPamirRoad(p.def)||x!==a.x||y!==a.y||w!==a.w||h!==a.h||def.concealSense!==true)return null;
        return new SecretZone(p,x,y,w,h,key,true,host=>pamirRoadCacheEntered(host.player),
          host=>MADINA_LETTER_WORDS[host.game.settings.lang].cache);
      }
      if(key===MINE_CACHE.zone.key&&expedition&&!atlas&&!p.rush&&isAuthoredMine(p.def)) {
        const a=MINE_CACHE.zone;
        if(x!==a.x||y!==a.y||w!==a.w||h!==a.h||def.concealSense!==true)return null;
        return new SecretZone(p,x,y,w,h,key,true,host=>mineCacheEntered(host.player));
      }
      return new SecretZone(p,x,y,w,h,key,def.concealSense===true&&expedition&&!atlas&&(isAuthoredEagleNest(p.def)||isAuthoredPierCaissons(p.def)||isAuthoredRuinsWell(p.def)));
    }
    case 'hint': {
      const lang = p.game?.settings.lang;
      const translated = lang === 'tg' ? def.textTg : lang === 'en' ? def.textEn : def.text;
      return new HintZone(x, y, num(def.w, 2), num(def.h, 3), str(translated, str(def.text, '')), str(def.need, '') || null, str(def.afterBoss, '') || null, str(def.unlessFlag, '') || null);
    }
    case 'lightbolt':
      return new LightBolt(num(def.px, 0), num(def.py, 0), num(def.dir, 1));
    case 'shade':
      return new ShadeCoins(x * TILE, y * TILE, num(def.amount, 0));
    default:
      return spawnExtra(def, p);
  }
}

// ───────────── Новая игра+: ремиксы комнат ─────────────

/** Стабильный хэш позиции в комнате — ремикс одинаков при каждом входе. */
function spot(room: string, x: number, y: number): number {
  let h = 2166136261;
  const k = `${room}:${x}:${y}`;
  for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Ближайший более злой родственник: та же высота и тот же способ передвижения. */
const NG_REMIX: Record<string, string> = { crawler: 'wolf', drone: 'bat' };

function ngKind(p: Play, kind: string, x: number, y: number): string {
  if (p.save.ngPlus <= 0) return kind;
  const to = NG_REMIX[kind];
  return to && spot(p.def.id, x, y) % 2 === 0 ? to : kind;
}

/** Без этих врагов ремикс не дублирует: большие, настенные или привязанные к механике. */
const NO_COPY = new Set(['golem', 'guardian', 'turret', 'lurker', 'swarm', 'knight', 'pixel', ...ELITE_KINDS]);

/**
 * В Новой игре+ часть врагов получает напарника в 2–3 клетках —
 * только если там свободно и под ногами такой же пол.
 */
export function ngExtras(p: Play): Entity[] {
  if (p.save.ngPlus <= 0 || p.def.boss) return [];
  const out: Entity[] = [];
  const m = p.map;
  for (const def of p.room.ents) {
    if (def.type !== 'enemy') continue;
    const kind = ngKind(p, str(def.kind, 'crawler'), def.x, def.y);
    if (NO_COPY.has(kind)) continue;
    const h = spot(p.def.id, def.x, def.y);
    if (h % 3 !== 0) continue;
    const C = ENEMY_TYPES[kind];
    if (!C) continue;
    const floor = isSolid(m.get(def.x, def.y + 1));
    for (const d of h & 8 ? [3, -3, 2, -2] : [-3, 3, -2, 2]) {
      const tx = def.x + d;
      if (tx < 1 || tx >= m.w - 1) continue;
      let free = true;
      for (let i = Math.min(def.x, tx); i <= Math.max(def.x, tx); i++) {
        if (isSolid(m.get(i, def.y)) || isSolid(m.get(i, def.y - 1)) || isSolid(m.get(i, def.y + 1)) !== floor) free = false;
      }
      if (!free) continue;
      out.push(tuneEnemy(kind, new C(p, tx, def.y)));
      break;
    }
  }
  return out;
}

// The seam is registered as a fake wall; its collision stays concealed until the real east strike.
class ConcealedCampGate extends Gate {
  override render():void {}
}
