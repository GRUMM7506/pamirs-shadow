import { tugaiCityPair,tugaiCityLinked,tugaiCityReturnAllowed } from '../world/tugai-city-return';
import {expeditionLegacyTravelReady} from '../story/expedition-legacy-travel';
import {neonEndPair,neonEndLinked,neonEndTravelReady} from '../story/expedition-neon-end-route';
import {RIM_NEON_END_ROOM} from '../world/neon-rim-end-route';
import {neonCachePair,neonCacheLinked,neonCachePassKey,neonCacheDiscovered} from '../story/expedition-neon-cache-route';
import {RIM_NEON_CACHE_ROOM,isAuthoredRimNeonCache} from '../world/neon-rim-cache-route';
import {neonRoadPair,neonRoadLinked} from '../story/expedition-neon-road-route';
import {RIM_NEON_ROAD_ROOM} from '../world/neon-rim-road-route';
import {echoCachePair,echoCacheLinked,echoCachePassKey,echoCacheDiscovered} from '../story/expedition-echo-cache-route';
import {RIM_ECHO_CACHE_ROOM,isAuthoredRimEchoCache} from '../world/echo-rim-cache-route';
import {cloudCachePair,cloudCacheLinked,cloudCachePassKey,cloudCacheDiscovered} from '../story/expedition-cloud-cache-route';
import {RIM_CLOUD_CACHE_ROOM,isAuthoredRimCloudCache} from '../world/cloud-rim-cache-route';
import {RIM_CLOUD_ROAD_ROOM} from '../world/cloud-rim-road-route';
import {RIM_CLOUD_END_ROOM} from '../world/cloud-rim-end-route';
import {cloudEndTravelReady} from '../story/expedition-cloud-end-route';
import {riverCachePair,riverCacheLinked,riverCachePassKey,riverCacheDiscovered} from '../story/expedition-river-cache-route';
import {RIM_RIVER_CACHE_ROOM,isAuthoredRimRiverCache} from '../world/river-rim-cache-route';
import {RIM_RIVER_END_ROOM} from '../world/river-rim-end-route';
import {riverEndTravelReady} from '../story/expedition-river-end-route';
import {courtCachePair,courtCacheLinked,courtCachePassKey,courtCacheDiscovered} from '../story/expedition-court-cache-route';
import {RIM_COURT_CACHE_ROOM,isAuthoredRimCourtCache} from '../world/court-rim-cache-route';
import {RIM_WIND_CACHE_ROOM,isAuthoredRimWindCache} from '../world/wind-rim-cache-route';
import {windCachePair,windCacheLinked,windCachePassKey,windCacheDiscovered} from '../story/expedition-wind-cache-route';
import {RIM_WIND_END_ROOM,isAuthoredRimWindEnd} from '../world/wind-rim-end-route';
import {windEndTravelReady} from '../story/expedition-wind-end-route';
import type {Ability} from '../game/player';
import {shiftCachePair,shiftCacheLinked,shiftCachePassKey,shiftCacheDiscovered} from '../story/expedition-shift-cache-route';
import {RIM_SHIFT_CACHE_ROOM,isAuthoredRimShiftCache} from '../world/shift-rim-cache-route';
import {kilnCachePair,kilnCacheLinked,kilnCachePassKey,kilnCacheDiscovered} from '../story/expedition-kiln-cache-route';
import {RIM_KILN_CACHE_ROOM,isAuthoredRimKilnCache} from '../world/kiln-rim-cache-route';
import {mirrorCachePair,mirrorCacheLinked,mirrorCachePassKey,mirrorCacheDiscovered} from '../story/expedition-mirror-cache-route';
import {RIM_MIRROR_CACHE_ROOM,isAuthoredRimMirrorCache} from '../world/mirror-cache-route';
import {ridgeCachePair,ridgeCacheLinked,ridgeCachePassKey,ridgeCacheDiscovered} from '../story/expedition-ridge-cache-route';
import {RIM_RIDGE_CACHE_ROOM,isAuthoredRimRidgeCache} from '../world/ridge-cache-route';
import {paperPair,paperLinked,paperAllows} from '../story/expedition-paper-route';
import {FANN_PAPER_ROOM} from '../world/paper-route';
import {whisperPair,whisperLinked,whisperAllows} from '../story/expedition-whisper-route';
import {TUGAI_WHISPER_ROOM} from '../world/whisper-route';
import {mailbagPair,mailbagLinked,mailbagAllows} from '../story/expedition-mailbag-route';
import {PAMIR_MAILBAG_ROOM} from '../world/mailbag-route';
import {copperPair,copperLinked,copperAllows} from '../story/expedition-copper-route';
import {PAMIR_COPPER_ROOM} from '../world/copper-route';
import {negativePair,negativeLinked,negativeAllows} from '../story/expedition-negative-route';
import {UNDER_NEGATIVE_ROOM} from '../world/negative-route';
import {glassPair,glassLinked,glassAllows} from '../story/expedition-glass-route';
import {FANN_GLASS_ROOM} from '../world/glass-route';
import {coinPair,coinLinked,coinAllows} from '../story/expedition-coin-route';
import {RUINS_COIN_ROOM} from '../world/coin-route';
import {palmPair,palmLinked,palmAllows} from '../story/expedition-palm-route';
import {RUINS_PALM_ROOM} from '../world/palm-route';
import {closetPair,closetLinked,closetAllows} from '../story/expedition-asht-closet-route';
import {ASHT_CLOSET_ROOM} from '../world/asht-closet-route';
import {linenPair,linenLinked,linenAllows} from '../story/expedition-linen-route';
import {VARZOB_LINEN_ROOM} from '../world/linen-route';
import {underStageWon} from '../story/expedition-under-stage';
import {isUnderStagePair,underStageLinked} from '../story/expedition-under-stage-progress';
import {UNDER_STAGE_ROOM,isAuthoredUnderStage} from '../world/under-stage-route';
import {isUnderHallPair,underHallLinked,underHallTravelReady} from '../story/expedition-under-hall-progress';
import {sharifArchTravelReady} from '../story/expedition-sharif-checkpoint';
import {SHARIF_ARCH_ROOM} from '../world/sharif-arch-route';
import {RESONANCE_LIFT_ROOM} from '../world/resonance-lift-route';
import {UNDER_HALL_ROOM} from '../world/under-hall-route';
import {isUnderDropPair,underDropPassKnown,underDropSeamKey} from '../story/expedition-under-drop-receipt';
import {UNDER_DROP_ROOM} from '../world/under-drop-route';
import {isAuthoredAshtTrail,ASHT_TRAIL_SECRET} from '../world/asht-trail-route';
import {isAuthoredTugaiOxbow,TUGAI_OXBOW_SECRET} from '../world/tugai-oxbow-route';
import {PAMIR_ROAD_CACHE,isAuthoredPamirRoad} from '../world/pamir-road-letter';
import { isAuthoredRuinsWell,RUINS_WELL_SECRET } from '../world/expedition-ruins-well';
import { CAISSON_SECRET,isAuthoredPierCaissons } from '../world/expedition-pier-caissons';
import { HISOR_GATE_ALLEY,HISOR_GATE_ROOM,hisorGateCheckpoint } from '../world/expedition-hisor-gate';
/** Отрисовка карты мира: комнаты, проходы, маркеры. Общая для экрана карты и мини-карты. */
import { T } from '../engine/tilemap';
import { MOVE, TILE } from '../config';
import type { Play } from '../game/play';
import { boundaries, mapAnchor, ownsCell, CELL_H, CELL_W, parseRoom, type RoomDef } from '../world/room';
import { allRooms, getRoom, roomAtCell, worldRevision } from '../world/world';
import { atlas, expedition } from '../world/expedition-mode';
import { CAVE_MOUTH_ROOM, caveMouthCheckpoint, isAuthoredCaveMouth } from '../world/cave-mouth';
import { FANN_ROOTS_ROOM, ROOTS_SECRET, isAuthoredFannRoots, rootsCheckpoint } from '../world/fann-roots';
import { ZONES } from '../world/zones';

