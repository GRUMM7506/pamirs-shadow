import { TILE } from '../config';
import { EDICT_LAYOUT } from '../world/expedition-edict';
import type { RoomDef } from '../world/room';
import { isAuthoredEdict } from '../world/sogd-edict';
import type { SceneGlow } from './scenery';

const mortar='#302530', umber='#524049', clay='#73554e', plaster='#887068';
const edge='#ad8b69', pine='#60463f', iron='#505862', ink='#29252f';

export function edictArchitecture(room:RoomDef) {
  if(!isAuthoredEdict(room)) return undefined;
  return (ctx:CanvasRenderingContext2D, lights:SceneGlow[]):void=>{
    const t=TILE;
    function box(x:number,y:number,w:number,h:number,color:string):void {
      if(w<=0||h<=0)return;
      ctx.fillStyle=color;
      ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
    }
    function upright(x:number,top:number,floor:number,cold=false):void {
      box(x-6,top,12,floor-top,mortar);
      box(x-5,top+4,9,floor-top-8,cold?iron:clay);
      box(x-4,top+4,2,floor-top-8,cold?plaster:edge);
      for(let y=top+10;y<floor-5;y+=15){
        box(x-5,y,9,1,mortar);
        box(x-1,y+4,2,1,plaster);
      }
      box(x-8,top,16,4,cold?plaster:edge);
      box(x-8,floor-5,16,5,mortar);
      box(x-5,floor-4,10,2,cold?iron:clay);
    }
    function records(l:number,r:number,top:number,floor:number):void {
      // Recessed adobe, not a marked exit. Shelf legs terminate on the actual floor.
      box(l,top,r-l,floor-top,umber);
      for(let y=top+1,i=0;y<floor-2;y+=7,i++){
        for(let x=l+(i%2)*8;x<r;x+=17)box(x,y,Math.min(16,r-x),5,i%3===0?clay:umber);
      }
      box(l+6,top+9,r-l-12,floor-top-15,ink);
      box(l+8,top+11,r-l-16,1,plaster);
      upright(l,top,floor);upright(r,top,floor);
      for(let j=0;j<2;j++){
        const y=floor-14-j*15;
        box(l+7,y,r-l-14,3,pine);
        box(l+7,y,r-l-14,1,edge);
        for(let k=0,x=l+10;x<r-17;k++,x+=14){
          const w=7+(k*3+j)%5,h=4+(k+j)%5;
          box(x,y-h,w,h,(k+j)%3===0?iron:clay);
          box(x+1,y-h,w-2,1,edge);
          box(x+3,y-2,w-6,1,mortar);
        }
      }
    }
    function sconce(x:number,y:number,r:number,a:number):void {
      box(x-5,y-8,10,14,mortar);
      box(x-3,y-6,6,11,clay);
      box(x-1,y-5,2,7,'#d59a69');
      box(x-6,y+3,12,3,iron);
      lights.push({x,y,r,a,color:'#e9b77d',flicker:.012});
    }
    const upper=EDICT_LAYOUT.floor*t, lower=(EDICT_LAYOUT.order[1]+1)*t;
    for(const [l,r] of [[3,14],[27,38],[41,53]] as const){
      records(l*t,r*t,4.4*t,upper);
      box(l*t-3,4.4*t-4,(r-l)*t+6,3,mortar);
      box(l*t-2,4.4*t-4,(r-l)*t+4,1,plaster);
    }
    for(const [x,y] of [[7,8],[34,8],[52.7,8.6]] as const)sconce(x*t,y*t,39,.2);

    // Cold jambs and bronze fasteners identify the actual tread ends.
    for(const x of [16.8,23.8])upright(x*t,8.7*t,lower,true);
    for(const y of EDICT_LAYOUT.stairFloors)for(const x of [EDICT_LAYOUT.stairLeft,EDICT_LAYOUT.stairRight]){
      box(x*t-3,y*t+1,12,6,mortar);
      box(x*t-1,y*t+2,8,2,edge);
      box(x*t+1,y*t+5,4,3,pine);
    }
    sconce(23.75*t,14.8*t,47,.23);

    // Official seal alcove: pale plaster around a blind backing, with the
    // middle recess reserved for the real read-and-light entity.
    const l=8*t,r=15*t,cap=15.05*t;
    box(l,cap,r-l,lower-cap,mortar);
    box(l+6,cap+5,r-l-12,lower-cap-8,plaster);
    box(l+10,cap+9,r-l-20,lower-cap-13,umber);
    box(l+8,cap+6,r-l-16,2,edge);
    for(const x of [8,15])upright(x*t,cap,lower);
    for(const x of [8.5,14.5]){
      for(let y=cap+14;y<lower-10;y+=8){
        box(x*t-2,y,4,4,clay);
        box(x*t-1,y,2,1,edge);
      }
    }
    box(l+7,lower-5,r-l-14,3,mortar);
    box(l+8,lower-5,r-l-16,1,pine);
    sconce(15.15*t,18.2*t,36,.14);
    // No glow, loot marker, or scenic doorway on the blank future face.
    for(const [x,top] of [[2.8,19],[6.8,19]] as const)
      upright(x*t,top*t,25*t,true);
    for(const y of [20,22])for(const x of [3,6]){
      box(x*t-2,y*t+1,8,5,mortar);
      box(x*t,y*t+2,5,2,iron);
    }
  };
}
