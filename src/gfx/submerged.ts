import { TILE } from '../config';
import { isAuthoredHomeStairs } from '../world/expedition-home-stairs';
import { KITCHEN_GUIDE_ROOM,isAuthoredKitchen } from '../world/expedition-home-kitchen';
import { isAuthoredSettlingBasin } from '../world/expedition-pier-settling-basin';
import { isAuthoredPierSpillway } from '../world/expedition-pier-spillway';
import { isAuthoredPierCaissons } from '../world/expedition-pier-caissons';
import { DEEP_ARENA as N } from '../world/expedition-nahang';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

/** Static, grounded architecture for the diving route. No interactive silhouettes. */
export function submergedStreet(room: RoomDef) {
  return (ctx: CanvasRenderingContext2D, lights: SceneGlow[]): void => {
    if (room.zone !== 'lake') return;
    const t = TILE;
    const box = (x: number, y: number, w: number, h: number, c: string): void => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    const line = (x: number, y: number, u: number, v: number, c: string): void => {
      const n = Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y)));
      for (let i = 0; i <= n; i++) box(x + ((u - x) * i) / (n || 1), y + ((v - y) * i) / (n || 1), 1, 1, c);
    };
    const tile = (x: number, y: number): string => room.rows[y]?.[x] ?? '#';
    const open = (x: number, y: number): boolean => '. ~w:'.includes(tile(x, y));
    const protectedAt = (x: number, y: number): boolean =>
      (room.ents ?? []).some((e) => {
        if (['current', 'enemy', 'bubbles', 'neon'].includes(e.type)) return false;
        const w = Number(e.w ?? 1),
          h = Number(e.h ?? 1);
        return x >= e.x - 3 && x <= e.x + w + 3 && y >= e.y - 3 && y <= e.y + h + 2;
      });
    function post(x: number, y: number, h: number): void {
      box(x, y - h, 7, h, '#293f44');
      box(x + 1, y - h, 2, h, '#697267');
      for (let v = y - h + 7; v < y; v += 17) {
        box(x - 1, v, 9, 2, '#969373');
        box(x + 4, v + 3, 1, 8, '#3a514e');
      }
      box(x - 3, y - 3, 13, 3, '#374d4b');
    }
    function masonry(x: number, y: number, w: number, h: number): void {
      box(x, y - h, w, h, '#344e55');
      for (let yy = 0; yy < h; yy += 9) {
        box(x, y - h + yy, w, 1, '#617777');
        for (let xx = yy % 18 ? 7 : 0; xx < w; xx += 17) box(x + xx, y - h + yy, 1, 9, '#223e49');
      }
      box(x - 2, y - h, w + 4, 3, '#84938a');
      box(x + 3, y - h + 4, 3, 3, '#8b9a8e');
    }
    function kelp(x: number, y: number, seed: number): void {
      for (let k = 0; k < 4; k++) {
        const h = 12 + ((seed + k * 11) % 26),
          xx = x + k * 4;
        let prev = xx;
        for (let yy = 0; yy < h; yy++) {
          const bend = Math.round(Math.sin(yy * 0.18 + k) * 3),
            px = xx + bend;
          line(prev, y - yy + 1, px, y - yy, k % 2 ? '#3b6b65' : '#315b59');
          prev = px;
          if (yy % 8 === 3) box(px + (k % 2 ? -4 : 1), y - yy, 4, 2, '#568076');
        }
      }
      box(x - 2, y - 2, 19, 2, '#61746b');
    }
    function jar(x: number, y: number): void {
      box(x + 3, y - 15, 8, 3, '#8a8270');
      box(x + 5, y - 12, 4, 3, '#716f61');
      box(x + 1, y - 9, 12, 7, '#706b5d');
      box(x + 3, y - 2, 8, 2, '#4c5e5b');
      box(x + 2, y - 8, 2, 5, '#a28e73');
      box(x + 10, y - 7, 3, 4, '#3d5657');
      line(x + 6, y - 8, x + 8, y - 4, '#394d4d');
    }
    // The stricken launch rests on the actual two-tile stone shelf, never in midwater.
    if (room.id === 'l_wreck') {
      const x = 8 * t,
        y = 12 * t,
        w = 18 * t;
      for (let i = 0; i < 7; i++) box(x + i * 5, y - 5 - i * 3, w - i * 10, 3, i % 2 ? '#655d4f' : '#80735c');
      box(x + 8, y - 26, w - 16, 4, '#aaa080');
      box(x + 14, y - 22, w - 28, 2, '#364d50');
      for (let i = 23; i < w - 20; i += 27) {
        line(x + i, y - 23, x + i + 6, y - 3, '#394e4e');
        box(x + i + 1, y - 17, 2, 2, '#b1a184');
      }
      const cab = x + 9 * t;
      box(cab, y - 66, 56, 40, '#4b6264');
      box(cab - 4, y - 70, 64, 5, '#a29c80');
      box(cab + 6, y - 60, 18, 21, '#253f4e');
      box(cab + 30, y - 60, 18, 21, '#294752');
      box(cab + 8, y - 58, 12, 2, '#71968e');
      box(cab + 32, y - 58, 12, 2, '#71968e');
      box(cab + 26, y - 64, 2, 36, '#9c957a');
      box(cab - 1, y - 32, 58, 3, '#847c62');
      line(x + 35, y - 25, x + 64, y - 76, '#576e6a');
      line(x + 64, y - 76, x + 114, y - 26, '#677a70');
      box(x + 62, y - 82, 3, 58, '#8b8770');
      for (let i = 0; i < 6; i++) box(x + 19 + i * 38, y - 9, 12, 2, '#3f6761');
      // Split planking, iron knees, scuppers and the old launch's faded stripe.
      for (let i = 18; i < w - 18; i += 13) {
        box(x + i, y - 21, 1, 17, '#4b5149');
        box(x + i + 3, y - 19, 6, 1, '#a08c6a');
        box(x + i + 4, y - 7, 2, 2, '#beb18a');
      }
      box(x + 21, y - 15, w - 46, 2, '#6e8d86');
      for (let i = 30; i < w - 30; i += 39) {
        box(x + i, y - 24, 9, 4, '#263f43');
        box(x + i + 1, y - 24, 7, 1, '#c0ac80');
      }
      // The stern has a broken rail; the cabin carries cracked glass and a chimney.
      for (let i = 20; i < 86; i += 17) box(x + i, y - 39, 2, 13, '#8b907b');
      line(x + 20, y - 39, x + 69, y - 38, '#a1a084');
      line(x + 69, y - 38, x + 83, y - 32, '#727c69');
      line(cab + 17, y - 59, cab + 13, y - 49, '#aec1a5');
      line(cab + 13, y - 49, cab + 21, y - 43, '#617e78');
      box(cab + 38, y - 85, 9, 15, '#354d51');
      box(cab + 36, y - 86, 13, 3, '#879078');
      for (const u of [3, 51]) {
        box(cab + u, y - 35, 2, 2, '#beb28d');
        box(cab + u, y - 63, 2, 2, '#beb28d');
      }
      // Silt has collected beneath the keel and the torn bow exposes its ribs.
      for (let i = 0; i < 9; i++) box(x + 12 + i * 27, y - 2, 17, 2, '#65736a');
      line(x + w - 20, y - 25, x + w - 8, y - 11, '#b3a17c');
      line(x + w - 14, y - 19, x + w - 30, y - 7, '#374e4d');
      // A dim rescued lamp remains clear of the save point and the survivor.
      box(cab + 49, y - 47, 5, 8, '#d4ae70');
      lights.push({ x: cab + 51, y: y - 43, r: 36, a: 0.16, color: '#d4ae70', flicker: 0.02 });
    }
    if (room.id === KITCHEN_GUIDE_ROOM && room.footprint?.[1] === '10') {
      // An old domestic timber collar differs from the big bell's masonry.
      for (const x of [2,9]) post(x*t,21*t,4*t);
      box(2*t,17*t,8*t,5,'#635642');
      box(2*t+3,17*t+1,8*t-6,1,'#a48c64');
      lights.push({x:6*t,y:17*t+10,r:38,a:.22,color:'#cda479',flicker:.014});
    }
    if (isAuthoredHomeStairs(room)) {
      // The settled shutter fills the missing tread between these two runner rails.
      for(const x of [34,40]){
        const bx=x*t;
        box(bx,19*t,5,24*t,'#554c41');
        box(bx+1,19*t,1,24*t,'#a18b5e');
        for(let v=19*t+9;v<43*t;v+=24)box(bx-2,v,9,3,'#777260');
      }
      for(const [l,r,y] of [[46,54,3],[34,42,19]] as const){
        const x=l*t,w=(r-l+1)*t;
        box(x,y*t,w,5,'#5b4d3a');
        box(x+4,y*t+1,w-8,1,'#ad9368');
        for(let dx=6;dx<w-4;dx+=18)box(x+dx,y*t+3,2,2,'#a6946d');
        lights.push({x:x+w/2,y:y*t+13,r:42,a:.25,color:'#d9aa6d',flicker:.015});
      }
      // The family marker hangs from the original landing; the empty space
      // beneath it stays visibly unwalkable until the buoyant leaf rises.
      const j=37.5*t;
      box(j-2,19*t,4,4*t,'#685641');
      box(j-3,23*t,6,3,'#a17e51');
      for(let u=42*t;u<45*t;u+=10)box(u,29*t-3,8,3,'#907757');
    }
    if (isAuthoredKitchen(room)) {
      // Household braces, pottery and the misaligned pantry shelves stand on real feet.
      for (const [l,r,roof,mouth] of [[78,85,3,80],[43,55,3,46],[12,20,3,14],[8,22,22,15]] as const) {
        const x=l*t, y=roof*t, w=(r-l+1)*t;
        box(x,y,w,5,'#584c3c');box(x+3,y+1,w-6,1,'#ad926a');
        for(let u=x+9;u<x+w-5;u+=18) box(u,y+3,2,2,'#b7a176');
        lights.push({x:(mouth+2)*t,y:y+9,r:43,a:roof===22?.31:.19,color:'#ddad79',flicker:.017});
      }
      for(const x of [69,75]) post(x*t,22*t,35);
      line(69*t+2,22*t-16,75*t+6,22*t-9,'#82765b');
      jar(70*t,22*t-13);jar(72*t,22*t-11);jar(76*t,22*t);
      masonry(9*t,28*t,35,10);
      jar(10*t,28*t-10);jar(12*t,28*t);
      // A worn folded strip below the recovered stove, not a collision or direction marker.
      const x=20*t,y=28*t;
      box(x,y-2,3*t-6,2,'#6f4c3d');
      for(let u=x+3;u<x+3*t-8;u+=5)box(u,y-2,2,1,'#b3825d');
    }
    if (isAuthoredSettlingBasin(room)) {
      // Each warm rim actually contains air. The beam and the two supports
      // describe the hood's load path even when read through bubbles.
      for (const [l,r,roof,mouth,base] of [[24,36,4,30,9],[34,41,23,37,29],[48,55,38,50,44],[37,55,54,38,62]] as const) {
        const x=l*t, y=roof*t, w=(r-l+1)*t, f=base*t;
        box(x,y,w,4,'#62513c'); box(x+2,y+1,w-4,1,'#ba9765');
        for(let u=x+7;u<x+w-5;u+=19)box(u,y+3,2,2,'#b59362');
        for (const z of [mouth*t,(mouth+4)*t-5]) box(z,f-3,5,3,'#9c8059');
        lights.push({x:(mouth+2)*t,y:y+10,r:43,a:.29,color:'#e1ab66',flicker:.014});
      }
      // The ledger shelf remains a functional structure, not a second secret.
      const gx=49*t, top=54*t, floor=62*t;
      box(gx-6,top,28,5,'#79705c');box(gx-4,top+4,4,floor-top-4,'#57564d');
      box(gx+16,top+4,4,floor-top-4,'#57564d');
      for(let z=top+9;z<floor-5;z+=17){
        box(gx-4,z,3,2,'#b29c70');box(gx+17,z,3,2,'#b29c70');
      }
    }
    if (isAuthoredPierSpillway(room)) {
      // Shallow iron jackets hang from the real roof, open below each dry booth.
      for (const [l,r,mouth] of [[18,27,21],[49,56,52],[78,85,80]] as const) {
        const x=l*t,w=(r-l+1)*t;
        box(x,3*t,w,5,'#554f43');
        box(x,3*t+1,w,1,'#bb9b6e');
        for(let u=x+7;u<x+w-4;u+=12)box(u,3*t+3,2,2,'#8b795b');
        for(const u of [mouth*t,(mouth+4)*t-5]){
          box(u,8*t-4,5,4,'#6c6752');
          box(u+1,8*t-3,3,1,'#b29b74');
        }
        lights.push({x:(mouth+2)*t,y:3*t+9,r:40,a:.24,color:'#e4b878',flicker:.015});
      }
      // Unbroken sheet piles and fasteners clearly separate the opposed ribbons.
      for(const [l,r] of [[30,44],[50,59],[65,76]] as const){
        const x=l*t,y=11*t,w=(r-l+1)*t;
        box(x,y-3,w,2,'#736751');
        for(let u=x+6;u<x+w-3;u+=16)box(u,y-4,2,3,'#a98e66');
      }
      // The inspection hood breaks the long return into two real breaths.
      box(78*t,22*t,8*t,5,'#514636');box(78*t+2,22*t+1,8*t-4,1,'#a88d61');
      for(let u=78*t+6;u<86*t-5;u+=17)box(u,22*t+4,2,2,'#c4a477');
      lights.push({x:81*t,y:22*t+11,r:39,a:.27,color:'#d8a46b',flicker:.012});
      // Wet rivet cheeks mark the actual intake collar without an arrow or a fake hatch.
      for(const u of [73*t-5,77*t]){
        box(u,20*t,5,13*t,'#625846');
        for(let v=20*t+8;v<33*t;v+=23)box(u+1,v,3,2,'#b59663');
      }
      // The brake's dry mounting plate sits directly above the submerged wheel.
      const bx=25*t, by=8*t;
      box(bx-9,by-29,28,18,'#4a4f4d');box(bx-7,by-26,24,1,'#a38d67');
      for(let dx=-6;dx<16;dx+=20)box(bx+dx,by-24,2,2,'#d4ab78');
      box(bx+10,by+1,3,6,'#897356');
    }
    if (isAuthoredPierCaissons(room)) {
      // Brass rims pick out the actual mouths without throwing light into the hide.
      for (const [l, r, roof, mouth] of [[4,11,5,8],[18,23,30,18],[33,40,5,35],[56,63,5,58]] as const) {
        const x=l*t, y=roof*t, width=(r-l+1)*t;
        box(x,y,width,4,'#554d3d'); box(x,y+2,width,1,'#baa276');
        for (let dx=6;dx<width-4;dx+=13) box(x+dx,y+4,2,2,'#7f795d');
        const bottom=(roof===30?35:9)*t;
        for (const m of [mouth*t,(mouth+4)*t-5]) box(m,bottom-2,5,2,'#967f5b');
        lights.push({x:(mouth+2)*t,y:y+9,r:39,a:.25,color:'#d4ab72',flicker:.016});
      }
      // The stone does the work; a few riveted timber knees show its load path.
      for (const [l,r] of [[21,33],[38,53],[59,73]] as const) {
        const x=l*t,y=13*t,w=(r-l+1)*t;
        box(x,y-4,w,3,'#524e3e'); box(x,y-4,w,1,'#8f8260');
        for(let u=x+8;u<x+w-6;u+=22)box(u,y-3,2,2,'#bf9f6b');
      }
      // A faint flood notch belongs to the public landing, not to the hiding place.
      const x=75*t, y=26*t;
      post(x,y,48);
      box(x-3,y-33,19,2,'#ac8053'); box(x+8,y-31,4,2,'#695640');
      lights.push({x:x+12,y:y-38,r:34,a:.19,color:'#b69f77',flicker:.012});
    }
    if (room.id === 'l_deep' && room.ents?.some(e => e.type === 'gate' && e.flag === N.flag)) {
      // The bell is worked copper on a stone-roof mounting, not a prop
      // floating in the swim lane. The call ring remains after the fight.
      const ox = (N.ropeX + 0.5) * t, oy = (N.ropeY + 0.3) * t;
      const ceiling = 18 * t;
      for (const a of [45, 56]) {
        const x = a * t;
        box(x, ceiling, 12, 3, '#574637');
        box(x + 3, ceiling + 3, 6, 70, '#705440');
        box(x + 4, ceiling + 7, 1, 60, '#b48154');
        for (const v of [4, 22, 44, 64]) box(x + 4, ceiling + v, 4, 2, '#cc9d69');
      }
      for (const [l, w] of [[45, 4], [53, 5]] as const) {
        box(l * t, 23 * t - 5, w * t, 4, '#80553d');
        box(l * t + 5, 23 * t - 5, w * t - 10, 1, '#ba8250');
      }
      box(ox - 7, ceiling, 15, 6, '#2e2621');
      box(ox - 2, ceiling + 3, 4, oy - ceiling - 10, '#564234');
      for (let y = ceiling + 8; y < oy - 9; y += 3) box(ox - 1, y, 2, 2, '#b89965');
      box(ox - 5, oy - 9, 10, 3, '#d5ae70');
      box(ox - 6, oy - 6, 2, 8, '#b48652');
      box(ox + 4, oy - 6, 2, 8, '#b48652');
      box(ox - 5, oy + 2, 10, 2, '#e0bc78');
      box(ox - 10, ceiling + 10, 7, 7, '#d5a55a');
      lights.push({ x: ox - 7, y: ceiling + 13, r: 43, a: 0.35, color: '#dfb675', flicker: 0.018 });
      // Underwater orientation panel below the first bell, visibly riveted
      // to the grille's rock collar. Nothing points to the hidden bilge.
      const px = 32 * t, py = 32 * t + 5;
      box(px, py, 24, 7, '#344455');
      box(px + 1, py + 1, 2, 2, '#a39778');
      box(px + 20, py + 1, 2, 2, '#a39778');
      box(px + 7, py + 2, 9, 2, '#8cbaa9');
      box(px + 15, py + 1, 2, 4, '#8cbaa9');
    }
    if (room.id === 'l_pier') {
      for (const [l, r] of [
        [30, 35],
        [36, 51],
        [63, 68],
        [78, 95],
        [96, 102],
        [107, 118],
      ]) {
        const y = 11 * t;
        for (let x = l * t; x < (r + 1) * t; x += 12) {
          box(x, y, 11, 3, '#a39a78');
          box(x, y + 3, 11, 3, '#635f50');
          box(x + 2, y + 1, 1, 1, '#d1bc8d');
          box(x + 8, y + 1, 1, 1, '#383f3a');
          box(x + 3, y + 4, 6, 1, '#80755d');
        }
        for (const x of [l * t + 3, (r + 1) * t - 10]) {
          let bottom = 12;
          while (bottom < room.rows.length - 1 && tile(Math.floor(x / t), bottom) !== '#') bottom++;
          post(x, bottom * t, Math.max(6, bottom * t - y + 13));
          line(x + 6, y + 9, x + 29, y + 30, '#53665d');
          line(x + 6, y + 11, x + 27, y + 30, '#81836a');
          for (let v = y + 23; v < bottom * t - 3; v += 19) {
            box(x + 1, v, 3, 5, '#315859');
            box(x + 5, v + 2, 2, 2, '#90a08a');
          }
        }
      }
      // Mooring coils and low bollards leave the evacuation checkpoint visible.
      for (const x of [32 * t, 80 * t, 113 * t]) {
        box(x, 11 * t - 13, 7, 13, '#485d59');
        box(x - 3, 11 * t - 13, 13, 3, '#92947a');
        box(x + 9, 11 * t - 3, 15, 2, '#ad9e79');
        box(x + 11, 11 * t - 5, 11, 1, '#6b715f');
      }
    }
    if (room.id === 'l_guide_bell') {
      const floor = 11 * t,
        left = 34 * t,
        right = 49 * t;
      post(left, floor, 116);
      post(right, floor, 116);
      box(left - 4, floor - 117, right - left + 15, 8, '#596659');
      box(left - 7, floor - 120, right - left + 21, 3, '#a6a07b');
      line(left + 6, floor - 109, left + 42, floor - 81, '#78806b');
      line(right, floor - 109, right - 36, floor - 81, '#78806b');
      box(left + 8, floor - 112, right - left - 9, 2, '#384d4a');
      // Bolted gussets, pulley cheeks and old rope make the frame read as a hoist.
      for (const px of [left, right]) {
        box(px - 3, floor - 108, 13, 15, '#455c57');
        for (const v of [-105, -97]) {
          box(px, floor + v, 2, 2, '#c3b58b');
          box(px + 6, floor + v, 2, 2, '#9b9d7f');
        }
        box(px - 5, floor - 5, 17, 5, '#788477');
      }
      for (let px = left + 19; px < right - 12; px += 23) {
        box(px, floor - 116, 2, 4, '#b9ac82');
        box(px + 2, floor - 112, 5, 1, '#324c49');
      }
      box(left + 16, floor - 24, 20, 16, '#455e5e');
      box(left + 18, floor - 22, 16, 12, '#718375');
      for (let v = 0; v < 3; v++) box(left + 20, floor - 20 + v * 3, 11 - v * 2, 1, '#a2aa8c');
      // Empty crossbeam frames the separate bell mechanism drawn by the game.
      for (let i = 0; i < 3; i++) box(left - 2, floor - 88 + i * 21, 11, 2, '#b1a17a');
    }
    if (room.id === 'l_cave') {
      const floor = 11 * t;
      for (const x of [66 * t, 79 * t]) {
        masonry(x, floor, 18, 38);
        box(x - 3, floor - 41, 24, 4, '#a2aa91');
        box(x + 6, floor - 34, 3, 23, '#6f8a7f');
      }
      box(66 * t - 3, floor - 47, 13 * t + 24, 6, '#667d75');
      box(67 * t, floor - 50, 11 * t, 3, '#91a08b');
      for (let i = 0; i < 9; i++) box(68 * t + i * 16, floor - 44, 5, 2, '#acc0a0');
      // The alcove stays open around the swimmer's shrine at x72.
      lights.push({ x: 72 * t, y: floor - 28, r: 68, a: 0.12, color: '#75b8ac', flicker: 0.015 });
    }
    // Room-specific working objects sit on verified stone, away from all usable objects.
    // Their muted palette keeps switches, breathing pockets and pickups legible.
    const motif = /^l_(guide_current|guide_bell)$/.test(room.id)
      ? 'pipe'
      : /^l_ruinsub$/.test(room.id)
        ? 'house'
        : /^l_(guide_inlet|reeds|reflect)$/.test(room.id)
          ? 'net'
          : /^l_(tunnel|deep)$/.test(room.id)
            ? 'survey'
            : '';
    let clusters = 0;
    if (motif)
      for (let yy = 5; yy < room.rows.length - 1 && clusters < 5; yy++) {
        for (let xx = 5; xx < room.rows[yy].length - 6 && clusters < 5; xx++) {
          if ((xx * 7 + yy * 13) % 31 !== 0) continue;
          if (
            ![0, 1, 2, 3].every(
              (d) =>
                tile(xx + d, yy) === '#' &&
                open(xx + d, yy - 1) &&
                open(xx + d, yy - 2) &&
                !protectedAt(xx + d, yy),
            )
          )
            continue;
          const px = xx * t,
            py = yy * t;
          if (motif === 'pipe') {
            box(px, py - 13, 49, 12, '#344e53');
            box(px + 1, py - 13, 47, 3, '#738b81');
            box(px + 1, py - 3, 47, 2, '#263e46');
            for (const u of [4, 30]) {
              box(px + u, py - 16, 5, 16, '#536e6a');
              box(px + u, py - 16, 5, 2, '#9b9d80');
              box(px + u + 1, py - 12, 2, 2, '#b6af8a');
              box(px + u + 1, py - 4, 2, 2, '#a49f7f');
            }
            box(px + 49, py - 12, 3, 10, '#71877b');
            box(px + 49, py - 10, 2, 6, '#182f39');
          } else if (motif === 'house') {
            box(px + 2, py - 20, 39, 4, '#869582');
            box(px + 4, py - 16, 35, 15, '#486564');
            for (const u of [6, 24]) {
              box(px + u, py - 13, 12, 11, '#2d494f');
              box(px + u + 1, py - 12, 10, 1, '#7b9181');
              box(px + u + 8, py - 9, 2, 2, '#b3ad88');
            }
            jar(px + 6, py - 20);
            box(px + 24, py - 24, 12, 4, '#a7ac90');
            box(px + 26, py - 22, 8, 1, '#607e76');
            box(px + 43, py - 6, 9, 6, '#737965');
            box(px + 45, py - 7, 5, 2, '#b0a78b');
          } else if (motif === 'net') {
            // A collapsed fishing creel with a mesh skirt, never stretched across a route.
            for (let v = 0; v < 15; v += 3) {
              box(px + 5 - Math.floor(v / 5), py - 17 + v, 27 + Math.floor(v / 3), 1, '#728779');
            }
            for (let u = 5; u < 33; u += 5) line(px + u, py - 17, px + u - 3, py - 2, '#536d65');
            box(px + 7, py - 19, 23, 2, '#a49d76');
            box(px + 11, py - 18, 15, 2, '#243e46');
            for (let u = 36; u < 58; u += 4) {
              line(px + u, py - 7, px + u - 6, py - 1, '#6f8977');
              line(px + u - 5, py - 7, px + u + 1, py - 1, '#506f65');
            }
          } else {
            // Abandoned survey tripod and cable spool, kept below swimmer height.
            line(px + 12, py - 26, px + 3, py - 1, '#7b8d7e');
            line(px + 12, py - 26, px + 23, py - 1, '#6a7f75');
            line(px + 12, py - 23, px + 13, py - 1, '#455f5e');
            box(px + 6, py - 30, 17, 7, '#425f62');
            box(px + 5, py - 29, 3, 5, '#a4b098');
            box(px + 22, py - 29, 3, 5, '#829b90');
            box(px + 32, py - 15, 4, 15, '#7d8d78');
            box(px + 47, py - 15, 4, 15, '#7d8d78');
            box(px + 36, py - 12, 11, 10, '#3b595b');
            for (let u = 37; u < 47; u += 3) box(px + u, py - 12, 1, 10, '#849585');
            line(px + 49, py - 2, px + 60, py - 1, '#91a18c');
          }
          clusters++;
          xx += 8;
        }
      }
    // Small, clustered underwater remains stand only on exposed real bedrock.
    // False rock, caches and breathing platforms receive no misleading markers.
    for (let y = 4; y < room.rows.length; y++)
      for (let x = 2; x < room.rows[y].length - 3; x++) {
        // Brass pilot lights flank the four-tile throat of each inverted diving bell.
        if (
          tile(x - 1, y) === '#' &&
          tile(x + 4, y) === '#' &&
          room.rows[y].slice(x, x + 4) === '~~~~' &&
          room.rows[y - 1].slice(x, x + 4) === '....' &&
          room.rows[y + 1]?.slice(x, x + 4) === '~~~~'
        ) {
          for (const px of [x * t - 5, (x + 4) * t + 5]) {
            const py = y * t;
            box(px - 4, py - 9, 8, 9, '#342d36');
            box(px - 3, py - 8, 6, 7, '#ab683c');
            box(px - 2, py - 7, 4, 5, '#ffe090');
            box(px - 1, py - 6, 2, 3, '#fffee5');
            lights.push({ x: px, y: py - 5, r: 39, a: 0.38, color: '#ffbb48', flicker: 0.02 });
          }
        }
        if (tile(x, y) !== '#' || !['~', 'w'].includes(tile(x, y - 1))) continue;
        if (!open(x, y - 2) || !open(x + 1, y - 1) || tile(x + 1, y) !== '#') continue;
        if (protectedAt(x, y) || protectedAt(x + 1, y)) continue;
        const seed = (x * 83 + y * 137 + room.id.length * 23) >>> 0;
        if (seed % 19 !== 0) continue;
        const px = x * t + 2,
          py = y * t;
        if (seed % 3 === 0) kelp(px, py, seed);
        else if (seed % 3 === 1) {
          jar(px, py);
          box(px + 16, py - 3, 9, 3, '#61746b');
        } else if (open(x, y - 3) && open(x + 1, y - 2)) {
          masonry(px, py, 23, 12);
          box(px + 5, py - 17, 12, 5, '#526e70');
          box(px + 6, py - 17, 9, 1, '#87958a');
        }
      }
  };
}

