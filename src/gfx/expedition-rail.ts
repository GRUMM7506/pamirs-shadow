import { TILE } from '../config';
import { RAIL } from '../world/expedition-rail';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function railArchitecture(room:RoomDef) {
  if (room.id!=='r_sogd_rail'||room.footprint?.[1]!=='10') return undefined;
  return (ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE;
    const stone='#47322d', grout='#3c2825', clay='#795140', nickel='#a6896d', brass='#aa7251';
    const box=(x:number,y:number,w:number,h:number,c:string):void=>{
      if(w<=0||h<=0)return;
      ctx.fillStyle=c;
      ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    const point=(x:number,y:number,X:number,Y:number,c:string,w=2):void=>{
      const n=Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y)));
      for(let j=0;j<=n;j++)box(x+(X-x)*j/(n||1),y+(Y-y)*j/(n||1),w,2,c);
    };
    function buttress(x:number,start:number,base:number,w=12, trim=brass):void {
      box(x-w/2,start,w,base-start,stone);
      box(x-w/2+2,start+2,w-4,base-start-5,clay);
      for(let y=start+7,j=0;y<base-5;y+=7,j++){
        box(x-w/2+2,y,w-4,1,grout);
        box(x-w/2+4+j%3,y+2,1,4,trim);
      }
      box(x-w/2-2,start,w+4,3,trim);
      box(x-w/2-3,base-4,w+6,4,stone);
      box(x-w/2+1,base-3,w-2,1,trim);
    }
    function vault(l:number,r:number,y:number,rise:number,c=brass):void{
      const span=r-l;
      for(let i=0;i<=24;i++){
        const x=l+span*i/24,h=y-rise*Math.sin(Math.PI*i/24),w=Math.ceil(span/24)+1;
        box(x,h,w,5,stone); box(x,h-2,w-1,4,c);
        if(i%2===0)box(x,h-2,1,4,'#664332');
      }
    }
    const f=RAIL.floor*t, spring=41*t;
    for(const [l,r,accent] of [[28,33,brass],[35,41,brass],[45,50,brass],[51,58,nickel]] as const){
      const a=l*t,b=r*t;
      buttress(a,spring,f,13,accent);
      buttress(b,spring,f,13,accent);
      vault(a,b,spring,24,accent);
    }
    // Copper beneath the vault, not an extra rail on the path.
    // The warm marks on the floor are rendered by the live mechanism.
    for(const i of [29,32,37,40,46,49,56]) {
      const x=i*t+3,y=42*t+3;
      box(x-8,y-3,17,6,'#4c332d');
      box(x-6,y-3,13,2,'#ae7957');
      box(x-2,y+2,5,2,'#cc9060');
    }
    for(const [x,y,c] of [[33,42,'#cb8656'],[45,42,'#c98c58'],[57,42,'#e5ba87'],[9,43,'#9a7759']] as const) {
      const px=x*t,py=y*t;
      box(px-4,py,9,8,grout);
      box(px-3,py,7,3,'#b58f64');
      box(px-1,py-2,3,4,c);
      lights.push({x:px,y:py,r:38,a:.29,color:c,flicker:.018});
    }
    // The old overhead hoist is built into the roof, not a decorative
    // rectangle inferred to be a platform. The reachable screen pivots
    // on copper rails trapped between this footing and real masonry.
    const pivot=16*t, deck=48*t, cap=39*t;
    buttress(8*t,cap,45*t,14);
    buttress(22*t,cap,45*t,14);
    box(8*t-5,cap,(22-8)*t+10,7,stone);
    box(8*t-4,cap+1,(22-8)*t+8,2,'#906a52');
    for(const a of [8*t+1,22*t-4,pivot-18,pivot+15])box(a,cap+3,4,4,nickel);
    box(pivot-21,cap+5,42,7,grout);
    const hubY=cap+39;
    ctx.strokeStyle='#9a785d';
    ctx.lineWidth=4;
    ctx.beginPath();ctx.arc(pivot,hubY,21,0,2*Math.PI);ctx.stroke();
    ctx.strokeStyle='#64483b';
    ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(pivot,hubY,16,0,2*Math.PI);ctx.stroke();
    for(let n=0;n<7;n++){
      const a=n*Math.PI*2/7;
      point(pivot+4*Math.cos(a),hubY+4*Math.sin(a),pivot+17*Math.cos(a),hubY+17*Math.sin(a),'#805941');
    }
    box(pivot-5,hubY-4,10,8,'#ba916b');
    box(pivot-2,hubY-2,4,4,'#4e352f');
    for(const lx of [pivot-21,pivot+21]){
      for(let y=cap+10;y<hubY+34;y+=5){
        box(lx-1,y,3,4,'#9a785b');
        box(lx,y+1,1,2,'#5a453a');
      }
      const end=hubY+33, left=lx<pivot, height=left?13:16;
      box(lx-2,end-1,5,4,'#9c795c');
      box(lx-6,end+2,13,height-1,grout);
      box(lx-5,end+3,11,height-3,'#7b5e51');
      box(lx-4,end+4,8,1,'#bc956c');
      box(lx+4,end+6,1,height-7,'#49382f');
      box(lx-5,end+height-2,10,2,'#574139');
    }
    const gx=RAIL.counterweight*t;
    box(pivot+18,cap+11,gx-pivot-13,3,'#8e5c42');
    box(gx-3,cap+12,24,7,stone);
    box(gx-5,41*t-2,27,4,'#a37652');
    box(gx-4,41*t+2,4,4*t-4,'#735646');
    box(gx+17,41*t+2,4,4*t-4,'#735646');
    box(gx-6,45*t-2,28,2,'#9f795e');
    for(const x of [11*t+6,20*t+5])buttress(x,46*t,deck,10);
    // Copper hinges distinguish the actual four-tile maintenance hatch
    // from the solid footing on either side.
    const hatch=RAIL.daylightMouth*t;
    box(hatch-8,deck-4,9,4,'#9a795a');
    box(hatch+4*t-1,deck-4,9,4,'#9a795a');
    for(const xx of [hatch+2,hatch+4*t-7])box(xx,deck-3,4,2,'#aa865e');
  };
}
