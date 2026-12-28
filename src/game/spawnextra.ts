import {isRestoredLetterRecipient,legacyLetterProof,letterReceipt} from '../story/expedition-rafik-letters';
import {ASHT_FOLD_LAMB,ASHT_FOLD_LAYOUT,ashtFoldKhurshedWon,isAuthoredAshtFold} from '../world/asht-fold-route';
import {ASHT_ORCHARD_LAMB,ASHT_ORCHARD_LAYOUT,isAuthoredAshtOrchard} from '../world/asht-orchard-route';
import {ASHT_SALT_LAMB,ASHT_SALT_LAYOUT,isAuthoredAshtSalt} from '../world/asht-salt-route';
import {ASHT_PASTURE_LAMB,ASHT_PASTURE_LAYOUT,isAuthoredAshtPasture} from '../world/asht-pasture-route';
import {isAuthoredAshtTrail,ASHT_TRAIL_LAMB,ASHT_TRAIL_LAYOUT} from '../world/asht-trail-route';
import {MADINA_LETTER,PAMIR_ROAD_CACHE,isAuthoredPamirRoad,madinaLetterResolved} from '../world/pamir-road-letter';
import {GLOW_FRESCO,isAuthoredGlow} from '../world/glow-canonical';
import {isAuthoredTrailRope,TRAIL_ROPE} from '../world/trail-rope-fixture';
import {isAuthoredTrailMirror,TRAIL_MIRROR} from '../world/trail-mirror-ray';
import {FAULT_RIM,isAuthoredTrailFault} from '../world/trail-fault-rim';
import {isAuthoredTrailMarks,MARKS_CHALK} from '../world/marks-chalk';
import { isAuthoredMine,MINE_CACHE } from '../world/mine-hatch';
import { basinRecordReachable,isAuthoredSettlingBasin } from '../world/expedition-pier-settling-basin';
import { isAuthoredEagleNest } from '../world/expedition-eagle-nest';
import { isAuthoredMillDrying } from '../world/expedition-mill-drying';
import { isAuthoredMillDrive } from '../world/expedition-mill-drive';
import { isAuthoredHisorThrone } from '../world/expedition-hisor-throne';
import { AuthoredHisorThroneHatchLever,AuthoredHisorThroneKeeper } from './entities/authored-hisor-throne-finale';
import { GalleryEcho } from './entities/gallery-echo';
import { galleryRole, isAuthoredFannGallery } from '../world/fann-gallery';
import { courtLetterResolved, ZUHRA_LETTER } from '../story/expedition-court';
import { atlas, expedition } from '../world/expedition-mode';
import {isAuthoredWatchSaddle,WATCH_SADDLE_LAYOUT} from '../world/watch-saddle-route';
import { WatchSaddle,WatchSaddleBasket } from './entities/watch-saddle';
import { SogdEvacuation } from './entities/sogd-evacuation';
import { CityName } from './entities/city-name';
import { CaveBrace } from './entities/cave-brace';
import { AuthoredCaveChock, AuthoredCaveDeck } from './entities/authored-cave-brace';
import { DRIP_BRACE, isAuthoredDrip } from '../world/cave-brace';
import { AshtWater } from './entities/asht-water';
import { PanjakentThreshold } from './entities/panjakent-threshold';
import { LastCall } from './entities/last-call';
import { HisorAfterwatch } from './entities/hisor-afterwatch';
import { canSeeAfterwatch } from './afterwatch';
import { isAuthoredHisorOpenLedger } from '../world/expedition-hisor-ledger';
import { HisorLedger } from './entities/hisor-ledger';
import { ReturnVane, ReturnWindow } from './entities/pamir-return';
/** Дополнительные сущности: стражи, NPC, фрески, торговец. */
import type { EntDef } from '../world/room';
import type { Entity } from './entity';
import type { Play } from './play';
import { spawnBoss } from './entities/bosses';
import './entities/bosses2';
import './entities/under';
import './entities/tigran';
import { KhurshedNpc } from './entities/bosses3';
import { Lamb, LambPen, Sheep } from './entities/flock';
import { Fresco, Merchant, Npc } from './entities/npcs';
import { FlagSpot, QuestItem } from './entities/quest';
import { rafikRoom } from './lore';
import { AddressPlate } from './entities/address';
import { MillBrake, MillCargo, MillDrive } from './entities/mill';
import { SogdDaylight, SogdRail } from './entities/sogd-shutters';
import { RoadCarriage, RoadToVarzob } from './entities/road-to-varzob';
import { isAuthoredHomeStairs,STAIRS_LAYOUT } from '../world/expedition-home-stairs';
import { FloodedHome, HomeRaft } from './entities/flooded-home';
import { RafikRating } from './entities/rafik-rating';
import { FifthRating } from './entities/fifth-rating';
import { isFifthRoom } from '../world/fifth-rating';
import { PotterBowls } from './entities/potter-bowls';
import { isBowlMarket } from '../world/potter-bowls';
import { WaterlineMark } from './entities/waterline-mark';
import { isWaterlinePier, isWaterlineRock } from '../world/waterline-mark';
import { TugaiSurvey } from './entities/tugai-survey';
import { MarketMeasure } from './entities/market-measure';
import { SogdMemory } from './entities/sogd-memory';
import { PamirWatchRoute } from './entities/pamir-watch-route';
import { Observatory } from './entities/observatory';
import { Anchor } from './entities/items';
import { RescueAnchor, RescueShelter, RescueWinch } from './entities/pamir-relief';
import { isAuthoredHisorWatchChange } from '../world/expedition-hisor-watch-change';
import { isAuthoredHisorSealTrial } from '../world/expedition-hisor-seal-test';
import { SealTrial, WatchRelief } from './entities/hisor-seal';
import { FinaleKeeper } from './entities/finale-keeper';
import { isPriceEnding, priceEndingPending } from './price-ending';
import { DispatchBoard, DispatchPad, DispatchSprint } from './entities/dispatch';
import { FannTrail } from './entities/fann-trail';
import { CliffBrace, CliffStep } from './entities/cliff-brace';
import { RiverBrake, RiverSignal } from './entities/riverbank';
import { LakeGuide } from './entities/lake-guide';
import { EchoDial } from './entities/echo-dial';
import { isAuthoredFannEcho } from '../world/fann-echo';
import { SongEcho } from './entities/song-echo';
import { LakeEcho } from './entities/lake-echo';
import { FloodRecord } from './entities/flood-record';
import { FloodMachinery } from './entities/flood-machinery';

