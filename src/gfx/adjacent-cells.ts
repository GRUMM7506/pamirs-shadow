import {masonsTreadVeils} from '../world/expedition-hall';
import {shiftCachePair,shiftCacheLinked} from '../story/expedition-shift-cache-route';
import {RIM_SHIFT_CACHE_ROOM} from '../world/shift-rim-cache-route';
import {kilnCachePair,kilnCacheLinked} from '../story/expedition-kiln-cache-route';
import {RIM_KILN_CACHE_ROOM} from '../world/kiln-rim-cache-route';
import {mirrorCachePair,mirrorCacheLinked} from '../story/expedition-mirror-cache-route';
import {RIM_MIRROR_CACHE_ROOM} from '../world/mirror-cache-route';
import {ridgeCachePair,ridgeCacheLinked} from '../story/expedition-ridge-cache-route';
import {RIM_RIDGE_CACHE_ROOM} from '../world/ridge-cache-route';
import {paperPair,paperLinked} from '../story/expedition-paper-route';
import {FANN_PAPER_ROOM} from '../world/paper-route';
import {whisperPair,whisperLinked} from '../story/expedition-whisper-route';
import {TUGAI_WHISPER_ROOM} from '../world/whisper-route';
import {pamirMailbagArchitecture} from './expedition-pamir-mailbag';
import {mailbagPair,mailbagLinked} from '../story/expedition-mailbag-route';
import {PAMIR_MAILBAG_ROOM} from '../world/mailbag-route';
import {pamirCopperArchitecture} from './expedition-pamir-copper';
import {copperPair,copperLinked} from '../story/expedition-copper-route';
import {PAMIR_COPPER_ROOM} from '../world/copper-route';
import {underNegativeArchitecture} from './expedition-under-negative';
import {negativePair,negativeLinked} from '../story/expedition-negative-route';
import {UNDER_NEGATIVE_ROOM} from '../world/negative-route';
import {fannGlassArchitecture} from './expedition-fann-glass';
import {glassPair,glassLinked} from '../story/expedition-glass-route';
import {FANN_GLASS_ROOM} from '../world/glass-route';
import {coinPair,coinLinked} from '../story/expedition-coin-route';
import {RUINS_COIN_ROOM} from '../world/coin-route';
import {palmPair,palmLinked} from '../story/expedition-palm-route';
import {RUINS_PALM_ROOM} from '../world/palm-route';
import {closetPair,closetLinked} from '../story/expedition-asht-closet-route';
import {ASHT_CLOSET_ROOM} from '../world/asht-closet-route';
import {linenPair,linenLinked} from '../story/expedition-linen-route';
import {VARZOB_LINEN_ROOM} from '../world/linen-route';
import { lakeHornPreviewArchitecture } from './expedition-lake-horn';
import { lakeHornLinked } from '../story/expedition-lake-horn-route';
import { LAKE_HORN_LAYOUT } from '../world/lake-horn-route';
import { birdPreviewArchitecture } from './expedition-bird';
import { teaArchitecture } from './expedition-tea';
import { TEA_ROOM } from '../world/tea-route';
import { teaPair,teaLinked } from '../story/expedition-tea-route';
import { hornArchitecture } from './expedition-horn';
import { HORN_LAYOUT, HORN_ROOM } from '../world/horn-route';
import { LAKE_THREADS_ROOM } from '../world/expedition-lake-threads';
import { hornPair,hornLinked } from '../story/expedition-horn-route';
import { cloudPastureArchitecture } from './expedition-cloud-pasture';
import { CLOUD_PASTURE_ROOM } from '../world/cloud-pasture-route';
import { cloudPasturePair,cloudPastureLinked } from '../story/expedition-cloud-pasture-route';
import { shearsArchitecture } from './expedition-shears';
import { SHEARS_ROOM } from '../world/shears-route';
import { shearsPair,shearsLinked } from '../story/expedition-shears-route';
import { satchelArchitecture } from './expedition-satchel';
import { SATCHEL_ROOM } from '../world/satchel-route';
import { satchelPair,satchelLinked } from '../story/expedition-satchel-route';
import { saltStepArchitecture } from './expedition-salt-step';
import { STEP_LAYOUT, STEP_ROOM } from '../world/salt-step-route';
import { saltStepLinked } from '../story/expedition-salt-step-route';
import { BROKEN_SPUR_ROOM } from '../world/expedition-broken-spur';
import { woolArchitecture } from './expedition-wool';
import { WOOL_ROOM } from '../world/wool-route';
import { WATERLINE_ROCK_ROOM } from '../world/expedition-waterline-rock';
import { ASHT_FOLD_ROOM } from '../world/asht-fold-route';
import { ASHT_SALT_ROOM } from '../world/asht-salt-route';
import { kilnArchitecture } from './expedition-kiln';
import { KILN_ROOM } from '../world/kiln-route';
import { WATER_GAUGE_ROOM } from '../world/expedition-water-gauge';
import { restArchitecture } from './expedition-rest';
import { REST_ROOM } from '../world/rest-route';
import { vaultArchitecture } from './expedition-vault';
import { VAULT_ROOM } from '../world/vault-route';
import { lineArchitecture } from './expedition-line';
import { LINE_LAYOUT, LINE_ROOM } from '../world/line-route';
import { lineLinked } from '../story/expedition-line-route';
import { hasExpeditionSubmergedSpikes } from '../world/expedition-buoy-spikes';
import {expeditionAshtFoldApron,isAshtFoldPreviewPair} from './expedition-asht-fold';
import {expeditionAshtOrchardApron,isAshtOrchardPreviewPair} from './expedition-asht-orchard';
import {expeditionAshtSaltApron,isAshtSaltPreviewPair} from './expedition-asht-salt';
import {expeditionAshtCampApron,isAshtCampPreviewPair} from './expedition-asht-camp';
import { expeditionPastureTrailApron,isAshtPasturePreviewPair } from './expedition-asht-pasture';
import { expeditionHeartApron } from './expedition-tugai-heart';
import { expeditionOxbowApron } from './expedition-tugai-oxbow';
import { expeditionDenDoorPreview } from './expedition-tugai-den';
import { expeditionLookoutForkApron } from './expedition-tugai-fork';
import { lakeStreet } from './expedition-lake';
import { stairArchitecture } from './expedition-stair';
import { watchArchitecture } from './expedition-watch';
import { yardArchitecture } from './expedition-yard';
import { hallArchitecture } from './expedition-hall';
import { shrineArchitecture } from './expedition-shrine';
import { courtArchitecture } from './expedition-court';
import { templeArchitecture } from './expedition-temple';
import { railArchitecture } from './expedition-rail';
import { daylightArchitecture } from './expedition-daylight';
import { marketArchitecture } from './expedition-market';
import { cryptArchitecture } from './expedition-crypt';
import { bronzeArchitecture } from './expedition-bronze';
import { deepRuinArchitecture } from './expedition-deep';
import { edictArchitecture } from './expedition-edict';
import { clothVaultArchitecture } from './expedition-cloth';
import { westGateArchitecture } from './expedition-west-gate';
import { gateInsideArchitecture } from './expedition-gate-inside';
import { cisternArchitecture } from './expedition-cistern';
import { fannDrainArchitecture } from './expedition-fann-drain';
import { fannDarkArchitecture } from './expedition-fann-dark';
import { fannWellArchitecture } from './expedition-fann-well';
import { fannEchoArchitecture } from './expedition-echo';
import { fannGalleryArchitecture } from './expedition-gallery';
import { fannAscentArchitecture } from './expedition-ascent';
import { fannRootsArchitecture } from './expedition-roots';
import { fannMazeArchitecture } from './expedition-maze';
import { wingSanctuaryArchitecture } from './expedition-wing';
import { crystalGalleryArchitecture } from './expedition-crystal';
import { caveMouthArchitecture } from './expedition-cave-mouth';
import { CAVE_MOUTH_ROOM } from '../world/cave-mouth';
import { SOGD_PUBLIC } from '../world/sogd-evacuation';
import { namesArchitecture } from './expedition-names';
import { NAHANG_ROUTE } from '../world/expedition-nahang';
import { openingInView, previewOpenings, type PreviewOpening } from '../world/preview-passages';
import { isAuthoredAvalancheRibs,RIBS_SHELTER_GATE } from '../world/expedition-avalanche-ribs';
import { isAuthoredStoneShelter } from '../world/expedition-stone-shelter';
import { TILE, VIEW_H } from '../config';
import { drawBackground, getBackground } from './backgrounds';
import { Tilemap } from '../engine/tilemap';
import { boundaries, CELL_W, CELL_H, ownsCell, parseRoom, type RoomDef } from '../world/room';
import { ZONES } from '../world/zones';
import { getRoom, roomAtCell, worldRevision } from '../world/world';
import { openSeams } from '../world/threshold';
import { bakeRoom, roomPixelJob } from './tiles';
import type { PixelJob } from './room-pixels';
import { ByteBudgetCache, canvasBytes } from './resource-cache';
import { neonStreet } from './expedition-city';
import { varzobStreet } from './expedition-varzob';
import { expeditionReliefWinchArchitecture, pamirArchitecture } from './pamir-architecture';
import { addManualScenery, type ScenePlan } from './scenery';
import { hexRgb, makeCanvas, mix } from './canvas';
import { liquidRects, paintLiquidPixels, submergedSpikeWater } from './liquid-textures';
import { waterTops } from './water';

