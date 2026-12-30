import { submergedStreet } from './submerged';
import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

/** Baked lakeside architecture. Every substantial prop stands on a real room surface. */
export function lakeStreet(room: RoomDef) {
  if (!['l_shore','l_cliffs','l_village','l_aqueduct','l_shallows'].includes(room.id)) return submergedStreet(room);
  return (ctx: CanvasRenderingContext2D, lights: SceneGlow[]): void => {
    const T = TILE, ink = '#233440', shadow = '#35464c';
    const box = (x: number, y: number, w: number, h: number, color: string): void => {
      ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const line = (x: number, y: number, x2: number, y2: number, color: string): void => {
      const n = Math.max(Math.abs(x2 - x), Math.abs(y2 - y));
      for (let i = 0; i <= n; i++) box(x + (x2 - x) * i / (n || 1), y + (y2 - y) * i / (n || 1), 1, 1, color);
    };
    const empty = (x: number, y: number): boolean => {
      const tile = room.rows[y]?.[x];
      return tile !== undefined && !'#=%?^~wL'.includes(tile);
    };
    const surfaces: { x: number; y: number; w: number }[] = [];
    for (let y = 3; y < room.rows.length; y++) {
      const row = room.rows[y];
      let start = -1;
      for (let x = 0; x <= row.length; x++) {
        const ok = '#='.includes(row[x] ?? '!') && empty(x, y - 1) && empty(x, y - 2) && empty(x, y - 3);
        if (ok && start < 0) start = x;
        if (!ok && start >= 0) {
          if (x - start >= 3) surfaces.push({ x: start * T, y: y * T, w: (x - start) * T });
          start = -1;
        }
      }
    }
    const beds = surfaces.sort((a, b) => b.w - a.w || a.y - b.y);
    const clearance = (x: number, y: number, w: number, h: number): boolean => {
      for (let ty = Math.floor((y - h) / T); ty < y / T; ty++)
        for (let tx = Math.floor(x / T); tx <= Math.floor((x + w - 1) / T); tx++)
          if (!empty(tx, ty)) return false;
      return true;
    };
    function lantern(x: number, floor: number, height = 51): void {
      box(x, floor - height, 3, height, '#4c514e');
      box(x, floor - height, 1, height, '#a59b72');
      box(x - 2, floor - 3, 7, 3, shadow);
      box(x + 2, floor - height, 13, 2, '#a79b70');
      box(x + 12, floor - height + 2, 1, 6, ink);
      const top = floor - height + 7;
      box(x + 7, top, 12, 2, ink);
      box(x + 9, top + 2, 8, 11, '#ae8755');
      box(x + 11, top + 3, 4, 8, '#efd092');
      box(x + 12, top + 4, 2, 6, '#fff0ba');
      box(x + 8, top + 13, 10, 2, ink);
      lights.push({ x: x + 13, y: top + 7, r: 38, a: .23, color: '#efbd77', flicker: .025 });
    }
    function house(x: number, floor: number, w: number, blue: boolean): void {
      const h = 48, y = floor - h;
      box(x + 3, y + 7, w - 6, h - 7, '#777d70');
      box(x + 5, y + 10, w - 10, h - 13, '#a4a084');
      box(x + 5, y + 32, w - 10, 2, '#8e907a');
      for (let i = 8; i < w - 5; i += 14) box(x + i, floor - 6, 9, 3, '#7e8477');
      box(x, y + 4, w, 5, shadow);
      box(x + 4, y, w - 8, 4, '#717d78');
      box(x + 1, y + 4, w - 2, 1, '#b0ad8c');
      box(x + w - 16, y - 9, 7, 11, '#737a70');
      box(x + w - 17, y - 10, 9, 2, '#a0a28a');
      box(x + 10, floor - 27, 14, 27, '#415c60');
      box(x + 12, floor - 25, 10, 25, blue ? '#547c80' : '#77745c');
      box(x + 20, floor - 14, 1, 2, '#e3c28b');
      for (let i = 33; i < w - 13; i += 25) {
        box(x + i, y + 17, 16, 18, '#53676b');
        box(x + i + 2, y + 19, 12, 14, '#c8ae77');
        box(x + i + 7, y + 19, 2, 14, '#59615a');
        box(x + i + 2, y + 25, 12, 2, '#59615a');
        box(x + i - 2, y + 35, 20, 2, '#686e62');
      }
      box(x + 1, floor - 2, w - 2, 2, '#626d64');
    }
    function boat(x: number, floor: number): void {
      for (let i = 0; i < 5; i++) box(x + i * 3, floor - 13 + i * 2, 57 - i * 6, 2, i % 2 ? '#8e7355' : '#b2986b');
      box(x + 6, floor - 15, 45, 2, '#4d5553');
      box(x + 17, floor - 14, 4, 5, '#cfb58a');
      box(x + 36, floor - 14, 4, 5, '#cfb58a');
      line(x + 9, floor - 25, x + 46, floor - 7, '#b4a07b');
      box(x + 5, floor - 28, 10, 4, '#b4a07b');
      box(x + 10, floor - 3, 5, 3, '#525e5b');
      box(x + 43, floor - 3, 5, 3, '#525e5b');
    }
    // Only actual water receives quiet mineral-blue glints.
    for (let y = 0; y < room.rows.length; y++) for (let x = 0; x < room.rows[y].length; x++) {
      if (room.rows[y][x] === '~' && (x * 13 + y * 7) % 19 === 0) {
        box(x * T + 2, y * T + 5, 7, 1, '#547f87');
        box(x * T + 4, y * T + 7, 3, 1, '#416b79');
      }
    }
    // Timber treads rest on long brass stays. Stop each cable at the first
    // rock or deck above, including the underside of overhangs.
    for(const [row,tiles] of room.rows.entries()) {
      for(const match of tiles.matchAll(/=+/g)) {
        const x=match.index, w=match[0].length;
        if(w>12 || w<3) continue;
        for(const tx of [x,x+w-1]) {
          let ceiling=row;
          while(ceiling>0 && empty(tx,ceiling-1)) ceiling--;
          if(ceiling===0 || ceiling===row) continue;
          const px=tx*T+8;
          box(px,ceiling*T,2,(row-ceiling)*T,'#304552');
          box(px,ceiling*T,1,(row-ceiling)*T,'#697574');
          for(const y of [ceiling*T,row*T-6]){
            box(px-2,y,6,6,ink);
            box(px-1,y+1,4,3,'#b69661');
          }
        }
      }
    }
    if (room.id === 'l_aqueduct') {
      const s = beds.find(s => s.w >= 72 && clearance(s.x + 5, s.y, 64, 46));
      if (s) {
        const x = s.x + 5, y = s.y - 44;
        box(x, y, 64, 44, '#4a5a5b');
        box(x + 2, y + 2, 60, 40, '#6b7771');
        box(x - 3, y - 3, 70, 5, '#a4a58b');
        for (let r = 8; r < 40; r += 10) {
          box(x + 2, y + r, 60, 1, '#536463');
          for (let c = r % 20 ? 14 : 27; c < 60; c += 25) box(x + c, y + r - 8, 1, 8, '#536463');
        }
        box(x + 10, y + 9, 30, 30, ink);
        box(x + 12, y + 11, 26, 26, '#405a5e');
        box(x + 17, y + 17, 16, 13, '#b7baa0');
        box(x + 19, y + 19, 12, 9, '#d3cba5');
        line(x + 25, y + 25, x + 29, y + 20, '#42575b');
        box(x + 47, y + 7, 7, 37, '#977c4e');
        box(x + 48, y + 7, 2, 37, '#d0b47a');
        for (const yy of [y + 12, y + 31]) { box(x + 44, yy, 13, 4, '#716341'); box(x + 46, yy, 9, 1, '#d7b982'); }
        box(x + 39, y + 22, 13, 5, '#b0945d');
        box(x + 40, y + 18, 3, 13, '#604b3d');
        box(x + 36, y + 22, 11, 3, '#b17a52');
      }
    } else if (room.id === 'l_village') {
      let count = 0;
      for (const s of beds) {
        for (let x = s.x + 12; x + 94 < s.x + s.w && count < 4; x += 145) {
          if (!clearance(x, s.y, 87, 61)) continue;
          house(x, s.y, 87, count % 2 === 0);
          if (clearance(x + 99, s.y, 22, 57) && x + 121 < s.x + s.w) lantern(x + 100, s.y);
          count++;
        }
        if (count >= 4) break;
      }
    } else if (room.id === 'l_shore') {
      let count = 0;
      for (const s of beds) if (s.w >= 72 && count < 3) {
        const x = s.x + 8;
        if (clearance(x, s.y, 58, 30)) { boat(x, s.y); count++; }
      }
    } else if (room.id === 'l_shallows') {
      for (const s of beds.slice(0, 7)) for (let i = 0; i < Math.min(3, Math.floor(s.w / 24)); i++) {
        const x = s.x + 7 + i * 21;
        for (let j = 0; j < 5; j++) {
          const h = 15 + (i * 7 + j * 11) % 19;
          if (!clearance(x + j * 2, s.y, 2, h)) continue;
          line(x + j * 2, s.y - 1, x + j * 2 + (j % 3 - 1) * 3, s.y - h, '#79866a');
          if (j % 2 === 0) box(x + j * 2 - 1, s.y - h, 3, 7, '#9c8c62');
        }
      }
    } else if (room.id === 'l_cliffs') {
      for (const s of beds.slice(0, 5)) {
        if (s.w < 42 || !clearance(s.x + 8, s.y, 24, 24)) continue;
        const x = s.x + 10;
        box(x, s.y - 6, 21, 6, '#747f79');
        box(x + 3, s.y - 12, 15, 6, '#929783');
        box(x + 6, s.y - 18, 9, 6, '#a4a58c');
        box(x + 7, s.y - 22, 6, 4, '#bbc0a2');
        box(x + 2, s.y - 5, 3, 2, '#b0b29a');
      }
    }
  };
}

// The white needle and the hit window share the same sixty-Hz clock.
export function lampNeedle(time:number) {
  return Math.round(15*Math.sin(time*Math.PI/60));
}
export const lampAligned = (time:number) => Math.abs(lampNeedle(time)) <= 3;

export function lakeControl(c:CanvasRenderingContext2D,x:number,y:number,lamp:boolean,on:boolean,time:number) {
  const rect=(dx:number,dy:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;
    c.fillRect(Math.round(x+dx),Math.round(y+dy),w,h);
  };
  const ink='#152736', metal='#536370', brass='#d7a360';
  const active=lamp?'#ff4359':'#ffca50';
  const ready=lamp && lampAligned(time);
  rect(-10,-4,20,4,ink);
  rect(-8,-3,16,2,brass);
  rect(-4,-49,8,45,ink);
  rect(-2,-48,3,44,metal);
  rect(-10,-20,20,16,ink);
  rect(-8,-19,16,12,metal);
  rect(-6,-17,12,8,ink);
  rect(on?0:-6,-18,6,9,on?active:'#ff568e');
  rect(on?1:-5,-17,4,2,'#ffe6aa');
  if(lamp) {
    rect(-22,-43,44,16,ink);
    rect(-21,-42,42,1,brass);
    rect(-19,-39,38,9,'#273c48');
    for(let d=-15;d<=15;d+=5) rect(d,-37,1,4,metal);
    rect(-3,-39,7,9,on?active:ready?'#7cfaca':'#399a92');
    rect(on?-1:lampNeedle(time)-1,-40,3,11,'#fffad7');
  }
  const h=lamp?-62:-48;
  rect(-8,h,16,16,ink);
  rect(-6,h+1,12,13,on?active:'#61434c');
  rect(-3,h+2,5,10,on?'#fff1ae':'#936064');
  rect(-10,h-2,20,3,ink);
  rect(-7,h-4,14,2,brass);
  rect(-3,h-6,6,2,ink);
  rect(-9,h+14,18,2,brass);
  if(on) {
    for(const dir of [-1,1]){
      const reach=10+Math.round(5*Math.sin(time/11));
      rect(dir===1?10:-10-reach,h+7,reach,1,active);
      rect(dir===1?10:-15,h+5,5,1,'#ffcf88');
    }
  }
}

// Distant boat in the first village inlet. Its waterline follows the lake
// layer's parallax, independently of the camera dropping into the cellar.
export function boatReply(c:CanvasRenderingContext2D,camX:number,camY:number,time:number) {
  const x=Math.round(390-camX), y=Math.round(205-camY*.04);
  if(x<-24) return;
  const t=time%180, flash=t<13 || (t>=26 && t<39);
  c.fillStyle='#163942';
  for(let j=0;j<4;j++) c.fillRect(x+j*2,y+j,22-j*4,1);
  c.fillRect(x+12,y-9,1,10);
  c.fillStyle=flash?'#fff7bd':'#cf8657';
  c.fillRect(x+11,y-10,3,3);
  if(flash) {
    c.fillRect(x+8,y-9,9,1);
    c.fillRect(x+12,y-13,1,9);
    for(let k=0;k<4;k++) c.fillRect(x+8+k,y+6+k*2,8-2*k,1);
  }
}
