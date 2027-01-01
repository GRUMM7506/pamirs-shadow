import { fallsLayout } from '../world/falls-layout';
import { DEV_BRIDGE } from '../world/expedition-dev-bridge';
import { TILE, VIEW_H } from '../config';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';
import { paintVarzobLiftRails,paintVarzobSpanSupport,varzobRoadDock } from './varzob-route-readability';

/** Hand-painted roadside scenery, baked behind the actors and collision tiles. */
export function varzobStreet(room: RoomDef) {
  return (ctx: CanvasRenderingContext2D, lights: SceneGlow[]): void => {
    const T = TILE, ink = '#202332';
    function box(x: number, y: number, w: number, h: number, color: string): void {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    }
    function glow(x: number, y: number, color: string, r = 30, a = .22): void {
      lights.push({ x, y, color, r, a, flicker: .04 });
    }
    function lamp(x: number, y: number): void {
      box(x, y, 1, 9, '#3d3944');
      box(x - 4, y + 8, 9, 2, ink);
      box(x - 3, y + 10, 7, 9, '#a48760');
      box(x - 1, y + 11, 2, 6, '#edc58a');
      box(x - 4, y + 19, 9, 2, ink);
      glow(x, y + 14, '#e5b87a');
    }
    function gauge(x: number, top: number, bottom: number): void {
      box(x - 2, top, 6, bottom - top, ink);
      box(x, top, 3, bottom - top, '#aa9b7c');
      for (let y = top + 3, n = 0; y < bottom - 2; y += 6, n++) {
        box(x, y, n % 3 ? 2 : 4, 1, '#393c49');
        if (n % 3 === 0) box(x - 5, y, 2, 2, '#7f8071');
      }
    }
    function cable(x: number, y: number, end: number, dy: number, sag: number): void {
      for (let xx = x; xx <= end; xx++) {
        const u = (xx - x) / (end - x);
        box(xx, y + dy * u + 4 * sag * u * (1 - u), 1, 1, '#53505b');
      }
    }
    function water(left: number, top: number, width: number, depth: number): void {
      // Broken, subdued streaks sit in empty space below the dry bank, never on treads.
      for (let i = 0; i < width; i += 5) {
        const x = left + i, y = top + (i * 7 % Math.max(1, depth));
        const tile = room.rows[Math.floor(y / T)]?.[Math.floor(x / T)];
        if (tile !== '.' && tile !== '~') continue;
        box(x, y, 3 + i % 7, 1, i % 3 ? '#3c6775' : '#739495');
        if (i % 4 === 0) box(x + 2, y - 2, 2, 1, '#8aa4a0');
      }
    }
    function cascade(cx: number, half: number, bottom: number): void {
      ctx.save();
      for (let i = -half; i < half; i += 2) {
        const edge = Math.abs(i) / half;
        const x = cx + i, seed = (i + half) * 157;
        ctx.globalAlpha = (.78 - edge * edge * .65);
        box(x, 0, 2, bottom, seed % 5 ? '#367993' : '#549aab');
      }
      ctx.restore();
    }
    const falls = fallsLayout[room.id];
    if (falls) for (const [center, width] of falls.streams)
      cascade(center * T, width * T / 2, falls.surface * T);
    // Anchor each upright to the next deck or the rock ceiling.
    for (const [row, line] of room.rows.entries()) {
      for (const deck of line.matchAll(/=+/g)) {
        const left = deck.index! * T, right = left + deck[0].length * T;
        const y = row * T;
        if(paintVarzobSpanSupport(room,row,deck.index!,deck.index!+deck[0].length-1,box))continue;
        for (const side of [1, -1]) {
          const x = side > 0 ? left + 10 : right - 12;
          let anchor = row - 1;
          while (anchor > 0 && !'#='.includes(room.rows[anchor][Math.floor(x / T)])) anchor--;
          const top = anchor * T;
          box(x, top, 3, y - top + 26, '#292936');
          box(x, top, 1, y - top + 26, '#68605a');
          for (let i = 0; i < 18; i++) box(x + side * i, y + 24 - i, 2, 3, '#493d39');
          box(x - 2, y + 17, 7, 5, '#34343c');
          box(x, y + 18, 2, 2, '#9c8267');
        }
      }
    }
    paintVarzobLiftRails(room,box);
    switch (room.id) {
      case 'v_foot': {
        // A squat, round-nosed regional bus, parked on the actual boarding floor.
        const x = 21 * T, floor = 11 * T, y = floor - 67;
        box(x + 7, y + 6, 176, 52, ink);
        box(x + 13, y, 158, 6, '#6d6856');
        box(x + 6, y + 8, 179, 43, '#ab945d');
        box(x + 3, y + 19, 184, 29, '#b8a36c');
        box(x + 7, y + 45, 177, 14, '#70664d');
        box(x + 9, y + 42, 175, 3, '#78523e');
        for (let i = 0; i < 6; i++) {
          box(x + 15 + i * 23, y + 10, 20, 25, '#3a4651');
          box(x + 17 + i * 23, y + 12, 16, 17, i % 2 ? '#576d73' : '#627779');
          box(x + 18 + i * 23, y + 13, 2, 13, '#80908a');
          box(x + 16 + i * 23, y + 30, 18, 3, '#333c49');
        }
        box(x + 155, y + 10, 23, 25, '#303d49');
        box(x + 158, y + 12, 17, 20, '#6d8587');
        box(x + 169, y + 14, 2, 16, '#94a19a');
        box(x + 180, y + 24, 9, 2, '#4f4b47');
        box(x + 187, y + 20, 3, 8, '#333743');
        for (const wheel of [36, 145]) {
          box(x + wheel - 11, floor - 23, 23, 17, '#3f3a3e');
          box(x + wheel - 9, floor - 20, 19, 19, '#191f2a');
          box(x + wheel - 5, floor - 17, 11, 12, '#69716c');
          box(x + wheel - 2, floor - 14, 5, 5, '#303c46');
        }
        box(x + 10, y + 48, 15, 3, '#b9ad82');
        box(x + 171, y + 47, 10, 4, '#d1c397');
        box(x + 2, y + 56, 183, 3, '#464b4b');
        // Pixel route plate 04, distinct from game text and collectibles.
        box(x + 70, y + 2, 24, 7, '#292c35');
        box(x + 74, y + 3, 5, 5, '#d9ca93');
        box(x + 75, y + 4, 3, 3, '#292c35');
        box(x + 84, y + 3, 1, 3, '#d9ca93');
        box(x + 88, y + 3, 1, 5, '#d9ca93');
        box(x + 84, y + 5, 5, 1, '#d9ca93');
        // Ticket window below the street: solid plaster base, no door-shaped recess.
        const bx = 21 * T, by = 29 * T - 72;
        box(bx, by, 119, 72, '#343440');
        box(bx + 5, by + 5, 109, 3, '#71635a');
        box(bx + 17, by + 20, 68, 25, '#242d3a');
        box(bx + 20, by + 23, 62, 18, '#577073');
        for (let i = 0; i < 5; i++) box(bx + 27 + i * 11, by + 23, 1, 19, '#343f4a');
        box(bx + 46, by + 35, 14, 9, '#202a36');
        box(bx + 18, by + 45, 67, 2, '#756658');
        box(bx + 24, by + 10, 54, 6, '#685b50');
        for (let i = 0; i < 5; i++) box(bx + 29 + i * 9, by + 12, 4, 2, '#ac9876');
        lamp(bx + 101, by + 9);
        break;
      }
      case 'v_road_canopies':
        for (const [left, right] of [[0, 6], [14, 19], [27, 32], [40, 45], [53, 59]]) {
          const x = left * T + 3, w = (right - left + 1) * T - 6, y = 11 * T - 55;
          for (const px of [x + 6, x + w - 9]) {
            box(px, y, 4, 55, '#443b40');
            box(px + 1, y, 1, 55, '#90725b');
          }
          for (let i = 0; i < w; i++) {
            const rise = Math.floor(Math.min(i, w - i) / 4);
            const stripe = Math.floor(i / 9) % 2;
            box(x + i, y - rise, 1, rise + 5, stripe ? '#8d4742' : '#bd8556');
            box(x + i, y - rise, 1, 2, '#d6a565');
            box(x + i, y + 4, 1, 2 + i % 9, stripe ? '#68373b' : '#995e43');
          }
          box(x, y + 2, w, 2, '#473739');
          lamp(x + Math.floor(w / 2), y + 5);
        }
        break;
      case 'v_road_transfer': {
        const x = 7 * T, bottom = 31 * T;
        for (const side of [-1, 1]) {
          box(x + side * 13, 28, 4, bottom - 28, '#343e4b');
          box(x + side * 13 + 1, 28, 1, bottom - 28, '#6b7376');
        }
        for (let y = 36; y < bottom - 16; y += 25) {
          for (let k = 0; k < 25; k++) box(x - 10 + k, y + k, 1, 1, '#454f59');
        }
        box(x - 22, 27, 48, 8, '#454b53');
        for (const cx of [x - 10, x + 15]) {
          box(cx - 6, 20, 13, 13, ink);
          box(cx - 4, 22, 9, 9, '#8b795d');
          box(cx - 1, 24, 3, 5, '#37424c');
        }
        cable(x + 15, 24, 54 * T, 30, 12);
        if(!varzobRoadDock(room))for(const cx of [10*T+5,14*T-5])box(cx,34,1,25*T-34,'#444c58');
        lamp(52 * T, 5 * T);
        break;
      }
      case 'v_river':
        water(17 * T, 12 * T, 21 * T, 3 * T);
        water(64 * T, 48 * T - 24, 18 * T, 20);
        gauge(53 * T, 39 * T, 48 * T);
        gauge(15 * T, 7 * T, 11 * T);
        break;
      case 'v_camp': {
        const floor = 30 * T, x = 13 * T;
        for (const dx of [-9, -3, 3, 9]) box(x + dx, floor - 3 - Math.abs(dx) % 4, 5, 3, '#7d7666');
        box(x - 7, floor - 7, 15, 3, '#694d40');
        box(x - 4, floor - 13, 9, 8, '#b17045');
        box(x - 2, floor - 19, 4, 12, '#dfa765');
        box(x, floor - 14, 2, 8, '#f4d198');
        glow(x, floor - 11, '#efab61', 64, .38);
        for (let i = 0; i < 6; i++) box(x + i % 3 * 2, floor - 28 - i * 7, 2, 2, '#55535a');
        // Nets and rod are beside the fisherman at (20,29), away from the stair.
        const nx = 23 * T;
        box(nx, floor - 38, 2, 38, '#655c50');
        for (let i = 0; i < 24; i++) box(nx + i, floor - 38 - i, 1, 2, '#746b58');
        box(nx + 23, floor - 60, 1, 45, '#53616a');
        for (let yy = 0; yy < 21; yy += 4) for (let xx = 0; xx < 26; xx += 4) box(nx + xx, floor - 24 + yy + xx % 3, 2, 1, '#55606a');
        box(24 * T, floor - 12, 12, 12, '#424b52');
        box(24 * T + 2, floor - 14, 8, 2, '#7c7d6c');
        break;
      }
      case 'v_gorge':
        gauge(3 * T, 35 * T, 45 * T);
        cable(20 * T, 33 * T, 26 * T, 8 * T, 2);
        for (let i = 0; i < 7; i++) {
          const x = (2 + i * 3) * T, y = (14 + i * 4) * T;
          box(x, y, 9, 2, '#4f5559');
          box(x + 4, y + 2, 2, 5, '#3c444e');
        }
        break;
      case 'v_bridge': {
        const floor = DEV_BRIDGE.deck * T;
        // Medieval masonry at the collars, a timber-and-iron span above the
        // ravine. The braces terminate in the actual load-bearing stone piers.
        for (const [left, right] of [[63,73], [75,90], [93,113], [116,123]]) {
          const x = left * T, width = (right - left) * T;
          for (let j = 0; j < width; j++) {
            const f = j / width, sag = Math.round(4 * f * (1 - f) * 26);
            box(x + j, floor + 15 + sag * .48, 1, 10, '#3b3238');
            box(x + j, floor + 15 + sag * .48, 1, 2, '#706151');
            if (j % 16 === 0) box(x + j + 1, floor + 18 + sag * .48, 1, 5, '#97917d');
            if (j % 12 === 3) box(x + j, floor + 26, 2, Math.max(1, sag - 3), '#454348');
          }
          cable(x, floor + 30, x + width, 0, 30);
        }
        for (const tx of [DEV_BRIDGE.westGrille, DEV_BRIDGE.eastGrille]) {
          const x = tx * T + T / 2;
          for (const dx of [-13, 11]) {
            box(x + dx, floor - 105, 4, 105, '#3a3741');
            box(x + dx, floor - 103, 1, 101, '#77736f');
            box(x + dx - 2, floor - 12, 8, 12, '#615454');
            box(x + dx - 1, floor - 10, 2, 2, '#baa084');
          }
          box(x - 19, floor - 103, 38, 6, '#5a4d51');
          for (const y of [23, 45, 76]) {
            box(x - 13, floor - y, 5, 2, '#9e8873');
            box(x + 11, floor - y, 5, 2, '#9e8873');
          }
        }
        // A flush ribbed iron strip is a commitment cue, not a damage tile.
        const mark = DEV_BRIDGE.wakeRight * T;
        box(mark - 12, floor - 5, 24, 5, '#453e43');
        for (let j = -10; j < 11; j += 4) box(mark + j, floor - 5, 2, 3, '#ba8c59');
        const lampX = 117 * T - 4;
        box(lampX + 6, floor - 30, 3, 30, '#6e5549');
        box(lampX, floor - 30, 9, 2, '#716052');
        lamp(lampX, floor - 28);
        // No glow in the concealed stone niche.
        const px = 141 * T, py = 27 * T;
        box(px, py, 5 * T, 2 * T, '#29272e');
        for (let row = 0; row < 5; row++) {
          for (let col = 0; col < 8; col++) {
            const x = px + 9 * col + (row % 2) * 4, y = py + 6 * row + 1;
            box(x, y, 7, 4, (row + col * 5) % 6 < 2 ? '#413941' : '#343138');
            box(x, y, 7, 1, '#48404a');
          }
        }
        box(px, py, 5 * T, 2, '#201e27');
        break;
      }
      case 'v_eagle': {
        if(room.footprint?.join('/')!=='111/100/100')break;
        // The ladder leans into its actual stone rib. The single low lamp
        // marks the safe pause, not the hidden east recess.
        for(const [lo,hi,f] of [[12,18,43],[11,17,40],[13,19,37],[11,17,34],[12,18,31],[10,21,28],[14,23,10]]){
          const p=lo*T+4,y=f*T;
          box(p,y+4,(hi-lo+1)*T-8,3,'#534638');
          for(let i=0;i<17;i++){
            box(p+i,y+19-i,2,3,'#494049');
            if(i%3)box(p+i,y+19-i,1,1,'#82715f');
          }
        }
        lamp(36*T+8,10*T-27);
        const floor=10*T,nest=71*T;
        for(let i=0;i<54;i++){
          const dx=((i*17)%69)-34,edge=Math.abs(dx)/34;
          const y=floor-3-Math.round((1-edge*edge)*11)-((i*13)%6);
          box(nest+dx,y,3+(i%9),1,i%3?'#775e43':'#9d8259');
          if(i%7===0)box(nest+dx-2,y-1,4,1,'#504638');
        }
        for(const off of [-24,22])box(nest+off,floor-3,8,3,'#5b514e');
        // Dark veins behind the fake wall, no trim, hint or source of light.
        for(let y=8*T;y<10*T;y+=5)for(let x=82*T;x<88*T;x+=11){
          box(x+(y%4),y,8,4,(x+y)%3?'#333039':'#423a3e');
          box(x+1,y,6,1,'#51474a');
        }
        break;
      }
      case 'v_top': {
        // Close, fractured walls and a far silhouette make the roost
        // legible without replacing the real terrain or the live bird.
        const bank = 45*T;
        for (const [tx, top, w] of [[31,37,13], [58,37,10]]) {
          const x=tx*T;
          for (let yy=top*T; yy<bank; yy++) {
            const wobble=(yy*13%7)-3;
            box(x-w+wobble,yy,w*2,1,yy%11?'#34323d':'#3d3943');
            if (yy%17<3) box(x-w+2,yy,w,1,'#5a5159');
          }
        }
        const ledge=55*T+8;
        box(ledge-11,bank-3,22,3,'#72645b');
        box(ledge-7,bank-5,14,2,'#8b776b');
        // Narrow, weathered fir braces visually seat the return treads
        // into the exposed right rock wall.
        for (const [y,end] of [[14,24],[20,24],[26,24],[32,24],[38,24],[44,22]]) {
          for (let n=0;n<22;n++) {
            const x=end*T-n, yy=y*T+3+Math.floor(n*.46);
            box(x,yy,2,3,'#45424b');
            if (n%3) box(x,yy,2,1,'#74665c');
          }
        }
        const cx=52*T, cy=59*T;
        box(cx,cy,6*T,2*T,'#25242a');
        for (let r=0;r<4;r++) for (let c=0;c<9;c++) {
          const x=cx+10*c+r%2*2, y=cy+8*r+(c*r%3);
          box(x,y,8,5,(c+r)%3?'#332f37':'#3f3840');
          box(x+1,y,5,1,'#464047');
        }
        break;
      }
      case 'v_upper_beacon': {
        const floor = 28*T, bx=67*T+8;
        // The open vertical ladder has bronze guide bars sunk in the
        // wet east face; the shaft's centre remains visibly free.
        const sx = 51*T;
        for (let y=38*T; y<64*T; y++) {
          box(sx,y,4,1,'#4c464e');
          box(sx+2,y,1,1,'#70666a');
          if (y%48<4) box(sx-9,y,15,1,'#886b4e');
        }
        // A slit in the windbreak frames the real lantern. Bolts and
        // copper conduits visibly run into the stone terrace, not the sky.
        for (const side of [-1,1]) {
          const px=bx+side*36;
          for (let yy=0;yy<73;yy++) {
            const dx=Math.floor((yy*19%9)/3);
            box(px-5+dx,floor-73+yy,13-dx,1, yy%9?'#44424a':'#5e5354');
            if (yy%14<3) box(px-7,floor-73+yy,17,1,'#51494e');
          }
          box(px-7,floor-13,17,4,'#6f5f58');
          box(px-4,floor-12,3,2,'#ac8966');
          for (let j=0;j<26;j++) {
            const x=px-j*side, y=floor-64-Math.floor(j*.28);
            box(x,y,1,5,'#746154');
            box(x,y,1,1,'#a38263');
          }
        }
        box(bx-13,floor-74,26,4,'#665957');
        box(bx-10,floor-74,20,1,'#967959');
        // Railing consists of segmented posts seated in the ledge. The
        // space in front of the controls stays visually open.
        for (const [lo,hi] of [[60,63],[71,77]]) {
          for (let i=lo;i<=hi;i+=3) {
            box(i*T-1,floor-21,3,22,'#544e51');
            box(i*T,floor-21,1,20,'#82736e');
          }
          box(lo*T-2,floor-20,(hi-lo)*T+5,3,'#736359');
          box(lo*T-1,floor-20,(hi-lo)*T+2,1,'#a18a76');
        }
        // The two small approach landings are held by tensioning eyes
        // on the stone step. No visual stairs imply a third route.
        for (const [tx,ty,dir,n] of [[46,34,1,29],[53,31,1,31],[79,25,-1,28]]) {
          for (let j=0;j<n;j++) {
            const x = tx*T + j*dir, y=ty*T+4+Math.floor(j*.33);
            box(x,y,2,3,'#494651');
            if (j%4) box(x,y,2,1,'#7f7167');
          }
        }
        const cx = 73*T, cy = 21*T;
        box(cx,cy,5*T,2*T,'#28262d');
        for (let r=0;r<4;r++) for (let c=0;c<7;c++) {
          const x=cx+11*c+r%2, y=cy+8*r+1+(r*c%3);
          box(x,y,9,5,(r+c)%4?'#332e37':'#453a40');
          box(x+1,y,6,1,'#4a4144');
        }
        break;
      }
      case 'v_upper_channel': {
        // Fixed guides are set into the wet faces the Courier can grab.
        // Brass at the reachable ends reads differently from natural rims.
        for (const [x0,start,end,side] of [[71,21,30,1], [79,17,27,-1]]) {
          const x = x0*T+(side<0?-6:0);
          for (let i=start*T; i<end*T; i++) {
            box(x, i, 8, 1, i%7 ? '#444953' : '#58606a');
            box(x+(side<0?1:6), i, 1, 1, '#787477');
            if (i%26<5) box(x-2, i, 11, 1, '#886743');
            if (i%26===2) box(x+side*2+3, i, 2, 1, '#c39b64');
          }
        }
        const braces = [[78,24,-1,26],[67,18,1,25],[71,30,1,18],[84,22,1,21],[85,19,1,13]];
        for (const [tx,ty,dir,len] of braces) {
          for (let j=0; j<len; j++) {
            const x=tx*T+j*dir, y=ty*T+2+Math.floor(j*.42);
            box(x,y,2,3,'#46434a');
            if (j%3) box(x,y,2,1,'#6a615a');
          }
        }
        // Dormant spillway: an empty groove cut into the wall, not a
        // painted stream, switch, or readable entrance to the old mill.
        for (let x=T; x<46*T; x++) {
          const y = 151+Math.round(Math.sin(x*.015)*10)+Math.floor(x/220)*4;
          box(x, y, 1, 6, '#3d4148');
          if (x%9!==0) box(x, y+1, 1, 1, '#59606a');
          if (x%47===4) box(x, y-3, 3, 8, '#806949');
        }
        const crystal = 48*T+8, floor = 12*T;
        box(crystal-13,floor-5,26,5,'#45444d');
        box(crystal-14,floor-6,28,2,'#79705e');
        box(crystal-8,floor-3,16,2,'#665644');
        const px=14*T, py=5*T;
        box(px,py,6*T,2*T,'#24232a');
        for (let r=0;r<4;r++) for (let c=0;c<8;c++) {
          const sx=px+c*12+r%2*2, sy=py+r*8+1+(r*c%3);
          box(sx,sy,10,5,c%3?'#322d35':'#3e363e');
          box(sx+1,sy,6,1,'#484148');
        }
        break;
      }
      case 'v_spring': {
        const floor = 28*T, left = 28*T, right = 41*T;
        for (const [tx, dir] of [[42, 1], [48, -1]]) {
          const x=tx*T;
          box(x-2, T-2, 4, T+6, '#53464b');
          box(x-4, T, 8, 3, '#947759');
          for (let n=0;n<12;n++) box(x+n*dir,2*T+7-Math.round(n*.38),2,3,'#63574f');
        }
        // A stepped mineral apron, supported by the basin floor; no water
        // artwork escapes onto the dry approach on either side.
        for (let i=0; i<13; i++) {
          const x = left+i*T;
          box(x, floor+T-8+(i*13%4), T, 8, i%3 ? '#526a66' : '#667468');
          box(x+2+(i*5%6), floor+T-11, 8, 1, '#899080');
        }
        for (const side of [-1,1]) {
          const lip = side < 0 ? left-15 : right;
          box(lip, floor-4, 15, 5, '#767666');
          box(lip+3, floor-6, 10, 2, '#aaa08a');
        }
        // The spring gathers in a small stone runnel. Copper joins and a
        // recessed channel connect the wet mineral line to the basin rim.
        for (let i=0; i<99; i++) {
          const x = right-38+i*.38, y = floor-94+i;
          box(x-4, y, 11, 1, '#353d45');
          box(x, y, 3, 1, i%6<3 ? '#46717a' : '#639198');
          box(x+5, y, 1, 1, '#815e48');
        }
        // Narrow ribs attach the upper stone treads to the room rather
        // than making gray planks appear to float behind the steam.
        ctx.save();
        ctx.globalAlpha = .57;
        for (const [from,to,top,bottom] of [[34,41,16,28], [61,47,4,28]]) {
          for (let yy=top*T; yy<bottom*T; yy++) {
            const u = (yy-top*T)/((bottom-top)*T);
            const bend = Math.round(3*Math.sin(yy*.055)+2*Math.sin(yy*.17));
            const x = (from+(to-from)*u)*T+bend;
            const w = 13+(yy*23%7);
            box(x-7, yy, w, 1, yy%5 ? '#282d38' : '#333945');
            if (yy%11<4) box(x-5+(yy%4), yy, 5+(yy%5), 1, '#434752');
            if (yy%19<3) box(x+Math.floor(w*.55), yy, 5, 1, '#202632');
          }
        }
        ctx.restore();
        for (let n=0;n<23;n++) {
          const x = 14*T-9+n, y = 25*T+9-Math.round(n*.42);
          box(x,y,2,3,'#4e4948');
          if (n%3) box(x,y,2,1,'#6e6256');
        }
        // Chashma's warm dry bench and a jug set low against the rock.
        const bench = 22*T;
        box(bench-21, floor-12, 48, 5, '#7d624d');
        box(bench-17, floor-7, 6, 7, '#49404a');
        box(bench+16, floor-7, 6, 7, '#49404a');
        box(bench-20, floor-12, 44, 2, '#a17d59');
        box(bench-27, floor-14, 11, 14, '#50404a');
        box(bench-25, floor-18, 7, 3, '#94735a');
        box(bench-24, floor-11, 6, 2, '#a58263');
        // Mineral deposits frame, but do not overpaint, the real fresco.
        const f = 50*T+8;
        for (let y=0; y<56; y++) {
          const span = 24+Math.min(15,y*.9);
          box(f-span, floor-56+y, span*2, 1, '#3d3d47');
          box(f-span, floor-56+y, 2, 1, '#5e595c');
          box(f+span-2, floor-56+y, 2, 1, '#5e595c');
        }
        // Real opaque masonry backs the hidden purse; no lights mark it.
        const sx = 8*T, sy = 22*T;
        box(sx, sy, 6*T, 2*T, '#27252b');
        for (let r=0;r<4;r++) for (let c=0;c<8;c++) {
          const bx = sx+c*12+r%2*3, by = sy+r*8+1+((r*11+c*13)%3);
          const w = 9+(r+c*3)%3, h = 4+(r*5+c)%3;
          box(bx,by,w,h,(r+c)%4 ? '#302d35' : '#373139');
          box(bx+1,by,Math.max(3,w-4),1,'#3c363b');
          if ((r+c)%3===0) box(bx+3,by+h-2,4,1,'#27252b');
        }
        break;
      }
      case 'v_pass': {
        if(room.rows[0]?.[44]==='.'){
          // Brown head frame and diagonal iron struts align with real tread ends.
          for(const [l,r,f] of [[39,46,8],[43,49,5],[41,46,2]]){
            for(const [tx,dir] of [[l,1],[r+1,-1]]){
              const x=tx*T+dir*3;
              for(let j=0;j<9;j++)box(x+j*dir,f*T+2+j,2,2,'#665448');
              box(x-2,f*T+2,5,3,'#8a7361');
            }
          }
          box(43*T-5,T,5,35,'#59534e');
          box(47*T,T,5,35,'#59534e');
          box(43*T-4,T+3,1,27,'#9b7959');
          box(47*T+1,T+3,1,27,'#9b7959');
        }
        // An empty lantern post rests in the left landing stones. It is a
        // landmark, not the higher beacon or an interactable on the Pass.
        const x = 8*T, floor = 11*T;
        box(x-5, floor-12, 18, 12, '#414450');
        box(x-6, floor-13, 20, 2, '#746f64');
        box(x, floor-51, 6, 41, '#484450');
        box(x+1, floor-50, 2, 39, '#77716c');
        box(x-10, floor-52, 27, 5, '#554a46');
        box(x-9, floor-51, 25, 2, '#8f795f');
        box(x+12, floor-47, 2, 10, '#737077');
        box(x+8, floor-39, 10, 13, '#3b3a43');
        box(x+9, floor-38, 8, 2, '#726357');
        box(x+10, floor-36, 5, 8, '#212629');
        box(x+8, floor-27, 10, 2, '#645954');
        box(x-3, floor-15, 12, 3, '#614f45');
        water(21*T, 12*T-3, 10*T, 12);
        // A diagonal iron brace seats the first zigzag into the left rock rib.
        for (let j=0; j<52; j++) {
          box(66*T+j, 29*T-2-j*.45, 1, 4, '#52565d');
          box(66*T+j, 29*T-2-j*.45, 1, 1, '#8a8174');
        }
        box(67*T-7, 29*T-8, 14, 5, '#43454e');
        box(67*T+2, 29*T-7, 2, 2, '#b2a18c');
        // The letter lies in a blind stone recess, behind the opaque fake layer.
        const px = 84*T, py = 26*T;
        box(px, py, 4*T, 2*T, '#2f2b31');
        for (let row=0; row<5; row++) for (let col=0; col<6; col++) {
          const bx = px + col*10 + row%2*3, by = py+row*6+1;
          box(bx, by, 7, 4, (col+row)%3 ? '#39343b' : '#483e42');
          box(bx, by, 7, 1, '#55474b');
        }
        box(px, py, 4*T, 2, '#23222a');
        break;
      }
      case 'v_ledge': {
        // The old watch bracket is socketed into the west buttress. The
        // hanging plumb line and scraped rock tell the story without a switch.
        const floor = 28 * T, x = 6 * T + 4;
        if(room.rows[17]?.[14]==='.')for(let y=18*T+7;y<25*T-1;y+=10){
          box(11*T-1,y,7,3,'#544d4b');box(11*T+2,y+1,3,1,'#b0976e');
          box(19*T-3,y+3,5,1,'#5d5755');
        }
        box(x - 9, floor - 50, 18, 50, '#373944');
        box(x - 7, floor - 48, 2, 46, '#6f6a65');
        for (const y of [floor - 44, floor - 16]) {
          box(x - 13, y, 27, 4, '#5a5251');
          box(x - 11, y + 1, 2, 2, '#b1a185');
          box(x + 10, y + 1, 2, 2, '#b1a185');
        }
        box(x, floor - 46, 35, 4, '#555663');
        for (let j = 0; j < 19; j++) box(x + 7 + j, floor - 25 - j, 2, 3, '#686265');
        box(x + 32, floor - 41, 2, 24, '#756e67');
        box(x + 29, floor - 20, 8, 6, '#9e8f79');
        for (const y of [0, 3, 5]) box(x - 18, floor - y - 1, 11 - y, 1, '#777576');
        water(65 * T, 47 * T - 18, 4 * T, 22);
        // The roost rope ends at the bat’s own perch, with its other
        // end wedged into the east wall. It is not an interactive anchor.
        const roost = 80 * T + 6;
        cable(roost, 29 * T - 1, 89 * T + 1, -40, 7);
        box(roost - 2, 29 * T - 4, 5, 3, '#5e575d');
        box(89 * T - 7, 29 * T - 45, 8, 9, '#4e4448');
        box(89 * T - 6, 29 * T - 44, 2, 2, '#a18d76');
        // A blind masonry recess, not a window to the sky. Paint strictly
        // behind the fake tiles so the route has no visible clue from outside.
        const recessX = 78 * T, recessY = 44 * T;
        box(recessX, recessY, 5 * T, 2 * T, '#292731');
        for (let row = 0; row < 5; row++) {
          for (let col = 0; col < 8; col++) {
            const x = recessX + 9 * col + (row % 2) * 4;
            const y = recessY + 6 * row + 1;
            box(x, y, 7, 4, (col * 7 + row * 11) % 6 < 2 ? '#413a42' : '#35313a');
            box(x, y, 7, 1, '#47404a');
          }
        }
        box(recessX, recessY, 5 * T, 2, '#1c1b22');
        box(recessX + 5 * T - 5, recessY, 5, 2 * T, '#23222b');
        const post = 85 * T, base = 12 * T;
        box(post + 8, base - 34, 4, 34, '#503e3c');
        box(post + 8, base - 33, 1, 33, '#837063');
        box(post, base - 34, 11, 3, '#6f5a4e');
        box(post + 5, base - 4, 10, 4, '#665454');
        lamp(post, base - 31);
        break;
      }
      case 'v_falls':
        gauge(18 * T, 6 * T, 11 * T);
        gauge(19 * T, 39 * T, 45 * T);
        break;
      case 'v_spray':
        gauge(54 * T, 23 * T, 28 * T);
        break;
    }
  };
}