const W = CELL_W * TILE, H = CELL_H * TILE;
const MAX_MARGIN = TILE * 4;
const saturate = (x: number): number => Math.max(0, Math.min(1, x));

type Cell = {
  x: number; y: number; room: RoomDef; routes: PreviewOpening[]; dx: number; dy: number; visitedAshtPair: boolean; visitedLinenPair:boolean; dryFoldSkirt: boolean; yardLineFoot: boolean; stepSpurFoot: boolean; cloudHornFoot: boolean; hornTeaShoulder: boolean; lakeHornBirdFoot: boolean;
};

/** Only the original west Yard window into the physically backed east Line cell. */
export function hasYardLineFoot(yard:RoomDef,line:RoomDef,i:number,j:number,occupiedBelow:boolean):boolean {
  if(i!==-1||j!==0||occupiedBelow||yard.indoor||!line.indoor||!lineLinked(line,yard,'yard'))return false;
  const u=yard.x+i-line.x,v=yard.y+j-line.y;
  if(!ownsCell(line,u,v)||ownsCell(line,u,v+1)||ownsCell(yard,0,j+1))return false;
  const edge=(u+1)*CELL_W,base=(v+1)*CELL_H;
  // The borrowed four-tile strip must end in continuous real masonry,
  // not a one-way, hidden cut or prop painted on transparent air.
  for(let y=LINE_LAYOUT.yard.line[2]+1;y<base;y++)
    if(line.rows[y]?.slice(edge-MAX_MARGIN/TILE,edge)!=='#'.repeat(MAX_MARGIN/TILE))return false;
  return true;
}

/** The outdoor Salt Step can borrow the Spur's last lower cell,
 * but not the unowned slot underneath its verified solid landing. */
