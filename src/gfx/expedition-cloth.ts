import { TILE } from '../config';
import { CLOTH_LAYOUT } from '../world/expedition-cloth';
import type { RoomDef } from '../world/room';
import { isAuthoredCloth } from '../world/sogd-cloth';
import type { SceneGlow } from './scenery';
import { clothDescentWayfinding } from './sogd-workshop-wayfinding';

const ink='#2e2530', earth='#58434a', adobe='#775950', sandstone='#a78266';
const oak='#604841', cleanStone='#65707a', rim='#8c887b', bronze='#987252';

export function clothVaultArchitecture(room:RoomDef) {
  if(!isAuthoredCloth(room))return undefined;
  return(ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE;
    function box(x:number,y:number,w:number,h:number,col:string):void {
      if(w<=0||h<=0)return;
      ctx.fillStyle=col;
      ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
    }
    function pier(x:number,top:number,floor:number,cool=false):void {
      box(x-7,top,14,floor-top,ink);
      box(x-5,top+4,10,floor-top-10,cool?cleanStone:adobe);
      box(x-4,top+5,2,floor-top-12,cool?rim:sandstone);
      for(let y=top+12;y<floor-9;y+=10){
        box(x-5,y,10,1,ink);
        box(x-4,y+2,2,1,cool?rim:sandstone);
      }
      box(x-9,top,18,4,cool?rim:sandstone);
      box(x-8,floor-6,16,6,earth);
      box(x-6,floor-5,12,2,cool?cleanStone:adobe);
    }
    function arch(l:number,r:number,floor:number,cool=false):void {
      const shoulder=floor-69,rise=30;
      for(let i=0;i<=16;i++){
        const u=i/16,x=l+u*(r-l),y=shoulder-rise+rise*(2*u-1)**2;
        box(x-6,y-3,13,6,ink);
        box(x-5,y-2,10,3,cool?cleanStone:adobe);
        if(i%3===0)box(x-4,y-2,7,1,cool?rim:sandstone);
      }
      pier(l,shoulder-1,floor,cool);pier(r,shoulder-1,floor,cool);
    }
    function vat(x:number,floor:number,w:number,dye:string):void {
      for(let r=0;r<18;r++){
        const edge=r<4?4-r:r>12?Math.floor((r-12)/2):0;
        const y=floor-18+r;
        box(x+edge,y,w-2*edge,1,ink);
        if(r>1)box(x+edge+2,y,w-2*edge-4,1,r%5===0?oak:adobe);
        if(r>2&&r<16)box(x+edge+4,y,2,1,sandstone);
      }
      box(x+6,floor-16,w-12,3,dye);
      box(x+9,floor-14,w-18,1,rim);
      box(x+4,floor-17,w-8,1,bronze);
    }
    function dyeRail(l:number,r:number,top:number,floor:number,swatch:readonly string[]):void {
      const y=top+11;
      for(const x of [l,r]){
        box(x-3,top,6,floor-top,ink);
        box(x-2,top+2,3,floor-top-3,oak);
        box(x-1,top+3,1,floor-top-4,sandstone);
        box(x-5,floor-3,10,3,ink);
      }
      box(l-4,top+5,r-l+8,4,ink);
      box(l-2,top+5,r-l+4,1,sandstone);
      for(let i=0;i<swatch.length;i++){
        const x=l+13+i*24,h=20+(i*7)%16;
        for(let j=0;j<12;j++){
          const fold=Math.round((1-(2*j/11-1)**2)*3);
          box(x+j,y,1,h+fold,j%4===0?oak:swatch[i]!);
          box(x+j,y+h+fold-2,1,1,i%2===0?bronze:rim);
        }
        box(x+3,y-3,2,4,bronze);
        box(x+8,y-3,2,4,bronze);
      }
    }
    function sconce(x:number,y:number,r:number,a:number):void {
      box(x-5,y-7,10,12,ink);
      box(x-3,y-5,6,9,adobe);
      box(x-1,y-4,2,6,'#d39a6b');
      box(x-6,y+3,12,3,earth);
      lights.push({x,y,r,a,color:'#e0af7e',flicker:.012});
    }

    const floor=CLOTH_LAYOUT.floor*t;
    // Three modest work zones read as a continuous workshop: packing,
    // rinsing vats, and unmarked swatches left to dry. No background lighting
    // or mimicked text preempts the story cloth below.
    for(const [l,r,cool] of [[3,18,false],[30,42,false],[46,58,true],
      [62,73,true],[76,87,false]] as const)arch(l*t,r*t,floor,cool);
    const descent=clothDescentWayfinding(room);
    if(!descent)dyeRail(31.2*t,39.8*t,5.6*t,floor,['#875652','#75545f','#aa765e','#8b6752']);
    dyeRail(6.9*t,15.8*t,5.6*t,floor,['#6f6666','#7a625c','#8d745e','#8b5350']);
    for(const [x,w,d] of [[47.8,27,'#755359'],[52,31,'#536470'],[56.6,20,'#746b72'],
        [66.6,30,'#83645b']] as const)vat(x*t,floor,w,d);
    for(const [x,w,h] of [[77,14,16],[79,16,20],[84,13,13],[85.8,17,18]] as const){
      const px=x*t,y=floor-h;
      box(px,y,w,h,ink);
      box(px+2,y+2,w-4,h-3,oak);
      box(px+2,y+1,w-4,1,bronze);
      box(px+w/2-1,y+4,2,h-7,sandstone);
    }
    for(const x of [9,34.5,53,68,83.4])sconce(x*t,8.6*t,38,.15);

    // The real stepped elbow has a stepped sill and masonry backing,
    // not another line of painted platforms.
    for(const x of [20.65,28.8])pier(x*t,8.6*t,23*t,true);
    for(const [l,r,y] of CLOTH_LAYOUT.treads){
      for(const x of [l,r]){
        box(x*t-2,y*t+2,11,6,ink);
        box(x*t,y*t+2,7,2,bronze);
        box(x*t+2,y*t+4,3,3,cleanStone);
      }
    }
    // The offset treads bear on short cantilevers tied to the central
    // stone spine, not invisible supports or additional playable ledges.
    for(const row of [17,20]){
      const y=row*t;
      box(20.6*t,y+2,29,6,ink);
      box(20.75*t,y+3,25,2,cleanStone);
      for(let i=0;i<12;i++)box(20.65*t+i,y+7+i%3,3,3,earth);
      box(20.55*t,y+12,6,6,bronze);
    }
    box(26.65*t,17*t+2,31,6,ink);
    box(26.7*t,17*t+3,29,2,cleanStone);
    sconce(28.6*t,17.5*t,42,.19);
    descent?.(ctx);

    // Private dry bay behind the stone spine. The real textile entity
    // hangs between these supports; blank sections do not fake a doorway.
    const lower=CLOTH_LAYOUT.insideFloor*t;
    arch(7*t,19.3*t,lower,true);
    box(9*t,20.5*t,9*t,4,ink);
    box(9*t,20.5*t,9*t,1,bronze);
    for(const x of [11.4,18.2])pier(x*t,20.5*t,lower);
    for(const x of [2.5,5.8])vat(x*t,lower,25,'#514955');
    sconce(8.2*t,22*t,34,.12);

    // The lower hatch follows the people’s route below the cloth room.
    // Its gate entity draws the moving panel; only the stone seat, oak beam
    // pockets and traces of feet belong to the static architecture.
    const mouth=CLOTH_LAYOUT.cisternMouth*t, throat=CLOTH_LAYOUT.cisternShutter*t;
    for(const x of [mouth-6,mouth+4*t]){
      box(x,throat-6,6,19,ink);
      box(x+1,throat-5,4,16,cleanStone);
      box(x+1,throat-4,3,2,rim);
      box(x+2,throat+10,2,2,bronze);
    }
    box(mouth-5,throat-11,2,7,earth);
    box(mouth+4*t+3,throat-11,2,7,earth);
    for(const [l,r,row] of CLOTH_LAYOUT.cisternSteps){
      const y=row*t;
      for(const tx of [l,r]){
        const x=tx*t+(tx===r?t-8:0);
        box(x,y+2,8,6,ink);
        box(x+1,y+2,6,3,oak);
        box(x+3,y+4,2,2,bronze);
      }
    }
  };
}