/** Falling highlights and spray are animated independently of pool ripples. */
export function drawFallingWater(ctx: CanvasRenderingContext2D, room: RoomDef, camX: number, camY: number, time: number) {
  const falls = fallsLayout[room.id];
  if (!falls) return;
  const surface = falls.surface * TILE;
  ctx.save();
  ctx.translate(-camX, -camY);
  for (const [center, width] of falls.streams) {
    const cx = center * TILE, span = width * TILE;
    for (let i=0; i<span; i+=3) {
      const x = cx - span / 2 + i;
      ctx.fillStyle = i%5 ? '#95dbec66' : '#d0f9ff8c';
      const period = 103 + i%27;
      for (let y = (i*79 + time*(3+i%4)) % period; y < surface; y += period) {
        if (y < camY-24 || y > camY+VIEW_H) continue;
        const tile = Math.floor(x / TILE), row = Math.floor(y / TILE);
        if (room.rows[row][tile] !== '.' || room.rows[row + 1][tile] !== '.') continue;
        ctx.fillRect(x,y,1,6+i%11);
        ctx.fillRect(x+1,y+2,1,3);
      }
      if (surface < camY || surface > camY + VIEW_H + 40) continue;
      // Each impact sends a short ballistic droplet and a widening foam crest.
      const duration = 19 + i * 17 % 22;
      const t = (time + i * 13) % duration;
      const dir = i % 2 ? -1 : 1;
      const dx = Math.round(dir * t * (0.2 + i % 7 / 10));
      const top = surface - Math.round(0.085 * t * (duration - t));
      ctx.fillStyle = '#c2f4ffbc';
      ctx.fillRect(x + dx, top, 2, t < duration / 3 ? 3 : 1);
      const phase = (time + i * 23) % 28;
      const crest = surface - Math.round(phase * (28 - phase) / 22);
      ctx.fillStyle = phase < 15 ? '#cceef49c' : '#8cbfd880';
      ctx.fillRect(x + Math.round(dir * phase / 3), crest, 4 + Math.floor(phase / 4), 3 + i % 4);
      ctx.fillStyle = '#ddffffcd';
      ctx.fillRect(x, surface + Math.round(2*Math.sin(time*.21+i)), 4, 2);
    }
  }
  ctx.restore();
}