export function hasStepSpurFoot(step:RoomDef,spur:RoomDef,i:number,j:number,occupiedBelow:boolean):boolean {
  if(i!==3||j!==2||occupiedBelow||step.indoor||spur.indoor||!saltStepLinked(step,spur,'spur'))return false;
  const u=step.x+i-spur.x,v=step.y+j-spur.y;
  if(u!==0||v!==3||!ownsCell(spur,u,v)||ownsCell(spur,u,v+1)||ownsCell(step,i-1,j+1))return false;
  const width=MAX_MARGIN/TILE,base=(v+1)*CELL_H,stone='#'.repeat(width);
  for(let y=STEP_LAYOUT.spur.spur[2]+1;y<base;y++)
    if(spur.rows[y]?.slice(0,width)!==stone)return false;
  return true;
}

/** The Cloud's upper east view borrows Horn's top-left cell while the
 * source itself continues with solid stone beneath the shared opening.
 * That stone need not be an owned cell: the rows below are what is painted. */
export function hasCloudHornFoot(cloud:RoomDef,horn:RoomDef,i:number,j:number,occupiedBelow:boolean):boolean {
  if(i!==5||j!==0||occupiedBelow||cloud.indoor||horn.indoor||!hornLinked(horn,cloud,'cloud'))return false;
  const u=cloud.x+i-horn.x,v=cloud.y+j-horn.y;
  if(u!==0||v!==0||!ownsCell(horn,u,v)||ownsCell(horn,u,v+1))return false;
  const width=MAX_MARGIN/TILE,base=(v+1)*CELL_H,stone='#'.repeat(width);
  for(let y=HORN_LAYOUT.cloud.horn[2]+1;y<base;y++)
    if(horn.rows[y]?.slice(0,width)!==stone)return false;
  const edge=i*CELL_W;
  for(let y=HORN_LAYOUT.cloud.cloud[2]+1;y<(j+2)*CELL_H;y++)
    if(cloud.rows[y]?.slice(edge-width,edge)!==stone)return false;
  return true;
}

/** The Watcher's Horn western view borrows Bird's final top cell.
 * Below its true floor neither Bird nor another room owns the left void;
 * continue the verified rock foot, not the panorama. */
export function hasLakeHornBirdFoot(horn:RoomDef,bird:RoomDef,i:number,j:number,occupiedBelow:boolean):boolean {
  if(i!==-1||j!==1||occupiedBelow||horn.indoor||bird.indoor||!lakeHornLinked(horn,bird,'bird'))return false;
  const u=horn.x+i-bird.x,v=horn.y+j-bird.y;
  if(u!==2||v!==0||!ownsCell(bird,u,v)||ownsCell(bird,u,v+1)||!ownsCell(horn,i+1,j+1))return false;
  const width=MAX_MARGIN/TILE,edge=(u+1)*CELL_W,base=(v+1)*CELL_H,stone='#'.repeat(width);
  for(let y=LAKE_HORN_LAYOUT.bird[2]+1;y<base;y++)
    if(bird.rows[y]?.slice(edge-width,edge)!==stone)return false;
  for(let y=LAKE_HORN_LAYOUT.hornBird[2]+1;y<(j+2)*CELL_H;y++)
    if(horn.rows[y]?.slice(0,width)!==stone)return false;
  return true;
}

/** The Horn roof continues solid across the left edge of the borrowed
 * Tea cell. Cover only the camera margin over that verified stone shoulder,
 * not the unowned world cell beside it. */
export function hasHornTeaShoulder(horn:RoomDef,tea:RoomDef,i:number,j:number,occupiedLeft:boolean):boolean {
  if(i!==1||j!==-1||occupiedLeft||horn.indoor||tea.indoor||!teaLinked(horn,tea))return false;
  const u=horn.x+i-tea.x,v=horn.y+j-tea.y;
  if(u!==0||v!==1||!ownsCell(tea,u,v)||ownsCell(tea,u-1,v)||
      !ownsCell(horn,i,j+1)||!ownsCell(horn,i-1,j+1))return false;
  const depth=MAX_MARGIN/TILE,base=(v+1)*CELL_H,edge=i*CELL_W;
  for(let y=base-depth;y<base;y++)
    if(tea.rows[y]?.slice(0,depth)!=='#'.repeat(depth))return false;
  for(let y=0;y<=5;y++)
    if(horn.rows[y]?.slice(edge-depth,edge+depth)!=='#'.repeat(2*depth))return false;
  return true;
}

/** Reuse the already painted solid edge only over the visible left sliver. */
export function drawHornTeaShoulder(c:CanvasRenderingContext2D,img:HTMLCanvasElement,x:number,y:number,
  viewLeft:number):void {
  const left=Math.max(x-MAX_MARGIN,viewLeft);
  if(left>=x)return;
  c.save();
  c.imageSmoothingEnabled=false;
  c.drawImage(img,0,0,1,img.height,left,y,x-left,img.height);
  c.restore();
}

/** Fill only the visible slice below the existing opaque snapshot, capped at
 * the next empty cell. Reuse its edge pixels; no new imagery or bitmap. */
export function drawYardLineFoot(c:CanvasRenderingContext2D,img:HTMLCanvasElement,x:number,y:number,
  viewTop:number,viewH:number):void {
  const edge=y+img.height,top=Math.max(edge,viewTop),bottom=Math.min(edge+H,viewTop+viewH);
  if(bottom<=top)return;
  c.save();
  c.imageSmoothingEnabled=false;
  c.drawImage(img,0,img.height-1,img.width,1,x,top,img.width,bottom-top);
  c.restore();
}