export interface Door {
  side: 'l' | 'r' | 'u' | 'd';
  /** Центр прохода вдоль стороны комнаты, доля 0..1. */
  pos: number;
  /** Комната за проходом. */
  to: string;
  edge?: number;
  key?: string;
}

export interface RoomInfo {
  def: RoomDef;
  /** Проходы в соседние комнаты (ломкие и ложные стены — не проходы: секреты карта не выдаёт). */
  doors: Door[];
  /** Тайные ходы: ложная или ломкая стена на краю комнаты. На карте — только после того, как герой прошёл. */
  hidden: Door[];
  save: boolean;
  merchant: boolean;
  npc: boolean;
  shrine: boolean;
  fresco: string[];
  /** Ключи тайников комнаты (как в save.collected). */
  secrets: string[];
  /** Не каждый сохранённый тайник раскрывается подсказками картографа. */
  hintedSecrets: string[];
}

let revision = -1;
let infos: Map<string, RoomInfo> | null = null;
export function roomInfos(): Map<string, RoomInfo> {
  if (infos && revision === worldRevision) return infos;
  revision = worldRevision;
  infos = new Map();
  for (const def of allRooms()) {
    const pr = parseRoom(def);
    const m = pr.map;
    const open = (x: number, y: number): boolean => {
      const t = m.data[y * m.w + x];
      return t !== T.SOLID && t !== T.ICE && t !== T.SPIKE && t !== T.BREAK && t !== T.FAKE;
    };
    const veiled = (x: number, y: number): boolean => {
      const t = m.data[y * m.w + x];
      return t === T.BREAK || t === T.FAKE;
    };
    const doors: Door[] = [];
    const hidden: Door[] = [];
    /** Отрезки открытых тайлов вдоль стороны → проходы. */
    const scan = (n: number, isOpen: (i: number) => boolean, add: (mid: number) => void): void => {
      let s0 = -1;
      for (let i = 0; i <= n; i++) {
        const o = i < n && isOpen(i);
        if (o && s0 < 0) s0 = i;
        if (!o && s0 >= 0) {
          add((s0 + i) / 2);
          s0 = -1;
        }
      }
    };
    for (const b of boundaries(def)) {
      const n=roomAtCell(def.x+b.i+b.dx,def.y+b.j+b.dy);
      if (!n) continue;
      if(expedition&&!atlas&&tugaiCityPair(def,n)&&!tugaiCityLinked(def,n))continue;
      const edge=b.dx ? b.i+Number(b.dx>0) : b.j+Number(b.dy>0);
      const offset=b.dx ? b.y : b.x;
      const run=(test:typeof open,into:Door[])=>scan(b.length,
        t=>test(b.x+(b.dx?0:t),b.y+(b.dy?0:t)),mid=>{
          const pos=(offset+mid)/(b.dx?m.h:m.w);
          const key=def.footprint||n.footprint ? passKey(def.id,n.id)+'@'+(b.dx?'x':'y')+
            ((b.dx?def.x:def.y)+edge)+','+((b.dx?def.y*CELL_H:def.x*CELL_W)+offset+mid) : undefined;
          const cache=expedition&&!atlas&&key===ridgeCachePassKey()&&ridgeCachePair(def,n)&&ridgeCacheLinked(def.id===RIM_RIDGE_CACHE_ROOM?def:n,def.id===RIM_RIDGE_CACHE_ROOM?n:def);
          const mirrorCache=expedition&&!atlas&&key===mirrorCachePassKey()&&mirrorCachePair(def,n)&&mirrorCacheLinked(def.id===RIM_MIRROR_CACHE_ROOM?def:n,def.id===RIM_MIRROR_CACHE_ROOM?n:def);
          const kilnCache=expedition&&!atlas&&key===kilnCachePassKey()&&kilnCachePair(def,n)&&kilnCacheLinked(def.id===RIM_KILN_CACHE_ROOM?def:n,def.id===RIM_KILN_CACHE_ROOM?n:def);
          const shiftCache=expedition&&!atlas&&key===shiftCachePassKey()&&shiftCachePair(def,n)&&shiftCacheLinked(def.id===RIM_SHIFT_CACHE_ROOM?def:n,def.id===RIM_SHIFT_CACHE_ROOM?n:def);
          if(expedition&&!atlas&&neonEndPair(def,n)&&!neonEndLinked(def.id===RIM_NEON_END_ROOM?def:n,def.id===RIM_NEON_END_ROOM?n:def))return;
          if(expedition&&!atlas&&neonRoadPair(def,n)&&!neonRoadLinked(def.id===RIM_NEON_ROAD_ROOM?def:n,def.id===RIM_NEON_ROAD_ROOM?n:def))return;
          const neonPair=expedition&&!atlas&&neonCachePair(def,n);
          const neonCache=neonPair&&key===neonCachePassKey()&&neonCacheLinked(def.id===RIM_NEON_CACHE_ROOM?def:n,def.id===RIM_NEON_CACHE_ROOM?n:def);
          if(neonPair&&!neonCache)return;
          const echoPair=expedition&&!atlas&&echoCachePair(def,n);
          const echoCache=echoPair&&key===echoCachePassKey()&&echoCacheLinked(def.id===RIM_ECHO_CACHE_ROOM?def:n,def.id===RIM_ECHO_CACHE_ROOM?n:def);
          if(echoPair&&!echoCache)return;
          const cloudPair=expedition&&!atlas&&cloudCachePair(def,n);
          const cloudCache=cloudPair&&key===cloudCachePassKey()&&cloudCacheLinked(def.id===RIM_CLOUD_CACHE_ROOM?def:n,def.id===RIM_CLOUD_CACHE_ROOM?n:def);
          if(cloudPair&&!cloudCache)return;
          const riverPair=expedition&&!atlas&&riverCachePair(def,n);
          const riverCache=riverPair&&key===riverCachePassKey()&&riverCacheLinked(def.id===RIM_RIVER_CACHE_ROOM?def:n,def.id===RIM_RIVER_CACHE_ROOM?n:def);
          if(riverPair&&!riverCache)return;
          const courtPair=expedition&&!atlas&&courtCachePair(def,n);
          const courtCache=courtPair&&key===courtCachePassKey()&&courtCacheLinked(def.id===RIM_COURT_CACHE_ROOM?def:n,def.id===RIM_COURT_CACHE_ROOM?n:def);
          if(courtPair&&!courtCache)return;
          const windCache=expedition&&!atlas&&key===windCachePassKey()&&windCachePair(def,n)&&windCacheLinked(def.id===RIM_WIND_CACHE_ROOM?def:n,def.id===RIM_WIND_CACHE_ROOM?n:def);
          (cache||mirrorCache||kilnCache||shiftCache||windCache||courtCache||riverCache||cloudCache||echoCache||neonCache?hidden:into).push({side:b.side,pos,to:n.id,edge,key});
        });
      run(open,doors);
      run(veiled,hidden);
    }
    const secrets = pr.ents.filter((e) => e.type === 'secret').map((e) => typeof e.key === 'string' ? e.key : `secret:${def.id}:${e.x},${e.y}`);
    const concealed = expedition && !atlas && (isAuthoredAshtTrail(def) ? ASHT_TRAIL_SECRET : isAuthoredTugaiOxbow(def) ? TUGAI_OXBOW_SECRET : isAuthoredFannRoots(def) ? ROOTS_SECRET
      : isAuthoredPierCaissons(def) ? CAISSON_SECRET : isAuthoredRuinsWell(def) ? RUINS_WELL_SECRET
        : isAuthoredPamirRoad(def) ? PAMIR_ROAD_CACHE.zone.key : null);
    infos.set(def.id, {
      def,
      doors,
      hidden,
      save: pr.ents.some((e) => e.type === 'save'),
      merchant: pr.ents.some((e) => e.type === 'merchant'),
      npc: def.id === 'k_sharif_shop' || pr.ents.some((e) => e.type === 'npc'),
      shrine: pr.ents.some((e) => e.type === 'shrine'),
      fresco: pr.ents.filter((e) => e.type === 'fresco').map((e) => String(e.id)),
      secrets,
      hintedSecrets: concealed ? secrets.filter(k => k !== concealed) : secrets,
    });
  }
  return infos;
}

