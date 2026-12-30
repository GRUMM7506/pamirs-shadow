import { TILE } from '../config';
import { DRIP_BUG_RACK, DRIP_ROOM, DRIP_SERVICE_STEPS } from '../world/expedition-drip';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function dripArchitecture(room:RoomDef) {
  if(room.id!==DRIP_ROOM||room.x!==-10||room.y!==11||room.footprint?.join('/')!=='1111/0001')return undefined;
  return (ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE, soot='#292632', oxide='#6b5046', wet='#46576b', grain='#9d785c';
    const px=(x:number,y:number,w:number,h:number,c:string):void=>{
      if(w<1||h<1)return;
      ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    // Mineral strata under an irregular wet ceiling, not rectangular panels.
    for(const [l,r,y,floor] of [[4,28,4,11],[32,48,4,12],[63,86,4,12],[97,113,5,12],[91,103,17,27]] as const){
      for(let row=0;row<(floor-y)*2;row++){
        const j=y*t+row*7,F=3+Math.round(9*Math.sin(.42*row));
        px(l*t+F,j,(r-l)*t-F-Math.max(0,row-6)*4,6,row%4===0?'#4b4051':'#3a354c');
        for(let n=l+1;n<r-1;n+=4){
          const x=n*t+(row*9+n*3)%20;
          if((n+row)%4===0)px(x,j+3,8+(n%6),1,'#534960');
        }
      }
    }
    function post(tx:number,top:number,floor:number):void {
      const x=tx*t,y=top*t,f=floor*t;
      px(x-6,y,12,f-y,soot);px(x-3,y,6,f-y-3,oxide);
      px(x-2,y+5,1,f-y-12,grain);
      px(x-8,y,16,4,'#514450');px(x-8,f-4,16,4,'#5f5056');
      for(let k=y+12;k<f-7;k+=22){
        px(x-6,k,12,4,'#494a58');px(x+2,k+1,1,2,'#a29381');
      }
    }
    for(const [x,top,f] of [[4,5,11],[19,5,11],[29.4,5,11],[39.55,4,12],[47,4,11],[56.35,2,12],
      [60.35,4,12],[73.7,5,12],[91.15,6,27],[95.45,6,27],[100.1,20,27]] as const)post(x,top,f);
    for(const [l,r,y] of [DRIP_BUG_RACK,...DRIP_SERVICE_STEPS]){
      const a=l*t,z=(r-l+1)*t,b=y*t;
      px(a,b+1,z,4,oxide);
      px(a+2,b+1,z-4,1,grain);
      for(const x of [a+8,a+z-11]){
        px(x,b+4,5,6,'#55505a');
        px(x+1,b+5,1,2,'#b19e7f');
      }
    }
    // Shallow seep lines highlight the actual void. The active brace
    // owns its grate; the masonry does not pretend to be another lever.
    for(const [x,n] of [[24,5],[45,6],[58,6],[73,5],[102,4],[111,4]] as const){
      for(let j=0;j<n;j++){
        const u=x*t+(j%2)*2,v=(x>=102?19:4)*t+j*9;
        px(u,v,1,5,wet);
        if(j%3===1)px(u+2,v+4,2,2,'#6a8391');
      }
    }
    for(const [x,y,r] of [[5,8,42],[30,6,45],[51,8,49],[63,8,46],[85,8,42],[94,19,35]] as const){
      const a=x*t,b=y*t;
      px(a-4,b-6,9,8,soot);px(a-2,b-5,5,3,'#c4a181');px(a,b-4,2,2,'#f3c894');
      lights.push({x:a,y:b-4,r,a:.29,color:'#e3ac76',flicker:.014});
    }
    // Natural diagonals, trailing gravel and runoff terminate the cul-de-sac.
    // No ring, framed outline or light suggests a hidden exit at the east wall.
    if(room.rows[8]?.[119]==='.') {
      // Only the active upper cut gets a continuous wet-rock lip. The
      // original foundations below it still shelter the optional side bay.
      post(117.7,6,11);
      px(117*t,6*t-2,3*t,3,'#697581');
      px(118*t,11*t-2,2*t,2,'#8b7d72');
    } else for(let i=0;i<12;i++){
      const x=111*t+i*4.8,y=6*t+(i%3)*7;
      px(x,y,5,45+(i%4)*8,'#393148');
      px(x+3,y+5,2,18+(i%3)*5,'#62566f');
    }
  };
}