/** The cropped neighbour strip: tiles, wall mask and offsets, no pixels yet. */
function strip(room: RoomDef, i: number, j: number, dx: number, dy: number, authoredFrom?: RoomDef) {
  // At an exterior threshold only the nearest four tiles can enter frame. A
  // narrow strip can cover an extra cell along each side of the same room
  // without drawing empty bands where the camera straddles two map cells.
  const depth = MAX_MARGIN / TILE;
  const left = dy && ownsCell(room, i - 1, j) ? 1 : 0;
  const right = dy && ownsCell(room, i + 1, j) ? 1 : 0;
  const up = dx && ownsCell(room, i, j - 1) ? 1 : 0;
  const down = dx && ownsCell(room, i, j + 1) ? 1 : 0;
  const shiftX = dx < 0 ? CELL_W - depth : -CELL_W * left;
  const shiftY = dy < 0 ? CELL_H - depth : -CELL_H * up;
  const cols = dx ? depth : CELL_W * (1 + left + right);
  const rows = dy ? depth : CELL_H * (1 + up + down);
  const { map, back } = parseRoom(room);
  openSeams(room, map);
  const cell = new Tilemap(cols + 2, rows + 2);
  const wall = new Uint8Array(cell.data.length);
  const ox = i * CELL_W + shiftX - 1, oy = j * CELL_H + shiftY - 1;
  for (let y = 0; y < cell.h; y++) for (let x = 0; x < cell.w; x++) {
    const sx = x + ox, sy = y + oy;
    cell.set(x, y, map.get(sx, sy));
    if (room.indoor || (sx >= 0 && sx < map.w && sy >= 0 && sy < map.h && back[sy * map.w + sx]))
      wall[y * cell.w + x] = 1;
  }
  return { cell, wall, cols, rows, ox, oy, shiftX, shiftY, seed: room.x * 31 + room.y * 17,
    treads: authoredFrom ? masonsTreadVeils(room, ox, oy) : undefined };
}

interface Snapshot { img: HTMLCanvasElement; shiftX: number; shiftY: number }
/** Strips of the last doorways: walking back and forth never repaints them. */
const SNAPSHOTS = new ByteBudgetCache<string, Snapshot & { room: RoomDef; from?: RoomDef }>('door-strips', 4 * 1024 * 1024, { track: true });