/** Куда можно доехать: чайханы в комнатах, где герой уже был. Слева направо по карте. */
export function travelStops(visited: readonly string[], flags: Record<string, number> = {}, bosses: readonly string[] = [], abilities:readonly Ability[]=[],collected:readonly string[]=[]): RoomDef[] {
  const out: RoomDef[] = [];
  for (const info of roomInfos().values()) {
    if (!info.save || !visited.includes(info.def.id)) continue;
    if(expedition&&!atlas&&!expeditionLegacyTravelReady(info.def.id,{flags,bosses,abilities,collected}))continue;
    // An imported visit is not the public opening. Do not advertise a
    // short ride into an Expedition samovar whose two gates are both shut.
    if (expedition && !atlas && isAuthoredCaveMouth(info.def) && caveMouthCheckpoint(flags) !== CAVE_MOUTH_ROOM) continue;
    if (expedition && !atlas && isAuthoredFannRoots(info.def) && rootsCheckpoint(flags) !== FANN_ROOTS_ROOM) continue;
    if(expedition&&!atlas&&info.def.id===RIM_NEON_END_ROOM&&!neonEndTravelReady({visited:[...visited],flags,abilities:[...abilities]},getRoom))continue;
    if(expedition&&!atlas&&info.def.id===RIM_CLOUD_END_ROOM&&!cloudEndTravelReady({visited:[...visited],flags,bosses:[...bosses],abilities:[...abilities]},getRoom))continue;
    if(expedition&&!atlas&&info.def.id===RIM_RIVER_END_ROOM&&!riverEndTravelReady({visited:[...visited],flags,bosses:[...bosses],abilities:[...abilities]},getRoom))continue;
    if(expedition&&!atlas&&info.def.id===RIM_WIND_END_ROOM&&!windEndTravelReady({visited:[...visited],flags,bosses:[...bosses],abilities:[...abilities]},getRoom))continue;
    if(expedition&&!atlas&&info.def.id===SHARIF_ARCH_ROOM&&!sharifArchTravelReady(visited,info.def,getRoom(RESONANCE_LIFT_ROOM)))continue;
    if(expedition&&!atlas&&info.def.id===UNDER_HALL_ROOM&&!underHallTravelReady(visited,info.def,getRoom(UNDER_DROP_ROOM)))continue;
    if (expedition && !atlas && info.def.id===HISOR_GATE_ROOM &&
        hisorGateCheckpoint({flags,bosses},info.def,getRoom(HISOR_GATE_ALLEY))!==HISOR_GATE_ROOM) continue;
    out.push(info.def);
  }
  return out.sort((a, b) => a.x - b.x || a.y - b.y);
}

