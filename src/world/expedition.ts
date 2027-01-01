import { addDanger } from './expedition-danger';
import { TUGAI_CITY_RETURN_GATE } from './tugai-city-return';
import {makeTugaiWhisper} from './expedition-tugai-whisper';
import {makePamirMailbag} from './expedition-pamir-mailbag';
import { makeLakeHorn } from './expedition-lake-horn';
import { makeLakeChime } from './expedition-lake-chime';
import {makeRimKilnCache} from './expedition-rim-kiln-cache';
import {makeRimMirrorRoad} from './expedition-rim-mirror-road';
import {makeRimMirrorEnd} from './expedition-rim-mirror-end';
import {makeRimMirrorCache} from './expedition-rim-mirror-cache';
import { makeBird } from './expedition-bird';
import { makeTea } from './expedition-tea';
import { makeHorn } from './expedition-horn';
import { makeRimCloudRoad } from './expedition-rim-cloud-road';
import { makeRimCloudEnd } from './expedition-rim-cloud-end';
import { makeRimCloudCache } from './expedition-rim-cloud-cache';
import { makeRimEchoRoad } from './expedition-rim-echo-road';
import { makeRimEchoEnd } from './expedition-rim-echo-end';
import { makeRimEchoCache } from './expedition-rim-echo-cache';
import { makeRimNeonEnd } from './expedition-rim-neon-end';
import { makeRimNeonCache } from './expedition-rim-neon-cache';
import { makeRimNeonRoad } from './expedition-rim-neon-road';
import { RIM_NEON_ROAD_GATE } from './neon-rim-road-route';
import { makeCloudPasture } from './expedition-cloud-pasture';
import { makeShears } from './expedition-shears';
import { makeAshtWheel } from './expedition-asht-wheel';
import { makeSatchel } from './expedition-satchel';
import { makeLine } from './expedition-line';
import { makeVault } from './expedition-vault';
import { makeRest } from './expedition-rest';
import { makeEagleNest } from './expedition-eagle-nest';
import { makeMillBagChute } from './expedition-mill-bag-chute';
import { makeMillDrying } from './expedition-mill-drying';
import { makeVarzobLinen } from './expedition-varzob-linen';
import { makeMillDrive } from './expedition-mill-drive';
import { makeMillCounterweight } from './expedition-mill-counterweight';
import { makeMillSluice } from './expedition-mill-sluice';
import { makeHisorThrone } from './expedition-hisor-throne';
import { HISOR_THRONE_POST_ENTS } from '../game/hisor-throne-ending';
import { makeHisorDungeon } from './expedition-hisor-dungeon';
import { makeHisorHall } from './expedition-hisor-hall';
import { makeHisorOpenLedger } from './expedition-hisor-ledger';
import { makeHisorTower } from './expedition-hisor-tower';
import { makeHisorWall } from './expedition-hisor-wall';
import { makeHisorWatchChange } from './expedition-hisor-watch-change';
import { makeRimCourtRoad } from './expedition-rim-court-road';
import { makeRimCourtEnd } from './expedition-rim-court-end';
import { makeRimCourtCache } from './expedition-rim-court-cache';
import { makeHisorSealTrial } from './expedition-hisor-seal-test';
import { makeHisorGate } from './expedition-hisor-gate';
import { makeTugaiEdge } from './expedition-tugai-edge';
import { makeTugaiSurveyFork } from './expedition-tugai-survey-fork';
import { makeTugaiSwamp } from './expedition-tugai-swamp';
import { makeTugaiHeart } from './expedition-tugai-heart';
import { makeTugaiOxbow } from './expedition-tugai-oxbow';
import { makeTugaiDen } from './expedition-tugai-den';
import { makeTugaiPoplars } from './expedition-tugai-poplars';
import { makeReedSea } from './expedition-reed-sea';
import { makeTugaiCamp } from './expedition-tugai-camp';
import { makeSurveyLookout } from './expedition-survey-lookout';
import { makePostBasket } from './expedition-post-basket';
import { makeReedBundles } from './expedition-reed-bundles';
import { makeSplitChannels } from './expedition-split-channels';
import { makeEmptyNest } from './expedition-empty-nest';
import { makeWillow } from './expedition-willow';
import { makeTugaiSpoor } from './expedition-tugai-spoor';
import { makeTugaiWaves } from './expedition-tugai-waves';
import { makeTugaiNet } from './expedition-tugai-net';
import { makeTugaiCotton } from './expedition-tugai-cotton';
import { makeTugaiMoor } from './expedition-tugai-moor';
import { makeRimRiverCache } from './expedition-rim-river-cache';
import { makeRimRiverRoad } from './expedition-rim-river-road';
import { makeRimRiverEnd } from './expedition-rim-river-end';
import { makePamirScree } from './expedition-pamir-scree';
import { makeObservatoryBeacon } from './expedition-observatory-beacon';
import { makeObservatoryShutter } from './expedition-observatory-shutter';
import { makePamirCopper } from './expedition-pamir-copper';
import { makeObservatoryEaves } from './expedition-observatory-eaves';
import { makePamirObservatory } from './expedition-observatory';
import { makeOpticsShaft } from './expedition-optics-shaft';
import { makePamirPeak } from './expedition-pamir-peak';
import { makePamirChasm } from './expedition-pamir-chasm';
import { makeReliefShelter } from './expedition-relief-shelter';
import { makeWatchSaddle } from './expedition-watch-saddle';
import { makePamirReturnVane } from './expedition-return-vane';
import { makeReliefWinch } from './expedition-relief-winch';
import { makeReliefLedge } from './expedition-relief-ledge';
import { makeHookShrine } from './expedition-hook-shrine';
import { makeWindLedge } from './expedition-wind-ledge';
import { makeIceGully } from './expedition-ice-gully';
import { makeWatchBoard } from './expedition-watch-board';
import { makeTurnPlatform } from './expedition-turn-platform';
import { makeAshtTrail } from './expedition-asht-trail';
import { makeAshtPasture } from './expedition-asht-pasture';
import { makeAshtOrchard } from './expedition-asht-orchard';
import { makeAshtFold } from './expedition-asht-fold';
import { makeAshtCamp } from './expedition-asht-camp';
import { makeAshtCloset } from './expedition-asht-closet';
import { makeAshtSalt } from './expedition-asht-salt';
import { diver } from './expedition-diver';
import { deep } from './expedition-deep';
import { pierCaissons } from './expedition-pier-caissons';
import { pierSpillway } from './expedition-pier-spillway';
import { settlingBasin } from './expedition-pier-settling-basin';
import { homeKitchen } from './expedition-home-kitchen';
import { makeLakeDoor } from './expedition-lake-door';
import { makeHomeStairs } from './expedition-home-stairs';
import { ruinsWell } from './expedition-ruins-well';
import { stair } from './expedition-stair';
import { watch } from './expedition-watch';
import { makeYard } from './expedition-yard';
import { hall } from './expedition-hall';
import { makeFrescoHall } from './expedition-frescoes';
import { makeRuinsPalm } from './expedition-ruins-palm';
import { makeShrine } from './expedition-shrine';
import { court } from './expedition-court';
import { temple } from './expedition-temple';
import { makeRail } from './expedition-rail';
import { daylight } from './expedition-daylight';
import { measureWorkshop } from './expedition-measure-workshop';
import { makeMeasurePivot } from './expedition-measure-pivot';
import { makeRuinsCoin } from './expedition-ruins-coin';
import { market } from './expedition-market';
import { crypt } from './expedition-crypt';
import { bronze } from './expedition-bronze';
import { ruinDrop } from './expedition-ruin-drop';
import { edict } from './expedition-edict';
import { cloth } from './expedition-cloth';
import { makeWestGate } from './expedition-west-gate';
import { makeAsh } from './expedition-ash';
import { makeClay } from './expedition-clay';
import { makeGateInside } from './expedition-gate-inside';
import { makeDye } from './expedition-dye';
import { cistern } from './expedition-cistern';
import { names } from './expedition-names';
import { makeTrailMirror } from './expedition-trail-mirror';
import { makeResonanceLift } from './expedition-resonance-lift';
import { makeSharifArch } from './expedition-sharif-arch';
import { makeSharifShop } from './expedition-sharif-shop';
import { trailRope } from './expedition-trail-rope';
import { trailFault } from './expedition-trail-fault';
import { trailMarks } from './expedition-trail-marks';
import { batHall } from './expedition-bat-hall';
import { makeCaveMouth } from './expedition-cave-mouth';
import {makeFannPaper} from './expedition-fann-paper';
import { crystalWalk } from './expedition-crystal';
import { drip } from './expedition-drip';
import { oldMine } from './expedition-old-mine';
import { makeUndergroundPool } from './expedition-underground-pool';
import { makeFannGlass } from './expedition-fann-glass';
import { chasmPass } from './expedition-chasm';
import { makeGlowGrotto } from './expedition-glow';
import { wingShrine } from './expedition-wing';
import { maze } from './expedition-maze';
import { makeFannRoots } from './expedition-roots';
import { makeUnderDrop } from './expedition-under-drop';
import { makeChalk } from './expedition-chalk';
import {makeRetake} from './expedition-retake';
import {makeUnderWaves} from './expedition-under-waves';
import {makeUnderCut} from './expedition-under-cut';
import {makeUnderLamp} from './expedition-under-lamp';
import { makeFrame } from './expedition-frame';
import { makeUnderHall } from './expedition-under-hall';
import { makeUnderStage } from './expedition-under-stage';
import { ascent } from './expedition-ascent';
import { makeGallery } from './expedition-gallery';
import { makeSill } from './expedition-sill';
import { echo } from './expedition-echo';
import { fannBolt } from './expedition-fann-bolt';
import { makeFannAir } from './expedition-fann-air';
import { makeUnderNegative } from './expedition-under-negative';
import { fannDrain } from './expedition-fann-drain';
import {makeFannSiphon} from './expedition-fann-siphon';
import {makeFannPipe} from './expedition-fann-pipe';
import {makeFannBellows} from './expedition-fann-bellows';
import {makeFannSump} from './expedition-fann-sump';
import {makeRimShiftRoad} from './expedition-rim-shift-road';
import {makeRimShiftEnd} from './expedition-rim-shift-end';
import {makeRimShiftCache} from './expedition-rim-shift-cache';
import {makeFannTools} from './expedition-fann-tools';
import { makeFannSaltLift } from './expedition-fann-salt-lift';
import { makeOiler } from './expedition-oiler';
import { makeFannScale } from './expedition-fann-scale';
import { makeWaterGauge } from './expedition-water-gauge';
import { makeKiln } from './expedition-kiln';
import {makeRimKilnRoad} from './expedition-rim-kiln-road';
import {makeRimKilnEnd} from './expedition-rim-kiln-end';
import { makeWaterlineRock } from './expedition-waterline-rock';
import { makeWool } from './expedition-wool';
import { makeMillStore } from './expedition-mill-store';
import { makeMillRoof } from './expedition-mill-roof';
import { makeAvalancheRibs } from './expedition-avalanche-ribs';
import {makeRimRidgeRoad} from './expedition-rim-ridge-road';
import {makeRimRidgeEnd} from './expedition-rim-ridge-end';
import {makeRimRidgeCache} from './expedition-rim-ridge-cache';
import { makeDryingBrake } from './expedition-drying-brake';
import { makeShepherdVane } from './expedition-shepherd-vane';
import { makeNestLedge } from './expedition-nest-ledge';
import { makeWindWhistle } from './expedition-wind-whistle';
import { makeSnowBowl } from './expedition-snow-bowl';
import { makeWatchRear } from './expedition-watch-rear';
import { makePamirTrack } from './expedition-pamir-track';
import { makePamirTrack02 } from './expedition-pamir-track02';
import { makePamirTrack03 } from './expedition-pamir-track03';
import { makePamirTrack04 } from './expedition-pamir-track04';
import { makePamirTrack05 } from './expedition-pamir-track05';
import { makePamirTrack06 } from './expedition-pamir-track06';
import { makePamirTrack07 } from './expedition-pamir-track07';
import {makeRimWindRoad} from './expedition-rim-wind-road';
import {makeRimWindEnd} from './expedition-rim-wind-end';
import {makeRimWindCache} from './expedition-rim-wind-cache';
import { makePamirTrack08 } from './expedition-pamir-track08';
import { makePamirTrack09 } from './expedition-pamir-track09';
import { makePamirTrack10 } from './expedition-pamir-track10';
import { makePamirRope } from './expedition-pamir-rope';
import { makeFabricSail } from './expedition-fabric-sail';
import { makeStoneShelter } from './expedition-stone-shelter';
import { makeCloudWheel } from './expedition-cloud-wheel';
import { makeFlume } from './expedition-flume';
import { makeBeachOverlook } from './expedition-beach-overlook';
import { makeSpy } from './expedition-spy';
import { makeUpperPierRoom } from './expedition-upper-pier';
import { makeRigger } from './expedition-rigger';
import { ordinaryLadder } from './expedition-ordinary-ladder';
import { makeLakeThreads } from './expedition-lake-threads';
import { makeBrokenSpur } from './expedition-broken-spur';
import { makeSaltStep } from './expedition-salt-step';
import {makeFannBucket} from './expedition-fann-bucket';
import {makeFannChain} from './expedition-fann-chain';
import {makeFannWaves} from './expedition-fann-waves';
import { fannDark } from './expedition-fann-dark';
import { fannReturn } from './expedition-fann-return';
import { buoys } from './expedition-buoys';
import { reeds } from './expedition-reeds';
import { lake } from './expedition-lake';
import { expeditionShore } from './expedition-shore';
import type { RoomDef } from './room';
import { build, cache, sign } from './expedition-build';
import { metro, depot } from './expedition-metro';
import { square } from './expedition-square';
import { upper } from './expedition-upper';
import { lanterns } from './expedition-lanterns';
import { bridge } from './expedition-bridge';