// One composited static cell with a one-tile apron. No second simulation,
// neighboring NPCs, reflected actors, collection, or map discovery.
function snapshot(room: RoomDef, i: number, j: number, dx: number, dy: number, authoredFrom?: RoomDef, dryFoldSkirt = false): Snapshot {
  const key = `${worldRevision}:${room.id}:${i}:${j}:${dx}:${dy}:${authoredFrom?.id ?? ''}:${dryFoldSkirt ? 1 : 0}`;
  const kept = SNAPSHOTS.get(key);
  if (kept && kept.room === room && kept.from === authoredFrom) return kept;
  const { cell, wall, cols, rows, ox, oy, shiftX, shiftY, seed, treads } = strip(room, i, j, dx, dy, authoredFrom);
  const wetSpikeVisuals = !!authoredFrom && hasExpeditionSubmergedSpikes(room);
  const apron = dy === -1 ? expeditionLookoutForkApron(room,authoredFrom) : undefined;
  const basePaint = apron ?? expeditionAshtFoldApron(room,authoredFrom,dx) ?? expeditionAshtOrchardApron(room,authoredFrom,dy) ?? expeditionAshtSaltApron(room,authoredFrom,dx) ?? expeditionAshtCampApron(room,authoredFrom,dx) ?? expeditionPastureTrailApron(room,authoredFrom,dx) ?? expeditionHeartApron(room,authoredFrom,dx) ?? expeditionOxbowApron(room,authoredFrom,dy) ?? expeditionDenDoorPreview(room,authoredFrom,dx) ?? stairArchitecture(room) ?? watchArchitecture(room) ?? yardArchitecture(room) ?? hallArchitecture(room) ?? shrineArchitecture(room) ?? courtArchitecture(room) ?? templeArchitecture(room) ?? railArchitecture(room) ?? daylightArchitecture(room) ?? marketArchitecture(room) ?? cryptArchitecture(room) ?? bronzeArchitecture(room) ?? deepRuinArchitecture(room) ?? edictArchitecture(room) ?? clothVaultArchitecture(room) ?? westGateArchitecture(room) ?? gateInsideArchitecture(room) ?? cisternArchitecture(room) ?? namesArchitecture(room) ?? caveMouthArchitecture(room) ?? crystalGalleryArchitecture(room) ?? wingSanctuaryArchitecture(room) ?? fannMazeArchitecture(room) ?? fannRootsArchitecture(room) ?? fannAscentArchitecture(room) ?? fannGalleryArchitecture(room) ?? fannEchoArchitecture(room) ?? fannWellArchitecture(room) ?? fannDarkArchitecture(room) ?? fannDrainArchitecture(room) ?? expeditionReliefWinchArchitecture(room) ?? pamirArchitecture(room.id, true)
    ?? (room.zone === 'city' ? neonStreet(room)
      : room.zone === 'varzob' ? varzobStreet(room)
        : room.zone === 'lake' ? lakeStreet(room) : undefined);

  // Preview only the authored static stone/wood; no local shadow actors or saved trace.
  const linePaint=authoredFrom?lineArchitecture(room,getRoom(LINE_ROOM),{
    yard:getRoom('r_threshold_yard'),rail:getRoom('r_sogd_rail'),stairs:getRoom('l_home_stairs')},basePaint):basePaint;
  const vaultPaint=authoredFrom?vaultArchitecture(room,getRoom(VAULT_ROOM),getRoom(LINE_ROOM),linePaint):linePaint;
  const restPaint=authoredFrom?restArchitecture(room,getRoom(REST_ROOM),getRoom(VAULT_ROOM),vaultPaint):vaultPaint;
  const kilnPaint=authoredFrom?kilnArchitecture(room,getRoom(KILN_ROOM),getRoom(WATER_GAUGE_ROOM),restPaint):restPaint;
  const woolPaint=authoredFrom?woolArchitecture(room,getRoom(WOOL_ROOM),{rock:getRoom(WATERLINE_ROCK_ROOM),salt:getRoom(ASHT_SALT_ROOM),fold:getRoom(ASHT_FOLD_ROOM)},kilnPaint):kilnPaint;
  const stepPaint=authoredFrom?saltStepArchitecture(room,getRoom(STEP_ROOM),{rock:getRoom(WATERLINE_ROCK_ROOM),spur:getRoom(BROKEN_SPUR_ROOM)},woolPaint):woolPaint;
  const satchelPaint=authoredFrom?satchelArchitecture(room,getRoom(STEP_ROOM),getRoom(SATCHEL_ROOM),stepPaint):stepPaint;
  const shearsPaint=authoredFrom?shearsArchitecture(room,getRoom(SATCHEL_ROOM),getRoom(SHEARS_ROOM),satchelPaint):satchelPaint;
  const cloudPaint=authoredFrom?cloudPastureArchitecture(room,getRoom(SHEARS_ROOM),getRoom(CLOUD_PASTURE_ROOM),shearsPaint):shearsPaint;
  const hornPaint=authoredFrom?hornArchitecture(room,getRoom(HORN_ROOM),{cloud:getRoom(CLOUD_PASTURE_ROOM),threads:getRoom(LAKE_THREADS_ROOM)},cloudPaint):cloudPaint;
  const teaPaint=authoredFrom?teaArchitecture(room,getRoom(HORN_ROOM),getRoom(TEA_ROOM),hornPaint):hornPaint;
  const birdPaint=birdPreviewArchitecture(room,authoredFrom,teaPaint);
  const priorPaint=lakeHornPreviewArchitecture(room,authoredFrom,birdPaint);
  const glassPaint=authoredFrom?fannGlassArchitecture(room,getRoom(FANN_GLASS_ROOM),getRoom('k_pool'),getRoom('k_glow'),priorPaint):priorPaint;
  const negativePaint=authoredFrom?underNegativeArchitecture(room,getRoom(UNDER_NEGATIVE_ROOM),getRoom('k_fann_air'),getRoom('x_frame'),glassPaint):glassPaint;
  const copperPaint=authoredFrom?pamirCopperArchitecture(room,getRoom(PAMIR_COPPER_ROOM),getRoom('p_star_shutter'),getRoom('p_return_vane'),negativePaint):negativePaint;
  const paint=authoredFrom?pamirMailbagArchitecture(room,getRoom(PAMIR_MAILBAG_ROOM),getRoom('p_watch_board'),getRoom('p_scree'),copperPaint):copperPaint;
  const scenery: ScenePlan = addManualScenery({
    zid: room.zone, seed: room.scenerySeed ?? 0, items: [],
    architecture: paint && ((c) => {
      c.save();
      c.translate(-ox * TILE, -oy * TILE);
      paint(c, []);
      c.restore();
    }),
  }, room.decorations);
  scenery.items = scenery.items
    .map(e => ({ ...e, x: e.x - ox * TILE, gy: e.gy - oy * TILE, tx: e.tx - ox, ty: e.ty - oy }))
    .filter(e => e.x + e.st.hw >= 0 && e.x - e.st.hw < cell.pw && e.gy + e.st.h >= 0 && e.gy - e.st.h < cell.ph);
  const layers = bakeRoom(cell, room.zone, wall, seed, scenery, false, undefined, wetSpikeVisuals, treads);
  // Below the joined fold neither destination has an owned continuation cell.
  // Continue the already painted bottom stone into the camera margin, not the
  // neighboring room map (which would expose a false window in the rock).
  const bodyH = rows * TILE, skirtH = dryFoldSkirt ? MAX_MARGIN : 0;
  const img = makeCanvas(cols * TILE, bodyH + skirtH), c = img.getContext('2d')!;
  const zone = ZONES[room.zone];
  if (room.indoor) {
    c.fillStyle = mix(zone.rock[0], '#000000', .3);
    c.fillRect(0, 0, img.width, img.height);
  }
  c.drawImage(layers.back, -TILE, -TILE);

  // Quiet, still water establishes the receiving bank before arrival; no
  // renderer-side wakes/caustics or gameplay state from the neighboring room.
  const liquidMap = submergedSpikeWater(cell, wetSpikeVisuals);
  const liquid = liquidRects(liquidMap);
  if (liquid.length) {
    const top = waterTops(liquidMap), rgb = hexRgb(zone.water), dark = hexRgb(mix(zone.water, '#020814', .72));
    const water = makeCanvas(cell.pw, cell.ph);
    const wc = water.getContext('2d')!;
    for (const r of liquid) {
      const pixels = wc.createImageData(r.w, r.h);
      paintLiquidPixels(liquidMap, top, r, rgb, dark, pixels.data, r.w, false);
      wc.putImageData(pixels, r.x, r.y);
    }
    c.drawImage(water, -TILE, -TILE);
  }
  c.drawImage(layers.front, -TILE, -TILE);
  if (layers.fake) c.drawImage(layers.fake, -TILE, -TILE);
  if (skirtH) {
    c.imageSmoothingEnabled = false;
    c.drawImage(img, 0, bodyH - 1, img.width, 1, 0, bodyH, img.width, skirtH);
  }
  const made = { img, shiftX: shiftX * TILE, shiftY: shiftY * TILE };
  SNAPSHOTS.set(key, { ...made, room, from: authoredFrom }, canvasBytes(img));
  return made;
}