export function worldBounds(): { x0: number; y0: number; x1: number; y1: number } {
  let x0 = 1e9;
  let y0 = 1e9;
  let x1 = -1e9;
  let y1 = -1e9;
  for (const r of allRooms()) {
    x0 = Math.min(x0, r.x);
    y0 = Math.min(y0, r.y);
    x1 = Math.max(x1, r.x + r.w);
    y1 = Math.max(y1, r.y + r.h);
  }
  return { x0, y0, x1, y1 };
}

export type Known = 'visited' | 'mapped' | null;

export function known(p: Play, def: RoomDef): Known {
  if(expedition&&!atlas&&!p.rush&&def.id===RIM_NEON_CACHE_ROOM)return isAuthoredRimNeonCache(def)&&neonCacheLinked(def,getRoom(RIM_NEON_ROAD_ROOM))&&neonCacheDiscovered(p.save)?'visited':null;
  if(expedition&&!atlas&&!p.rush&&def.id===RIM_ECHO_CACHE_ROOM)return isAuthoredRimEchoCache(def)&&echoCacheLinked(def,getRoom('rim_echo_road'))&&echoCacheDiscovered(p.save)?'visited':null;
  if(expedition&&!atlas&&!p.rush&&def.id===RIM_CLOUD_CACHE_ROOM)return isAuthoredRimCloudCache(def)&&cloudCacheLinked(def,getRoom(RIM_CLOUD_ROAD_ROOM))&&cloudCacheDiscovered(p.save)?'visited':null;
  if(expedition&&!atlas&&!p.rush&&def.id===RIM_RIVER_CACHE_ROOM)return isAuthoredRimRiverCache(def)&&riverCacheLinked(def,getRoom('rim_river_road'))&&riverCacheDiscovered(p.save)?'visited':null;
  if(expedition&&!atlas&&!p.rush&&def.id===RIM_COURT_CACHE_ROOM)return isAuthoredRimCourtCache(def)&&courtCacheLinked(def,getRoom('rim_court_road'))&&courtCacheDiscovered(p.save)?'visited':null;
  if(expedition&&!atlas&&!p.rush&&isAuthoredRimWindCache(def))return windCacheDiscovered(p.save)?'visited':null;
  if(expedition&&!atlas&&!p.rush&&isAuthoredRimShiftCache(def))return shiftCacheDiscovered(p.save)?'visited':null;
  if(expedition&&!atlas&&!p.rush&&isAuthoredRimKilnCache(def))return kilnCacheDiscovered(p.save)?'visited':null;
  if(expedition&&!atlas&&!p.rush&&isAuthoredRimMirrorCache(def))return mirrorCacheDiscovered(p.save)?'visited':null;
  if(expedition&&!atlas&&!p.rush&&isAuthoredRimRidgeCache(def))return ridgeCacheDiscovered(p.save)?'visited':null;
  if (p.save.visited.includes(def.id)) return 'visited';
  // тайную комнату карта зоны не показывает: её находят ногами
  if (p.save.flags['map:' + def.zone] && !def.secret) return 'mapped';
  return null;
}