const swing = (time: number) => Math.round(18 * Math.sin((time * Math.PI) / 48));
export const bellReady = (time: number) => swing(time) >= 17;

export function diveMachine(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  bell: boolean,
  on: boolean,
  time: number,
) {
  const ink = '#102832',
    iron = '#49606a',
    edge = '#91abb2',
    gold = '#c98748',
    white = '#ffe2a1';
  const light = on ? '#67f5ca' : bell && bellReady(time) ? white : '#f65b69';
  const box = (u: number, v: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x + u), Math.round(y + v), w, h);
  };
  if (bell) {
    box(-5, -113, 10, 26, ink);
    box(-3, -112, 5, 26, gold);
    for (let j = 0; j < 25; j++) {
      const r = Math.round(9 + Math.sqrt(j) * 1.3 + (j * j) / 84);
      box(-r - 2, -94 + j, 2 * r + 4, 1, ink);
      box(-r, -94 + j, 2 * r, 1, gold);
      box(-r + 3, -94 + j, 4, 1, '#f7c77b');
      box(r - 7, -94 + j, 7, 1, '#94553c');
    }
    for (const h of [-88, -73, -70]) box(h === -88 ? -12 : -21, h, h === -88 ? 24 : 42, 1, white);
    box(-25, -69, 50, 5, ink);
    box(-23, -69, 46, 2, '#b87d48');
    box(-20, -67, 40, 1, '#f1c480');
    for (const u of [-15, -6, 5, 14]) {
      box(u, -78, 2, 2, '#ffe0a0');
      box(u + 1, -76, 1, 3, '#885d45');
    }
    box(-6, -101, 12, 4, '#e4b16c');
    box(-8, -99, 2, 6, '#754b37');
    box(6, -99, 2, 6, '#754b37');
    const dx = on ? 0 : swing(time);
    for (let j = 0; j < 22; j++) box((dx * j) / 21 - 1, -71 + j, 3, 2, edge);
    box(dx - 4, -54, 9, 9, ink);
    box(dx - 3, -53, 7, 7, light);
    box(20, -67, 5, 22, light);
    box(-1, -40, 3, 36, iron);
  } else {
    box(-47, -42, 75, 39, ink);
    box(-45, -40, 71, 33, iron);
    for (const u of [-54, 22]) {
      box(u, -28, 13, 27, ink);
      box(u + 2, -26, 9, 25, '#b54f37');
      for (const v of [-21, -9]) box(u - 1, v, 15, 3, edge);
    }
    for (let j = -15; j <= 15; j++) {
      const w = Math.floor(Math.sqrt(225 - j * j));
      box(-24 - w, -23 + j, 2 * w + 1, 1, Math.abs(j) > 13 ? edge : ink);
    }
    for (let k = 0; k < 5; k++)
      for (let r = 2; r <= 11; r++) {
        const a = (k * Math.PI * 2) / 5 + (on ? time * 0.12 : 0) + r * 0.06;
        box(-25 + r * Math.cos(a), -24 + r * Math.sin(a), 3, 3, on ? '#55cecb' : iron);
      }
    // Cast housing bolts, louvres, pressure dial and a reinforced outlet.
    for (const u of [-42, 20])
      for (const v of [-37, -10]) {
        box(u, v, 3, 3, '#abc0b6');
        box(u + 1, v + 1, 1, 1, ink);
      }
    for (let v = -22; v < -7; v += 4) {
      box(7, v, 13, 2, ink);
      box(7, v + 2, 13, 1, '#6d898c');
    }
    box(-2, -51, 15, 12, ink);
    box(0, -50, 11, 9, '#b7bda2');
    box(2, -48, 7, 5, '#344e53');
    box(5, -48, 1, 4, '#f0cf90');
    box(10, -45, 2, 2, '#bb7145');
    box(-37, -46, 9, 5, '#7c9290');
    box(-35, -49, 5, 3, gold);
    for (const u of [-51, 25]) {
      box(u, -24, 2, 20, '#ec9661');
      box(u + 6, -23, 2, 18, '#713e35');
      box(u + 1, -33, 7, 5, iron);
      box(u + 3, -36, 3, 3, gold);
      box(u - 1, -32, 11, 2, edge);
    }
    box(-27, -26, 6, 6, gold);
    box(-6, -36, 25, 10, ink);
    for (let i = 0; i < 5; i++) box(-3 + i * 4, -34, 2, 6, on || i === 0 ? light : iron);
  }
  box(-12, -5, 24, 5, ink);
  box(-10, -4, 20, 2, edge);
  box(-9, -22, 18, 18, ink);
  box(-7, -20, 14, 14, iron);
  box(-5, -18, 10, 9, light);
  box(-3, -17, 6, 2, white);
}