/** Wall pixels one doorway will ask for: the strip seen now and the one seen looking back after crossing. */
export interface DoorwayJobs { room: RoomDef; x: number; y: number; jobs: (() => PixelJob)[] }

type GateReader = (flag: string) => boolean;

export class AdjacentCells {
  private readonly cells: Cell[] = [];
  private current?: Cell;
  private image?: HTMLCanvasElement;
  private baked?: Cell;
  private imageX = 0;
  private imageY = 0;
  private mask?: Path2D;

  constructor(private readonly room: RoomDef, exterior = false, private readonly authoredRouteScenery = false,
    private readonly allowAuthoredPair?: (next: RoomDef) => boolean) {
    const seen = new Set<string>();
    for (const b of boundaries(room)) {
      const i = b.i + b.dx, j = b.j + b.dy;
      const outside = i < 0 || j < 0 || i >= room.w || j >= room.h;
      if (outside && !exterior) continue;
      const key = i + ',' + j;
      if (seen.has(key)) continue;
      seen.add(key);
      const next = roomAtCell(room.x + i, room.y + j);
      if (!next || next.id === room.id) continue;
      const visitedCampPair=this.authoredRouteScenery&&isAshtCampPreviewPair(room,next,i,j);
      const visitedTeaPair=this.authoredRouteScenery&&teaPair(room,next)&&teaLinked(
        room.id===HORN_ROOM?room:next,room.id===HORN_ROOM?next:room);
      const hornBranch=this.authoredRouteScenery?hornPair(room,next):undefined;
      const visitedHornPair=!!hornBranch&&hornLinked(room.id===HORN_ROOM?room:next,room.id===HORN_ROOM?next:room,hornBranch);
      const visitedCloudPair=this.authoredRouteScenery&&cloudPasturePair(room,next)&&cloudPastureLinked(
        room.id===SHEARS_ROOM?room:next,room.id===SHEARS_ROOM?next:room);
      const visitedShearsPair=this.authoredRouteScenery&&shearsPair(room,next)&&shearsLinked(
        room.id===SATCHEL_ROOM?room:next,room.id===SATCHEL_ROOM?next:room);
      const visitedSatchelPair=this.authoredRouteScenery&&satchelPair(room,next)&&satchelLinked(
        room.id===STEP_ROOM?room:next,room.id===STEP_ROOM?next:room);
      const visitedAshtPair=visitedTeaPair||visitedHornPair||visitedCloudPair||visitedShearsPair||visitedSatchelPair||visitedCampPair||this.authoredRouteScenery&&(isAshtPasturePreviewPair(room,next,i,j)||isAshtSaltPreviewPair(room,next,i,j)||isAshtOrchardPreviewPair(room,next,i,j)||isAshtFoldPreviewPair(room,next,i,j));
      const dryFoldSkirt=visitedCampPair&&!ownsCell(next,room.x+i-next.x,room.y+j+1-next.y);
      const yardLineFoot=this.authoredRouteScenery&&i===-1&&j===0&&hasYardLineFoot(room,next,i,j,
        !!roomAtCell(room.x+i,room.y+j+1));
      const stepSpurFoot=this.authoredRouteScenery&&i===3&&j===2&&hasStepSpurFoot(room,next,i,j,
        !!roomAtCell(room.x+i,room.y+j+1));
      const cloudHornFoot=this.authoredRouteScenery&&i===5&&j===0&&hasCloudHornFoot(room,next,i,j,
        !!roomAtCell(room.x+i,room.y+j+1));
      const hornTeaShoulder=this.authoredRouteScenery&&i===1&&j===-1&&hasHornTeaShoulder(room,next,i,j,
        !!roomAtCell(room.x+i-1,room.y+j));
      const lakeHornBirdFoot=this.authoredRouteScenery&&i===-1&&j===1&&hasLakeHornBirdFoot(room,next,i,j,
        !!roomAtCell(room.x+i,room.y+j+1));
      // These ordinary Asht paths may preview once both hidden rooms are known.
      // Use a snapshot-only descriptor: discovery, maps and all other secret faces stay unchanged.
      const linenBranch=this.authoredRouteScenery?linenPair(room,next):undefined;
      const closetBranch=this.authoredRouteScenery?closetPair(room,next):undefined;
      const visitedClosetPair=!!closetBranch&&closetLinked(room.id===ASHT_CLOSET_ROOM?room:next,room.id===ASHT_CLOSET_ROOM?next:room,closetBranch);
      const palmBranch=this.authoredRouteScenery?palmPair(room,next):undefined;
      const visitedPalmPair=!!palmBranch&&palmLinked(room.id===RUINS_PALM_ROOM?room:next,room.id===RUINS_PALM_ROOM?next:room,palmBranch);
      const coinBranch=this.authoredRouteScenery?coinPair(room,next):undefined;
      const visitedCoinPair=!!coinBranch&&coinLinked(room.id===RUINS_COIN_ROOM?room:next,room.id===RUINS_COIN_ROOM?next:room,coinBranch);
      const glassBranch=this.authoredRouteScenery?glassPair(room,next):undefined;
      const visitedGlassPair=!!glassBranch&&glassLinked(room.id===FANN_GLASS_ROOM?room:next,room.id===FANN_GLASS_ROOM?next:room,glassBranch);
      const negativeBranch=this.authoredRouteScenery?negativePair(room,next):undefined;
      const visitedNegativePair=!!negativeBranch&&negativeLinked(room.id===UNDER_NEGATIVE_ROOM?room:next,room.id===UNDER_NEGATIVE_ROOM?next:room,negativeBranch);
      const copperBranch=this.authoredRouteScenery?copperPair(room,next):undefined;
      const visitedCopperPair=!!copperBranch&&copperLinked(room.id===PAMIR_COPPER_ROOM?room:next,room.id===PAMIR_COPPER_ROOM?next:room,copperBranch);
      const mailbagBranch=this.authoredRouteScenery?mailbagPair(room,next):undefined;
      const visitedMailbagPair=!!mailbagBranch&&mailbagLinked(room.id===PAMIR_MAILBAG_ROOM?room:next,room.id===PAMIR_MAILBAG_ROOM?next:room,mailbagBranch);
      const whisperBranch=this.authoredRouteScenery?whisperPair(room,next):undefined;
      const visitedWhisperPair=!!whisperBranch&&whisperLinked(room.id===TUGAI_WHISPER_ROOM?room:next,room.id===TUGAI_WHISPER_ROOM?next:room,whisperBranch);
      const paperBranch=this.authoredRouteScenery?paperPair(room,next):undefined;
      const visitedPaperPair=!!paperBranch&&paperLinked(room.id===FANN_PAPER_ROOM?room:next,room.id===FANN_PAPER_ROOM?next:room,paperBranch);
      const visitedCachePair=this.authoredRouteScenery&&ridgeCachePair(room,next)&&ridgeCacheLinked(room.id===RIM_RIDGE_CACHE_ROOM?room:next,room.id===RIM_RIDGE_CACHE_ROOM?next:room);
      const visitedMirrorCachePair=this.authoredRouteScenery&&mirrorCachePair(room,next)&&mirrorCacheLinked(room.id===RIM_MIRROR_CACHE_ROOM?room:next,room.id===RIM_MIRROR_CACHE_ROOM?next:room);
      const visitedKilnCachePair=this.authoredRouteScenery&&kilnCachePair(room,next)&&kilnCacheLinked(room.id===RIM_KILN_CACHE_ROOM?room:next,room.id===RIM_KILN_CACHE_ROOM?next:room);
      const visitedShiftCachePair=this.authoredRouteScenery&&shiftCachePair(room,next)&&shiftCacheLinked(room.id===RIM_SHIFT_CACHE_ROOM?room:next,room.id===RIM_SHIFT_CACHE_ROOM?next:room);
      const visitedLinenPair=visitedShiftCachePair||visitedKilnCachePair||visitedMirrorCachePair||visitedCachePair||visitedPaperPair||visitedWhisperPair||visitedMailbagPair||visitedCopperPair||visitedNegativePair||visitedGlassPair||visitedCoinPair||visitedPalmPair||visitedClosetPair||!!linenBranch&&linenLinked(room.id===VARZOB_LINEN_ROOM?room:next,room.id===VARZOB_LINEN_ROOM?next:room,linenBranch);
      const routes = previewOpenings(room, visitedAshtPair||visitedLinenPair?{...next,secret:false}:next, i, j);
      if (!routes.length) continue;
      this.cells.push({
        x: i * W, y: j * H, room: next, routes, visitedAshtPair, visitedLinenPair, dryFoldSkirt, yardLineFoot, stepSpurFoot, cloudHornFoot, hornTeaShoulder, lakeHornBirdFoot,
        dx: i < 0 ? -1 : i >= room.w ? 1 : 0, dy: j < 0 ? -1 : j >= room.h ? 1 : 0,
      });
    }
  }