/**
 * The death receipt stores the safe Player body origin, not its centre or an
 * atlas cell. Project that centre in the original local coordinate envelope.
 * An old invalid/cropped coordinate only supports a room-level map anchor;
 * never move the purse, imply a recovered position, or reveal an unknown room.
 */
export function droppedCoinsMapCell(p: Play, legacyY = 0.7): [number, number] | null {
  const dr = p.save.dropped;
  const def = dr && getRoom(dr.room);
  if (!dr || !def) return null;
  // The separate older worlds keep their established icon positions.
  if (!expedition || atlas || p.rush) return [def.x + 0.5, def.y + legacyY];
  if (known(p, def) !== 'visited') return null;
  if (Number.isFinite(dr.x) && Number.isFinite(dr.y) && dr.x >= -MOVE.hitboxW / 2 && dr.y >= 0) {
    const x = (dr.x + MOVE.hitboxW / 2) / (CELL_W * TILE);
    const y = (dr.y + MOVE.hitboxH / 2) / (CELL_H * TILE);
    if (ownsCell(def, Math.floor(x), Math.floor(y))) return [def.x + x, def.y + y];
  }
  const [x, y] = mapAnchor(def);
  return ownsCell(def, Math.floor(x), Math.floor(y)) ? [def.x + x, def.y + y] : null;
}

/** Флаг «этим тайным ходом уже ходили» — один на пару комнат. */
export function passKey(a: string, b: string): string {
  return 'pass:' + (a < b ? a + '|' + b : b + '|' + a);
}

/** Цвета проходов на карте (они же в легенде). */
export const MAP_DOOR = '#fff3c4';
export const MAP_NEW = '#7dffb0';
export const MAP_SECRET = '#ff8ad0';

/** Прямоугольник выхода текущей комнаты: мини-карта рисует его поверх кэша (ведущий в новое — мигает). */
export interface MiniExit {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'known' | 'fresh' | 'secret';
}

/**
 * Спокойный режим для мини-карты: соседние комнаты приглушены, текущая — в белой рамке, героя и мигания нет
 * (это живое, оно рисуется поверх кэша). Комнаты вне `view` пропускаются целиком.
 */
export interface MiniMap {
  view: { x0: number; y0: number; x1: number; y1: number };
  /** Заполняется при рисовании: выходы текущей комнаты. */
  exits: MiniExit[];
}

/**
 * Нарисовать карту. ox/oy — экранная позиция клетки (0,0) мира, cw/ch — размер клетки в пикселях.
 * Между комнатами — тёмный зазор в 2 px; проходы — светлые перемычки через него, ровно там, где они в комнате.
 * Выход туда, где герой ещё не был, мигает зелёным.
 */