import { cliff } from './expedition-cliff';
import { ledge } from './expedition-ledge';
import { devBridge } from './expedition-dev-bridge';
import { wall } from './expedition-wall';
import { pass } from './expedition-pass';
import { spring } from './expedition-spring';
import { channel } from './expedition-upper-channel';
import { beacon } from './expedition-upper-beacon';
import { crags } from './expedition-crags';
import { kishlak } from './expedition-kishlak';
import { pamirRoad } from './expedition-pamir-road';
import { pamirIce } from './expedition-pamir-ice';
import { pamirCamp } from './expedition-pamir-camp';
import { pamirGlacier } from './expedition-pamir-glacier';
import { falls } from './expedition-falls';
import { lowerVarzob } from './expedition-varzob';
import { road } from './expedition-road';
import { gorge } from './expedition-gorge';

const hot = '#ff538e',
  cold = '#55efdb';

export const EXPEDITION: RoomDef[] = [
  build(
    'c_roof',
    'Крыши',
    -1,
    3,
    ['010', '111'],
    {
      piers: [
        [0, 14, 22],
        [22, 24, 24],
        // Learn to walk on the service terrace, then tap Jump for one tile.
        // East of the ridge a low normal roof catches every missed jump.
        [34, 46, 24],
        [47, 53, 23],
        [54, 62, 25],
        [63, 69, 26],
        [70, 89, 29],
      ],
      pits: [
        [15, 21, 27],
        [25, 33, 28],
      ],
      blocks: [
        [30, 0, 30, 16],
        [59, 0, 59, 16],
        [0, 17, 29, 17],
        [60, 17, 89, 17],
        [0, 18, 10, 22],
        [11, 18, 13, 19],
        [18, 27, 19, 27], // grounded maintenance plate interrupts two west spikes; safe one-way escape from the envelope
        [30, 1, 34, 9],
        [30, 10, 31, 12],
        [30, 12, 35, 13],
        [30, 23, 33, 23], // Cantilever, no fake cabinet above the west spikes.
        [57, 1, 59, 10],
      ],
      // A service hatch is a real one-way surface, flush with the main roof.
      // Walking across is always safe. Inside, the bench sits behind a brick veil.
      shafts: [[54, 26, 61, 28]],
      steps: [[27, 28, 25], [58, 61, 25], [60, 61, 27]], // suspended return tread and lower workshop rung
      pockets: [[11, 20, 14, 21], [54, 26, 57, 28]],
      // Natural descent to Market; leave the reciprocal shaft unchanged.
      openings: [[73, 29, 76, 33]],
    },
    [
      { type: 'start', x: 35, y: 23 },
      { type: 'save', id: 'c_roof', x: 39, y: 23 },
      { type: 'hint', x: 45, y: 22, w: 2, h: 2, text: '{jump} — прыжок',
        textTg: '{jump} — ҷаҳиш', textEn: '{jump} — jump' },
      { type: 'coins', key: 'coins:c_roof:ridge', x: 51, y: 22, amount: 5 },
      { type: 'secret', key: 'secret:c_roof:letter', x: 11, y: 20, w: 4, h: 2 },
      { ...sign(54, 22, 4, 'МОҲ', cold), roofFixture: 'moon' },
      { type: 'secret', key: 'secret:c_roof:moon', x: 54, y: 26, w: 4, h: 3, roofWorkshop: true },
      { type: 'coins', key: 'coins:c_roof:moon', purse: true, x: 55, y: 28, amount: 15, roofWorkshop: true },
      { type: 'coins', key: 'coins:c_roof:letter', purse: true, x: 12, y: 21, amount: 25 },
      { type: 'cloth', x: 30, y: 23, w: 4, kind: 'roof-cantilever' },
      { type: 'cloth', x: 54, y: 26, w: 8, kind: 'roof-workbench' },
      { type: 'cloth', x: 11, y: 20, w: 4, kind: 'roof-envelope' },
      { type: 'cloth', x: 27, y: 25, w: 2, kind: 'roof-return-tread' },
      { type: 'sign', x: 12, y: 21, wall: true, roofNote: true,
        text: 'Усто, сдачу за стекло оставила здесь. Теперь я вижу с рынка, когда ты ещё на крыше. М.',
        textTg: 'Усто, бақияи пули шишаро ин ҷо мондам. Ҳоло аз бозор мебинам, ки ту ҳанӯз дар бомӣ. М.',
        textEn: 'Usto, I left the change for the glass here. Now I can tell from the market when you’re still up on the roof. M.' },
      { type: 'cloth', x: 71, y: 26, w: 7, kind: 'roof-market' },
    ],
    { platformRating: 2, dark: 0.30 },
  ),
  build(
    'c_market',
    'Ночной рынок',
    1,
    5,
    ['11'],
    {
      piers: [
        [0, 1, 11], [2, 12, 12],
        [13, 17, 13],
        [18, 22, 12],
        [23, 29, 12],
        [42, 48, 10],
        [52, 59, 11],
      ],
      pits: [
        [30, 41, 15],
        [49, 51, 14],
      ],
      steps: [
        [12, 17, 3],
        [17, 20, 6],
        [20, 24, 9],
      ],
      blocks: [
        [0, 1, 3, 5], [5, 1, 8, 9],
        [9, 1, 10, 4],
        [30, 1, 34, 4],
        [47, 1, 51, 3],
        [55, 1, 59, 5],
      ],
      // Hop back beneath the stall counter; the roof route stays above it.
      pockets: [[5, 7, 8, 8]],
      openings: [
        [13, 0, 16, 0],
        [59, 6, 59, 10],
        [0, 6, 0, 10],
      ],
    },
    [
      { type: 'enemy', kind: 'drone', x: 44, y: 4 },
      { type: 'gate', flag: 'ab:dash', need: 'ab:dash', x: 1, y: 6, h: 5 },
      sign(2, 3, 6, 'ПЕРЕУЛОК', cold),
      ...cache('c_market:spice', 5, 8, 4, 10),
      { type: 'hint', x: 9, y: 9, w: 3, h: 2, text: 'Между тюками тянет корицей…' },
      sign(24, 6, 4, 'МЕВА', hot, 190),
      { type: 'lever', x: 28, y: 11, flag: 'market_awning' },
      { type: 'hint', x: 25, y: 9, w: 5, h: 3, text: '{attack} по рычагу', unlessFlag: 'market_awning' },
      { type: 'marketLift', x: 34, y: 11, w: 4, flag: 'market_awning' },
      { type: 'coins', key: 'coins:c_market:bread', amount: 5, x: 45, y: 9 },
      { type: 'cloth', x: 18, y: 2, w: 8, kind: 'osh' },
      { type: 'cloth', x: 42, y: 5, w: 6, kind: 'bread' },
    ],
    { platformRating: 4, puzzleRating: 1 },
  ),
  build(
    'c_bazaar',
    'Подземный базар',
    3,
    5,
    ['1'],
    {
      piers: [
        [0, 16, 11],
        [25, 29, 11],
      ],
      pits: [[17, 24, 14]],
      steps: [
        [7, 10, 8],
        [11, 13, 5],
        [13, 16, 3],
        [13, 16, 11],
      ],
      blocks: [
        [0, 1, 5, 5],
        [17, 1, 19, 4],
        [20, 1, 23, 3],
        [24, 1, 29, 5],
        [17, 1, 17, 5],
      ],
      openings: [
        [0, 6, 0, 10],
        [13, 0, 16, 0],
        [13, 12, 16, 16],
        [29, 6, 29, 10],
      ],
    },
    [
      { type: 'hint', x: 10, y: 4, w: 5, h: 2, text: 'Ветер тянет вверх, к знаку над рынком.' },
      { type: 'gate', x: 13, y: 12, w: 4, h: 1, flag: 'ab:dash', need: 'ab:dash' },
      { type: 'merchant', x: 4, y: 10 },
      { type: 'npc', x: 8, y: 10, id: 'rafik' },
      { type: 'gate', flag: 'ab:dash', need: 'ab:dash', x: 28, y: 6, h: 5 },
      { type: 'hint', x: 12, y: 9, w: 5, h: 2, need: 'dash', text: 'Над шипами: {jump}, потом {dash}' },
      { type: 'cloth', x: 17, y: 6, w: 8, kind: 'dash' },
    ],
    { indoor: true, dark: 0.36, platformRating: 4 },
  ),
  build(
    'c_shrine',
    'Святилище рывка',
    3,
    4,
    ['1'],
    {
      piers: [
        [0, 2, 11], [3, 12, 14],
        [17, 26, 13], [27, 29, 11],
      ],
      steps: [
        [20, 27, 10],
        [3, 8, 10],
        [13, 16, 13],
      ],
      blocks: [
        [1, 1, 3, 5],
        [4, 1, 8, 3],
        [15, 1, 16, 4],
        [25, 1, 28, 4], [28, 5, 28, 5],
      ],
      openings: [[13, 14, 16, 16], [0, 6, 0, 10], [29, 6, 29, 10]],
    },
    [
      { type: 'hint', x: 13, y: 11, w: 4, h: 2, need: 'dash', text: 'Держи {down}, чтобы спуститься.' },
      { type: 'gate', x: 1, y: 6, h: 5, flag: 'all:boss:serpent' },
      { type: 'gate', x: 28, y: 6, h: 5, flag: 'ab:dash', need: 'ab:dash' },
      { type: 'sign', x: 5, y: 13, text: 'Антенна молчит с тех пор, как Аждаҳо свил гнездо на Площади.' },
      sign(8, 10, 4, 'БОД', cold),
      { type: 'shrine', x: 23, y: 12, ability: 'dash' },
      { type: 'hint', x: 20, y: 7, w: 8, h: 3, need: 'dash', text: 'На вершине прыжка влево нажми {dash}.' },
      { type: 'coins', key: 'coins:c_shrine:wind', amount: 5, x: 6, y: 9 },
      { type: 'cloth', x: 12, y: 5, w: 8, kind: 'practice' },
    ],
    { indoor: true, dark: 0.42, platformRating: 3 },
  ),
  build(
    'c_teahouse',
    'Чайхана «Сомон»',
    4,
    5,
    ['11'],
    {
      piers: [
        [0, 10, 11],
        [11, 12, 12],
        [13, 36, 13],
        [37, 40, 12],
        [41, 44, 11],
        [45, 50, 9],
        [51, 54, 10],
        [55, 59, 11],
      ],
      blocks: [
        [0, 1, 6, 5],
        [28, 1, 32, 4],
        [52, 1, 59, 5],
        [34, 1, 37, 5],
        [42, 1, 47, 3],
      ],
      steps: [[13, 16, 13]],
      openings: [
        [13, 14, 16, 16],
        [0, 6, 0, 10],
        [59, 6, 59, 10],
      ],
    },
    [
      { type: 'sign', x: 14, y: 12, dir: 'down', text: 'Площадь вывесок. Спуск под настилом.' },
      { type: 'save', id: 'c_teahouse', x: 19, y: 12 },
      { type: 'hint', x: 17, y: 11, w: 5, h: 2, text: '{up} у самовара — отдых и сохранение' },
      { type: 'npc', id: 'bobo', x: 25, y: 12 },
      { type: 'cloth', x: 15, y: 6, w: 12, kind: 'tea' },
      { type: 'sign', x: 33, y: 12, dir: 'right', text: 'Дежурная курьеров. Седа ждёт у табло.' },
      { type: 'cloth', x: 43, y: 4, w: 9, kind: 'relay' },
    ],
    { indoor: true, music: 'chay', dark: 0.26, platformRating: 2 },
  ),
  // The roofline drops at Seda's desk. A double span follows the conversation.
  build(
    'c_dispatch_room',
    'Дежурная курьеров',
    6,
    5,
    ['11'],
    {
      piers: [
        [0, 6, 11],
        [7, 16, 12],
        [17, 21, 11],
        [30, 34, 10],
        [43, 47, 12],
        [48, 51, 11],
        [52, 59, 11],
      ],
      pits: [
        [22, 29, 15],
        [35, 42, 15],
      ],
      blocks: [
        [0, 1, 6, 5],
        [16, 1, 19, 4],
        [32, 1, 35, 4],
        [52, 1, 59, 5],
      ],
      openings: [
        [0, 6, 0, 10],
        [59, 6, 59, 10],
      ],
    },
    [
      { type: 'enemy', kind: 'drone', x: 26, y: 2 },
      { type: 'dispatchBoard', part: 'start', x: 11, y: 11 },
      { type: 'cloth', kind: 'post', x: 7, y: 4, w: 9 },
      { type: 'cloth', kind: 'dash', x: 22, y: 5, w: 7 },
      { ...sign(36, 8, 3, 'БАРҚ', hot, 204), steadyFlag: 'c_dispatch_done' },
      { type: 'coins', x: 32, y: 9, amount: 5, key: 'coins:c_dispatch_room:insulator' },
    ],
    { dark: 0.31, platformRating: 6 },
  ),
  build(
    'c_dispatch_practice',
    'Заслонка курьерской',
    8,
    5,
    ['1'],
    {
      piers: [
        [0, 7, 11],
        [8, 22, 12],
        [23, 29, 11],
      ],
      blocks: [
        [0, 1, 5, 5],
        [11, 1, 16, 8],
        [11, 9, 16, 9],
        [21, 1, 29, 5],
      ],
      pockets: [[11, 7, 14, 8]],
      // Jump into the recessed cable splice from the delivery lane.
      openings: [
        [0, 6, 0, 10],
        [29, 6, 29, 10],
      ],
    },
    [
      ...cache('c_dispatch_practice:splice', 11, 8, 4, 12),
      { type: 'dispatchPad', x: 13, y: 11 },
      { type: 'gate', flag: 'c_dispatch_dash', x: 22, y: 6, h: 6 },
      {
        type: 'hint',
        x: 6,
        y: 8,
        w: 6,
        h: 4,
        text: '{dash} через синюю рамку',
        unlessFlag: 'c_dispatch_dash',
      },
    ],
    { indoor: true, dark: 0.38, platformRating: 5, puzzleRating: 1 },
  ),
  // The relay is crossed twice. The second crossing leads back to the now live hatch.
  build(
    'c_dispatch_yard',
    'Двор сигнального реле',
    9,
    5,
    ['11'],
    {
      piers: [
        [0, 8, 11],
        [16, 18, 13],
        [19, 23, 12],
        [32, 38, 12],
        [39, 42, 11],
        [53, 59, 10],
      ],
      pits: [
        [9, 15, 15],
        [24, 31, 15],
        [43, 52, 15],
      ],
      steps: [
        [48, 52, 10],
        [19, 22, 9],
        [16, 19, 6],
        [12, 17, 3],
      ],
      blocks: [
        [0, 1, 5, 5],
        [26, 1, 30, 4],
        [48, 1, 59, 7],
        [57, 8, 59, 9],
      ],
      // Drop below the terminal awning, then turn into its masonry foundation.
      pockets: [[53, 11, 56, 12]],
      openings: [
        [0, 6, 0, 10],
        [13, 0, 16, 0],
      ],
    },
    [
      { type: 'enemy', kind: 'drone', x: 42, y: 4 },
      { type: 'dispatchSprint', x: 21, y: 11, returnHatch: true },
      { type: 'gate', x: 13, y: 1, w: 4, h: 1, flag: 'c_dispatch_signal' },
      { type: 'hint', x: 32, y: 9, w: 6, h: 3, text: '{up} у приёмника', unlessFlag: 'c_dispatch_signal' },
      { ...sign(45, 10, 3, 'ШАБ', hot, 174), steadyFlag: 'c_dispatch_done' },
      ...cache('c_dispatch_yard:night', 53, 12, 4, 30),
      { type: 'cloth', x: 36, y: 4, w: 7, kind: 'night' },
    ],
    { platformRating: 7, puzzleRating: 2 },
  ),
  build(
    'c_dispatch_shaft',
    'Шахта депеш',
    9,
    4,
    ['11'],
    {
      piers: [
        [0, 12, 14],
        [17, 18, 13],
        [28, 30, 10],
        [40, 49, 12],
        [50, 59, 14],
      ],
      pits: [
        [19, 27, 15],
        [31, 39, 15],
      ],
      blocks: [
        [0, 1, 6, 9],
        [7, 1, 11, 6],
        [20, 1, 24, 4],
        [29, 1, 32, 5],
        [50, 1, 59, 7],
      ],
      steps: [
        [12, 18, 13],
        [41, 43, 9],
        [45, 48, 6],
        [43, 47, 3],
      ],
      openings: [
        [13, 14, 16, 16],
        [43, 0, 46, 0],
      ],
    },
    [
      { type: 'enemy', kind: 'crawler', x: 4, y: 13, patrol: 3 },
      { type: 'cloth', x: 19, y: 6, w: 8, kind: 'dash' },
      { type: 'cloth', x: 34, y: 5, w: 6, kind: 'wire' },
      { type: 'coins', x: 29, y: 9, key: 'coins:c_dispatch_shaft:cable', amount: 5 },
      { type: 'save', x: 53, y: 13, id: 'c_dispatch_shaft' },
    ],
    { indoor: true, dark: 0.33, platformRating: 8 },
  ),
  build(
    'c_dispatch_switch',
    'Коммутатор',
    10,
    3,
    ['11', '01'],
    {
      piers: [
        [0, 12, 13],
        [17, 25, 13],
        [26, 29, 15],
        [30, 40, 28],
        [41, 49, 29],
        [50, 59, 28],
      ],
      blocks: [
        [0, 1, 6, 7],
        [0, 16, 29, 16],
        [30, 17, 30, 33],
        [26, 1, 32, 5],
        [34, 11, 41, 13],
        [50, 11, 59, 13],
        [54, 1, 59, 5],
        [55, 14, 59, 22],
      ],
      steps: [
        [12, 18, 13],
        [42, 45, 13],
        [40, 43, 16],
        [44, 48, 19],
        [40, 43, 22],
        [36, 40, 25],
      ],
      openings: [
        [13, 14, 16, 16],
        [59, 6, 59, 10],
        [59, 23, 59, 27],
      ],
    },
    [
      { type: 'enemy', kind: 'drone', x: 35, y: 4 },
      { type: 'dispatchBoard', part: 'switch', paired: true, x: 22, y: 12 },
      { type: 'gate', flag: 'c_dispatch_called', x: 56, y: 23, h: 5 },
      { type: 'gate', flag: 'c_dispatch_done', x: 56, y: 6, h: 5 },
      { type: 'cloth', kind: 'line', x: 18, y: 5, w: 8 },
      { type: 'cloth', kind: 'down', x: 42, y: 6, w: 8 },
      { type: 'cloth', kind: 'window', x: 47, y: 22, w: 8 },
    ],
    { indoor: true, dark: 0.35, platformRating: 7, puzzleRating: 3 },
  ),
  build(
    'c_dispatch_window',
    'Терминал линии 04',
    12,
    4,
    ['11'],
    {
      piers: [
        [0, 8, 11],
        [9, 20, 12],
        [44, 47, 10],
        [48, 59, 11],
      ],
      pits: [[21, 43, 15]],
      blocks: [
        [0, 1, 5, 5],
        [27, 1, 31, 4],
        [38, 1, 41, 4],
        [54, 1, 59, 6],
      ],
      steps: [
        [17, 20, 9],
        [14, 17, 6],
        [12, 16, 3],
      ],
      openings: [
        [0, 6, 0, 10],
        [13, 0, 16, 0],
      ],
    },
    [
      { type: 'enemy', kind: 'drone', x: 34, y: 2 },
      { type: 'gate', x: 13, y: 1, w: 4, h: 1, flag: 'c_dispatch_done' },
      { type: 'platform', x: 30, y: 11, w: 5, dx: -3, period: 156, suspended: true },
      { type: 'dispatchBoard', part: 'end', x: 52, y: 10 },
      { type: 'cloth', kind: 'window', x: 46, y: 3, w: 7 },
      { type: 'cloth', kind: 'call', x: 31, y: 6, w: 6 },
    ],
    { dark: 0.28, platformRating: 9 },
  ),
  build(
    'c_last_call',
    'Будка вывесок',
    12,
    2,
    ['11', '11'],
    {
      piers: [
        [0, 12, 28],
        [17, 24, 30],
        [25, 30, 28],
        [41, 59, 28],
      ],
      pits: [[31, 40, 32]],
      blocks: [
        [0, 1, 6, 22],
        [0, 18, 12, 22],
        [16, 1, 21, 18],
        [26, 10, 31, 19],
        [41, 22, 47, 22],
        [48, 22, 59, 27],
        [54, 1, 59, 21],
      ],
      steps: [
        [12, 17, 30],
        [40, 40, 25],
        [37, 40, 22],
        // Isolated sign brackets replace the broad staircase to the hidden glass.
        [49, 49, 19],
        [44, 44, 16],
        [40, 42, 13],
      ],
      pockets: [[54, 18, 57, 19]],
      openings: [
        [0, 23, 0, 27],
        [13, 31, 16, 33],
        // Only this six-tile collar connects the authored wall to the new branch.
        [54, 6, 59, 10],
      ],
    },
    [
      { type: 'enemy', kind: 'drone', x: 19, y: 22 },
      { type: 'gate', flag: 'c_caller_shutter', x: 41, y: 23, h: 5 },
      { type: 'gate', flag: RIM_NEON_ROAD_GATE, x: 59, y: 6, w: 1, h: 5, style: 'bars' },
      { type: 'lastCall', crank: true, x: 46, y: 21 },
      { type: 'lastCall', x: 43, y: 27 },
      { type: 'cloth', kind: 'maker', x: 38, y: 15, w: 6 },
      { type: 'cloth', kind: 'dash', x: 31, y: 22, w: 7 },
      ...cache('c_last_call:glass', 54, 19, 4, 15),
      { ...sign(34, 11, 3, 'НУР', hot, 176), steadyFlag: 'c_dispatch_done' },
      { type: 'coins', purse: true, x: 28, y: 9, key: 'coins:c_last_call:star', amount: 20 },
    ],
    { dark: 0.36, platformRating: 10, puzzleRating: 2 },
  ),
  makeRimNeonRoad(true,true,true), makeRimNeonEnd(true),
  makeRimNeonCache(true),
  build(
    'c_underpass',
    'Подземный переход',
    4,
    6,
    ['11'],
    {
      piers: [[0, 12, 13], [17, 21, 13], [43, 59, 12]],
      pits: [[22, 42, 15]],
      blocks: [[0, 1, 6, 7], [22, 1, 26, 4], [36, 1, 39, 3], [53, 1, 59, 11]],
      steps: [[13, 16, 3], [10, 14, 6], [13, 17, 9], [13, 16, 12]],
      pockets: [[53, 7, 57, 8]],
      openings: [[13, 0, 16, 0], [13, 13, 16, 16], [52,10,58,14], [59,11,59,14]],
    },
    [
      { type: 'enemy', kind: 'drone', x: 43, y: 2 },
      { type: 'enemy', kind: 'crawler', x: 50, y: 11, patrol: 1 },
      { type: 'gate', x: 13, y: 13, w: 4, h: 1, flag: 'all:c_dispatch_done,c_caller_met', style: 'bars' },
      { type: 'gate', x:59,y:11,w:1,h:4,flag:TUGAI_CITY_RETURN_GATE,style:'shutter' },
      { type: 'sign', x:56,y:14,wall:true,text:'Служебный ход к сухому берегу. Здесь сверяют печати смены и горной почты.',textTg:'Роҳи хидматӣ ба соҳили хушк. Ин ҷо муҳрҳои навбат ва почтаи кӯҳиро месанҷанд.',textEn:'Service passage to the dry bank. Shift and mountain-post seals are checked here.' },
      { type: 'sign', x: 11, y: 12, dir: 'down', text: 'На площадь пускают по звонку. Седа в дежурной, мастер в будке вывесок.' },
      { type: 'save', x: 6, y: 12, id: 'c_underpass' },
      { type: 'cloth', kind: 'dash', x: 22, y: 6, w: 8 },
      { type: 'cloth', kind: 'wire', x: 35, y: 5, w: 7 },
      sign(31, 11, 3, 'НОЧЬ', hot, 159),
      ...cache('c_underpass:fare', 53, 8, 5, 25),
      sign(45, 7, 6, 'КАССА', cold, 198),
    ],
    { indoor: true, dark: 0.38, platformRating: 9 },
  ),
  square,
  metro,
  depot,
  ...upper,
  ...lanterns,
  ...bridge,
  ...lowerVarzob, ...road, ...gorge, ...falls, ...cliff, ...kishlak, pamirRoad, pamirIce, pamirGlacier, pamirCamp, ...ledge, ...devBridge, ...wall, ...pass, makeMillStore(true,true), makeMillSluice(true,true,true), makeMillCounterweight(true), makeMillDrive(true,true), makeMillDrying(true,true), makeVarzobLinen(true,true), makeMillBagChute(), ...spring, ...channel, ...beacon, ...crags, makeEagleNest(true),
  ...lake, ...expeditionShore(true), ...diver, makeAshtTrail(true,true), makeAshtPasture(true,true,true), makeAshtOrchard(true,true), makeAshtFold(true,true), makeAshtCamp(true,true), makeAshtSalt(true,true,true), makeAshtCloset(true,true), makeWool(true,true,true), ...reeds, ...buoys, ...deep, pierCaissons, pierSpillway, settlingBasin, homeKitchen, makeHomeStairs(true,true,true), makeLakeDoor(true,true), ruinsWell, stair, watch, makeYard(true), hall, makeFrescoHall(true), makeShrine(true), makeRuinsPalm(true,true), court, temple, makeRail(true), makeLine(true,true,true,true), makeVault(true,true), makeRest(true), daylight, measureWorkshop, makeMeasurePivot(true), makeRuinsCoin(true,true), market, crypt, bronze, ruinDrop, edict, cloth, makeWestGate(true), makeClay(true,true,true,true), makeAsh(true), makeDye(true,true), makeGateInside(true), cistern, names, makeCaveMouth(true), makeFannPaper(true,true), batHall, trailMarks, trailFault, makeTrailMirror(true), makeResonanceLift(true,true), makeSharifArch(true,true,true), makeSharifShop(true), makeSill(true,true), trailRope, crystalWalk, drip, makeUndergroundPool(true), oldMine, wingShrine, makeGlowGrotto(true), makeFannGlass(true,true), chasmPass, maze, makeFannRoots(true), makeUnderDrop(true,true), makeUnderHall(true,true,true), makeFrame(true,true,true,true), makeChalk(true,true,true), makeRetake(true,true,true), makeUnderWaves(true,true), makeUnderCut(true,true,true,true), makeRimEchoRoad(true,true,true), makeRimEchoEnd(true), makeRimEchoCache(true), makeUnderLamp(true,true), makeUnderStage(true,true), ascent, makeGallery(true), echo, fannReturn, fannDark, fannDrain, makeFannAir(true), makeUnderNegative(true,true), fannBolt, makeFannSiphon(true), makeFannBellows(true), makeFannSump(true,true,true,true), makeFannTools(true,true,true), makeRimShiftRoad(true,true,true), makeRimShiftEnd(true), makeRimShiftCache(true), makeFannPipe(true,true), makeFannBucket(true), makeFannChain(true,true), makeFannWaves(true,true), makeFannSaltLift(true,true,true), makeOiler(true), makeFannScale(true), makeWaterGauge(true), makeKiln(true,true), makeRimKilnRoad(true,true,true), makeRimKilnEnd(true), makeRimKilnCache(true), makeWaterlineRock(true,true,true), makeBrokenSpur(true,true), makeSaltStep(true,true,true), makeSatchel(true,true), makeShears(true,true,true), makeAshtWheel(true,true), makeCloudPasture(true,true,true), makeRimCloudRoad(true,true,true), makeRimCloudEnd(true), makeRimCloudCache(true), makeHorn(true,true,true), makeTea(true), makeLakeThreads(true,true,true), makeUpperPierRoom(true,true,true,true,true), makeBird(true,true,true), makeLakeHorn(true,true,true,true), makeLakeChime(true,true,true), makeRimMirrorRoad(true,true,true), makeRimMirrorEnd(true), makeRimMirrorCache(true), makeRigger(true), ordinaryLadder, makeBeachOverlook(true,true,true,true,true), makeSpy(true), makeCloudWheel(true,true,true,true), makeFlume(true,true,true,true), makeMillRoof(true,true,true), makeAvalancheRibs(true,true,true,true,true), makeRimRidgeRoad(true,true,true), makeRimRidgeEnd(true), makeRimRidgeCache(true), makeDryingBrake(true,true,true), makeShepherdVane(true,true), makeNestLedge(true,true,true), makeStoneShelter(true,true), makeFabricSail(true,true), makeWindWhistle(true,true,true), makeOpticsShaft(true,true), makeSnowBowl(true,true), makeWatchRear(true,true,true,true,true), makePamirTrack(true,true,true), makePamirTrack02(true,true), makePamirTrack03(true,true), makePamirTrack04(true,true), makePamirTrack05(true,true), makePamirTrack06(true,true), makePamirTrack07(true,true,true), makeRimWindRoad(true,true,true), makeRimWindEnd(true), makeRimWindCache(true), makePamirTrack08(true,true), makePamirTrack09(true,true), makePamirTrack10(true,true), makePamirRope(true,true), makeTurnPlatform(true,true,true,true), makeWatchBoard(true,true,true), makePamirMailbag(true,true), makeIceGully(true,true), makeWindLedge(true,true), makeHookShrine(true,true,true), makeReliefLedge(true,true), makeReliefWinch(true,true,true,false), makePamirReturnVane(true,true,true), makeWatchSaddle(true,true), makeReliefShelter(true,true), makePamirChasm(true,true,true), makePamirPeak(true,true,true), makePamirObservatory(true,true,true), makeObservatoryEaves(true,true), makeObservatoryShutter(true,true), makePamirCopper(true,true), makeObservatoryBeacon(true,true), makePamirScree(true,true,true,true), makePostBasket(true,true,true), makeReedBundles(true,true), makeSplitChannels(true,true), makeEmptyNest(true,true), makeWillow(true,true,true), makeTugaiSpoor(true,true,true), makeTugaiWaves(true,true), makeTugaiNet(true,true,true), makeTugaiCotton(true,true,true), makeTugaiMoor(true,true,true), makeRimRiverRoad(true,true,true), makeRimRiverEnd(true), makeRimRiverCache(true), makeSurveyLookout(true,true,true), makeTugaiCamp(true,true,true,true), makeReedSea(true,true,true,true,true), makeTugaiWhisper(true,true,true), makeTugaiPoplars(true,true,true,true), makeTugaiOxbow(true,true,true), makeTugaiHeart(true), makeTugaiDen(true), makeTugaiSwamp(true,true,true,true), makeTugaiSurveyFork(true,true), makeTugaiEdge(true,true), makeHisorGate(true,true,true), makeHisorSealTrial(true,true), makeHisorWatchChange(true,true,true), makeRimCourtRoad(true,true,true), makeRimCourtEnd(true), makeRimCourtCache(true), makeHisorWall(true,true), makeHisorTower(true,true,true), makeHisorOpenLedger(true,true,true), makeHisorHall(true,true,true), makeHisorDungeon(true,true), makeHisorThrone(true,true,HISOR_THRONE_POST_ENTS),
];

addDanger(EXPEDITION);
