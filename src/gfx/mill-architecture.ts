/** The mill is cut into the rock. Draw its carpentry once behind the collision layer. */
import { hash2 } from '../engine/rng';
import { MILL_BAG_CHUTE_LAYOUT } from '../world/expedition-mill-bag-chute';
import { MILL_SLUICE_LAYOUT } from '../world/expedition-mill-sluice';
import { MILL_DRYING_LAYOUT } from '../world/expedition-mill-drying';
import { MILL_DRIVE_LAYOUT } from '../world/expedition-mill-drive';

export function millArchitecture(id: string, expeditionStore=false, bagShoulder=false): ((ctx: CanvasRenderingContext2D) => void) | undefined {
  if (!id.startsWith('v_mill_')) return;
  return (c) => {
    const rect = (color: string, x: number, y: number, w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const timber = (x: number, top: number, bottom: number, w = 9) => {
      rect('#251d29', x - 1, top, w + 2, bottom - top);
      rect('#51403c', x, top, w, bottom - top);
      rect('#8c6c53', x + 1, top, 1, bottom - top - 2);
      for (let y = top + 7; y < bottom; y += 12) {
        const n = hash2(x, y, 712);
        rect('#6e5547', x + 2 + Math.floor(n * 3), y, 1, 3 + Math.floor(n * 7));
      }
      rect('#66534d', x - 3, bottom - 4, w + 6, 4);
    };
    const rail = (left: number, y: number, width: number) => {
      rect('#291e28', left, y, width, 6);
      rect('#674c43', left + 1, y + 1, width - 2, 3);
      rect('#95765b', left + 2, y + 1, width - 4, 1);
      for (let x = left + 5; x < left + width - 4; x += 19) rect('#b09470', x, y + 3, 1, 1);
    };
    const line = (col: string, ax: number, ay: number, bx: number, by: number, w = 1) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.stroke();
    };
    const rack = (x: number, y: number, w: number, h: number) => {
      timber(x, y, y + h, 6);
      timber(x + w, y, y + h, 6);
      rail(x - 1, y + h - 4, w + 9);
      rail(x - 1, y, w + 9);
    };
    const rope = (x: number, top: number, bottom: number) => {
      rect('#6e574c', x, top, 2, bottom - top);
      for (let y = top + 1; y < bottom; y += 5) rect('#ab8b65', x + 1, y, 1, 2);
    };
    const notch = (x: number, y: number, step: number) => {
      for (let i = 0; i < 3; i++) {
        rect('#8d805e', x + i * 3, y - i * step, 6, 1);
        rect('#b29668', x + i * 3, y - i * step + 1, 2, 1);
      }
    };

    if(id==='v_mill_store'&&expeditionStore){
      // Carpentry is attached to the collidable shaft; the repair bay is
      // scenery, not another promised doorway.
      timber(11*16,17*16,33*16,7);
      timber(18*16+7,17*16,33*16,7);
      for(const x of [11*16+1,18*16+8])timber(x,16,17*16,5);
      for(const x of [12*16+1,17*16+8])rope(x,18,17*16);
      rail(12*16,4*16,7*16);
      rope(12*16,17*16,32*16);
      rope(17*16+11,17*16,32*16);
      for(const [l,r,f] of [[7,21,23],[9,17,26],[13,20,29],[12,17,32]]){
        for(const [x,d] of [[l*16+4,1],[(r+1)*16-8,-1]])
          line('#795b4d',x,f*16+2,x+d*10,f*16+12,3);
      }
      rack(38,18*16+2,83,60);
      rail(40,20*16,85);
      for(let i=0;i<5;i++){
        const x=45+14*i,h=5+Math.floor(hash2(i,17,91)*5);
        rect('#705347',x,20*16-h,9,h);
        rect('#a38463',x+1,20*16-h,7,1);
      }
      const bx=308,by=23*16;
      rail(bx,by-16,51);
      timber(bx+4,by-12,by,5);
      timber(bx+42,by-12,by,5);
      for(const [x,y] of [[314,by-22],[330,by-22],[345,by-21]]){
        rect('#4b4045',x-4,y-1,11,6);
        rect('#917257',x-4,y,10,1);
        rect('#635044',x-1,y+1,4,3);
      }
    } else if (id === 'v_mill_store') {
      // Shelved grain above the workbench; the only lit path leaves by the right hoist.
      rack(23, 159, 161, 79);
      rail(25, 197, 166);
      for (let i = 0; i < 7; i++) {
        const x = 28 + 21 * i, h = 7 + Math.round(hash2(i, 4, 97) * 8);
        rect('#795f50', x, 197 - h, 14, h);
        rect('#a48661', x + 2, 196 - h, 10, 2);
        rect('#594044', x + 1, 193, 11, 2);
      }
      timber(367, 25, 175);
      timber(448, 25, 175);
      for (const y of [38, 85, 134]) rail(369, y, 87);
      rope(416, 17, 170);
      for (const [x, y] of [[291, 216], [309, 211], [329, 207]] as const) notch(x, y, 1);
    } else if(id==='v_mill_sluice'&&expeditionStore){
      const y=43*16,x0=22*16,x1=42*16,ax=31*16,ay=36*16;
      // A rail seated directly in the left rock. The bracket and lamp
      // light the moving bed, not a decorative line of platforms.
      timber(x0+2,y-2,48*16,5);
      timber(x1-3,y-2,46*16,6);
      rect('#383440',x0,y+10,x1-x0,10);
      rect('#746772',x0,y+10,x1-x0,2);
      rect('#938473',x0,y+17,x1-x0,1);
      for(let x=x0+2;x<x1;x+=17){
        rect('#58515c',x,y+12,9,5);
        rect('#a1896c',x+2,y+14,2,2);
      }
      // Partly concealed drive wheel high above the observation floor.
      for(let v=-26;v<=26;v++){
        const span=Math.floor(Math.sqrt(26*26-v*v));
        rect('#372d33',ax-span,ay+v,span*2+1,1);
        if(span>16){rect('#7b624f',ax-span+3,ay+v,2,1);rect('#6d574b',ax+span-4,ay+v,2,1);}
      }
      for(const [dx,dy] of [[-19,-17],[19,-17],[-19,17],[19,17],[0,25],[0,-25]]){
        rect('#504650',ax+dx-3,ay+dy-3,7,6);
        rect('#87705b',ax+dx-2,ay+dy-2,5,1);
      }
      line('#645049',ax-15,ay-15,ax+15,ay+15,4);
      line('#645049',ax+15,ay-15,ax-15,ay+15,4);
      rect('#ac896b',ax-5,ay-4,10,8);
      line('#5d4d52',ax+13,ay+16,ax+13,y+12,4);
      rect('#a57c53',x0-9,y-35,2,30);
      for(let i=0;i<3;i++)rect('#b89666',x0-14,y-27+i*6,7-i,1);
      if(bagShoulder)for(const [l,r,f] of MILL_SLUICE_LAYOUT.bagDecks){
        const x=l*16,y=f*16,edge=(r+1)*16;
        rail(x,y-5,edge-x);
        for(const post of [x+6,edge-11]){
          timber(post,6*16,y,5);
          rect('#91806b',post-2,y-6,9,2);
        }
      }
    } else if (id === 'v_mill_sluice') {
      // Worn stone and dark water behind the two grates, with landing edges picked out in brass.
      for (const [left, y, width] of [[142, 162, 48], [281, 226, 78]] as const) {
        rail(left, y, width);
        rect('#2e303a', left + 3, y + 5, width - 6, 10);
        for (let x = left + 7; x < left + width - 6; x += 11) {
          rect('#596270', x, y + 8, 7, 1);
          rect('#4f4a53', x + 1, y + 11, 6, 1);
        }
        timber(left, y - 1, Math.min(239, y + 36), 5);
        timber(left + width - 4, y - 1, Math.min(239, y + 36), 5);
      }
      timber(33, 16, 113, 7);
      timber(106, 16, 113, 7);
      rail(37, 20, 76);
      rail(37, 68, 76);
      notch(134, 165, 0);
      notch(263, 181, 0);
    } else if(id==='v_mill_counterweight'&&expeditionStore){
      const left=38*16,right=44*16,top=7*16,bottom=64*16;
      for(const x of [left-5,right,47*16-6]){
        timber(x,top,bottom,6);
        for(let y=top+8;y<bottom;y+=47){
          rect('#57505e',x-2,y,10,5);rect('#9e8b74',x+1,y+1,3,1);
        }
      }
      rail(left-10,top,10*16);
      for(const x of [left+5,right-5,47*16]) {
        rect('#362b35',x-6,top-5,11,11);
        rect('#b38b67',x-3,top-3,5,5);
        rect('#655050',x-1,top-1,2,2);
      }
      for(const [x,fy] of [[45,64],[46,11]]){
        const b=x*16,y=fy*16;
        rect('#3c3942',b,y-8,15,8);rect('#a68c69',b+2,y-7,11,2);
        rect('#68544e',b+6,y-5,3,3);
      }
      rack(20*16,40*16,89,64);
      for(let j=0;j<5;j++)rect('#8e7560',22*16+j*8,43*16-5-j,5,1);
      for(let i=0;i<3;i++)notch(51*16-10,11*16-3+i*4,0);
    } else if (id === 'v_mill_counterweight') {
      timber(136, 20, 239);
      timber(203, 20, 239);
      rail(129, 23, 83);
      rail(137, 164, 71);
      for (const x of [146, 189]) rope(x, 30, 230);
      line('#94775d', 200, 31, 313, 31, 2);
      line('#94775d', 298, 31, 298, 61, 2);
      for (const x of [132, 204, 296]) rect('#b29166', x, 29, 5, 4);
    } else if(id==='v_mill_drive'&&expeditionStore){
      // Bolted timber follows the real floor; not another walkable stage.
      for(const [x,roof,floor] of [[11,5,11],[21,4,13],[29,2,11],[43,3,10],[55,3,10],[94,5,10],[110,5,11]]){
        const b=x*16+4,t=(roof+1)*16,y=floor*16;
        timber(b,t,y,7);
        for(const [dx,dy] of [[-3,8],[-3,y-t-10]]){
          rect('#414049',b+dx,t+dy,13,5);
          rect('#9b8062',b+dx+2,t+dy+1,7,1);
        }
      }
      const [wx,wy]=MILL_DRIVE_LAYOUT.mechanism;
      const axis=(wx*16)+40,top=3*16,cy=wy*16+40;
      rail(axis-27,top+2,184);
      for(const x of [axis-19,axis+122]){
        timber(x,top,cy+14,7);
        line('#625057',x+4,top+7,x+32,cy+3,4);
        rect('#796850',x-4,cy+2,13,5);
      }
      // Deep, dry stock ramp: the return linkage is anchored in its bed,
      // not an open hole. The green edge ends against fitted stone.
      const [rx]=MILL_DRIVE_LAYOUT.release;
      const bx=rx*16,y=29*16;
      rack(bx-40,y-67,77,66);
      rope(bx+6,y-59,y-13);rope(bx+38,y-59,y-2);
      rect('#38333b',bx-22,y-3,63,6);
      rect('#716050',bx-20,y-3,59,2);
      for(let i=0;i<5;i++){
        const ax=bx-18+i*12;
        rect('#a18865',ax,y,3,2);
      }
      for(const [x,f] of [[59,10],[61,13],[69,25],[78,27],[89,12]]){
        rect('#635848',x*16+1,f*16-2,12,2);
        rect('#b59668',x*16+3,f*16-3,3,1);
      }
    } else if (id === 'v_mill_drive') {
      timber(118, 18, 240);
      timber(397, 18, 240);
      rail(113, 26, 296);
      rail(69, 117, 83);
      rail(107, 165, 90);
      for (const x of [136, 388]) line('#483940', x, 135, x + (x < 200 ? 32 : -35), 98, 4);
      rail(246, 222, 48);
      rope(258, 28, 230);
      rect('#3b3d49', 434, 37, 9, 192);
      rect('#756d61', 436, 39, 2, 189);
    } else if(id==='v_mill_drying'&&expeditionStore){
      // Covered sorting table below, open grain racks above. Their light
      // follows the real treads; none of the backdrop bracing is collision.
      const tw=16;
      const [bagX]=MILL_DRYING_LAYOUT.cargo;
      const rackY=10*tw;
      rack((bagX-4)*tw,4*tw,9*tw,rackY-4*tw);
      for(let i=0;i<8;i++){
        const x=(bagX-3)*tw+i*tw,y=5*tw+(i%3)*5;
        rope(x,4*tw,y+3);
        for(let n=0;n<17;n++){
          const w=Math.min(12,n+3,19-n);
          rect(n%3===0?'#b68e57':'#745638',x-(w>>1),y+n,w,1);
          for(let dot=0;dot<w;dot+=3)
            if(hash2(x+dot,y+n,141)>.56)rect('#c7a570',x-(w>>1)+dot,y+n,1,1);
        }
        rect('#927350',x-4,y+5,8,2);
      }
      const x=19*tw,f=43*tw;
      rack(x-33,f-49,66,49);
      for(const sx of [x-26,x+23]){
        rect('#584647',sx,f-16,8,13);rect('#967659',sx+1,f-15,6,1);
      }
      rail(x-27,f-19,56);
      const supports=[[6,28,22],[28,31,23],[41,28,21],[48,26,19],[57,21,17],[63,20,11],[66,17,9],[69,14,5],[74,11,3]];
      for(const [tx,foot,roof] of supports){
        const u=tx*tw,v=foot*tw;
        timber(u+2,(roof+1)*tw,v,6);
        rect('#52454a',u-3,v-5,15,4);rect('#866d53',u-1,v-6,10,1);
        line('#917756',u-5,v-8,u+2,v-15,2);
      }
    } else if (id === 'v_mill_drying') {
      timber(47, 31, 240, 9);
      timber(315, 31, 193, 9);
      rail(45, 33, 288);
      rail(242, 179, 90);
      for (let i = 0; i < 7; i++) {
        const x = 66 + i * 36, y = 51 + (i % 2) * 15;
        rope(x, 38, y + 5);
        // Tied drying braids, tapered point and grain highlights.
        for (let row = 0; row < 21; row++) {
          const w = Math.min(9, row + 3, 23 - row);
          rect(row % 3 === 0 ? '#a1835d' : '#6e5c48', x - (w >> 1), y + row, w, 1);
          if (row % 4 === 1) rect('#c1a477', x - (w >> 1) + 1, y + row, 2, 1);
        }
        rect('#8d6e57', x - 3, y + 7, 7, 2);
      }
      rack(347, 38, 87, 41);
      rail(348, 60, 91);
    } else if(id==='v_mill_bag_chute'&&expeditionStore){
      // Burnished upper edges and paired carrying rails follow the real
      // diagonal floor. Lighting only the treads keeps the next catch clear.
      for(const [l,r,f] of MILL_BAG_CHUTE_LAYOUT.spans){
        const x=l*16,y=f*16,w=(r-l+1)*16;
        rail(x,y-4,w);
        rect('#836947',x+5,y-10,4,6);
        rect('#b39563',x+6,y-10,2,2);
        for(const yy of [y-14,y-27])
          line('#725745',x+3,yy,x+w-4,yy-((f===3||f===45)?0:25),2);
        if(f>=9)timber(x+w-6,Math.max(16,y-79),y,5);
      }
      const [l,r]=MILL_BAG_CHUTE_LAYOUT.drive,roof=(r+1)*16;
      rope(l*16-5,9,3*16);rope(roof+3,9,3*16);
    } else {
      // The stepped walkway follows the diagonal sledge rails down to the unloading cradle.
      for (const [x, y, end] of [[76, 164, 240], [153, 114, 238], [238, 64, 238], [291, 28, 236]] as const) timber(x, y, end, 7);
      for (const [x, y] of [[73, 167], [149, 119], [226, 70], [222, 21]] as const) rail(x, y, 79);
      for (const d of [0, 11]) {
        line('#342731', 81, 218 + d, 287, 20 + d, 3);
        line('#8f6f54', 81, 218 + d, 287, 20 + d, 1);
      }
      for (let i = 0; i < 10; i++) {
        const x = 84 + i * 21, y = 216 - i * 20;
        line('#6b5147', x, y, x + 4, y + 17, 3);
      }
      rack(61, 213, 43, 26);
    }
  };
}