// Inspection glass over the sealed 5 × 4 bilge. Its frame covers only solid
// stone around the tank, leaving the live water layer visible through it.
export function bilgeWindow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  drained: boolean,
  time: number,
) {
  const x = 8 * TILE - cx,
    y = 13 * TILE - cy,
    w = 5 * TILE,
    h = 4 * TILE;
  const box = (u: number, v: number, a: number, b: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + u, y + v, a, b);
  };
  for (const u of [-8, w]) {
    box(u, -8, 8, h + 16, '#182d36');
    box(u + 1, -6, 5, h + 12, '#485959');
    box(u + 2, -6, 1, h + 12, '#927e5b');
    for (let v = 3; v < h; v += 12) box(u + 3, v, 2, 2, '#9c946d');
  }
  for (const v of [-9, h]) {
    box(-9, v, w + 18, 9, '#172731');
    box(-7, v + 1, w + 14, 5, '#6f6752');
    box(-6, v + 1, w + 12, 1, '#b19765');
    for (let u = -4; u < w + 6; u += 10) box(u, v + 3, 2, 2, '#232d33');
  }
  box(0, 0, w, h, 'rgba(8,28,39,0.38)');
  for (const u of [10, 54]) {
    box(u, 0, 7, h, '#1d3841');
    box(u + 1, 0, 3, h, '#415957');
    for (const v of [8, 42]) box(u - 1, v, 9, 3, '#635f51');
  }
  box(0, h - 11, w, 11, '#1b3038');
  for (let u = 1; u < w; u += 5) box(u, h - 9, 3, 6, '#0c1e2b');
  box(23, 0, 9, 40, '#232e36');
  box(25, 0, 5, 37, '#967658');
  box(26, 0, 1, 36, '#b39169');
  box(20, 34, 15, 6, '#405454');
  box(22, 35, 11, 1, '#b5aa82');
  box(64, 6, 12, 41, '#162833');
  for (let i = 0; i < 8; i++) box(67, 9 + 4 * i, 6, 2, drained ? '#29464a' : '#65c2c7');
  box(66, 43, 8, 2, drained ? '#8af2aa' : '#e6a663');
  if (!drained)
    for (let i = 0; i < 5; i++) {
      const v = (Math.floor(time / 3) + i * 13) % 49;
      box(39 + Math.round(Math.sin(v * 0.27 + i) * 3), 50 - v, 2, 2, '#749fa1');
    }
}
