import { HALL_FRESCO_TREADS } from '../world/expedition-hall';
import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function hallArchitecture(room: RoomDef) {
  if (room.id !== 'r_hall1' || room.w !== 6 || room.footprint?.length !== 3) return undefined;
  return (ctx: CanvasRenderingContext2D, lights: SceneGlow[]): void => {
    const t = TILE, dark = '#332721', grout = '#4a3429', clay = '#85583d', glaze = '#a27752';
    const box = (x:number,y:number,w:number,h:number,col:string) => {
      ctx.fillStyle=col; ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    function pier(x:number,w:number,crown:number,base:number,side='warm'):void {
      const light = side === 'cool' ? '#858779' : glaze;
      const wall = side === 'cool' ? '#565448' : clay;
      box(x,crown,w,base-crown,dark);
      box(x+2,crown+5,w-4,base-crown-7,wall);
      for(let y=crown+8,n=0;y<base-6;y+=9,n++) {
        box(x+2,y,w-4,1,grout);
        box(x+5+(n%3)*4,y+2,1,7,grout);
        box(x+w-8,y+2,2,1,light);
      }
      box(x-2,crown,w+4,4,light);
      box(x-2,base-5,w+4,5,grout);
      box(x,base-6,w,2,light);
    }
    function arch(l:number,r:number,top:number,drop:number,col:string):void {
      const span=r-l;
      for(let j=0;j<=22;j++){
        const dx=span*(j/22);
        const y=top+drop*(1-Math.sin(Math.PI*j/22));
        box(l+dx,y,Math.ceil(span/22)+2,5,col);
        box(l+dx,y+5,Math.ceil(span/22)+2,2,dark);
      }
    }
    // Paired piers rise from actual ritual terrace floors. They frame the
    // distance without placing collision or opaque plaques in the walkway.
    for(const [a,b,floor] of [[22,28,11],[53,61,11],[66,73,11],[82,93,9],[105,116,12],[154,167,11]]) {
      pier(a!*t,19,5*t,floor!*t);
      pier(b!*t,19,5*t,floor!*t);
      arch(a!*t+8,b!*t+8,2*t,3*t,clay);
    }
    const stairs = [
      [9,19,11,[[11,17,2],[11,18,5],[11,18,8]]],
      [39,49,9,[[41,47,2],[40,48,5],[40,48,7]]],
      [129,139,10,[[131,137,2],[131,137,5],[130,137,8]]],
    ] as const;
    for(const [l,r,f,decks] of stairs) {
      // Each board has two visible cleats cut through fluted uprights
      // whose feet rest on the actual gallery stone.
      for(const x of [l,r]) pier(x*t+6,8,t,f*t,'cool');
      for(const [dl,dr,fy] of decks) {
        const y=fy*t, lx=l*t+12, ex=(dr+1)*t, rx=r*t+7;
        const sx=dl*t;
        box(lx,y,sx-lx+8,4,dark);
        box(ex-5,y,rx-ex+6,4,dark);
        box(lx,y,sx-lx+4,1,glaze);
        box(ex-2,y,rx-ex+3,1,glaze);
        box(lx-3,y+3,8,7,grout);
        box(rx-2,y+3,7,7,grout);
        box(lx,y+4,2,2,'#b6a585');
        box(rx+1,y+4,2,2,'#b6a585');
      }
    }
    const east=135*t;
    arch(east-66,east+66,7*t,2*t,'#b59460');
    pier(east-66,12,9*t,16*t);
    pier(east+55,12,9*t,16*t);
    const stem=13*t; // the mark above the working fire shaft
    box(east-10,stem-13,20,14,'#503c29');
    box(east-7,stem-12,14,11,'#9e784c');
    for(let a=0;a<5;a++) box(east-3+a,stem-2-a,2,2,'#edc67d');
    box(east-23,16*t-3,46,3,'#886441');
    lights.push({x:east,y:stem,r:74,a:.25,color:'#efb76a',flicker:.013});
    // The right-hand stairs are a timber ledger bolted continuously to
    // the earthen wall; the far left rail frames the clear drop lane.
    pier(128*t-7,14,16*t,50*t);
    pier(142*t-5,16,16*t,50*t);
    for(let fy=17;fy<=47;fy+=3) {
      const y=fy*t;
      box(137*t+4,y+2,5*t,3,dark);
      box(140*t+6,y+5,18,3,clay);
      box(142*t+2,y+1,2,3,glaze);
      if(fy%9===2) {
        const s=142*t-6;
        box(s,y-18,12,4,'#30201e');
        box(s+4,y-20,4,2,'#e7a36b');
        lights.push({x:s+5,y:y-18,r:43,a:.27,color:'#edb77a',flicker:.017});
      }
    }
    box(129*t,48*t+4,9,9,dark);
    // Cool reflected light picks out the back of the columns over the
    // western low gallery. Keep the false wall outside these light pools.
    pier(10*t+5,7,41*t,46*t,'cool');
    pier(13*t+4,7,43*t,46*t,'cool');
    if(room.rows[50]?.[13]==='.')for(const [l,r,y] of HALL_FRESCO_TREADS) {
      const fy=y*t;
      box(l*t,fy+1,(r-l+1)*t,4,dark);
      box(l*t+2,fy+1,(r-l+1)*t-4,1,glaze);
      for(const x of [l,r+.55])box(x*t,fy+3,7,9,clay);
    }
    for(const [x,y] of [[22,14],[24,20],[18,26],[10,35]]) {
      pier(x!*t,8,y!*t,(y!+3)*t,'cool');
      lights.push({x:x!*t+5,y:y!*t-7,r:31,a:.16,color:'#93b5b0',flicker:.008});
    }
  };
}
