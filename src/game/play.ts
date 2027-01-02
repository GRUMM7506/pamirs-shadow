import { tugaiCityPair,tugaiCityLinked,tugaiCityReturnAllowed,tugaiCityCrossingMatches } from '../world/tugai-city-return';
import { isAuthoredExpeditionPier } from '../world/expedition-diver';
import {cliffGaugeBackOrder} from './entities/riverbank';
import {expeditionLegacyTravelReady} from '../story/expedition-legacy-travel';
import {neonEndPair,neonEndTraversal,neonEndCrossing,neonEndTravelReady,neonEndLinked} from '../story/expedition-neon-end-route';
import {RIM_NEON_END_ROOM,isAuthoredRimNeonEnd} from '../world/neon-rim-end-route';
import {neonEndArchitecture,NEON_END_ART} from '../gfx/expedition-city-neon-end';
import {RimNeonCacheSeam} from './entities/rim-neon-cache';
import {RIM_NEON_CACHE_ROOM,isAuthoredRimNeonCache} from '../world/neon-rim-cache-route';
import {neonCachePair,neonCacheLinked,neonCacheTraversal,neonCacheCrossing,neonCacheRootCheckpoint,neonCachePassKey,neonCacheDiscovered} from '../story/expedition-neon-cache-route';
import {neonCacheArchitecture,NEON_CACHE_ART} from '../gfx/expedition-city-neon-cache';
import {neonRoadArchitecture,NEON_ROAD_ART} from '../gfx/expedition-city-neon-road';
import {neonRoadLinked,neonRoadPair,neonRoadTraversal,neonRoadCrossing,neonRoadArchive,neonCallArchiveStand} from '../story/expedition-neon-road-route';
import {RIM_NEON_ROAD_ROOM,isAuthoredRimNeonRoad,rimNeonRoadWind} from '../world/neon-rim-road-route';
import {RimNeonRoadTrial} from './entities/rim-neon-road';
import {RimEchoCacheSeam,RimEchoCacheTrial} from './entities/rim-echo-cache';
import {RIM_ECHO_CACHE_ROOM,isAuthoredRimEchoCache} from '../world/echo-rim-cache-route';
import {echoCachePair,echoCacheLinked,echoCacheTraversal,echoCacheCrossing,echoCacheArchive,echoCachePassKey,echoCacheDiscovered} from '../story/expedition-echo-cache-route';
import {echoCacheArchitecture,ECHO_CACHE_ART} from '../gfx/expedition-under-echo-cache';
import {echoEndArchitecture} from '../gfx/under-echo-courier';
import {RimEchoEndTrial} from './entities/rim-echo-end';
import {RIM_ECHO_END_ROOM,isAuthoredRimEchoEnd} from '../world/echo-rim-end-route';
import {echoEndLinked,echoEndPair,echoEndTraversal,echoEndCrossing,echoEndDropCrossing,echoEndArchive,echoEndHasPattern} from '../story/expedition-echo-end-route';
import {echoRoadArchitecture,ECHO_ROAD_ART} from '../gfx/expedition-under-echo-road';
import {RimEchoRoadTrial,echoRoadRing} from './entities/rim-echo-road';
import {RIM_ECHO_ROAD_ROOM,isAuthoredRimEchoRoad} from '../world/echo-rim-road-route';
import {echoRoadLinked,echoRoadPair,echoRoadTraversal,echoRoadCrossing,echoRoadArchive} from '../story/expedition-echo-road-route';
import {RimCloudCacheSeam,RimCloudCacheTrial} from './entities/rim-cloud-cache';
import {RIM_CLOUD_CACHE_ROOM,RIM_CLOUD_CACHE_ART,isAuthoredRimCloudCache} from '../world/cloud-rim-cache-route';
import {cloudCachePair,cloudCacheLinked,cloudCacheTraversal,cloudCacheCrossing,cloudCacheArchive,cloudCachePassKey,cloudCacheDiscovered} from '../story/expedition-cloud-cache-route';
import {cloudCacheLocalArchitecture} from '../gfx/expedition-asht-cloud-cache';
import {RimCloudRoadTrial} from './entities/rim-cloud-road-trial';
import {RIM_CLOUD_END_ROOM,isAuthoredRimCloudEnd} from '../world/cloud-rim-end-route';
import {cloudEndPair,cloudEndTraversal,cloudEndCrossing,cloudEndTravelReady} from '../story/expedition-cloud-end-route';
import {rimCloudEndArchitecture} from '../gfx/expedition-asht-cloud-end';
import {RIM_CLOUD_ROAD_ROOM,isAuthoredRimCloudRoad} from '../world/cloud-rim-road-route';
import {cloudRoadPair,cloudRoadTraversal,cloudRoadCrossing,cloudRoadArchive} from '../story/expedition-cloud-road-route';
import {RIM_RIVER_END_ROOM,isAuthoredRimRiverEnd} from '../world/river-rim-end-route';
import {riverEndPair,riverEndTraversal,riverEndCrossing,riverEndRootCheckpoint,riverEndTravelReady} from '../story/expedition-river-end-route';
import {rimRiverEndArchitecture} from '../gfx/expedition-tugai-river-end';
import {RimRiverRoadTrial,riverRoadCurrentDef} from './entities/rim-river-road-trial';
import {RIM_RIVER_CACHE_ROOM,RIM_RIVER_CACHE_LAYOUT as RC} from '../world/river-rim-cache-route';
import {RimRiverCacheSeam} from './entities/rim-river-cache';
import {riverCachePair,riverCacheLinked,riverCacheTraversal,riverCacheCrossing,riverCacheRootCheckpoint,riverCachePassKey,riverCacheDiscovered} from '../story/expedition-river-cache-route';
import {RIM_RIVER_ROAD_ROOM,RIM_RIVER_ROAD_LAYOUT as RR,isAuthoredRimRiverRoad} from '../world/river-rim-road-route';
import {riverRoadPair,riverRoadTraversal,riverRoadCrossing,riverRoadArchive,riverRoadLinked} from '../story/expedition-river-road-route';
import {RimCourtCacheSeam,courtCacheRing} from './entities/rim-court-cache';
import {RIM_COURT_CACHE_ROOM,isAuthoredRimCourtCache} from '../world/court-rim-cache-route';
import {rimCourtCacheArchitecture} from '../gfx/expedition-hisor-court-cache';
import {courtCachePair,courtCacheLinked,courtCacheTraversal,courtCacheCrossing,courtCacheRootCheckpoint,courtCachePassKey,courtCacheDiscovered} from '../story/expedition-court-cache-route';
import {RimCourtEndTrial} from './entities/rim-court-end';
import {RIM_COURT_END_ROOM,isAuthoredRimCourtEnd} from '../world/court-rim-end-route';
import {courtEndPair,courtEndLinked,courtEndTraversal,courtEndCrossing,courtEndRootCheckpoint} from '../story/expedition-court-end-route';
import {rimCourtRoadArchitecture} from '../gfx/expedition-hisor-court-road';
import {rimCourtEndArchitecture} from '../gfx/expedition-hisor-court-end';
import {RimCourtRoadTrial} from './entities/rim-court-road';
import {RIM_COURT_ROAD_ROOM,isAuthoredRimCourtRoad} from '../world/court-rim-road-route';
import {courtRoadPair,courtRoadTraversal,courtRoadCrossing,courtRoadRootCheckpoint} from '../story/expedition-court-road-route';
import {rimWindCacheArchitecture} from '../gfx/expedition-pamir-wind-cache';
import {RimWindCacheSeam,windCacheRing,windCacheWind} from './entities/rim-wind-cache';
import {RIM_WIND_CACHE_ROOM} from '../world/wind-rim-cache-route';
import {windCachePair,windCacheLinked,windCacheTraversal,windCacheCrossing,windCacheRootCheckpoint,windCachePassKey,windCacheDiscovered} from '../story/expedition-wind-cache-route';
import {RIM_WIND_END_ROOM,isAuthoredRimWindEnd} from '../world/wind-rim-end-route';
import {RimWindEndTrial} from './entities/rim-wind-end';
import {windEndPair,windEndTraversal,windEndCrossing,windEndRootCheckpoint,windEndTravelReady} from '../story/expedition-wind-end-route';
import {RIM_WIND_ROAD_ROOM,isAuthoredRimWindRoad,rimWindRoadWind} from '../world/wind-rim-road-route';
import {windRoadRingAvailable} from '../world/wind-road-wind';
import {RimWindRoadTrial,windRoadMounted} from './entities/rim-wind-road';
import {windRoadPair,windRoadTraversal,windRoadCrossing,windRoadArchive} from '../story/expedition-wind-road-route';
import {rimKilnCacheArchitecture} from '../gfx/expedition-ruins-kiln-cache';
import {RIM_KILN_CACHE_ROOM,isAuthoredRimKilnCache} from '../world/kiln-rim-cache-route';
import {kilnCachePair,kilnCacheLinked,kilnCacheTraversal,kilnCacheCrossing,kilnCacheArchive,kilnCacheDiscovered,kilnCachePassKey} from '../story/expedition-kiln-cache-route';
import {rimKilnEndArchitecture} from '../gfx/expedition-ruins-kiln-end';
import {RIM_KILN_END_ROOM,isAuthoredRimKilnEnd} from '../world/kiln-rim-end-route';
import {kilnEndPair,kilnEndTraversal,kilnEndCrossing,kilnEndArchive} from '../story/expedition-kiln-end-route';
import {RIM_SHIFT_CACHE_ROOM,isAuthoredRimShiftCache} from '../world/shift-rim-cache-route';
import {shiftCachePair,shiftCacheLinked,shiftCacheTraversal,shiftCacheCrossing,shiftCacheArchive,shiftCachePassKey,shiftCacheDiscovered} from '../story/expedition-shift-cache-route';
import {RimShiftCacheSeam} from './entities/rim-shift-cache';
import {rimShiftCacheArchitecture} from '../gfx/expedition-fann-shift-cache';
import {RIM_SHIFT_END_ROOM,isAuthoredRimShiftEnd} from '../world/shift-rim-end-route';
import {shiftEndPair,shiftEndTraversal,shiftEndCrossing,shiftEndArchive} from '../story/expedition-shift-end-route';
import {rimShiftRoadArchitecture} from '../gfx/expedition-fann-shift-road';
import {rimShiftEndArchitecture} from '../gfx/expedition-fann-shift-end';
import {RIM_SHIFT_ROAD_ROOM,isAuthoredRimShiftRoad} from '../world/shift-rim-road-route';
import {shiftRoadPair,shiftRoadLinked,shiftRoadTraversal,shiftRoadCrossing,shiftRoadArchive} from '../story/expedition-shift-road-route';
import {RimShiftRoadTrial} from './entities/rim-shift-road-trial';
import {rimKilnRoadArchitecture} from '../gfx/expedition-ruins-kiln-road';
import {RIM_KILN_ROAD_ROOM,isAuthoredRimKilnRoad} from '../world/kiln-rim-road-route';
import {kilnRoadPair,kilnRoadTraversal,kilnRoadCrossing,kilnRoadArchive} from '../story/expedition-kiln-road-route';
import {RimKilnRoadTrial} from './entities/rim-kiln-road-trial';
import {rimMirrorCacheArchitecture} from '../gfx/expedition-lake-mirror-cache';
import {RIM_MIRROR_CACHE_ROOM,isAuthoredRimMirrorCache} from '../world/mirror-cache-route';
import {mirrorCachePair,mirrorCacheLinked,mirrorCacheTraversal,mirrorCacheCrossing,mirrorCacheArchive,mirrorCacheDiscovered,mirrorCachePassKey} from '../story/expedition-mirror-cache-route';
import {RimMirrorCacheTrial,mirrorCacheCurrentDefs,mirrorCacheCurrentAt} from './entities/rim-mirror-cache-trial';
import {rimMirrorEndArchitecture} from '../gfx/expedition-lake-mirror-end';
import {RIM_MIRROR_END_ROOM,isAuthoredRimMirrorEnd} from '../world/mirror-end-route';
import {mirrorEndPair,mirrorEndTraversal,mirrorEndCrossing,mirrorEndArchive} from '../story/expedition-mirror-end-route';
import {RimMirrorEndTrial} from './entities/rim-mirror-end-trial';
import {rimMirrorRoadArchitecture} from '../gfx/expedition-lake-mirror-road';
import {RIM_MIRROR_ROAD_ROOM,isAuthoredRimMirrorRoad} from '../world/mirror-road-route';
import {mirrorRoadPair,mirrorRoadTraversal,mirrorRoadCrossing,mirrorRoadArchive} from '../story/expedition-mirror-road-route';
import {RimMirrorRoadTrial,mirrorRoadCurrentDef} from './entities/rim-mirror-road-trial';
import {rimRidgeCacheArchitecture} from '../gfx/expedition-varzob-ridge-cache';
import {rimRidgeEndArchitecture} from '../gfx/expedition-varzob-ridge-end';
import {rimRidgeArchitecture} from '../gfx/expedition-varzob-ridge';
import {RIM_RIDGE_CACHE_ROOM,isAuthoredRimRidgeCache} from '../world/ridge-cache-route';
import {ridgeCachePair,ridgeCacheLinked,ridgeCacheTraversal,ridgeCacheCrossing,ridgeCacheArchive,ridgeCacheDiscovered,ridgeCachePassKey} from '../story/expedition-ridge-cache-route';
import {RimRidgeCacheSeam} from './entities/rim-ridge-cache';
import {RIM_RIDGE_END_ROOM,isAuthoredRimRidgeEnd} from '../world/ridge-end-route';
import {ridgeEndPair,ridgeEndLinked,ridgeEndTraversal,ridgeEndCrossing,ridgeEndArchive} from '../story/expedition-ridge-end-route';
import {RimRidgeCapricorn} from './entities/rim-ridge-boss';
import {nativeAttackBox,nativeStartMelee,nativeMeleeWindow,nativeMeleeHit} from './native-melee';
import {RIM_RIDGE_ROOM,isAuthoredRimRidge} from '../world/ridge-route';
import {ridgePair,ridgeLinked,ridgeTraversal,ridgeCrossing,ridgeArchive,ridgeFallback} from '../story/expedition-ridge-route';
import {RimRidgeTrial} from './entities/rim-ridge-trial';
import {FANN_PAPER_ROOM,isAuthoredFannPaper} from '../world/paper-route';
import {fannPaperArchitecture} from '../gfx/expedition-fann-paper';
import {paperPair,paperAllows,paperLinked,paperCrossing,paperCheckpoint} from '../story/expedition-paper-route';
import {TUGAI_WHISPER_ROOM,isAuthoredTugaiWhisper} from '../world/whisper-route';
import {tugaiWhisperArchitecture} from '../gfx/expedition-tugai-whisper';
import {whisperPair,whisperAllows,whisperLinked,whisperCrossing,whisperCheckpoint} from '../story/expedition-whisper-route';
import {pamirMailbagArchitecture} from '../gfx/expedition-pamir-mailbag';
import {PamirMailbagTrial} from './entities/pamir-mailbag-trial';
import {PAMIR_MAILBAG_ROOM,isAuthoredPamirMailbag} from '../world/mailbag-route';
import {mailbagPair,mailbagAllows,mailbagLinked,mailbagCrossing,mailbagCheckpoint} from '../story/expedition-mailbag-route';
import {pamirCopperArchitecture} from '../gfx/expedition-pamir-copper';
import {PamirCopperTrial} from './entities/pamir-copper-trial';
import {PAMIR_COPPER_ROOM,PAMIR_COPPER_LAYOUT,isAuthoredPamirCopper,pamirCopperWind} from '../world/copper-route';
import {copperPair,copperAllows,copperLinked,copperCrossing,copperCheckpoint} from '../story/expedition-copper-route';
import {UNDER_NEGATIVE_ROOM,isAuthoredUnderNegative} from '../world/negative-route';
import {underNegativeArchitecture} from '../gfx/expedition-under-negative';
import {negativePair,negativeAllows,negativeLinked,negativeCrossing,negativeCheckpoint} from '../story/expedition-negative-route';
import {fannGlassArchitecture} from '../gfx/expedition-fann-glass';
import {FannGlassTrial} from './entities/fann-glass-trial';
import {FANN_GLASS_ROOM,isAuthoredFannGlass} from '../world/glass-route';
import {glassPair,glassAllows,glassLinked,glassCrossing,glassCheckpoint} from '../story/expedition-glass-route';
import {RuinsCoinTrial} from './entities/ruins-coin-trial';
import {RUINS_COIN_ROOM,isAuthoredRuinsCoin} from '../world/coin-route';
import {coinPair,coinAllows,coinLinked,coinCrossing,coinCheckpoint} from '../story/expedition-coin-route';
import {RUINS_PALM_ROOM} from '../world/palm-route';
import {palmPair,palmAllows,palmLinked,palmCrossing,palmCheckpoint} from '../story/expedition-palm-route';
import {ASHT_CLOSET_ROOM} from '../world/asht-closet-route';
import {closetPair,closetAllows,closetLinked,closetCrossing,closetCheckpoint} from '../story/expedition-asht-closet-route';
import {VarzobLinenTrial,VarzobLinenSheetCue} from './entities/varzob-linen-trial';
import {VARZOB_LINEN_ROOM,isAuthoredVarzobLinen} from '../world/linen-route';
import {linenPair,linenAllows,linenLinked,linenCrossing,linenCheckpoint,linenRoofResume} from '../story/expedition-linen-route';
import {PAMIR_ROPE_ROOM} from '../world/pamir-rope-route';
import {ropeTrailPair,ropeTrailAllows,ropeTrailLinked,ropeTrailCrossing,ropeTrailCheckpoint} from '../story/expedition-pamir-rope-route';
import {PamirTrackSnow} from './entities/pamir-track-snow';
import {PAMIR_TRACK10_ROOM,isAuthoredPamirTrack10} from '../world/pamir-track10-route';
import {trackTenPair,trackTenLinked,trackTenCrossing,trackTenCheckpoint} from '../story/expedition-pamir-track-ten-route';
import {PamirTrackLee} from './entities/pamir-track-lee';
import {PAMIR_TRACK09_ROOM,PAMIR_TRACK09_WIND,isAuthoredPamirTrack09} from '../world/pamir-track09-route';
import {trackNinePair,trackNineLinked,trackNineCrossing,trackNineCheckpoint} from '../story/expedition-pamir-track-nine-route';
import {PamirTrackShadow} from './entities/pamir-track-shadow';
import {PAMIR_TRACK08_ROOM,isAuthoredPamirTrack08} from '../world/pamir-track08-route';
import {trackEightPair,trackEightLinked,trackEightCrossing,trackEightCheckpoint} from '../story/expedition-pamir-track-eight-route';
import {PamirTrackContinuous} from './entities/pamir-track-continuous';
import {PAMIR_TRACK07_ROOM,isAuthoredPamirTrack07} from '../world/pamir-track07-route';
import {trackSevenPair,trackSevenLinked,trackSevenCrossing,trackSevenCheckpoint} from '../story/expedition-pamir-track-seven-route';
import {PamirTrackRings} from './entities/pamir-track-rings';
import {PAMIR_TRACK06_ROOM,isAuthoredPamirTrack06} from '../world/pamir-track06-route';
import {trackSixPair,trackSixLinked,trackSixCrossing,trackSixCheckpoint} from '../story/expedition-pamir-track-six-route';
import {pamirTrackIceReboundArchitecture} from '../gfx/expedition-pamir-ice-rebound';
import {pamirTrackRingsArchitecture} from '../gfx/expedition-pamir-rings';
import {pamirTrackContinuousArchitecture} from '../gfx/expedition-pamir-continuous';
import {pamirTrackShadowArchitecture} from '../gfx/expedition-pamir-shadow';
import {pamirTrackLeeArchitecture} from '../gfx/expedition-pamir-lee';
import {pamirTrackSnowArchitecture} from '../gfx/expedition-pamir-snow';
import {pamirRopeArchitecture} from '../gfx/expedition-pamir-rope';
import {PamirTrackIceRebound} from './entities/pamir-track-ice-rebound';
import {PAMIR_TRACK05_ROOM,isAuthoredPamirTrack05} from '../world/pamir-track05-route';
import {trackFivePair,trackFiveLinked,trackFiveCrossing,trackFiveCheckpoint} from '../story/expedition-pamir-track-five-route';
import {pamirTrackOverhangArchitecture} from '../gfx/expedition-pamir-overhang';
import {PamirTrackOverhang} from './entities/pamir-track-overhang';
import {PAMIR_TRACK04_ROOM,isAuthoredPamirTrack04} from '../world/pamir-track04-route';
import {trackFourPair,trackFourLinked,trackFourCrossing,trackFourCheckpoint} from '../story/expedition-pamir-track-four-route';
import {pamirTrackMittenArchitecture} from '../gfx/expedition-pamir-mitten';
import {PamirTrackGlove} from './entities/pamir-track-glove';
import {PAMIR_TRACK03_ROOM,isAuthoredPamirTrack03} from '../world/pamir-track03-route';
import {trackThreePair,trackThreeLinked,trackThreeCrossing,trackThreeCheckpoint} from '../story/expedition-pamir-track-three-route';
import {pamirTrackGustArchitecture} from '../gfx/expedition-pamir-gust';
import {PamirTrackGust} from './entities/pamir-track-gust';
import {PAMIR_TRACK02_ROOM,isAuthoredPamirTrack02,pamirTrack02Wind} from '../world/pamir-track02-route';
import {trackTwoPair,trackTwoLinked,trackTwoCrossing,trackTwoCheckpoint} from '../story/expedition-pamir-track-two-route';
import {PAMIR_TRACK_ROOM,isAuthoredPamirTrack} from '../world/pamir-track-route';
import {pamirTrackArchitecture} from '../gfx/expedition-pamir-track';
import {rimWindRoadArchitecture} from '../gfx/expedition-pamir-wind-road';
import {rimWindEndArchitecture} from '../gfx/expedition-pamir-wind-end';
import {PamirTrackTrial} from './entities/pamir-track-trial';
import {trackAllows,trackPair,trackLinked,trackCrossing,trackCheckpoint} from '../story/expedition-pamir-track-route';
import {LAKE_CHIME_ROOM} from '../world/lake-chime-route';
import {lakeChimeAllows,lakeChimePair,lakeChimeLinked,lakeChimeCrossing,lakeChimeCheckpoints,lakeChimeFallback} from '../story/expedition-lake-chime-route';
import {ASHT_WHEEL_ROOM,isAuthoredAshtWheel} from '../world/asht-wheel-route';
import {wheelAllows,ashtWheelPair,ashtWheelLinked,ashtWheelCrossing,ashtWheelCheckpoints,ashtWheelFallback} from '../story/expedition-asht-wheel-route';
import {TUGAI_MOOR_ROOM,isAuthoredTugaiMoor} from '../world/moor-route';
import {moorAllows,moorPair,moorLinked,moorCrossing,moorCheckpoint,MOOR_FARE_COST} from '../story/expedition-tugai-moor-route';
import {MOOR_WORDS} from '../story/expedition-tugai-moor';
import {moorFareGateAllowed} from './entities/tugai-moor-fare';
import {TUGAI_COTTON_ROOM,isAuthoredTugaiCotton} from '../world/cotton-route';
import {cottonAllows,cottonPair,cottonLinked,cottonCrossing,cottonCheckpoint} from '../story/expedition-tugai-cotton-route';
import {TUGAI_NET_ROOM,isAuthoredTugaiNet} from '../world/net-route';
import {netAllows,netPair,netLinked,netCrossing,netCheckpoint} from '../story/expedition-tugai-net-route';
import {LAKE_DOOR_ROOM,isAuthoredLakeDoor} from '../world/lake-door';
import {lakeDoorAllows,lakeDoorPair,lakeDoorLinked,lakeDoorCrossing,lakeDoorCheckpoint} from '../story/expedition-lake-door-route';
import {FANN_WAVES_ROOM,isAuthoredFannWaves} from '../world/fann-waves';
import {fannWavesPair,fannWavesLinked,fannWavesCrossing} from '../story/expedition-fann-waves-route';
import {FannWavesTrial,FannWaveShade} from './entities/fann-waves-trial';
import {FANN_CHAIN_ROOM} from '../world/fann-chain';
import {chainPair,chainLinked,chainCrossing} from '../story/expedition-fann-chain-route';
import {FANN_PIPE_ROOM,FANN_PIPE_LAYOUT} from '../world/fann-pipe';
import {pipeAllows,pipePair,pipeLinked,pipeCrossing,mineCheckpoint} from '../story/expedition-fann-pipe-route';
import {FANN_TOOLS_ROOM} from '../world/fann-tools';
import {toolsAllows,toolsPair,toolsLinked,toolsCrossing} from '../story/expedition-fann-tools-route';
import {FANN_SUMP_ROOM,FANN_SUMP_LAYOUT,isAuthoredFannSump} from '../world/fann-sump';
import {sumpAllows,sumpPair,sumpLinked,sumpCrossing} from '../story/expedition-fann-sump-route';
import {UNDER_LAMP_ROOM,isAuthoredUnderLamp} from '../world/under-lamp-route';
import {underLampArchitecture} from '../gfx/expedition-under-lamp';
import {underLampAllows,underLampPair,underLampLinked,underLampCrossing} from '../story/expedition-under-lamp-route';
import {underLampLetterEarned} from '../story/expedition-under-lamp';
import {UnderLampTrial,UnderLampLetter} from './entities/under-lamp-trial';
import {UNDER_CUT_ROOM,isAuthoredUnderCut} from '../world/under-cut-route';
import {underCutArchitecture} from '../gfx/expedition-under-cut';
import {underCutAllows,underCutPair,underCutCrossing,underCutLinked,backstageCheckpoints,underCutCheckpointFallback,underLampCheckpointFallback} from '../story/expedition-under-cut-route';
import { wavesArchitecture as underWavesArchitecture } from '../gfx/expedition-under-waves';
import { UNDER_WAVES_ROOM,isAuthoredUnderWaves } from '../world/under-waves-route';
import { underWavesAllows,underWavesPair,underWavesLinked,underWavesCrossing,underWavesCheckpointFallback } from '../story/expedition-under-waves-route';
import { UnderWavesTrial,UnderWavesShadow } from './entities/under-waves-trial';
import { retakeArchitecture } from '../gfx/expedition-retake';
import { RETAKE_ROOM } from '../world/retake-route';
import { retakePair,retakeAllows,retakeLinked,retakeCrossing,retakeCheckpointFallback } from '../story/expedition-retake-route';
import { chalkArchitecture } from '../gfx/expedition-chalk';
import { CHALK_ROOM } from '../world/chalk-route';
import { chalkAllows,chalkPair,chalkLinked,chalkCrossing,chalkCheckpointFallback } from '../story/expedition-chalk-route';
import { frameArchitecture } from '../gfx/expedition-frame';
import { FRAME_ROOM } from '../world/frame-route';
import { frameAllows,framePair,frameLinked,frameCrossing,frameCheckpointFallback } from '../story/expedition-frame-route';
import { lakeHornArchitecture } from '../gfx/expedition-lake-horn';
import { lakeChimeArchitecture } from '../gfx/expedition-lake-chime';
import { lakeDoorArchitecture } from '../gfx/expedition-lake-door';
import { LAKE_HORN_ROOM } from '../world/lake-horn-route';
import { lakeHornAllows,lakeHornPair,lakeHornLinked,lakeHornCrossing,lakeHornCheckpointFallback,lakeHornWheelArrival,lakeHornWheelResume,LAKE_HORN_WHEEL_ENTERED } from '../story/expedition-lake-horn-route';
import { birdArchitecture } from '../gfx/expedition-bird';
import { BIRD_ROOM } from '../world/bird-route';
import { birdAllows,birdPair,birdLinked,birdCrossing,birdCheckpointFallback } from '../story/expedition-bird-route';
import { teaArchitecture } from '../gfx/expedition-tea';
import { TEA_ROOM,isAuthoredTea } from '../world/tea-route';
import { teaAllows,teaPair,teaLinked,teaCrossing,teaCheckpoint,teaCheckpointFallback } from '../story/expedition-tea-route';
import { hornArchitecture } from '../gfx/expedition-horn';
import { HORN_ROOM,isAuthoredHorn } from '../world/horn-route';
import { hornAllows,hornPair,hornLinked,hornCrossing,hornCheckpoint,hornCheckpointFallback,hornThreadsResume,HORN_THREADS_ENTERED } from '../story/expedition-horn-route';
import { cloudPastureArchitecture } from '../gfx/expedition-cloud-pasture';
import { CLOUD_PASTURE_ROOM,isAuthoredCloudPasture } from '../world/cloud-pasture-route';
import { cloudPastureAllows,cloudPasturePair,cloudPastureLinked,cloudPastureCrossing,cloudPastureCheckpoint,cloudPastureCheckpointFallback } from '../story/expedition-cloud-pasture-route';
import { shearsTallyRestoreAllowed,shearsTallyWall } from '../world/expedition-shears';
import { shearsArchitecture,drawShearsTallyBack,drawShearsTallyTerrain } from '../gfx/expedition-shears';
import { ashtWheelArchitecture } from '../gfx/expedition-asht-wheel';
import { SHEARS_ROOM,isAuthoredShears } from '../world/shears-route';
import { shearsAllows,shearsPair,shearsLinked,shearsCrossing,shearsCheckpointFallback } from '../story/expedition-shears-route';
import { satchelArchitecture } from '../gfx/expedition-satchel';
import { SATCHEL_ROOM,isAuthoredSatchel } from '../world/satchel-route';
import { satchelAllows,satchelPair,satchelLinked,satchelCrossing,satchelCheckpoint,satchelCheckpointFallback } from '../story/expedition-satchel-route';
import { saltStepArchitecture } from '../gfx/expedition-salt-step';
import { STEP_ROOM,isAuthoredSaltStep } from '../world/salt-step-route';
import { saltStepAllows,saltStepCrossing,saltStepPair,saltStepLinked,saltStepCheckpoint,saltStepCheckpointFallback } from '../story/expedition-salt-step-route';
import { woolArchitecture } from '../gfx/expedition-wool';
import { woolAllows,woolCrossing,woolPair,woolLinked,woolCheckpoint,woolCheckpointFallback,woolFoldResume,woolFoldNeedsRecovery,woolFoldArchiveFallback,WOOL_FOLD_ENTERED } from '../story/expedition-wool-route';
import { WOOL_ROOM,isAuthoredWool } from '../world/wool-route';
import { KilnTrial } from './entities/kiln-trial';
import { kilnArchitecture } from '../gfx/expedition-kiln';
import { kilnAllows,kilnCheckpointReady,kilnCheckpointFallback,kilnCrossing,kilnPair } from '../story/expedition-kiln-route';
import { KILN_ROOM,isAuthoredKiln } from '../world/kiln-route';
import { restArchitecture } from '../gfx/expedition-rest';
import { restAllows,restCheckpointReady,restCheckpointFallback,restCrossing,restPair } from '../story/expedition-rest-route';
import { REST_ROOM,isAuthoredRest } from '../world/rest-route';
import { vaultAllows,vaultCheckpointReady,vaultCheckpointFallback,vaultCrossing,vaultPair } from '../story/expedition-vault-route';
import { VAULT_ROOM,isAuthoredVault } from '../world/vault-route';
import { vaultArchitecture } from '../gfx/expedition-vault';
import { lineAllows,lineCheckpointReady,lineCheckpointFallback,lineCrossing,linePair } from '../story/expedition-line-route';
import { LINE_ROOM } from '../world/line-route';
import { lineArchitecture } from '../gfx/expedition-line';
import { hasExpeditionSubmergedSpikes } from '../world/expedition-buoy-spikes';
import { dyeAllows,dyeCheckpointReady,dyeCrossing,dyeFallback,dyePair } from '../story/expedition-dye-route';
import { DYE_ROOM } from '../world/dye-route';
import { dyeArchitecture } from '../gfx/expedition-dye';
import { ASH_POTTER_MARK,ashReturnKnown,ashStampKnown } from '../story/expedition-ash';
import { ashAllows,ashCheckpointReady,ashCrossing,ashPair } from '../story/expedition-ash-route';
import { ASH_ROOM } from '../world/ash-route';
import { ashArchitecture } from '../gfx/expedition-ash';
import { clayAllows,clayCheckpoint,clayCrossing,clayPair,claySkin } from '../story/expedition-clay-route';
import { clayFrescoArchitecture } from '../gfx/expedition-clay-fresco';
import { CLAY_LAYOUT,CLAY_ROOM } from '../world/clay-route';
import { wavesCheckpoint,wavesCrossing,wavesPair } from '../story/expedition-waves-checkpoint';
import { WAVES_ROOM,isAuthoredWaves } from '../world/waves-route';
import { wavesArchitecture,WAVES_POOL_COLOR } from '../gfx/expedition-waves';
import { spoorAllowed,spoorCheckpoint,spoorCrossing,spoorPair } from '../story/expedition-spoor-checkpoint';
import { SPOOR_LAYOUT,SPOOR_ROOM,isAuthoredSpoor } from '../world/spoor-route';
import { willowAllowed,willowCheckpoint,willowCrossing,willowPair } from '../story/expedition-willow-checkpoint';
import { WILLOW_ROOM, isAuthoredWillow } from '../world/willow-route';
import { willowArchitecture, drawWillowPoolRipples, WILLOW_WATER } from '../gfx/expedition-willow';
import { spoorArchitecture } from '../gfx/expedition-spoor';
import {tugaiNetArchitecture} from '../gfx/expedition-tugai-net';
import {tugaiCottonArchitecture} from '../gfx/expedition-tugai-cotton';
import {tugaiMoorArchitecture} from '../gfx/expedition-tugai-moor';
import {rimRiverRoadArchitecture} from '../gfx/expedition-tugai-river-road';
import { emptyNestAllowed,emptyNestCheckpoint,emptyNestCrossing,emptyNestPair } from '../story/expedition-tugai-nest-checkpoint';
import { EMPTY_NEST_ROOM } from '../world/empty-nest-route';
import { splitShoreAllowed,splitShoreCheckpoint,splitShoreCrossing,splitShorePair } from '../story/expedition-split-shore-checkpoint';
import { SPLIT_ROOM } from '../world/split-route';
import { reedBundlesAllowed,reedBundlesCheckpoint,reedBundlesCrossing,reedBundlesPair } from '../story/expedition-reed-bundles-checkpoint';
import { REED_ROOM } from '../world/reed-bundles-route';
import { opticsShaftCheckpoint,opticsShaftCrossing,opticsShaftPair } from '../story/expedition-optics-shaft-checkpoint';
import { opticsShaftAuthorized } from '../story/expedition-optics-shaft';
import { LENS_ROOM } from '../world/lens-route';
import { nestLedgeAllowed,nestLedgeCheckpoint,nestLedgeCrossing,nestLedgePair } from '../story/expedition-nest-ledge-checkpoint';
import { LOW_ROOM } from '../world/low-route';
import { EAGLE_NEST_ROOM } from '../world/expedition-eagle-nest';
import { shepherdVaneAllowed,shepherdVaneCheckpoint,shepherdVaneCrossing,shepherdVanePair } from '../story/expedition-shepherd-vane-checkpoint';
import { VANE_ROOM } from '../world/vane-route';
import { dryingBrakeAllows,dryingBrakeCheckpoint,dryingBrakeCrossing,dryingBrakePair } from '../story/expedition-drying-brake-checkpoint';
import { BRAKE_ROOM } from '../world/brake-route';
import { flumeArchitecture,shoreFlumeArchitecture } from '../gfx/expedition-flume';
import { brakeRouteArchitecture } from '../gfx/expedition-drying-brake';
import { vaneRouteArchitecture } from '../gfx/expedition-shepherd-vane';
import { nestLedgeArchitecture } from '../gfx/expedition-nest-ledge';
import { opticsShaftArchitecture } from '../gfx/expedition-optics-shaft';
import { reedBundlesArchitecture } from '../gfx/expedition-reed-bundles';
import { FLUME_ROOM } from '../world/flume-route';
import { flumeCheckpoint } from '../story/expedition-flume-checkpoint';
import { flumeAllows,flumeCrossingMatches,flumePairBranch } from '../story/expedition-flume-pairs';
import { beachSpyApronArchitecture,lakeSpyglassArchitecture } from '../gfx/expedition-spyglass';
import { SPY_ROOM,SPY_LAYOUT,isAuthoredSpy } from '../world/spy-route';
import { spyCheckpoint,spyLinked,spyNetReady } from '../story/expedition-spy-checkpoint';
import { RIGGER_LAYOUT,RIGGER_ROOM,isAuthoredRigger } from '../world/rigger-route';
import { RiggerFloatPost } from './entities/rigger';
import { RIGGER_FLOAT,riggerFloatPlaced,riggerFloatReady } from '../story/expedition-rigger';
import { riggerCheckpointReady,riggerLinked } from '../story/expedition-rigger-checkpoint';
import { OILER_LAYOUT,OILER_ROOM,isAuthoredOiler } from '../world/oiler-route';
import { FannOilerBell } from './entities/fann-oiler';
import { oilerRepaired } from '../story/expedition-oiler';
import { oilerCheckpointReady,oilerLinked } from '../story/expedition-oiler-checkpoint';
import { isAuthoredSill,SILL_ROOM } from '../world/sill-route';
import { sillCrossingMatches,sillPairBranch } from '../story/expedition-sill-pairs';
import { sillCheckpoint } from '../story/expedition-watermark-checkpoint';
import { sharifArchStep } from './sharif-arch-step';
import { isAuthoredSharifArch } from '../world/sharif-arch-route';
import {resonanceLiftCheckpointReady} from '../story/expedition-resonance-checkpoint';
import {RESONANCE_LIFT_ROOM,isAuthoredResonanceLift} from '../world/resonance-lift-route';
import {ResonanceLift} from './entities/resonance-lift';
import {ASHT_SALT_ROOM,ashtSaltCheckpoint} from '../world/asht-salt-route';
import {ASHT_PASTURE_ROOM,ashtPastureCheckpoint} from '../world/asht-pasture-route';
import {ASHT_TRAIL_ROOM,ashtTrailCheckpoint} from '../world/asht-trail-route';
import {isAuthoredTugaiHeart,TUGAI_HEART_ROOM,tugaiAlbastyWon} from '../world/tugai-heart-route';
import {TUGAI_OXBOW_ROOM} from '../world/tugai-oxbow-route';
import {TUGAI_DEN_ROOM,tugaiBoarWon} from '../world/tugai-den-route';
import {SURVEY_FORK_ROOM,surveyForkHasObservations} from '../world/tugai-survey-fork-route';
import {SURVEY as TUGAI_SURVEY} from '../world/tugai-survey';
import {TUGAI_SWAMP_ROOM} from '../world/tugai-swamp-route';
import {TUGAI_POPLARS_ROOM} from '../world/tugai-poplar-route';
import {WATCH_SADDLE_ROOM,watchSaddleReturnReady} from '../world/watch-saddle-route';
import { expeditionObservatoryBeaconArchitecture, expeditionWatchBeaconBraces } from '../gfx/expedition-observatory-beacon';
import { expeditionTurnSaddleBraces, expeditionWatchSaddleArchitecture } from '../gfx/expedition-watch-saddle';
import { expeditionObservatoryShutterArchitecture } from '../gfx/expedition-observatory-shutter';
import {CAMP_LEDGE_PASSAGE_KEY,CAMP_LEDGE_SEAL,CAMP_LEDGE_SEAL_FLAG,campLedgeSealOpen,isAuthoredPamirCamp,PAMIR_CAMP_ROOM} from '../world/pamir-camp-route';
import {pamirChasmPeakUnlocked} from '../world/expedition-pamir-chasm';
import { expeditionPamirCampArchitecture } from '../gfx/expedition-pamir-camp';
import { CAMP_REST,isAuthoredRestCamp } from '../world/pamir-camp-rest';
import {CAMP_REST_WORDS} from '../story/expedition-pamir-camp';
import { expeditionPamirGlacierArchitecture } from '../gfx/expedition-pamir-glacier';
import { expeditionPamirIceArchitecture } from '../gfx/expedition-pamir-ice';
import { expeditionPamirRoadArchitecture } from '../gfx/expedition-pamir-road';
import {isAuthoredFannAir} from '../world/fann-air-pockets';
import {chasmArchitecture} from '../gfx/expedition-chasm';
import { BAT_HALL, BAT_HALL_LAYOUT } from '../world/expedition-bat-hall';
import { TRAIL_MARKS_LAYOUT, TRAIL_MARKS_ROOM } from '../world/expedition-trail-marks';
import { TRAIL_FAULT_LAYOUT, TRAIL_FAULT_ROOM } from '../world/expedition-trail-fault';
import { TRAIL_MIRROR_ROOM } from '../world/expedition-trail-mirror';
import { TRAIL_ROPE_ROOM } from '../world/expedition-trail-rope';
import { FANN_TRAIL } from '../world/fann-trail';
import { isAuthoredVadimSomon,VADIM_SOMON } from '../world/bats-vadim';
import { MILL_BAG_CHUTE_ROOM,isAuthoredMillBagChute } from '../world/expedition-mill-bag-chute';
import { MILL_DRYING_ROOM,isAuthoredMillDrying } from '../world/expedition-mill-drying';
import { MILL_DRIVE_ROOM,isAuthoredMillDrive,millDriveDryingReady } from '../world/expedition-mill-drive';
import { CAISSON_ROOM, isAuthoredPierCaissons } from '../world/expedition-pier-caissons';
import { SPILLWAY_ROOM, isAuthoredPierSpillway } from '../world/expedition-pier-spillway';
import { BASIN_ROOM, isAuthoredSettlingBasin } from '../world/expedition-pier-settling-basin';
import { KITCHEN_GUIDE_ROOM, KITCHEN_ROOM, hasFloodedHome } from '../world/expedition-home-kitchen';
import { STAIRS_GATE, STAIRS_ROOM } from '../world/expedition-home-stairs';
import { MILL_COUNTERWEIGHT_ROOM,isAuthoredMillCounterweight } from '../world/expedition-mill-counterweight';
import { MILL_SLUICE_ROOM,isAuthoredMillSluice } from '../world/expedition-mill-sluice';
import { MILL_STORE_ROOM,isAuthoredMillStore } from '../world/expedition-mill-store';
import { HISOR_THRONE_ROOM,isAuthoredHisorThrone } from '../world/expedition-hisor-throne';
import { hasHisorThroneCombatProof,hisorShadowWon } from '../world/hisor-throne-combat';
import { authoredHisorThroneEndingAuthorized } from './entities/authored-hisor-throne-finale';
import {ashtFoldCheckpoint} from '../story/expedition-asht-fold-progress';
import {ASHT_FOLD_LAYOUT,ASHT_FOLD_ROOM,ashtFoldKhurshedWon,isAuthoredAshtFold} from '../world/asht-fold-route';
import {underStageWon} from '../story/expedition-under-stage';
import {underStageCheckpoint,underStageLinked} from '../story/expedition-under-stage-progress';
import {UNDER_STAGE_ROOM,isAuthoredUnderStage} from '../world/under-stage-route';
import {sharifArchCheckpointReady,sharifArchTravelReady} from '../story/expedition-sharif-checkpoint';
import {SHARIF_ARCH_ROOM} from '../world/sharif-arch-route';
import {SHARIF_SHOP_ROOM,isAuthoredSharifShop} from '../world/sharif-shop-route';
import {sharifShopCheckpointReady} from '../story/expedition-sharif-shop-checkpoint';
import {underHallCheckpoint,underHallTravelReady} from '../story/expedition-under-hall-progress';
import {UNDER_HALL_CACHE_SKIN,UNDER_HALL_ROOM,underHallCacheOpeningKnown,underHallCacheSkin} from '../world/under-hall-route';
import {isUnderDropPair,underDropCheckpoint,underDropSeamKey} from '../story/expedition-under-drop-receipt';
import {ROOTS_DROP_FACE,UNDER_DROP_ROOM} from '../world/under-drop-route';
import { SONG } from './lore';
import {ashtOrchardCheckpoint} from '../story/expedition-asht-orchard-progress';
import {ASHT_ORCHARD_ROOM} from '../world/asht-orchard-route';
import { hisorThroneDawn } from './hisor-throne-ending';
import { HISOR_DUNGEON_ROOM } from '../world/expedition-hisor-dungeon';
import { HISOR_HALL_COUNT,HISOR_HALL_LAMPS,HISOR_HALL_OPEN,HISOR_HALL_ROOM,hisorHallDungeonReady,hisorHallLampCount,isAuthoredHisorHall } from '../world/expedition-hisor-hall';
import { HISOR_OPEN_LEDGER_ROOM } from '../world/expedition-hisor-ledger';
import { HISOR_TOWER_LAYOUT,HISOR_TOWER_ROOM,hisorTowerStorySeal } from '../world/expedition-hisor-tower';
import { HISOR_WALL_ROOM } from '../world/expedition-hisor-wall';
import { HISOR_WATCH_CHANGE_KEPT,HISOR_WATCH_CHANGE_ROOM } from '../world/expedition-hisor-watch-change';
import { HISOR_SEAL_TRIAL_READ,HISOR_SEAL_TRIAL_ROOM } from '../world/expedition-hisor-seal-test';
import { HISOR_GATE_ALLEY,HISOR_GATE_ALLEY_SAFE,HISOR_GATE_ROOM,hisorGateCheckpoint } from '../world/expedition-hisor-gate';
import { expeditionTugaiEdgeArchitecture } from '../gfx/expedition-tugai-edge';
import { expeditionGroveWithOxbowArchitecture, expeditionTugaiOxbowArchitecture, OXBOW_WATER } from '../gfx/expedition-tugai-oxbow';
import { isAuthoredTugaiOxbow } from '../world/tugai-oxbow-route';
import { expeditionAshtTrailArchitecture } from '../gfx/expedition-asht-trail';
import { expeditionAshtCampArchitecture } from '../gfx/expedition-asht-camp';
import { expeditionAshtSaltArchitecture } from '../gfx/expedition-asht-salt';
import { expeditionAshtOrchardArchitecture } from '../gfx/expedition-asht-orchard';
import { expeditionAshtFoldArchitecture } from '../gfx/expedition-asht-fold';
import { expeditionUnderDropArchitecture } from '../gfx/expedition-under-drop';
import { expeditionUnderHallArchitecture } from '../gfx/expedition-under-hall';
import { expeditionUnderStageArchitecture } from '../gfx/expedition-under-stage';
import { expeditionResonanceLiftArchitecture } from '../gfx/expedition-resonance-lift';
import { expeditionSharifArchArchitecture } from '../gfx/expedition-sharif-arch';
import { expeditionSharifShopArchitecture } from '../gfx/expedition-sharif-shop';
import { waterGaugeSillArchitecture } from '../gfx/expedition-sill';
import { fannOilerArchitecture } from '../gfx/expedition-oiler';
import { lakeRiggerArchitecture } from '../gfx/expedition-rigger';
import { expeditionAshtPastureArchitecture, expeditionAshtTrailPastureBank } from '../gfx/expedition-asht-pasture';
import { expeditionOxbowHeartCrown, expeditionTugaiHeartArchitecture, HEART_WATER } from '../gfx/expedition-tugai-heart';
import { expeditionGroveWithDenArchitecture, expeditionTugaiDenArchitecture } from '../gfx/expedition-tugai-den';
import { expeditionLookoutForkBraces, expeditionTugaiForkArchitecture } from '../gfx/expedition-tugai-fork';
import { expeditionTugaiPoplarsArchitecture, POPLAR_MUD_COLOR } from '../gfx/expedition-tugai-poplars';
import { isAuthoredTugaiPoplars } from '../world/tugai-poplar-route';
import { expeditionCampMireBraces, expeditionTugaiSwampArchitecture, SWAMP_WATER } from '../gfx/expedition-tugai-swamp';
import { isAuthoredTugaiSwamp } from '../world/tugai-swamp-route';
import { TUGAI_EDGE_ROOM,tugaiEdgeCheckpoint } from '../world/expedition-tugai-edge';
import { REED_SEA_ROOM,reedSeaCheckpoint } from '../world/expedition-reed-sea';
import { expeditionReedSeaArchitecture } from '../gfx/expedition-reed-sea';
import { TUGAI_CAMP_ROOM } from '../world/expedition-tugai-camp';
import { surveyCampPasses,surveyCampRule,tugaiCampCheckpoint } from '../world/survey-camp-seam';
import { SURVEY_LOOKOUT_ROOM,surveyLookoutCheckpoint } from '../world/expedition-survey-lookout';
import { expeditionSurveyLookoutArchitecture } from '../gfx/expedition-survey-lookout';
import { POST_BASKET_ROOM,postBasketCheckpoint } from '../world/expedition-post-basket';
import { PAMIR_SCREE_ROOM,pamirScreeCheckpoint,pamirScreeDropOnly,pamirScreeShieldInView } from '../world/expedition-pamir-scree';
import { expeditionPamirScreeArchitecture } from '../gfx/expedition-pamir-scree';
import { OBSERVATORY_EAVES_ROOM,observatoryEavesCheckpoint } from '../world/expedition-observatory-eaves';
import { observatoryShutterCheckpoint } from '../world/expedition-observatory-shutter';
import { isAuthoredObservatoryShutter,OBSERVATORY_SHUTTER_ROOM,OBSERVATORY_SHUTTER_SHELTERS } from '../world/observatory-shutter-route';
import { OBSERVATORY_MADINA,OBSERVATORY_ROOM,isAuthoredObservatory,observatoryCheckpoint } from '../world/expedition-observatory';
import { expeditionDomeEavesArchitecture,expeditionObservatoryArchitecture } from '../gfx/expedition-observatory';
import { isAuthoredPamirPeak, PAMIR_PEAK_ROOM, pamirLeopardWon, pamirPeakCheckpoint } from '../world/expedition-pamir-peak';
import { expeditionPamirPeakArchitecture } from '../gfx/expedition-pamir-peak';
import { PAMIR_CHASM_ROOM, pamirChasmCheckpoint } from '../world/expedition-pamir-chasm';
import { expeditionPamirChasmArchitecture } from '../gfx/expedition-pamir-chasm';
import { RELIEF_SHELTER_ROOM,reliefShelterCheckpoint } from '../world/expedition-relief-shelter';
import { RETURN_VANE_ROOM,returnVaneCheckpoint } from '../world/expedition-return-vane';
import { RELIEF_WINCH_ROOM,reliefWinchCheckpoint } from '../world/expedition-relief-winch';
import { RELIEF_LEDGE_ROOM,reliefLedgeCheckpoint } from '../world/expedition-relief-ledge';
import { HOOK_SHRINE_ROOM, hookShrineCheckpoint } from '../world/expedition-hook-shrine';
import { isAuthoredWindLedge, WIND_LEDGE_ROOM, windLedgeCheckpoint, windLedgeWind } from '../world/expedition-wind-ledge';
import { WATCH_ROUTE as GULLY_WATCH } from '../world/pamir-watch-route';
import { ICE_GULLY_ROOM, iceGullyCheckpoint,gullyReliefMounted,gullyReliefDraft } from '../world/expedition-ice-gully';
import { watchGullyPasses, watchGullyRule } from '../world/watch-gully-seam';
import { WATCH_BOARD_ROOM, watchBoardCheckpoint } from '../world/expedition-watch-board';
import { TURN_PLATFORM_ROOM, turnPlatformCheckpoint } from '../world/expedition-turn-platform';
import { SNOW_BOWL_ROOM, isAuthoredSnowBowl, snowBowlCheckpoint } from '../world/expedition-snow-bowl';
import { WATCH_REAR_ROOM, isAuthoredWatchRear, watchRearCheckpoint, watchRearAscentClear } from '../world/expedition-watch-rear';
import {observatoryBeaconCheckpoint} from '../world/expedition-observatory-beacon';
import {OBSERVATORY_BEACON_ROOM,observatoryBackReady,WATCH_REAR_BEACON_ARRIVAL} from '../world/observatory-beacon-route';
import { isAuthoredWindWhistle, WIND_WHISTLE_ROOM, windWhistleCheckpoint, windWhistleWind } from '../world/expedition-wind-whistle';
import { FABRIC_SAIL_ROOM, fabricSailCheckpoint, fabricSailWind, isAuthoredFabricSail } from '../world/expedition-fabric-sail';
import { templeLampSolved } from '../story/expedition-temple';
import { SOGD_MARKET } from '../story/expedition-market';
import { CRYPT, cryptLampCount, cryptLampsSolved } from '../world/crypt-lamps';
import { WING_SHRINE_ROOM, wingCheckpoint } from '../world/wing-shrine';
import { FANN_MAZE_ROOM, mazeCheckpoint } from '../world/fann-maze';
import { FANN_ROOTS_ROOM, rootsCheckpoint } from '../world/fann-roots';
import { FANN_ASCENT_ROOM, ascentCheckpoint, isAuthoredFannAscent } from '../world/fann-ascent';
import { FANN_BOLT_ROOM, boltCheckpoint } from '../world/expedition-fann-bolt';
import { FANN_AIR_ROOM, airCheckpoint } from '../world/expedition-fann-air';
import { FANN_DRAIN_ROOM, drainCheckpoint, isAuthoredFannDrain } from '../world/fann-drain';
import { FANN_SIPHON_ROOM, isAuthoredFannSiphon, siphonCheckpoint } from '../world/fann-siphon';
import { FANN_BELLOWS_ROOM, bellowsCheckpoint } from '../world/fann-bellows';
import { FANN_SALT_LIFT_ROOM, isTrimmedFannSaltLift, saltLiftCheckpoint } from '../world/fann-salt-lift';
import { FANN_SCALE_ROOM, scaleCheckpoint } from '../world/fann-scale';
import { WATER_GAUGE_ROOM, waterGaugeCheckpoint } from '../world/expedition-water-gauge';
import { WATERLINE_ROCK_ROOM, waterlineRockCheckpoint } from '../world/expedition-waterline-rock';
import { MILL_ROOF_ROOM, millRoofCheckpoint } from '../world/expedition-mill-roof';
import { AVALANCHE_RIBS_ROOM, avalancheRibsCheckpoint } from '../world/expedition-avalanche-ribs';
import { STONE_SHELTER_ROOM, isAuthoredStoneShelter, stoneShelterCheckpoint, stoneShelterWind } from '../world/expedition-stone-shelter';
import { CLOUD_WHEEL_ROOM, cloudWheelCheckpoint } from '../world/expedition-cloud-wheel';
import { BEACH_OVERLOOK_ROOM, beachOverlookCheckpoint } from '../world/expedition-beach-overlook';
import { UPPER_PIER_ROOM, upperPierCheckpoint } from '../world/expedition-upper-pier';
import { ORDINARY_LADDER_ROOM,ladderDropOnly,ordinaryLadderCheckpoint } from '../world/expedition-ordinary-ladder';
import { LAKE_THREADS_ROOM, threadsCheckpoint } from '../world/expedition-lake-threads';
import { BROKEN_SPUR_ROOM, brokenSpurCheckpoint, isAuthoredBrokenSpur, spurGust } from '../world/expedition-broken-spur';
import { FANN_BUCKET_ROOM, bucketCheckpoint } from '../world/fann-bucket';
import { FANN_DARK_ROOM, darkCheckpoint, darkMemoryAmbient, darkMemoryMounted, darkWon, isAuthoredFannDark } from '../world/fann-dark';
import { FANN_WELL_ROOM, isAuthoredFannWell, wellCheckpoint } from '../world/fann-well';
import { FANN_ECHO_ROOM, echoCheckpoint, isAuthoredFannEcho } from '../world/fann-echo';
import { FANN_GALLERY_ROOM, galleryCheckpoint, isAuthoredFannGallery } from '../world/fann-gallery';
import { CRYSTAL_ROOM, crystalCheckpoint, isAuthoredCrystal } from '../world/crystal-route';
import { CAVE_MOUTH_ROOM, caveMouthCheckpoint } from '../world/cave-mouth';
import { BRONZE_ROOM, bronzeWestReady, CISTERN_ROOM, CLOTH_ROOM, EDICT_ROOM, GATE_INSIDE_ROOM, NAMES_ROOM, postBronzeCheckpoint, RUIN_DROP_ROOM, WEST_GATE_ROOM } from '../world/bronze-route';
import { SOGD_DAYLIGHT, SOGD_RAIL, SOGD_SHUTTERS } from '../world/sogd-shutters';
import { bilgeWindow } from '../gfx/submerged';
import { lakeBed } from '../gfx/lake-bed';
import { boatReply, lakeStreet } from '../gfx/expedition-lake';
import { fallsLayout } from '../world/falls-layout';
import { AdjacentCells, type DoorwayJobs } from '../gfx/adjacent-cells';
import { roomForecast } from '../gfx/room-forecast';
import type { PixelJob } from '../gfx/room-pixels';
import { stairArchitecture } from '../gfx/expedition-stair';
import { watchArchitecture } from '../gfx/expedition-watch';
import { drawYardBore, yardArchitecture } from '../gfx/expedition-yard';
import { frescoHallArchitecture } from '../gfx/expedition-frescoes';
import { hasMasonsRest,MASONS_LID,masonsTreadVeils,masonsWallRestoreAllowed,strikesMasonsLid } from '../world/expedition-hall';
import { drawMasonsRestTerrain,hallArchitecture } from '../gfx/expedition-hall';
import { shrineArchitecture } from '../gfx/expedition-shrine';
import { courtArchitecture } from '../gfx/expedition-court';
import { templeArchitecture } from '../gfx/expedition-temple';
import { railArchitecture } from '../gfx/expedition-rail';
import { MEASURE_WORKSHOP_ROOM } from '../world/expedition-measure-workshop';
import { MEASURE, MEASURE_PIVOT } from '../world/market-measure';
import { measurePivotArchitecture } from '../gfx/expedition-measure-pivot';
import { measureWorkshopArchitecture } from '../gfx/expedition-measure-workshop';
import { daylightArchitecture } from '../gfx/expedition-daylight';
import { marketArchitecture } from '../gfx/expedition-market';
import { cryptArchitecture } from '../gfx/expedition-crypt';
import { bronzeArchitecture } from '../gfx/expedition-bronze';
import { deepRuinArchitecture } from '../gfx/expedition-deep';
import { edictArchitecture } from '../gfx/expedition-edict';
import { clothVaultArchitecture } from '../gfx/expedition-cloth';
import { westGateArchitecture } from '../gfx/expedition-west-gate';
import { cisternArchitecture } from '../gfx/expedition-cistern';
import { fannDrainArchitecture } from '../gfx/expedition-fann-drain';
import { fannSiphonArchitecture } from '../gfx/expedition-fann-siphon';
import { fannBellowsArchitecture } from '../gfx/expedition-fann-bellows';
import {fannSumpArchitecture} from '../gfx/expedition-fann-sump';
import {fannToolsArchitecture} from '../gfx/expedition-fann-tools';
import {fannPipeArchitecture} from '../gfx/expedition-fann-pipe';
import {fannChainArchitecture} from '../gfx/expedition-fann-chain';
import {fannWavesArchitecture} from '../gfx/expedition-fann-waves';
import { fannDarkArchitecture } from '../gfx/expedition-fann-dark';
import { fannWellArchitecture } from '../gfx/expedition-fann-well';
import { fannEchoArchitecture } from '../gfx/expedition-echo';
import { fannGalleryArchitecture } from '../gfx/expedition-gallery';
import { fannAscentArchitecture } from '../gfx/expedition-ascent';
import { fannRootsArchitecture } from '../gfx/expedition-roots';
import { fannMazeArchitecture } from '../gfx/expedition-maze';
import { wingSanctuaryArchitecture } from '../gfx/expedition-wing';
import { undergroundPoolArchitecture } from '../gfx/expedition-underground-pool';
import { dripArchitecture } from '../gfx/expedition-drip';
import { crystalGalleryArchitecture } from '../gfx/expedition-crystal';
import { caveMouthArchitecture } from '../gfx/expedition-cave-mouth';
import { namesArchitecture } from '../gfx/expedition-names';
import { gateInsideArchitecture } from '../gfx/expedition-gate-inside';
import { THRESHOLD, YARD_BELL_GATE } from '../world/panjakent-threshold';
import { lineTerminal } from '../gfx/line-terminal';
import { atlas, expedition } from '../world/expedition-mode';
import { isClassic95 } from '../world/classic-profile';
import { restoreClassicCheckpoint } from './classic-checkpoint';
import { CLIFF } from '../world/varzob-cliff';
import { PAMIR_ROAD_ROOM,pamirRoadFallback } from '../world/expedition-pamir-road';
import { PAMIR_ICE_ROOM } from '../world/expedition-pamir-ice';
import {glacierLedgeReady,glacierShrineReady,PAMIR_GLACIER_ROOM} from '../world/pamir-glacier-route';
import { LakeLegend, ShoreApple } from './entities/lake-legend';
import { shoreVisit } from './shore-visit';
/** Сцена игры: комната, герой, сущности, бой, переходы, свет, HUD. */
import { FPS, FRAME, MOVE, STAR_PERK, TILE, VIEW_H, VIEW_W } from '../config';
import { Camera } from '../engine/camera';
import { overlapXYWH } from '../engine/math';
import { hashStr, Rng } from '../engine/rng';
import { isSolid, T, type Tilemap } from '../engine/tilemap';
import { drawFrame, type Frame } from '../gfx/atlas';
import { drawBackground, getBackground, type Background } from '../gfx/backgrounds';
import { makeCanvas, mix } from '../gfx/canvas';
import { drawGlow, LightLayer } from '../gfx/light';
import { Particles, PK } from '../gfx/particles';
import { dropHalos, flushHalos } from '../gfx/mobfx';
import { bakeRoom, drawEdges, roomPixelJob, type RoomLayers } from '../gfx/tiles';
import { isFannMine, paintFannMine } from '../gfx/fann-mine';
import { ByteBudgetCache, canvasBytes, RENDER_CACHE_BUDGET, rgbaBytes } from '../gfx/resource-cache';
import { renderProfile } from '../gfx/render-profile';
import { cityArchitecture } from '../gfx/city-architecture';
import { drawFallingWater, varzobStreet } from '../gfx/expedition-varzob';
import { neonStreet } from '../gfx/expedition-city';
import { sogdArchitecture } from '../gfx/sogd-architecture';
import { hisorArchitecture,hisorDungeonIntakeArchitecture } from '../gfx/hisor-architecture';
import { tugaiSurveyArchitecture } from '../gfx/tugai-architecture';
import { millArchitecture } from '../gfx/mill-architecture';
import {ruinsCoinArchitecture} from '../gfx/expedition-ruins-coin';
import {ruinsPalmArchitecture} from '../gfx/expedition-ruins-palm';
import {ashtClosetArchitecture} from '../gfx/expedition-asht-closet';
import {varzobLinenArchitecture} from '../gfx/expedition-varzob-linen';
import { varzobArchitecture } from '../gfx/varzob-architecture';
import { expeditionReliefShelterArchitecture, expeditionReturnVaneArchitecture, expeditionReliefWinchArchitecture, expeditionWatchBoardArchitecture, expeditionWindLedgeArchitecture, pamirArchitecture } from '../gfx/pamir-architecture';
import { waterlineRockArchitecture } from '../gfx/expedition-waterline-rock';
import { ordinaryLadderArchitecture } from '../gfx/expedition-ordinary-ladder';
import { addManualScenery, planScenery, type SceneAvoid, type ScenePlan } from '../gfx/scenery';
import { getPost } from '../gfx/post';
import { drawGlitch, grabGlitch } from '../gfx/glitch';
import { bakeScale, HD, snap } from '../gfx/hd';
import { graphics } from '../gfx/graphics';
import { Ribbon } from '../gfx/cloth';
import { placeProps } from './entities/props';
import { ensureMineCounterweightGate } from './entities/mine-counterweight';
import { GhostView, HeroView } from '../gfx/heroanim';
import { drawSlash } from '../gfx/slash';
import { Liquids } from '../gfx/water';
import { drawFog, drawForeground, drawShafts, drawWeather, getAtmos, type Atmos } from '../gfx/atmos';
import { measureRoomGeometry } from '../gfx/room-geometry';
import { cancelAtmosPreparation, prepareAtmos } from '../gfx/atmos-prebaked';
import { weatherAt } from '../gfx/bgfx';
import { sound } from '../audio/sound';
import { boundaries, CELL_H, CELL_W, parseRoom, type EntDef, type ParsedRoom, type RoomDef } from '../world/room';
import { Workshop } from './entities/sharif';
import { SHARIF } from '../world/rooms/sharif';
import { crossing, openSeams } from '../world/threshold';
import { isSharifShopPair, SHARIF_SHOP_OPEN, sharifShopCrossedBranch, sharifShopOpened } from '../story/expedition-sharif-shop-receipt';
import { getRoom, roomAtCell, worldRevision } from '../world/world';
import { ZONES, type ZoneDef, type ZoneId } from '../world/zones';
import type { Entity } from './entity';
import type { Enemy } from './entities/enemies';
import type { Game, Scene } from './game';
import { Player, WIND_ANCHOR, windGust, type Ability, type PlayerEvent, type PlayerHost } from './player';
import { skinPerk } from './skins';
import { deleteSlot, maxHearts, restoreGuardianFlags, writeSlot, type SaveData } from './save';
import { rulesOf, type Rules } from './difficulty';
import { ngExtras, spawnEntity } from './spawn';
import { drawHud, drawPhoneHint, phoneHint } from '../ui/hud';
import { drawRoomFade } from '../ui/transition';
import { RoomGlide, type WorldView } from '../gfx/room-glide';
import { ledgeOnMap } from '../world/ledge';
import { fillKeys } from '../engine/input';
import type { Modal } from '../ui/modal';
import { enterFrame, leaveFrame } from '../ui/viewframe';
import { MOVERS, npcPlace, rafikRoom, trueEnding } from './lore';
import { canChoosePriceEnding, isPriceEnding, priceEndingPending, type PriceEnding } from './price-ending';
import { checkAchievements, unlockAchievement } from '../ui/achievements';
import { HUNT_GOAL } from './quests';
import { Npc } from './entities/npcs';
import { ExitMark, gateOpen, HintZone, Lever, Current } from './entities/mech';
import { Lamb } from './entities/flock';
import { RearAscentAnchor, SavePoint } from './entities/items';
import { FinaleKeeper } from './entities/finale-keeper';
import { passKey, roomInfos } from '../ui/worldmap';
import { amuletOn,QUIET_WATER_ID,WARM_CLAY_ID,COPPER_GLINT_ID,isExpeditionAmuletId,expeditionAmuletMode } from './amulets';
import { GhostTrail, loadBestGhost, loadTrail, offerBestGhost, saveTrail } from './ghost';

/**
 * Запечённые слои последних комнат. Вернуться в соседнюю комнату — без новой запечки:
 * на слабом ноутбуке она стоит 40–70 мс и давала рывок на каждом переходе туда-обратно.
 * Число комнат ограничивает их размер: несколько небольших комнат помещаются в тот же бюджет.
 * Ключ — комната, тайлы (разбитые стены меняют карту) и маска задника: запечка от них и только от них.
 */
// The city loop exceeds the default LRU. Only opt in on desktops with known headroom.
const desktopCity = expedition && typeof navigator !== 'undefined' &&
  ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 0) >= 8 &&
  typeof matchMedia !== 'undefined' && matchMedia('(pointer: fine)').matches;
const BAKED = new ByteBudgetCache<string, RoomLayers>('room-layers',
  desktopCity ? RENDER_CACHE_BUDGET.cityDesktop : RENDER_CACHE_BUDGET.rooms, {
    track: true,
    onRemove: (layers) => { for (const [key, held] of BAKED_JOBS) if (held === layers) BAKED_JOBS.delete(key); },
  });
/** Для каких заданий слои уже запечены: такие комнаты не нужно готовить заранее. */
const BAKED_JOBS = new Map<string, RoomLayers>();
const jobKey = (j: PixelJob): string => `${j.zid}:${j.seed}:${j.w}x${j.h}:${tileHash(j.rock, j.back)}`;
function tileHash(rock: Uint8Array, back: Uint8Array | null): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < rock.length; i++) h = Math.imul(h ^ rock[i]!, 0x01000193);
  if (back) for (let i = 0; i < back.length; i++) h = Math.imul(h ^ (back[i]! + 7), 0x01000193);
  return h >>> 0;
}
/** Сид рисунка породы: у каждой комнаты свой. */
const rockSeed = (def: RoomDef): number => def.x * 31 + def.y * 17;
const wallJob = (def: RoomDef, map: Tilemap, back: Uint8Array | null, rush: boolean): PixelJob =>
  roomPixelJob(map, def.zone, back, rockSeed(def), isFannMine(def.id), expedition && !atlas && !rush ? masonsTreadVeils(def) : undefined);
function bakeCached(def: RoomDef, map: Tilemap, back: Uint8Array | null, seed: number, scenery: ScenePlan | null, rush=false): RoomLayers {
  const { id, zone, sceneryDensity } = def;
  const wetSpikeVisuals = expedition && !atlas && !rush && hasExpeditionSubmergedSpikes(def);
  // Exact authored trims retain solid collision sentinels outside ownership.
  // Preserve Crystal's historical scope, and never crop these in Rush/Classic.
  const showVoid = expedition && ((!atlas && isAuthoredCrystal(def)) || (!rush &&
    (isAuthoredSnowBowl(def) || isAuthoredWatchRear(def) || isTrimmedFannSaltLift(def))));
  const quietVeil=expedition&&!atlas&&!rush&&id===FANN_ROOTS_ROOM&&underDropSeamKey(def,getRoom(UNDER_DROP_ROOM))
    ?ROOTS_DROP_FACE:undefined;
  const masonsVeils=expedition&&!atlas&&!rush?masonsTreadVeils(def):undefined;
  const h = tileHash(map.data, back);
  const key = `${worldRevision}:${id}:${zone}:${seed}:${scenery?.seed ?? '-'}:${sceneryDensity ?? 1}:${scenery?.manualKey ?? '-'}:${map.w}x${map.h}:${back ? 1 : 0}:${h}:${showVoid ? 'cutout' : '-'}${quietVeil?':quiet-drop':''}${wetSpikeVisuals?':wet-teeth':''}${masonsVeils?':masons-veil':''}`;
  const hit = BAKED.get(key);
  if (hit) return hit;
  // Резерв по оценке пика: холсты + временные ImageData + два Uint16-поля расстояний.
  // Снимаем лишние ссылки до запечки; this.layers может ещё держать текущую сцену.
  const pixels = rgbaBytes(map.pw, map.ph) * (map.data.includes(T.FAKE) ? 3 : 2);
  const mine = isFannMine(id);
  const distances = (map.pw + TILE * 2) * (map.ph + TILE * 2) * 4 + (mine ? map.pw * map.ph * 2 : 0);
  BAKED.prepare(pixels * 2 + distances);
  const layers = bakeRoom(map, zone, back, seed, scenery, mine,quietVeil,wetSpikeVisuals,masonsVeils);
  // The classic painter uses fixed local beams in this room. The authored
  // mine bakes the new supports from its own geometry instead.
  if (!(expedition && (isAuthoredFannAscent(def) || isAuthoredFannGallery(def) || (!atlas && (isAuthoredFannEcho(def) || isAuthoredFannWell(def) || isAuthoredFannDark(def) || isAuthoredFannDrain(def)))))) paintFannMine(layers, id, map);
  if (showVoid && def.footprint) {
    // The atlas void is collision-solid to keep falls from leaking into
    // unowned cells. In these exact authored rooms, don't paint those sentinels
    // as a wall. Trim the existing cached layers (no additional canvas).
    for (const layer of [layers.back, layers.front, layers.fake]) {
      const context = layer?.getContext('2d');
      if (!context) continue;
      for (let y = 0; y < def.h; y++) for (let x = 0; x < def.w; x++)
        if (def.footprint[y]?.[x] === '0') context.clearRect(x * ROOM_PX_W, y * ROOM_PX_H, ROOM_PX_W, ROOM_PX_H);
    }
    layers.glows = layers.glows.filter(g => def.footprint?.[Math.floor(g.y / ROOM_PX_H)]?.[Math.floor(g.x / ROOM_PX_W)] === '1');
  }
  if (BAKED.set(key, layers, canvasBytes(layers.back, layers.front, layers.fake))) BAKED_JOBS.set(jobKey(wallJob(def, map, back, rush)), layers);
  return layers;
}

export interface AttackState {
  t: number;
  dir: 'side' | 'up' | 'down';
  combo: number;
  facing: number;
  hit: Set<Entity>;
  pogoDone: boolean;
  /** Обычный удар, тяжёлый с замаха или выпад из рывка. */
  kind: 'normal' | 'heavy' | 'thrust';
}

/** Сколько кадров держать удар, чтобы замах созрел. */
export const CHARGE_T = 30;

/** Проём в соседнюю комнату и задания на её стены. */
type Doorway = DoorwayJobs & { ready?: PixelJob[]; walls?: PixelJob };

/** Сколько кадров тает силуэт убитого врага. */
const CORPSE_T = 20;
const ROOM_PX_W = CELL_W * TILE;
const ROOM_PX_H = CELL_H * TILE;

/** Сколько кадров погоды прокрутить при входе в комнату: дольше всех живут лепестки (460). */
const AIR_SETTLE = 460;

export class Play implements Scene, PlayerHost {
  /** Only the current scene entity draw pass may show a Copper Glint. */
  copperDrawView: {x:number;y:number;w:number;h:number}|null = null;
  /** Synchronous receiving-gate authorization only for an actual paid Moor transfer. */
  kilnCacheReturnArrival=false;
  kilnEndReturnArrival=false;
  shiftCacheArrival=false;
  shiftCacheReturnArrival=false;
  get shiftCacheSeam(){return this.ents.find(e=>e instanceof RimShiftCacheSeam) as RimShiftCacheSeam|undefined;}
  shiftEndReturnArrival=false;
  courtCacheArrival=false;
  courtCacheReturnArrival=false;
  get courtCacheSeam(){return this.ents.find(e=>e instanceof RimCourtCacheSeam) as RimCourtCacheSeam|undefined;}
  courtEndReturnArrival=false;
  get courtEndTrial(){return this.ents.find(e=>e instanceof RimCourtEndTrial) as RimCourtEndTrial|undefined;}
  courtRoadReturnArrival=false;
  get courtRoadTrial(){return this.ents.find(e=>e instanceof RimCourtRoadTrial) as RimCourtRoadTrial|undefined;}
  windCacheArrival=false;
  windCacheReturnArrival=false;
  get windCacheSeam(){return this.ents.find(e=>e instanceof RimWindCacheSeam) as RimWindCacheSeam|undefined;}
  windEndReturnArrival=false;
  get windEndTrial(){return this.ents.find(e=>e instanceof RimWindEndTrial) as RimWindEndTrial|undefined;}
  windRoadReturnArrival=false;
  get windRoadTrial(){return this.ents.find(e=>e instanceof RimWindRoadTrial) as RimWindRoadTrial|undefined;}
  shiftRoadReturnArrival=false;
  kilnRoadReturnArrival=false;
  mirrorCacheReturnArrival=false;
  mirrorEndReturnArrival=false;
  echoEndReturnArrival=false;
  private echoPreviewEarned=false;
  get echoEndPreviewApproach():boolean{return (this.slot<0||this.disposablePreview)&&this.echoPreviewEarned;}
  recordEchoPreviewApproach():void{
    if(expedition&&!atlas&&!this.rush&&(this.slot<0||this.disposablePreview)&&this.def.id===RIM_ECHO_ROAD_ROOM&&this.echoRoadTrial?.earned===true)this.echoPreviewEarned=true;
  }
  get echoEndTrial(){return this.ents.find(e=>e instanceof RimEchoEndTrial) as RimEchoEndTrial|undefined;}
  neonCacheArrival=false;
  neonCacheInbound=false;
  get neonCacheSeam(){return this.ents.find(e=>e instanceof RimNeonCacheSeam) as RimNeonCacheSeam|undefined;}
  neonEndReturnArrival=false;
  neonRoadReturnArrival=false;
  private neonPreviewEarned=false;
  get neonRoadTrial(){return this.ents.find(e=>e instanceof RimNeonRoadTrial) as RimNeonRoadTrial|undefined;}
  get neonEndPreviewApproach(){return (this.slot<0||this.disposablePreview)&&this.neonPreviewEarned;}
  recordNeonPreviewApproach(){if(expedition&&!atlas&&!this.rush&&(this.slot<0||this.disposablePreview)&&this.def.id===RIM_NEON_ROAD_ROOM&&this.neonRoadTrial?.earned===true)this.neonPreviewEarned=true;}
  echoRoadReturnArrival=false;
  get echoRoadTrial(){return this.ents.find(e=>e instanceof RimEchoRoadTrial) as RimEchoRoadTrial|undefined;}
  echoCacheArrival=false;
  echoCacheInbound=false;
  get echoCacheSeam(){return this.ents.find(e=>e instanceof RimEchoCacheSeam) as RimEchoCacheSeam|undefined;}
  get echoCacheTrial(){return this.ents.find(e=>e instanceof RimEchoCacheTrial) as RimEchoCacheTrial|undefined;}
  cloudCacheArrival=false;
  cloudCacheInbound=false;
  get cloudCacheSeam(){return this.ents.find(e=>e instanceof RimCloudCacheSeam) as RimCloudCacheSeam|undefined;}
  get cloudCacheTrial(){return this.ents.find(e=>e instanceof RimCloudCacheTrial) as RimCloudCacheTrial|undefined;}
  cloudEndReturnArrival=false;
  cloudRoadReturnArrival=false;
  get cloudRoadTrial(){return this.ents.find(e=>e instanceof RimCloudRoadTrial) as RimCloudRoadTrial|undefined;}
  riverCacheArrival=false;
  riverCacheReturnArrival=false;
  get riverCacheSeam(){return this.ents.find(e=>e instanceof RimRiverCacheSeam) as RimRiverCacheSeam|undefined;}
  riverEndReturnArrival=false;
  riverRoadReturnArrival=false;
  get riverRoadTrial(){return this.ents.find(e=>e instanceof RimRiverRoadTrial) as RimRiverRoadTrial|undefined;}
  mirrorRoadReturnArrival=false;
  ridgeCacheArrival=false;
  ridgeCacheReturnArrival=false;
  get ridgeCacheSeam(){return this.ents.find(e=>e instanceof RimRidgeCacheSeam) as RimRidgeCacheSeam|undefined;}
  ridgeEndReturnArrival=false;
  ridgeReturnArrival=false;
  moorFareArrival=false;
  readonly id = 'Play';
  game: Game;
  save: SaveData;
  slot: number;
  room!: ParsedRoom;
  def!: RoomDef;
  zone!: ZoneDef;
  map!: Tilemap;
  layers!: RoomLayers;
  private adjacent?: AdjacentCells;
  private scenery: ScenePlan | null = null;
  bg: Background | null = null;
  atmos!: Atmos;
  liquids!: Liquids;
  /** Есть ли у комнаты потолок/пол — для силуэтов переднего плана. */
  hasCeil = false;
  moteColor = '#ffffff';
  /** Самая частая высота пола (px) — для тумана и силуэтов; 0 — пола нет. */
  floorY = 0;
  ents: Entity[] = [];
  private storyHints: HintZone[] = [];
  player = new Player();
  cam = new Camera();
  parts = new Particles();
  lightLayer = new LightLayer();
  rng = new Rng(777);
  /** Случайность для чистой косметики. */
  vrng = new Rng(4242);
  /** Замах: сколько кадров держится кнопка удара. */
  chargeT = 0;
  /** Предметы, уже разбитые за сеанс: добыча из них второй раз не падает. */
  propLoot = new Set<string>();
  /** Счётчики для подсказок о приёмах: удары и рывки за сеанс. */
  private hitsN = 0;
  private dashesN = 0;
  /** Шарф героя: лента с физикой, только картинка. */
  scarf = new Ribbon();
  /** Как выглядит герой: кадры, маятник чароға, послеобразы (только картинка). */
  heroView = new HeroView();
  private ghostView = new GhostView();
  hp = 5;
  light = 3;
  hitstop = 0;
  flash = 0;
  flashColor = '#ffffff';
  cinematic = false;
  // Only the disposable prologue preview sets this; playable terminals remain idle.
  cinematicLine: 'call' | 'linked' | 'idle' = 'call';
  time = 0;
  roomTime = 0;
  attack: AttackState | null = null;
  attackCd = 0;
  /** Удар, нажатый во время стоп-кадра или перезарядки. */
  attackBuf = 0;
  comboT = 0;
  comboN = 0;
  castCd = 0;
  modal: Modal | null = null;
  banner: { title: string; sub: string; t: number } | null = null;
  /** `raw` — текст с {клавишами}: если игрок сменил клавиши, подсказка на экране перепишется. */
  toast: { text: string; t: number; color: string; raw?: string } | null = null;
  private toastRev = 0;
  /** Карточка поручения: «новое» или «выполнено». */
  questNote: { head: string; name: string; t: number; color: string } | null = null;
  bossIntro: { title: string; sub: string; t: number; color: string } | null = null;
  /** Подписи этого кадра (таблички, «↑ Действие»): рисуются поверх стен, тумана и темноты. */
  private labels: ((ctx: CanvasRenderingContext2D) => void)[] = [];
  endingT = 0;
  /** Сколько раз героя ранили (для достижений). */
  hitsTaken = 0;
  /** Режим «Бой со стражами»: номер арены и время. */
  /** Бой со стражами: какие арены, какая сейчас и по каким правилам (см. ui/bossrush). */
  rush: { i: number; time: number; done: boolean; arenas: readonly { id: string; room: string; minX: number }[]; cfg: { foe: string; diff: string; hp: number; amulets: string[] }; official: boolean } | null = null;
  respawnT = 0;
  deathT = 0;
  enemiesNear = 0;
  /** Держит ли герой свет чароға. */
  lighting = false;
  fakeAlpha = 1;
  /** Песня у ворот уже помогла в этом бою. */
  songSung = false;
  /** Колбэки сущностей (босс-арены, триггеры). */
  bossActive: Entity | null = null;
  lockedDoors = false;
  shakeScale = 1;
  /** Вдох света: кадры удержания (0 — не лечимся). */
  focusT = 0;
  /** Затухающий эффект удара по герою (кадры). */
  hurtFx = 0;
  /** Вспышки попаданий (кольцевой буфер без аллокаций): x, y, кадр, направление. */
  impacts = new Float32Array(8 * 4);
  private impactN = 0;
  /** Замедление времени (кадры): логика идёт через кадр-два, картинка — каждый кадр. */
  slowmo = 0;
  /** «Сбой картинки» 0..1 (только рисунок): Изнанка и её хозяин рвут кадр. Гаснет сам. */
  glitch = 0;
  /** Расходящиеся кольца ударных волн (косметика): x, y, кадр, макс. кадр, радиус, цвет. */
  rings: { x: number; y: number; t: number; max: number; r: number; color: string }[] = [];
  /** Тающие силуэты убитых врагов (только картинка). */
  corpses: { frame: Frame; x: number; y: number; flip: boolean; vx: number; t: number; smoke: string }[] = [];
  /** Затемнение после перехода между комнатами (только картинка). */
  roomFade = 0;
  /** Куда ушёл герой при смене комнаты — только для рисунка шторки (ui/transition.ts). */
  fadeDir = '';
  /** Проезд камеры из комнаты в комнату: старый вид остаётся на месте, новый въезжает (только картинка). */
  private readonly glide = new RoomGlide();
  private doorways: Doorway[] = [];
  /** Рисуется вид уходящей комнаты: без героя, подписей и интерфейса. */
  private plateOnly = false;
  /** Комната, которую игрок и правда видел: без отрисовки (тесты, перемотка) снимать нечего. */
  private drawnRoom = '';
  /** Карточка победы над стражем. */
  victory: { title: string; t: number; color: string; head?: string } | null = null;
  /** Подсказка про лечение уже показана в этой сессии. */
  healHinted = false;
  /** Счётчик для призрака/спидрана. */
  get input(): Play['game']['input'] {
    return this.game.input;
  }

  constructor(game: Game, save: SaveData, slot: number, readonly disposablePreview = false) {
    this.game = game;
    this.save = save;
    restoreGuardianFlags(this.save);
    if(expedition&&!atlas)this.save.equipped=this.save.equipped.filter(id=>!isExpeditionAmuletId(id)||this.save.amulets.includes(id));
    this.slot = slot;
    this.hp = maxHearts(save);
    this.light = save.lightMax;
    this.cam.shakeEnabled = game.settings.shake;
  }

  /** Сколько сердец у героя сейчас: свои и зерно граната, пока оно надето. Лечение и HUD считают от него. */
  get maxHearts(): number {
    return maxHearts(this.save);
  }

  // ───────────── PlayerHost ─────────────
  has(a: Ability): boolean {
    return this.save.abilities.includes(a);
  }
  perk(id: string): boolean {
    // перенос, быстрый бег и высокий прыжок — не амулеты, а облики
    return skinPerk(id) ?? amuletOn(this, id);
  }
  anchors(): { x: number; y: number; active: boolean }[] {
    const out: { x: number; y: number; active: boolean }[] = [];
    const windRoad=expedition&&!atlas&&!this.rush&&!!this.def&&isAuthoredRimWindRoad(this.def);
    const courtRoad=expedition&&!atlas&&!this.rush&&!!this.def&&isAuthoredRimCourtRoad(this.def);
    const echoRoad=expedition&&!atlas&&!this.rush&&!!this.def&&isAuthoredRimEchoRoad(this.def);
    for (const e of this.ents) if ((e as unknown as { anchor?: boolean }).anchor) {
      if(e instanceof RearAscentAnchor){
        // Don't steal an ordinary horizontal dash or the old Beacon return.
        out.push({x:e.cx,y:e.cy,active:this.input.axisY()===-1&&trackAllows(this.save)&&
          watchRearAscentClear(this.map,this.player.cx,this.player.cy,e.cx,e.cy)});
        continue;
      }
      out.push({ x: e.cx, y: e.cy, active: echoRoad?echoRoadRing(e.cx,e.cy)&&this.echoRoadTrial?.ringReady(this)===true:courtRoad?(courtCacheRing(e.cx,e.cy)?this.courtCacheSeam?.ringReady(this)===true:this.courtRoadTrial?.ringReady(this,e.cx,e.cy)===true):!windRoad||(windCacheRing(e.cx,e.cy)?this.windCacheSeam?.ringReady(this)===true:!!this.windRoadTrial&&windRoadMounted(this,getRoom(RIM_WIND_CACHE_ROOM))&&windRoadRingAvailable(e.cx,e.cy,this.time)) });
    }
    return out;
  }
  wind(): number {
    if(expedition&&!atlas&&!this.rush&&this.def&&gullyReliefMounted(this.def))
      return gullyReliefDraft(this.player.cx,this.player.cy,this.time,(this.save.flags[GULLY_WATCH.clear]??0)>0)*
        (amuletOn(this,'anchor')?WIND_ANCHOR:1);
    if(expedition&&!atlas&&!this.rush&&this.def&&isAuthoredRimNeonRoad(this.def))return rimNeonRoadWind(this.player.cx,this.player.cy,this.time)*(amuletOn(this,'anchor')?WIND_ANCHOR:1);
    if(expedition&&!atlas&&!this.rush&&this.def&&isAuthoredRimWindRoad(this.def))return (rimWindRoadWind(this.player.cx,this.player.cy,this.time)+(this.windCacheSeam?windCacheWind(this.player.cx,this.player.cy,this.time):0))*(amuletOn(this,'anchor')?WIND_ANCHOR:1);
    if(expedition&&!atlas&&!this.rush&&this.def&&isAuthoredPamirCopper(this.def))return pamirCopperWind(this.player.cx,this.player.cy,this.time)*(amuletOn(this,'anchor')?WIND_ANCHOR:1);
    if(expedition&&!atlas&&!this.rush&&this.def&&isAuthoredPamirTrack09(this.def)){
      const lee=this.ents.find(e=>e instanceof PamirTrackLee);
      return lee instanceof PamirTrackLee?lee.windSample?.effective??0:0;
    }
    if(expedition&&!atlas&&!this.rush&&this.def&&isAuthoredPamirTrack02(this.def))
      return pamirTrack02Wind(this.player.cx,this.player.cy,this.time)*(amuletOn(this,'anchor')?WIND_ANCHOR:1);
    if (expedition && !atlas && this.def && isAuthoredWindLedge(this.def))
      return windLedgeWind(this.player.cx,this.player.cy,this.time) * (amuletOn(this,'anchor') ? WIND_ANCHOR : 1);
    if (expedition && !atlas && this.def && isAuthoredWindWhistle(this.def))
      return windWhistleWind(this.player.cx,this.player.cy,this.time) * (amuletOn(this,'anchor') ? WIND_ANCHOR : 1);
    if (expedition && !atlas && this.def && isAuthoredBrokenSpur(this.def))
      return spurGust(this.player.cx,this.player.cy,this.time) * (amuletOn(this,'anchor') ? WIND_ANCHOR : 1);
    if (expedition && !atlas && this.def && isAuthoredFabricSail(this.def))
      return fabricSailWind(this.player.cx,this.player.cy,this.time) * (amuletOn(this,'anchor') ? WIND_ANCHOR : 1);
    if (expedition && !atlas && this.def && isAuthoredStoneShelter(this.def))
      return stoneShelterWind(this.player.cx,this.player.cy,this.time) * (amuletOn(this,'anchor') ? WIND_ANCHOR : 1);
    // The authored station sits below a real overhang, away from the wind.
    if(expedition&&!atlas&&this.def&&isAuthoredObservatoryShutter(this.def)){
      const x=this.player.cx/TILE,y=this.player.cy/TILE;
      const [sl,sr,st,sb]=PAMIR_COPPER_LAYOUT.shutterShelter;
      if(!this.rush&&x>=sl&&x<sr&&y>=st&&y<sb&&copperLinked(getRoom(PAMIR_COPPER_ROOM),this.def,'shutter'))return 0;
      if(OBSERVATORY_SHUTTER_SHELTERS.some(([left,right,top])=>x>=left&&x<right&&y>top))return 0;
    }else if(this.def.id===OBSERVATORY_SHUTTER_ROOM&&this.player.cx>=15*TILE&&this.player.cx<21*TILE&&this.player.cy>9*TILE)return 0;
    return this.ambientWind();
  }
  private ambientWind(): number {
    if(expedition&&!atlas&&!this.rush&&this.def&&isAuthoredPamirTrack09(this.def)){
      const lee=this.ents.find(e=>e instanceof PamirTrackLee);
      return lee instanceof PamirTrackLee?lee.windSample?.effective??0:0;
    }
    const w = this.def.wind ?? 0;
    if (w === 0) return 0;
    // порывы: от 0.5 до 1 силы; тяжёлые ботинки оставляют четверть
    const gust = windGust(this.time);
    return w * gust * (amuletOn(this, 'anchor') ? WIND_ANCHOR : 1);
  }
  get quietWaterAir(): boolean {return expeditionAmuletMode(this)&&!!this.def&&getRoom(this.def.id)===this.def&&amuletOn(this,QUIET_WATER_ID);}
  get snowPattern(): boolean { return expedition && !atlas && !this.rush && this.save.flags['design:snow'] === 1; }
  get echoPattern():boolean{return expedition&&!atlas&&!this.rush&&echoEndHasPattern(this.save);}
  get lakeCurrents(): boolean { return expedition && this.def?.zone === 'lake'; }
  get sustainedSwimCurrent(): boolean { return expedition && !atlas && !!this.def && (isAuthoredFannSiphon(this.def)||(!this.rush&&isAuthoredFannSump(this.def))); }
  get plungePool(): boolean { return expedition && !!fallsLayout[this.def?.id]; }
  current(x: number, y: number): number {
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimRiverRoad(this.def)){
      if(!riverRoadCurrentDef(this)||this.map.at(x,y)!==T.WATER)return 0;
      const at=([tx,ty,tw,th]:readonly[number,number,number,number],flow:number)=>this.ents.find(e=>e instanceof Current&&e.readable&&e.x===tx*TILE&&e.y===ty*TILE&&e.w===tw*TILE&&e.h===th*TILE&&e.flow===flow&&x>=e.x&&x<e.x+e.w&&y>=e.y&&y<e.y+e.h);
      if(at(RR.current,RR.flow))return RR.flow;
      return riverCacheLinked(getRoom(RIM_RIVER_CACHE_ROOM),this.def)&&at(RC.current,RC.flow)?RC.flow:0;
    }
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimMirrorCache(this.def)){if(!mirrorCacheCurrentDefs(this)||this.map.at(x,y)!==T.WATER)return 0;return mirrorCacheCurrentAt(this.ents.filter((e):e is Current=>e instanceof Current&&e.readable),x,y);}

    if(expedition&&!atlas&&!this.rush&&isAuthoredRimMirrorRoad(this.def)){
      if(!mirrorRoadCurrentDef(this)||this.map.at(x,y)!==T.WATER)return 0;
      const c=this.ents.find(e=>e instanceof Current&&e.readable);
      return c instanceof Current&&x>=c.x&&x<c.x+c.w&&y>=c.y&&y<c.y+c.h?c.flow:0;
    }
    if ((this.sustainedSwimCurrent || (expedition && !atlas && !!this.def && (isAuthoredPierCaissons(this.def)||isAuthoredPierSpillway(this.def)||isAuthoredSettlingBasin(this.def)||isAuthoredFannAir(this.def)))) && this.map.at(x, y) !== T.WATER) return 0;
    const falls = expedition && fallsLayout[this.def.id];
    if (falls && y >= falls.surface*TILE && this.map.at(x,y) === T.WATER) {
      for (const [center,width] of falls.streams) {
        const dx = x/TILE - center;
        if (Math.abs(dx) < width) return Math.sign(dx) * (1 - Math.abs(dx)/width) * 1.25;
      }
    }
    for (const e of this.ents) {
      const c = e as unknown as { flow?: number };
      if (c.flow && x >= e.x && x < e.x + e.w && y >= e.y && y < e.y + e.h) return c.flow;
    }
    return 0;
  }
  event(e: PlayerEvent, x: number, y: number, dir = 0): void {
    const r = this.rng;
    const dust = mix(this.zone.rock[3], '#c8c0d8', 0.4);
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimCourtEnd(this.def)){const a=this.courtEndTrial;if(e==='hook')a?.recordHook(this,x,y);else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='pogo'||e==='hazard'||e==='deep')a?.recordInterruption(this);}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimCourtRoad(this.def)){const a=this.courtRoadTrial,c=this.courtCacheSeam;if(e==='hook'){if(courtCacheRing(x,y)){c?.recordHook(this,x,y);a?.recordInterruption(this);}else{a?.recordHook(this,x,y);c?.recordInterruption(this);}}else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='pogo'||e==='hazard'||e==='deep'){a?.recordInterruption(this);c?.recordInterruption(this);}}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimWindEnd(this.def)){const a=this.windEndTrial;if(e==='hook')a?.recordHook(this,x,y);else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='pogo'||e==='hazard'||e==='deep')a?.recordInterruption(this);}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimWindRoad(this.def)){const a=this.windRoadTrial,c=this.windCacheSeam;if(e==='hook'){if(windCacheRing(x,y)){c?.recordHook(this,x,y);a?.recordInterruption(this);}else{a?.recordHook(this,x,y);c?.recordInterruption(this);}}else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='pogo'||e==='hazard'||e==='deep'){a?.recordInterruption(this);c?.recordInterruption(this);}}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimShiftRoad(this.def)){const a=this.shiftCacheSeam;if(e==='jump')a?.recordTakeoff(this,x,y);else if(e==='djump')a?.recordDouble(this,x,y);else if(e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')a?.recordInterruption();}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimShiftRoad(this.def)){const a=this.ents.find(e=>e instanceof RimShiftRoadTrial);if(a instanceof RimShiftRoadTrial){if(e==='jump')a.recordTakeoff(this,x,y);else if(e==='djump')a.recordDouble(this,x,y);else if(e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')a.recordInterruption(this);}}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimNeonRoad(this.def)){const a=this.neonRoadTrial,c=this.neonCacheSeam;if(e==='jump'){a?.recordTakeoff(this,x,y);c?.recordTakeoff(this,x,y);}else if(e==='dash'){a?.recordDash(this,x,y,dir);c?.recordInterruption(this);}else if(e==='blink'){a?.recordBlink(this,x,y,dir);c?.recordInterruption(this);}else if(e==='djump'){a?.recordDouble(this,x,y);c?.recordDouble(this,x,y);}else if(e==='walljump'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep'||e==='drown'){a?.recordInterruption(this);c?.recordInterruption(this);}}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimEchoEnd(this.def)&&e==='hook')this.echoEndTrial?.recordHook(this,x,y);
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimEchoRoad(this.def)){const a=this.echoRoadTrial;if(e==='hook')a?.recordHook(this,x,y);else if(e==='dash'||e==='jump'||e==='walljump'||e==='djump'||e==='blink'||e==='pogo'||e==='hazard'||e==='deep'||e==='drown')a?.recordInterruption(this);}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimCloudCache(this.def)){const a=this.cloudCacheTrial;if(e==='jump')a?.recordTakeoff(this,x,y);else if(e==='djump')a?.recordDouble(this,x,y);else if(e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep'||e==='drown')a?.recordInterruption(this);}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimCloudRoad(this.def)){const a=this.cloudRoadTrial;if(e==='jump')a?.recordTakeoff(this,x,y);else if(e==='djump')a?.recordDouble(this,x,y);else if(e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep'||e==='drown')a?.recordInterruption(this);}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimKilnRoad(this.def)){const a=this.ents.find(e=>e instanceof RimKilnRoadTrial);if(a instanceof RimKilnRoadTrial){if(e==='jump')a.recordTakeoff(this,x,y);else if(e==='djump'||e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')a.recordInterruption(this);}}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimMirrorCache(this.def)){const a=this.ents.find(e=>e instanceof RimMirrorCacheTrial);if(a instanceof RimMirrorCacheTrial){if(e==='jump')a.recordSurface(this,x,y);else if(e==='djump'||e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')a.recordInterruption();}}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimMirrorEnd(this.def)){
      const a=this.ents.find(e=>e instanceof RimMirrorEndTrial);if(a instanceof RimMirrorEndTrial){if(e==='jump')a.recordFirst(this,x,y);else if(e==='djump')a.recordSecond(this,x,y);else if(e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')a.recordInterruption(this);}
    }
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimRiverRoad(this.def)){const a=this.riverRoadTrial,c=this.riverCacheSeam;if(e==='jump'){a?.recordSurface(this,x,y);c?.recordSurface(this,x,y);}else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep'||e==='drown'){a?.recordInterruption(this);c?.recordInterruption(this);}}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimMirrorRoad(this.def)){
      const a=this.ents.find(e=>e instanceof RimMirrorRoadTrial);
      if(a instanceof RimMirrorRoadTrial){if(e==='jump')a.recordSurface(this,x,y);else if(e==='djump')a.recordSecond(this,x,y);else if(e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')a.recordInterruption(this);}
    }
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimRidge(this.def)){
      const a=this.ridgeCacheSeam;if(e==='walljump')a?.recordWallJump(this,x,y,dir);else if(e==='jump'||e==='djump'||e==='dash'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')a?.reset();
    }
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimRidge(this.def))for(const actor of this.ents)if(actor instanceof RimRidgeTrial){
      if(e==='walljump')actor.recordWallJump(this,x,y,dir);
      else if(e==='jump')actor.recordTakeoff(this,x,y);
      else if(e==='djump'||e==='dash'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')actor.recordInterruption(this);
    }
    if(expedition&&!atlas&&!this.rush&&isAuthoredFannGlass(this.def)){
      for(const actor of this.ents)if(actor instanceof FannGlassTrial){
        if(e==='jump')actor.recordSurface(this,x,y);
        else if(e==='djump')actor.recordSecond(this,x,y);
        else if(e==='walljump'||e==='dash'||e==='blink'||e==='hook'||e==='hazard'||e==='pogo')actor.recordInterruption(this);
      }
    }
    if(expedition&&!atlas&&!this.rush&&isAuthoredRuinsCoin(this.def)){
      for(const actor of this.ents)if(actor instanceof RuinsCoinTrial){
        if(e==='jump')actor.recordTakeoff(this,x,y);
        else if(e==='djump'||e==='walljump'||e==='dash'||e==='blink'||e==='hook'||e==='hazard'||e==='pogo')actor.recordInterruption(this);
      }
    }
    switch (e) {
      case 'jump':
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirMailbag(this.def))for(const a of this.ents)if(a instanceof PamirMailbagTrial)a.recordTakeoff(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirCopper(this.def))for(const a of this.ents)if(a instanceof PamirCopperTrial)a.recordTakeoff(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredVarzobLinen(this.def))
          for(const e of this.ents)if(e instanceof VarzobLinenTrial)e.recordTakeoff(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack10(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackSnow)e.recordTakeoff(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack09(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackLee)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack08(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackShadow)e.recordTakeoff(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack05(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackIceRebound)e.recordTakeoff(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack04(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackOverhang)e.recordTakeoff(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack03(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackGlove)e.recordTakeoff(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack02(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackGust)e.recordTakeoff(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackTrial)e.recordTakeoff(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredUnderLamp(this.def))
          for(const e of this.ents)if(e instanceof UnderLampTrial)e.recordTakeoff(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredUnderWaves(this.def))
          for(const e of this.ents)if(e instanceof UnderWavesTrial)e.recordTakeoff(this,x,y);
        for (let i = 0; i < 5; i++) this.parts.spawn(x + r.range(-5, 5), y - 1, r.range(-0.8, 0.8), r.range(-0.6, -0.1), 18, dust, 2, 0.02);
        sound.sfx('jump');
        break;
      case 'djump':
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirMailbag(this.def))for(const a of this.ents)if(a instanceof PamirMailbagTrial)a.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirCopper(this.def))for(const a of this.ents)if(a instanceof PamirCopperTrial)a.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredVarzobLinen(this.def))
          for(const e of this.ents)if(e instanceof VarzobLinenTrial)e.recordSecond(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack10(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackSnow)e.recordSecond(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack09(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackLee)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack08(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackShadow)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack07(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackContinuous)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack06(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackRings)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack05(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackIceRebound)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack04(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackOverhang)e.recordSecond(this,x,y);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          this.parts.spawn(x + Math.cos(a) * 6, y + Math.sin(a) * 2, Math.cos(a) * 1.2, Math.sin(a) * 0.4 + 0.5, 20, '#fff3c4', 1, 0, PK.GLOW);
        }
        sound.sfx('djump');
        break;
      case 'walljump':
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirMailbag(this.def))for(const a of this.ents)if(a instanceof PamirMailbagTrial)a.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirCopper(this.def))for(const a of this.ents)if(a instanceof PamirCopperTrial)a.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredVarzobLinen(this.def))
          for(const e of this.ents)if(e instanceof VarzobLinenTrial)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack10(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackSnow)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack09(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackLee)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack08(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackShadow)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack07(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackContinuous)e.recordWallJump(this,x,y,dir);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack06(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackRings)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack05(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackIceRebound)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack03(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackGlove)e.recordWallJump(this,x,y,dir);
        for (let i = 0; i < 6; i++) this.parts.spawn(x, y + r.range(-6, 6), dir * r.range(0.3, 1.2), r.range(-0.5, 0.5), 16, dust, 2, 0.03);
        sound.sfx('jump', 1.15);
        break;
      case 'land':
        for (let i = 0; i < 6; i++) this.parts.spawn(x + r.range(-6, 6), y - 1, r.range(-1, 1), r.range(-0.5, -0.1), 16, dust, 2, 0.02);
        sound.sfx('land');
        break;
      case 'hardland':
        for (let i = 0; i < 12; i++) this.parts.spawn(x + r.range(-8, 8), y - 1, r.range(-1.8, 1.8), r.range(-1, -0.2), 20, dust, 2, 0.04);
        this.shake(1.5, 6);
        sound.sfx('land', 0.8);
        break;
      case 'step':
        if (r.chance(0.6)) this.parts.spawn(x - dir * 3, y - 1, -dir * r.range(0.2, 0.6), r.range(-0.4, -0.1), 14, dust, 1, 0.01);
        if (this.player.state !== 'dash') {
          const pitch = 1 + r.range(-0.1, 0.1);
          const inCabin = this.def.id === RESONANCE_LIFT_ROOM &&
            this.ents.some(e => e instanceof ResonanceLift && !e.dead && x>=e.x && x<e.x+e.w && e.supports(this));
          if (inCabin) sound.sfx('clink', pitch * 0.75, 0.30);
          else if (!sharifArchStep(this,x,y,pitch)) sound.sfx('step', pitch, 0.35);
        }
        break;
      case 'dash':
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirMailbag(this.def))for(const a of this.ents)if(a instanceof PamirMailbagTrial)a.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirCopper(this.def))for(const a of this.ents)if(a instanceof PamirCopperTrial)a.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredVarzobLinen(this.def))
          for(const e of this.ents)if(e instanceof VarzobLinenTrial)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack10(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackSnow)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack09(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackLee)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack08(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackShadow)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack07(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackContinuous)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack06(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackRings)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack05(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackIceRebound)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack03(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackGlove)e.recordDash(this,x,y,dir);
        sound.sfx('dash');
        this.shake(1, 4);
        if (++this.dashesN === 4 && !this.rush && !this.bossActive) this.hintOnce('hint:thrust', 'Удар в рывке ({attack}) — выпад сквозь врага.', '#9ae8ff');
        break;
      case 'blink':
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirMailbag(this.def))for(const a of this.ents)if(a instanceof PamirMailbagTrial)a.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirCopper(this.def))for(const a of this.ents)if(a instanceof PamirCopperTrial)a.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredVarzobLinen(this.def))
          for(const e of this.ents)if(e instanceof VarzobLinenTrial)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack10(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackSnow)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack09(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackLee)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack08(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackShadow)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack07(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackContinuous)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack06(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackRings)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack05(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackIceRebound)e.recordInterruption(this);
        sound.sfx('dash', 0.6, 0.8);
        sound.sfx('zap', 1.7, 0.35);
        this.dashesN++;
        break;
      case 'hook':
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirMailbag(this.def))for(const a of this.ents)if(a instanceof PamirMailbagTrial)a.recordHook(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirCopper(this.def))for(const a of this.ents)if(a instanceof PamirCopperTrial)a.recordHook(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredVarzobLinen(this.def))
          for(const e of this.ents)if(e instanceof VarzobLinenTrial)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack10(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackSnow)e.recordHook(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack09(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackLee)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack08(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackShadow)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack07(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackContinuous)e.recordHook(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack06(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackRings)e.recordHook(this,x,y);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack05(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackIceRebound)e.recordInterruption(this);
        sound.sfx('hook');
        break;
      case 'splash':
        this.liquids?.disturb(x,y,this.time,3);
        for (let i = 0; i < 14; i++) this.parts.spawn(x + r.range(-6, 6), y, r.range(-1.2, 1.2), r.range(-2.6, -0.8), 26, '#bff8ff', 1, 0.15);
        sound.sfx('splash');
        break;
      case 'wade':
        this.liquids?.disturb(x,y,this.time,1.5);
        // брод: брызги из-под ног и тихий плеск
        for (let i = 0; i < 4; i++) this.parts.spawn(x + r.range(-5, 5), y, -dir * r.range(0.2, 0.9), r.range(-1.6, -0.5), 18, '#bff8ff', 1, 0.14);
        sound.sfx('splash', 1.5 + r.range(-0.15, 0.15), 0.22);
        break;
      case 'deep':
        if (!this.rush) this.hintOnce('hint:deep', 'Глубоко! Плавать научит святилище у озера.', '#9ae8ff');
        this.hazard();
        break;
      case 'wallslide':
        this.parts.spawn(x, y + 12, -dir * 0.3, 0.6, 12, dust, 1, 0.02);
        sound.sfx('slide', 1, 0.3);
        break;
      case 'hazard':
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirMailbag(this.def))for(const a of this.ents)if(a instanceof PamirMailbagTrial)a.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirCopper(this.def))for(const a of this.ents)if(a instanceof PamirCopperTrial)a.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredVarzobLinen(this.def))
          for(const e of this.ents)if(e instanceof VarzobLinenTrial)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack10(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackSnow)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack09(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackLee)e.recordInterruption(this);
        this.hazard();
        break;
      case 'drown':
        this.damage(1, this.player.cx, true);
        this.toastMsg('Нужен воздух! Всплывай.', '#9ae8ff');
        break;
      case 'pogo':
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirMailbag(this.def))for(const a of this.ents)if(a instanceof PamirMailbagTrial)a.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirCopper(this.def))for(const a of this.ents)if(a instanceof PamirCopperTrial)a.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack09(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackLee)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack08(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackShadow)e.recordInterruption(this);
        if(expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack06(this.def))
          for(const e of this.ents)if(e instanceof PamirTrackRings)e.recordInterruption(this);
        break;
    }
  }

  // ───────────── Комнаты ─────────────
  /** Куда войти вместо чайханы (бой со стражами, dev). */
  startAt: { id: string; x: number; y: number } | null = null;
  /** След текущего забега и призрак лучшего. */
  trail: GhostTrail | null = null;
  lockedHintT = 0;
  ghost: GhostTrail | null = null;

  enter(): void {
    if (this.rush) {
      this.trail = new GhostTrail();
      this.ghost = this.game.settings.ghost ? loadBestGhost('rush') : null;
    } else if (this.slot >= 0) {
      this.trail = (this.save.time > 0 ? loadTrail(this.slot) : null) ?? new GhostTrail();
      this.ghost = this.game.settings.ghost ? loadBestGhost('main') : null;
    }
    if (this.startAt) this.loadRoom(this.startAt.id, { x: this.startAt.x, y: this.startAt.y });
    else {
      const recovered = isClassic95() && !this.rush && restoreClassicCheckpoint(this.save, { classic95: isClassic95(), lookup: getRoom });
      this.loadRoom(this.save.room, this.save.saveId || this.save.room !== 'c_roof' ? 'save' : 'start');
      if (recovered) this.toastMsg('Прежней комнаты нет на этой карте. Герой вернулся к самовару.', '#eed8aa');
    }
    if (this.rush && this.rush.arenas.length > 1) this.toastMsg(`Страж 1 из ${this.rush.arenas.length}`, '#ffd46b');
  }

  leave(): void {
    cancelAtmosPreparation();
  }

  loadRoom(id: string, entry: 'save' | 'start' | { x: number; y: number }, keepVel = false): void {
    // keepVel — герой перешёл порог сам: пока старая комната ещё цела, снимаем её вид для проезда камеры
    const next = keepVel ? getRoom(id) : undefined;
    if (next) this.holdView(next);
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&(id===MILL_SLUICE_ROOM||id===MILL_COUNTERWEIGHT_ROOM||id===MILL_DRIVE_ROOM||id===MILL_DRYING_ROOM||id===MILL_BAG_CHUTE_ROOM)&&!this.has('double')&&getRoom(MILL_STORE_ROOM)){
      id=this.save.room=MILL_STORE_ROOM;
      this.save.saveId='';
    }
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===MILL_DRYING_ROOM&&
      !millDriveDryingReady(this.save.flags)&&getRoom(MILL_DRIVE_ROOM)){
      id=this.save.room=MILL_DRIVE_ROOM;
      this.save.saveId='';
    }
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===FANN_PAPER_ROOM){
      const resume=paperCheckpoint(this.save,{paper:getRoom(FANN_PAPER_ROOM),cave:getRoom(CAVE_MOUTH_ROOM),ledger:getRoom(HISOR_OPEN_LEDGER_ROOM)});
      if(resume!==id)id=this.save.room=this.save.saveId=resume;
    }
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===TUGAI_WHISPER_ROOM){
      const resume=whisperCheckpoint(this.save,{whisper:getRoom(TUGAI_WHISPER_ROOM),reeds:getRoom(REED_SEA_ROOM),swamp:getRoom(TUGAI_SWAMP_ROOM),camp:getRoom(TUGAI_CAMP_ROOM)});
      if(resume!==id)id=this.save.room=this.save.saveId=resume;
    }
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===PAMIR_MAILBAG_ROOM){
      const resume=mailbagCheckpoint(this.save,{mailbag:getRoom(PAMIR_MAILBAG_ROOM),board:getRoom(WATCH_BOARD_ROOM),scree:getRoom(PAMIR_SCREE_ROOM)});
      if(resume!==id)id=this.save.room=this.save.saveId=resume;
    }
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===PAMIR_COPPER_ROOM){
      const resume=copperCheckpoint(this.save,{copper:getRoom(PAMIR_COPPER_ROOM),shutter:getRoom(OBSERVATORY_SHUTTER_ROOM),vane:getRoom(RETURN_VANE_ROOM)});
      if(resume!==id)id=this.save.room=this.save.saveId=resume;
    }
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===UNDER_NEGATIVE_ROOM){
      const resume=negativeCheckpoint(this.save,{negative:getRoom(UNDER_NEGATIVE_ROOM),air:getRoom(FANN_AIR_ROOM),frame:getRoom(FRAME_ROOM),hall:getRoom(UNDER_HALL_ROOM),drop:getRoom(UNDER_DROP_ROOM),roots:getRoom(FANN_ROOTS_ROOM)});
      if(resume!==id)id=this.save.room=this.save.saveId=resume;
    }
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===FANN_GLASS_ROOM){
      const resume=glassCheckpoint(this.save,{glass:getRoom(FANN_GLASS_ROOM),pool:getRoom('k_pool'),glow:getRoom('k_glow')});
      if(resume!==id)id=this.save.room=this.save.saveId=resume;
    }
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RUINS_COIN_ROOM){
      const resume=coinCheckpoint(this.save,{coin:getRoom(RUINS_COIN_ROOM),pivot:getRoom(MEASURE_PIVOT),scale:getRoom(FANN_SCALE_ROOM),workshop:getRoom(MEASURE_WORKSHOP_ROOM)});
      if(resume!==id)id=this.save.room=this.save.saveId=resume;
    }
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RUINS_PALM_ROOM){
      const resume=palmCheckpoint(this.save,{palm:getRoom(RUINS_PALM_ROOM),shrine:getRoom('r_shrine'),hall:getRoom('r_frescoes')});
      if(resume!==id)id=this.save.room=this.save.saveId=resume;
    }
    const closetNeighbors={closet:getRoom(ASHT_CLOSET_ROOM),stairs:getRoom(STAIRS_ROOM),salt:getRoom(ASHT_SALT_ROOM)};
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===ASHT_CLOSET_ROOM){const resume=closetCheckpoint(this.save,closetNeighbors);if(resume!==id)id=this.save.room=this.save.saveId=resume;}
    const linenNeighbors={linen:getRoom(VARZOB_LINEN_ROOM),drying:getRoom(MILL_DRYING_ROOM),roof:getRoom(MILL_ROOF_ROOM),drive:getRoom(MILL_DRIVE_ROOM)};
    const linenResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===VARZOB_LINEN_ROOM?linenCheckpoint(this.save,linenNeighbors):id;
    const recoverLinen=linenResume!==id;
    if(recoverLinen)id=this.save.room=this.save.saveId=linenResume;
    const linenRoofStand=expedition&&!atlas&&!this.rush&&entry==='save'&&id===MILL_ROOF_ROOM?linenRoofResume(this.save,linenNeighbors):undefined;
    const courtResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_COURT_CACHE_ROOM?courtCacheRootCheckpoint(this.save,getRoom):expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_COURT_END_ROOM?courtEndRootCheckpoint(this.save,getRoom):expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_COURT_ROAD_ROOM?courtRoadRootCheckpoint(this.save,getRoom):id;
    const recoverCourt=courtResume!==id;if(recoverCourt){id=this.save.room=courtResume;this.save.saveId=courtResume===HISOR_GATE_ALLEY?'':courtResume;}
    const recoverHisor = expedition && !atlas && !this.rush && entry === 'save' &&
      (id===HISOR_GATE_ROOM||id===HISOR_SEAL_TRIAL_ROOM||id===HISOR_WATCH_CHANGE_ROOM||id===HISOR_WALL_ROOM||id===HISOR_TOWER_ROOM||id===HISOR_OPEN_LEDGER_ROOM||id===HISOR_HALL_ROOM||id===HISOR_DUNGEON_ROOM||id===HISOR_THRONE_ROOM) &&
      hisorGateCheckpoint(this.save,getRoom(HISOR_GATE_ROOM),getRoom(HISOR_GATE_ALLEY)) !== HISOR_GATE_ROOM;
    if (recoverHisor) {
      id = this.save.room = HISOR_GATE_ALLEY;
      this.save.saveId = ''; // The Alley has a dry arrival, not a tea stop.
    }
    const recoverWatch=expedition&&!atlas&&!this.rush&&entry==='save'&&(
      (id===HISOR_WATCH_CHANGE_ROOM&&(this.save.flags[HISOR_SEAL_TRIAL_READ]??0)<=0)||
      ((id===HISOR_WALL_ROOM||id===HISOR_TOWER_ROOM||id===HISOR_OPEN_LEDGER_ROOM)&&((this.save.flags[HISOR_SEAL_TRIAL_READ]??0)<=0||
        (this.save.flags[HISOR_WATCH_CHANGE_KEPT]??0)<=0)));
    if(recoverWatch)id=this.save.room=this.save.saveId=HISOR_GATE_ROOM;
    const recoverHisorDungeon=expedition&&!atlas&&!this.rush&&entry==='save'&&id===HISOR_DUNGEON_ROOM&&
      !hisorHallDungeonReady(this.save.flags);
    if(recoverHisorDungeon)id=this.save.room=this.save.saveId=HISOR_HALL_ROOM;
    const recoverHisorThrone=expedition&&!atlas&&!this.rush&&entry==='save'&&id===HISOR_THRONE_ROOM&&
      !hasHisorThroneCombatProof(this.save);
    if(recoverHisorThrone)id=this.save.room=this.save.saveId=hisorHallDungeonReady(this.save.flags)?HISOR_DUNGEON_ROOM:HISOR_GATE_ROOM;
    const noGlacierAlternate=!glacierShrineReady(this.save)&&!glacierLedgeReady(this.save,this.has('hook'));
    const glacierStranded=id===PAMIR_GLACIER_ROOM&&noGlacierAlternate;
    // Both new dry rooms can be revisited from genuine legacy alternate
    // routes; a bare imported address is not a substitute for that progress.
    const campStranded=id===PAMIR_CAMP_ROOM&&noGlacierAlternate&&
      !campLedgeSealOpen(this.save)&&!pamirChasmPeakUnlocked(this.save)&&!pamirLeopardWon(this.save);
    const recoverPamirRoad=expedition&&!atlas&&!this.rush&&entry==='save'&&(id===PAMIR_ROAD_ROOM||id===PAMIR_ICE_ROOM||glacierStranded||campStranded)&&!this.has('double');
    if(recoverPamirRoad)id=this.save.room=this.save.saveId=pamirRoadFallback(this.save.flags);
    // A transferred pre-Expedition checkpoint may have the same address but no
    // deck flag. Start at the previous samovar, not inside a sealed Kishlak.
    if (expedition && !atlas && entry === 'save' && id === 'p_kishlak' && (this.save.flags[CLIFF.crossing] ?? 0) <= 0) {
      id = this.save.room = this.save.saveId = 'v_camp';
    }
    // A transferred Bridge address can predate the structural proof. Both
    // approaches are then barred and the dormant Dev cannot wake there.
    const recoverDevBridge = expedition && !atlas && !this.rush && entry === 'save' &&
      id === 'v_bridge' && (this.save.flags[CLIFF.crossing] ?? 0) <= 0;
    if (recoverDevBridge) id = this.save.room = this.save.saveId = 'v_camp';
    const trackNeighbors={rear:getRoom(WATCH_REAR_ROOM),track:getRoom(PAMIR_TRACK_ROOM),bowl:getRoom(SNOW_BOWL_ROOM),beacon:getRoom(OBSERVATORY_BEACON_ROOM)};
    const trackResume=expedition&&!atlas&&!this.rush&&entry==='save'?
      (id===PAMIR_TRACK_ROOM?trackCheckpoint(this.save,trackNeighbors):
        id===PAMIR_TRACK02_ROOM?trackTwoCheckpoint(this.save,trackNeighbors,getRoom(PAMIR_TRACK02_ROOM)):
        id===PAMIR_TRACK03_ROOM?trackThreeCheckpoint(this.save,trackNeighbors,getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM)):
        id===PAMIR_TRACK04_ROOM?trackFourCheckpoint(this.save,trackNeighbors,getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM)):
        id===PAMIR_TRACK05_ROOM?trackFiveCheckpoint(this.save,trackNeighbors,getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM),getRoom(PAMIR_TRACK05_ROOM)):
        id===PAMIR_TRACK06_ROOM?trackSixCheckpoint(this.save,trackNeighbors,getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM),getRoom(PAMIR_TRACK05_ROOM),getRoom(PAMIR_TRACK06_ROOM)):
        id===PAMIR_TRACK07_ROOM?trackSevenCheckpoint(this.save,trackNeighbors,getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM),getRoom(PAMIR_TRACK05_ROOM),getRoom(PAMIR_TRACK06_ROOM),getRoom(PAMIR_TRACK07_ROOM)):
        id===PAMIR_TRACK08_ROOM?trackEightCheckpoint(this.save,trackNeighbors,getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM),getRoom(PAMIR_TRACK05_ROOM),getRoom(PAMIR_TRACK06_ROOM),getRoom(PAMIR_TRACK07_ROOM),getRoom(PAMIR_TRACK08_ROOM)):
        id===PAMIR_TRACK09_ROOM?trackNineCheckpoint(this.save,trackNeighbors,getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM),getRoom(PAMIR_TRACK05_ROOM),getRoom(PAMIR_TRACK06_ROOM),getRoom(PAMIR_TRACK07_ROOM),getRoom(PAMIR_TRACK08_ROOM),getRoom(PAMIR_TRACK09_ROOM)):
        id===PAMIR_TRACK10_ROOM?trackTenCheckpoint(this.save,trackNeighbors,getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM),getRoom(PAMIR_TRACK05_ROOM),getRoom(PAMIR_TRACK06_ROOM),getRoom(PAMIR_TRACK07_ROOM),getRoom(PAMIR_TRACK08_ROOM),getRoom(PAMIR_TRACK09_ROOM),getRoom(PAMIR_TRACK10_ROOM)):
        id===PAMIR_ROPE_ROOM?ropeTrailCheckpoint(this.save,trackNeighbors,getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM),getRoom(PAMIR_TRACK05_ROOM),getRoom(PAMIR_TRACK06_ROOM),getRoom(PAMIR_TRACK07_ROOM),getRoom(PAMIR_TRACK08_ROOM),getRoom(PAMIR_TRACK09_ROOM),getRoom(PAMIR_TRACK10_ROOM),getRoom(PAMIR_ROPE_ROOM)):id):id;
    const windRoadPrior=expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_WIND_ROAD_ROOM?
      trackSevenCheckpoint(this.save,trackNeighbors,getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM),getRoom(PAMIR_TRACK05_ROOM),getRoom(PAMIR_TRACK06_ROOM),getRoom(PAMIR_TRACK07_ROOM)):undefined;
    const trackAddress=expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_WIND_CACHE_ROOM?windCacheRootCheckpoint(this.save,getRoom):expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_WIND_END_ROOM?windEndRootCheckpoint(this.save,getRoom):windRoadPrior!==undefined&&!windRoadArchive(this.save,getRoom(RIM_WIND_ROAD_ROOM),getRoom(PAMIR_TRACK07_ROOM),windRoadPrior===PAMIR_TRACK07_ROOM)?windRoadPrior:trackResume;
    const recoverTrack=trackAddress!==id;
    if(recoverTrack)id=this.save.room=this.save.saveId=trackAddress;
    const stepNeighbors={rock:getRoom(WATERLINE_ROCK_ROOM),spur:getRoom(BROKEN_SPUR_ROOM)};
    const satchelNeighbors={step:getRoom(STEP_ROOM),satchel:getRoom(SATCHEL_ROOM)};
    const shearsNeighbors={satchel:getRoom(SATCHEL_ROOM),shears:getRoom(SHEARS_ROOM)};
    const wheelNeighbors={wheel:getRoom(ASHT_WHEEL_ROOM),shears:shearsNeighbors.shears,spur:stepNeighbors.spur,satchel:shearsNeighbors.satchel};
    const wheelAddresses=expedition&&!atlas&&!this.rush&&entry==='save'?ashtWheelCheckpoints(this.save,wheelNeighbors):{};
    const cloudNeighbors={shears:getRoom(SHEARS_ROOM),cloud:getRoom(CLOUD_PASTURE_ROOM)};
    const hornNeighbors={cloud:getRoom(CLOUD_PASTURE_ROOM),threads:getRoom(LAKE_THREADS_ROOM)};
    const hornRoom=getRoom(HORN_ROOM);
    const teaRoom=getRoom(TEA_ROOM);
    const birdRoom=getRoom(BIRD_ROOM),birdCrown=getRoom(UPPER_PIER_ROOM);
    const frameRoom=getRoom(FRAME_ROOM),frameHall=getRoom(UNDER_HALL_ROOM),frameDrop=getRoom(UNDER_DROP_ROOM),frameRoots=getRoom(FANN_ROOTS_ROOM);
    const chalkRoom=getRoom(CHALK_ROOM);
    const retakeRoom=getRoom(RETAKE_ROOM),retakeNeighbors={chalk:chalkRoom,stage:getRoom(UNDER_STAGE_ROOM),hall:frameHall,frame:frameRoom,drop:frameDrop,roots:frameRoots};
    const underWavesRoom=getRoom(UNDER_WAVES_ROOM),underWavesNeighbors={retake:retakeRoom,...retakeNeighbors};
    const cutRoom=getRoom(UNDER_CUT_ROOM),lampRoom=getRoom(UNDER_LAMP_ROOM),cutNeighbors={lamp:lampRoom,cut:cutRoom,waves:underWavesRoom,...underWavesNeighbors};
    const backstage=expedition&&!atlas&&!this.rush&&entry==='save'?backstageCheckpoints(this.save,cutNeighbors):{};
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_NEON_CACHE_ROOM){const valid=neonCacheRootCheckpoint(this.save,getRoom);if(valid!==id)id=this.save.room=this.save.saveId=valid;}
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_NEON_END_ROOM&&!neonEndTravelReady(this.save,getRoom)){const road=getRoom(RIM_NEON_ROAD_ROOM),call=getRoom('c_last_call');id=this.save.room=this.save.saveId=neonRoadArchive(this.save,road,call)?RIM_NEON_ROAD_ROOM:neonCallArchiveStand(this.save,call,road)?'c_last_call':'c_roof';}
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_NEON_ROAD_ROOM&&!neonRoadArchive(this.save,getRoom(id),getRoom('c_last_call')))id=this.save.room=this.save.saveId=neonCallArchiveStand(this.save,getRoom('c_last_call'),getRoom(RIM_NEON_ROAD_ROOM))?'c_last_call':'c_roof';
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id==='c_last_call'&&!neonCallArchiveStand(this.save,getRoom(id),getRoom(RIM_NEON_ROAD_ROOM)))id=this.save.room=this.save.saveId='c_roof';
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_ECHO_CACHE_ROOM){const prior=getRoom(RIM_ECHO_ROAD_ROOM),rooted=echoRoadArchive(this.save,prior,cutRoom,!!backstage[UNDER_CUT_ROOM]);if(!echoCacheArchive(this.save,getRoom(id),prior,rooted))id=this.save.room=this.save.saveId=rooted?RIM_ECHO_ROAD_ROOM:backstage[UNDER_CUT_ROOM]?UNDER_CUT_ROOM:underCutCheckpointFallback(this.save,getRoom(this.save.saveId),cutNeighbors,backstage);}
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_ECHO_END_ROOM){const prior=getRoom(RIM_ECHO_ROAD_ROOM),rooted=echoRoadArchive(this.save,prior,cutRoom,!!backstage[UNDER_CUT_ROOM]);if(!echoEndArchive(this.save,getRoom(id),prior,rooted))id=this.save.room=this.save.saveId=rooted?RIM_ECHO_ROAD_ROOM:backstage[UNDER_CUT_ROOM]?UNDER_CUT_ROOM:underCutCheckpointFallback(this.save,getRoom(this.save.saveId),cutNeighbors,backstage);}
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_ECHO_ROAD_ROOM&&!echoRoadArchive(this.save,getRoom(id),cutRoom,!!backstage[UNDER_CUT_ROOM]))id=this.save.room=this.save.saveId=backstage[UNDER_CUT_ROOM]?UNDER_CUT_ROOM:underCutCheckpointFallback(this.save,getRoom(this.save.saveId),cutNeighbors,backstage);
    const recoverLamp=expedition&&!atlas&&!this.rush&&entry==='save'&&id===UNDER_LAMP_ROOM&&!backstage[UNDER_LAMP_ROOM];
    if(recoverLamp)id=this.save.room=this.save.saveId=underLampCheckpointFallback(this.save,getRoom(this.save.saveId),cutNeighbors,backstage);
    const recoverCut=expedition&&!atlas&&!this.rush&&entry==='save'&&id===UNDER_CUT_ROOM&&!backstage[UNDER_CUT_ROOM];
    if(recoverCut)id=this.save.room=this.save.saveId=underCutCheckpointFallback(this.save,getRoom(this.save.saveId),cutNeighbors,backstage);
    const recoverUnderWaves=expedition&&!atlas&&!this.rush&&entry==='save'&&id===UNDER_WAVES_ROOM&&
      !backstage[UNDER_WAVES_ROOM];
    if(recoverUnderWaves)id=this.save.room=this.save.saveId=underWavesCheckpointFallback(this.save,getRoom(this.save.saveId),underWavesNeighbors);
    const recoverRetake=expedition&&!atlas&&!this.rush&&entry==='save'&&id===RETAKE_ROOM&&
      !backstage[RETAKE_ROOM];
    if(recoverRetake)id=this.save.room=this.save.saveId=retakeCheckpointFallback(this.save,getRoom(this.save.saveId),retakeRoom,retakeNeighbors);
    const recoverChalk=expedition&&!atlas&&!this.rush&&entry==='save'&&id===CHALK_ROOM&&
      !backstage[CHALK_ROOM];
    if(recoverChalk)id=this.save.room=this.save.saveId=chalkCheckpointFallback(this.save,getRoom(this.save.saveId),frameHall,frameRoom,frameDrop,frameRoots);
    const recoverFrame=expedition&&!atlas&&!this.rush&&entry==='save'&&id===FRAME_ROOM&&
      !backstage[FRAME_ROOM];
    if(recoverFrame)id=this.save.room=this.save.saveId=frameCheckpointFallback(this.save,getRoom(this.save.saveId),frameHall,frameDrop,frameRoots);
    const lakeHornRoom=getRoom(LAKE_HORN_ROOM),lakeHornNeighbors={beach:getRoom(BEACH_OVERLOOK_ROOM),bird:birdRoom,wheel:getRoom(CLOUD_WHEEL_ROOM)};
    const chimeNeighbors={chime:getRoom(LAKE_CHIME_ROOM),bird:birdRoom,horn:lakeHornRoom,crown:birdCrown,threads:hornNeighbors.threads,hornNeighbors:lakeHornNeighbors};
    const chimeAddresses=expedition&&!atlas&&!this.rush&&entry==='save'?lakeChimeCheckpoints(this.save,chimeNeighbors):{};
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_MIRROR_CACHE_ROOM&&!mirrorCacheArchive(this.save,getRoom(RIM_MIRROR_CACHE_ROOM),getRoom(RIM_MIRROR_ROAD_ROOM),mirrorRoadArchive(this.save,getRoom(RIM_MIRROR_ROAD_ROOM),chimeNeighbors.chime,!!chimeAddresses[LAKE_CHIME_ROOM])))id=this.save.room=this.save.saveId=RIM_MIRROR_ROAD_ROOM;
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_MIRROR_END_ROOM&&!mirrorEndArchive(this.save,getRoom(RIM_MIRROR_END_ROOM),getRoom(RIM_MIRROR_ROAD_ROOM),mirrorRoadArchive(this.save,getRoom(RIM_MIRROR_ROAD_ROOM),chimeNeighbors.chime,!!chimeAddresses[LAKE_CHIME_ROOM])))id=this.save.room=this.save.saveId=RIM_MIRROR_ROAD_ROOM;
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_MIRROR_ROAD_ROOM&&!mirrorRoadArchive(this.save,getRoom(RIM_MIRROR_ROAD_ROOM),chimeNeighbors.chime,!!chimeAddresses[LAKE_CHIME_ROOM]))id=this.save.room=this.save.saveId=chimeAddresses[LAKE_CHIME_ROOM]?LAKE_CHIME_ROOM:lakeChimeFallback(this.save,getRoom(this.save.saveId),chimeNeighbors);
    const recoverChime=expedition&&!atlas&&!this.rush&&entry==='save'&&id===LAKE_CHIME_ROOM&&!chimeAddresses[LAKE_CHIME_ROOM];
    if(recoverChime)id=this.save.room=this.save.saveId=lakeChimeFallback(this.save,getRoom(this.save.saveId),chimeNeighbors);
    const recoverLakeHorn=expedition&&!atlas&&!this.rush&&entry==='save'&&id===LAKE_HORN_ROOM&&
      !chimeAddresses[LAKE_HORN_ROOM];
    if(recoverLakeHorn)id=this.save.room=this.save.saveId=lakeHornCheckpointFallback(this.save,getRoom(this.save.saveId),lakeHornRoom,lakeHornNeighbors,birdCrown,hornNeighbors.threads);
    const recoverBird=expedition&&!atlas&&!this.rush&&entry==='save'&&id===BIRD_ROOM&&
      !chimeAddresses[BIRD_ROOM];
    if(recoverBird)id=this.save.room=this.save.saveId=birdCheckpointFallback(this.save,getRoom(this.save.saveId),birdCrown,hornNeighbors.threads);
    const recoverTea=expedition&&!atlas&&!this.rush&&entry==='save'&&id===TEA_ROOM&&
      !teaCheckpoint(this.save,hornRoom,teaRoom);
    if(recoverTea)id=this.save.room=this.save.saveId=teaCheckpointFallback(this.save,getRoom(this.save.saveId),hornRoom,hornNeighbors,
      cloudNeighbors.shears,shearsNeighbors.satchel,satchelNeighbors.step,stepNeighbors);
    const recoverHorn=expedition&&!atlas&&!this.rush&&entry==='save'&&id===HORN_ROOM&&
      !hornCheckpoint(this.save,hornRoom,hornNeighbors);
    if(recoverHorn)id=this.save.room=this.save.saveId=hornCheckpointFallback(this.save,getRoom(this.save.saveId),hornRoom,hornNeighbors,
      cloudNeighbors.shears,shearsNeighbors.satchel,satchelNeighbors.step,stepNeighbors);
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_CLOUD_CACHE_ROOM){
      const rooted=cloudRoadArchive(this.save,getRoom(RIM_CLOUD_ROAD_ROOM),cloudNeighbors.cloud,cloudNeighbors.shears);
      if(!cloudCacheArchive(this.save,getRoom(id),getRoom(RIM_CLOUD_ROAD_ROOM),rooted))id=this.save.room=this.save.saveId=cloudEndTravelReady(this.save,getRoom)?RIM_CLOUD_END_ROOM:rooted?RIM_CLOUD_ROAD_ROOM:cloudPastureCheckpoint(this.save,cloudNeighbors.shears,cloudNeighbors.cloud)?CLOUD_PASTURE_ROOM:cloudPastureCheckpointFallback(this.save,undefined,cloudNeighbors.shears,shearsNeighbors.satchel,satchelNeighbors.step,stepNeighbors);
    }
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_CLOUD_END_ROOM&&!cloudEndTravelReady(this.save,getRoom)){
      id=this.save.room=this.save.saveId=cloudRoadArchive(this.save,getRoom(RIM_CLOUD_ROAD_ROOM),cloudNeighbors.cloud,cloudNeighbors.shears)?RIM_CLOUD_ROAD_ROOM:cloudPastureCheckpoint(this.save,cloudNeighbors.shears,cloudNeighbors.cloud)?CLOUD_PASTURE_ROOM:cloudPastureCheckpointFallback(this.save,undefined,cloudNeighbors.shears,shearsNeighbors.satchel,satchelNeighbors.step,stepNeighbors);
    }
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_CLOUD_ROAD_ROOM&&!cloudRoadArchive(this.save,getRoom(id),cloudNeighbors.cloud,cloudNeighbors.shears)){id=this.save.room=this.save.saveId=cloudPastureCheckpoint(this.save,cloudNeighbors.shears,cloudNeighbors.cloud)?CLOUD_PASTURE_ROOM:cloudPastureCheckpointFallback(this.save,getRoom(this.save.saveId),cloudNeighbors.shears,shearsNeighbors.satchel,satchelNeighbors.step,stepNeighbors);}
    const recoverCloudPasture=expedition&&!atlas&&!this.rush&&entry==='save'&&id===CLOUD_PASTURE_ROOM&&
      !cloudPastureCheckpoint(this.save,cloudNeighbors.shears,cloudNeighbors.cloud);
    if(recoverCloudPasture)id=this.save.room=this.save.saveId=cloudPastureCheckpointFallback(this.save,getRoom(this.save.saveId),cloudNeighbors.shears,shearsNeighbors.satchel,satchelNeighbors.step,stepNeighbors);
    const recoverAshtWheel=expedition&&!atlas&&!this.rush&&entry==='save'&&id===ASHT_WHEEL_ROOM&&!wheelAddresses[ASHT_WHEEL_ROOM];
    if(recoverAshtWheel)id=this.save.room=this.save.saveId=ashtWheelFallback(this.save,getRoom(this.save.saveId),wheelNeighbors,satchelNeighbors.step,stepNeighbors);
    const recoverShears=expedition&&!atlas&&!this.rush&&entry==='save'&&id===SHEARS_ROOM&&
      !wheelAddresses[SHEARS_ROOM];
    if(recoverShears)id=this.save.room=this.save.saveId=shearsCheckpointFallback(this.save,getRoom(this.save.saveId),shearsNeighbors.satchel,satchelNeighbors.step,stepNeighbors);
    const recoverSatchel=expedition&&!atlas&&!this.rush&&entry==='save'&&id===SATCHEL_ROOM&&
      !satchelCheckpoint(this.save,satchelNeighbors.step,satchelNeighbors.satchel);
    if(recoverSatchel)id=this.save.room=this.save.saveId=satchelCheckpointFallback(this.save,getRoom(this.save.saveId),satchelNeighbors.step,stepNeighbors);
    const recoverSaltStep=expedition&&!atlas&&!this.rush&&entry==='save'&&id===STEP_ROOM&&
      !saltStepCheckpoint(this.save,getRoom(id),stepNeighbors);
    if(recoverSaltStep)id=this.save.room=this.save.saveId=saltStepCheckpointFallback(this.save,getRoom(this.save.saveId));
    const woolNeighbors={rock:getRoom(WATERLINE_ROCK_ROOM),salt:getRoom(ASHT_SALT_ROOM),fold:getRoom(ASHT_FOLD_ROOM)};
    const recoverWoolFold=expedition&&!atlas&&!this.rush&&entry==='save'&&id===ASHT_FOLD_ROOM&&
      woolFoldNeedsRecovery(this.save,getRoom(WOOL_ROOM),woolNeighbors.fold);
    if(recoverWoolFold)id=this.save.room=this.save.saveId=woolFoldArchiveFallback(this.save,getRoom(WOOL_ROOM),woolNeighbors,getRoom(this.save.saveId));
    const recoverWool=expedition&&!atlas&&!this.rush&&entry==='save'&&id===WOOL_ROOM&&
      !woolCheckpoint(this.save,getRoom(WOOL_ROOM),woolNeighbors);
    if(recoverWool)id=this.save.room=this.save.saveId=woolCheckpointFallback(this.save,getRoom(this.save.saveId));
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_SHIFT_CACHE_ROOM&&!shiftCacheArchive(this.save,getRoom(RIM_SHIFT_CACHE_ROOM),getRoom(RIM_SHIFT_ROAD_ROOM),shiftRoadArchive(this.save,getRoom(RIM_SHIFT_ROAD_ROOM),getRoom(FANN_TOOLS_ROOM),mineCheckpoint(this.save,FANN_TOOLS_ROOM,getRoom,getRoom(this.save.saveId))===FANN_TOOLS_ROOM)))id=this.save.room=this.save.saveId=RIM_SHIFT_ROAD_ROOM;
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_SHIFT_END_ROOM&&!shiftEndArchive(this.save,getRoom(RIM_SHIFT_END_ROOM),getRoom(RIM_SHIFT_ROAD_ROOM),shiftRoadArchive(this.save,getRoom(RIM_SHIFT_ROAD_ROOM),getRoom(FANN_TOOLS_ROOM),mineCheckpoint(this.save,FANN_TOOLS_ROOM,getRoom,getRoom(this.save.saveId))===FANN_TOOLS_ROOM)))id=this.save.room=this.save.saveId=RIM_SHIFT_ROAD_ROOM;
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_SHIFT_ROAD_ROOM&&!shiftRoadArchive(this.save,getRoom(RIM_SHIFT_ROAD_ROOM),getRoom(FANN_TOOLS_ROOM),mineCheckpoint(this.save,FANN_TOOLS_ROOM,getRoom,getRoom(this.save.saveId))===FANN_TOOLS_ROOM))id=this.save.room=this.save.saveId=FANN_TOOLS_ROOM;
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_KILN_CACHE_ROOM&&!kilnCacheArchive(this.save,getRoom(RIM_KILN_CACHE_ROOM),getRoom(RIM_KILN_ROAD_ROOM),kilnRoadArchive(this.save,getRoom(RIM_KILN_ROAD_ROOM),getRoom(KILN_ROOM),kilnCheckpointReady(this.save,getRoom(KILN_ROOM),getRoom(WATER_GAUGE_ROOM)))))id=this.save.room=this.save.saveId=RIM_KILN_ROAD_ROOM;
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_KILN_END_ROOM&&!kilnEndArchive(this.save,getRoom(RIM_KILN_END_ROOM),getRoom(RIM_KILN_ROAD_ROOM),kilnRoadArchive(this.save,getRoom(RIM_KILN_ROAD_ROOM),getRoom(KILN_ROOM),kilnCheckpointReady(this.save,getRoom(KILN_ROOM),getRoom(WATER_GAUGE_ROOM)))))id=this.save.room=this.save.saveId=RIM_KILN_ROAD_ROOM;
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_KILN_ROAD_ROOM&&!kilnRoadArchive(this.save,getRoom(RIM_KILN_ROAD_ROOM),getRoom(KILN_ROOM),kilnCheckpointReady(this.save,getRoom(KILN_ROOM),getRoom(WATER_GAUGE_ROOM))))id=this.save.room=this.save.saveId=KILN_ROOM;
    const recoverKiln=expedition&&!atlas&&!this.rush&&entry==='save'&&id===KILN_ROOM&&
      !kilnCheckpointReady(this.save,getRoom(id),getRoom(WATER_GAUGE_ROOM));
    if(recoverKiln)id=this.save.room=this.save.saveId=kilnCheckpointFallback(this.save,getRoom(this.save.saveId));
    const recoverRest=expedition&&!atlas&&!this.rush&&entry==='save'&&id===REST_ROOM&&
      !restCheckpointReady(this.save,getRoom(id),getRoom(VAULT_ROOM));
    if(recoverRest)id=this.save.room=this.save.saveId=restCheckpointFallback(this.save,getRoom(id),getRoom(VAULT_ROOM),getRoom(this.save.saveId));
    // The optional upper workshop never authorizes the external return.
    const recoverVault=expedition&&!atlas&&!this.rush&&entry==='save'&&id===VAULT_ROOM&&
      !vaultCheckpointReady(this.save,getRoom(id),getRoom(LINE_ROOM));
    if(recoverVault)id=this.save.room=this.save.saveId=vaultCheckpointFallback(this.save,getRoom(id),getRoom(LINE_ROOM),getRoom(this.save.saveId));
    // Only a real visited Line with at least one matching live exit is a safe archive.
    const recoverLine=expedition&&!atlas&&!this.rush&&entry==='save'&&id===LINE_ROOM&&
      !lineCheckpointReady(this.save,getRoom(id),getRoom('r_threshold_yard'),getRoom(SOGD_RAIL),getRoom(STAIRS_ROOM));
    if(recoverLine)id=this.save.room=this.save.saveId=lineCheckpointFallback(this.save,getRoom(id),getRoom('r_threshold_yard'),getRoom(SOGD_RAIL),getRoom(STAIRS_ROOM),getRoom(this.save.saveId));
    const doorResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===LAKE_DOOR_ROOM
      ?lakeDoorCheckpoint(this.save,getRoom(id),getRoom(WATERLINE_ROCK_ROOM),getRoom(STAIRS_ROOM),getRoom(this.save.saveId)):id;
    const recoverDoor=doorResume!==id;
    if(recoverDoor)id=this.save.room=this.save.saveId=doorResume;
    // Older transferred slots could record the Cove without its required
    // swim gift. Restore the dry Cave samovar now that both faces are gated.
    const recoverDiver = expedition && !atlas && entry === 'save' &&
      (id === 'l_guide_inlet' || id === CAISSON_ROOM || id === SPILLWAY_ROOM || id === BASIN_ROOM || id === KITCHEN_ROOM || id === STAIRS_ROOM) && !this.has('swim');
    if (recoverDiver) id = this.save.room = this.save.saveId = 'l_cave';
    // A pre-release household address without the request cannot have an
    // open return. Restore the dry observation deck without inventing a quest.
    const recoverKitchen = expedition && !atlas && !this.rush && entry === 'save' &&
      id === KITCHEN_ROOM && !hasFloodedHome(this.save.flags);
    if (recoverKitchen) id = this.save.room = this.save.saveId = KITCHEN_GUIDE_ROOM;
    const recoverHomeStairs = expedition && !atlas && !this.rush && entry === 'save' &&
      id === STAIRS_ROOM && ((!hasFloodedHome(this.save.flags)) || (this.save.flags[STAIRS_GATE] ?? 0) <= 0);
    if (recoverHomeStairs)
      id = this.save.room = this.save.saveId = hasFloodedHome(this.save.flags) ? KITCHEN_ROOM : KITCHEN_GUIDE_ROOM;
    // An old cave checkpoint without the actual public opening would have
    // both of today's return passages shut. Reuse the safe Hall approach
    // and its existing legacy checks rather than inventing an opening.
    const flumeResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===FLUME_ROOM
      ?flumeCheckpoint(this.save,getRoom(id),getRoom(CLOUD_WHEEL_ROOM),getRoom(MILL_STORE_ROOM),
        getRoom(MILL_SLUICE_ROOM),getRoom('l_shore')):id;
    const recoverFlume=flumeResume!==id;
    if(recoverFlume)id=this.save.room=this.save.saveId=flumeResume;
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&(id===RIM_RIDGE_ROOM||id===RIM_RIDGE_END_ROOM||id===RIM_RIDGE_CACHE_ROOM)){
      const road=getRoom(RIM_RIDGE_ROOM),ribs=getRoom(AVALANCHE_RIBS_ROOM),rooted=ridgeArchive(this.save,road,ribs);
      if(id===RIM_RIDGE_CACHE_ROOM&&!ridgeCacheArchive(this.save,getRoom(RIM_RIDGE_CACHE_ROOM),road,rooted))id=this.save.room=this.save.saveId=rooted?RIM_RIDGE_ROOM:ridgeFallback(this.save,ribs);
      if(id===RIM_RIDGE_END_ROOM&&!ridgeEndArchive(this.save,getRoom(RIM_RIDGE_END_ROOM),road,rooted))id=this.save.room=this.save.saveId=rooted?RIM_RIDGE_ROOM:ridgeFallback(this.save,ribs);
      if(id===RIM_RIDGE_ROOM&&!rooted)id=this.save.room=this.save.saveId=ridgeFallback(this.save,ribs);
    }
    const brakeResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===BRAKE_ROOM
      ?dryingBrakeCheckpoint(this.save,getRoom(id),getRoom(AVALANCHE_RIBS_ROOM),getRoom(MILL_DRYING_ROOM),getRoom(MILL_DRIVE_ROOM)):id;
    const recoverDryingBrake=brakeResume!==id;
    if(recoverDryingBrake)id=this.save.room=this.save.saveId=brakeResume;
    const vaneResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===VANE_ROOM
      ?shepherdVaneCheckpoint(this.save,getRoom(id),getRoom(AVALANCHE_RIBS_ROOM)):id;
    const recoverShepherdVane=vaneResume!==id;
    if(recoverShepherdVane)id=this.save.room=this.save.saveId=vaneResume;
    const lowResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===LOW_ROOM
      ?nestLedgeCheckpoint(this.save,getRoom(id),{eagle:getRoom(EAGLE_NEST_ROOM),brake:getRoom(BRAKE_ROOM),
        vane:getRoom(VANE_ROOM),ribs:getRoom(AVALANCHE_RIBS_ROOM),drying:getRoom(MILL_DRYING_ROOM),drive:getRoom(MILL_DRIVE_ROOM)}):id;
    const recoverNestLedge=lowResume!==id;
    if(recoverNestLedge)id=this.save.room=this.save.saveId=lowResume;
    const lensResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===LENS_ROOM
      ?opticsShaftCheckpoint(this.save,getRoom(id),getRoom(OBSERVATORY_ROOM),getRoom(WIND_WHISTLE_ROOM)):id;
    const recoverOpticsShaft=lensResume!==id;
    if(recoverOpticsShaft)id=this.save.room=this.save.saveId=lensResume;
    const reedResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===REED_ROOM
      ?reedBundlesCheckpoint(this.save,getRoom(id),getRoom(POST_BASKET_ROOM)):id;
    const recoverReedBundles=reedResume!==id;
    if(recoverReedBundles)id=this.save.room=this.save.saveId=reedResume;
    const splitResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===SPLIT_ROOM
      ?splitShoreCheckpoint(this.save,getRoom(id),getRoom(REED_ROOM),getRoom(POST_BASKET_ROOM)):id;
    const recoverSplitShore=splitResume!==id;
    if(recoverSplitShore)id=this.save.room=this.save.saveId=splitResume;
    const nestResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===EMPTY_NEST_ROOM
      ?emptyNestCheckpoint(this.save,getRoom(id),getRoom(SPLIT_ROOM),getRoom(REED_ROOM),getRoom(POST_BASKET_ROOM)):id;
    const recoverEmptyNest=nestResume!==id;
    if(recoverEmptyNest)id=this.save.room=this.save.saveId=nestResume;
    const willowResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===WILLOW_ROOM
      ?willowCheckpoint(this.save,getRoom(id),{nest:getRoom(EMPTY_NEST_ROOM),oxbow:getRoom(TUGAI_OXBOW_ROOM),
        split:getRoom(SPLIT_ROOM),reed:getRoom(REED_ROOM),basket:getRoom(POST_BASKET_ROOM)}):id;
    const recoverWillow=willowResume!==id;
    if(recoverWillow)id=this.save.room=this.save.saveId=willowResume;
    const recoverDye=expedition&&!atlas&&!this.rush&&entry==='save'&&id===DYE_ROOM&&
      !dyeCheckpointReady(this.save,getRoom(id),getRoom(CLAY_ROOM),getRoom(GATE_INSIDE_ROOM));
    if(recoverDye)id=dyeFallback(this.save,getRoom(id),getRoom(CLAY_ROOM),getRoom(GATE_INSIDE_ROOM));
    const recoverAsh=expedition&&!atlas&&!this.rush&&entry==='save'&&id===ASH_ROOM&&
      !ashCheckpointReady(this.save,getRoom(id),getRoom(CLAY_ROOM));
    // Clay applies its own physical approach and old progress recovery next.
    if(recoverAsh)id=CLAY_ROOM;
    const clayArchive=expedition&&!atlas&&!this.rush&&entry==='save'&&id===CLAY_ROOM
      ?clayCheckpoint(this.save,getRoom(id),getRoom(FANN_SALT_LIFT_ROOM),getRoom(WEST_GATE_ROOM),getRoom(this.save.saveId))
      :undefined;
    const recoverClay=!!clayArchive&&clayArchive.id!==id;
    if(recoverClay)id=this.save.room=this.save.saveId=clayArchive.id;
    else if(recoverAsh||recoverDye)this.save.room=this.save.saveId=id;
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_RIVER_CACHE_ROOM){const root=riverCacheRootCheckpoint(this.save,getRoom);if(root!==id)id=this.save.room=this.save.saveId=root;}
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_RIVER_END_ROOM){const root=riverEndRootCheckpoint(this.save,getRoom);if(root!==id)id=this.save.room=this.save.saveId=root;}
    if(expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIM_RIVER_ROAD_ROOM){
      const root=moorCheckpoint(this.save,getRoom(TUGAI_MOOR_ROOM),getRoom(TUGAI_COTTON_ROOM),getRoom(TUGAI_NET_ROOM),getRoom(SPOOR_ROOM),getRoom(WAVES_ROOM),getRoom(WILLOW_ROOM),{nest:getRoom(EMPTY_NEST_ROOM),oxbow:getRoom(TUGAI_OXBOW_ROOM),split:getRoom(SPLIT_ROOM),reed:getRoom(REED_ROOM),basket:getRoom(POST_BASKET_ROOM)});
      if(!riverRoadArchive(this.save,getRoom(id),getRoom(TUGAI_MOOR_ROOM),root===TUGAI_MOOR_ROOM))id=this.save.room=this.save.saveId=root;
    }
    const moorResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===TUGAI_MOOR_ROOM
      ?moorCheckpoint(this.save,getRoom(id),getRoom(TUGAI_COTTON_ROOM),getRoom(TUGAI_NET_ROOM),getRoom(SPOOR_ROOM),getRoom(WAVES_ROOM),getRoom(WILLOW_ROOM),{nest:getRoom(EMPTY_NEST_ROOM),oxbow:getRoom(TUGAI_OXBOW_ROOM),
        split:getRoom(SPLIT_ROOM),reed:getRoom(REED_ROOM),basket:getRoom(POST_BASKET_ROOM)}):id;
    const recoverMoor=moorResume!==id;
    if(recoverMoor)id=this.save.room=this.save.saveId=moorResume;
    const cottonResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===TUGAI_COTTON_ROOM
      ?cottonCheckpoint(this.save,getRoom(id),getRoom(TUGAI_NET_ROOM),getRoom(SPOOR_ROOM),getRoom(WAVES_ROOM),getRoom(WILLOW_ROOM),{nest:getRoom(EMPTY_NEST_ROOM),oxbow:getRoom(TUGAI_OXBOW_ROOM),
        split:getRoom(SPLIT_ROOM),reed:getRoom(REED_ROOM),basket:getRoom(POST_BASKET_ROOM)}):id;
    const recoverCotton=cottonResume!==id;
    if(recoverCotton)id=this.save.room=this.save.saveId=cottonResume;
    const netResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===TUGAI_NET_ROOM
      ?netCheckpoint(this.save,getRoom(id),getRoom(SPOOR_ROOM),getRoom(WAVES_ROOM),getRoom(WILLOW_ROOM),{nest:getRoom(EMPTY_NEST_ROOM),oxbow:getRoom(TUGAI_OXBOW_ROOM),
        split:getRoom(SPLIT_ROOM),reed:getRoom(REED_ROOM),basket:getRoom(POST_BASKET_ROOM)}):id;
    const recoverNet=netResume!==id;
    if(recoverNet)id=this.save.room=this.save.saveId=netResume;
    const wavesResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===WAVES_ROOM
      ?wavesCheckpoint(this.save,getRoom(id),getRoom(SPOOR_ROOM),getRoom(WILLOW_ROOM),{nest:getRoom(EMPTY_NEST_ROOM),oxbow:getRoom(TUGAI_OXBOW_ROOM),
        split:getRoom(SPLIT_ROOM),reed:getRoom(REED_ROOM),basket:getRoom(POST_BASKET_ROOM)}):id;
    const recoverWaves=wavesResume!==id;
    if(recoverWaves)id=this.save.room=this.save.saveId=wavesResume;
    const spoorResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===SPOOR_ROOM
      ?spoorCheckpoint(this.save,getRoom(id),getRoom(WILLOW_ROOM),{nest:getRoom(EMPTY_NEST_ROOM),oxbow:getRoom(TUGAI_OXBOW_ROOM),
        split:getRoom(SPLIT_ROOM),reed:getRoom(REED_ROOM),basket:getRoom(POST_BASKET_ROOM)}):id;
    const recoverSpoor=spoorResume!==id;
    if(recoverSpoor)id=this.save.room=this.save.saveId=spoorResume;
    const spyResume=expedition&&!atlas&&!this.rush&&entry==='save'&&id===SPY_ROOM
      ?spyCheckpoint(this.save,getRoom(id),getRoom(BEACH_OVERLOOK_ROOM),getRoom(UPPER_PIER_ROOM)):id;
    const recoverSpy=spyResume!==id;
    if(recoverSpy)id=this.save.room=this.save.saveId=spyResume;
    const recoverRigger=expedition&&!atlas&&!this.rush&&entry==='save'&&id===RIGGER_ROOM&&
      !riggerCheckpointReady(this.save,getRoom(id),getRoom(UPPER_PIER_ROOM),getRoom(LAKE_THREADS_ROOM));
    if(recoverRigger)id=this.save.room=this.save.saveId=UPPER_PIER_ROOM;
    const recoverOiler=expedition&&!atlas&&!this.rush&&entry==='save'&&id===OILER_ROOM&&
      !oilerCheckpointReady(this.save,getRoom(id),getRoom(FANN_SALT_LIFT_ROOM));
    if(recoverOiler)id=this.save.room=this.save.saveId=FANN_SALT_LIFT_ROOM;
    const caveCheckpoint = expedition && !atlas && !this.rush && entry === 'save'
      ? id === CAVE_MOUTH_ROOM ? caveMouthCheckpoint(this.save.flags)
        : id === CRYSTAL_ROOM ? crystalCheckpoint(this.save.flags)
          : id === WING_SHRINE_ROOM ? wingCheckpoint(this.save.flags)
            : id === FANN_MAZE_ROOM ? mazeCheckpoint(this.save.flags)
              : id === UNDER_STAGE_ROOM ? underStageCheckpoint(this.save,getRoom(id),getRoom(UNDER_HALL_ROOM),getRoom(UNDER_DROP_ROOM),getRoom(FANN_ROOTS_ROOM))
              : id === UNDER_HALL_ROOM ? underHallCheckpoint(this.save,getRoom(id),getRoom(UNDER_DROP_ROOM),getRoom(FANN_ROOTS_ROOM))
              : id === UNDER_DROP_ROOM ? underDropCheckpoint(this.save,underDropSeamKey(getRoom(FANN_ROOTS_ROOM),getRoom(id)))
              : id === FANN_ROOTS_ROOM ? rootsCheckpoint(this.save.flags)
                : id === FANN_ASCENT_ROOM ? ascentCheckpoint(this.save.flags)
                  : id === FANN_GALLERY_ROOM ? galleryCheckpoint(this.save.flags)
                    : id === FANN_ECHO_ROOM ? echoCheckpoint(this.save.flags)
                      : id === FANN_WELL_ROOM ? wellCheckpoint(this.save.flags, this.save.bosses)
                        : id === FANN_DARK_ROOM ? darkCheckpoint(this.save.flags, this.save.bosses)
                          : id === FANN_BOLT_ROOM ? boltCheckpoint(this.save.flags, this.save.bosses)
                          : id === FANN_AIR_ROOM ? airCheckpoint(this.save.flags, this.save.bosses)
                          : id === FANN_DRAIN_ROOM ? drainCheckpoint(this.save.flags, this.save.bosses)
                            : id === FANN_SIPHON_ROOM ? siphonCheckpoint(this.save)
                              : id === FANN_PIPE_ROOM||id === FANN_TOOLS_ROOM||id === FANN_SUMP_ROOM||id === FANN_CHAIN_ROOM||id === FANN_WAVES_ROOM ? mineCheckpoint(this.save,id,getRoom,getRoom(this.save.saveId))
                              : id === FANN_BELLOWS_ROOM ? bellowsCheckpoint(this.save)
                                : id === FANN_BUCKET_ROOM ? bucketCheckpoint(this.save)
                                  : id === FANN_SALT_LIFT_ROOM ? saltLiftCheckpoint(this.save)
                                  : id === FANN_SCALE_ROOM ? scaleCheckpoint(this.save)
                                    : id === WATER_GAUGE_ROOM ? waterGaugeCheckpoint(this.save)
                                      : id === WATERLINE_ROCK_ROOM ? waterlineRockCheckpoint(this.save)
                                        : id === BROKEN_SPUR_ROOM ? (wheelAddresses[BROKEN_SPUR_ROOM]?id:brokenSpurCheckpoint(this.save))
                                          : id === LAKE_THREADS_ROOM ? (hornThreadsResume(this.save,hornRoom,hornNeighbors.threads)?id:threadsCheckpoint(this.save))
                                            : id === UPPER_PIER_ROOM ? upperPierCheckpoint(this.save)
                                              : id === ORDINARY_LADDER_ROOM ? ordinaryLadderCheckpoint(this.save)
                                                : id === BEACH_OVERLOOK_ROOM ? beachOverlookCheckpoint(this.save)
                                                  : id === CLOUD_WHEEL_ROOM ? (lakeHornWheelResume(this.save,lakeHornRoom,lakeHornNeighbors.wheel)?id:cloudWheelCheckpoint(this.save))
                                                    : id === MILL_ROOF_ROOM ? (linenRoofStand?id:millRoofCheckpoint(this.save))
                                                      : id === AVALANCHE_RIBS_ROOM ? avalancheRibsCheckpoint(this.save)
                                                        : id === STONE_SHELTER_ROOM ? stoneShelterCheckpoint(this.save)
                                                          : id === FABRIC_SAIL_ROOM ? fabricSailCheckpoint(this.save)
                                                            : id === WIND_WHISTLE_ROOM ? windWhistleCheckpoint(this.save)
                                                              : id === SNOW_BOWL_ROOM ? snowBowlCheckpoint(this.save)
                                                                : id === WATCH_REAR_ROOM ? watchRearCheckpoint(this.save)
                                                                  : id === TURN_PLATFORM_ROOM ? turnPlatformCheckpoint(this.save)
                                                                    : id === WATCH_BOARD_ROOM ? watchBoardCheckpoint(this.save)
                                                                      : id === ICE_GULLY_ROOM ? iceGullyCheckpoint(this.save)
                                                                        : id === WIND_LEDGE_ROOM ? windLedgeCheckpoint(this.save)
                                                                          : id === HOOK_SHRINE_ROOM ? hookShrineCheckpoint(this.save)
                                                                            : id === RELIEF_LEDGE_ROOM ? reliefLedgeCheckpoint(this.save)
                                                                              : id === RELIEF_WINCH_ROOM ? reliefWinchCheckpoint(this.save)
                                                                                : id === RETURN_VANE_ROOM ? returnVaneCheckpoint(this.save)
                                                                                    : id === WATCH_SADDLE_ROOM ? (returnVaneCheckpoint(this.save)===RETURN_VANE_ROOM||watchSaddleReturnReady(this.save)?id:returnVaneCheckpoint(this.save))
                                                                                  : id === RELIEF_SHELTER_ROOM ? reliefShelterCheckpoint(this.save)
                                                                                    : id === PAMIR_CHASM_ROOM ? pamirChasmCheckpoint(this.save)
                                                                                      : id === PAMIR_PEAK_ROOM ? pamirPeakCheckpoint(this.save)
                                                                                        : id === OBSERVATORY_ROOM ? observatoryCheckpoint(this.save)
                                                                                          : id === OBSERVATORY_EAVES_ROOM ? observatoryEavesCheckpoint(this.save)
                                                                                            : id === OBSERVATORY_SHUTTER_ROOM ? observatoryShutterCheckpoint(this.save)
                                                                                              : id === OBSERVATORY_BEACON_ROOM ? observatoryBeaconCheckpoint(this.save)
                                                                                            : id === PAMIR_SCREE_ROOM ? pamirScreeCheckpoint(this.save)
                                                                                              : id === POST_BASKET_ROOM ? postBasketCheckpoint(this.save)
                                                                                                : id === SURVEY_LOOKOUT_ROOM ? surveyLookoutCheckpoint(this.save,!!getRoom(TUGAI_CAMP_ROOM))
                                                                                                  : id === TUGAI_CAMP_ROOM ? tugaiCampCheckpoint(this.save)
                                                                                                    : id === REED_SEA_ROOM ? reedSeaCheckpoint(this.save)
                                                                                                      : id === TUGAI_POPLARS_ROOM ? (reedSeaCheckpoint(this.save)===REED_SEA_ROOM?id:reedSeaCheckpoint(this.save))
                                                                                                      : id === TUGAI_SWAMP_ROOM ? (tugaiCampCheckpoint(this.save)===TUGAI_CAMP_ROOM||reedSeaCheckpoint(this.save)===REED_SEA_ROOM?id:tugaiCampCheckpoint(this.save))
                                                                                                          : id === SURVEY_FORK_ROOM ? (surveyForkHasObservations(this.save)||(this.save.flags[TUGAI_SURVEY.route]??0)>0?id:tugaiCampCheckpoint(this.save))
                                                                                                          : id === TUGAI_DEN_ROOM ? (tugaiBoarWon(this.save)||reedSeaCheckpoint(this.save)===REED_SEA_ROOM?id:reedSeaCheckpoint(this.save))
                                                                                                            : id === TUGAI_OXBOW_ROOM ? (reedSeaCheckpoint(this.save)===REED_SEA_ROOM?id:reedSeaCheckpoint(this.save))
                                                                                                            : id === TUGAI_HEART_ROOM ? (tugaiAlbastyWon(this.save)||reedSeaCheckpoint(this.save)===REED_SEA_ROOM?id:reedSeaCheckpoint(this.save))
                                                                                                              : id === ASHT_FOLD_ROOM ? ashtFoldCheckpoint(this.save)
                                                                                                              : id === ASHT_ORCHARD_ROOM ? ashtOrchardCheckpoint(this.save)
                                                                                                              : id === ASHT_SALT_ROOM ? ashtSaltCheckpoint(this.save)
                                                                                                              : id === ASHT_PASTURE_ROOM ? ashtPastureCheckpoint(this.save)
                                                                                                              : id === ASHT_TRAIL_ROOM ? ashtTrailCheckpoint(this.save)
                                                                                                              : id === TUGAI_EDGE_ROOM ? tugaiEdgeCheckpoint(this.save) : id
      : id;
    const recoverCaveMouth = id !== caveCheckpoint;
    if (recoverCaveMouth) id = this.save.room = this.save.saveId = caveCheckpoint;
    // A direct archived trail checkpoint may predate the corresponding
    // proof. Recover at its preceding dry landmark without inventing progress.
    const sillDestination=expedition&&!atlas&&!this.rush&&entry==='save'&&id===SILL_ROOM
      ?sillCheckpoint(this.save,getRoom(id),getRoom(SHARIF_ARCH_ROOM),getRoom(FANN_GALLERY_ROOM),getRoom(RESONANCE_LIFT_ROOM)):id;
    const recoverSill=sillDestination!==id;
    if(recoverSill)id=this.save.room=this.save.saveId=sillDestination;
    const recoverSharifShop=expedition&&!atlas&&!this.rush&&entry==='save'&&id===SHARIF_SHOP_ROOM&&
      !sharifShopCheckpointReady(this.save,getRoom(id),getRoom(SHARIF_ARCH_ROOM));
    if(recoverSharifShop){
      // A known earlier tea save remains eligible even if an unsupported import put the current address in the shop.
      const prior=this.save.saveId===SHARIF_ARCH_ROOM?{...this.save,room:SHARIF_ARCH_ROOM}:this.save;
      id=this.save.room=this.save.saveId=sharifArchCheckpointReady(prior,getRoom(SHARIF_ARCH_ROOM),getRoom(RESONANCE_LIFT_ROOM))
        ?SHARIF_ARCH_ROOM:RESONANCE_LIFT_ROOM;
    }
    const recoverSharifArch=expedition&&!atlas&&!this.rush&&entry==='save'&&id===SHARIF_ARCH_ROOM&&
      !sharifArchCheckpointReady(this.save,getRoom(id),getRoom(RESONANCE_LIFT_ROOM));
    if(recoverSharifArch)id=this.save.room=this.save.saveId=RESONANCE_LIFT_ROOM;
    const recoverResonanceLift=expedition&&!atlas&&!this.rush&&entry==='save'&&id===RESONANCE_LIFT_ROOM&&
      !resonanceLiftCheckpointReady(this.save,getRoom(id),getRoom(TRAIL_MIRROR_ROOM));
    if(recoverResonanceLift)id=this.save.room=this.save.saveId=TRAIL_MIRROR_ROOM;
    const hasTrailScheme=(this.save.flags[FANN_TRAIL.quest]??0)>0;
    const hasTrailChalk=(this.save.flags[FANN_TRAIL.chalk]??0)>0;
    const staleRope=expedition&&!atlas&&!this.rush&&entry==='save'&&id===TRAIL_ROPE_ROOM&&
      (!hasTrailScheme||[FANN_TRAIL.aligned,FANN_TRAIL.rope].every(key=>(this.save.flags[key]??0)<=0));
    const hasTrailRim=(this.save.flags[FANN_TRAIL.rim]??0)>0;
    const recoverRopeToMirror=staleRope&&hasTrailScheme&&hasTrailChalk&&hasTrailRim;
    const recoverMirror=expedition&&!atlas&&!this.rush&&entry==='save'&&(id===TRAIL_MIRROR_ROOM||staleRope)&&
      (!hasTrailScheme||!hasTrailChalk||!hasTrailRim);
    const recoverMirrorToFault=recoverMirror&&hasTrailScheme&&hasTrailChalk;
    const recoverFault=expedition&&!atlas&&!this.rush&&entry==='save'&&(id===TRAIL_FAULT_ROOM||recoverMirror)&&
      (!hasTrailScheme||!hasTrailChalk);
    const recoverFaultToMarks=recoverFault&&hasTrailScheme;
    const recoverTrailMarks=expedition&&!atlas&&!this.rush&&entry==='save'&&
      (id===TRAIL_MARKS_ROOM||recoverFault)&&!hasTrailScheme;
    if(recoverRopeToMirror)id=this.save.room=this.save.saveId=TRAIL_MIRROR_ROOM;
    if(recoverMirrorToFault)id=this.save.room=this.save.saveId=TRAIL_FAULT_ROOM;
    if(recoverFaultToMarks)id=this.save.room=this.save.saveId=TRAIL_MARKS_ROOM;
    if(recoverTrailMarks)id=this.save.room=this.save.saveId=BAT_HALL;
    // Imported workshop addresses may predate the request or either way out
    // of Daylight. Let the existing Panjakent recovery choose the safe shore.
    const recoverMeasurePivot=expedition&&!atlas&&!this.rush&&entry==='save'&&
      id===MEASURE_PIVOT&&[MEASURE.quest,MEASURE.left,MEASURE.right].some(key=>(this.save.flags[key]??0)<=0);
    if(recoverMeasurePivot)id=this.save.room=this.save.saveId=MEASURE_WORKSHOP_ROOM;
    const recoverMeasureWorkshop=expedition&&!atlas&&!this.rush&&entry==='save'&&
      id===MEASURE_WORKSHOP_ROOM&&((this.save.flags[MEASURE.quest]??0)<=0||
        ((this.save.flags[SOGD_RAIL]??0)<=0&&(this.save.flags[SOGD_SHUTTERS]??0)<=0));
    if(recoverMeasureWorkshop)id=this.save.room=this.save.saveId=SOGD_DAYLIGHT;
    // An imported Panjakent room address can predate the witnessed shutters.
    // Recover at the safe approach without inventing a victory or testimony.
    const hallSave = expedition && !atlas && !this.rush && entry === 'save' &&
      (id === 'r_hall1' || id === 'r_shrine' || id === 'r_court' || id === 'r_temple' || id === SOGD_RAIL || id === SOGD_DAYLIGHT || id === SOGD_MARKET || id === CRYPT.room || id === BRONZE_ROOM || id === RUIN_DROP_ROOM || id === EDICT_ROOM || id === CLOTH_ROOM || id === WEST_GATE_ROOM || id === GATE_INSIDE_ROOM || id === CISTERN_ROOM || id === NAMES_ROOM);
    const hallApproach = hallSave && this.has('swim') &&
      ((this.save.flags['boss:nahang'] ?? 0) > 0 || this.save.bosses.includes('nahang'));
    const recoverHall = hallSave && (!hallApproach || (this.save.flags[THRESHOLD.witnessed] ?? 0) <= 0);
    if (recoverHall) id = this.save.room = this.save.saveId = hallApproach ? 'r_threshold_yard' : 'l_cave';
    // Restored Rail rooms cannot trap imported slots behind a lamp they never lit.
    const recoverRail = hallSave && (id === SOGD_RAIL || id === SOGD_DAYLIGHT) && !templeLampSolved(this.save);
    if (recoverRail) id = this.save.room = this.save.saveId = 'r_temple';
    const recoverDaylight = hallSave && id === SOGD_DAYLIGHT && (this.save.flags[SOGD_RAIL] ?? 0) <= 0;
    if (recoverDaylight) id = this.save.room = this.save.saveId = SOGD_RAIL;
    // Old Hall addresses cannot strand a player on the wrong side of today's
    // two independent gates. The West approach itself needs no actual gift.
    const recoverBronze = hallSave && id === BRONZE_ROOM && !bronzeWestReady(this.save.flags);
    if (recoverBronze) id = this.save.room = this.save.saveId = CRYPT.room;
    const afterBronze = hallSave && (id === RUIN_DROP_ROOM || id === EDICT_ROOM || id === CLOTH_ROOM || id === WEST_GATE_ROOM || id === GATE_INSIDE_ROOM || id === CISTERN_ROOM || id === NAMES_ROOM)
      ? postBronzeCheckpoint(id, this.save.flags, this.save.bosses) : id;
    const recoverAfterBronze = id !== afterBronze;
    if (recoverAfterBronze) id = this.save.room = this.save.saveId = afterBronze;
    const restoreCrypt = expedition && !atlas && !this.rush && id === CRYPT.room &&
      !cryptLampsSolved(this.save.flags) && cryptLampCount(this.save.flags) === CRYPT.keys.length;
    if (restoreCrypt) {
      this.save.flags[CRYPT.count] = CRYPT.keys.length;
      this.save.flags[CRYPT.open] = 1;
    }
    const def = getRoom(id);
    if (!def) throw new Error('Нет комнаты ' + id);
    // A transferred slot can have all three original bowl records but omit
    // the derived total. Never reconstruct it from the old counter alone.
    const restoreHisorHall = expedition && !atlas && !this.rush && isAuthoredHisorHall(def) &&
      (this.save.flags[HISOR_HALL_OPEN] ?? 0) <= 0 && hisorHallLampCount(this.save.flags) === HISOR_HALL_LAMPS.length;
    if (restoreHisorHall) {
      this.save.flags[HISOR_HALL_COUNT] = HISOR_HALL_LAMPS.length;
      this.save.flags[HISOR_HALL_OPEN] = 1;
    }
    if (expedition) this.toast = null;
    const prevZone = this.def?.zone;
    this.def = def;
    this.room = parseRoom(def);
    this.adjacent = expedition && (!atlas || def.footprint?.some(row => row.includes('0')))
      ? new AdjacentCells(def, !atlas, !atlas && !this.rush, next=>{
        if(atlas||this.rush)return true;
        if(tugaiCityPair(def,next))return tugaiCityLinked(def,next)&&tugaiCityReturnAllowed(this.save);
        if(kilnCachePair(def,next))return kilnCacheDiscovered(this.save)&&kilnCacheTraversal(def,next,this.save);
        if(kilnEndPair(def,next))return kilnEndTraversal(def,next,this.save);
        if(shiftCachePair(def,next))return shiftCacheDiscovered(this.save)&&shiftCacheTraversal(def,next,this.save,this.shiftCacheSeam?.gateReady);
        if(shiftEndPair(def,next))return shiftEndTraversal(def,next,this.save);
        if(shiftRoadPair(def,next))return shiftRoadTraversal(def,next,this.save);
        if(kilnRoadPair(def,next))return kilnRoadTraversal(def,next,this.save);
        if(mirrorCachePair(def,next))return mirrorCacheDiscovered(this.save)&&mirrorCacheTraversal(def,next,this.save);
        if(mirrorEndPair(def,next))return mirrorEndTraversal(def,next,this.save);
        if(riverCachePair(def,next))return riverCacheDiscovered(this.save)&&riverCacheTraversal(def,next,this.save,this.riverCacheSeam?.gateReady);
        if(riverEndPair(def,next))return riverEndTraversal(def,next,this.save);
        if(cloudCachePair(def,next))return cloudCacheDiscovered(this.save)&&cloudCacheTraversal(def,next,this.save,this.cloudCacheSeam?.gateReady);
        if(echoCachePair(def,next))return echoCacheDiscovered(this.save)&&echoCacheTraversal(def,next,this.save,this.echoCacheSeam?.gateReady);
        if(echoEndPair(def,next))return echoEndTraversal(def,next,this.save,this.echoEndPreviewApproach);
        if(neonCachePair(def,next))return neonCacheDiscovered(this.save)&&neonCacheTraversal(def,next,this.save,this.neonCacheSeam?.gateReady);
        if(neonEndPair(def,next))return neonEndTraversal(def,next,this.save,this.neonEndPreviewApproach);
        if(neonRoadPair(def,next))return neonRoadTraversal(def,next,this.save);
        if(echoRoadPair(def,next))return echoRoadTraversal(def,next,this.save);
        if(cloudEndPair(def,next))return cloudEndTraversal(def,next,this.save);
        if(cloudRoadPair(def,next))return cloudRoadTraversal(def,next,this.save);
        if(riverRoadPair(def,next))return riverRoadTraversal(def,next,this.save);
        if(mirrorRoadPair(def,next))return mirrorRoadTraversal(def,next,this.save);
        if(ridgeCachePair(def,next))return ridgeCacheDiscovered(this.save)&&ridgeCacheTraversal(def,next,this.save,this.ridgeCacheSeam?.gateReady);
        if(ridgeEndPair(def,next))return ridgeEndTraversal(def,next,this.save);
        if(ridgePair(def,next))return ridgeTraversal(def,next,this.save);
        const paperBranch=paperPair(def,next);
        if(paperBranch)return paperAllows(paperBranch,this.save)&&paperLinked(def.id===FANN_PAPER_ROOM?def:next,def.id===FANN_PAPER_ROOM?next:def,paperBranch);
        const whisperBranch=whisperPair(def,next);
        if(whisperBranch)return whisperAllows(whisperBranch,this.save)&&whisperLinked(def.id===TUGAI_WHISPER_ROOM?def:next,def.id===TUGAI_WHISPER_ROOM?next:def,whisperBranch);
        const mailbagBranch=mailbagPair(def,next);
        if(mailbagBranch)return mailbagAllows(mailbagBranch,this.save)&&mailbagLinked(def.id===PAMIR_MAILBAG_ROOM?def:next,def.id===PAMIR_MAILBAG_ROOM?next:def,mailbagBranch);
        const copperBranch=copperPair(def,next);
        if(copperBranch)return copperAllows(copperBranch,this.save)&&copperLinked(def.id===PAMIR_COPPER_ROOM?def:next,def.id===PAMIR_COPPER_ROOM?next:def,copperBranch);
        const negativeBranch=negativePair(def,next);
        if(negativeBranch)return negativeAllows(negativeBranch,this.save)&&negativeLinked(def.id===UNDER_NEGATIVE_ROOM?def:next,def.id===UNDER_NEGATIVE_ROOM?next:def,negativeBranch);
        const glassBranch=glassPair(def,next);
        if(glassBranch)return glassAllows(glassBranch,this.save)&&glassLinked(def.id===FANN_GLASS_ROOM?def:next,def.id===FANN_GLASS_ROOM?next:def,glassBranch);
        const coinBranch=coinPair(def,next);
        if(coinBranch)return coinAllows(coinBranch,this.save)&&coinLinked(def.id===RUINS_COIN_ROOM?def:next,def.id===RUINS_COIN_ROOM?next:def,coinBranch);
        const palmBranch=palmPair(def,next);
        if(palmBranch)return palmAllows(palmBranch,this.save)&&palmLinked(def.id===RUINS_PALM_ROOM?def:next,def.id===RUINS_PALM_ROOM?next:def,palmBranch);
        const closetBranch=closetPair(def,next);
        if(closetBranch)return closetAllows(closetBranch,this.save)&&closetLinked(def.id===ASHT_CLOSET_ROOM?def:next,def.id===ASHT_CLOSET_ROOM?next:def,closetBranch);
        const linenBranch=linenPair(def,next);
        if(linenBranch)return linenAllows(linenBranch,this.save)&&linenLinked(def.id===VARZOB_LINEN_ROOM?def:next,def.id===VARZOB_LINEN_ROOM?next:def,linenBranch);
        const ropeBranch=ropeTrailPair(def,next);
        if(ropeBranch)return ropeTrailAllows(this.save)&&ropeTrailLinked(def.id===PAMIR_ROPE_ROOM?def:next,def.id===PAMIR_ROPE_ROOM?next:def,ropeBranch);
        if(courtCachePair(def,next))return courtCacheDiscovered(this.save)&&courtCacheTraversal(def,next,this.save,this.courtCacheSeam?.gateReady);
        if(courtEndPair(def,next))return courtEndTraversal(def,next,this.save);
        if(courtRoadPair(def,next))return courtRoadTraversal(def,next,this.save);
        if(windCachePair(def,next))return windCacheDiscovered(this.save)&&windCacheTraversal(def,next,this.save,this.windCacheSeam?.gateReady);
        if(windEndPair(def,next))return windEndTraversal(def,next,this.save);
        if(windRoadPair(def,next))return windRoadTraversal(def,next,this.save);
        if(trackTenPair(def,next))return trackAllows(this.save)&&trackTenLinked(def.id===PAMIR_TRACK09_ROOM?def:next,def.id===PAMIR_TRACK10_ROOM?def:next);
        if(trackNinePair(def,next))return trackAllows(this.save)&&trackNineLinked(def.id===PAMIR_TRACK08_ROOM?def:next,def.id===PAMIR_TRACK09_ROOM?def:next);
        if(trackEightPair(def,next))return trackAllows(this.save)&&trackEightLinked(def.id===PAMIR_TRACK07_ROOM?def:next,def.id===PAMIR_TRACK08_ROOM?def:next);
        if(trackSevenPair(def,next))return trackAllows(this.save)&&trackSevenLinked(def.id===PAMIR_TRACK06_ROOM?def:next,def.id===PAMIR_TRACK07_ROOM?def:next);
        if(trackSixPair(def,next))return trackAllows(this.save)&&trackSixLinked(def.id===PAMIR_TRACK05_ROOM?def:next,def.id===PAMIR_TRACK06_ROOM?def:next);
        if(trackFivePair(def,next))return trackAllows(this.save)&&trackFiveLinked(def.id===PAMIR_TRACK04_ROOM?def:next,def.id===PAMIR_TRACK05_ROOM?def:next);
        if(trackFourPair(def,next))return trackAllows(this.save)&&trackFourLinked(def.id===PAMIR_TRACK03_ROOM?def:next,def.id===PAMIR_TRACK04_ROOM?def:next);
        if(trackThreePair(def,next))return trackAllows(this.save)&&trackThreeLinked(def.id===PAMIR_TRACK02_ROOM?def:next,def.id===PAMIR_TRACK03_ROOM?def:next);
        if(trackTwoPair(def,next))return trackAllows(this.save)&&trackTwoLinked(def.id===PAMIR_TRACK_ROOM?def:next,def.id===PAMIR_TRACK02_ROOM?def:next);
        if(trackPair(def,next))return trackAllows(this.save)&&trackLinked(def.id===WATCH_REAR_ROOM?def:next,def.id===PAMIR_TRACK_ROOM?def:next);
        const ashtWheel=ashtWheelPair(def,next);
        if(ashtWheel)return wheelAllows(this.save)&&ashtWheelLinked(def.id===ASHT_WHEEL_ROOM?def:next,def.id===ASHT_WHEEL_ROOM?next:def,ashtWheel);
        if(moorPair(def,next))return moorAllows(this.save)&&
          (moorLinked(def.id===TUGAI_MOOR_ROOM?def:next,def.id===TUGAI_MOOR_ROOM?next:def,'free')||
            moorLinked(def.id===TUGAI_MOOR_ROOM?def:next,def.id===TUGAI_MOOR_ROOM?next:def,'fare'));
        if(cottonPair(def,next))return cottonAllows(this.save)&&cottonLinked(def.id===TUGAI_COTTON_ROOM?def:next,def.id===TUGAI_COTTON_ROOM?next:def);
        const netBranch=netPair(def,next);
        if(netBranch)return netAllows(this.save,netBranch)&&netLinked(def.id===TUGAI_NET_ROOM?def:next,def.id===TUGAI_NET_ROOM?next:def,netBranch);
        const doorBranch=lakeDoorPair(def,next);
        if(doorBranch)return lakeDoorAllows(this.save)&&lakeDoorLinked(def.id===LAKE_DOOR_ROOM?def:next,def.id===LAKE_DOOR_ROOM?next:def,doorBranch);
        const fannWaveBranch=fannWavesPair(def,next);
        if(fannWaveBranch)return fannWavesLinked(def.id===FANN_WAVES_ROOM?def:next,def.id===FANN_WAVES_ROOM?next:def,fannWaveBranch);
        if(chainPair(def,next))return chainLinked(def.id===FANN_CHAIN_ROOM?def:next,def.id===FANN_CHAIN_ROOM?next:def);
        const pipeBranch=pipePair(def,next);
        if(pipeBranch)return pipeAllows(this.save)&&pipeLinked(def.id===FANN_PIPE_ROOM?def:next,def.id===FANN_PIPE_ROOM?next:def,pipeBranch);
        if(toolsPair(def,next))return toolsAllows(this.save)&&toolsLinked(def.id===FANN_TOOLS_ROOM?def:next,def.id===FANN_TOOLS_ROOM?next:def);
        if(sumpPair(def,next))return sumpAllows(this.save)&&sumpLinked(def.id===FANN_SUMP_ROOM?def:next,def.id===FANN_SUMP_ROOM?next:def);
        const lampBranch=underLampPair(def,next);
        if(lampBranch)return underLampAllows(this.save)&&underLampLinked(def.id===UNDER_LAMP_ROOM?def:next,def.id===UNDER_LAMP_ROOM?next:def,lampBranch);
        const cutBranch=underCutPair(def,next);
        if(cutBranch)return underCutAllows(this.save)&&underCutLinked(def.id===UNDER_CUT_ROOM?def:next,def.id===UNDER_CUT_ROOM?next:def,cutBranch);
        if(underWavesPair(def,next))return underWavesAllows(this.save)&&underWavesLinked(def.id===RETAKE_ROOM?def:next,def.id===UNDER_WAVES_ROOM?def:next);
        const retakeBranch=retakePair(def,next);
        if(retakeBranch)return retakeAllows(retakeBranch,this.save)&&retakeLinked(def.id===RETAKE_ROOM?def:next,def.id===RETAKE_ROOM?next:def,retakeBranch);
        if(chalkPair(def,next))return chalkAllows(this.save)&&chalkLinked(def.id===FRAME_ROOM?def:next,def.id===FRAME_ROOM?next:def);
        if(framePair(def,next))return frameAllows(this.save)&&frameLinked(def.id===UNDER_HALL_ROOM?def:next,def.id===UNDER_HALL_ROOM?next:def);
        const chime=lakeChimePair(def,next);
        if(chime)return lakeChimeAllows(this.save)&&lakeChimeLinked(def.id===LAKE_CHIME_ROOM?def:next,def.id===LAKE_CHIME_ROOM?next:def,chime);
        const lakeBranch=lakeHornPair(def,next);
        if(lakeBranch)return lakeHornAllows(this.save)&&lakeHornLinked(def.id===LAKE_HORN_ROOM?def:next,def.id===LAKE_HORN_ROOM?next:def,lakeBranch);
        if(birdPair(def,next))return birdAllows(this.save)&&birdLinked(
          def.id===UPPER_PIER_ROOM?def:next,def.id===UPPER_PIER_ROOM?next:def);
        if(teaPair(def,next))return teaAllows(this.save)&&teaLinked(
          def.id===HORN_ROOM?def:next,def.id===HORN_ROOM?next:def);
        const hornBranch=hornPair(def,next);
        if(hornBranch)return hornAllows(hornBranch,this.save)&&hornLinked(def.id===HORN_ROOM?def:next,def.id===HORN_ROOM?next:def,hornBranch);
        if(cloudPasturePair(def,next))return cloudPastureAllows(this.save)&&cloudPastureLinked(
          def.id===SHEARS_ROOM?def:next,def.id===SHEARS_ROOM?next:def);
        if(shearsPair(def,next))return shearsAllows(this.save)&&shearsLinked(
          def.id===SATCHEL_ROOM?def:next,def.id===SATCHEL_ROOM?next:def);
        if(satchelPair(def,next))return satchelAllows(this.save)&&satchelLinked(
          def.id===STEP_ROOM?def:next,def.id===STEP_ROOM?next:def);
        const saltStep=saltStepPair(def,next);
        if(saltStep){
          const leaving=def.id===STEP_ROOM;
          return saltStepAllows(saltStep,this.save)&&saltStepLinked(leaving?def:next,leaving?next:def,saltStep);
        }
        const branch=woolPair(def,next);
        if(!branch)return true;
        const leaving=def.id===WOOL_ROOM;
        return woolAllows(branch,this.save)&&woolLinked(leaving?def:next,leaving?next:def,branch);
      })
      : undefined;
    this.map = this.room.map;
    const back = this.shapeTerrain(def, this.room);
    this.planDoorways();
    this.zone = ZONES[def.zone];
    sound.env(def.zone, this.zone.material, !!def.indoor);
    const wetSpikeVisuals = expedition && !atlas && !this.rush && hasExpeditionSubmergedSpikes(def);
    this.scenery = this.planScene(back);
    this.layers = bakeCached(def, this.map, back, rockSeed(def), this.scenery,!!this.rush);
    // В помещении дальний фон закрыт стенами; его запечка и удержание здесь не нужны.
    this.bg = def.indoor ? null : getBackground(def.zone);
    // Подготовка соседней зоны могла вытеснить запись из кеша, но активный слой ещё у сцены.
    if (this.atmos?.zid !== def.zone || this.atmos.k !== bakeScale()) this.atmos = getAtmos(def.zone);
    const wetColor=expedition&&!atlas&&!this.rush
      ? isAuthoredWaves(def)?WAVES_POOL_COLOR:isAuthoredWillow(def)?WILLOW_WATER:isAuthoredTugaiPoplars(def)?POPLAR_MUD_COLOR:isAuthoredTugaiSwamp(def)?SWAMP_WATER:isAuthoredTugaiOxbow(def)?OXBOW_WATER:isAuthoredTugaiHeart(def)?HEART_WATER:this.zone.water
      : this.zone.water;
    this.liquids = new Liquids(this.map, wetColor, wetSpikeVisuals);
    this.moteColor = mix(this.zone.accent, '#ffffff', 0.5);
    this.measureRoom();
    this.ents = [];
    this.storyHints = [];
    this.corpses = [];
    this.attack = null;
    this.bossActive = null;
    this.bossIntro = null;
    this.lockedDoors = false;
    this.parts.clear();
    this.roomTime = 0;
    this.fakeAlpha = 1;
    this.songSung = false;
    const restCamp=expedition&&!atlas&&!this.rush&&isAuthoredRestCamp(def);
    for (const e of this.room.ents) {
      // Preserve the old arrival/relocation thresholds on the actual camp deck.
      if(e.type==='npc'){
        if(restCamp&&e.id==='bolo')continue; // her single source is the original mover
        if(restCamp&&e.id==='alpinist'){
          if(pamirLeopardWon(this.save))continue;
        }else if(npcPlace(this.save,String(e.id)))continue;
      }
      const ent = spawnEntity(e, this);
      if (ent instanceof HintZone && ent.afterBoss) {
        if (!this.rush) this.storyHints.push(ent);
        continue;
      }
      if (ent) {
        this.toughen(ent);
        this.ents.push(ent);
      }
    }
    // A missing, malformed or duplicate optional shaft actor may not silently
    // remove its already-carved upper barrier. Ordinary room/editor actors
    // outside the reserved face keep their existing paths.
    ensureMineCounterweightGate(this);
    if(expedition&&!atlas&&!this.rush&&isAuthoredMillDrying(def)&&linenLinked(getRoom(VARZOB_LINEN_ROOM),def,'drying'))this.ents.push(new VarzobLinenSheetCue());
    for (const who of MOVERS) {
      if(restCamp&&who==='bolo'){
        if(darkWon(this.save.flags,this.save.bosses))
          this.ents.push(new Npc(this,CAMP_REST.bolo.x,CAMP_REST.bolo.y,who));
        continue;
      }
      const at = npcPlace(this.save, who);
      if(at&&at.room===id){
        const authoredMover=expedition&&!atlas&&!this.rush;
        const madina=authoredMover&&who==='alpinist'&&isAuthoredObservatory(def);
        if(madina&&!pamirLeopardWon(this.save))continue;
        const spot=madina?OBSERVATORY_MADINA
          :authoredMover&&who==='spelunker'&&isAuthoredVadimSomon(def)?VADIM_SOMON
          :authoredMover&&who==='baliqchi'&&isAuthoredExpeditionPier(def)?{x:80,y:10}:at;
        this.ents.push(new Npc(this,spot.x,spot.y,who));
      }
    }
    // The rebuilt lift, Arch and shop stage their own physical props. The other
    // Workshop scenes, including the Classic room with this ID, stay native.
    if (SHARIF.some((r) => r.id === id)&&!(expedition&&!atlas&&!this.rush&&
      (isAuthoredResonanceLift(def)||isAuthoredSharifArch(def)||isAuthoredSharifShop(def)||isAuthoredSill(def))))
      this.ents.push(new Workshop(!this.save.visited.includes(id)));
    this.ents.push(...ngExtras(this));
    // The earned letter is a live mark on the existing slate. No entity
    // or static decoration is introduced in an ordinary, unearned Hall.
    if(expedition&&!atlas&&!this.rush&&underLampLetterEarned(this.save)&&UnderLampLetter.mounted(this))
      this.ents.push(new UnderLampLetter());
    // The authored gauge has no random foreground crystals or breakable loot:
    // these could light the concealed vault or yield coins at its shut grille.
    if(!(expedition&&!atlas&&!this.rush&&(isAuthoredFannSump(def)||isAuthoredAshtWheel(def)||isAuthoredTugaiMoor(def)||isAuthoredRimRiverRoad(def)||isAuthoredRimRiverEnd(def)||isAuthoredRimCloudEnd(def)||isAuthoredRimNeonCache(def)&&neonCacheLinked(def,getRoom(RIM_NEON_ROAD_ROOM))||isAuthoredRimNeonEnd(def)&&neonEndLinked(def,getRoom(RIM_NEON_ROAD_ROOM))||isAuthoredRimNeonRoad(def)&&neonRoadLinked(def,getRoom('c_last_call'))||isAuthoredRimEchoRoad(def)||isAuthoredRimEchoEnd(def)||isAuthoredRimEchoCache(def)&&echoCacheLinked(def,getRoom(RIM_ECHO_ROAD_ROOM))||isAuthoredRimCloudCache(def)&&cloudCacheLinked(def,getRoom(RIM_CLOUD_ROAD_ROOM))||isAuthoredTugaiCotton(def)||isAuthoredTugaiNet(def)||isAuthoredLakeDoor(def)||isAuthoredFannWaves(def)||isAuthoredUnderLamp(def)||isAuthoredUnderCut(def)||isAuthoredUnderWaves(def)||isAuthoredRimShiftCache(def)||isAuthoredRimShiftEnd(def)||isAuthoredRimShiftRoad(def)||isAuthoredRimKilnCache(def)||isAuthoredRimKilnEnd(def)||isAuthoredRimKilnRoad(def)||isAuthoredRimMirrorCache(def)||isAuthoredRimMirrorEnd(def)||isAuthoredRimMirrorRoad(def)||isAuthoredRimRidgeCache(def)||isAuthoredRimRidgeEnd(def)||isAuthoredRimRidge(def)||isAuthoredSill(def)||isAuthoredOiler(def)||isAuthoredRigger(def)||isAuthoredSpy(def)||isAuthoredVault(def)||isAuthoredRest(def)||isAuthoredKiln(def)||isAuthoredWool(def)||isAuthoredSaltStep(def)||isAuthoredSatchel(def)||isAuthoredShears(def)||isAuthoredCloudPasture(def)||isAuthoredHorn(def)||isAuthoredTea(def))))this.ents.push(...placeProps(this));
    const authoredPeak = expedition && !atlas && !this.rush && isAuthoredPamirPeak(def);
    const roomBossWon = def.boss && (expedition&&!atlas&&!this.rush&&isAuthoredHisorThrone(def)?hisorShadowWon(this.save):authoredPeak ? pamirLeopardWon(this.save)
      : expedition&&!atlas&&!this.rush&&isAuthoredUnderStage(def)?underStageWon(this.save)
      : expedition&&!atlas&&!this.rush&&isAuthoredAshtFold(def)?ashtFoldKhurshedWon(this.save)
      : expedition && !atlas && !this.rush && isAuthoredFannDark(def)
        ? darkWon(this.save.flags,this.save.bosses) : this.save.flags['boss:' + def.boss]);
    // вертикальные проходы в соседние комнаты помечены шевронами: дыра в полу — дорога, а не пропасть
    if (!def.boss || roomBossWon || authoredPeak)
      for (const dr of roomInfos().get(id)?.doors ?? []) {
        if (dr.side !== 'u' && dr.side !== 'd') continue;
        if (authoredPeak && !roomBossWon && dr.to !== PAMIR_CHASM_ROOM) continue;
        const other=getRoom(dr.to);
        if (other?.secret && !this.save.visited.includes(dr.to)) continue;
        const edgeY = dr.edge === undefined ? undefined : dr.edge * ROOM_PX_H;
        const cx=dr.pos*this.map.pw;
        const ridgeEnd=expedition&&!atlas&&!this.rush&&!!other&&ridgeEndPair(def,other);
        if(ridgeEnd&&other&&!ridgeEndLinked(def.id===RIM_RIDGE_END_ROOM?def:other,def.id===RIM_RIDGE_END_ROOM?other:def))continue;
        const ridge=expedition&&!atlas&&!this.rush&&!!other&&ridgePair(def,other);
        if(ridge&&other&&!ridgeLinked(def.id===RIM_RIDGE_ROOM?def:other,def.id===RIM_RIDGE_ROOM?other:def))continue;
        const paperBranch=expedition&&!atlas&&!this.rush&&other?paperPair(def,other):undefined;
        if(paperBranch&&other&&!paperLinked(def.id===FANN_PAPER_ROOM?def:other,def.id===FANN_PAPER_ROOM?other:def,paperBranch))continue;
        const whisperBranch=expedition&&!atlas&&!this.rush&&other?whisperPair(def,other):undefined;
        if(whisperBranch&&other&&!whisperLinked(def.id===TUGAI_WHISPER_ROOM?def:other,def.id===TUGAI_WHISPER_ROOM?other:def,whisperBranch))continue;
        const mailbagBranch=expedition&&!atlas&&!this.rush&&other?mailbagPair(def,other):undefined;
        if(mailbagBranch&&other&&!mailbagLinked(def.id===PAMIR_MAILBAG_ROOM?def:other,def.id===PAMIR_MAILBAG_ROOM?other:def,mailbagBranch))continue;
        const copperBranch=expedition&&!atlas&&!this.rush&&other?copperPair(def,other):undefined;
        if(copperBranch&&other&&!copperLinked(def.id===PAMIR_COPPER_ROOM?def:other,def.id===PAMIR_COPPER_ROOM?other:def,copperBranch))continue;
        const negativeBranch=expedition&&!atlas&&!this.rush&&other?negativePair(def,other):undefined;
        if(negativeBranch&&other&&!negativeLinked(def.id===UNDER_NEGATIVE_ROOM?def:other,def.id===UNDER_NEGATIVE_ROOM?other:def,negativeBranch))continue;
        const glassBranch=expedition&&!atlas&&!this.rush&&other?glassPair(def,other):undefined;
        if(glassBranch&&other&&!glassLinked(def.id===FANN_GLASS_ROOM?def:other,def.id===FANN_GLASS_ROOM?other:def,glassBranch))continue;
        const palmBranch=expedition&&!atlas&&!this.rush&&other?palmPair(def,other):undefined;
        if(palmBranch&&other&&!palmLinked(def.id===RUINS_PALM_ROOM?def:other,def.id===RUINS_PALM_ROOM?other:def,palmBranch))continue;
        const closetBranch=expedition&&!atlas&&!this.rush&&other?closetPair(def,other):undefined;
        if(closetBranch&&other&&!closetLinked(def.id===ASHT_CLOSET_ROOM?def:other,def.id===ASHT_CLOSET_ROOM?other:def,closetBranch))continue;
        const linenBranch=expedition&&!atlas&&!this.rush&&other?linenPair(def,other):undefined;
        if(linenBranch&&other&&!linenLinked(def.id===VARZOB_LINEN_ROOM?def:other,def.id===VARZOB_LINEN_ROOM?other:def,linenBranch))continue;
        const ropeBranch=expedition&&!atlas&&!this.rush&&other?ropeTrailPair(def,other):undefined;
        if(ropeBranch&&other&&!ropeTrailLinked(def.id===PAMIR_ROPE_ROOM?def:other,def.id===PAMIR_ROPE_ROOM?other:def,ropeBranch))continue;
        if(expedition&&!atlas&&!this.rush&&other&&riverCachePair(def,other)&&(!riverCacheDiscovered(this.save)||!riverCacheTraversal(def,other,this.save,this.riverCacheSeam?.gateReady)))continue;
        if(expedition&&!atlas&&!this.rush&&other&&riverEndPair(def,other)&&!riverEndTraversal(def,other,this.save))continue;
        if(expedition&&!atlas&&!this.rush&&other&&cloudCachePair(def,other)&&(!cloudCacheDiscovered(this.save)||!cloudCacheTraversal(def,other,this.save,this.cloudCacheSeam?.gateReady)))continue;
        if(expedition&&!atlas&&!this.rush&&other&&echoCachePair(def,other)&&(!echoCacheDiscovered(this.save)||!echoCacheTraversal(def,other,this.save,this.echoCacheSeam?.gateReady)))continue;
        if(expedition&&!atlas&&!this.rush&&other&&echoEndPair(def,other)&&!echoEndTraversal(def,other,this.save,this.echoEndPreviewApproach))continue;
        if(expedition&&!atlas&&!this.rush&&other&&neonCachePair(def,other)&&(!neonCacheDiscovered(this.save)||!neonCacheTraversal(def,other,this.save,this.neonCacheSeam?.gateReady)))continue;
        if(expedition&&!atlas&&!this.rush&&other&&neonEndPair(def,other)&&!neonEndTraversal(def,other,this.save,this.neonEndPreviewApproach))continue;
        if(expedition&&!atlas&&!this.rush&&other&&neonRoadPair(def,other)&&!neonRoadTraversal(def,other,this.save))continue;
        if(expedition&&!atlas&&!this.rush&&other&&echoRoadPair(def,other)&&!echoRoadTraversal(def,other,this.save))continue;
        if(expedition&&!atlas&&!this.rush&&other&&cloudEndPair(def,other)&&!cloudEndTraversal(def,other,this.save))continue;
        if(expedition&&!atlas&&!this.rush&&other&&cloudRoadPair(def,other)&&!cloudRoadTraversal(def,other,this.save))continue;
        if(expedition&&!atlas&&!this.rush&&other&&riverRoadPair(def,other)&&!riverRoadTraversal(def,other,this.save))continue;
        if(expedition&&!atlas&&!this.rush&&other&&courtCachePair(def,other)&&(!courtCacheDiscovered(this.save)||!courtCacheTraversal(def,other,this.save,this.courtCacheSeam?.gateReady)))continue;
        if(expedition&&!atlas&&!this.rush&&other&&courtEndPair(def,other)&&!courtEndTraversal(def,other,this.save))continue;
        if(expedition&&!atlas&&!this.rush&&other&&courtRoadPair(def,other)&&!courtRoadTraversal(def,other,this.save))continue;
        if(expedition&&!atlas&&!this.rush&&other&&windCachePair(def,other)&&(!windCacheDiscovered(this.save)||!windCacheTraversal(def,other,this.save,this.windCacheSeam?.gateReady)))continue;
        if(expedition&&!atlas&&!this.rush&&other&&windEndPair(def,other)&&!windEndTraversal(def,other,this.save))continue;
        if(expedition&&!atlas&&!this.rush&&other&&windRoadPair(def,other)&&!windRoadTraversal(def,other,this.save))continue;
        const trackTen=expedition&&!atlas&&!this.rush&&other?trackTenPair(def,other):false;
        if(trackTen&&other&&(!trackAllows(this.save)||!trackTenLinked(def.id===PAMIR_TRACK09_ROOM?def:other,def.id===PAMIR_TRACK10_ROOM?def:other)))continue;
        const trackSeven=expedition&&!atlas&&!this.rush&&other?trackSevenPair(def,other):false;
        if(trackSeven&&other&&(!trackAllows(this.save)||!trackSevenLinked(def.id===PAMIR_TRACK06_ROOM?def:other,def.id===PAMIR_TRACK07_ROOM?def:other)))continue;
        const trackSix=expedition&&!atlas&&!this.rush&&other?trackSixPair(def,other):false;
        if(trackSix&&other&&(!trackAllows(this.save)||!trackSixLinked(def.id===PAMIR_TRACK05_ROOM?def:other,def.id===PAMIR_TRACK06_ROOM?def:other)))continue;
        const trackFour=expedition&&!atlas&&!this.rush&&other?trackFourPair(def,other):false;
        if(trackFour&&other&&(!trackAllows(this.save)||!trackFourLinked(def.id===PAMIR_TRACK03_ROOM?def:other,def.id===PAMIR_TRACK04_ROOM?def:other)))continue;
        const trackThree=expedition&&!atlas&&!this.rush&&other?trackThreePair(def,other):false;
        if(trackThree&&other&&(!trackAllows(this.save)||!trackThreeLinked(def.id===PAMIR_TRACK02_ROOM?def:other,def.id===PAMIR_TRACK03_ROOM?def:other)))continue;
        const ashtWheel=expedition&&!atlas&&!this.rush&&other?ashtWheelPair(def,other):undefined;
        if(ashtWheel&&other&&(!wheelAllows(this.save)||!ashtWheelLinked(def.id===ASHT_WHEEL_ROOM?def:other,def.id===ASHT_WHEEL_ROOM?other:def,ashtWheel)))continue;
        const netBranch=expedition&&!atlas&&!this.rush&&other?netPair(def,other):undefined;
        if(netBranch&&other&&(!netAllows(this.save,netBranch)||!netLinked(def.id===TUGAI_NET_ROOM?def:other,def.id===TUGAI_NET_ROOM?other:def,netBranch)))continue;
        const doorBranch=expedition&&!atlas&&!this.rush&&other?lakeDoorPair(def,other):undefined;
        if(doorBranch&&other&&(!lakeDoorAllows(this.save)||!lakeDoorLinked(def.id===LAKE_DOOR_ROOM?def:other,def.id===LAKE_DOOR_ROOM?other:def,doorBranch)))continue;
        const pipeBranch=expedition&&!atlas&&!this.rush&&other?pipePair(def,other):undefined;
        if(pipeBranch&&other&&(!pipeAllows(this.save)||!pipeLinked(def.id===FANN_PIPE_ROOM?def:other,def.id===FANN_PIPE_ROOM?other:def,pipeBranch)))continue;
        const sump=expedition&&!atlas&&!this.rush&&other?sumpPair(def,other):false;
        if(sump&&other&&(!sumpAllows(this.save)||!sumpLinked(def.id===FANN_SUMP_ROOM?def:other,def.id===FANN_SUMP_ROOM?other:def)))continue;
        const lampBranch=expedition&&!atlas&&!this.rush&&other?underLampPair(def,other):undefined;
        if(lampBranch&&other&&(!underLampAllows(this.save)||!underLampLinked(def.id===UNDER_LAMP_ROOM?def:other,def.id===UNDER_LAMP_ROOM?other:def,lampBranch)))continue;
        const cutBranch=expedition&&!atlas&&!this.rush&&other?underCutPair(def,other):undefined;
        if(cutBranch&&other&&(!underCutAllows(this.save)||!underCutLinked(def.id===UNDER_CUT_ROOM?def:other,def.id===UNDER_CUT_ROOM?other:def,cutBranch)))continue;
        if(expedition&&!atlas&&!this.rush&&other&&underWavesPair(def,other)&&(!underWavesAllows(this.save)||
          !underWavesLinked(def.id===RETAKE_ROOM?def:other,def.id===UNDER_WAVES_ROOM?def:other)))continue;
        const retakeBranch=expedition&&!atlas&&!this.rush&&other?retakePair(def,other):undefined;
        if(retakeBranch&&other&&(!retakeAllows(retakeBranch,this.save)||!retakeLinked(def.id===RETAKE_ROOM?def:other,def.id===RETAKE_ROOM?other:def,retakeBranch)))continue;
        if(expedition&&!atlas&&!this.rush&&other&&chalkPair(def,other)&&(!chalkAllows(this.save)||
          !chalkLinked(def.id===FRAME_ROOM?def:other,def.id===FRAME_ROOM?other:def)))continue;
        if(expedition&&!atlas&&!this.rush&&other&&framePair(def,other)&&(!frameAllows(this.save)||
          !frameLinked(def.id===UNDER_HALL_ROOM?def:other,def.id===UNDER_HALL_ROOM?other:def)))continue;
        const chime=expedition&&!atlas&&!this.rush&&other?lakeChimePair(def,other):undefined;
        if(chime&&other&&(!lakeChimeAllows(this.save)||!lakeChimeLinked(def.id===LAKE_CHIME_ROOM?def:other,def.id===LAKE_CHIME_ROOM?other:def,chime)))continue;
        const lakeBranch=expedition&&!atlas&&!this.rush&&other?lakeHornPair(def,other):undefined;
        if(lakeBranch&&other&&(!lakeHornAllows(this.save)||!lakeHornLinked(def.id===LAKE_HORN_ROOM?def:other,def.id===LAKE_HORN_ROOM?other:def,lakeBranch)))continue;
        if(expedition&&!atlas&&!this.rush&&other&&birdPair(def,other)&&(!birdAllows(this.save)||
          !birdLinked(def.id===UPPER_PIER_ROOM?def:other,def.id===UPPER_PIER_ROOM?other:def)))continue;
        if(expedition&&!atlas&&!this.rush&&other&&teaPair(def,other)&&(!teaAllows(this.save)||
          !teaLinked(def.id===HORN_ROOM?def:other,def.id===HORN_ROOM?other:def)))continue;
        const horn=expedition&&!atlas&&!this.rush&&other?hornPair(def,other):undefined;
        if(horn&&other&&(!hornAllows(horn,this.save)||!hornLinked(def.id===HORN_ROOM?def:other,def.id===HORN_ROOM?other:def,horn)))continue;
        if(expedition&&!atlas&&!this.rush&&other&&shearsPair(def,other)&&(!shearsAllows(this.save)||
          !shearsLinked(def.id===SATCHEL_ROOM?def:other,def.id===SATCHEL_ROOM?other:def)))continue;
        const saltStep=expedition&&!atlas&&!this.rush&&other?saltStepPair(def,other):undefined;
        if(saltStep&&other&&(!saltStepAllows(saltStep,this.save)||!saltStepCrossing(def,other,saltStep,dr.side,Math.floor(cx/TILE),0)))continue;
        const wool=expedition&&!atlas&&!this.rush&&other?woolPair(def,other):undefined;
        if(wool&&other&&(!woolAllows(wool,this.save)||!woolCrossing(def,other,wool,dr.side,Math.floor(cx/TILE),0)))continue;
        const flume=expedition&&!atlas&&!this.rush&&other?flumePairBranch(def,other):null;
        if(flume&&other&&!flumeCrossingMatches(def,other,flume,dr.side,Math.floor(cx/TILE),0))continue;
        const brake=expedition&&!atlas&&!this.rush&&other?dryingBrakePair(def,other):undefined;
        if(brake&&other&&!dryingBrakeCrossing(def,other,brake,dr.side,Math.floor(cx/TILE),0))continue;
        const vane=expedition&&!atlas&&!this.rush&&other&&shepherdVanePair(def,other);
        if(vane&&other&&!shepherdVaneCrossing(def,other,dr.side,Math.floor(cx/TILE)))continue;
        const low=expedition&&!atlas&&!this.rush&&other?nestLedgePair(def,other):undefined;
        if(low&&other&&!nestLedgeCrossing(def,other,low,dr.side,Math.floor(cx/TILE)))continue;
        const rest=expedition&&!atlas&&!this.rush&&other&&restPair(def,other);
        if(rest&&other&&!restCrossing(def,other,dr.side,Math.floor(cx/TILE)))continue;
        const line=expedition&&!atlas&&!this.rush&&other?linePair(def,other):undefined;
        if(line&&other&&!lineCrossing(def,other,line,dr.side,Math.floor(cx/TILE),0))continue;
        const dye=expedition&&!atlas&&!this.rush&&other?dyePair(def,other):undefined;
        if(dye&&other&&!dyeCrossing(def,other,dye,dr.side,Math.floor(cx/TILE),0))continue;
        const lens=expedition&&!atlas&&!this.rush&&other?opticsShaftPair(def,other):undefined;
        if(lens&&other&&!opticsShaftCrossing(def,other,lens,dr.side,Math.floor(cx/TILE),0))continue;
        const reed=expedition&&!atlas&&!this.rush&&other&&reedBundlesPair(def,other);
        if(reed&&other&&!reedBundlesCrossing(def,other,dr.side,Math.floor(cx/TILE)))continue;
        const split=expedition&&!atlas&&!this.rush&&other&&splitShorePair(def,other);
        if(split&&other&&!splitShoreCrossing(def,other,dr.side,Math.floor(cx/TILE)))continue;
        const willow=expedition&&!atlas&&!this.rush&&other?willowPair(def,other):undefined;
        if(willow&&other&&!willowCrossing(def,other,willow,dr.side,Math.floor(cx/TILE),0))continue;
        this.ents.push(new ExitMark(this,cx,dr.side==='d'?1:-1,dr.to,edgeY,
          ridgeEnd&&other?p=>ridgeEndTraversal(def,other,p.save):ridge&&other?p=>ridgeTraversal(def,other,p.save):paperBranch?p=>paperAllows(paperBranch,p.save):whisperBranch?p=>whisperAllows(whisperBranch,p.save):mailbagBranch?p=>mailbagAllows(mailbagBranch,p.save):copperBranch?p=>copperAllows(copperBranch,p.save):negativeBranch?p=>negativeAllows(negativeBranch,p.save):glassBranch?p=>glassAllows(glassBranch,p.save):palmBranch?p=>palmAllows(palmBranch,p.save):closetBranch?p=>closetAllows(closetBranch,p.save):linenBranch?p=>linenAllows(linenBranch,p.save):ropeBranch?p=>ropeTrailAllows(p.save):trackSeven?p=>trackAllows(p.save):trackSix?p=>trackAllows(p.save):trackFour?p=>trackAllows(p.save):trackThree?p=>trackAllows(p.save):chime?p=>lakeChimeAllows(p.save):ashtWheel?p=>wheelAllows(p.save):sump?p=>sumpAllows(p.save):rest?p=>restAllows(p.save):line?p=>lineAllows(line,p.save):dye?d=>dyeAllows(d.save):flume?p=>flumeAllows(flume,p.save):brake?p=>dryingBrakeAllows(brake,p.save):
            vane?p=>shepherdVaneAllowed(p.save):low?p=>nestLedgeAllowed(p.save):lens?p=>opticsShaftAuthorized(p.save):
              reed?p=>reedBundlesAllowed(p.save):split?p=>splitShoreAllowed(p.save):willow?p=>willowAllowed(p.save):undefined));
      }
    // Рафик бродит по чайханам вслед за героем
    if (rafikRoom(this.save) === id && id !== 'c_bazaar' && !(expedition&&!atlas&&id==='l_shore'&&this.ents.some(e=>e instanceof Npc&&e.id==='rafik'))) {
      const sv = this.room.ents.find((e) => e.type === 'save');
      if (sv) this.ents.push(new Npc(this, Math.max(2, sv.x - 5), sv.y, 'rafik'));
    }
    // выпавшие монеты
    const dr = this.save.dropped;
    if (dr && dr.room === id) {
      const ent = spawnEntity({ type: 'shade', x: dr.x / TILE, y: dr.y / TILE, amount: dr.amount }, this);
      if (ent) this.ents.push(ent);
    }
    const look = this.cam.look;
    this.cam.setBounds(this.map.pw, this.map.ph);
    this.lightLayer.darkness = Math.min(0.86, def.dark ?? this.zone.dark);
    this.lightLayer.tint = this.zone.darkTint;

    const p = this.player;
    if (entry === 'save' || entry === 'start') {
      const want = entry === 'save' ? 'save' : 'start';
      const sp = this.room.ents.find((e) => e.type === want) ?? this.room.ents.find((e) => e.type === 'save' || e.type === 'start');
      // Старые слоты Переулка без точки: прежняя запасная позиция
      // попадает в стену авторской карты. Границы комнаты не меняем.
      const alleyFallback = !sp && id === 'c_alley' && this.map.solidRect(40, 40, MOVE.hitboxW, MOVE.hitboxH);
      // In the authored Alley, Continue must stand on the west apron before
      // input, without assigning a fake samovar or altering arrival through doors.
      const [ax,af]=HISOR_GATE_ALLEY_SAFE;
      const alleyDry = !sp && expedition && !atlas && id === HISOR_GATE_ALLEY &&
        this.map.get(Math.floor(ax),af) === T.SOLID && !this.map.solidRect(ax*TILE-MOVE.hitboxW/2,af*TILE-MOVE.hitboxH,MOVE.hitboxW,MOVE.hitboxH);
      const sx = sp ? sp.x * TILE + TILE / 2 - MOVE.hitboxW / 2 : alleyDry ? ax*TILE-MOVE.hitboxW/2 : alleyFallback ? 3 * TILE : 40;
      const sy = sp ? (sp.y + 1) * TILE - MOVE.hitboxH : alleyDry ? af*TILE-MOVE.hitboxH : alleyFallback ? 15 * TILE - MOVE.hitboxH : 40;
      const archivedRear=expedition&&!atlas&&!this.rush&&entry==='save'&&id===WATCH_REAR_ROOM&&
        snowBowlCheckpoint(this.save)!==SNOW_BOWL_ROOM&&observatoryBackReady(this.save);
      const archivedTurn=expedition&&!atlas&&!this.rush&&entry==='save'&&id===TURN_PLATFORM_ROOM&&
        snowBowlCheckpoint(this.save)!==SNOW_BOWL_ROOM&&watchSaddleReturnReady(this.save);
      const woolStand=expedition&&!atlas&&!this.rush&&entry==='save'?
        (id===WOOL_ROOM?woolCheckpoint(this.save,getRoom(WOOL_ROOM),woolNeighbors):
          id===ASHT_FOLD_ROOM?woolFoldResume(this.save,getRoom(WOOL_ROOM),woolNeighbors.fold):undefined):undefined;
      const stepStand=expedition&&!atlas&&!this.rush&&entry==='save'&&id===STEP_ROOM?
        saltStepCheckpoint(this.save,getRoom(id),stepNeighbors):undefined;
      const lampStand=id===UNDER_LAMP_ROOM?backstage[UNDER_LAMP_ROOM]:undefined;
      const cutStand=id===UNDER_CUT_ROOM?backstage[UNDER_CUT_ROOM]:undefined;
      const wavesStand=id===UNDER_WAVES_ROOM?backstage[UNDER_WAVES_ROOM]:undefined;
      const retakeStand=id===RETAKE_ROOM?backstage[RETAKE_ROOM]:undefined;
      const chalkStand=id===CHALK_ROOM?backstage[CHALK_ROOM]:undefined;
      const frameStand=id===FRAME_ROOM?backstage[FRAME_ROOM]:undefined;
      const chimeStand=id===LAKE_CHIME_ROOM?chimeAddresses[LAKE_CHIME_ROOM]:undefined;
      const lakeHornStand=id===LAKE_HORN_ROOM?chimeAddresses[LAKE_HORN_ROOM]:undefined;
      const lakeWheelStand=expedition&&!atlas&&!this.rush&&entry==='save'&&id===CLOUD_WHEEL_ROOM?
        lakeHornWheelResume(this.save,lakeHornRoom,lakeHornNeighbors.wheel):undefined;
      const birdStand=id===BIRD_ROOM?chimeAddresses[BIRD_ROOM]:undefined;
      const teaStand=expedition&&!atlas&&!this.rush&&entry==='save'&&id===TEA_ROOM?
        teaCheckpoint(this.save,hornRoom,teaRoom):undefined;
      const hornStand=expedition&&!atlas&&!this.rush&&entry==='save'&&id===HORN_ROOM?
        hornCheckpoint(this.save,hornRoom,hornNeighbors):undefined;
      const hornThreadsStand=expedition&&!atlas&&!this.rush&&entry==='save'&&id===LAKE_THREADS_ROOM?
        hornThreadsResume(this.save,hornRoom,hornNeighbors.threads):undefined;
      const cloudStand=expedition&&!atlas&&!this.rush&&entry==='save'&&id===CLOUD_PASTURE_ROOM?
        cloudPastureCheckpoint(this.save,cloudNeighbors.shears,cloudNeighbors.cloud):undefined;
      const shearsStand=expedition&&!atlas&&!this.rush&&entry==='save'&&id===SHEARS_ROOM?
        wheelAddresses[SHEARS_ROOM]:undefined;
      const satchelStand=expedition&&!atlas&&!this.rush&&entry==='save'&&id===SATCHEL_ROOM?
        satchelCheckpoint(this.save,satchelNeighbors.step,satchelNeighbors.satchel):undefined;
      const clayStand=id===CLAY_ROOM?clayArchive?.stand:undefined;
      const wheelStand=expedition&&!atlas&&!this.rush&&entry==='save'&&(id===ASHT_WHEEL_ROOM||id===BROKEN_SPUR_ROOM)?wheelAddresses[id]:undefined;
      const neonCallStand=expedition&&!atlas&&!this.rush&&entry==='save'&&id==='c_last_call'?neonCallArchiveStand(this.save,def,getRoom(RIM_NEON_ROAD_ROOM)):undefined;
      const restore=neonCallStand??(linenRoofStand?{x:linenRoofStand[0]+.5,floor:linenRoofStand[1]+1}:chimeStand?{x:chimeStand[0]+.5,floor:chimeStand[1]+1}:wheelStand?{x:wheelStand[0]+.5,floor:wheelStand[1]+1}:lampStand?{x:lampStand[0]+.5,floor:lampStand[1]+1}:cutStand?{x:cutStand[0]+.5,floor:cutStand[1]+1}:wavesStand?{x:wavesStand[0]+.5,floor:wavesStand[1]+1}:retakeStand?{x:retakeStand[0]+.5,floor:retakeStand[1]+1}:chalkStand?{x:chalkStand[0]+.5,floor:chalkStand[1]+1}:frameStand?{x:frameStand[0]+.5,floor:frameStand[1]+1}:lakeHornStand?{x:lakeHornStand[0]+.5,floor:lakeHornStand[1]+1}:lakeWheelStand?{x:lakeWheelStand[0]+.5,floor:lakeWheelStand[1]+1}:birdStand?{x:birdStand[0]+.5,floor:birdStand[1]+1}:teaStand?{x:teaStand[0]+.5,floor:teaStand[1]+1}:hornStand?{x:hornStand[0]+.5,floor:hornStand[1]+1}:hornThreadsStand?{x:hornThreadsStand[0]+.5,floor:hornThreadsStand[1]+1}:cloudStand?{x:cloudStand[0]+.5,floor:cloudStand[1]+1}:shearsStand?{x:shearsStand[0]+.5,floor:shearsStand[1]+1}:satchelStand?{x:satchelStand[0]+.5,floor:satchelStand[1]+1}:stepStand?{x:stepStand[0]+.5,floor:stepStand[1]+1}:woolStand?{x:woolStand[0]+.5,floor:woolStand[1]+1}:clayStand?{x:clayStand[0]+.5,floor:clayStand[1]+1}:archivedTurn?{x:74.5,floor:5}:archivedRear?WATCH_REAR_BEACON_ARRIVAL:recoverTrailMarks
        ? {x:BAT_HALL_LAYOUT.vadim.x+3.5,floor:BAT_HALL_LAYOUT.vadim.y+1}
        : recoverFaultToMarks?{x:TRAIL_MARKS_LAYOUT.crystal.x-.5,floor:TRAIL_MARKS_LAYOUT.shelterFloor}
          : recoverMirrorToFault?{x:TRAIL_FAULT_LAYOUT.refill.x-1.5,floor:TRAIL_FAULT_LAYOUT.refill.y+1}:null);
      p.place(restore?restore.x*TILE-MOVE.hitboxW/2:sx,restore?restore.floor*TILE-MOVE.hitboxH:sy);
      p.body.vx = 0;
      p.body.vy = 0;
      p.state = 'normal';
    } else {
      p.place(entry.x, entry.y);
      if (!keepVel) {
        p.body.vx = 0;
        p.body.vy = 0;
      }
    }
    this.cam.snap(p.cx, p.cy, keepVel ? look : 0);
    if (keepVel) {
      this.prepareSeamCamera();
      this.glide.start(def.id, this.worldView());
    } else this.glide.cancel();
    this.settleAir();
    if (!this.save.visited.includes(id)) this.save.visited.push(id);
    if (recoverCourt || recoverLinen || recoverHisor || recoverHisorThrone || recoverHisorDungeon || recoverWatch || recoverDevBridge || recoverPamirRoad || recoverDiver || recoverKitchen || recoverHomeStairs || recoverDoor || recoverMeasurePivot || recoverMeasureWorkshop || recoverCaveMouth || recoverFlume || recoverDryingBrake || recoverShepherdVane || recoverNestLedge || recoverOpticsShaft || recoverReedBundles || recoverSplitShore || recoverEmptyNest || recoverWillow || recoverSpoor || recoverWaves || recoverNet || recoverCotton || recoverMoor || recoverClay || recoverAsh || recoverDye || recoverLine || recoverVault || recoverRest || recoverKiln || recoverWool || recoverWoolFold || recoverSaltStep || recoverSatchel || recoverShears || recoverTrack || recoverAshtWheel || recoverCloudPasture || recoverHorn || recoverTea || recoverLamp || recoverCut || recoverUnderWaves || recoverRetake || recoverChalk || recoverFrame || recoverChime || recoverLakeHorn || recoverSpy || recoverRigger || recoverOiler || recoverSill || recoverSharifShop || recoverSharifArch || recoverResonanceLift || recoverTrailMarks || recoverFaultToMarks || recoverMirrorToFault || recoverRopeToMirror || recoverHall || recoverRail || recoverDaylight || recoverBronze || recoverAfterBronze || restoreCrypt || restoreHisorHall) this.autosave();
    if (!expedition && id === SHARIF_SHOP_ROOM && !this.save.flags[SHARIF_SHOP_OPEN]) {
      this.save.flags[SHARIF_SHOP_OPEN] = 1;
      this.autosave();
    }
    if (!this.rush) {
      const old = this.save.flags.fj_rare_isk ?? 0;
      let state = old;
      // keepVel is set only on physical room crossings, never by fast travel or reload.
      if (def.zone === 'lake') {
        state = shoreVisit(state, 'return');
        if (id === 'l_shore' && keepVel) state = shoreVisit(state, 'enter');
      } else if (keepVel) state = shoreVisit(state, prevZone === 'lake' ? 'away' : 'outside');
      if (state !== old) {
        this.save.flags.fj_rare_isk = state;
        // A real paid Moor arrival commits this old shore flag together
        // with its fare, never as an intermediate full-wallet save.
        if (!this.moorFareArrival&&(prevZone === def.zone || !prevZone)) this.autosave();
      }
      if (id === 'l_shore' && state === 3) this.ents.push(new LakeLegend());
      if (id === 'l_shore' && state === 4 && this.save.flags.fj_isk_apple) this.ents.push(new ShoreApple());
    }
    if (prevZone !== def.zone) {
      const lang = this.game.settings.lang;
      const sub = expedition && this.def.id === 'c_roof' && !this.save.flags.c_dispatch_called
        ? lang === 'tg' ? 'Хати чорум. Ду занг.' : lang === 'en' ? 'Line four. Two rings.' : 'Четвёртая линия. Два звонка.'
        : this.zone.sub;
      this.banner = { title: this.zone.name, sub, t: 0 };
      if (!this.save.splits[def.zone]) this.save.splits[def.zone] = this.save.time;
      if (prevZone) this.autosave();
    }
    if (this.rush) this.sealArena();
    if (isClassic95() && !this.rush && def.boss === 'shadow' && priceEndingPending(this.save) && !this.room.ents.some(e => e.type === 'finaleKeeper')) this.startEnding();
    // платформа прошлой комнаты героя больше не везёт
    this.player.platformDx = 0;
    // арена непобеждённого стража — тишина до пробуждения. Тихо: победный аккорд — только когда страж
    // и правда повержен, а не при входе на арену или повторе боя
    if (this.cinematic) return;
    if (def.boss && !roomBossWon) sound.music(null, true);
    else sound.music(def.boss ? this.zone.music : (def.music ?? this.zone.music));
    this.prepareNextAtmos();
  }

  /** Только одна соседняя зона, только при входе/смене масштаба — без перебора мира в кадре. */
  private prepareNextAtmos(): void {
    let next: ZoneId | null = null;
    let best = Infinity;
    for (const door of roomInfos().get(this.def.id)?.doors ?? []) {
      const room = getRoom(door.to);
      if (!room || room.zone === this.def.zone) continue;
      const x = door.side === 'l' ? 0 : door.side === 'r' ? this.map.pw : door.pos * this.map.pw;
      const y = door.side === 'u' ? 0 : door.side === 'd' ? this.map.ph : door.pos * this.map.ph;
      // При нескольких направлениях в первую очередь готовим ещё не посещённое.
      const distance = Math.abs(this.player.cx - x) + Math.abs(this.player.cy - y);
      const score = distance + (this.save.visited.includes(room.id) ? this.map.pw + this.map.ph : 0);
      if (score < best) { best = score; next = room.zone; }
    }
    if (next) void prepareAtmos(next);
    else cancelAtmosPreparation();
  }

  /**
   * Бой со стражами: арена запечатана с первой секунды (выходы закрыты, ворота опущены),
   * в ней нет ни рычагов, ни жителей, ни ягнят — только страж. Заставки зоны тоже нет.
   */
  private sealArena(): void {
    this.lockedDoors = true;
    this.banner = null;
    this.ents = this.ents.filter((e) => !(e instanceof Lever || e instanceof Npc || e instanceof Lamb || e instanceof ExitMark));
  }

  /** Туман опирается на видимую породу: закрытые тайные стены не выдают внутреннюю нишу. */
  private measureRoom(): void {
    const geometry = measureRoomGeometry(this.map);
    this.hasCeil = geometry.hasCeil;
    this.floorY = geometry.floorY;
  }

  /** Финал допускает подтверждённое решение или старую развязку без нового поста. */
  startEnding(choice?: PriceEnding): void {
    if (this.rush || this.endingT > 0) return;
    const authored=expedition&&!atlas&&isAuthoredHisorThrone(this.def);
    if(authored&&choice===undefined)return;
    if (choice !== undefined) {
      if (!(authored?authoredHisorThroneEndingAuthorized(this,choice):canChoosePriceEnding(this.save,choice))) return;
      this.save.ending = choice;
      this.save.flags['ending:' + choice] = 1;
      this.save.flags.hisor_finale_chosen = 1;
    } else if (priceEndingPending(this.save) && (!isClassic95() || this.room.ents.some(e => e.type === 'finaleKeeper'))) {
      if (!this.ents.some((e) => e instanceof FinaleKeeper)) {
        const def = this.room.ents.find((e) => e.type === 'finaleKeeper');
        const keeper = def ? spawnEntity(def, this) : null;
        if (keeper) this.ents.push(keeper);
      }
      this.save.flags.hisor_finale_ready = 1;
      // Возврат за песней или после перезапуска не заставляет повторять бой.
      this.save.flags.h_hatch = 1;
      this.toastMsg('Сафар и Хуршед ждут у обода. Можешь подойти к ним или вернуться за свидетельствами.', '#eed8aa');
      this.autosave();
      return;
    } else {
      this.save.ending ??= trueEnding(this.save) ? 'true' : 'plain';
    }
    this.endingT = 1;
    if (this.trail && offerBestGhost('main', this.trail, this.save.time)) this.toastMsg('Рекорд! Призрак запомнил путь', '#9ae8ff');
    this.autosave();
  }

  replayPriceEnding(): void {
    if (!this.rush && this.endingT === 0 && isPriceEnding(this.save.ending)) this.endingT = 1;
  }

  /** Следующая арена в бою со стражами. */
  rushNext(): void {
    void import('../ui/bossrush').then((m) => m.rushNext(this));
  }

  /**
   * Бой со стражами: отложенный шаг (следующая арена, итог). Считает игровые кадры, а не часы:
   * под паузой и любым окном счёт стоит, а пока герой гибнет или возвращается из пропасти — ждёт.
   */
  rushWait: { t: number; run: () => void } | null = null;
  rushLater(frames: number, run: () => void): void {
    this.rushWait = { t: frames, run };
  }
  /** Выполнить отложенный шаг сейчас. false — ждать было нечего. */
  rushFlush(): boolean {
    const w = this.rushWait;
    if (!w) return false;
    this.rushWait = null;
    w.run();
    return true;
  }

  /** A synchronous Expedition journey persists only after its final arrival. */
  private travelSavePending: boolean | null = null;

  autosave(): void {
    if (this.slot < 0) return;
    if (this.travelSavePending != null) { this.travelSavePending = true; return; }
    writeSlot(this.slot, this.save);
    if (this.trail) saveTrail(this.slot, this.trail);
  }

  /** Переход в соседнюю комнату через край. */
  private checkExit(oldX:number,oldY:number): void {
    const p = this.player;
    const b = p.body;
    let dir: 'l' | 'r' | 'u' | 'd' | null = null;
    // Cross water at the swimmer's centre before the last wet pixels
    // leave the body. Otherwise a submerged ceiling acts like a surface.
    // The drowned harbor throats are continuous water, not jump-out ledges.
    // Player tracks active swimming separately from its animation/action state.
    const xTile = p.cx / TILE;
    const topFace = oldY < 2*TILE;
    const bottomFace = oldY > this.map.ph - 2*TILE;
    const [sumpL,sumpR]=FANN_SUMP_LAYOUT.roof,[bellowsL,bellowsR]=FANN_SUMP_LAYOUT.bellows;
    // Both mouths of this authored spur are actual continuous water.
    // A normal swim uses the centre, not the full body's land-jump exit;
    // the latter would inject a large upward impulse into the return bell.
    const sumpWetThroat=expedition&&!atlas&&!this.rush&&p.swimming&&sumpAllows(this.save)&&(
      this.def.id===FANN_SUMP_ROOM&&topFace&&xTile>=sumpL&&xTile<sumpR+1&&this.map.at(p.cx,0)===T.WATER&&
        sumpLinked(this.def,getRoom(FANN_BELLOWS_ROOM))||
      this.def.id===FANN_BELLOWS_ROOM&&bottomFace&&xTile>=bellowsL&&xTile<bellowsR+1&&this.map.at(p.cx,this.map.ph-1)===T.WATER&&
        sumpLinked(getRoom(FANN_SUMP_ROOM),this.def));
    const [pipeL,pipeR]=FANN_PIPE_LAYOUT.roof,[siphonL,siphonR]=FANN_PIPE_LAYOUT.siphon;
    // The same native centre crossing is needed for these genuinely linked
    // continuous wet mouths, otherwise the land exit injects vy=-7.125.
    const pipeWetThroat=expedition&&!atlas&&!this.rush&&p.swimming&&pipeAllows(this.save)&&(
      this.def.id===FANN_PIPE_ROOM&&topFace&&xTile>=pipeL&&xTile<pipeR+1&&this.map.at(p.cx,0)===T.WATER&&
        pipeLinked(this.def,getRoom(FANN_SIPHON_ROOM),'siphon')||
      this.def.id===FANN_SIPHON_ROOM&&bottomFace&&xTile>=siphonL&&xTile<siphonR+1&&this.map.at(p.cx,this.map.ph-1)===T.WATER&&
        pipeLinked(getRoom(FANN_PIPE_ROOM),this.def,'siphon'));
    const wetThroat = pipeWetThroat || sumpWetThroat || expedition && !atlas && (
      this.def.id === CAISSON_ROOM && topFace && xTile >= 13 && xTile < 17 ||
      (this.def.id === 'l_wreck' && bottomFace || this.def.id === BASIN_ROOM && topFace) && xTile >= 43 && xTile < 47 ||
      this.def.id === SPILLWAY_ROOM && bottomFace && xTile >= 73 && xTile < 77);
    const swimming = p.state === 'swim' || (wetThroat && p.swimming);
    if (swimming && p.cy < 0 && this.map.at(p.cx,0) === T.WATER) dir = 'u';
    else if (swimming && p.cy > this.map.ph && this.map.at(p.cx,this.map.ph-1) === T.WATER) dir = 'd';
    else if (b.x + b.w / 2 < 0) dir = 'l';
    else if (b.x + b.w / 2 > this.map.pw) dir = 'r';
    else if (b.y + b.h < 0) dir = 'u';
    else if(expedition&&!atlas&&!this.rush&&isAuthoredRimEchoRoad(this.def)){const end=getRoom(RIM_ECHO_END_ROOM);if(end&&echoEndDropCrossing(this.def,end,this.save,p,this.map.ph,this.echoEndPreviewApproach))dir='d';else if(b.y>this.map.ph)dir='d';}
    else if (b.y > this.map.ph) dir = 'd';
    const seam = crossing(this.def,oldX,oldY,p.cx,p.cy);
    if (seam) dir=seam.side;
    // The one-way flap stops an upward head at the visible lip before it
    // reaches the boundary; downhill movement through the flap is unchanged.
    if (expedition && !atlas && b.y<0 && b.vy<0 && (ladderDropOnly(this.def,Math.floor(p.cx/TILE))||pamirScreeDropOnly(this.def,Math.floor(p.cx/TILE)))) {
      b.y=0;b.vy=0;return;
    }
    if (!dir) return;
    const wx = this.def.x * ROOM_PX_W + b.x;
    const wy = this.def.y * ROOM_PX_H + b.y;
    let cx = Math.floor((wx + b.w / 2) / ROOM_PX_W);
    let cy = Math.floor((wy + b.h / 2) / ROOM_PX_H);
    if (dir === 'l') cx = this.def.x - 1;
    if (dir === 'r') cx = this.def.x + this.def.w;
    if (dir === 'u') cy = this.def.y - 1;
    if (dir === 'd') cy = this.def.y + this.def.h;
    if(seam){cx=seam.cx;cy=seam.cy;}
    const next = this.lockedDoors ? null : roomAtCell(cx, cy);
    if (!next) {
      if(seam){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if (dir === 'd') {
        this.hazard();
        return;
      }
      // упёрлись в край мира
      if (dir === 'l') b.x = -b.w / 2;
      if (dir === 'r') b.x = this.map.pw - b.w / 2;
      if (dir === 'u') {
        b.y = -b.h;
        b.vy = 0;
      }
      return;
    }
    if (expedition && !atlas) {
      const watchRule=watchGullyRule(this.def,next,dir,Math.floor(p.cy/TILE));
      const campRule=surveyCampRule(this.def,next,dir,Math.floor(p.cy/TILE));
      const hasFlag=(key:string)=>(this.save.flags[key]??0)>0;
      if((watchRule&&!watchGullyPasses(watchRule,hasFlag))||(campRule&&!surveyCampPasses(campRule,hasFlag))){
        const inside=dir==='l'?Math.max(1,oldX):Math.min(this.map.pw-1,oldX);
        b.x=inside-b.w/2;b.vx=0;return;
      }
    }
    if(expedition&&!atlas&&!this.rush){
      if(tugaiCityPair(this.def,next)&&(!tugaiCityCrossingMatches(this.def,next,dir,Math.floor(p.cy/TILE))||!tugaiCityReturnAllowed(this.save))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
      const branch=sillPairBranch(this.def,next);
      if(branch&&(!this.has('double')||!this.has(branch==='arch'?'dash':'light')||
          !sillCrossingMatches(this.def,next,branch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
        return;
      }
    }
    if(expedition&&!atlas&&!this.rush){
      const spyHere=this.def.id===SPY_ROOM&&next.id===BEACH_OVERLOOK_ROOM;
      const beachHere=this.def.id===BEACH_OVERLOOK_ROOM&&next.id===SPY_ROOM;
      if(spyHere||beachHere){
        const [,top,bottom]=SPY_LAYOUT.beach[spyHere?'spy':'beach'],row=Math.floor(p.cy/TILE);
        if(dir!==(spyHere?'r':'l')||row<top||row>bottom||!spyNetReady(this.save.flags)||
            !spyLinked(spyHere?next:this.def,spyHere?this.def:next)){
          b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
          return;
        }
      }
    }
    if(expedition&&!atlas&&!this.rush){
      const branch=flumePairBranch(this.def,next);
      if(branch&&(!flumeAllows(branch,this.save)||
          !flumeCrossingMatches(this.def,next,branch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
        return;
      }
    }
    if(expedition&&!atlas&&!this.rush){
      const branch=dryingBrakePair(this.def,next);
      if(branch&&(!dryingBrakeAllows(branch,this.save)||
          !dryingBrakeCrossing(this.def,next,branch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
        return;
      }
    }
    if(expedition&&!atlas&&!this.rush&&shepherdVanePair(this.def,next)&&
        (!shepherdVaneAllowed(this.save)||!shepherdVaneCrossing(this.def,next,dir,Math.floor(p.cx/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
      return;
    }
    if(expedition&&!atlas&&!this.rush){
      const branch=nestLedgePair(this.def,next);
      if(branch&&(!nestLedgeAllowed(this.save)||!nestLedgeCrossing(this.def,next,branch,dir,Math.floor(p.cx/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
        return;
      }
    }
    if(expedition&&!atlas&&!this.rush){
      const branch=opticsShaftPair(this.def,next);
      if(branch&&(!opticsShaftAuthorized(this.save)||
          !opticsShaftCrossing(this.def,next,branch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
        return;
      }
    }
    if(expedition&&!atlas&&!this.rush&&reedBundlesPair(this.def,next)&&
        (!reedBundlesAllowed(this.save)||!reedBundlesCrossing(this.def,next,dir,Math.floor(p.cx/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
      return;
    }
    if(expedition&&!atlas&&!this.rush&&splitShorePair(this.def,next)&&
        (!splitShoreAllowed(this.save)||!splitShoreCrossing(this.def,next,dir,Math.floor(p.cx/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
      return;
    }
    if(expedition&&!atlas&&!this.rush&&emptyNestPair(this.def,next)&&
        (!emptyNestAllowed(this.save)||!emptyNestCrossing(this.def,next,dir,Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
      return;
    }
    if(expedition&&!atlas&&!this.rush){
      const branch=willowPair(this.def,next);
      if(branch&&(!willowAllowed(this.save)||
          !willowCrossing(this.def,next,branch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
        return;
      }
    }
    if(expedition&&!atlas&&!this.rush){
      if(courtCachePair(this.def,next)&&!courtCacheCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE),this.courtCacheSeam?.canCross(this))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(courtEndPair(this.def,next)&&!courtEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(courtRoadPair(this.def,next)&&!courtRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(windCachePair(this.def,next)&&!windCacheCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE),this.windCacheSeam?.canCross(this))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(windEndPair(this.def,next)&&!windEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(windRoadPair(this.def,next)&&!windRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(kilnCachePair(this.def,next)&&!kilnCacheCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(kilnEndPair(this.def,next)&&!kilnEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(shiftCachePair(this.def,next)&&!shiftCacheCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE),this.shiftCacheSeam?.canCross(this))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(shiftEndPair(this.def,next)&&!shiftEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(shiftRoadPair(this.def,next)&&!shiftRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(kilnRoadPair(this.def,next)&&!kilnRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(mirrorCachePair(this.def,next)&&!mirrorCacheCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(mirrorEndPair(this.def,next)&&!mirrorEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(riverCachePair(this.def,next)&&!riverCacheCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE),this.riverCacheSeam?.canCross(this))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(riverEndPair(this.def,next)&&!riverEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(cloudCachePair(this.def,next)&&!cloudCacheCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE),this.cloudCacheSeam?.canCross(this))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(echoCachePair(this.def,next)&&!echoCacheCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE),this.echoCacheSeam?.canCross(this))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(echoEndPair(this.def,next)&&!(this.def.id===RIM_ECHO_ROAD_ROOM?dir==='d'&&echoEndDropCrossing(this.def,next,this.save,p,this.map.ph,this.echoEndPreviewApproach):echoEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(neonCachePair(this.def,next)&&!neonCacheCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE),this.neonCacheSeam?.canCross(this))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(neonEndPair(this.def,next)&&!neonEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE),this.neonEndPreviewApproach)){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(neonRoadPair(this.def,next)&&!neonRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(echoRoadPair(this.def,next)&&!echoRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(cloudEndPair(this.def,next)&&!cloudEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(cloudRoadPair(this.def,next)&&!cloudRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(riverRoadPair(this.def,next)&&!riverRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(mirrorRoadPair(this.def,next)&&!mirrorRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(ridgeCachePair(this.def,next)&&!ridgeCacheCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE),this.ridgeCacheSeam?.canCross(this))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(ridgeEndPair(this.def,next)&&!ridgeEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      if(ridgePair(this.def,next)&&!ridgeCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;}
      const paperBranch=paperPair(this.def,next);
      if(paperBranch&&(!paperAllows(paperBranch,this.save)||!paperCrossing(this.def,next,paperBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
      const whisperBranch=whisperPair(this.def,next);
      if(whisperBranch&&(!whisperAllows(whisperBranch,this.save)||!whisperCrossing(this.def,next,whisperBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
      const mailbagBranch=mailbagPair(this.def,next);
      if(mailbagBranch&&(!mailbagAllows(mailbagBranch,this.save)||!mailbagCrossing(this.def,next,mailbagBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
      const copperBranch=copperPair(this.def,next);
      if(copperBranch&&(!copperAllows(copperBranch,this.save)||!copperCrossing(this.def,next,copperBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
      const negativeBranch=negativePair(this.def,next);
      if(negativeBranch&&(!negativeAllows(negativeBranch,this.save)||!negativeCrossing(this.def,next,negativeBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
      const glassBranch=glassPair(this.def,next);
      if(glassBranch&&(!glassAllows(glassBranch,this.save)||!glassCrossing(this.def,next,glassBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
      const coinBranch=coinPair(this.def,next);
      if(coinBranch&&(!coinAllows(coinBranch,this.save)||!coinCrossing(this.def,next,coinBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
      const palmBranch=palmPair(this.def,next);
      if(palmBranch&&(!palmAllows(palmBranch,this.save)||!palmCrossing(this.def,next,palmBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
      const closetBranch=closetPair(this.def,next);
      if(closetBranch&&(!closetAllows(closetBranch,this.save)||!closetCrossing(this.def,next,closetBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
      const linenBranch=linenPair(this.def,next);
      if(linenBranch&&(!linenAllows(linenBranch,this.save)||!linenCrossing(this.def,next,linenBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
      const ropeBranch=ropeTrailPair(this.def,next);
      if(ropeBranch&&(!ropeTrailAllows(this.save)||!ropeTrailCrossing(this.def,next,ropeBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
    }
    if(expedition&&!atlas&&!this.rush&&trackTenPair(this.def,next)&&
      (!trackAllows(this.save)||!trackTenCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&trackNinePair(this.def,next)&&
      (!trackAllows(this.save)||!trackNineCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&trackEightPair(this.def,next)&&
      (!trackAllows(this.save)||!trackEightCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&trackSevenPair(this.def,next)&&
      (!trackAllows(this.save)||!trackSevenCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&trackSixPair(this.def,next)&&
      (!trackAllows(this.save)||!trackSixCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&trackFivePair(this.def,next)&&
      (!trackAllows(this.save)||!trackFiveCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&trackFourPair(this.def,next)&&
      (!trackAllows(this.save)||!trackFourCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&trackThreePair(this.def,next)&&
      (!trackAllows(this.save)||!trackThreeCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&trackTwoPair(this.def,next)&&
      (!trackAllows(this.save)||!trackTwoCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&trackPair(this.def,next)&&
      (!trackAllows(this.save)||!trackCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const ashtWheel=expedition&&!atlas&&!this.rush?ashtWheelPair(this.def,next):undefined;
    if(ashtWheel&&(!wheelAllows(this.save)||!ashtWheelCrossing(this.def,next,ashtWheel,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    let paidMoor=false;
    if(expedition&&!atlas&&!this.rush&&moorPair(this.def,next)){
      const branch=moorCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
      if(!branch||!moorAllows(this.save)||branch==='fare'&&!moorFareGateAllowed(this)){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
      }
      paidMoor=branch==='fare';
    }
    if(expedition&&!atlas&&!this.rush&&cottonPair(this.def,next)&&
      (!cottonAllows(this.save)||!cottonCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const netBranch=expedition&&!atlas&&!this.rush?netPair(this.def,next):undefined;
    if(netBranch&&(!netAllows(this.save,netBranch)||!netCrossing(this.def,next,netBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const doorBranch=expedition&&!atlas&&!this.rush?lakeDoorPair(this.def,next):undefined;
    if(doorBranch&&(!lakeDoorAllows(this.save)||!lakeDoorCrossing(this.def,next,doorBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const fannWaveBranch=expedition&&!atlas&&!this.rush?fannWavesPair(this.def,next):undefined;
    if(fannWaveBranch&&!fannWavesCrossing(this.def,next,fannWaveBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&chainPair(this.def,next)&&!chainCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const pipeBranch=expedition&&!atlas&&!this.rush?pipePair(this.def,next):undefined;
    if(pipeBranch&&(!pipeAllows(this.save)||!pipeCrossing(this.def,next,pipeBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&toolsPair(this.def,next)&&
      (!toolsAllows(this.save)||!toolsCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&sumpPair(this.def,next)&&
      (!sumpAllows(this.save)||!sumpCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const lampBranch=expedition&&!atlas&&!this.rush?underLampPair(this.def,next):undefined;
    if(lampBranch&&(!underLampAllows(this.save)||!underLampCrossing(this.def,next,lampBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const cutBranch=expedition&&!atlas&&!this.rush?underCutPair(this.def,next):undefined;
    if(cutBranch&&(!underCutAllows(this.save)||!underCutCrossing(this.def,next,cutBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&underWavesPair(this.def,next)&&
      (!underWavesAllows(this.save)||!underWavesCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const retakeBranch=expedition&&!atlas&&!this.rush?retakePair(this.def,next):undefined;
    if(retakeBranch&&(!retakeAllows(retakeBranch,this.save)||!retakeCrossing(this.def,next,retakeBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&chalkPair(this.def,next)&&
      (!chalkAllows(this.save)||!chalkCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&framePair(this.def,next)&&
      (!frameAllows(this.save)||!frameCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const chime=expedition&&!atlas&&!this.rush?lakeChimePair(this.def,next):undefined;
    if(chime&&(!lakeChimeAllows(this.save)||!lakeChimeCrossing(this.def,next,chime,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const lakeHornBranch=expedition&&!atlas&&!this.rush?lakeHornPair(this.def,next):undefined;
    if(lakeHornBranch&&(!lakeHornAllows(this.save)||!lakeHornCrossing(this.def,next,lakeHornBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&birdPair(this.def,next)&&
      (!birdAllows(this.save)||!birdCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&teaPair(this.def,next)&&
      (!teaAllows(this.save)||!teaCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const hornBranch=expedition&&!atlas&&!this.rush?hornPair(this.def,next):undefined;
    if(hornBranch&&(!hornAllows(hornBranch,this.save)||
      !hornCrossing(this.def,next,hornBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    // The pasture's real ambient wind can carry a stationary newcomer back
    // over this one threshold. A return is intentional, not a room-bounce
    // from a gust. Keep the same physical lip, velocity and input elsewhere.
    if(expedition&&!atlas&&!this.rush&&cloudPasturePair(this.def,next)&&
      (!cloudPastureAllows(this.save)||!cloudPastureCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE))||
        (this.def.id===CLOUD_PASTURE_ROOM&&dir==='l'&&!this.input.down('left')))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&shearsPair(this.def,next)&&
      (!shearsAllows(this.save)||!shearsCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    if(expedition&&!atlas&&!this.rush&&satchelPair(this.def,next)&&
      (!satchelAllows(this.save)||!satchelCrossing(this.def,next,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const saltStepBranch=expedition&&!atlas&&!this.rush?saltStepPair(this.def,next):undefined;
    if(saltStepBranch&&(!saltStepAllows(saltStepBranch,this.save)||
      !saltStepCrossing(this.def,next,saltStepBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;return;
    }
    const woolBranch=expedition&&!atlas&&!this.rush?woolPair(this.def,next):undefined;
    if(woolBranch&&(!woolAllows(woolBranch,this.save)||!woolCrossing(this.def,next,woolBranch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
      return;
    }
    if(expedition&&!atlas&&!this.rush&&kilnPair(this.def,next)&&
      (!kilnAllows(this.save)||!kilnCrossing(this.def,next,dir,Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
      return;
    }
    if(expedition&&!atlas&&!this.rush&&restPair(this.def,next)&&
      (!restAllows(this.save)||!restCrossing(this.def,next,dir,Math.floor(p.cx/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
      return;
    }
    if(expedition&&!atlas&&!this.rush&&vaultPair(this.def,next)&&
      (!vaultAllows(this.save)||!vaultCrossing(this.def,next,dir,Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
      return;
    }
    if(expedition&&!atlas&&!this.rush){
      const branch=linePair(this.def,next);
      if(branch&&(!lineAllows(branch,this.save)||!lineCrossing(this.def,next,branch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
        return;
      }
    }
    if(expedition&&!atlas&&!this.rush){
      const branch=dyePair(this.def,next);
      if(branch&&(!dyeAllows(this.save)||!dyeCrossing(this.def,next,branch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
        return;
      }
    }
    const onAshPair=expedition&&!atlas&&!this.rush&&ashPair(this.def,next);
    if(onAshPair&&(!ashAllows(this.save)||!ashCrossing(this.def,next,dir,Math.floor(p.cx/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
      return;
    }
    if(expedition&&!atlas&&!this.rush){
      const branch=clayPair(this.def,next);
      if(branch&&(!clayAllows(this.save,branch)||!clayCrossing(this.def,next,branch,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE)))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
        return;
      }
    }
    if(expedition&&!atlas&&!this.rush&&wavesPair(this.def,next)&&
        (!spoorAllowed(this.save)||!wavesCrossing(this.def,next,dir,Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
      return;
    }
    if(expedition&&!atlas&&!this.rush&&spoorPair(this.def,next)&&
        (!spoorAllowed(this.save)||!spoorCrossing(this.def,next,dir,Math.floor(p.cy/TILE)))){
      b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
      return;
    }
    let opensSharifShop=false;
    if(expedition&&!atlas&&!this.rush&&isSharifShopPair(this.def,next)){
      const branch=sharifShopCrossedBranch(this.def,next,dir,oldX,p.cx,p.cy);
      if(!branch||(branch==='east'?!this.has('double'):!sharifShopOpened(this.save.flags))){
        b.x=oldX-b.w/2;b.y=oldY-b.h/2;b.vx=b.vy=0;
        return;
      }
      opensSharifShop=branch==='east'&&next.id===SHARIF_SHOP_ROOM&&!sharifShopOpened(this.save.flags);
    }
    let nx = wx - next.x * ROOM_PX_W;
    let ny = wy - next.y * ROOM_PX_H;
    const nw = (cx-next.x+1) * ROOM_PX_W;
    const nh = (cy-next.y+1) * ROOM_PX_H;
    if (dir === 'l') nx = nw - b.w - 1;
    if (dir === 'r') nx = nw - ROOM_PX_W + 1;
    if (dir === 'u') {
      ny = nh - b.h - 2;
      if (!swimming) b.vy = Math.min(b.vy, -MOVE.jumpVel * 1.25);
    }
    if (dir === 'd') ny = nh - ROOM_PX_H + 1;
    // Exact water-authorized upward seam: the left edge borders the old
    // concealed reward masonry, so use the centre of the same real aperture.
    const foldFromWool=woolBranch==='fold'&&this.def.id===WOOL_ROOM&&next.id===ASHT_FOLD_ROOM&&dir==='u';
    if(foldFromWool)nx=(ASHT_FOLD_LAYOUT.woolCollar.start[0]+.5)*TILE-b.w/2;
    const vx = b.vx;
    const vy = b.vy;
    this.roomFade = 9;
    this.fadeDir = dir;
    // прошёл тайным ходом — теперь он есть на карте
    const along = dir === 'l' || dir === 'r' ? (b.y + b.h / 2) / this.map.ph : (b.x + b.w / 2) / this.map.pw;
    const span = 3 / (dir === 'l' || dir === 'r' ? this.map.h : this.map.w);
    const hidden=roomInfos().get(this.def.id)?.hidden.find(h=>h.side===dir&&h.to===next.id&&Math.abs(h.pos-along)<span &&
      (h.edge===undefined||h.edge===(dir==='l'?cx+1-this.def.x:dir==='r'?cx-this.def.x:dir==='u'?cy+1-this.def.y:cy-this.def.y)));
    if(hidden){
      const key=hidden.key??passKey(this.def.id,next.id);
      const under=expedition&&!atlas&&!this.rush&&isUnderDropPair(this.def.id,next.id);
      const ridgeCacheHidden=expedition&&!atlas&&!this.rush&&ridgeCachePair(this.def,next)&&key===ridgeCachePassKey();
      const mirrorCacheHidden=expedition&&!atlas&&!this.rush&&mirrorCachePair(this.def,next)&&key===mirrorCachePassKey();
      const kilnCacheHidden=expedition&&!atlas&&!this.rush&&kilnCachePair(this.def,next)&&key===kilnCachePassKey();
      const shiftCacheHidden=expedition&&!atlas&&!this.rush&&shiftCachePair(this.def,next)&&key===shiftCachePassKey();
      const neonCacheHidden=expedition&&!atlas&&!this.rush&&neonCachePair(this.def,next)&&key===neonCachePassKey();
      const echoCacheHidden=expedition&&!atlas&&!this.rush&&echoCachePair(this.def,next)&&key===echoCachePassKey();
      const cloudCacheHidden=expedition&&!atlas&&!this.rush&&cloudCachePair(this.def,next)&&key===cloudCachePassKey();
      const riverCacheHidden=expedition&&!atlas&&!this.rush&&riverCachePair(this.def,next)&&key===riverCachePassKey();
      const courtCacheHidden=expedition&&!atlas&&!this.rush&&courtCachePair(this.def,next)&&key===courtCachePassKey();
      const windCacheHidden=expedition&&!atlas&&!this.rush&&windCachePair(this.def,next)&&key===windCachePassKey();
      if(!neonCacheHidden&&!echoCacheHidden&&!cloudCacheHidden&&!riverCacheHidden&&!courtCacheHidden&&!windCacheHidden&&!under&&!ridgeCacheHidden&&!mirrorCacheHidden&&!kilnCacheHidden&&!shiftCacheHidden)this.save.flags[key]=1;
      else if((this.save.flags[key]??0)<=0&&
        key===underDropSeamKey(this.def.id===FANN_ROOTS_ROOM?this.def:next,this.def.id===UNDER_DROP_ROOM?this.def:next))
        this.save.flags[key]=1;
      const campPass=expedition&&!atlas&&!this.rush&&campLedgeSealOpen(this.save)&&
        (isAuthoredPamirCamp(this.def)&&next.id==='v_ledge'||this.def.id==='v_ledge'&&isAuthoredPamirCamp(next));
      if(campPass&&!this.save.collected.includes(CAMP_LEDGE_PASSAGE_KEY)){
        this.save.collected.push(CAMP_LEDGE_PASSAGE_KEY);
        this.autosave();
      }
    }
    if (p.state==='hook') {p.state='normal';p.hookTarget=null;}
    const [oilerLeft,oilerRight]=OILER_LAYOUT.lift.oiler;
    const oilerReturn=expedition&&!atlas&&!this.rush&&dir==='u'&&isAuthoredOiler(this.def)&&
      xTile>=oilerLeft&&xTile<oilerRight+1&&oilerRepaired(this.save.flags)&&oilerLinked(next,this.def);
    const [riggerLeft,riggerRight]=RIGGER_LAYOUT.crown.rigger;
    const installFloat=expedition&&!atlas&&!this.rush&&dir==='u'&&isAuthoredRigger(this.def)&&
      xTile>=riggerLeft&&xTile<riggerRight+1&&riggerFloatReady(this.save.flags)&&
      !riggerFloatPlaced(this.save.flags)&&riggerLinked(next,this.def);
    // Both the physical reciprocal seam and real outward direction were checked above.
    const returnsAsh=onAshPair&&this.def.id===ASH_ROOM&&dir==='d'&&ashStampKnown(this.save)&&!ashReturnKnown(this.save);
    const stageDiscovery=expedition&&!atlas&&!this.rush&&dir==='r'&&underStageLinked(next,this.def)&&!this.save.visited.includes(UNDER_STAGE_ROOM);
    const clearWoolFold=expedition&&!atlas&&!this.rush&&this.def.id===ASHT_ORCHARD_ROOM&&isAuthoredAshtFold(next)&&
      this.save.flags[WOOL_FOLD_ENTERED]===1;
    const recordWoolFold=foldFromWool&&this.save.flags[WOOL_FOLD_ENTERED]!==1;
    if(recordWoolFold)this.save.flags[WOOL_FOLD_ENTERED]=1;
    else if(clearWoolFold)this.save.flags[WOOL_FOLD_ENTERED]=0;
    // Archive proof only after the real authorized Horn descent, not a quest
    // reward or an opening condition. Existing Threads saves remain native.
    const hornArrival=hornBranch==='threads'&&this.def.id===HORN_ROOM&&next.id===LAKE_THREADS_ROOM&&dir==='d';
    const recordHornArrival=hornArrival&&this.save.flags[HORN_THREADS_ENTERED]!==1;
    if(recordHornArrival)this.save.flags[HORN_THREADS_ENTERED]=1;
    // Preserve a legitimate additional address only for an imported slot
    // that cannot already use the old lower Wheel checkpoint. No mill proof.
    const recordLakeWheelArrival=lakeHornBranch==='wheel'&&this.def.id===LAKE_HORN_ROOM&&next.id===CLOUD_WHEEL_ROOM&&dir==='r'&&
      cloudWheelCheckpoint(this.save)!==CLOUD_WHEEL_ROOM&&this.save.flags[LAKE_HORN_WHEEL_ENTERED]!==1;
    const courtCacheMove=expedition&&!atlas&&!this.rush&&courtCachePair(this.def,next)&&courtCacheLinked(this.def.id===RIM_COURT_CACHE_ROOM?this.def:next,this.def.id===RIM_COURT_CACHE_ROOM?next:this.def);
    const courtEndInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_COURT_END_ROOM&&next.id===RIM_COURT_ROAD_ROOM&&courtEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const courtRoadInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_COURT_ROAD_ROOM&&next.id===HISOR_WATCH_CHANGE_ROOM&&courtRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const windCacheMove=expedition&&!atlas&&!this.rush&&windCachePair(this.def,next)&&windCacheLinked(this.def.id===RIM_WIND_CACHE_ROOM?this.def:next,this.def.id===RIM_WIND_CACHE_ROOM?next:this.def);
    const windEndInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_WIND_END_ROOM&&next.id===RIM_WIND_ROAD_ROOM&&windEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const windRoadInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_WIND_ROAD_ROOM&&next.id===PAMIR_TRACK07_ROOM&&windRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const shiftCacheMove=expedition&&!atlas&&!this.rush&&shiftCachePair(this.def,next)&&shiftCacheLinked(this.def.id===RIM_SHIFT_CACHE_ROOM?this.def:next,this.def.id===RIM_SHIFT_CACHE_ROOM?next:this.def);
    const shiftEndInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_SHIFT_END_ROOM&&next.id===RIM_SHIFT_ROAD_ROOM&&shiftEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const shiftRoadInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_SHIFT_ROAD_ROOM&&next.id===FANN_TOOLS_ROOM&&shiftRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const kilnCacheMove=expedition&&!atlas&&!this.rush&&kilnCachePair(this.def,next)&&kilnCacheLinked(this.def.id===RIM_KILN_CACHE_ROOM?this.def:next,this.def.id===RIM_KILN_ROAD_ROOM?this.def:next);
    const kilnEndInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_KILN_END_ROOM&&next.id===RIM_KILN_ROAD_ROOM&&kilnEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const kilnRoadInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_KILN_ROAD_ROOM&&next.id===KILN_ROOM&&kilnRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const mirrorCacheMove=expedition&&!atlas&&!this.rush&&mirrorCachePair(this.def,next)&&mirrorCacheLinked(this.def.id===RIM_MIRROR_CACHE_ROOM?this.def:next,this.def.id===RIM_MIRROR_ROAD_ROOM?this.def:next);
    const mirrorEndInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_MIRROR_END_ROOM&&next.id===RIM_MIRROR_ROAD_ROOM&&mirrorEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const riverCacheMove=expedition&&!atlas&&!this.rush&&riverCachePair(this.def,next)&&riverCacheLinked(this.def.id===RIM_RIVER_CACHE_ROOM?this.def:next,this.def.id===RIM_RIVER_CACHE_ROOM?next:this.def);
    const cloudCacheMove=expedition&&!atlas&&!this.rush&&cloudCachePair(this.def,next)&&cloudCacheLinked(this.def.id===RIM_CLOUD_CACHE_ROOM?this.def:next,this.def.id===RIM_CLOUD_CACHE_ROOM?next:this.def);
    const echoCacheMove=expedition&&!atlas&&!this.rush&&echoCachePair(this.def,next)&&echoCacheLinked(this.def.id===RIM_ECHO_CACHE_ROOM?this.def:next,this.def.id===RIM_ECHO_ROAD_ROOM?this.def:next);
    const echoEndInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_ECHO_END_ROOM&&next.id===RIM_ECHO_ROAD_ROOM&&echoEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const neonCacheMove=expedition&&!atlas&&!this.rush&&neonCachePair(this.def,next)&&neonCacheLinked(this.def.id===RIM_NEON_CACHE_ROOM?this.def:next,this.def.id===RIM_NEON_ROAD_ROOM?this.def:next);
    const neonEndInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_NEON_END_ROOM&&next.id===RIM_NEON_ROAD_ROOM&&neonEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const neonRoadInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_NEON_ROAD_ROOM&&next.id==='c_last_call'&&neonRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const echoRoadInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_ECHO_ROAD_ROOM&&next.id===UNDER_CUT_ROOM&&echoRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const cloudEndInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_CLOUD_END_ROOM&&next.id===RIM_CLOUD_ROAD_ROOM&&cloudEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const cloudRoadInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_CLOUD_ROAD_ROOM&&next.id===CLOUD_PASTURE_ROOM&&cloudRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const riverEndInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_RIVER_END_ROOM&&next.id===RIM_RIVER_ROAD_ROOM&&riverEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const riverRoadInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_RIVER_ROAD_ROOM&&next.id===TUGAI_MOOR_ROOM&&riverRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const mirrorRoadInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_MIRROR_ROAD_ROOM&&next.id===LAKE_CHIME_ROOM&&mirrorRoadCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const ridgeCacheMove=expedition&&!atlas&&!this.rush&&ridgeCachePair(this.def,next)&&ridgeCacheLinked(this.def.id===RIM_RIDGE_CACHE_ROOM?this.def:next,this.def.id===RIM_RIDGE_ROOM?this.def:next);
    const ridgeEndInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_RIDGE_END_ROOM&&next.id===RIM_RIDGE_ROOM&&ridgeEndCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    const ridgeInbound=expedition&&!atlas&&!this.rush&&this.def.id===RIM_RIDGE_ROOM&&next.id===AVALANCHE_RIBS_ROOM&&ridgeCrossing(this.def,next,this.save,dir,Math.floor(p.cx/TILE),Math.floor(p.cy/TILE));
    if(neonCacheMove){const outbound=next.id===RIM_NEON_CACHE_ROOM;this.neonCacheArrival=outbound;this.neonCacheInbound=!outbound;if(outbound)this.save.flags[neonCachePassKey()]=1;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.neonCacheArrival=this.neonCacheInbound=false;}if(outbound&&this.slot>=0&&!this.disposablePreview)this.autosave();}else if(neonEndInbound){this.neonEndReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.neonEndReturnArrival=false;}}else if(neonRoadInbound){this.neonRoadReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.neonRoadReturnArrival=false;}}else if(echoCacheMove){const outbound=next.id===RIM_ECHO_CACHE_ROOM;this.echoCacheArrival=outbound;this.echoCacheInbound=!outbound;if(outbound)this.save.flags[echoCachePassKey()]=1;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.echoCacheArrival=this.echoCacheInbound=false;}if(outbound&&this.slot>=0&&!this.disposablePreview)this.autosave();}else if(echoEndInbound){this.echoEndReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.echoEndReturnArrival=false;}}else if(echoRoadInbound){this.echoRoadReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.echoRoadReturnArrival=false;}}else if(cloudCacheMove){const outbound=next.id===RIM_CLOUD_CACHE_ROOM;this.cloudCacheArrival=outbound;this.cloudCacheInbound=!outbound;if(outbound)this.save.flags[cloudCachePassKey()]=1;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.cloudCacheArrival=this.cloudCacheInbound=false;}if(outbound&&this.slot>=0&&!this.disposablePreview)this.autosave();}else if(cloudEndInbound){this.cloudEndReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.cloudEndReturnArrival=false;}}else if(cloudRoadInbound){this.cloudRoadReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.cloudRoadReturnArrival=false;}}else if(riverCacheMove){const outbound=next.id===RIM_RIVER_CACHE_ROOM;this.riverCacheArrival=outbound;this.riverCacheReturnArrival=!outbound;if(outbound)this.save.flags[riverCachePassKey()]=1;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.riverCacheArrival=this.riverCacheReturnArrival=false;}if(outbound&&this.slot>=0&&!this.disposablePreview)this.autosave();}else if(riverEndInbound){this.riverEndReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.riverEndReturnArrival=false;}}else if(riverRoadInbound){this.riverRoadReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.riverRoadReturnArrival=false;}}else if(courtCacheMove){const outbound=next.id===RIM_COURT_CACHE_ROOM;this.courtCacheArrival=outbound;this.courtCacheReturnArrival=!outbound;if(outbound)this.save.flags[courtCachePassKey()]=1;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.courtCacheArrival=this.courtCacheReturnArrival=false;}if(outbound&&this.slot>=0&&!this.disposablePreview)this.autosave();}else if(courtEndInbound){this.courtEndReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.courtEndReturnArrival=false;}}else if(courtRoadInbound){this.courtRoadReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.courtRoadReturnArrival=false;}}else if(windCacheMove){const outbound=next.id===RIM_WIND_CACHE_ROOM;this.windCacheArrival=outbound;this.windCacheReturnArrival=!outbound;if(outbound)this.save.flags[windCachePassKey()]=1;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.windCacheArrival=this.windCacheReturnArrival=false;}if(outbound&&this.slot>=0&&!this.disposablePreview)this.autosave();}else if(windEndInbound){this.windEndReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.windEndReturnArrival=false;}}else if(windRoadInbound){this.windRoadReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.windRoadReturnArrival=false;}}else if(shiftCacheMove){const outbound=next.id===RIM_SHIFT_CACHE_ROOM;this.shiftCacheArrival=outbound;this.shiftCacheReturnArrival=!outbound;if(outbound)this.save.flags[shiftCachePassKey()]=1;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.shiftCacheArrival=this.shiftCacheReturnArrival=false;}if(outbound&&this.slot>=0&&!this.disposablePreview)this.autosave();}else if(shiftEndInbound){this.shiftEndReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.shiftEndReturnArrival=false;}}else if(shiftRoadInbound){this.shiftRoadReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.shiftRoadReturnArrival=false;}}else if(kilnCacheMove){const outbound=next.id===RIM_KILN_CACHE_ROOM;this.kilnCacheReturnArrival=!outbound;if(outbound)this.save.flags[kilnCachePassKey()]=1;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.kilnCacheReturnArrival=false;}if(outbound&&this.slot>=0&&!this.disposablePreview)this.autosave();}else if(kilnEndInbound){this.kilnEndReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.kilnEndReturnArrival=false;}}else if(kilnRoadInbound){this.kilnRoadReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.kilnRoadReturnArrival=false;}}else if(mirrorCacheMove){const outbound=next.id===RIM_MIRROR_CACHE_ROOM;this.mirrorCacheReturnArrival=!outbound;if(outbound)this.save.flags[mirrorCachePassKey()]=1;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.mirrorCacheReturnArrival=false;}if(outbound&&this.slot>=0&&!this.disposablePreview)this.autosave();}else if(mirrorEndInbound){this.mirrorEndReturnArrival=true;try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.mirrorEndReturnArrival=false;}}else if(mirrorRoadInbound){
      this.mirrorRoadReturnArrival=true;
      try{this.loadRoom(next.id,{x:nx,y:ny},true);}finally{this.mirrorRoadReturnArrival=false;}
    }else if(ridgeCacheMove){
      const outbound=next.id===RIM_RIDGE_CACHE_ROOM;
      this.ridgeCacheArrival=outbound;this.ridgeCacheReturnArrival=!outbound;
      if(outbound)this.save.flags[ridgeCachePassKey()]=1;
      try{this.loadRoom(next.id,{x:nx,y:ny},true);}
      finally{this.ridgeCacheArrival=this.ridgeCacheReturnArrival=false;}
      if(outbound&&this.slot>=0&&!this.disposablePreview)this.autosave();
    }else if(ridgeEndInbound){
      this.ridgeEndReturnArrival=true;
      try{this.loadRoom(next.id,{x:nx,y:ny},true);}
      finally{this.ridgeEndReturnArrival=false;}
    }else if(ridgeInbound){
      this.ridgeReturnArrival=true;
      try{this.loadRoom(next.id,{x:nx,y:ny},true);}
      finally{this.ridgeReturnArrival=false;}
    }else if(paidMoor){
      this.moorFareArrival=true;
      try{this.loadRoom(next.id,{x:nx,y:ny},true);}
      finally{this.moorFareArrival=false;}
      // The coins are spent only after reaching the exact authored paid
      // destination through the genuine physical one-way boundary.
      this.save.coins-=MOOR_FARE_COST;this.autosave();
      this.toastMsg(MOOR_WORDS[this.game.settings.lang].farePaid,'#ead4a0');
    }else this.loadRoom(next.id, { x: nx, y: ny }, true);
    if(recordLakeWheelArrival&&this.def.id===CLOUD_WHEEL_ROOM&&lakeHornWheelArrival(this.save,getRoom(LAKE_HORN_ROOM),this.def)){
      this.save.flags[LAKE_HORN_WHEEL_ENTERED]=1;this.autosave();
    }
    if(recordHornArrival)this.autosave();
    if(recordWoolFold||clearWoolFold)this.autosave();
    // Record the optional visit, not a new resting place. Death still uses the Hall samovar if chosen.
    if(stageDiscovery)this.autosave();
    if(returnsAsh&&this.def.id===CLAY_ROOM){
      this.save.flags[ASH_POTTER_MARK]=2;
      this.autosave();
    }
    if(installFloat&&this.def.id===UPPER_PIER_ROOM){
      const post=this.ents.find(e=>e instanceof RiggerFloatPost);
      if(post){
        this.save.flags[RIGGER_FLOAT]=2;
        this.autosave();
        post.placed(this);
      }
    }
    if(oilerReturn&&this.def.id===FANN_SALT_LIFT_ROOM)
      this.ents.find(e=>e instanceof FannOilerBell)?.returned(this);
    if(opensSharifShop&&this.def.id===SHARIF_SHOP_ROOM){
      this.save.flags[SHARIF_SHOP_OPEN]=1;
      this.autosave();
    }
    b.vx = vx;
    b.vy = vy;
    if (dir === 'u') {
      // вылез из ямы — встаёт на край у проёма (туда, куда смотрит), а не зависает над ним и не падает обратно
      const spot = p.state === 'swim' ? null : ledgeOnMap(this.map, b.x, b.y, b.w, b.h, p.facing);
      if (spot) {
        p.place(spot.x, spot.y);
        if (p.state === 'dash') p.state = 'normal';
        b.vx = 0;
        b.vy = -1.5;
      } else {
        // края рядом нет (шахта, вода) — подталкиваем вбок, как раньше
        b.vx = p.facing * 1.6;
      }
    }
    // по возможности сохраняем «безопасную точку» у входа
    p.safeX = b.x;
    p.safeY = b.y;
  }

  // ───────────── Урон ─────────────
  damage(n: number, fromX: number, ignoreInvuln = false): void {
    const p = this.player;
    if (this.deathT > 0 || this.respawnT > 0) return;
    if (!ignoreInvuln && (p.invuln > 0 || p.state === 'dash' || p.blinkT > 0 || p.pogoSafe > 0)) return;
    if (amuletOn(this, 'shell') && this.rng.chance(0.15)) n = 0;
    if (n > 0) this.hitsTaken++;
    this.cancelFocus();
    this.hp -= n;
    if (n >= 2 && this.hp > 0 && !this.rush) this.hintOnce('hint:heavy', 'Тяжёлый удар — два сердца. Его выдаёт красное «!!».', '#ff7aa0');
    this.hitstop = 12;
    this.flash = 6;
    this.flashColor = '#ff2a4a';
    this.hurtFx = 40;
    this.shake(5, 16);
    sound.sfx('hurt');
    if (this.game.settings.vibrate && typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(60);
    this.parts.burst(p.cx, p.cy, 14, '#ff3d6b', 2.5, this.rng, 24, 0.08);
    // осколки тени: тёмные клинья разлетаются в стороны
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + this.rng.range(-0.2, 0.2);
      this.parts.spawn(p.cx, p.cy, Math.cos(a) * this.rng.range(2.5, 4.5), Math.sin(a) * this.rng.range(2, 3.5), 22, '#140a1e', 3, 0.12, PK.SQUARE, 0.9);
    }
    if (this.hp <= 0) {
      this.die();
      return;
    }
    p.hurt(fromX, this);
  }

  hazard(): void {
    if (this.respawnT > 0 || this.deathT > 0) return;
    const p = this.player;
    this.damage(1, p.cx, true);
    if (this.deathT > 0) return;
    this.respawnT = 36;
    p.state = 'frozen';
  }

  die(): void {
    const p = this.player;
    this.deathT = 1;
    p.state = 'dead';
    this.lighting = false;
    for(const e of this.ents)if(e instanceof KilnTrial||e instanceof UnderWavesTrial||e instanceof FannWavesTrial)e.stopOnDeath();
    p.anim = 'hero_die';
    p.animT = 0;
    sound.sfx('die');
    this.save.deaths++;
    // хардкор: мир стирается сразу — закрыть вкладку во время гибели не спасёт
    if (this.permadeath && this.slot >= 0) deleteSlot(this.slot);
    // половина монет остаётся тенью на месте гибели (на лёгком — монеты при герое; в хардкоре возвращаться некому)
    const lost = this.rules.keepCoins || this.permadeath ? 0 : Math.floor(this.save.coins / 2);
    if (lost > 0) {
      this.save.dropped = { room: this.def.id, x: Math.round(p.safeX), y: Math.round(p.safeY), amount: lost };
      this.save.coins -= lost;
    }
  }

  shake(mag: number, frames: number): void {
    this.cam.shake(mag * this.shakeScale, frames);
  }

  /** Отложить подпись: её нарисуют после переднего плана и света, чтобы текст ничем не закрывался. */
  label(draw: (ctx: CanvasRenderingContext2D) => void): void {
    this.labels.push(draw);
  }

  /** Охота егеря: тени, прогнанные в Тигровой балке, пока поручение взято. */
  questKill(): void {
    if (this.save.flags['q:hunt'] !== 1 || this.def.zone !== 'tugai') return;
    const n = (this.save.flags['qk:hunt'] ?? 0) + 1;
    if (n > HUNT_GOAL) return;
    this.save.flags['qk:hunt'] = n;
    this.toastMsg(n >= HUNT_GOAL ? 'Дюжина! В балке тихо. Егерь ждёт на кордоне.' : `Балка тише: ${n} из ${HUNT_GOAL}`, '#c8d85a');
  }

  /** Текст может содержать {действия} — подставятся клавиши, которыми игрок играет сейчас. */
  toastMsg(text: string, color = '#f4ecd8'): void {
    if (text.includes('{')) {
      this.toast = { text: fillKeys(text, this.input), t: 0, color, raw: text };
      this.toastRev = this.input.labelRev;
    } else this.toast = { text, t: 0, color };
  }

  /** Прервать вдох света (урон, отпустил кнопку, сбили с ног). */
  cancelFocus(): void {
    if (this.focusT === 0) return;
    this.focusT = 0;
    if (this.player.state === 'frozen' && this.respawnT === 0) this.player.state = 'normal';
  }

  /** Сколько кадров длится вдох света. Пиала Чашмы лечит три сердца, но пить её дольше. */
  focusFrames(): number {
    const base = amuletOn(this, 'quick') ? 44 : 54;
    return amuletOn(this, 'bowl') ? Math.round(base * 1.6) : base;
  }

  /** Вдох света: держишь кнопку на земле — один заряд света становится сердцем. */
  private updateFocus(): void {
    const p = this.player;
    const FOCUS = this.focusFrames();
    const want = this.input.down('heal');
    if (this.focusT > 0) {
      if (!want || p.state !== 'frozen' || this.deathT > 0) {
        this.cancelFocus();
        return;
      }
      this.focusT++;
      this.light = Math.max(0, this.light - 1 / FOCUS);
      p.anim = 'hero_cast';
      // искры света стягиваются к груди
      if (this.focusT % 2 === 0) {
        const a = this.rng.range(0, Math.PI * 2);
        const r = this.rng.range(18, 30);
        const sp = r / 16;
        this.parts.spawn(p.cx + Math.cos(a) * r, p.cy + Math.sin(a) * r, -Math.cos(a) * sp, -Math.sin(a) * sp, 16, this.focusT > FOCUS * 0.6 ? '#ffffff' : '#ffd46b', this.focusT % 6 === 0 ? 2 : 1, 0, PK.GLOW, 1);
      }
      if (this.focusT >= FOCUS) {
        this.heal(amuletOn(this, 'bowl') ? 3 : 1);
        this.light = Math.max(0, Math.round(this.light * 100) / 100);
        sound.sfx('healed');
        this.flash = 4;
        this.flashColor = '#fff3c4';
        this.parts.burst(p.cx, p.cy - 2, 18, '#fff3c4', 2.4, this.rng, 26, 0.02, 1, PK.GLOW);
        for (let i = 0; i < 6; i++) this.parts.spawn(p.cx + this.rng.range(-6, 6), p.cy, 0, this.rng.range(-1.4, -0.6), 30, '#ff7aa0', 2, -0.01, PK.GLOW, 0.97);
        // держишь дальше — следующий вдох, если есть свет и рана
        if (this.light >= 1 && this.hp < this.maxHearts) {
          this.focusT = 1;
          sound.sfx('focus');
        } else this.cancelFocus();
      }
      return;
    }
    if (!want) return;
    const pressed = this.input.pressed('heal');
    if (p.state !== 'normal' || !p.onGround || this.attack) return;
    if (this.hp >= this.maxHearts) {
      if (pressed) this.toastMsg('Ран нет — свет побережём.', '#ffd46b');
      return;
    }
    if (this.light < 1) {
      if (pressed) this.toastMsg('Мало света для вдоха. Бей теней.', '#ffd46b');
      return;
    }
    this.focusT = 1;
    p.state = 'frozen';
    p.stateT = 0;
    p.body.vx *= 0.3;
    sound.sfx('focus');
  }

  heal(n: number): void {
    this.hp = Math.min(this.maxHearts, this.hp + n);
  }

  gainLight(n: number): void {
    this.light = Math.min(this.save.lightMax, this.light + n);
  }

  // ───────────── Бой ─────────────
  private updateCombat(): void {
    const p = this.player;
    const inp = this.input;
    if (this.attackCd > 0) this.attackCd--;
    if (this.comboT > 0) this.comboT--;
    else this.comboN = 0;
    if (this.castCd > 0) this.castCd--;
    const canAct = p.state === 'normal' || p.state === 'swim';
    if (inp.pressed('attack')) this.attackBuf = 8;
    else if (this.attackBuf > 0) this.attackBuf--;
    if (canAct && this.attackBuf > 0 && this.attackCd <= 0) {
      this.attackBuf = 0;
      this.attack=nativeStartMelee(p,inp,this.comboN);
      const {dir,combo}=this.attack;
      this.attackCd = amuletOn(this, 'quick') ? 14 : 18;
      this.comboN = combo + 1;
      this.comboT = 32;
      p.attackLock = 10;
      p.anim = dir === 'up' ? 'hero_atkup' : dir === 'down' ? 'hero_atkdown' : `hero_atk${combo + 1}a`;
      p.animT = 0;
      sound.sfx('swing', 1 + combo * 0.12);
    }
    // выпад: удар, нажатый прямо в рывке (не из буфера) — длинный укол по ходу движения
    if (p.state === 'dash' && !p.dashUp && inp.pressed('attack') && !this.attack) {
      this.attackBuf = 0;
      this.attack = { t: 0, dir: 'side', combo: 1, facing: p.dashDir, hit: new Set(), pogoDone: false, kind: 'thrust' };
      this.attackCd = 20;
      this.comboN = 0;
      p.attackLock = 12;
      p.anim = 'hero_atk2b';
      p.animT = 0;
      sound.sfx('thrust');
      this.hintOnce('hint:thrust', '');
    }
    // замах: держишь удар — копится тяжёлый; отпустил — бьёт
    if (p.state === 'hurt' || p.state === 'dead' || this.focusT > 0) this.chargeT = 0;
    else if (inp.down('attack')) {
      if (canAct && !this.attack) {
        this.chargeT++;
        if (this.chargeT === CHARGE_T) {
          sound.sfx('charged');
          this.ring(p.cx, p.cy, 18, '#fff3c4', 14);
        } else if (this.chargeT === 8) sound.sfx('charge');
        if (this.chargeT > 8 && this.chargeT < CHARGE_T && this.time % 3 === 0) {
          // свет стекается к клинку
          const an = this.vrng.range(0, Math.PI * 2);
          const d = this.vrng.range(14, 24);
          this.parts.spawn(p.cx + Math.cos(an) * d, p.cy + Math.sin(an) * d, -Math.cos(an) * 1.1 + p.body.vx, -Math.sin(an) * 1.1 + p.body.vy, 14, '#ffd46b', 1, 0, PK.GLOW, 0.96);
        }
      }
    } else {
      if (this.chargeT >= CHARGE_T && canAct && !this.attack) {
        let dir: AttackState['dir'] = 'side';
        if (inp.down('up')) dir = 'up';
        else if (inp.down('down') && !p.onGround) dir = 'down';
        this.attack = { t: 0, dir, combo: 2, facing: p.facing, hit: new Set(), pogoDone: false, kind: 'heavy' };
        this.attackCd = 24;
        this.attackBuf = 0;
        this.comboN = 0;
        p.attackLock = 14;
        p.anim = dir === 'up' ? 'hero_atkup' : dir === 'down' ? 'hero_atkdown' : 'hero_atk3a';
        p.animT = 0;
        // короткий шаг вперёд вместе с ударом: вес есть, а в тело врага не вносит (под водой — без него)
        if (dir === 'side' && !p.inWater) p.body.vx += p.facing * 1.2;
        this.shake(1.5, 5);
        sound.sfx('heavy');
        this.save.flags['hint:charge'] = 1;
      }
      this.chargeT = 0;
    }
    if (canAct && inp.pressed('cast') && this.castCd <= 0) {
      const cost = amuletOn(this, 'lens') ? 0.75 : 1;
      if (this.light >= cost) {
        this.light -= cost;
        this.castCd = 22;
        const ent = spawnEntity({ type: 'lightbolt', x: 0, y: 0, dir: p.facing, px: p.cx + p.facing * 8, py: p.cy - 2 }, this);
        if (ent) this.ents.push(ent);
        p.anim = 'hero_cast';
        p.animT = 0;
        p.attackLock = 12;
        p.recoil = -p.facing * 0.6;
        sound.sfx('cast');
      } else {
        this.toastMsg('Мало света. Бей теней — свет вернётся.', '#ffd46b');
        this.castCd = 30;
      }
    }
    const a = this.attack;
    if (!a) return;
    a.t++;
    if (a.dir === 'side' && a.t === 4) p.anim = `hero_atk${a.combo + 1}b`;
    if (a.t > 14) {
      this.attack = null;
      return;
    }
    // удар вниз бьёт с первого же кадра и дольше обычного: в падении нет времени на замах
    if (!nativeMeleeWindow(a)) return;
    const box = this.attackBox(a);
    let hitSomething = false;
    for (const e of this.ents) {
      const ok=nativeMeleeHit(this,a,e,box,amuletOn(this,'blade'));
      if(ok===undefined)continue;
      if (ok) {
        hitSomething = true;
        if (!(e instanceof FannWaveShade||e instanceof RimRidgeCapricorn||e instanceof RimEchoEndTrial) && ++this.hitsN === 8 && !this.rush && !this.bossActive) this.hintOnce('hint:charge', 'Держи {attack} и отпусти — тяжёлый удар.');
        this.hitstop = Math.max(this.hitstop, a.kind === 'heavy' ? 9 : a.combo === 2 ? 6 : 4);
        if (a.kind === 'heavy') {
          this.shake(3, 9);
          this.ring(e.cx, e.cy, 34, '#fff3c4', 16);
        }
        if(!(e instanceof UnderWavesShadow||e instanceof FannWaveShade||e instanceof RimRidgeCapricorn||e instanceof RimEchoEndTrial))this.gainLight(amuletOn(this, 'moth') ? 0.5 : 0.34);
        this.parts.burst(e.cx, e.cy, 8, '#fff3c4', 2.2, this.rng, 14, 0.05, 1, PK.GLOW);
        this.impact((e.cx + p.cx) / 2 + (a.dir === 'side' ? a.facing * 6 : 0), a.dir === 'side' ? e.cy : (e.cy + p.cy) / 2, a.dir === 'side' ? a.facing : 0);
        // искры летят по направлению удара
        const fx = a.dir === 'side' ? a.facing : 0;
        const fy = a.dir === 'up' ? -1 : a.dir === 'down' ? 1 : 0;
        for (let i = 0; i < 6; i++) {
          const sp = this.rng.range(2.5, 5);
          this.parts.spawn(e.cx, e.cy, fx * sp + this.rng.range(-1.2, 1.2) * (fx ? 0.6 : 1.4), fy * sp + this.rng.range(-1.2, 1.2) * (fy ? 0.6 : 1), 10, '#ffffff', 2, 0.05, PK.GLOW, 0.86);
        }
        if (a.combo === 2) this.shake(2, 6);
        if (e.solidHit) sound.sfx('clink');
      }
    }
    // отскок от шипов — умение из святилища; сам удар вниз и отскок от врагов есть с самого начала
    if (a.dir === 'down' && !a.pogoDone && this.has('pogo') && this.map.touches(box.x, box.y, box.w, box.h, T.SPIKE)) {
      hitSomething = true;
      sound.sfx('clink');
    }
    // ломаемые стены
    const bx0 = Math.floor(box.x / TILE);
    const by0 = Math.floor(box.y / TILE);
    const bx1 = Math.floor((box.x + box.w - 1) / TILE);
    const by1 = Math.floor((box.y + box.h - 1) / TILE);
    for (let ty = by0; ty <= by1; ty++)
      for (let tx = bx0; tx <= bx1; tx++) {
        if (this.map.get(tx, ty) === T.BREAK) this.breakWall(tx, ty);
      }
    if (hitSomething) {
      if (a.dir === 'down' && !a.pogoDone) {
        a.pogoDone = true;
        p.pogo();
        // отскочил — следующий удар вниз готов почти сразу, а враг под ногами не ранит касанием
        this.attackCd = Math.min(this.attackCd, 10);
        p.pogoSafe = 12;
        this.event('pogo', p.cx, p.bottom);
      } else if (a.dir === 'side' && a.kind !== 'thrust') p.recoil = -a.facing * (a.kind === 'heavy' ? 2 : 1.2);
    }
  }

  /** Подсказка один раз за сохранение. */
  hintOnce(flag: string, text: string, color = '#ffd46b'): void {
    if (this.save.flags[flag]) return;
    this.save.flags[flag] = 1;
    if (text) this.toastMsg(text, color);
  }

  /** Кольцо вдоха света вокруг героя. */
  private renderFocus(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    if (this.focusT <= 0) return;
    const p = this.player;
    const FOCUS = this.focusFrames();
    const k = Math.min(1, this.focusT / FOCUS);
    const x = Math.round(p.cx - camX);
    const y = Math.round(p.cy - camY) - 1;
    const r = 22 - k * 12;
    ctx.globalAlpha = 0.25 + k * 0.6;
    ctx.strokeStyle = k > 0.8 ? '#ffffff' : '#ffd46b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x + 0.5, y + 0.5, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** Ударная волна-кольцо (косметика). */
  ring(x: number, y: number, r: number, color: string, max = 30): void {
    this.rings.push({ x, y, t: 0, max, r, color });
  }

  private renderRings(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    for (const g of this.rings) {
      if (g.t >= g.max) continue;
      const k = g.t / g.max;
      const rad = g.r * (1 - Math.pow(1 - k, 3));
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.strokeStyle = g.color;
      ctx.lineWidth = Math.max(1, Math.round(4 * (1 - k)));
      ctx.beginPath();
      ctx.arc(Math.round(g.x - camX) + 0.5, Math.round(g.y - camY) + 0.5, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** Белая звезда попадания на 7 кадров. */
  impact(x: number, y: number, dir: number): void {
    const i = (this.impactN++ % 8) * 4;
    this.impacts[i] = x;
    this.impacts[i + 1] = y;
    this.impacts[i + 2] = 7;
    this.impacts[i + 3] = dir;
  }

  private renderImpacts(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    const im = this.impacts;
    for (let i = 0; i < im.length; i += 4) {
      const t = im[i + 2]!;
      if (t <= 0) continue;
      const x = Math.round(im[i]! - camX);
      const y = Math.round(im[i + 1]! - camY);
      const k = t / 7;
      const L = Math.round(4 + (1 - k) * 10);
      const W = t > 4 ? 2 : 1;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - L, y - (W >> 1), L * 2 + 1, W);
      ctx.fillRect(x - (W >> 1), y - Math.round(L * 0.6), W, Math.round(L * 1.2) + 1);
      if (t > 4) {
        ctx.fillStyle = '#fff3c4';
        ctx.fillRect(x - 2, y - 2, 5, 5);
      }
    }
    ctx.globalAlpha = 1;
  }

  attackBox(a: AttackState): { x: number; y: number; w: number; h: number } {
    return nativeAttackBox(this.player,a,amuletOn(this,'long')?8:0);
  }

  /** Тропа чайханщиков: перенестись к чайхане, где герой уже бывал. */
  travel(id: string): void {
    if(expedition&&!atlas&&!this.rush&&!expeditionLegacyTravelReady(id,this.save)){sound.sfx('deny');return;}
    if(expedition&&!atlas&&!this.rush&&id===RIM_NEON_END_ROOM&&!neonEndTravelReady(this.save,getRoom)){sound.sfx('deny');return;}
    if(expedition&&!atlas&&!this.rush&&id===RIM_CLOUD_END_ROOM&&!cloudEndTravelReady(this.save,getRoom)){sound.sfx('deny');return;}
    if(expedition&&!atlas&&!this.rush&&id===RIM_RIVER_END_ROOM&&!riverEndTravelReady(this.save,getRoom)){sound.sfx('deny');return;}
    if(expedition&&!atlas&&!this.rush&&id===RIM_WIND_END_ROOM&&!windEndTravelReady(this.save,getRoom)){sound.sfx('deny');return;}
    const authoredArch=expedition&&!atlas&&!this.rush&&id===SHARIF_ARCH_ROOM;
    if(authoredArch&&!sharifArchTravelReady(this.save.visited,getRoom(id),getRoom(RESONANCE_LIFT_ROOM))){
      sound.sfx('deny');
      return;
    }
    if(expedition&&!atlas&&!this.rush&&id===UNDER_STAGE_ROOM){
      sound.sfx('deny');
      return;
    }
    if(expedition&&!atlas&&!this.rush&&id===UNDER_HALL_ROOM&&
      !underHallTravelReady(this.save.visited,getRoom(id),getRoom(UNDER_DROP_ROOM))){
      sound.sfx('deny');
      return;
    }
    if (expedition && !atlas && ((id === CAVE_MOUTH_ROOM && caveMouthCheckpoint(this.save.flags) !== id) ||
      (id === FANN_ROOTS_ROOM && rootsCheckpoint(this.save.flags) !== id) ||
      (id === HISOR_GATE_ROOM && (!this.save.visited.includes(id) ||
        hisorGateCheckpoint(this.save,getRoom(id),getRoom(HISOR_GATE_ALLEY)) !== id)))) {
      sound.sfx('deny');
      return;
    }
    // Loading may record a zone split, a restored flag or a lake return
    // before the samovar assigns the destination checkpoint. Commit all of
    // these together, never an intermediate save still pointing to departure.
    const atomic=expedition&&!atlas&&!this.rush&&!this.disposablePreview&&this.slot>=0&&this.travelSavePending==null;
    if(atomic)this.travelSavePending=false;
    let flush=false;
    try {
      this.modal = null;
      if(authoredArch)this.save.room=this.save.saveId=id;
      this.loadRoom(id, 'save');
      this.roomFade = 26;
      this.fadeDir = '';
      for (const e of this.ents) if (e instanceof SavePoint) e.arrive(this);
      if(atomic)flush=this.travelSavePending===true;
    } finally {
      if(atomic)this.travelSavePending=null;
    }
    if(flush)this.autosave();
    this.toastMsg(authoredArch||expedition&&!atlas&&!this.rush&&id===RIM_NEON_END_ROOM?CAMP_REST_WORDS[this.game.settings.lang].saved:`${this.def.name ?? this.zone.name}. Чай уже налит.`, '#ffd46b');
    if (!this.disposablePreview&&(id!==RIM_NEON_END_ROOM||this.slot>=0)) unlockAchievement('traveller');
  }

  /** Печать на ломкой стене: поддаётся только с одной стороны (тайный ход, который открывают изнутри). */
  private sealAt(tx: number, ty: number): EntDef | null {
    for (const e of this.room.ents) {
      if (e.type !== 'seal') continue;
      if (tx >= e.x && tx < e.x + Number(e.w ?? 1) && ty >= e.y && ty < e.y + Number(e.h ?? 2)) return e;
    }
    return null;
  }

  /** Стоит ли герой с той стороны, с которой печать ломается. */
  private sealOpenFrom(e: EntDef): boolean {
    const p = this.player;
    const x0 = e.x * TILE;
    const y0 = e.y * TILE;
    const x1 = x0 + Number(e.w ?? 1) * TILE;
    const y1 = y0 + Number(e.h ?? 2) * TILE;
    switch (e.side) {
      case 'left':
        return p.cx < x0;
      case 'right':
        return p.cx > x1;
      case 'up':
        return p.cy < y0;
      default:
        return p.cy > y1;
    }
  }

  private thudT = 0;
  /** Удар по печати не с той стороны: глухой звук и пыль — стена есть, но не отсюда. */
  private sealThud(tx: number, ty: number): void {
    if (this.thudT > this.time) return;
    this.thudT = this.time + 24;
    sound.sfx('land', 0.55, 0.7);
    this.parts.burst(tx * TILE + 8, ty * TILE + 8, 4, this.zone.rock[2], 1.2, this.rng, 24, 0.1, 1);
    this.shake(1, 4);
    if (!this.rush) this.hintOnce('hint:seal', 'Глухо. Завалено с той стороны.', '#c8b8a0');
  }

  breakWall(tx: number, ty: number): void {
    // Raking a sword sideways while traversing the old shared Hall must not
    // open the quarry hatch. Purely optional: no world gate or ability changes.
    if(expedition&&!atlas&&!this.rush&&ty===MASONS_LID.y&&tx>=MASONS_LID.left&&tx<=MASONS_LID.right&&
      hasMasonsRest(this.def)&&!strikesMasonsLid(this.attack?.dir,this.player.onGround,this.player.bottom,ty*TILE))return;
    const tally=expedition&&!atlas&&!this.rush&&shearsTallyWall(this.def,tx,ty);
    // The high dowel only protrudes from the rack side. Ordinary walking,
    // down/up swings and attacks from the lower floor never open it.
    if(tally&&(this.player.onGround||this.attack?.dir!=='side'||this.attack.facing!==-1||this.player.cx<(tx+1)*TILE))return;
    const seal = this.sealAt(tx, ty);
    const campSeal=expedition&&!atlas&&!this.rush&&isAuthoredPamirCamp(this.def)&&
      seal?.x===CAMP_LEDGE_SEAL.x&&seal.y===CAMP_LEDGE_SEAL.y;
    const [towerX,towerTop,towerBottom]=HISOR_TOWER_LAYOUT.seal;
    const towerSeal=expedition&&!atlas&&!this.rush&&tx===towerX&&ty>=towerTop&&ty<=towerBottom&&
      seal?.x===towerX&&seal.y===towerTop&&seal.side==='right'&&Number(seal.w??1)===1&&Number(seal.h??2)===2&&
      hisorTowerStorySeal(this.def);
    if (seal && (!this.sealOpenFrom(seal)||campSeal&&(!this.has('double')||!this.player.onGround||this.attack?.dir!=='side'||this.player.facing!==-1)||
      towerSeal&&(this.attack?.dir!=='side'||this.attack.facing!==-1))) {
      this.sealThud(tx, ty);
      return;
    }
    const [clayX,clayTop,,clayBottom]=CLAY_LAYOUT.plug;
    const clayPlug=expedition&&!atlas&&!this.rush&&tx===clayX&&ty>=clayTop&&ty<=clayBottom&&claySkin(this.def);
    if(clayPlug&&(this.attack?.dir!=='side'||this.attack.facing!==-1||this.player.cx<=(tx+1)*TILE))return;
    const hallSkin=expedition&&!atlas&&!this.rush&&tx===UNDER_HALL_CACHE_SKIN.x&&
      ty>=UNDER_HALL_CACHE_SKIN.top&&ty<=UNDER_HALL_CACHE_SKIN.bottom&&underHallCacheSkin(this.def);
    const [plugX,plugTop,,plugBottom]=SPOOR_LAYOUT.plug;
    const spoorPlug=expedition&&!atlas&&!this.rush&&tx===plugX&&ty>=plugTop&&ty<=plugBottom&&isAuthoredSpoor(this.def)&&
      this.def.rows[plugTop]?.[plugX]==='%'&&this.def.rows[plugBottom]?.[plugX]==='%';
    // ломаем связную группу ломких тайлов
    const stack: [number, number][] = [[tx, ty]];
    let n = 0;
    while (stack.length && n < 64) {
      const [x, y] = stack.pop()!;
      if (this.map.get(x, y) !== T.BREAK) continue;
      if (x < 0 || y < 0 || x >= this.map.w || y >= this.map.h) continue;
      this.map.set(x, y, T.EMPTY);
      n++;
      this.parts.burst(x * TILE + 8, y * TILE + 8, 6, this.zone.rock[3], 2.5, this.rng, 30, 0.15, 2);
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    if((towerSeal||clayPlug)&&!n)return;
    const key = `wall:${this.def.id}:${tx},${ty}`;
    if (!this.save.collected.includes(key)) this.save.collected.push(key);
    if(campSeal&&n){
      this.save.flags[CAMP_LEDGE_SEAL_FLAG]=1;
      this.autosave();
    }else if(hallSkin&&n)this.autosave();
    if((spoorPlug||towerSeal||clayPlug||tally)&&n)this.autosave();
    this.rebake();
    this.shake(3, 10);
    sound.sfx('break');
  }

  /**
   * Земля комнаты до запечки: открытые швы, осушенный трюм, уже сломанные стены. Возвращает маску задней стены.
   * Общая для входа в комнату и для расчёта соседних стен заранее — тайлы обязаны совпасть.
   */
  private shapeTerrain(def: RoomDef, room: ParsedRoom): Uint8Array {
    const { map } = room;
    openSeams(def,map);
    // Isolated bilge beneath the cabin. Never mutate the shared atlas rows.
    if (expedition && def.id === 'l_wreck' && this.save.flags.l_hold_drained) {
      for (let y=13;y<=16;y++) for (let x=8;x<=12;x++) map.set(x,y,T.EMPTY);
    }
    const autoBack = !!def.indoor;
    let back = room.back;
    if (autoBack) {
      back = new Uint8Array(back.length);
      for (let i = 0; i < back.length; i++) back[i] = map.data[i] === T.SOLID ? 0 : 1;
    }
    // уже разбитые стены остаются разбитыми
    for (const k of this.save.collected) {
      if (!k.startsWith(`wall:${def.id}:`)) continue;
      const [bx, by] = k.slice(k.lastIndexOf(':') + 1).split(',').map(Number) as [number, number];
      // For the new Hall slab, only the three canonical wall identities
      // can restore a broken group. Older unrelated wall keys keep their
      // existing migration behaviour.
      if(!masonsWallRestoreAllowed(def,k,bx,by)||!shearsTallyRestoreAllowed(def,k,bx,by))continue;
      const stack: [number, number][] = [[bx, by]];
      for (let n = 0; stack.length && n < 256; n++) {
        const [x, y] = stack.pop()!;
        if (map.get(x, y) !== T.BREAK) continue;
        map.set(x, y, T.EMPTY);
        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
    }
    if(expedition&&!atlas&&!this.rush&&underHallCacheSkin(def)&&underHallCacheOpeningKnown(this.save.collected)){
      const {x,top,bottom}=UNDER_HALL_CACHE_SKIN;
      for(let y=top;y<=bottom;y++)if(map.get(x,y)===T.BREAK)map.set(x,y,T.EMPTY);
    }
    if(expedition&&!atlas&&!this.rush&&isAuthoredPamirCamp(def)&&campLedgeSealOpen(this.save)){
      const s=CAMP_LEDGE_SEAL;
      for(let y=s.y;y<s.y+s.h;y++)if(map.get(s.x,y)===T.BREAK)map.set(s.x,y,T.EMPTY);
    }
    return back;
  }

  /** Средний план комнаты. На аренах стражей его нет: там ничто не отвлекает от боя. */
  private planScene(back: Uint8Array | null): ScenePlan | null {
    // The authored Gallery shares an ID with the archive painter; select it before that fallback.
    const forkRoomArt = expedition && !atlas && !this.rush
      ? this.def.id===SURVEY_FORK_ROOM
        ? expeditionTugaiForkArchitecture(this.def,getRoom(SURVEY_LOOKOUT_ROOM))
        : this.def.id===SURVEY_LOOKOUT_ROOM
          ? expeditionLookoutForkBraces(this.def,getRoom(SURVEY_FORK_ROOM))
          : undefined
      : undefined;
    const lookoutArt = this.def.id===SURVEY_LOOKOUT_ROOM && forkRoomArt
      ? expeditionSurveyLookoutArchitecture(this.def)
      : undefined;
    const nativeForkArt:typeof forkRoomArt = lookoutArt && forkRoomArt
      ? (ctx,glows)=>{lookoutArt(ctx,glows);forkRoomArt(ctx,glows);}
      : forkRoomArt;
    const denArt = expedition && !atlas && !this.rush
      ? this.def.id===TUGAI_DEN_ROOM ? expeditionTugaiDenArchitecture(this.def)
        : this.def.id===TUGAI_POPLARS_ROOM ? expeditionGroveWithDenArchitecture(this.def,getRoom(TUGAI_DEN_ROOM))
          : undefined
      : undefined;
    const oxbowArt = expedition && !atlas && !this.rush
      ? this.def.id===TUGAI_POPLARS_ROOM
        ? expeditionGroveWithOxbowArchitecture(this.def,getRoom('t_oxbow'),denArt??expeditionTugaiPoplarsArchitecture(this.def))
        : this.def.id==='t_oxbow' ? expeditionTugaiOxbowArchitecture(this.def,getRoom(TUGAI_POPLARS_ROOM))
          : undefined
      : undefined;
    const heartArt = expedition && !atlas && !this.rush
      ? this.def.id===TUGAI_HEART_ROOM ? expeditionTugaiHeartArchitecture(this.def)
        : this.def.id===TUGAI_OXBOW_ROOM ? expeditionOxbowHeartCrown(this.def,getRoom(TUGAI_HEART_ROOM),oxbowArt)
          : undefined
      : undefined;
    const ashtTrailArt=expedition&&!atlas&&!this.rush
      ? this.def.id===ASHT_PASTURE_ROOM ? expeditionAshtPastureArchitecture(this.def)
        : expeditionAshtCampArchitecture(this.def) ?? expeditionAshtSaltArchitecture(this.def) ?? expeditionAshtOrchardArchitecture(this.def) ?? expeditionAshtFoldArchitecture(this.def) ?? expeditionAshtTrailPastureBank(this.def,getRoom(ASHT_PASTURE_ROOM),expeditionAshtTrailArchitecture(this.def))
      : undefined;
    const galleryArt = expedition && !atlas && !this.rush
      ? expeditionObservatoryShutterArchitecture(this.def) ?? expeditionObservatoryBeaconArchitecture(this.def) ?? expeditionWatchSaddleArchitecture(this.def) ?? expeditionTugaiPoplarsArchitecture(this.def) ?? expeditionTugaiSwampArchitecture(this.def)
      : undefined;
    const oldUnderArt = expedition && !atlas && !this.rush
      ? underWavesArchitecture(this.def,getRoom(RETAKE_ROOM),getRoom(UNDER_WAVES_ROOM),
        retakeArchitecture(this.def,getRoom(RETAKE_ROOM),{chalk:getRoom(CHALK_ROOM),stage:getRoom(UNDER_STAGE_ROOM)},
          chalkArchitecture(this.def,getRoom(FRAME_ROOM),getRoom(CHALK_ROOM),
            frameArchitecture(this.def,getRoom(UNDER_HALL_ROOM),getRoom(FRAME_ROOM),
              expeditionUnderDropArchitecture(this.def) ?? expeditionUnderHallArchitecture(this.def) ?? expeditionUnderStageArchitecture(this.def))))) : undefined;
    const cutUnderArt=expedition&&!atlas&&!this.rush
      ? underCutArchitecture(this.def,getRoom(UNDER_CUT_ROOM),{waves:getRoom(UNDER_WAVES_ROOM),chalk:getRoom(CHALK_ROOM)},oldUnderArt)
      : oldUnderArt;
    const underArt=expedition&&!atlas&&!this.rush
      ? underLampArchitecture(this.def,getRoom(UNDER_LAMP_ROOM),{cut:getRoom(UNDER_CUT_ROOM),frame:getRoom(FRAME_ROOM)},cutUnderArt)
      : cutUnderArt;
    const resonanceArt=expedition&&!atlas&&!this.rush?
      expeditionResonanceLiftArchitecture(this.def) ?? expeditionSharifArchArchitecture(this.def) ??
      expeditionSharifShopArchitecture(this.def) ?? waterGaugeSillArchitecture(this.def) ?? fannOilerArchitecture(this.def) ?? lakeRiggerArchitecture(this.def) ?? lakeSpyglassArchitecture(this.def) ?? flumeArchitecture(this.def):undefined;
    const roomArt = resonanceArt || underArt || ashtTrailArt || nativeForkArt || heartArt || oxbowArt || denArt || galleryArt || (expedition && (stairArchitecture(this.def) ?? watchArchitecture(this.def) ?? yardArchitecture(this.def) ?? hallArchitecture(this.def) ?? (!atlas ? frescoHallArchitecture(this.def) : undefined) ?? shrineArchitecture(this.def) ?? courtArchitecture(this.def) ?? templeArchitecture(this.def) ?? railArchitecture(this.def) ?? daylightArchitecture(this.def) ?? (!atlas ? measureWorkshopArchitecture(this.def) ?? measurePivotArchitecture(this.def) : undefined) ?? marketArchitecture(this.def) ?? cryptArchitecture(this.def) ?? bronzeArchitecture(this.def) ?? deepRuinArchitecture(this.def) ?? edictArchitecture(this.def) ?? clothVaultArchitecture(this.def) ?? westGateArchitecture(this.def) ?? gateInsideArchitecture(this.def) ?? cisternArchitecture(this.def) ?? namesArchitecture(this.def) ?? caveMouthArchitecture(this.def) ?? crystalGalleryArchitecture(this.def) ?? (!atlas ? dripArchitecture(this.def) ?? undergroundPoolArchitecture(this.def) ?? chasmArchitecture(this.def) : undefined) ?? wingSanctuaryArchitecture(this.def) ?? fannMazeArchitecture(this.def) ?? fannRootsArchitecture(this.def) ?? fannAscentArchitecture(this.def) ?? fannGalleryArchitecture(this.def) ?? (!atlas && (expeditionReedSeaArchitecture(this.def) ?? expeditionTugaiEdgeArchitecture(this.def) ?? expeditionSurveyLookoutArchitecture(this.def) ?? expeditionPamirScreeArchitecture(this.def) ?? expeditionObservatoryArchitecture(this.def) ?? expeditionDomeEavesArchitecture(this.def) ?? expeditionPamirPeakArchitecture(this.def) ?? expeditionPamirChasmArchitecture(this.def) ?? expeditionReliefShelterArchitecture(this.def) ?? expeditionReturnVaneArchitecture(this.def) ?? expeditionReliefWinchArchitecture(this.def) ?? expeditionWindLedgeArchitecture(this.def) ?? expeditionWatchBoardArchitecture(this.def) ?? ordinaryLadderArchitecture(this.def) ?? waterlineRockArchitecture(this.def) ?? fannEchoArchitecture(this.def) ?? fannWellArchitecture(this.def) ?? fannDarkArchitecture(this.def) ?? fannDrainArchitecture(this.def) ?? fannSiphonArchitecture(this.def) ?? fannBellowsArchitecture(this.def))))) || pamirArchitecture(this.def.id, expedition);
    const trackArt=expedition&&!atlas&&!this.rush&&this.def.id!==WATCH_REAR_ROOM?pamirTrackArchitecture(this.def,getRoom(WATCH_REAR_ROOM),getRoom(PAMIR_TRACK_ROOM),roomArt||undefined):roomArt;
    const gustArt=expedition&&!atlas&&!this.rush?pamirTrackGustArchitecture(this.def,getRoom(PAMIR_TRACK_ROOM),getRoom(PAMIR_TRACK02_ROOM),trackArt||undefined):trackArt;
    const mittenArt=expedition&&!atlas&&!this.rush?pamirTrackMittenArchitecture(this.def,getRoom(PAMIR_TRACK02_ROOM),getRoom(PAMIR_TRACK03_ROOM),gustArt||undefined):gustArt;
    const overhangArt=expedition&&!atlas&&!this.rush?pamirTrackOverhangArchitecture(this.def,getRoom(PAMIR_TRACK03_ROOM),getRoom(PAMIR_TRACK04_ROOM),mittenArt||undefined):mittenArt;
    const iceReboundArt=expedition&&!atlas&&!this.rush?pamirTrackIceReboundArchitecture(this.def,getRoom(PAMIR_TRACK04_ROOM),getRoom(PAMIR_TRACK05_ROOM),overhangArt||undefined):overhangArt;
    const ringsArt=expedition&&!atlas&&!this.rush?pamirTrackRingsArchitecture(this.def,getRoom(PAMIR_TRACK05_ROOM),getRoom(PAMIR_TRACK06_ROOM),iceReboundArt||undefined):iceReboundArt;
    const continuousArt=expedition&&!atlas&&!this.rush?pamirTrackContinuousArchitecture(this.def,getRoom(PAMIR_TRACK06_ROOM),getRoom(PAMIR_TRACK07_ROOM),ringsArt||undefined):ringsArt;
    const windRoadArt=expedition&&!atlas&&!this.rush?rimWindRoadArchitecture(this.def,getRoom(RIM_WIND_ROAD_ROOM),getRoom(PAMIR_TRACK07_ROOM),continuousArt||undefined):continuousArt;
    const windEndArt=expedition&&!atlas&&!this.rush?rimWindEndArchitecture(this.def,getRoom(RIM_WIND_END_ROOM),getRoom(RIM_WIND_ROAD_ROOM),windRoadArt||undefined):windRoadArt;
    const windCacheArt=expedition&&!atlas&&!this.rush?rimWindCacheArchitecture(this.def,getRoom(RIM_WIND_CACHE_ROOM),getRoom(RIM_WIND_ROAD_ROOM),windEndArt||undefined):windEndArt;
    const shadowArt=expedition&&!atlas&&!this.rush?pamirTrackShadowArchitecture(this.def,getRoom(PAMIR_TRACK07_ROOM),getRoom(PAMIR_TRACK08_ROOM),windCacheArt||undefined):windCacheArt;
    const leeArt=expedition&&!atlas&&!this.rush?pamirTrackLeeArchitecture(this.def,getRoom(PAMIR_TRACK08_ROOM),getRoom(PAMIR_TRACK09_ROOM),shadowArt||undefined):shadowArt;
    const snowArt=expedition&&!atlas&&!this.rush?pamirTrackSnowArchitecture(this.def,getRoom(PAMIR_TRACK09_ROOM),getRoom(PAMIR_TRACK10_ROOM),leeArt||undefined,ropeTrailLinked(getRoom(PAMIR_ROPE_ROOM),this.def,'snow')):leeArt;
    const ropeArt=expedition&&!atlas&&!this.rush?pamirRopeArchitecture(this.def,getRoom(PAMIR_ROPE_ROOM),getRoom(PAMIR_TRACK10_ROOM),getRoom(PAMIR_TRACK_ROOM),snowArt||undefined):snowArt;
    const sumpArt=expedition&&!atlas&&!this.rush?fannSumpArchitecture(this.def,getRoom(FANN_SUMP_ROOM),getRoom(FANN_BELLOWS_ROOM),ropeArt||undefined):ropeArt;
    const toolsArt=expedition&&!atlas&&!this.rush?fannToolsArchitecture(this.def,getRoom(FANN_TOOLS_ROOM),getRoom(FANN_SUMP_ROOM),sumpArt||undefined,shiftRoadLinked(getRoom(RIM_SHIFT_ROAD_ROOM),this.def)):sumpArt;
    const shiftRoadArt=expedition&&!atlas&&!this.rush?rimShiftRoadArchitecture(this.def,getRoom(RIM_SHIFT_ROAD_ROOM),getRoom(FANN_TOOLS_ROOM),toolsArt||undefined,shiftCacheLinked(getRoom(RIM_SHIFT_CACHE_ROOM),this.def)):toolsArt;
    const shiftEndArt=expedition&&!atlas&&!this.rush?rimShiftEndArchitecture(this.def,getRoom(RIM_SHIFT_END_ROOM),getRoom(RIM_SHIFT_ROAD_ROOM),shiftRoadArt||undefined):shiftRoadArt;
    const shiftCacheArt=expedition&&!atlas&&!this.rush?rimShiftCacheArchitecture(this.def,getRoom(RIM_SHIFT_CACHE_ROOM),getRoom(RIM_SHIFT_ROAD_ROOM),shiftEndArt||undefined):shiftEndArt;
    const pipeArt=expedition&&!atlas&&!this.rush?fannPipeArchitecture(this.def,getRoom(FANN_PIPE_ROOM),{tools:getRoom(FANN_TOOLS_ROOM),siphon:getRoom(FANN_SIPHON_ROOM)},shiftCacheArt||undefined):shiftCacheArt;
    const chainArt=expedition&&!atlas&&!this.rush?fannChainArchitecture(this.def,getRoom(FANN_CHAIN_ROOM),getRoom(FANN_BUCKET_ROOM),pipeArt||undefined):pipeArt;
    const fannWavesArt=expedition&&!atlas&&!this.rush?fannWavesArchitecture(this.def,getRoom(FANN_WAVES_ROOM),{chain:getRoom(FANN_CHAIN_ROOM),sump:getRoom(FANN_SUMP_ROOM)},chainArt||undefined):chainArt;
    const priorArt=expedition&&!atlas&&!this.rush?wavesArchitecture(this.def,getRoom(WAVES_ROOM),getRoom(SPOOR_ROOM),spoorArchitecture(this.def,getRoom(SPOOR_ROOM),getRoom(WILLOW_ROOM),willowArchitecture(this.def,getRoom(WILLOW_ROOM),getRoom(EMPTY_NEST_ROOM),getRoom(TUGAI_OXBOW_ROOM),reedBundlesArchitecture(this.def,opticsShaftArchitecture(this.def,fannWavesArt||undefined))||undefined)||undefined)||undefined):fannWavesArt;
    const netArt=expedition&&!atlas&&!this.rush?tugaiNetArchitecture(this.def,getRoom(TUGAI_NET_ROOM),{spoor:getRoom(SPOOR_ROOM),waves:getRoom(WAVES_ROOM)},priorArt||undefined):priorArt;
    const cottonArt=expedition&&!atlas&&!this.rush?tugaiCottonArchitecture(this.def,getRoom(TUGAI_COTTON_ROOM),getRoom(TUGAI_NET_ROOM),netArt||undefined):netArt;
    const moorArt=expedition&&!atlas&&!this.rush?tugaiMoorArchitecture(this.def,getRoom(TUGAI_MOOR_ROOM),getRoom(TUGAI_COTTON_ROOM),cottonArt||undefined,riverRoadLinked(getRoom(RIM_RIVER_ROAD_ROOM),this.def)):cottonArt;
    const riverRoadArt=expedition&&!atlas&&!this.rush?rimRiverRoadArchitecture(this.def,getRoom(RIM_RIVER_ROAD_ROOM),getRoom(TUGAI_MOOR_ROOM),moorArt||undefined):moorArt;
    const riverEndArt=expedition&&!atlas&&!this.rush?rimRiverEndArchitecture(this.def,getRoom(RIM_RIVER_END_ROOM),getRoom(RIM_RIVER_ROAD_ROOM),riverRoadArt||undefined):riverRoadArt;
    const clayArt=expedition&&!atlas&&!this.rush?clayFrescoArchitecture(this.def,getRoom(CLAY_ROOM),getRoom(FANN_SALT_LIFT_ROOM),getRoom(WEST_GATE_ROOM),riverEndArt||undefined):riverEndArt;
    const ashArt=expedition&&!atlas&&!this.rush?ashArchitecture(this.def,getRoom(ASH_ROOM),getRoom(CLAY_ROOM),clayArt||undefined):clayArt;
    const dyeArt=expedition&&!atlas&&!this.rush?dyeArchitecture(this.def,getRoom(DYE_ROOM),getRoom(CLAY_ROOM),getRoom(GATE_INSIDE_ROOM),ashArt||undefined):ashArt;
    const lineArt=expedition&&!atlas&&!this.rush?lineArchitecture(this.def,getRoom(LINE_ROOM),
      {yard:getRoom('r_threshold_yard'),rail:getRoom(SOGD_RAIL),stairs:getRoom(STAIRS_ROOM)},dyeArt||undefined):dyeArt;
    const vaultArt=expedition&&!atlas&&!this.rush?vaultArchitecture(this.def,getRoom(VAULT_ROOM),getRoom(LINE_ROOM),lineArt||undefined):lineArt;
    const restArt=expedition&&!atlas&&!this.rush?restArchitecture(this.def,getRoom(REST_ROOM),getRoom(VAULT_ROOM),vaultArt||undefined):vaultArt;
    const kilnArt=expedition&&!atlas&&!this.rush?kilnArchitecture(this.def,getRoom(KILN_ROOM),getRoom(WATER_GAUGE_ROOM),restArt||undefined):restArt;
    const kilnRoadArt=expedition&&!atlas&&!this.rush?rimKilnRoadArchitecture(this.def,getRoom(RIM_KILN_ROAD_ROOM),getRoom(KILN_ROOM),kilnArt||undefined):kilnArt;
    const kilnEndArt=expedition&&!atlas&&!this.rush?rimKilnEndArchitecture(this.def,getRoom(RIM_KILN_END_ROOM),getRoom(RIM_KILN_ROAD_ROOM),kilnRoadArt||undefined):kilnRoadArt;
    const kilnCacheArt=expedition&&!atlas&&!this.rush?rimKilnCacheArchitecture(this.def,getRoom(RIM_KILN_CACHE_ROOM),getRoom(RIM_KILN_ROAD_ROOM),kilnEndArt||undefined):kilnEndArt;
    const woolArt=expedition&&!atlas&&!this.rush?woolArchitecture(this.def,getRoom(WOOL_ROOM),{rock:getRoom(WATERLINE_ROCK_ROOM),salt:getRoom(ASHT_SALT_ROOM),fold:getRoom(ASHT_FOLD_ROOM)},kilnCacheArt||undefined):kilnCacheArt;
    const stepArt=expedition&&!atlas&&!this.rush?saltStepArchitecture(this.def,getRoom(STEP_ROOM),{rock:getRoom(WATERLINE_ROCK_ROOM),spur:getRoom(BROKEN_SPUR_ROOM)},woolArt||undefined):woolArt;
    const satchelArt=expedition&&!atlas&&!this.rush?satchelArchitecture(this.def,getRoom(STEP_ROOM),getRoom(SATCHEL_ROOM),stepArt||undefined):stepArt;
    const shearsArt=expedition&&!atlas&&!this.rush?shearsArchitecture(this.def,getRoom(SATCHEL_ROOM),getRoom(SHEARS_ROOM),satchelArt||undefined):satchelArt;
    const ashtWheelArt=expedition&&!atlas&&!this.rush?ashtWheelArchitecture(this.def,getRoom(ASHT_WHEEL_ROOM),{shears:getRoom(SHEARS_ROOM),spur:getRoom(BROKEN_SPUR_ROOM)},shearsArt||undefined):shearsArt;
    const cloudArt=expedition&&!atlas&&!this.rush?cloudPastureArchitecture(this.def,getRoom(SHEARS_ROOM),getRoom(CLOUD_PASTURE_ROOM),ashtWheelArt||undefined):ashtWheelArt;
    const cloudEndArt=expedition&&!atlas&&!this.rush?rimCloudEndArchitecture(this.def,getRoom(RIM_CLOUD_END_ROOM),getRoom(RIM_CLOUD_ROAD_ROOM),cloudArt||undefined):cloudArt;
    const cloudCacheArt=expedition&&!atlas&&!this.rush?cloudCacheLocalArchitecture(this.def,RIM_CLOUD_CACHE_ART,cloudCacheLinked(getRoom(RIM_CLOUD_CACHE_ROOM),getRoom(RIM_CLOUD_ROAD_ROOM)),cloudEndArt||undefined):cloudEndArt;
    const echoRoadArt=expedition&&!atlas&&!this.rush?echoRoadArchitecture(this.def,ECHO_ROAD_ART,echoRoadLinked(getRoom(RIM_ECHO_ROAD_ROOM),getRoom(UNDER_CUT_ROOM)),cloudCacheArt||undefined):cloudCacheArt;
    const echoEndArt=expedition&&!atlas&&!this.rush?echoEndArchitecture(this.def,echoEndLinked(getRoom(RIM_ECHO_END_ROOM),getRoom(RIM_ECHO_ROAD_ROOM)),echoRoadArt||undefined):echoRoadArt;
    const echoCacheArt=expedition&&!atlas&&!this.rush?echoCacheArchitecture(this.def,ECHO_CACHE_ART,echoCacheLinked(getRoom(RIM_ECHO_CACHE_ROOM),getRoom(RIM_ECHO_ROAD_ROOM)),echoEndArt||undefined):echoEndArt;
    const neonRoadArt=expedition&&!atlas&&!this.rush?neonRoadArchitecture(this.def,NEON_ROAD_ART,neonRoadLinked(getRoom(RIM_NEON_ROAD_ROOM),getRoom('c_last_call')),echoCacheArt||undefined):echoCacheArt;
    const neonCacheArt=expedition&&!atlas&&!this.rush?neonCacheArchitecture(this.def,NEON_CACHE_ART,neonCacheLinked(getRoom(RIM_NEON_CACHE_ROOM),getRoom(RIM_NEON_ROAD_ROOM)),neonRoadArt||undefined):neonRoadArt;
    const neonEndArt=expedition&&!atlas&&!this.rush?neonEndArchitecture(this.def,NEON_END_ART,neonEndLinked(getRoom(RIM_NEON_END_ROOM),getRoom(RIM_NEON_ROAD_ROOM)),neonCacheArt||undefined):neonCacheArt;
    const hornArt=expedition&&!atlas&&!this.rush?hornArchitecture(this.def,getRoom(HORN_ROOM),{cloud:getRoom(CLOUD_PASTURE_ROOM),threads:getRoom(LAKE_THREADS_ROOM)},neonEndArt||undefined):neonEndArt;
    const teaArt=expedition&&!atlas&&!this.rush?teaArchitecture(this.def,getRoom(HORN_ROOM),getRoom(TEA_ROOM),hornArt||undefined):hornArt;
    const birdArt=expedition&&!atlas&&!this.rush&&teaArt?birdArchitecture(this.def,getRoom(UPPER_PIER_ROOM),getRoom(BIRD_ROOM),teaArt):teaArt;
    const lakeHornArt=(base:typeof birdArt)=>lakeHornArchitecture(this.def,getRoom(LAKE_HORN_ROOM),
      {beach:getRoom(BEACH_OVERLOOK_ROOM),bird:getRoom(BIRD_ROOM),wheel:getRoom(CLOUD_WHEEL_ROOM)},base||undefined);
    const doorArt=(base:typeof birdArt)=>lakeDoorArchitecture(this.def,getRoom(LAKE_DOOR_ROOM),
      {rock:getRoom(WATERLINE_ROCK_ROOM),stairs:getRoom(STAIRS_ROOM)},base||undefined);
    const chimeArt=(base:typeof birdArt)=>lakeChimeArchitecture(this.def,getRoom(LAKE_CHIME_ROOM),
      {bird:getRoom(BIRD_ROOM),horn:getRoom(LAKE_HORN_ROOM)},base||undefined);
    const authoredArt=expedition&&!atlas&&!this.rush&&birdArt?chimeArt(doorArt(lakeHornArt(birdArt))):birdArt;
    const linenArt=(base:typeof authoredArt)=>expedition&&!atlas&&!this.rush
      ?varzobLinenArchitecture(this.def,getRoom(VARZOB_LINEN_ROOM),getRoom(MILL_DRYING_ROOM),getRoom(MILL_ROOF_ROOM),base||undefined):base;
    const closetArt=(base:typeof authoredArt)=>expedition&&!atlas&&!this.rush
      ?ashtClosetArchitecture(this.def,getRoom(ASHT_CLOSET_ROOM),getRoom(STAIRS_ROOM),getRoom(ASHT_SALT_ROOM),base||undefined):base;
    const palmArt=(base:typeof authoredArt)=>expedition&&!atlas&&!this.rush
      ?ruinsPalmArchitecture(this.def,getRoom(RUINS_PALM_ROOM),getRoom('r_shrine'),getRoom('r_frescoes'),base||undefined):base;
    const coinArt=(base:typeof authoredArt)=>expedition&&!atlas&&!this.rush
      ?ruinsCoinArchitecture(this.def,getRoom(RUINS_COIN_ROOM),getRoom(MEASURE_PIVOT),getRoom(FANN_SCALE_ROOM),base||undefined):base;
    const glassArt=(base:typeof authoredArt)=>expedition&&!atlas&&!this.rush?fannGlassArchitecture(this.def,getRoom(FANN_GLASS_ROOM),getRoom('k_pool'),getRoom('k_glow'),base||undefined):base;
    const negativeArt=(base:typeof authoredArt)=>expedition&&!atlas&&!this.rush?underNegativeArchitecture(this.def,getRoom(UNDER_NEGATIVE_ROOM),getRoom(FANN_AIR_ROOM),getRoom(FRAME_ROOM),base||undefined):base;
    const copperArt=(base:typeof authoredArt)=>expedition&&!atlas&&!this.rush?pamirCopperArchitecture(this.def,getRoom(PAMIR_COPPER_ROOM),getRoom(OBSERVATORY_SHUTTER_ROOM),getRoom(RETURN_VANE_ROOM),base||undefined):base;
    const mailbagArt=(base:typeof authoredArt)=>expedition&&!atlas&&!this.rush?pamirMailbagArchitecture(this.def,getRoom(PAMIR_MAILBAG_ROOM),getRoom(WATCH_BOARD_ROOM),getRoom(PAMIR_SCREE_ROOM),base||undefined):base;
    const whisperArt=(base:typeof authoredArt)=>expedition&&!atlas&&!this.rush?tugaiWhisperArchitecture(this.def,getRoom(TUGAI_WHISPER_ROOM),getRoom(REED_SEA_ROOM),getRoom(TUGAI_SWAMP_ROOM),getRoom(TUGAI_CAMP_ROOM),base||undefined):base;
    const paperArt=(base:typeof authoredArt)=>expedition&&!atlas&&!this.rush?fannPaperArchitecture(this.def,getRoom(FANN_PAPER_ROOM),getRoom(CAVE_MOUTH_ROOM),getRoom(HISOR_OPEN_LEDGER_ROOM),base||undefined):base;
    if (authoredArt) return addManualScenery({ zid: this.def.zone, seed: this.def.scenerySeed ?? 0, items: [], architecture: paperArt(whisperArt(mailbagArt(copperArt(negativeArt(glassArt(coinArt(palmArt(closetArt(linenArt(authoredArt))))))))))||undefined }, this.def.decorations);
    const newSecretArt=isAuthoredFannGlass(this.def)?glassArt(undefined):isAuthoredUnderNegative(this.def)?negativeArt(undefined):isAuthoredPamirCopper(this.def)?copperArt(undefined):isAuthoredPamirMailbag(this.def)?mailbagArt(undefined):isAuthoredTugaiWhisper(this.def)?whisperArt(undefined):isAuthoredFannPaper(this.def)?paperArt(undefined):undefined;
    if(newSecretArt)return addManualScenery({zid:this.def.zone,seed:this.def.scenerySeed??0,items:[],architecture:newSecretArt},this.def.decorations);
    const ents = this.room.ents;
    if (expedition && this.def.zone === 'lake') {
      const lakeArt=lakeStreet(this.def);
      const base=!atlas&&!this.rush ? shoreFlumeArchitecture(this.def,beachSpyApronArchitecture(this.def,lakeArt)) : lakeArt;
      const birdBase=!atlas&&!this.rush ? birdArchitecture(this.def,getRoom(UPPER_PIER_ROOM),getRoom(BIRD_ROOM),base) : base;
      const architecture=!atlas&&!this.rush?rimMirrorCacheArchitecture(this.def,getRoom(RIM_MIRROR_CACHE_ROOM),getRoom(RIM_MIRROR_ROAD_ROOM),rimMirrorEndArchitecture(this.def,getRoom(RIM_MIRROR_END_ROOM),getRoom(RIM_MIRROR_ROAD_ROOM),rimMirrorRoadArchitecture(this.def,getRoom(RIM_MIRROR_ROAD_ROOM),getRoom(LAKE_CHIME_ROOM),chimeArt(doorArt(lakeHornArt(birdBase)))||undefined)||undefined)||undefined):birdBase;
      return addManualScenery({zid:'lake',seed:hashStr(this.def.id) & 0xffff,items:[],architecture:closetArt(architecture)||undefined},this.def.decorations);
    }
    if (expedition && this.def.zone === 'varzob') {
      const base=!atlas && (isAuthoredMillStore(this.def)||isAuthoredMillSluice(this.def)||isAuthoredMillCounterweight(this.def)||isAuthoredMillDrive(this.def)||isAuthoredMillDrying(this.def)||isAuthoredMillBagChute(this.def))
        ? millArchitecture(this.def.id,true,this.def.rows[8]?.[59]==='.') : atlas||this.rush ? varzobStreet(this.def) : nestLedgeArchitecture(this.def,vaneRouteArchitecture(this.def,brakeRouteArchitecture(this.def,varzobStreet(this.def))));
      return addManualScenery({
        zid: 'varzob', seed: this.def.scenerySeed ?? (hashStr(this.def.id) & 0xffff),
        items: [], architecture: (!atlas&&!this.rush?rimRidgeCacheArchitecture(this.def,getRoom(RIM_RIDGE_CACHE_ROOM),getRoom(RIM_RIDGE_ROOM),rimRidgeEndArchitecture(this.def,getRoom(RIM_RIDGE_END_ROOM),getRoom(RIM_RIDGE_ROOM),rimRidgeArchitecture(this.def,getRoom(RIM_RIDGE_ROOM),getRoom(AVALANCHE_RIBS_ROOM),linenArt(base)||undefined)||undefined)||undefined):linenArt(base))||undefined,
      }, this.def.decorations);
    }
    if (expedition && this.def.zone === 'city') {
      // Authored streets never use the random props generated by planScenery.
      return addManualScenery({
        zid: 'city', seed: this.def.scenerySeed ?? (hashStr(this.def.id) & 0xffff),
        items: [], architecture: neonStreet(this.def),
      }, this.def.decorations);
    }
    if (ents.some((e) => e.type.startsWith('boss'))) return this.def.decorations?.length ? addManualScenery({ zid: this.def.zone, seed: this.def.scenerySeed ?? (hashStr(this.def.id) & 0xffff), items: [] }, this.def.decorations) : null;
    const avoid: SceneAvoid[] = [];
    for (const e of ents) {
      // чайхану, таблички, святилища и фрески ничем не заслоняем; жители и сундуки на фоне дерева смотрятся хорошо
      const t = e.type;
      const n = isFannMine(this.def.id) && (t === 'echoDial' || t === 'fannTrail') ? 5 : t === 'save' || t === 'merchant' ? 6 : t === 'sign' || t === 'shrine' || t === 'fresco' || t === 'lever' ? 2 : t === 'gate' || t === 'lamp' || t === 'neon' || t === 'start' ? 1 : -1;
      if (n >= 0) avoid.push({ x: e.x, y: e.y, l: n, r: n === 6 ? 5 : n });
    }
    const scene = planScenery(this.map, this.def.zone, back, this.def.scenerySeed ?? (hashStr(this.def.id) & 0xffff), avoid, this.def.sceneryDensity);
    // The authored dry cistern was handled above. A provisional Atlas
    // scaffold must not inherit the archive's painted water and stairs.
    const sogd = atlas && (this.def.id === 'r_sogd_cistern' || this.def.id === NAMES_ROOM) ? undefined : sogdArchitecture(this.def.id);
    const architecture = cityArchitecture(this.def.id, this.map) ?? millArchitecture(this.def.id) ?? sogd ?? (expedition&&!atlas?hisorDungeonIntakeArchitecture(this.def):undefined) ?? hisorArchitecture(this.def.id) ?? tugaiSurveyArchitecture(this.def.id);
    scene.architecture = architecture ?? varzobArchitecture(this.def.id) ??
      (expedition&&!atlas&&!this.rush
        ?expeditionPamirRoadArchitecture(this.def)??expeditionPamirIceArchitecture(this.def)??expeditionPamirGlacierArchitecture(this.def)??expeditionPamirCampArchitecture(this.def)??
          (this.def.id===WATCH_REAR_ROOM?expeditionWatchBeaconBraces(this.def,getRoom(OBSERVATORY_BEACON_ROOM)):undefined)
        :undefined);
    // Rear retains the legacy scenery plan and its paired Beacon braces.
    if(expedition&&!atlas&&!this.rush&&this.def.id===WATCH_REAR_ROOM)
      scene.architecture=pamirTrackArchitecture(this.def,getRoom(WATCH_REAR_ROOM),getRoom(PAMIR_TRACK_ROOM),scene.architecture);
    if(expedition&&!atlas&&!this.rush&&this.def.id===TURN_PLATFORM_ROOM)
      scene.architecture??=expeditionTurnSaddleBraces(this.def,getRoom(WATCH_SADDLE_ROOM));
    if(expedition&&!atlas&&!this.rush&&this.def.id===TUGAI_CAMP_ROOM)
      scene.architecture??=expeditionCampMireBraces(this.def,getRoom(TUGAI_SWAMP_ROOM));
    scene.architecture=paperArt(whisperArt(mailbagArt(copperArt(negativeArt(glassArt(coinArt(palmArt(scene.architecture))))))));
    if(expedition&&!atlas&&!this.rush)scene.architecture=rimCourtRoadArchitecture(this.def,getRoom(RIM_COURT_ROAD_ROOM),getRoom(HISOR_WATCH_CHANGE_ROOM),scene.architecture,courtEndLinked(getRoom(RIM_COURT_END_ROOM),this.def));
    if(expedition&&!atlas&&!this.rush)scene.architecture=rimCourtEndArchitecture(this.def,getRoom(RIM_COURT_END_ROOM),getRoom(RIM_COURT_ROAD_ROOM),scene.architecture);
    if(expedition&&!atlas&&!this.rush)scene.architecture=rimCourtCacheArchitecture(this.def,getRoom(RIM_COURT_CACHE_ROOM),getRoom(RIM_COURT_ROAD_ROOM),scene.architecture);
    if (architecture||expedition&&!atlas&&!this.rush&&(isAuthoredRimCourtRoad(this.def)||isAuthoredRimCourtEnd(this.def)||isAuthoredRimCourtCache(this.def))&&scene.architecture) {
      // Deliberately staged interiors omit randomly placed scenery.
      scene.items = [];
    }
    return addManualScenery(scene, this.def.decorations);
  }

  /**
   * Готовит стены соседних комнат в фоновом потоке. Задания собираются по одному за кадр после входа,
   * а очередь раз в четверть секунды пересматривается по расстоянию до выходов: сначала ближайший.
   */
  private lookAhead(): void {
    const plan = this.doorways;
    const raw = plan.find((d) => !d.ready);
    if (raw) {
      const twin = plan.find((d) => d.ready && d.room === raw.room);
      let walls = twin?.walls;
      if (!walls) {
        const room = parseRoom(raw.room);
        walls = wallJob(raw.room, room.map, this.shapeTerrain(raw.room, room), !!this.rush);
      }
      raw.walls = walls;
      raw.ready = raw.jobs.map((make) => make());
      if (!BAKED_JOBS.has(jobKey(walls))) raw.ready.push(walls);
      if (plan.some((d) => !d.ready)) return;
    } else if (this.time % 15 !== 0) return;
    if (!plan.length) return;
    const { cx, cy } = this.player;
    const far = (d: Doorway): number => Math.hypot(d.x - cx, d.y - cy);
    roomForecast.want([...plan].sort((a, b) => far(a) - far(b)).flatMap((d) => d.ready!));
  }

  /** Выходы комнаты, у которых есть что подготовить заранее. */
  private planDoorways(): void {
    this.doorways = this.adjacent?.forecast() ?? [];
    const { def } = this;
    for (const b of boundaries(def)) {
      const room = roomAtCell(def.x + b.i + b.dx, def.y + b.j + b.dy);
      if (!room || room.id === def.id || this.doorways.some((d) => d.room === room)) continue;
      this.doorways.push({ room, x: (b.x + (b.dy ? b.length / 2 : 0)) * TILE, y: (b.y + (b.dx ? b.length / 2 : 0)) * TILE, jobs: [] });
    }
  }

  rebake(): void {
    const autoBack = !!this.def.indoor;
    let back = this.room.back;
    if (autoBack) {
      back = new Uint8Array(back.length);
      for (let i = 0; i < back.length; i++) back[i] = this.room.map.data[i] === T.SOLID ? 0 : 1;
    }
    this.layers = bakeCached(this.def, this.map, back, rockSeed(this.def), this.scenery,!!this.rush);
    this.measureRoom();
  }

  // ───────────── Цикл ─────────────
  update(): void {
    if (this.modal) {
      this.modal.update(this);
      if (this.modal?.done) this.modal = null;
      return;
    }
    if (this.opening > 0) {
      // окно ещё грузится — игра уже на паузе
      if (++this.opening > Play.OPEN_WAIT) this.opening = 0;
      return;
    }
    if (this.input.pressed('pause') && this.deathT === 0) {
      this.openPause();
      return;
    }
    if (this.input.pressed('map') && this.deathT === 0) {
      this.openMap();
      return;
    }
    this.save.time++;
    if (this.trail) {
      const pl = this.player;
      this.trail.record(this.save.time, this.def.id, pl.x + pl.body.w / 2, pl.y + pl.body.h, pl.anim, pl.facing);
    }
    if (this.save.time % 60 === 0) checkAchievements(this);
    this.time++;
    // сбой гаснет; в Изнанке кадр иногда вздрагивает сам по себе (визуальный RNG — на игру не влияет)
    this.glitch = this.glitch < 0.03 ? 0 : this.glitch * 0.9;
    if (this.def.zone === 'under' && !this.bossActive && this.vrng.next() < 0.007) this.glitch = Math.max(this.glitch, 0.3 + this.vrng.next() * 0.35);
    if (this.banner) {
      this.banner.t++;
      if (this.banner.t > 240) this.banner = null;
    }
    if (this.bossIntro) {
      this.bossIntro.t++;
      if (this.bossIntro.t > 150) this.bossIntro = null;
    }
    if (this.endingT > 0) {
      this.endingT++;
      if (this.endingT === 150) {
        void import('../ui/ending').then((m) => this.game.setScene(new m.Ending(this.game,this.save,this.slot,expedition&&!atlas&&isAuthoredHisorThrone(this.def)), 60));
      }
    }
    if (this.toast && !this.bossIntro) {
      // игрок взялся за другие клавиши (или геймпад) — подсказка показывает уже их
      if (this.toast.raw && this.toastRev !== this.input.labelRev) {
        this.toastRev = this.input.labelRev;
        const text = fillKeys(this.toast.raw, this.input);
        if (text !== this.toast.text) this.toast = { ...this.toast, text };
      }
      this.toast.t++;
      if (this.toast.t > 180) this.toast = null;
    }
    if (this.questNote && ++this.questNote.t > 210) this.questNote = null;
    // лепёшки остыли: за новой партией — к Бибигул
    if (this.save.flags['qt:bread'] && this.save.time >= this.save.flags['qt:bread']) {
      delete this.save.flags['qt:bread'];
      if (this.save.flags['q:bread'] === 1) this.toastMsg('Лепёшки остыли. Бибигул испечёт ещё.', '#ffb05a');
    }
    if (this.flash > 0) this.flash--;
    if (this.roomFade > 0) this.roomFade--;
    this.glide.update();
    this.lookAhead();
    for (const r of this.rings) r.t++;
    if (this.corpses.length) {
      for (const c of this.corpses) {
        c.t++;
        c.x += c.vx;
        c.vx *= 0.86;
        // тень уходит вверх струйками
        if (c.t % 2 === 0) this.parts.spawn(c.x + this.vrng.range(-c.frame.w * 0.4, c.frame.w * 0.4), c.y - this.vrng.range(0, c.frame.h), this.vrng.range(-0.2, 0.2), this.vrng.range(-1.1, -0.4), 26, c.smoke, 1, -0.01, PK.GLOW, 0.96);
      }
      if (this.corpses[0]!.t > CORPSE_T) this.corpses = this.corpses.filter((c) => c.t <= CORPSE_T);
    }
    // кольца живут разный срок: короткое за длинным гаснет раньше первого в списке
    if (this.rings.some((r) => r.t > r.max)) this.rings = this.rings.filter((r) => r.t <= r.max);
    if (this.victory && ++this.victory.t > 260) this.victory = null;
    if (this.rushWait && this.deathT === 0 && this.respawnT === 0 && --this.rushWait.t <= 0) this.rushFlush();
    // Only the authored mine trial's safe cancel chain is allowed during
    // its combat hit-stop. It must beat deferred confirmed final kills;
    // no generic input/pause or other encounter behavior is changed.
    if((this.hitstop>0||this.slowmo>0)&&this.input.pressed('up')&&expedition&&!atlas&&!this.rush&&isAuthoredFannWaves(this.def))
      for(const e of this.ents)if(e instanceof FannWavesTrial)e.tryCancelInput(this);
    if (this.slowmo > 0) {
      this.slowmo--;
      if (this.slowmo % 3 !== 0) {
        if (this.input.pressed('jump')) this.player.jumpBuf = MOVE.jumpBufferFrames;
        return;
      }
    }
    if (this.hitstop > 0) {
      this.hitstop--;
      // нажатия во время стоп-кадра не теряются: прыжок и удар ждут в буфере
      if (this.input.pressed('jump')) this.player.jumpBuf = MOVE.jumpBufferFrames;
      if (this.input.pressed('attack')) this.attackBuf = 8;
      return;
    }
    this.roomTime++;
    for (let i = 2; i < this.impacts.length; i += 4) if (this.impacts[i]! > 0) this.impacts[i]!--;
    const p = this.player;

    if (this.deathT > 0) {
      this.deathT++;
      p.animT++;
      this.heroView.update(this);
      if (this.deathT === 70) {
        if (this.permadeath) this.game.fadeTo(50, () => this.endRun());
        else this.game.fadeTo(30, () => this.respawnAtSave());
      }
      this.parts.update();
      return;
    }
    if (this.respawnT > 0) {
      this.respawnT--;
      if (this.respawnT === 18) {
        p.place(p.safeX, p.safeY);
        p.body.vx = 0;
        p.body.vy = 0;
        this.cam.snap(p.cx, p.cy);
      }
      if (this.respawnT === 0) {
        p.state = 'normal';
        p.invuln = 50;
      }
      this.heroView.update(this);
      this.parts.update();
      return;
    }

    // способности, которых ещё нет: подсказать, где их искать
    if (this.lockedHintT > 0) this.lockedHintT--;
    else if (!this.rush && this.input.pressed('dash') && !this.has('dash') && !this.has('hook')) {
      this.toastMsg('Рывка пока нет. Он ждёт в святилище города.', '#c8a0ff');
      this.lockedHintT = 240;
    } else if (!this.rush && this.input.pressed('light') && !this.has('light') && !this.perk('starjump')) {
      this.toastMsg('Свет ещё впереди — он спит в руинах.', '#ffd46b');
      this.lockedHintT = 240;
    }

    // Облик даёт свет сам по себе, но не записывает найденную способность в сохранение.
    // Поэтому святилище чароға по-прежнему можно открыть и сохранить для других обликов.
    const star = this.perk('starjump');
    this.lighting = (star || (this.has('light') && this.input.down('light'))) && p.state !== 'dead';
    if (star && p.state !== 'dead') this.gainLight(STAR_PERK.lightRegen / FPS);
    // Звёздный ореол не расходует запас: луч и вдох света оплачиваются как обычно.
    if (this.lighting && !star) {
      this.light = Math.max(0, this.light - (amuletOn(this, 'wick') ? 0.0012 : expeditionAmuletMode(this)&&!!this.def&&getRoom(this.def.id)===this.def&&amuletOn(this,WARM_CLAY_ID)?0.0018:0.0025));
      if (this.light <= 0) this.lighting = false;
    }

    this.updateFocus();
    if (this.hurtFx > 0) this.hurtFx--;
    // одно сердце: сердце стучит, края экрана краснеют
    if (this.hp === 1 && this.save.maxHp > 1 && this.time % 72 === 0) sound.sfx('heartbeat', 1, 0.8);
    // подсказка про вдох, когда впервые есть и рана, и свет
    if (!this.healHinted && !this.rush && this.hp < this.maxHearts && this.light >= 1 && !this.bossActive && !this.toast) {
      this.healHinted = true;
      if (!this.save.flags['hint:heal']) {
        this.save.flags['hint:heal'] = 1;
        this.toastMsg('Держи {heal} на земле — свет затянет рану.', '#ffb0c8');
      }
    }

    for (const e of this.ents) {
      e.px = e.x;
      e.py = e.y;
    }
    const oldX=p.cx,oldY=p.cy;
    // The Track09 collider is still at its actual pre-movement position.
    // Capture once; HeroView, props and weather must only read the sample,
    // never overwrite the position from which Player actually moved.
    if(expedition&&!atlas&&!this.rush&&this.def&&isAuthoredPamirTrack09(this.def)){
      const lee=this.ents.find(e=>e instanceof PamirTrackLee);
      if(lee instanceof PamirTrackLee)lee.sampleWind(this,amuletOn(this,'anchor')?WIND_ANCHOR:1);
    }
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimRiverRoad(this.def)){this.riverRoadTrial?.sample(this);this.riverCacheSeam?.sample(this);}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimMirrorRoad(this.def)){
      const a=this.ents.find(e=>e instanceof RimMirrorRoadTrial),c=this.ents.find(e=>e instanceof Current&&e.readable);
      if(a instanceof RimMirrorRoadTrial&&c instanceof Current)a.sampleCurrent(this,c.flow);
    }
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimShiftRoad(this.def))this.shiftCacheSeam?.sample(this);
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimShiftRoad(this.def)){const a=this.ents.find(e=>e instanceof RimShiftRoadTrial);if(a instanceof RimShiftRoadTrial)a.sample(this);}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimMirrorEnd(this.def)){const a=this.ents.find(e=>e instanceof RimMirrorEndTrial);if(a instanceof RimMirrorEndTrial)a.sample(this);}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimMirrorCache(this.def)){
      const a=this.ents.find(e=>e instanceof RimMirrorCacheTrial),s=this.ents.find(e=>e instanceof Current&&e.readable&&e.y===28*TILE),d=this.ents.find(e=>e instanceof Current&&e.readable&&e.y===29*TILE);
      if(a instanceof RimMirrorCacheTrial&&s instanceof Current&&d instanceof Current)a.sampleCurrent(this,s.flow,d.flow,s.t);
    }
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimNeonRoad(this.def)){this.neonRoadTrial?.sample(this);this.neonCacheSeam?.sample(this);}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimCloudCache(this.def))this.cloudCacheTrial?.sample(this);
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimCloudRoad(this.def))this.cloudRoadTrial?.applyDraft(this);
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimKilnRoad(this.def)){const a=this.ents.find(e=>e instanceof RimKilnRoadTrial);if(a instanceof RimKilnRoadTrial)a.applyDraft(this);}
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimCourtEnd(this.def))this.courtEndTrial?.sample(this);
    if(expedition&&!atlas&&!this.rush&&isAuthoredRimWindEnd(this.def))this.windEndTrial?.sample(this);
    p.update(this);
    this.updateCombat();
    this.heroView.update(this);

    this.enemiesNear = 0;
    for (let i = 0; i < this.ents.length; i++) {
      const e = this.ents[i]!;
      if (e.dead) continue;
      e.t++;
      e.update(this);
      // темп сложности: обычный враг время от времени проживает лишний кадр (у стражей счёт свой)
      if (e.enemy && !e.dead && (e as Partial<Enemy>).paced?.(this)) e.update(this);
      if (e.enemy && Math.abs(e.cx - p.cx) < 260 && Math.abs(e.cy - p.cy) < 160) this.enemiesNear++;
      if (e.dead) continue;
      if (overlapXYWH(p.x, p.y, p.body.w, p.body.h, e.x, e.y, e.w, e.h)) {
        e.onTouch(this);
        if (e.touchDamage > 0) this.damage(e.touchHit(this), e.cx);
      }
      if (this.lighting && Math.hypot(e.cx - p.cx, e.cy - p.cy) < this.lightRadius()) e.onLit(this);
    }
    // Сюжетные надписи реагируют на игрока, но не участвуют в симуляции боя.
    for (const hint of this.storyHints) {
      if (overlapXYWH(p.x, p.y, p.body.w, p.body.h, hint.x, hint.y, hint.w, hint.h)) hint.onTouch(this);
    }
    if (this.roomTime % 30 === 0) this.ents = this.ents.filter((e) => !e.dead);
    sound.intensity(this.player.state === 'sit' ? -1 : this.bossActive ? 1 : this.enemiesNear > 0 ? 0.6 : 0);
    const pl = this.player;
    sound.underwater(pl.inWater && this.map.at(pl.cx, pl.body.y + 2) === T.WATER);
    // последняя схватка: если песня собрана, за воротами её поют — один раз свет возвращает силы
    const boss = this.bossActive as unknown as { bossId?: string; hp: number; maxHp: number } | null;
    if (boss && boss.bossId === 'shadow' && !this.songSung && !this.rush && this.save.flags['song:all'] && (!expedition||atlas||!isAuthoredHisorThrone(this.def)||hisorThroneDawn(this.save).lines===SONG.length) && boss.hp > 0 && boss.hp <= boss.maxHp / 2 && this.hp > 0) {
      this.songSung = true;
      this.heal(3);
      this.gainLight(99);
      this.toastMsg('За воротами запели. Свет вернулся.', '#ffd46b');
      this.ring(p.cx, p.cy, 60, '#ffd46b', 40);
      this.flash = 8;
      this.flashColor = '#ffe9a8';
      sound.sfx('upgrade');
    }

    // фальшивые стены тают, если герой внутри
    if (this.layers.fake) {
      const inside = this.map.touches(p.x, p.y, p.body.w, p.body.h, T.FAKE);
      if (inside && this.fakeAlpha === 1) {
        // сам тайник засчитает SecretZone внутри; здесь — только звук тающей стены
        sound.sfx('secret', 1.2, 0.5);
      }
      this.fakeAlpha += ((inside ? 0.15 : 1) - this.fakeAlpha) * 0.15;
      if (inside) this.fakeAlpha = Math.min(this.fakeAlpha, 0.99);
    }

    this.checkExit(oldX,oldY);
    // камера
    this.cam.peek = this.def.footprint && !p.onGround && this.game.settings.shake ? Math.max(-34, Math.min(52, p.body.vy*10)) : 0;
    if (p.onGround && Math.abs(p.body.vx) < 0.1 && p.state === 'normal') {
      if (this.input.down('down') && p.stateT > 30) this.cam.peek = 50;
      if (this.input.down('up') && p.stateT > 30) this.cam.peek = -50;
    }
    if(expedition&&!atlas&&!this.input.down('down')&&pamirScreeShieldInView(this.def,p.cx,p.bottom))
      this.cam.peek=Math.min(this.cam.peek,this.game.input.device==='touch'?-61:-49);
    if (p.onGround && Math.abs(p.body.vx) > 0.1) p.stateT = 0;
    // на таче низ экрана заняли стик и кнопки — камера держит героя чуть выше (на игру не влияет:
    // положение камеры читают только рисунок и косметика)
    this.cam.bias = this.game.input.device === 'touch' ? 18 : 0;
    this.prepareSeamCamera();
    this.cam.update(p.cx, p.cy, p.facing, p.body.vx, this.rng);
    this.parts.update();
    this.weather();
  }

  lightRadius(): number {
    return amuletOn(this, 'wick') ? 190 : 150;
  }

  /** Сколько кадров капле лететь до первой стены (0 — старт под крышей). */
  private rainLife(x: number, y: number, vx: number, vy: number): number {
    const m = this.map;
    const maxT = Math.ceil((VIEW_H + 40) / vy);
    for (let t = 0; t <= maxT; t += 2) {
      const tx = Math.floor((x + vx * t) / TILE);
      const ty = Math.floor((y + vy * t) / TILE);
      if (ty < 0) continue;
      if (tx < 0 || tx >= m.w || ty >= m.h) return t;
      const tile = m.data[ty * m.w + tx]!;
      if (isSolid(tile) || tile === T.ONEWAY || tile === T.WATER) return t;
    }
    return maxT;
  }

  /**
   * Воздух комнаты «уже идёт»: снег, дождь, листья и пылинки не начинаются с порога.
   * Прокручиваем погоду вперёд на срок жизни самой долгой частицы — к первому кадру воздух полон.
   */
  private settleAir(): void {
    if (graphics().weather === 0 && !this.def.wind) return;
    for (let i = 0; i < AIR_SETTLE; i++) {
      this.parts.update();
      this.weather();
    }
  }

  /** Погода и воздух. Всё на косметическом генераторе: на игру и реплеи не влияет. */
  private weather(): void {
    const previous = this.parts.channel;
    this.parts.channel = 1;
    try { this.weatherParticles(); }
    finally { this.parts.channel = previous; }
  }

  private weatherParticles(): void {
    const w = this.zone.weather;
    const cx = this.cam.x;
    const cy = this.cam.y;
    const v = this.vrng;
    // пылинки в воздухе: медленно плывут и мерцают — пространство кажется глубже
    if (v.chance(0.05)) this.parts.spawn(cx + v.range(0, VIEW_W), cy + v.range(0, VIEW_H), v.range(-0.12, 0.12), v.range(-0.1, 0.05), 320, this.moteColor, 1, 0, PK.GLOW, 1);
    if (this.def.indoor && w !== 'embers') return;
    const wind = this.ambientWind();
    if (wind !== 0) {
      // порыв видно глазами: белые штрихи несутся по ветру, в пик их больше и они быстрее
      const k = Math.abs(wind / (expedition&&!atlas&&!this.rush&&isAuthoredPamirTrack09(this.def)?PAMIR_TRACK09_WIND:(this.def.wind ?? 1)));
      // Порыв влияет на прыжок: эта подсказка остаётся при отключённой декоративной погоде.
      if (v.chance(k * k * 0.55)) this.parts.spawn(cx + v.range(-10, VIEW_W + 10), cy + v.range(6, VIEW_H - 20), Math.sign(wind) * v.range(5, 8) * (0.6 + k * 0.6), v.range(-0.15, 0.15), v.range(9, 16), v.chance(0.5) ? '#ffffff' : '#cfe4ff', 1, 0, PK.STREAK, 1, 2);
    }
    // гроза и метель накатывают волнами (чистая функция времени, как и на фоне)
    const storm = weatherAt(this.def.zone, this.time).k;
    switch (w) {
      case 'rain': {
        // три плана: дальний мелкий и редкий ближний крупный; капля гаснет о первую же крышу и даёт брызги.
        // В грозу капель больше и ветер косит их сильнее.
        const n = 3 + Math.round(storm * 2);
        for (let i = 0; i < n; i++) {
          const near = v.chance(0.22);
          const x = cx + v.range(-20, VIEW_W + 70);
          const vy = near ? v.range(8.5, 10) : v.range(5.5, 7.5);
          const vx = -vy * (0.17 + storm * 0.13) + wind;
          const life = this.rainLife(x, cy - 12, vx, vy);
          if (life > 2) this.parts.spawn(x, cy - 12, vx, vy, life, near ? '#a8a8f0' : '#7474c4', near ? 2 : 1, 0, PK.RAIN, 1);
        }
        break;
      }
      case 'snow':
        // в метель хлопьев больше, их несёт ветром вбок, и живут они короче (быстро вылетают из кадра)
        for (let rate = 0.6 + storm * 1.2; rate > 0; rate -= 1) {
          if (!v.chance(Math.min(1, rate))) continue;
          const big = v.chance(0.16);
          const gust = storm * v.range(1.6, 3.2);
          this.parts.spawn(cx + v.range(-80, VIEW_W + 80 + gust * 60), cy - 5, v.range(-0.3, 0.3) + wind * 6 - gust, big ? v.range(0.9, 1.4) : v.range(0.35, 0.9), 340 - storm * 170, '#f0f6ff', big ? 3 : v.chance(0.3) ? 2 : 1, 0, PK.SNOW, 1);
        }
        break;
      case 'embers':
        if (v.chance(0.12)) this.parts.spawn(cx + v.range(0, VIEW_W), cy + VIEW_H + 5, v.range(-0.3, 0.3), v.range(-0.8, -0.3), 260, this.zone.accent2, v.chance(0.25) ? 2 : 1, 0, PK.GLOW, 1);
        break;
      case 'fireflies':
        if (v.chance(0.05)) this.parts.spawn(cx + v.range(0, VIEW_W), cy + v.range(40, VIEW_H), v.range(-0.3, 0.3), v.range(-0.3, 0.1), 220, '#d8ff8a', 1, 0, PK.FLY, 1);
        break;
      case 'petals':
        // урюк цветёт: лепестки летят по ветру, редкая пыль с дороги
        if (v.chance(0.07)) this.parts.spawn(cx + v.range(-40, VIEW_W + 40), cy - 6, v.range(-0.6, -0.1) + wind, v.range(0.25, 0.6), 460, v.chance(0.6) ? '#ffd8e4' : '#fff4f0', v.chance(0.3) ? 2 : 1, 0, PK.LEAF, 1);
        if (v.chance(0.03)) this.parts.spawn(cx + VIEW_W + 5, cy + v.range(VIEW_H * 0.5, VIEW_H), v.range(-1, -0.4), v.range(-0.1, 0.1), 380, '#e8d0a0', 1, 0, PK.SQUARE, 1);
        break;
      case 'dust':
        if (v.chance(0.1)) this.parts.spawn(cx - 5, cy + v.range(0, VIEW_H), v.range(0.4, 1.2), v.range(-0.1, 0.1), 400, v.chance(0.5) ? '#e8c898' : '#c89868', 1, 0, PK.SQUARE, 1);
        if (v.chance(0.012)) this.parts.spawn(cx - 5, cy + v.range(0, VIEW_H * 0.8), v.range(0.8, 1.5), v.range(0.05, 0.3), 420, '#b8703a', 2, 0, PK.LEAF, 1);
        break;
      case 'mist':
        if (v.chance(0.03)) this.parts.spawn(cx + v.range(0, VIEW_W), cy + v.range(0, VIEW_H), v.range(-0.2, 0.2), v.range(-0.15, 0), 200, '#a8d56a', 1, 0, PK.GLOW, 1);
        // с тополей летят листья
        if (v.chance(0.035)) this.parts.spawn(cx + v.range(-40, VIEW_W + 40), cy - 6, v.range(-0.5, 0.1) + wind, v.range(0.35, 0.8), 420, v.chance(0.5) ? '#e8a84a' : '#c8643a', 2, 0, PK.LEAF, 1);
        break;
    }
  }

  /** На сложном обычные враги крепче (стражи считают своё здоровье сами). */
  private toughen(e: Entity): void {
    const k = this.rules.enemyHp;
    if (k === 1 || !e.enemy || 'bossId' in e) return;
    const m = e as Entity & { hp?: number; maxHp?: number };
    if (typeof m.hp !== 'number' || typeof m.maxHp !== 'number') return;
    m.hp = m.maxHp = Math.ceil(m.maxHp * k);
  }

  /** Правила сложности этого прохождения. */
  get rules(): Rules {
    return rulesOf(this.save);
  }
  /** Хардкор: гибель стирает сохранение. В «Бое со стражами» жизнь и так одна. */
  get permadeath(): boolean {
    return this.rules.permadeath && !this.rush;
  }

  /** Хардкор, герой погиб: мир стирается, остаётся только итог пути. */
  endRun(): void {
    if (this.slot >= 0) deleteSlot(this.slot);
    void import('../ui/gameover').then((m) => this.game.setScene(new m.GameOver(this.game, this.save, this.def.id)));
  }

  respawnAtSave(): void {
    if (this.rush) {
      void import('../ui/bossrush').then((m) => m.rushFail(this));
      return;
    }
    this.deathT = 0;
    this.hp = this.maxHearts;
    this.light = this.save.lightMax;
    this.player.state = 'normal';
    this.player.invuln = 60;
    this.loadRoom(this.save.room, 'save');
    this.autosave();
  }

  /**
   * Окно паузы или карты подгружается: сколько кадров его ждём (0 — не ждём). Игра встаёт сразу,
   * а не когда окно догрузится; если оно не пришло за три секунды (нет сети) — игра идёт дальше.
   */
  private opening = 0;
  private static readonly OPEN_WAIT = 180;

  /** Открыть подгружаемое окно: игра замирает сразу; чужое окно, успевшее открыться раньше, не затирается. */
  private openLazy(load: Promise<Modal>): void {
    if (this.opening > 0) return;
    this.opening = 1;
    load.then(
      (m) => {
        this.opening = 0;
        if (!this.modal) this.modal = m;
      },
      () => {
        this.opening = 0;
      },
    );
    sound.sfx('menu');
  }

  openPause(): void {
    this.openLazy(import('../ui/pause').then((m) => new m.PauseMenu()));
  }

  openMap(): void {
    this.openLazy(import('../ui/mapview').then((m) => new m.MapView(this)));
  }

  private prepareSeamCamera(): void {
    if (!this.adjacent || atlas) return;
    const margin = this.adjacent.margin(this.lockedDoors || !!this.cam.lock || !!this.cinematic,
      this.save.visited, flag => gateOpen(this, flag), this.player.cx, this.player.cy);
    this.cam.setSeamMargin(margin.x, margin.y);
  }

  /** Что видит камера, в пикселях мира. */
  private worldView(): WorldView {
    return { x: this.def.x * ROOM_PX_W + this.cam.rx(1), y: this.def.y * ROOM_PX_H + this.cam.ry(1), w: this.cam.viewW };
  }

  /**
   * Герой уже за порогом, но комната ещё прежняя: перерисовать её без героя и интерфейса и снять вид.
   * Кадр на экран не попадает — до показа поверх него ляжет новая комната.
   */
  private holdView(next: RoomDef): void {
    this.glide.cancel();
    // «Тряска экрана» выключена — игрок просил поменьше движения: остаётся короткая шторка
    if (this.drawnRoom !== this.def.id || !this.game.settings.shake) return;
    const ctx = this.game.ctx;
    ctx.save();
    ctx.setTransform(HD.s, 0, 0, HD.s, 0, 0);
    this.plateOnly = true;
    try { this.render(ctx, 1); }
    finally { this.plateOnly = false; ctx.restore(); }
    this.glide.capture(this.game.canvas, this.worldView(), next);
  }

  // ───────────── Рендер ─────────────
  render(ctx: CanvasRenderingContext2D, alpha: number): void {
    renderProfile.begin(this.def.id, HD.s);
    const a = this.hitstop > 0 || this.modal || this.opening > 0 ? 1 : alpha;
    this.labels.length = 0;
    // Передний план есть и в помещении, где дальний фон не создаётся.
    const k = bakeScale();
    if (this.bg && this.bg.k !== k) this.bg = getBackground(this.def.zone);
    if (this.atmos.k !== k) {
      this.atmos = getAtmos(this.def.zone);
      this.prepareNextAtmos();
    }
    // A closed shutter/cinematic may invalidate a preview even while updates
    // are paused. Recheck before using a camera position outside this room.
    this.prepareSeamCamera();
    // камера дробная: целая часть идёт в координаты, остаток — общим сдвигом мира
    this.cam.fit();
    let { zoom, viewW, viewH } = this.cam;
    const rx = snap(this.cam.rx(a) * zoom) / zoom;
    const ry = snap(this.cam.ry(a) * zoom) / zoom;
    let fcx = this.cam.extendsView
      ? Math.max(this.cam.minX, Math.min(this.cam.maxX, rx))
      : Math.min(this.map.pw - viewW, rx);
    let fcy = this.cam.extendsView
      ? Math.max(this.cam.minY, Math.min(this.cam.maxY, ry))
      : Math.min(this.map.ph - viewH, ry);
    // Проезд из соседней комнаты: вид ещё едет от старого места к своему.
    const gliding = this.plateOnly ? 0 : this.glide.left(a);
    let glideView: WorldView | null = null;
    if (gliding > 0) {
      const ox = this.def.x * ROOM_PX_W, oy = this.def.y * ROOM_PX_H;
      const v = this.glide.view({ x: ox + fcx, y: oy + fcy, w: viewW }, gliding);
      zoom = VIEW_W / v.w;
      viewW = v.w;
      viewH = VIEW_H / zoom;
      fcx = snap((v.x - ox) * zoom) / zoom;
      fcy = snap((v.y - oy) * zoom) / zoom;
      glideView = { x: ox + fcx, y: oy + fcy, w: viewW };
    }
    if (!this.plateOnly) this.drawnRoom = this.def.id;
    ctx.save();
    ctx.scale(zoom, zoom);
    // мир увеличен: герой, враги и частицы встают на его сетку пикселей, а не на сетку интерфейса
    const worldPx = zoom * HD.s;
    HD.grid = Math.abs(worldPx - Math.round(worldPx)) < 1e-6 ? Math.round(worldPx) : HD.s;
    const camX = Math.floor(fcx);
    const camY = Math.floor(fcy);
    const roomWX = this.def.x * ROOM_PX_W;
    const camUp = this.map.ph - viewH - fcy;
    renderProfile.mark('background');
    if (this.def.indoor) {
      ctx.fillStyle = mix(this.zone.rock[0], '#000000', 0.3);
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    } else if (this.bg) drawBackground(ctx, this.bg, fcx + roomWX, Math.max(0, camUp), this.time, true);

    renderProfile.mark('world-back');
    ctx.save();
    ctx.translate(camX - fcx, camY - fcy);
    (this.bossActive as unknown as { renderBack?: (c: CanvasRenderingContext2D, p: Play, x: number, y: number) => void } | null)?.renderBack?.(ctx, this, camX, camY);
    if (expedition && this.def.id === 'l_village' && this.save.flags.l_lantern_lit)
      boatReply(ctx,camX,camY,this.time);
    this.adjacent?.update(this.lockedDoors || !!this.cam.lock || !!this.cinematic, this.save.visited, flag => gateOpen(this, flag),
      camX, camY, viewW, viewH, this.player.cx, this.player.cy);
    this.adjacent?.draw(ctx, camX, camY, fcx, fcy, viewH, this.time);
    ctx.save();
    this.adjacent?.clip(ctx, camX, camY);
    blitLayer(ctx, this.layers.back, camX, camY);
    ctx.restore();
    if(expedition&&!atlas&&!this.rush&&this.def.id===SHEARS_ROOM)
      drawShearsTallyBack(ctx,this.def,this.map,this.player.body,camX,camY);
    // лучи света — воздух комнаты: за героем, жителями и врагами, чтобы не засвечивать их.
    // Сверху их ещё приглушит темнота зоны, поэтому сила заранее поднята на столько же.
    const dark = this.def.dark ?? this.zone.dark;
    const shaft = dark > 0.6 ? 0 : (this.def.indoor ? 0.5 : 0.9) / (1 - dark * 0.85);
    drawShafts(ctx, this.atmos, this.def.id, this.map.pw, camX, camY, this.time, shaft);
    if (expedition) drawFallingWater(ctx, this.def, camX, camY, this.time);
    if (expedition && this.def.id === 'r_threshold_yard' && gateOpen(this, YARD_BELL_GATE))
      drawYardBore(ctx, camX, camY, this.time);
    if (expedition && this.def.id === 'c_roof')
      lineTerminal(ctx, 35 * TILE + 1 - camX, 24 * TILE - camY, this.cinematic ? this.cinematicLine : 'idle', this.time);
    this.liquids.renderBack(ctx, camX, camY, this.time);
    if(this.lakeCurrents) lakeBed(ctx,this.map,camX,camY,viewW,viewH,this.time);
    // на арене стража дымка стелется за бойцами: поверх она выбеливала их контур, и удар читался хуже
    const fogBack = !!this.def.boss;
    if (fogBack) drawFog(ctx, this.atmos, camX + roomWX, camY, this.floorY, this.time);
    this.copperDrawView=amuletOn(this,COPPER_GLINT_ID)&&!this.disposablePreview&&getRoom(this.def.id)===this.def
      ?{x:fcx,y:fcy,w:viewW,h:viewH}:null;
    // убитые и подобранные уходят из списка раз в полсекунды, а с экрана — сразу
    for (const e of cliffGaugeBackOrder(this)) {
      if (e.z >= 0 || e.dead) continue;
      e.render(ctx, this, snap(e.px + (e.x - e.px) * a) - camX, snap(e.py + (e.y - e.py) * a) - camY);
    }
    renderProfile.mark('actors');
    this.renderGhost(ctx, camX, camY);
    this.renderCorpses(ctx, camX, camY);
    const submerged = expedition && this.def.zone === 'lake' && this.player.swimming;
    if (!submerged && !this.plateOnly) this.renderPlayer(ctx, camX, camY, a);
    for (const e of this.ents) {
      if (e.z < 0 || e.dead) continue;
      e.render(ctx, this, snap(e.px + (e.x - e.px) * a) - camX, snap(e.py + (e.y - e.py) * a) - camY);
    }
    this.copperDrawView=null;
    renderProfile.mark('liquids');
    this.liquids.render(ctx, camX, camY, this.time);
    if(expedition&&!atlas&&!this.rush)drawWillowPoolRipples(ctx,this.def,camX,camY,this.time);
    if (submerged && !this.plateOnly) this.renderPlayer(ctx, camX, camY, a);
    renderProfile.mark('world-front');
    ctx.save();
    this.adjacent?.clip(ctx, camX, camY);
    blitLayer(ctx, this.layers.front, camX, camY);
    if (expedition && this.def.id === 'l_wreck')
      bilgeWindow(ctx, camX, camY, !!this.save.flags.l_hold_drained, this.time);
    ctx.restore();
    if (this.layers.fake) {
      ctx.globalAlpha = this.fakeAlpha;
      blitLayer(ctx, this.layers.fake, camX, camY);
      ctx.globalAlpha = 1;
      // Two hiding places may share a camera. Fade only the one being entered.
      if (expedition && this.fakeAlpha < 0.999) {
        for (const e of this.room.ents) {
          if (e.type !== 'secret') continue;
          const x = e.x * TILE, y = e.y * TILE, w = Number(e.w) * TILE, h = Number(e.h) * TILE;
          if (this.player.cx > x - TILE && this.player.cx < x + w + TILE &&
              this.player.cy > y - TILE && this.player.cy < y + h + TILE) continue;
          ctx.drawImage(this.layers.fake, x, y, w, h, x - camX, y - camY, w, h);
        }
        // Entering the old Roots alcove must not dissolve the separate hidden floor.
        if(!atlas&&!this.rush&&this.def.id===FANN_ROOTS_ROOM&&underDropSeamKey(this.def,getRoom(UNDER_DROP_ROOM)))
          keepRootsDropVeil(ctx,this.layers.fake,this.player.body,camX,camY);
      }
    }
    // The real edges inside this fully veiled niche are cut stone, not
    // deep-mass ornament. Draw only after true entry, before normal
    // fog and lighting: its floor can be read without glowing outside.
    if(expedition&&!atlas&&!this.rush&&this.def.id==='r_hall1')
      drawMasonsRestTerrain(ctx,this.def,this.map,this.player.body,this.fakeAlpha,camX,camY);
    if(expedition&&!atlas&&!this.rush&&this.def.id===SHEARS_ROOM)
      drawShearsTallyTerrain(ctx,this.def,this.map,this.player.body,camX,camY);
    // Маскировка тайника получает тот же туман, что обычная стена: проём не выдаёт себя пятном.
    if (!fogBack) drawFog(ctx, this.atmos, camX + roomWX, camY, this.floorY, this.time);
    this.parts.render(ctx, camX, camY, false);
    ctx.restore();

    // свет
    renderProfile.mark('lighting');
    const L = this.lightLayer;
    // Only the newly freed east gallery changes ambient rendering. Keep
    // original boss combat, Echo corridor and all resource logic intact.
    if(expedition&&!atlas&&!this.rush&&this.def.id===FANN_DARK_ROOM&&darkMemoryMounted(this.def))
      L.darkness=darkMemoryAmbient(Math.min(.86,this.def.dark??this.zone.dark),this.player.cx,this.save.flags,this.save.bosses,this.lockedDoors);
    L.begin();
    const p = this.player;
    const pr = this.lighting ? this.lightRadius() : this.has('light') ? 62 : 52;
    const plx = p.prevX + (p.x - p.prevX) * a + p.body.w / 2;
    const ply = p.prevY + (p.y - p.prevY) * a + p.body.h / 2;
    // У Звёздного холодный мягкий ореол: рисунок тела и отдельные звёзды остаются видны.
    // Цвет и glow декоративные; радиус карты света и отбрасывание теней прежние.
    const cosmic = this.perk('starjump');
    L.add(plx + p.facing * 3, ply + 2, (pr + Math.sin(this.time * 0.1) * 2) * 1.25, cosmic ? '#92dff2' : '#ffcf6a', cosmic ? 0.42 : this.lighting ? 0.95 : 0.28, 0.1, true);
    if (this.focusT > 0) L.add(plx, ply, 30 + this.focusT * 0.6, '#ffe9a8', 0.5, 0.05);
    if (this.chargeT > 8) L.add(plx, ply, 26 + Math.min(CHARGE_T, this.chargeT) * 0.9, '#ffd46b', this.chargeT >= CHARGE_T ? 0.5 : 0.25, 0.1);
    for (const e of this.ents) if (!e.dead) e.lights(this);
    // светящиеся детали комнаты: окна, кристаллы, неоновые кромки
    for (const g of this.layers.glows) {
      if (g.x < fcx - g.r || g.x > fcx + VIEW_W + g.r || g.y < fcy - g.r || g.y > fcy + VIEW_H + g.r) continue;
      L.add(g.x, g.y, g.r, g.color, g.a, g.flicker, false, true, true);
    }
    this.liquidLights();
    // виньетка и тон зоны вмешиваются в карту света: один проход умножения на экран вместо двух
    const graded = L.render(ctx, fcx, fcy, this.time, this.map, zoom === 1 ? getPost().lightGrade(this.def.zone) : null);
    renderProfile.mark('emissive');
    ctx.save();
    ctx.translate(camX - fcx, camY - fcy);
    if (!this.plateOnly) this.heroView.renderGlow(ctx, this, a);
    if (L.darkness >= 0.45) drawEdges(ctx, this.layers, camX, camY, L.darkness, VIEW_W, VIEW_H);
    // свечение врагов поверх темноты: глаза, ядра, телеграф
    for (const e of this.ents)
      if (!e.dead)
        (e as { renderEmit?: (c: CanvasRenderingContext2D, p: Play, x: number, y: number) => void }).renderEmit?.(ctx, this, snap(e.px + (e.x - e.px) * a) - camX, snap(e.py + (e.y - e.py) * a) - camY);
    flushHalos(ctx);
    this.parts.render(ctx, camX, camY, true);
    this.renderCharge(ctx, camX, camY);
    // герой за силуэтами переднего плана: вокруг него они становятся полупрозрачными
    renderProfile.mark('foreground-weather');
    if (this.def.foreground !== false) drawForeground(ctx, this.atmos, camX + roomWX, camY, this.floorY, this.hasCeil, this.time, plx - camX, ply - camY, isFannMine(this.def.id), this.def.foregroundOffset);
    drawWeather(ctx, this.atmos, camX + roomWX, this.time, !!this.def.indoor);
    renderProfile.mark('combat-effects');
    (this.bossActive as unknown as { renderFx?: (c: CanvasRenderingContext2D, p: Play, x: number, y: number) => void } | null)?.renderFx?.(ctx, this, camX, camY);
    this.renderRings(ctx, camX, camY);
    this.renderImpacts(ctx, camX, camY);
    this.renderFocus(ctx, camX, camY);
    ctx.restore();

    // свечение огней и тон зоны (вместе с виньеткой)
    ctx.restore();
    HD.grid = HD.s;
    renderProfile.mark('post');
    const glitch = this.game.settings.flashes && !this.modal?.hidesHud ? this.glitch : 0;
    // полосы сбоя снимаются с кадра здесь: следом кадр читает свечение, и второе чтение ничего не стоит
    if (glitch > 0) grabGlitch(ctx, glitch, this.time);
    getPost().bloom(ctx, this.def.zone);
    if (!graded) getPost().vignette(ctx, this.def.zone);
    if (glitch > 0 && glitch <= 0.75) drawGlitch(ctx, glitch, this.time);
    if (this.plateOnly) {
      this.labels.length = 0;
      renderProfile.end();
      return;
    }
    if (glideView) {
      this.glide.draw(ctx, glideView, {
        x: this.def.x * ROOM_PX_W + Math.min(0, this.cam.minX), y: this.def.y * ROOM_PX_H + Math.min(0, this.cam.minY),
        w: Math.max(this.map.pw, this.cam.maxX + this.cam.viewW) - Math.min(0, this.cam.minX),
        h: Math.max(this.map.ph, this.cam.maxY + this.cam.viewH) - Math.min(0, this.cam.minY),
      }, gliding);
      // герой ещё у самого порога: старый вид лёг и на него — рисуем героя поверх
      if (this.player.cx < TILE * 2 || this.player.cx > this.map.pw - TILE * 2 || this.player.cy < TILE * 3 || this.player.cy > this.map.ph - TILE * 3 || this.def.footprint) {
        ctx.save();
        ctx.scale(zoom, zoom);
        ctx.translate(camX - fcx, camY - fcy);
        this.renderPlayer(ctx, camX, camY, a);
        ctx.restore();
      }
    }
    renderProfile.mark('ui');
    if (!this.cinematic && !this.modal?.hidesHud) this.renderHintBehind(ctx, a, zoom, camX, camY, fcx, fcy);
    if (this.labels.length && gliding < 0.2 && !this.modal?.hidesHud && !this.modal?.quietHud) {
      ctx.save();
      ctx.translate((camX - fcx) * zoom + FRAME.il, (camY - fcy) * zoom + FRAME.it);
      for (const draw of this.labels) draw(ctx);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    if (!this.modal?.hidesHud) {
      let k = this.hurtFx > 0 ? (this.hurtFx / 40) * 0.9 : 0;
      if (this.hp === 1 && this.save.maxHp > 1 && this.deathT === 0) {
        const beat = (this.time % 72) / 72;
        k = Math.max(k, 0.28 + Math.max(0, 1 - beat * 4) * 0.35);
      }
      if (this.game.settings.flashes || k < 0.5) getPost().hurt(ctx, k);
    }
    if (this.flash > 0 && this.game.settings.flashes && !this.modal?.hidesHud) {
      ctx.globalAlpha = (this.flash / 6) * 0.35;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
    }
    if (!this.glide.active) drawRoomFade(ctx, this, this.fadeDir);
    if (!this.cinematic && !this.modal?.hidesHud) drawHud(ctx, this);
    // сильный сбой задевает и сердца с полосой стража
    if (glitch > 0.75) drawGlitch(ctx, glitch, this.time);
    if (this.game.settings.crt) getPost().crt(ctx);
    const m = this.modal;
    if (m) {
      // окна свёрстаны под 480×270: рисуются в опорном кадре по центру экрана
      if (m.fullView) m.render(ctx, this);
      else {
        enterFrame(ctx);
        m.render(ctx, this);
        leaveFrame(ctx);
      }
    }
    renderProfile.end();
  }

  /** Призрак лучшего забега: полупрозрачный силуэт там, где герой был в это же время. */
  private renderGhost(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    if (!this.ghost || !this.game.settings.ghost) return;
    const g = this.ghost.at(this.save.time);
    if (!g || g.room !== this.def.id) return;
    const frame = this.ghostView.frame(g.anim, g.x, g.y, this.save.time);
    ctx.globalAlpha = 0.4 + Math.sin(this.time * 0.08) * 0.06;
    drawFrame(ctx, frame, Math.round(g.x) - camX, Math.round(g.y) - camY, g.flip, true);
    ctx.globalAlpha = 1;
  }

  /** Убитый враг не исчезает разом: белый силуэт оседает и тает. */
  corpse(frame: Frame, x: number, y: number, flip: boolean, dir: number, smoke = '#a88cff'): void {
    this.corpses.push({ frame, x, y, flip, vx: dir * 1.6, t: 0, smoke });
  }

  private renderCorpses(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    for (const c of this.corpses) {
      const k = c.t / CORPSE_T;
      // короткая белая вспышка, дальше тело тает в своих цветах (сплошной белый силуэт bloom пересвечивал)
      ctx.globalAlpha = (1 - k) * (1 - k) * (c.t < 4 ? 0.85 : 1);
      drawFrame(ctx, c.frame, snap(c.x - camX), c.y - camY, c.flip, c.t < 4, 1 + k * 0.5, 1 - k * 0.55);
    }
    ctx.globalAlpha = 1;
  }

  /** Вырезка героя и врагов из готового кадра: её кладём поверх подсказки. */
  private hintMask: HTMLCanvasElement | null = null;

  /**
   * Телефон: подсказка лежит позади героя и врагов, а не закрывает их. Кадр уже освещён, поэтому
   * фигуры берём из него же по силуэту: рисуем силуэты отдельно, оставляем под ними пиксели кадра
   * и возвращаем поверх плашки.
   */
  private renderHintBehind(ctx: CanvasRenderingContext2D, a: number, zoom: number, camX: number, camY: number, fcx: number, fcy: number): void {
    const box = phoneHint(this);
    if (!box) return;
    const s = HD.s;
    const over = (x: number, y: number, w: number, h: number, pad: number): boolean => {
      const sx = (x - fcx) * zoom, sy = (y - fcy) * zoom;
      return sx - pad < box.x + box.w && sx + w * zoom + pad > box.x && sy - pad < box.y + box.h && sy + h * zoom + pad > box.y;
    };
    const p = this.player;
    const hero = over(p.x, p.y, p.body.w, p.body.h, 24);
    const foes = this.ents.filter((e) => e.enemy && !e.dead && over(e.x, e.y, e.w, e.h, 16));
    if (!hero && foes.length === 0) {
      drawPhoneHint(ctx, this);
      return;
    }
    const w = Math.ceil(box.w * s), h = Math.ceil(box.h * s);
    const px = Math.round(box.x * s), py = Math.round(box.y * s);
    const cv = (this.hintMask ??= makeCanvas(w, h, true));
    // новый размер заодно очищает холст
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.save();
    g.setTransform(s * zoom, 0, 0, s * zoom, (camX - fcx) * zoom * s - px, (camY - fcy) * zoom * s - py);
    const labels = this.labels.length;
    if (hero) this.renderPlayer(g, camX, camY, a);
    for (const e of foes) e.render(g, this, snap(e.px + (e.x - e.px) * a) - camX, snap(e.py + (e.y - e.py) * a) - camY);
    this.labels.length = labels;
    // ореолы врагов уже в кадре — второй раз им светиться незачем
    dropHalos();
    g.restore();
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-in';
    g.drawImage(this.game.canvas, px, py, w, h, 0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    drawPhoneHint(ctx, this);
    ctx.drawImage(cv, px / s, py / s, w / s, h / s);
  }

  private renderPlayer(ctx: CanvasRenderingContext2D, camX: number, camY: number, a: number): void {
    const p = this.player;
    const hv = this.heroView;
    hv.hidden = this.respawnT > 18;
    if (hv.hidden) return;
    const x = snap(p.prevX + (p.x - p.prevX) * a) + p.body.w / 2 - camX;
    const y = snap(p.prevY + (p.y - p.prevY) * a) + p.body.h - camY;
    if (p.state === 'hook') hv.renderTether(ctx, p, x, y, camX, camY, this.time);
    const blink = p.invuln > 0 && p.state !== 'hurt' && Math.floor(p.invuln / 3) % 2 === 0;
    const white = p.state === 'hurt' && p.stateT < 6;
    hv.render(ctx, this, x, y, camX, camY, a, white, blink ? 0.45 : 1);
    // слэш
    const atk = this.attack;
    if (atk && atk.t >= (atk.dir === 'down' ? 1 : 2) && atk.t < 10) this.renderSlash(ctx, atk, camX, camY);
  }

  private renderSlash(ctx: CanvasRenderingContext2D, atk: AttackState, camX: number, camY: number): void {
    drawSlash(ctx, atk, this.attackBox(atk), this.player.cx, this.player.cy, camX, camY);
  }

  /** Замах: свет собирается у клинка; созрел — пульсирует. */
  private renderCharge(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    if (this.chargeT <= 8) return;
    const p = this.player;
    const k = Math.min(1, (this.chargeT - 8) / (CHARGE_T - 8));
    const ready = this.chargeT >= CHARGE_T;
    const x = p.cx + p.facing * 5 - camX;
    const y = p.cy - 1 - camY;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = ready ? 0.75 + 0.25 * Math.sin(this.time * 0.5) : 0.3 + k * 0.4;
    drawGlow(ctx, ready ? '#fff3c4' : '#ffd46b', x, y, ready ? 13 + Math.sin(this.time * 0.5) * 2 : 4 + k * 8);
    if (ready) {
      ctx.globalAlpha = 0.9;
      drawGlow(ctx, '#ffffff', x, y, 5);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  private liquidLights(): void {
    // лава светится: каждые 3 тайла поверхности
    const L = this.lightLayer;
    const x0 = Math.max(0, Math.floor(this.cam.x / TILE) - 2);
    const x1 = Math.min(this.map.w - 1, Math.floor((this.cam.x + VIEW_W) / TILE) + 2);
    const y0 = Math.max(0, Math.floor(this.cam.y / TILE) - 2);
    const y1 = Math.min(this.map.h - 1, Math.floor((this.cam.y + VIEW_H) / TILE) + 2);
    for (let ty = y0; ty <= y1; ty++)
      for (let tx = x0; tx <= x1; tx += 3) {
        if (this.map.data[ty * this.map.w + tx] === T.LAVA && this.map.get(tx, ty - 1) !== T.LAVA) L.add(tx * TILE + 8, ty * TILE, 64, '#ff6a1a', 0.5, 0.2);
      }
  }
}

/** Repaint at most the four original FAKE tiles, never bake/storage-allocate another room layer. */
export function keepRootsDropVeil(ctx:CanvasRenderingContext2D,fake:HTMLCanvasElement,
  body:{x:number;y:number;w:number;h:number},camX:number,camY:number):void {
  const [l,r,y]=ROOTS_DROP_FACE,left=l*TILE,top=y*TILE,right=(r+1)*TILE,bottom=top+TILE;
  if(body.x<right&&body.x+body.w>left&&body.y<bottom&&body.y+body.h>top)return;
  const sx=Math.max(left,camX),sy=Math.max(top,camY),w=Math.min(right,camX+VIEW_W+1)-sx,h=Math.min(bottom,camY+VIEW_H+1)-sy;
  if(w>0&&h>0)ctx.drawImage(fake,sx,sy,w,h,sx-camX,sy-camY,w,h);
}

/** Отрисовать видимую часть запечённого слоя. */
export function blitLayer(ctx: CanvasRenderingContext2D, layer: HTMLCanvasElement, camX: number, camY: number): void {
  let sx = camX;
  let sy = camY;
  let dx = 0;
  let dy = 0;
  let w = VIEW_W + 1;
  let h = VIEW_H + 1;
  if (sx < 0) {
    dx = -sx;
    w += sx;
    sx = 0;
  }
  if (sy < 0) {
    dy = -sy;
    h += sy;
    sy = 0;
  }
  if (sx + w > layer.width) w = layer.width - sx;
  if (sy + h > layer.height) h = layer.height - sy;
  if (w <= 0 || h <= 0) return;
  ctx.drawImage(layer, sx, sy, w, h, dx, dy, w, h);
}