  /** What can be painted ahead for every neighbour, with the doorway centre in room pixels. */
  forecast(): DoorwayJobs[] {
    const from = this.authoredRouteScenery;
    const job = (room: RoomDef, i: number, j: number, dx: number, dy: number, view: RoomDef) => (): PixelJob => {
      const { cell, wall, seed, treads } = strip(room, i, j, dx, dy, from ? view : undefined);
      return roomPixelJob(cell, room.zone, wall, seed, false, treads);
    };
    return this.cells.map((cell) => {
      const route = cell.routes[0]!, i = cell.x / W, j = cell.y / H;
      const jobs = [job(cell.room, this.room.x + i - cell.room.x, this.room.y + j - cell.room.y, cell.dx, cell.dy, this.room)];
      if (cell.dx || cell.dy) jobs.push(job(this.room, i - cell.dx, j - cell.dy, -cell.dx, -cell.dy, cell.room));
      return { room: cell.room, x: (route.x + route.w / 2) * TILE, y: (route.y + route.h / 2) * TILE, jobs };
    });
  }

  private known(cell: Cell, visited: readonly string[]): boolean {
    return cell.room.zone === this.room.zone || visited.some(id => getRoom(id)?.zone === cell.room.zone);
  }

  private eligible(cell: Cell, visited: readonly string[], open: GateReader, playerX: number, playerY: number) {
    // A scoped route can be stricter than the generic flag used by older
    // gates. Both camera lead and visible pixels must use the same proof.
    if(this.allowAuthoredPair&&!this.allowAuthoredPair(cell.room))return [];
    if((cell.visitedAshtPair||cell.visitedLinenPair)&&(!visited.includes(this.room.id)||!visited.includes(cell.room.id)))return [];
    const known = this.known(cell, visited);
    return cell.routes.filter(route => {
      // The clay quay can be seen before the first visit, but only through
      // this authored opening, and only when its real shutters are open.
      const earnedStairView = this.room.id === 'l_tunnel' && cell.room.id === 'r_stair' && route.gates.includes(NAHANG_ROUTE);
      const from = this.room.id, to = cell.room.id;
      const isCaveMouthPair = (from === CAVE_MOUTH_ROOM && (to === 'r_sogd_names' || to === 'r_deep')) ||
        (to === CAVE_MOUTH_ROOM && (from === 'r_sogd_names' || from === 'r_deep'));
      const earnedCaveMouthView = isCaveMouthPair && route.gates.includes(SOGD_PUBLIC);
      // The first glimpse of a public snow shelter belongs to this actual
      // open doorway, not to any other unexplored Pamir cell or secret face.
      const earnedPamirShelterView = isAuthoredAvalancheRibs(this.room) && isAuthoredStoneShelter(cell.room)
        && route.gates.includes(RIBS_SHELTER_GATE);
      if (!known && !earnedStairView && !earnedCaveMouthView && !earnedPamirShelterView) return false;
      if (!route.gates.every(open)) return false;
      const axis = route.verticalTravel ? CELL_W : CELL_H;
      const p = (route.verticalTravel ? playerX : playerY) / TILE;
      const seam = route.verticalTravel ? route.x : route.y;
      return Math.floor(p / axis) === Math.floor(seam / axis);
    });
  }