export function spawnExtra(def: EntDef, p: Play): Entity | null {
  if(def.expeditionLetterPlacement===true&&(!expedition||atlas||p.rush))return null;
  switch (def.type) {
    case 'boss':
      return spawnBoss(p, String(def.boss), def.x, def.y);
    case 'npc': {
      const id = String(def.id);
      if (id === 'rafik' && rafikRoom(p.save) !== p.def.id) return null;
      // чабан садится пить чай только после боя
      if(id==='khurshed'&&expedition&&!atlas&&isAuthoredAshtFold(p.def)){
        const [x,y]=ASHT_FOLD_LAYOUT.tea;
        return !p.rush&&def.x===x&&def.y===y&&ashtFoldKhurshedWon(p.save)?new KhurshedNpc(p,x,y):null;
      }
      if (id === 'khurshed') return p.save.flags['boss:khurshed'] ? new KhurshedNpc(p, def.x, def.y) : null;
      return new Npc(p, def.x, def.y, id);
    }
    case 'fresco':
      if(expedition&&!atlas&&!p.rush&&isAuthoredGlow(p.def)&&def.id===GLOW_FRESCO.id&&
        (def.x!==GLOW_FRESCO.x||def.y!==GLOW_FRESCO.y))return null;
      return new Fresco(p, def.x, def.y, String(def.id));
    case 'merchant':
      return new Merchant(p, def.x, def.y, typeof def.shop === 'string' ? def.shop : 'city');
    case 'sheep':
      return new Sheep(p, def.x, def.y);
    case 'lamb':
      if(def.id==='trail'&&expedition&&!atlas&&isAuthoredAshtTrail(p.def)){
        const [x,y]=ASHT_TRAIL_LAYOUT.lamb;
        if(p.rush||def.x!==x||def.y!==y||(p.save.flags[ASHT_TRAIL_LAMB]??0)>0)return null;
        return new Lamb(x,y,'trail',true);
      }
      if(def.id==='fold'&&expedition&&!atlas&&isAuthoredAshtFold(p.def)){
        const [x,y]=ASHT_FOLD_LAYOUT.lamb;
        if(p.rush||def.x!==x||def.y!==y||(p.save.flags[ASHT_FOLD_LAMB]??0)>0)return null;
        return new Lamb(x,y,'fold',true);
      }
      if(def.id==='orchard'&&expedition&&!atlas&&isAuthoredAshtOrchard(p.def)){
        const [x,y]=ASHT_ORCHARD_LAYOUT.lamb;
        if(p.rush||def.x!==x||def.y!==y||(p.save.flags[ASHT_ORCHARD_LAMB]??0)>0)return null;
        return new Lamb(x,y,'orchard',true);
      }
      if(def.id==='salt'&&expedition&&!atlas&&isAuthoredAshtSalt(p.def)){
        const [x,y]=ASHT_SALT_LAYOUT.lamb;
        if(p.rush||def.x!==x||def.y!==y||(p.save.flags[ASHT_SALT_LAMB]??0)>0)return null;
        return new Lamb(x,y,'salt',true);
      }
      if(def.id==='pasture'&&expedition&&!atlas&&isAuthoredAshtPasture(p.def)){
        const [x,y]=ASHT_PASTURE_LAYOUT.lamb;
        if(p.rush||def.x!==x||def.y!==y||(p.save.flags[ASHT_PASTURE_LAMB]??0)>0)return null;
        return new Lamb(x,y,'pasture',true);
      }
      return p.save.flags['lamb:' + String(def.id)] ? null : new Lamb(def.x, def.y, String(def.id));
    case 'qitem': {
      const id = String(def.id);
      if(expedition&&!atlas&&id===MADINA_LETTER){
        const a=PAMIR_ROAD_CACHE.letter;
        if(p.rush||!isAuthoredPamirRoad(p.def)||def.concealed!==true||def.x!==a.x||def.y!==a.y||madinaLetterResolved(p.save.flags))return null;
        return new QuestItem(a.x,a.y,id,true);
      }
      if(expedition&&!atlas&&!p.rush&&id===MINE_CACHE.letter.id&&isAuthoredMine(p.def)&&
        (def.concealed!==true||def.x!==MINE_CACHE.letter.x||def.y!==MINE_CACHE.letter.y))return null;
      if(expedition&&!atlas&&!p.rush&&id.startsWith('let_')&&isRestoredLetterRecipient(id.slice(4))&&legacyLetterProof(p.save.flags[letterReceipt(id.slice(4))]))return null;
      if(expedition&&!atlas&&id==='let_sogdian'&&p.def.id==='l_village'){
        if(p.rush||def.x!==7||def.y!==26||def.concealed!==true||p.save.flags['talk:q_let_sogdian']===1)return null;
      }
      const courtLetter = expedition && !atlas && p.def.id === 'r_court' && id === ZUHRA_LETTER;
      const found = courtLetter ? courtLetterResolved(p.save) : p.save.flags['qi:' + id];
      return found ? null : new QuestItem(def.x, def.y, id, def.concealed === true);
    }
    case 'caveBrace': {
      if(expedition&&!atlas&&!p.rush&&isAuthoredDrip(p.def)) {
        const {chock,deck,rockMouth}=DRIP_BRACE;
        if(def.authored!==true)return null;
        if(def.span===true)
          return def.x===deck.x&&def.y===deck.y?new AuthoredCaveDeck(p,deck.x,deck.y,deck.width,rockMouth):null;
        return def.x===chock.x&&def.y===chock.y?new AuthoredCaveChock(chock.x,chock.y):null;
      }
      return new CaveBrace(p, def.x, def.y, def.span === true);
    }
    case 'ashtWater':
      return def.part === 'pin' || def.part === 'valve' || def.part === 'trough' ? new AshtWater(def.x, def.y, def.part, p) : null;
    case 'addressPlate':
      return new AddressPlate(def.x, def.y, typeof def.number === 'number' ? def.number : null);
    case 'floodRecord':
      return new FloodRecord(def.x, def.y, def.display === true,
        expedition && !atlas && def.display !== true && isAuthoredSettlingBasin(p.def)
          ? (host) => host.has('swim') && basinRecordReachable(host.save.flags) : undefined);
    case 'floodMachinery':
      return new FloodMachinery(def.x, def.y, String(def.flag));
    case 'millBrake': return new MillBrake(def.x,def.y,def.needsClutch===true&&expedition&&!atlas&&isAuthoredMillDrive(p.def));
    case 'millCargo': return new MillCargo(def.x,def.y,def.display===true,
      def.authoredDrying===true&&expedition&&!atlas&&isAuthoredMillDrying(p.def));
    case 'millDrive': return new MillDrive(def.x,def.y,def.authoredDrive===true&&expedition&&!atlas&&isAuthoredMillDrive(p.def));
    case 'millScenery': return null; // Legacy packs: the mill architecture is now baked with the room.
    case 'cityName':
      return def.part === 'square' || def.part === 'press' || def.part === 'wall' ? new CityName(def.x, def.y, def.part) : null;
    case 'roadToVarzob':
      return def.part === 'nasiba' || def.part === 'reset' || def.part === 'flag' || def.part === 'post'
        ? new RoadToVarzob(def.x, def.y, def.part) : null;
    case 'roadCarriage': return new RoadCarriage(p, def.y);
    case 'floodedHome':
      return def.part === 'gulchehra' || def.part === 'kitchen' || def.part === 'pin' || def.part === 'rubbing'
        ? new FloodedHome(def.x, def.y, def.part) : null;
    case 'homeRaft': return new HomeRaft(p, def.x, def.y,
      expedition&&!atlas&&isAuthoredHomeStairs(p.def)&&def.x===STAIRS_LAYOUT.raft.x&&def.y===STAIRS_LAYOUT.raft.bottom);
    case 'fifthRating': {
      const part=def.part;
      if(!expedition||atlas||p.rush)return null;
      if(part==='phone'||part==='board')return isFifthRoom(p.def,'yard')?new FifthRating(def.x,def.y,part,p):null;
      return (part==='tape'||part==='wheel'||part==='lift')&&isFifthRoom(p.def,'scan')?new FifthRating(def.x,def.y,part,p):null;
    }
    case 'potterBowls': return expedition&&!atlas&&!p.rush&&isBowlMarket(p.def)?new PotterBowls():null;
    case 'waterlineMark': {
      const part=def.part;
      if(!expedition||atlas||p.rush)return null;
      if(part==='post')return isWaterlinePier(p.def)?new WaterlineMark(def.x,def.y,part):null;
      return (part==='west'||part==='east')&&isWaterlineRock(p.def)?new WaterlineMark(def.x,def.y,part):null;
    }
    case 'rafikRating':
      return def.part === 'phone' || def.part === 'receipt' || def.part === 'wheel' || def.part === 'route'
        ? new RafikRating(def.x, def.y, def.part, p) : null;
    case 'tugaiSurvey':
      return def.part === 'arzu' || def.part === 'bridge' || def.part === 'reeds' || def.part === 'ford'
        || def.part === 'brush' || def.part === 'bank' || def.part === 'trail' ? new TugaiSurvey(def.x, def.y, def.part) : null;
    case 'marketMeasure':
      return def.part === 'zarrina' || def.part === 'left' || def.part === 'right' || def.part === 'pin' || def.part === 'beam'
        ? new MarketMeasure(def.x, def.y, def.part) : null;
    case 'threshold': return new PanjakentThreshold(def.x, def.y, def.weight === true);
    case 'sogdRail': return new SogdRail(def.x, def.y);
    case 'sogdDaylight': return new SogdDaylight(def.x, def.y);
    case 'sogdEvacuation':
      return def.part === 'inside' || def.part === 'outside' ? new SogdEvacuation(def.x, def.y, def.part === 'inside') : null;
    case 'sogdMemory':
      if (def.panel === 'edict' || def.panel === 'cloth' || def.panel === 'names' || def.panel === 'witnessGate') return new SogdMemory(p, def.x, def.y, def.panel);
      return null;
    case 'reliefReturnAnchor': return p.save.flags.pamir_relief_done ? new Anchor(def.x, def.y) : null;
    case 'watchSaddle': {
      const authored=expedition&&!atlas&&isAuthoredWatchSaddle(p.def);
      return !p.rush ? new WatchSaddle(def.x,def.y,authored) : null;
    }
    case 'watchSaddleBasket':
      return !p.rush&&expedition&&!atlas&&isAuthoredWatchSaddle(p.def)&&
        def.x===WATCH_SADDLE_LAYOUT.basket[0]&&def.y===WATCH_SADDLE_LAYOUT.basket[1]
          ?new WatchSaddleBasket(def.x,def.y):null;
    case 'returnVane': return new ReturnVane(def.x, def.y);
    case 'returnWindow': return new ReturnWindow(def.x, def.y, def.hisor === true);
    case 'rescueAnchor': return new RescueAnchor(def.x, def.y);
    case 'rescueWinch': return new RescueWinch(def.x, def.y);
    case 'rescueShelter': return new RescueShelter(def.x, def.y);
    case 'hisorLedger':
      return def.part === 'duty' || def.part === 'receipt' || def.part === 'desk'
        ? new HisorLedger(def.x, def.y, def.part, expedition&&!atlas&&isAuthoredHisorOpenLedger(p.def)) : null;
    case 'sealTrial': return new SealTrial(def.x, def.y, expedition&&!atlas&&isAuthoredHisorSealTrial(p.def));
    case 'watchRelief': return new WatchRelief(def.x, def.y, expedition&&!atlas&&isAuthoredHisorWatchChange(p.def));
    case 'hisorAfterwatch':
      return !p.rush && canSeeAfterwatch(p.save) ? new HisorAfterwatch(def.x, def.y, def.frame === true) : null;
    case 'hisorThroneKeeper':
      return expedition&&!atlas&&!p.rush&&isAuthoredHisorThrone(p.def)?new AuthoredHisorThroneKeeper(def.x,def.y):null;
    case 'hisorThroneHatchLever':
      return expedition&&!atlas&&!p.rush&&isAuthoredHisorThrone(p.def)?new AuthoredHisorThroneHatchLever(def.x,def.y):null;
    case 'finaleKeeper':
      return !p.rush && (priceEndingPending(p.save) || (!!p.save.flags['boss:shadow'] && isPriceEnding(p.save.ending))) ? new FinaleKeeper(def.x, def.y) : null;
    case 'lastCall': return new LastCall(def.x, def.y, def.crank === true);
    case 'dispatchBoard':
      return def.part === 'start' || def.part === 'switch' || def.part === 'end' ? new DispatchBoard(def.x, def.y, def.part, def.paired === true) : null;
    case 'dispatchPad': return new DispatchPad(def.x, def.y);
    case 'dispatchSprint': return new DispatchSprint(def.x, def.y, def.returnHatch === true);
    case 'pamirWatchRoute':
      return def.part === 'pin' || def.part === 'ledger' || def.part === 'handle'
        ? new PamirWatchRoute(def.x, def.y, def.part) : null;
    case 'observatory':
      return def.part === 'shutter' || def.part === 'beacon' || def.part === 'marker'
        ? new Observatory(def.x, def.y, def.part) : null;
    case 'fannTrail':
      if(expedition&&!atlas&&!p.rush&&isAuthoredTrailMarks(p.def))
        return def.part==='chalk'&&def.x===MARKS_CHALK.x&&def.y===MARKS_CHALK.y?new FannTrail(def.x,def.y,'chalk',true):null;
      if(expedition&&!atlas&&!p.rush&&isAuthoredTrailFault(p.def))
        return def.part==='rim'&&def.x===FAULT_RIM.x&&def.y===FAULT_RIM.y?new FannTrail(def.x,def.y,'rim',false,true):null;
      if(expedition&&!atlas&&!p.rush&&isAuthoredTrailMirror(p.def))
        return def.part==='mirror'&&def.x===TRAIL_MIRROR.x&&def.y===TRAIL_MIRROR.y?new FannTrail(def.x,def.y,'mirror',false,false,true):null;
      if(expedition&&!atlas&&!p.rush&&isAuthoredTrailRope(p.def))
        return def.part==='rope'&&def.x===TRAIL_ROPE.x&&def.y===TRAIL_ROPE.y?new FannTrail(def.x,def.y,'rope',false,false,false,true):null;
      return def.part === 'chalk' || def.part === 'rim' || def.part === 'mirror' || def.part === 'rope' || def.part === 'ledger'
        ? new FannTrail(def.x, def.y, def.part) : null;
    case 'cliffStep': return new CliffStep(p, def.x, def.y, def.manual === true);
    case 'cliffBrace':
      return def.part === 'anchor' || def.part === 'catch' ? new CliffBrace(def.x, def.y, def.part, def.manual === true) : null;
    case 'riverBrake': return new RiverBrake(def.x, def.y);
    case 'riverSignal': return def.part === 'gauge' || def.part === 'beacon' ? new RiverSignal(def.x, def.y, def.part, def.manual === true) : null;
    case 'lakeGuide': return def.part === 'bank' || def.part === 'bell' || def.part === 'fork' ? new LakeGuide(def.x, def.y, def.part) : null;
    case 'echoDial': return new EchoDial(def.x, def.y, expedition && !atlas && isAuthoredFannEcho(p.def));
    case 'songEcho': return new SongEcho(def.x, def.y);
    case 'galleryEcho':
      return expedition && !atlas && isAuthoredFannGallery(p.def) && galleryRole(def.role) ? new GalleryEcho(def.x,def.y,def.role) : null;
    case 'lakeEcho':
      return new LakeEcho(def.x, def.y);
    case 'flagspot':
      return new FlagSpot(def.x,def.y,String(def.id),def.silentWithoutQuest===true&&expedition&&!atlas&&isAuthoredEagleNest(p.def));
    case 'pen':
      return new LambPen(def.x, def.y, typeof def.w === 'number' ? def.w : 6);
    default:
      return null;
  }
}
