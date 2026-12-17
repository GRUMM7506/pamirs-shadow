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
    function lantern(x: number, y: number, length: number, color = ember) {
      box(x-1, y, 2, length, ink);
      y += length;
      for (let j=0; j<19; j++) {
        const w = j<4 ? j*2+2 : j>14 ? 20-j : 7;
        box(x-w-1,y+j,w*2+3,1,ink);
        box(x-w+1,y+j,w*2-1,1,j<4 || j>14 ? copper : color);
      }
      box(x-2,y+5,4,9,'#ffe1a4');
      for (const a of [-5,4]) box(x+a,y+4,1,11,'#914754');
      box(x,y+18,1,6,copper);
      box(x-1,y+23,3,4,rose);
      light(x,y+10,color,49,0.48);
    }
    function rack(x: number, y: number, cols: number, rows: number) {
      box(x-4,y-4,cols*24+6,rows*15+6,ink);
      for (let i=0;i<cols;i++) for (let j=0;j<rows;j++) {
        const u=x+24*i, v=y+15*j, empty=(i+3*j)%7===3;
        box(u,v,22,13,empty ? '#20182e' : (i+j)%2 ? '#543647' : '#443046');
        box(u,v,22,1,empty ? '#392636' : copper);
        if (empty) continue;
        box(u+5,v+3,12,4,'#bd926b');
        box(u+7,v+4,3+i%5,1,ink);
        box(u+8,v+9,6,2,ink);
        box(u+9,v+9,4,1,'#be7d64');
      }
    }
    function conduit(x: number, top: number, bottom: number) {
      box(x-6,top,13,bottom-top,ink);
      box(x-4,top,9,bottom-top,'#324158');
      box(x-3,top,2,bottom-top,'#526473');
      for(let y=top+7;y<bottom-9;y+=48) {
        box(x-9,y,19,7,ink);
        box(x-8,y+1,17,2,copper);
        box(x-6,y+4,2,1,teal);
        box(x+5,y+4,2,1,teal);
      }
    }
    switch (room.id) {
      case 'c_alley':
        arcade(92,13*T,54,146,copper);
        wire(43,45,443,6,26,true);
        break;
      case 'c_antenna':
        mast(233,14*T,192);
        wire(62,38,403,6,21);
        break;
      case 'c_tower':
        for (const x of [6,34,49]) mast(x*T,11*T,x%2?143:110);
        wire(6*T,68,21*T, -29,18,true);
        wire(21*T,39,34*T,29,15);
        wire(34*T,68,49*T,-29,18,true);
        break;
      case 'c_sewer':
        for (const x of [19,32,45,60]) {
          conduit(x*T,15,11*T);
          lantern(x*T+18,15,45,'#5ac5b0');
        }
        for (const x of [63,85]) conduit(x*T,15,50*T);
        for (let i=0;i<5;i++) lantern((i%2 ? 64 : 84)*T, (10+7*i)*T,28);
        break;
      case 'c_lantern_stair':
      case 'c_lamplighters_yard':
        wire(38,24,439,8,26,true);
        if (room.id === 'c_lantern_stair') {
          arcade(116,16*T,51,156,teal);
          arcade(367,16*T,50,143,copper);
        } else {
          for (let y=13; y<32; y+=4) lantern((y%8===1?14:16)*T, y*T, 9);
        }
        break;
      case 'c_laundry_walkways':
        wire(41,40,433,9,20);
        for (let i=0;i<10;i++) {
          const x=63+i*37, u=(x-41)/392, y=Math.round(40+9*u+80*u*(1-u));
          const dye=['#935262','#526588','#ac775b','#487078'][i%4]!;
          const h=27+i*7%20;
          box(x,y,27,h,ink);
          box(x+1,y+1,25,h-3,dye);
          for (let k=2;k<25;k+=5) box(x+k,y+4,2,h-7,'#291e373d');
          box(x+1,y+h-8,25,2,'#d39a79');
          for (const k of [3,21]) box(x+k,y-3,2,7,copper);
          for (let k=2;k<26;k+=4) box(x+k,y+h-3,1,5,dye);
        }
        for (const x of [8,18]) conduit(x*T,21*T,31*T);
        break;
      case 'c_night_yard':
        arcade(88,11*T,45,112,copper);
        arcade(354,11*T,38,110,teal);
        wire(44,35,419,-6,24,true);
        lantern(378,42,35);
        break;
      case 'c_address_storehouse':
        rack(145,86,8,6);
        rack(31,218,10,8);
        rack(33,403,4,5);
        rack(311,368,6,7);
        lantern(177,188,66);
        lantern(292,188,142);
        break;
      case 'c_rating_scan':
        for (const x of [6,21,34,53]) arcade(x*T,11*T,55,135,teal);
        rack(423,108,7,4);
        lantern(493,20,43);
        break;
      case 'c_rating_ramp':
        for (const x of [38,53]) conduit(x*T,15,28*T);
        for (const x of [7,22,39,50,71,78]) lantern(x*T,18*T,32,x===71?ember:'#59c3c6');
        rack(1041,367,8,5);
        break;
      case 'c_service_bridge':
        for(const x of [23,37,46,60,81]) mast(x*T,11*T,142);
        for(const [a,b] of [[23,37],[37,46],[46,60],[60,81]])
          wire(a*T,39,b*T,0,39,true);
        lantern(81*T,40,42);
        for(const x of [14,20]) conduit(x*T,12*T,33*T);
        break;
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
        // A recessed office between two masonry piers. The desk sits indoors.
        box(7*T, 4*T, 9*T, 8*T, '#211829');
        for (let u = 0; u < 4; u++) {
          const x = 7*T + 6 + u*34;
          box(x, 5*T, 30, 60, '#563443');
          box(x+2, 5*T+2, 26, 55, '#382639');
          for (let j = 0; j < 3; j++) {
            box(x+3, 5*T+3+j*17, 24, 14, u === 2 ? '#875053' : '#683e4c');
            box(x+14, 5*T+3+j*17, 2, 14, '#402738');
            box(x+4, 5*T+3+j*17, 22, 1, copper);
          }
        }
        for (const x of [7*T,16*T-6]) {
          box(x, 4*T, 6, 8*T, ink);
          box(x+1, 4*T, 2, 8*T, copper);
          for (const y of [76,136,181]) box(x-1,y,8,4,'#634250');
        }
        box(7*T-4, 4*T-4, 9*T+8, 14, ink);
        box(7*T-4, 4*T-3, 9*T+8, 2, copper);
        for (let k=0;k<18;k++) box(7*T+k*8, 4*T, 6, 6, '#523143');
        box(7*T+5, 139, 134, 4, '#986058');
        box(7*T+6, 144, 132, 45, '#382334');
        for(let i=0;i<12;i++) box(7*T+8+i*11,145,2,43,'#482b38');
        box(205, 141, 28, 38, ink);
        for(let k=0;k<5;k++) {
          box(207,143+k*7,24,5,'#594154');
          box(215,144+k*7,7,2,'#b58860');
        }
        box(143, 74, 1, 25, ink);
        box(137, 97, 13, 4, '#a96a50');
        box(139, 101, 9, 2, '#ffda8a');
        light(144,104,ember,64,0.52);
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
        // Independent line box on the far side of the cradle.
        box(49*T, 0, 6*T, 11*T, ink);
        for (let k=0;k<6;k++) {
          box(49*T+2+k*T, 0, 13, 11*T, '#30253e');
          box(49*T+3+k*T, 0, 1, 11*T, '#44324a');
        }
        for(const v of [45,87,153]) {
          box(49*T,v,6*T,6,ink);
          box(49*T,v,6*T,1,'#775064');
          for(let u=0;u<6;u++) box(49*T+6+u*T,v+2,2,2,teal);
        }
        for(const x of [821,833,843]) {
          box(x,0,4,116,ink);
          box(x+1,0,1,116,copper);
        }
        box(788,92,69,9,ink);
        box(791,94,62,2,teal);
        box(797,100,46,2,'#88decb');
        light(820,106,'#78dac6',45,0.49);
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
