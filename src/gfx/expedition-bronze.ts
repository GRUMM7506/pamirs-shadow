import { TILE } from '../config';
import { BRONZE_LAYOUT } from '../world/expedition-bronze';
import { RUIN_DROP_LAYOUT } from '../world/expedition-ruin-drop';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function bronzeArchitecture(room:RoomDef) {
  if(room.id!=='r_boss'||room.w!==8||room.footprint?.[1]!=='00001000')return undefined;
  return (ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE, b=BRONZE_LAYOUT;
    const rust='#563e35', limestone='#766964', shadow='#302b2c', ochre='#ab7e4f', steel='#5b615e';
    const box=(x:number,y:number,w:number,h:number,c:string):void=>{
      if(w<=0||h<=0)return;
      ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    function column(x:number,top:number,floor:number,metal=false):void {
      box(x-8,top,16,floor-top,shadow);
      box(x-6,top+3,12,floor-top-9,metal?steel:rust);
      box(x-3,top+8,2,floor-top-16,limestone);
      box(x+4,top+6,2,floor-top-16,shadow);
      for(let y=top+13;y<floor-9;y+=13){
        box(x-5,y,10,1,shadow);
        box(x+2,y+3,2,3,ochre);
      }
      box(x-10,top,20,5,metal?limestone:ochre);
      box(x-11,floor-6,22,6,rust);box(x-7,floor-5,14,2,limestone);
    }
    function vault(l:number,r:number,y:number,depth:number):void{
      const a=l*t,c=r*t;
      ctx.beginPath();ctx.moveTo(a,y+depth);ctx.quadraticCurveTo((a+c)/2,y-depth,c,y+depth);
      ctx.lineWidth=9;ctx.strokeStyle=shadow;ctx.stroke();
      for(let i=0;i<=12;i++){
        const f=i/12,x=a+(c-a)*f, h=y+depth*(2*f-1)**2;
        box(x-6,h-2,12,5,rust);
        box(x-4,h-1,8,2,i%3===1?steel:limestone);
      }
    }
    function sconce(x:number,y:number):void {
      box(x-6,y-7,12,14,shadow);
      box(x-4,y-5,8,12,rust);
      box(x-2,y-4,4,8,ochre);
      box(x-1,y-5,2,6,'#e1ac65');
      box(x-7,y+3,14,3,limestone);
      lights.push({x,y,r:46,a:.34,color:'#dba274',flicker:.014});
    }
    const floor=b.floor*t;
    // This small anteroom terminates visually in the combat entrance;
    // no active entity or reward can be mistaken for the start marker.
    vault(2,12,4*t,26);
    for(const x of [2,12]) column(x*t,5*t+8,floor,true);
    sconce(4.5*t,9*t);
    // A continuous stone gallery frames the ring. Its lamps illuminate the
    // supports, not the boss windup or the player's hazard path.
    for(const x of [b.left,b.right]) {
      column((x+.5)*t,4*t,floor,true);
      box(x*t-6,4*t,27,7,limestone);
      for(const y of [5,11])box(x*t+3,y*t+2,11,3,ochre);
    }
    for(const [l,r] of [[17,25],[25,35],[35,43]] as const) vault(l,r,5.05*t,18);
    for(const x of [17,25,35,43])column(x*t,5.6*t,floor);
    for(const x of [18.5,41.5]){
      // Inlaid bronze markers look like joints in the real stone bed.
      box(x*t-8,floor-3,16,3,shadow);
      box(x*t-6,floor-2,12,2,ochre);
      sconce((x+(x<30?-1:1))*t,8.5*t);
    }
    for(const x of [26,34]) {
      box(x*t-8,5*t,16,4,limestone);
      box(x*t-2,5*t+4,4,12,rust);
      box(x*t-4,6*t,8,21,shadow);
      box(x*t-2,6*t,4,20,ochre);
      box(x*t-5,7.2*t,10,4,steel);
    }
    // Quiet postfight watch bench. The shaft boards are carried by framed
    // masonry footings; the real cache below stays behind its own wall.
    vault(47,60,6*t,16);
    for(const x of [47,60]) column(x*t,7*t,floor,true);
    sconce(57.5*t,9.8*t);
    for(const x of [48.6,52.7]){
      column(x*t,11.8*t,15*t,true);
      box(x*t-6,12*t+2,12,4,limestone);
    }
    box(55*t,floor-9,3*t,9,shadow);
    box(55*t+2,floor-12,3*t-4,4,ochre);
    box(57*t,floor-23,7,11,steel);box(57*t+1,floor-25,5,4,limestone);

    // Beyond the watch bench the load-bearing piers follow the rising
    // floor, then change to a timber-lined well without painted floor edges.
    for(const [l,r,row] of [[63,73,12],[74,85,12],[88,97,10],[98,106,10],
      [109,118,12],[119,128,12]] as const){
      vault(l,r,5.45*t,16);
      for(const x of [l,r]) column(x*t,5.9*t,row*t);
    }
    for(const [x,y] of [[65,9],[83,9],[96,7.7],[115,9],[127,8.5]] as const)
      sconce(x*t,y*t);
    for(const x of [130,140]){
      column(x*t,6*t,32*t,true);
      box(x*t-5,31*t+2,11,8,ochre);
    }
    for(const y of RUIN_DROP_LAYOUT.hallTreads){
      for(const x of [130,139]){
        box(x*t+4,y*t+2,9,6,shadow);
        box(x*t+5,y*t+2,7,2,ochre);
        box(x*t+5,y*t+5,3,2,limestone);
      }
    }
    sconce(130.6*t,17*t);
    sconce(139.6*t,26*t);
  };
}