  private selection(visited: readonly string[], open: GateReader, px: number, py: number) {
    let selected: Cell | undefined, x = 0, y = 0, strength = 0;
    for (const cell of this.cells) {
      if (!cell.dx && !cell.dy) continue;
      const normal = cell.dx ? px : py;
      const across = cell.dx ? py : px;
      const seam = cell.dx ? cell.x + (cell.dx < 0 ? W : 0) : cell.y + (cell.dy < 0 ? H : 0);
      const lead = saturate((6 * TILE - Math.abs(seam - normal)) / (4 * TILE));
      if (lead <= strength) continue;
      for (const route of this.eligible(cell, visited, open, px, py)) {
        const edge = (cell.dx ? route.y : route.x) * TILE;
        const length = (cell.dx ? route.h : route.w) * TILE;
        const lateral = Math.max(0, edge - across, across - edge - length);
        const score = lead * saturate(1 - lateral / (1.5 * TILE));
        if (score <= strength) continue;
        strength = score;
        selected = cell;
        x = cell.dx * score * MAX_MARGIN;
        y = cell.dy * score * MAX_MARGIN;
      }
    }
    return { selected, x, y };
  }

  margin(locked: boolean, visited: readonly string[], open: GateReader, x: number, y: number) {
    return locked ? { x: 0, y: 0 } : this.selection(visited, open, x, y);
  }

  update(locked: boolean, visited: readonly string[], open: GateReader, x: number, y: number,
    w: number, h: number, px: number, py: number): void {
    let visible: Cell | undefined;
    const fits = (cell: Cell): boolean => cell.x < x + w && cell.x + W > x && cell.y < y + h && cell.y + H > y;
    if (!locked) {
      const ext = this.selection(visited, open, px, py).selected;
      if (ext && fits(ext)) visible = ext;
      if (!visible) visible = this.cells.find(cell => !cell.dx && !cell.dy && fits(cell)
        && this.eligible(cell, visited, open, px, py).some(route =>
          openingInView(route, x / TILE, y / TILE, w / TILE, h / TILE, px / TILE, py / TILE)));
    }
    if (visible === this.current) return;
    this.current = visible;
    this.mask = undefined;
    if (!visible || visible.dx || visible.dy) return;
    this.mask = new Path2D();
    for (let j = 0; j < this.room.h; j++) for (let i = 0; i < this.room.w; i++) {
      if (i * W !== visible.x || j * H !== visible.y) this.mask.rect(i * W, j * H, W, H);
    }
  }

  clip(c: CanvasRenderingContext2D, x: number, y: number): void {
    if (!this.mask) return;
    c.translate(-x, -y);
    c.clip(this.mask);
    c.translate(x, y);
  }

  draw(c: CanvasRenderingContext2D, x: number, y: number, fx = x, fy = y, viewH = VIEW_H, time = 0): void {
    const cell = this.current;
    if (!cell) return;
    // Keep one image warm when backing away from the same doorway.
    if (this.baked !== cell || !this.image) {
      const { img, shiftX, shiftY } = snapshot(cell.room, this.room.x + cell.x / W - cell.room.x,
        this.room.y + cell.y / H - cell.room.y, cell.dx, cell.dy, this.authoredRouteScenery ? this.room : undefined, cell.dryFoldSkirt);
      this.image = img;
      this.imageX = shiftX;
      this.imageY = shiftY;
      this.baked = cell;
    }
    const drawX = cell.x + this.imageX - x, drawY = cell.y + this.imageY - y;
    // These indoor exits borrow the actual outdoor room's sky only inside a
    // visible seam strip. The local interior and the outer stone draw on top.
    const outdoorReveal = ((this.room.id === 'r_temple' || this.room.id === 'r_market') && cell.room.id === 'r_court') ||
      (this.room.id === 'r_sogd_cloth' && cell.room.id === 'r_sogd_gate_top');
    if (outdoorReveal && this.room.indoor && !cell.room.indoor) {
      c.save();
      const strip = new Path2D();
      strip.rect(drawX, drawY, this.image.width, this.image.height);
      c.clip(strip);
      c.translate(fx - x, fy - y);
      const bottom = (cell.room.y + cell.room.h - this.room.y) * H;
      drawBackground(c, getBackground(cell.room.zone), this.room.x * W + fx, Math.max(0, bottom - viewH - fy), time, true);
      c.restore();
    }
    if (cell.yardLineFoot||cell.stepSpurFoot||cell.cloudHornFoot||cell.lakeHornBirdFoot) drawYardLineFoot(c,this.image,drawX,drawY,fy-y,viewH);
    if(cell.hornTeaShoulder)drawHornTeaShoulder(c,this.image,drawX,drawY,fx-x);
    // Otherwise both rooms share the ordinary background. Preserve alpha
    // rather than adding a dark rectangle to matched outdoor vistas.
    c.drawImage(this.image, drawX, drawY);
  }
}