export function drawRooms(ctx: CanvasRenderingContext2D, p: Play, ox: number, oy: number, cw: number, ch: number, t: number, markers: boolean, mini?: MiniMap): void {
  const cur = p.def.id;
  const outside = (d: RoomDef): boolean => {
    if (!mini) return false;
    const x = ox + d.x * cw;
    const y = oy + d.y * ch;
    return x > mini.view.x1 + 4 || y > mini.view.y1 + 4 || x + d.w * cw < mini.view.x0 - 4 || y + d.h * ch < mini.view.y0 - 4;
  };
  const all = roomInfos();
  const under=expedition&&!atlas&&!p.rush;
  const hallDiscovered=under&&p.save.visited.includes(UNDER_DROP_ROOM)&&p.save.visited.includes(UNDER_HALL_ROOM)&&
    underHallLinked(all.get(UNDER_HALL_ROOM)?.def,all.get(UNDER_DROP_ROOM)?.def);
  const stageDiscovered=under&&p.save.visited.includes(UNDER_HALL_ROOM)&&p.save.visited.includes(UNDER_STAGE_ROOM)&&
    underStageLinked(all.get(UNDER_STAGE_ROOM)?.def,all.get(UNDER_HALL_ROOM)?.def);
  const underSeam=under?underDropSeamKey(all.get(FANN_ROOTS_ROOM)?.def,all.get(UNDER_DROP_ROOM)?.def):undefined;
  for (const info of all.values()) {
    const d = info.def;
    if (outside(d)) continue;
    const k = known(p, d);
    if (!k) continue;
    const z = ZONES[d.zone];
    const x = Math.round(ox + d.x * cw) + 1;
    const y = Math.round(oy + d.y * ch) + 1;
    const w = d.w * cw - 2;
    const h = d.h * ch - 2;
    const here = cur === d.id;
    const fill = k !== 'visited' ? (mini ? 'rgba(120,100,150,0.1)' : 'rgba(120,100,150,0.12)')
      : mixA(z.accent, mini ? (here ? 0.85 : 0.2) : here ? 0.42 : 0.28);
    const edge = k !== 'visited' ? (mini ? 'rgba(160,140,190,0.25)' : 'rgba(160,140,190,0.4)')
      : here ? '#ffffff' : mini ? mixA(z.accent, 0.45) : z.accent;
    ctx.fillStyle = fill;
    if (d.footprint) {
      for (let j=0;j<d.h;j++) for(let i=0;i<d.w;i++) if(d.footprint[j]?.[i]==='1') ctx.fillRect(x+i*cw-1,y+j*ch-1,cw,ch);
      ctx.fillStyle=edge;
      for(const b of boundaries(d)) {
        const u=x+b.i*cw,v=y+b.j*ch;
        ctx.fillRect(u+(b.dx>0?cw-3:0),v+(b.dy>0?ch-3:0),b.dx?1:cw-2,b.dy?1:ch-2);
      }
      continue;
    }
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = edge;
    // рамка
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 1, y, 1, h);
  }
  // текущая комната на мини-карте: тёмный ореол вокруг белой рамки, чтобы не сливалась с соседями
  const here = mini ? all.get(cur)?.def : undefined;
  if (here && !here.footprint) {
    const x = Math.round(ox + here.x * cw);
    const y = Math.round(oy + here.y * ch);
    const w = here.w * cw;
    const h = here.h * ch;
    ctx.fillStyle = '#0a0512';
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 1, y, 1, h);
  }
  // проходы — поверх рамок
  const th = cw >= 18 ? 3 : 2;
  const blink = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.07));
  for (const info of all.values()) {
    const d = info.def;
    if (outside(d)) continue;
    const k = known(p, d);
    if (!k) continue;
    const own = !!mini && d.id === cur;
    let kind: MiniExit['kind'] = 'known';
    const bridge = (dr: Door): void => {
      // выходы текущей комнаты крупнее и рисуются поверх кэша
      if (own) {
        const horiz = dr.side === 'l' || dr.side === 'r';
        const along = horiz ? oy + (d.y + dr.pos * d.h) * ch : ox + (d.x + dr.pos * d.w) * cw;
        const across = horiz
          ? ox + (d.x + (dr.edge ?? (dr.side === 'l' ? 0 : d.w))) * cw
          : oy + (d.y + (dr.edge ?? (dr.side === 'u' ? 0 : d.h))) * ch;
        const a = Math.round(along - 1.5);
        const c = Math.round(across) - 2;
        mini!.exits.push(horiz ? { x: c, y: a, w: 4, h: 3, kind } : { x: a, y: c, w: 3, h: 4, kind });
        return;
      }
      const horiz = dr.side === 'l' || dr.side === 'r';
      if (horiz) {
        const yy = Math.round(oy + (d.y + dr.pos * d.h) * ch - th / 2);
        const xe = Math.round(ox + (d.x + (dr.edge ?? (dr.side === 'l' ? 0 : d.w))) * cw);
        ctx.fillRect(xe - 2, yy, 4, th);
      } else {
        const xx = Math.round(ox + (d.x + dr.pos * d.w) * cw - th / 2);
        const ye = Math.round(oy + (d.y + (dr.edge ?? (dr.side === 'u' ? 0 : d.h))) * ch);
        ctx.fillRect(xx, ye - 2, th, 4);
      }
    };
    // тайные ходы — рыжие перемычки, и только те, которыми уже ходили
    for (const dr of info.hidden) {
      if(expedition&&!atlas&&!p.rush&&dr.key===neonCachePassKey()){if(!neonCacheDiscovered(p.save))continue;}else if(expedition&&!atlas&&!p.rush&&dr.key===echoCachePassKey()){if(!echoCacheDiscovered(p.save))continue;}else if(expedition&&!atlas&&!p.rush&&dr.key===cloudCachePassKey()){if(!cloudCacheDiscovered(p.save))continue;}else if(expedition&&!atlas&&!p.rush&&dr.key===riverCachePassKey()){if(!riverCacheDiscovered(p.save))continue;}else if(expedition&&!atlas&&!p.rush&&dr.key===courtCachePassKey()){if(!courtCacheDiscovered(p.save))continue;}else if(expedition&&!atlas&&!p.rush&&dr.key===windCachePassKey()){if(!windCacheDiscovered(p.save))continue;}else if(expedition&&!atlas&&!p.rush&&dr.key===shiftCachePassKey()){if(!shiftCacheDiscovered(p.save))continue;}else if(expedition&&!atlas&&!p.rush&&dr.key===kilnCachePassKey()){if(!kilnCacheDiscovered(p.save))continue;}else if(expedition&&!atlas&&!p.rush&&dr.key===mirrorCachePassKey()){if(!mirrorCacheDiscovered(p.save))continue;}else if(expedition&&!atlas&&!p.rush&&dr.key===ridgeCachePassKey()){if(!ridgeCacheDiscovered(p.save))continue;}else if(under&&isUnderDropPair(d.id,dr.to)){
        if(dr.key!==underSeam||!underDropPassKnown(p.save.flags,underSeam))continue;
      }else if(!p.save.flags[dr.key??passKey(d.id,dr.to)])continue;
      ctx.fillStyle = mini ? mixA(MAP_SECRET, 0.6) : MAP_SECRET;
      kind = 'secret';
      bridge(dr);
    }
    for (const dr of info.doors) {
      if(under&&isUnderHallPair(d.id,dr.to)&&!hallDiscovered)continue;
      if(under&&isUnderStagePair(d.id,dr.to)&&!stageDiscovered)continue;
      const other = all.get(dr.to);
      // A real service seam is not a secret, but never advertise it as a
      // usable shortcut until both archived reports and canonical victories exist.
      if(under&&other&&tugaiCityPair(d,other.def)&&(!tugaiCityLinked(d,other.def)||!tugaiCityReturnAllowed(p.save)))continue;
      const paperBranch=expedition&&!atlas&&!p.rush&&other?paperPair(d,other.def):undefined;
      if(paperBranch&&other&&(!paperAllows(paperBranch,p.save)||!p.save.visited.includes(FANN_PAPER_ROOM)||
        !paperLinked(d.id===FANN_PAPER_ROOM?d:other.def,d.id===FANN_PAPER_ROOM?other.def:d,paperBranch)))continue;
      const whisperBranch=expedition&&!atlas&&!p.rush&&other?whisperPair(d,other.def):undefined;
      if(whisperBranch&&other&&(!whisperAllows(whisperBranch,p.save)||!p.save.visited.includes(TUGAI_WHISPER_ROOM)||
        !whisperLinked(d.id===TUGAI_WHISPER_ROOM?d:other.def,d.id===TUGAI_WHISPER_ROOM?other.def:d,whisperBranch)))continue;
      const mailbagBranch=expedition&&!atlas&&!p.rush&&other?mailbagPair(d,other.def):undefined;
      if(mailbagBranch&&other&&(!mailbagAllows(mailbagBranch,p.save)||!p.save.visited.includes(PAMIR_MAILBAG_ROOM)||
        !mailbagLinked(d.id===PAMIR_MAILBAG_ROOM?d:other.def,d.id===PAMIR_MAILBAG_ROOM?other.def:d,mailbagBranch)))continue;
      const copperBranch=expedition&&!atlas&&!p.rush&&other?copperPair(d,other.def):undefined;
      if(copperBranch&&other&&(!copperAllows(copperBranch,p.save)||!p.save.visited.includes(PAMIR_COPPER_ROOM)||
        !copperLinked(d.id===PAMIR_COPPER_ROOM?d:other.def,d.id===PAMIR_COPPER_ROOM?other.def:d,copperBranch)))continue;
      const negativeBranch=expedition&&!atlas&&!p.rush&&other?negativePair(d,other.def):undefined;
      if(negativeBranch&&other&&(!negativeAllows(negativeBranch,p.save)||!p.save.visited.includes(UNDER_NEGATIVE_ROOM)||
        !negativeLinked(d.id===UNDER_NEGATIVE_ROOM?d:other.def,d.id===UNDER_NEGATIVE_ROOM?other.def:d,negativeBranch)))continue;
      const glassBranch=expedition&&!atlas&&!p.rush&&other?glassPair(d,other.def):undefined;
      if(glassBranch&&other&&(!glassAllows(glassBranch,p.save)||!p.save.visited.includes(FANN_GLASS_ROOM)||
        !glassLinked(d.id===FANN_GLASS_ROOM?d:other.def,d.id===FANN_GLASS_ROOM?other.def:d,glassBranch)))continue;
      const coinBranch=expedition&&!atlas&&!p.rush&&other?coinPair(d,other.def):undefined;
      if(coinBranch&&other&&(!coinAllows(coinBranch,p.save)||!p.save.visited.includes(RUINS_COIN_ROOM)||
        !coinLinked(d.id===RUINS_COIN_ROOM?d:other.def,d.id===RUINS_COIN_ROOM?other.def:d,coinBranch)))continue;
      const palmBranch=expedition&&!atlas&&!p.rush&&other?palmPair(d,other.def):undefined;
      if(palmBranch&&other&&(!palmAllows(palmBranch,p.save)||!p.save.visited.includes(RUINS_PALM_ROOM)||
        !palmLinked(d.id===RUINS_PALM_ROOM?d:other.def,d.id===RUINS_PALM_ROOM?other.def:d,palmBranch)))continue;
      const closetBranch=expedition&&!atlas&&!p.rush&&other?closetPair(d,other.def):undefined;
      if(closetBranch&&other&&(!closetAllows(closetBranch,p.save)||!p.save.visited.includes(ASHT_CLOSET_ROOM)||
        !closetLinked(d.id===ASHT_CLOSET_ROOM?d:other.def,d.id===ASHT_CLOSET_ROOM?other.def:d,closetBranch)))continue;
      const linenBranch=expedition&&!atlas&&!p.rush&&other?linenPair(d,other.def):undefined;
      if(linenBranch&&other&&(!linenAllows(linenBranch,p.save)||!p.save.visited.includes(VARZOB_LINEN_ROOM)||
        !linenLinked(d.id===VARZOB_LINEN_ROOM?d:other.def,d.id===VARZOB_LINEN_ROOM?other.def:d,linenBranch)))continue;
      const ko = other ? known(p, other.def) : null;
      // дверь в тайную комнату молчит, пока в ней не побывали
      // (из уже найденной тайной комнаты в соседнюю тайную — показываем: зона найдена, дальше честная разведка)
      if (other?.def.secret && ko !== 'visited' && !(d.secret && k === 'visited')) continue;
      // неразведанный выход: из пройденной комнаты туда, где ещё не были
      const fresh = k === 'visited' && ko !== 'visited';
      if (k !== 'visited' && ko !== 'visited') {
        if (!ko) continue;
        ctx.fillStyle = mini ? 'rgba(200,185,225,0.3)' : 'rgba(200,185,225,0.55)';
      } else if (fresh) ctx.fillStyle = mixA(MAP_NEW, mini ? 0.55 : blink);
      else if (k !== 'visited') continue; // эту перемычку нарисует пройденный сосед
      else ctx.fillStyle = mini ? mixA(MAP_DOOR, 0.45) : MAP_DOOR;
      kind = fresh ? 'fresh' : 'known';
      bridge(dr);
    }
  }
  for (const info of all.values()) {
    const d = info.def;
    const k = known(p, d);
    const x = Math.round(ox + d.x * cw) + 1;
    const y = Math.round(oy + d.y * ch) + 1;
    const w = d.w * cw - 2;
    const h = d.h * ch - 2;
    if (!markers || k !== 'visited') continue;
    const [ax,ay]=mapAnchor(d);
    const cx=x+Math.floor(d.footprint?ax*cw-1:w/2);
    const cy=y+Math.floor(d.footprint?ay*ch-1:h/2);
    if (d.boss) {
      const beaten=under&&isAuthoredUnderStage(d)?underStageWon(p.save):!!p.save.flags['boss:' + d.boss];
      ctx.fillStyle = beaten ? '#6a5a7a' : '#ff3d6b';
      ctx.fillRect(cx - 2, cy - 2, 5, 4);
      ctx.fillRect(cx - 1, cy + 2, 3, 1);
      ctx.fillStyle = '#0d0716';
      ctx.fillRect(cx - 1, cy - 1, 1, 1);
      ctx.fillRect(cx + 1, cy - 1, 1, 1);
    } else if (info.save&&(!expedition||atlas||p.rush||d.id!==RIM_NEON_END_ROOM||neonEndTravelReady(p.save,getRoom))&&(!expedition||atlas||p.rush||!isAuthoredRimWindEnd(d)||windEndTravelReady(p.save,getRoom))&&(!expedition||atlas||p.rush||d.id!==RIM_RIVER_END_ROOM||riverEndTravelReady(p.save,getRoom))&&(!expedition||atlas||p.rush||d.id!==RIM_CLOUD_END_ROOM||cloudEndTravelReady(p.save,getRoom))) {
      // пиала
      ctx.fillStyle = '#ffd46b';
      ctx.fillRect(cx - 2, cy - 1, 5, 2);
      ctx.fillRect(cx - 1, cy + 1, 3, 1);
    }
    if (info.merchant) {
      ctx.fillStyle = '#ffb05a';
      ctx.fillRect(x + 2, y + 2, 2, 2);
    }
    if (info.fresco.some((f) => !p.save.frescoes.includes(f))) {
      ctx.fillStyle = '#e0c898';
      ctx.fillRect(x + w - 4, y + 2, 2, 2);
    }
    if (p.save.flags['map:secrets'] && info.hintedSecrets.some((k) => !p.save.collected.includes(k))) {
      // вопросик картографа: тут что-то спрятано
      ctx.fillStyle = MAP_NEW;
      const qx = x + w - 5;
      const qy = y + h - 7;
      ctx.fillRect(qx, qy, 3, 1);
      ctx.fillRect(qx + 2, qy + 1, 1, 1);
      ctx.fillRect(qx + 1, qy + 2, 1, 1);
      ctx.fillRect(qx + 1, qy + 4, 1, 1);
    }
    if (info.shrine && cur !== d.id) {
      ctx.fillStyle = '#fff3c4';
      ctx.fillRect(x + 2, y + h - 4, 2, 2);
    }
  }
  // героя мини-карта рисует сама, поверх кэша
  if (mini) return;
  // герой
  const d = p.def;
  const px = ox + d.x * cw + (p.player.cx / p.map.pw) * d.w * cw;
  const py = oy + d.y * ch + (p.player.cy / p.map.ph) * d.h * ch;
  if (Math.floor(t / 15) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 3, 3);
  }
  ctx.fillStyle = '#3fe0d0';
  ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
  // монеты-тень
  const drop = markers ? droppedCoinsMapCell(p) : null;
  if (drop) {
    ctx.fillStyle = '#c8a0ff';
    ctx.fillRect(Math.round(ox + drop[0] * cw) - 1, Math.round(oy + drop[1] * ch), 3, 2);
  }
}

function mixA(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
