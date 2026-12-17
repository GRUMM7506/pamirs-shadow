import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

// Painted once into the room cache. Keep horizontal strokes below the brightness
// of the turquoise collision lip. Lamp centres are the only light sources.
export function neonStreet(room: RoomDef) {
  return (c: CanvasRenderingContext2D, lights: SceneGlow[]) => {
    const ink = '#1c142b',
      copper = '#94605d',
      teal = '#407581',
      ember = '#ffb46a',
      rose = '#ff608e';
    function box(x: number, y: number, w: number, h: number, color: string) {
      c.fillStyle = color;
      c.fillRect(Math.round(x), Math.round(y), w, h);
    }
    function light(x: number, y: number, color: string, r: number, a: number) {
      lights.push({ x, y, color, r, a, flicker: 0.05 });
    }
    // A shared termination may carry a pair of lines. Draw its fittings only once.
    const supports = new Set<string>();
    function pole(x:number, y:number) {
      const key = x + ':' + y;
      if (supports.has(key)) return;
      supports.add(key);
      let row = Math.floor(y/TILE)+1;
      const column = Math.floor(x/TILE);
      while(row < room.rows.length && !'#BX'.includes(room.rows[row]![column] ?? '.')) row++;
      const foot = row*TILE;
      box(x-3,y+4,6,foot-y,ink);
      box(x-2,y+5,1,foot-y,'#624159');
      box(x-11,y+5,23,3,ink);
      box(x-10,y+5,21,1,copper);
      for(const d of [-8,0,8]) {
        box(x+d-1,y-1,3,7,ink);
        box(x+d-2,y+1,5,1,teal);
        box(x+d-2,y+3,5,1,teal);
      }
      for(let i=1;i<9;i++) for(const d of [-1,1]) box(x+d*i,y+15-i,1,2,'#563553');
      for(let v=y+24;v<foot-13;v+=31) {
        box(x-4,v,8,3,'#412f49');
        box(x-2,v+1,1,1,copper);
      }
      if(foot-y>50) {
        box(x-7,y+25,11,15,ink);
        box(x-6,y+26,9,12,'#443453');
        for(let j=0;j<3;j++) box(x-5,y+28+j*2,6,1,ink);
        box(x,y+35,2,1,x%3?teal:rose);
      }
      box(x-6,foot-9,12,10,ink);
      box(x-6,foot-8,12,1,'#584059');
      box(x-8,foot-3,16,3,'#392a42');
    }
    function wire(x: number, y: number, end: number, dy: number, sag: number, lamps = false) {
      pole(x,y);
      pole(end,y+dy);
      for (let i = 0; i <= end - x; i++) {
        const u = i / (end - x),
          v = Math.round(y + dy * u + 4 * sag * u * (1 - u));
        box(x + i, v, 1, 2, ink);
        if (lamps && i % 39 === 18) {
          const col = i % 2 ? rose : ember;
          box(x + i - 1, v, 3, 6, ink);
          box(x + i - 3, v + 5, 7, 7, '#6c3246');
          box(x + i - 2, v + 5, 5, 6, col);
          box(x + i, v + 6, 1, 4, '#fff1ae');
          box(x + i - 2, v + 12, 5, 1, copper);
          box(x + i, v + 13, 1, 4, col);
          light(x + i, v + 8, col, 24, 0.32);
        }
      }
    }
    // Pointed arch with a stepped tile border, a pierced fan and paired shutters.
    function arcade(center: number, base: number, width: number, h: number, tone: string) {
      const y = base - h;
      box(center - width - 5, y - 4, width * 2 + 11, h + 4, ink);
      for (let i = -width; i <= width; i++) {
        const d = Math.abs(i),
          top = Math.round(y + 7 + width * (1 - Math.sqrt(1 - (d / width) ** 1.42)) * 0.92);
        box(center + i, y, 1, h, '#382342');
        box(center + i, top - 4, 1, base - top + 4, tone);
        box(center + i, top - 2, 1, base - top + 2, ink);
        box(center + i, top + 3, 1, base - top - 3, '#311f3c');
        if (d % 8 === 1) box(center + i, top - 4, 1, 2, ember);
        if (d < width - 4 && d % 9 > 1) {
          box(center + i, top + 6, 1, base - top - 10, '#69384c');
          box(center + i, top + 6, 1, 6 + ((i * i) % 7), '#b35d50');
        }
      }
      for (let i = -width; i <= width; i += 8) {
        box(center + i - 2, y, 5, 3, tone);
        box(center + i, y - 1, 1, 5, copper);
      }
      for (const s of [-1, 1]) {
        const x = center + (width + 1) * s;
        // The arch can straddle a drop. Ground each jamb separately.
        let foot = base;
        while (foot < room.rows.length*TILE && room.rows[Math.floor(foot/TILE)]?.[Math.floor(x/TILE)] !== '#') foot += TILE;
        box(x - 3, y + width + 4, 7, foot - y - width - 4, ink);
        if (foot > base) {
          box(x - 1, base, 2, foot-base, '#492f48');
          box(x - 5, foot - 6, 11, 6, ink);
          box(x - 4, foot - 5, 9, 1, '#603a51');
        }
        box(x - 1, y + width + 4, 2, h - width - 4, tone);
        for (const v of [y + width + 2, base - 9]) box(x - 4, v, 9, 3, copper);
      }
      box(center - 1, y + 12, 3, h - 12, ink);
      for (let v = y + width + 8; v < base; v += 17) box(center - width, v, 2 * width, 2, ink);
      light(center, y + width, ember, 52, 0.18);
    }
    function mast(x: number, base: number, h: number) {
      // The tower stands behind the playable roof. Its foot must reach the
      // skyline even when the camera looks down into the service yard.
      const top = base-h;
      base = room.rows.length*TILE;
      h = base-top;
      for (let i = 0; i < h; i++) {
        const w = Math.round(1 + Math.pow(i / h, 2) * 17),
          v = base - h + i;
        box(x - w, v, w * 2 + 1, 1, ink);
        box(x - w, v, 1, 1, '#504065');
        if(i>48) {
          box(x+w-1,v,1,1,'#582f53');
          box(x-1,v,1,1,'#433252');
          box(x+2,v,1,1,'#433252');
          if(i%4===0) box(x-1,v,4,1,'#5c486c');
          if(i%32===0) {
            box(x-w-2,v,2*w+5,3,'#3a2646');
            box(x-w-1,v,2*w+3,1,'#72445d');
            box(x+w,v+1,1,1,rose);
          }
        } else if(i%9<3) box(x-w,v,2*w,1,'#8e3c56');
      }
      if (room.id !== 'c_roof' || x !== 46*TILE) {
        for (const d of [13,29,45]) {
          box(x-8,top+d,17,2,ink);
          for(const j of [-7,7]) {
            box(x+j-1,top+d-5,3,8,'#503953');
            box(x+j,top+d-4,1,6,teal);
          }
          for(let t=1;t<7;t++) for(const sign of [-1,1]) box(x+t*sign,top+d+7-t,1,2,'#4b3655');
        }
        box(x-1,top,3,3,rose);
        light(x,top,rose,20,.32);
        return;
      }
      for (const [d, w] of [
        [32, 7],
        [42, 14],
        [51, 10],
      ]) {
        const v = base - h + d;
        box(x - w - 2, v - 2, w * 2 + 4, 9, ink);
        box(x - w, v - 1, w * 2, 1, rose);
        for (let i = -w; i < w; i += 4) box(x + i, v + 2, 2, 3, i % 3 ? teal : ember);
      }
      for(const d of [-1,1]) {
        for(let i=0;i<12;i++) box(x+d*(13-i),base-h+48+i,2,2,'#614765');
        box(x+d*13,base-h+37,1,5,teal);
      }
      box(x-22,base-8,45,8,ink);
      box(x-21,base-7,43,1,'#62405d');
      box(x - 1, base - h, 3, 4, rose);
      light(x, base - h, rose, 35, 0.6);
    }
    function rail(x: number, y: number, w: number) {
      box(x, y, w, 4, ink);
      box(x, y + 1, w, 1, copper);
      for (let i = 3; i < w; i += 12) box(x + i, y + 2, 2, 4, teal);
    }
    const T = TILE;
    switch (room.id) {
      case 'c_metro': {
        // A parked train on the far track; the platform lip stays the brightest line.
        const left = 2 * T, right = 41 * T, roof = 5 * T + 7, bottom = 11 * T;
        box(left + 5, roof - 4, right - left - 10, 4, '#302c43');
        box(left, roof, right - left, bottom - roof, ink);
        box(left + 2, roof + 3, right - left - 4, bottom - roof - 7, '#303242');
        box(left + 4, roof + 4, right - left - 8, 1, '#625266');
        box(left + 2, bottom - 22, right - left - 4, 5, '#4d3b50');
        box(left + 3, bottom - 21, right - left - 6, 1, '#88605e');
        for (let x = left + 11; x < right - 28; x += 55) {
          const door = (x - left - 11) / 55 % 3 === 2;
          box(x - 3, roof + 13, 35, door ? 65 : 37, '#171c2c');
          box(x - 2, roof + 14, 33, 1, '#59606c');
          box(x, roof + 17, 29, 27, '#46616a');
          box(x + 2, roof + 18, 25, 19, '#9b956d');
          box(x + 3, roof + 19, 10, 17, '#b8ac7c');
          box(x + 14, roof + 17, 2, 28, '#293344');
          box(x + 5, roof + 40, 21, 2, '#53636a');
          if (door) {
            box(x + 14, roof + 45, 1, 30, '#625365');
            box(x + 9, roof + 52, 3, 1, copper);
            box(x + 19, roof + 52, 3, 1, copper);
          } else {
            for (let y = bottom - 13; y < bottom - 5; y += 3)
              box(x + 3, y, 23, 1, '#454455');
          }
        }
        // Ceiling cables use no poles across the broken platform or exit shaft.
        for (const y of [35, 42, 48]) {
          box(2 * T, y, 39 * T, 2, ink);
          for (let x = 3 * T; x < 41 * T; x += 72) {
            box(x, y - 2, 3, 7, '#574359');
            box(x + 1, y - 1, 1, 2, teal);
          }
        }
        for (const x of [7, 23, 37]) {
          box(x * T, 59, 25, 4, ink);
          box(x * T + 3, 60, 19, 1, '#a5b8a1');
          light(x * T + 12, 62, '#b8d8b4', 35, .12);
        }
        break;
      }
      case 'c_depot':
        // Wall-mounted brass mail slots; leave both secret pockets and stairs clear.
        for (const [start, count] of [[2 * T, 5], [12 * T, 4]]) {
          box(start - 4, 6 * T - 4, count * 22 + 5, 54, ink);
          box(start - 3, 6 * T - 3, count * 22 + 3, 1, '#66505c');
          for (let col = 0; col < count; col++) for (let row = 0; row < 3; row++) {
            const x = start + col * 22, y = 6 * T + row * 16;
            box(x, y, 19, 14, '#55414a');
            box(x + 1, y + 1, 17, 1, '#94705f');
            box(x + 2, y + 4, 14, 2, '#211c2b');
            box(x + 3, y + 4, 11, 1, '#b29578');
            box(x + 3, y + 9, 6, 2, '#8c8578');
            box(x + 14, y + 9, 2, 2, '#bb8d61');
          }
        }
        box(3 * T, 5 * T + 3, 7 * T, 3, '#3b303e');
        for (let x = 3 * T + 5; x < 10 * T; x += 18) {
          box(x, 5 * T + 6, 2, 8, '#74535a');
          box(x - 2, 5 * T + 12, 6, 1, '#937367');
        }
        break;
      case 'c_underpass':
        // Recessed tiled bays flank the stairs and cloth crossings.
        for (const x of [19, 32, 46]) {
          arcade(x * T, (x === 46 ? 12 : 10) * T, 27, 90, '#45626b');
          for (let y = 4 * T; y < 9 * T; y += 9) for (const side of [-1, 1]) {
            box(x * T + side * 31 - 2, y, 4, 6, '#32444f');
            box(x * T + side * 31 - 1, y + 1, 2, 2, '#688180');
          }
        }
        // Ticket booth below the existing КАССА sign, away from the hidden cache.
        box(44 * T, 9 * T, 7 * T, 3 * T, '#1a1c2b');
        box(44 * T + 3, 9 * T + 2, 7 * T - 6, 2, '#86645f');
        box(44 * T + 5, 9 * T + 5, 7 * T - 10, 30, '#324652');
        for (let x = 44 * T + 12; x < 51 * T - 6; x += 12)
          box(x, 9 * T + 5, 2, 30, '#59686d');
        box(47 * T, 10 * T + 5, 13, 14, ink);
        box(47 * T + 2, 10 * T + 7, 9, 5, '#877e67');
        box(44 * T - 2, 12 * T - 10, 7 * T + 4, 4, '#5b4b52');
        box(44 * T, 12 * T - 9, 7 * T, 1, '#98746a');
        break;
      case 'c_boss':
        // Low-contrast arcades form a continuous civic frontage behind the arena.
        for (const x of [39, 56, 68, 80, 92, 104, 116, 140]) {
          arcade(x * T, 15 * T, 38, 112, '#584050');
          box(x * T - 43, 15 * T - 119, 87, 4, '#39283f');
          for (let d = -36; d <= 36; d += 12) {
            box(x * T + d, 15 * T - 116, 5, 3, '#79505e');
            box(x * T + d + 2, 15 * T - 115, 1, 1, '#b18568');
          }
        }
        // High garlands frame the flight space. Limit glows to a few warm lamps.
        for (const [start, end] of [[51, 86], [101, 137]]) {
          for (let x = start * T; x <= end * T; x += 2) {
            const u = (x - start * T) / ((end - start) * T);
            const y = Math.round(26 + 32 * 4 * u * (1 - u));
            box(x, y, 2, 1, ink);
            if ((x - start * T) % 32 === 16) {
              box(x, y + 1, 1, 4, '#60414e');
              box(x - 2, y + 5, 5, 5, '#aa7366');
              box(x - 1, y + 5, 3, 3, '#e3b787');
            }
          }
          light((start + end) * T / 2, 58, ember, 48, .12);
        }
        // Paper posters keep a muted palette and avoid the two name revelations.
        for (const x of [53, 89, 114, 145]) {
          box(x * T - 2, 10 * T - 2, 23, 33, ink);
          box(x * T, 10 * T, 19, 29, '#807068');
          box(x * T + 2, 10 * T + 2, 15, 5, '#784150');
          for (let y = 11; y < 25; y += 4)
            box(x * T + 3, 10 * T + y, y === 11 ? 7 : 13, 1, '#493643');
          box(x * T + 14, 10 * T + 25, 5, 4, '#3d2c40');
        }
        break;
      case 'c_roof':
        mast(46 * T, 29 * T, 235);
        wire(28 * T, 16 * T, 51 * T, -65, 47, true);
        wire(28 * T, 16 * T, 51 * T, -65, 63);
        wire(55 * T, 16 * T, 75 * T, 64, 37, true);
        wire(59 * T, 17 * T, 78 * T, 44, 27);
        mast(65 * T, 30 * T, 177);
        break;
      case 'c_market':
        for (const i of [13, 18, 23]) arcade(i * T, 13 * T, 34, 129, i === 18 ? teal : copper);
        for (const i of [45, 54]) arcade(i * T, 12 * T, 41, 122, copper);
        wire(5 * T, T, 34 * T, 19, 29, true);
        wire(34 * T, 2 * T, 59 * T, 0, 36, true);
        break;
      case 'c_bazaar':
        for (const i of [4, 10, 27]) arcade(i * T, 11 * T, 38, 108, teal);
        wire(T, 3 * T, 14 * T, -44, 20, true);
        break;
      case 'c_shrine':
        arcade(23 * T, 13 * T, 52, 171, teal);
        for (const r of [30, 36, 39]) {
          c.strokeStyle = r === 36 ? '#6daea0' : '#35606a';
          c.beginPath();
          c.arc(23.5 * T, 10 * T, r, 0, 2 * Math.PI);
          c.stroke();
        }
        break;
      case 'c_teahouse':
        for (const i of [5, 11, 17, 23, 29, 35, 41, 47, 53])
          arcade(i * T, 13 * T, 42, i % 4 === 1 ? 153 : 134, copper);
        wire(5 * T, 2 * T, 31 * T, T, 21, true);
        wire(31 * T, 3 * T, 56 * T, -T, 21, true);
        break;
      case 'c_dispatch_room':
        arcade(11 * T, 12 * T, 60, 145, teal);
        wire(17 * T, T, 36 * T, 33, 21, true);
        wire(36 * T, 3 * T, 58 * T, -21, 37);
        mast(39 * T, 15 * T, 161);
        break;
      case 'c_dispatch_practice':
        for (const x of [12 * T, 15 * T]) {
          box(x - 4, 9 * T, 8, 3 * T, ink);
          box(x - 1, 9 * T, 2, 3 * T, '#62decf');
          box(x - 4, 12 * T - 5, 8, 5, teal);
          light(x, 10 * T, '#35ffce', 44, 0.28);
        }
        box(12 * T, 9 * T, 3 * T, 2, '#62decf');
        for (let x = 16 * T; x < 20 * T; x += 8) box(x, 12 * T - 3, 5, 3, '#459ccd');
        break;
      case 'c_dispatch_yard':
        mast(10 * T, 15 * T, 150);
        wire(16 * T, 2 * T, 35 * T, -13, 27, true);
        wire(30 * T, 4 * T, 53 * T, 12, 25);
        wire(30 * T, 4 * T, 53 * T, 12, 35);
        break;
      case 'c_dispatch_shaft':
      case 'c_dispatch_switch':
        for (const x of room.id === 'c_dispatch_shaft' ? [14, 28, 42, 47] : [14, 32, 42, 47]) {
          const end = (room.id === 'c_dispatch_switch' && x > 30 ? 29 : 15) * T;
          for (const d of [-10, 10]) {
            box(x * T + d, 0, 6, end, ink);
            box(x * T + d + 1, 0, 1, end, teal);
            for (let y = 10; y < end; y += 32) {
              box(x * T + d - 1, y, 8, 3, copper);
              box(x * T + d + 2, y, 2, 2, ember);
            }
          }
        }
        if (room.id === 'c_dispatch_switch') arcade(22 * T, 13 * T, 47, 142, teal);
        break;
      case 'c_dispatch_window':
        arcade(51 * T, 11 * T, 64, 154, teal);
        rail(27 * T, 5 * T, 13 * T);
        for(const u of [27,31,36,40]) {
          box(u*T-1,0,3,5*T,ink);
          box(u*T-3,5*T-3,7,4,copper);
          box(u*T-1,5*T-2,2,2,ink);
        }
        wire(12 * T, T, 29 * T, 43, 28, true);
        wire(40 * T, 3 * T, 55 * T, -17, 30, true);
        break;
      case 'c_last_call':
        mast(34 * T, 32 * T, 390);
        wire(19 * T, 12 * T, 43 * T, -91, 35, true);
        wire(33 * T, 4 * T, 56 * T, T, 37, true);
        arcade(44 * T, 28 * T, 48, 84, copper);
        break;
    }
    // Suspension points connect signs and one-way ledges to their own ceiling.
    for (const e of room.ents ?? []) {
      if (e.type === 'cloth' || e.type === 'neon') {
        const width = Number(e.w)*T;
        const slant = e.kind === 'letter' ? .09 : 0;
        for(const side of [-1,1]) {
          const x = e.x*T+width/2+side*(width/2-4);
          const y = e.y*T - side*Math.round(slant*(width/2-4));
          let row = Math.floor(y/T)-1;
          while(row>0 && room.rows[row]?.[Math.floor(x/T)] !== '#') row--;
          box(x,row*T,1,y-row*T+2,'#201327bf');
          box(x-1,y-2,3,3,copper);
        }
      }
      if (e.type !== 'secret') continue;
      // A loose red thread on the exposed jamb. Never light the prize itself.
      const right = room.rows[e.y][e.x + Number(e.w)] === '.';
      const x = right ? (e.x + Number(e.w)) * T + 2 : e.x * T - 3,
        y = e.y * T;
      if (e.y % 3 === 0) {
        box(x,y-2,2,11,ink);
        box(x-1,y+7,4,2,copper);
        box(x+1,y+9,1,3,'#d7945c');
        continue;
      }
      if(e.y % 3 === 1) {
        for(let i=0;i<5;i++) box(x+(i%2),y+i*3,2,2,i===2?copper:teal);
        continue;
      }
      box(x - 1, y - 2, 3, 14, '#bb3557');
      box(x - 2, y + 6, 5, 2, ember);
      box(x - 1, y + 13, 1, 4, rose);
      box(x + 1, y + 13, 1, 6, rose);
    }
    for (let y = 1; y < room.rows.length; y++) {
      const row = room.rows[y];
      for (let x = 1; x < row.length - 1; x++) {
        if (row[x] !== '=' || (row[x - 1] === '=' && row[x + 1] === '=')) continue;
        const u = x * T + (row[x - 1] === '=' ? T - 4 : 3);
        let top = y - 1;
        while (top > 0 && room.rows[top][x] === '.') top--;
        box(u, top * T + 5, 2, (y - top) * T - 5, '#21182cb0');
        box(u - 1, y * T - 4, 4, 4, copper);
      }
    }
  };
}
