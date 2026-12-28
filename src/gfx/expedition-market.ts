import { TILE } from '../config';
import { CRYPT_MOUTH } from '../world/expedition-crypt';
import { MARKET } from '../world/expedition-market';
import { isAuthoredMeasureMarket } from '../world/market-measure';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function marketArchitecture(room:RoomDef) {
  if(!isAuthoredMeasureMarket(room))return undefined;
  return (ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE, ink='#3d2c26', cedar='#654536', brass='#a87859';
    const box=(x:number,y:number,w:number,h:number,c:string):void=>{
      if(w<=0||h<=0)return;
      ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    function post(x:number,y:number,f:number,w=11,c=cedar):void{
      box(x-w/2,y,w,f-y,ink);
      box(x-w/2+2,y+3,w-4,f-y-6,c);
      for(let j=y+7;j<f-4;j+=10){
        box(x-w/2+3,j,w-6,1,'#342821');
        box(x+w/2-4,j+3,1,3,brass);
      }
      box(x-w/2-2,y,w+4,4,'#a48160');
      box(x-w/2-3,f-4,w+6,4,'#554032');
    }
    function lintel(l:number,r:number,y:number,back:string,trim:string):void{
      const width=r-l;
      box(l,y,width,9,back);
      box(l+2,y+2,width-4,1,trim);
      box(l+2,y+7,width-4,1,'#48342d');
      for(let a=l+6;a<r-4;a+=9)box(a,y+4,3,2,trim);
    }
    function canvas(l:number,r:number,y:number,f:number,base:string,glaze:string):void {
      post(l+3,y-4,f,9);
      post(r-4,y-4,f,9);
      lintel(l,r,y-6,'#5f4535','#c2956b');
      for(let x=l+1,i=0;x<r-2;x+=7,i++){
        const d=(i%2)*3;
        box(x,y+3,7,14+d,base);
        box(x,y+8,2,4,glaze);
        box(x+2,y+11,4,2,glaze);
        box(x+5,y+8,1,3,glaze);
        box(x,y+15+d,7,2,'#4b342c');
      }
    }
    function counter(l:number,r:number,f:number,paint:string):void {
      const m=r-l;
      box(l+3,f-18,m-6,18,'#513c31');
      box(l,f-23,m,6,'#9f7657');
      box(l+4,f-17,m-8,4,paint);
      for(let x=l+7;x<r-5;x+=12)box(x,f-11,1,7,'#a47955');
      box(l+2,f-2,m-4,2,'#48352c');
    }
    function bundle(x:number,y:number,w:number,c:string):void{
      box(x+1,y-11,w-2,10,'#413027');
      box(x,y-8,w,8,c);
      box(x+2,y-11,w-4,3,c);
      box(x+w/2-1,y-9,3,8,'#b1a07d');
      box(x+2,y-3,w-4,1,'#6d503e');
    }
    for(const [l,r,f,a,b] of [[6,13,28,'#637773','#a0b1a5'],[33,42,26,'#975c46','#d39464'],[49,58,28,'#666c56','#b5af84'],[70,81,26,'#5f777d','#9db2bb'],[108,119,28,'#9a674e','#cdad77'],[136,145,28,'#67776a','#c3ac89']] as const) {
      const left=l*t,right=r*t,fy=f*t;
      canvas(left,right,fy-71,fy,a,b);
      if(l!==108){
        counter(left+13,right-13,fy,a);
        for(let i=0;i<2+(l>40?1:0);i++) bundle(left+18+i*18,fy-24,12,i%2?a:'#8c6a4d');
      }
      const s=(l+r)/2*t;
      box(s-2,fy-55,4,10,'#a48466');
      box(s-5,fy-45,10,8,'#4e372e');
      box(s-2,fy-44,4,5,'#d9af7a');
      lights.push({x:s,y:fy-42,r:l===108?55:43,a:.28,color:'#e4b383',flicker:.018});
    }
    // The tea house ceiling belongs to the market, but the samovar and
    // merchant keep their own real full-size gameplay art.
    lintel(91*t,100*t,23*t,'#594743','#bd9365');
    post(91*t+3,23*t,28*t,12);
    post(100*t-3,23*t,28*t,12);
    // Vertical court hatch braces and the short stairs down to Zarrina.
    for(const x of [101,108]) post(x*t+2,17*t,28*t,8,'#656959');
    for(const f of [19,22,25]) {
      box(101*t,f*t+2,8*t,3,'#7a6652');
      box(101*t+2,f*t+4,7,3,brass);box(108*t+2,f*t+4,6,3,brass);
    }
    for(const x of [120,129])post(x*t+5,28*t,37*t,9);
    for(const f of [31,34]) box(120*t+4,f*t+2,9*t,3,'#69503e');
    // A heavy bench, folded cloth and two weights mark the quiet lower
    // alcove; no wall clutter overlaps the real speaker.
    const desk=(MARKET.zarrina[0]+.5)*t,floor=37*t;
    canvas(120*t,131*t,33*t,floor,'#687b6e','#aca67a');
    counter(desk-70,desk-23,floor,'#75674c');
    bundle(desk-63,floor-23,13,'#936c55');
    bundle(desk-47,floor-23,12,'#8f9c79');
    box(desk+27,floor-19,25,17,'#43342c');
    box(desk+25,floor-21,30,5,'#b2815f');
    box(desk+33,floor-28,9,7,'#847566');
    box(desk+34,floor-29,7,2,'#bba794');
    lights.push({x:desk,y:floor-44,r:51,a:.27,color:'#d6c894',flicker:.012});
    for(const [l,r,y,f] of [[13,21,31,43],[15,21,34,43],[16,22,37,43],[16,22,40,43],[131,136,37,45],[132,137,40,45],[133,136,43,45]] as const){
      for(const x of [l+.5,r-.3])post(x*t,y*t,f*t,7);
    }
    // The masonry throat to the Crypt carries actual drop boards.
    for(const x of [CRYPT_MOUTH,CRYPT_MOUTH+4])post(x*t+1,42*t,50*t,8,'#5f5853');
    for(const f of [43,45,48])box(CRYPT_MOUTH*t+1,f*t+2,10,3,brass);
    // Matching brass and dull cream plaster identify the actual upper
    // gallery mouth without highlighting the concealed lower canopy.
    if(room.rows[25]?.[149]==='.') {
      lintel(147*t,150*t,23*t-5,'#725441','#c4a181');
      post(148*t,23*t,28*t,10,'#775a46');
      box(149*t-3,28*t-2,19,2,brass);
      lights.push({x:148*t,y:24*t,r:36,a:.24,color:'#e8be8a',flicker:.014});
    }
    // Old western storeroom, clearly separate from trading and tea.
    lintel(5*t,12*t,38*t,'#534139','#89705a');
    post(5*t+3,38*t,43*t,10);
    post(12*t-3,38*t,43*t,10);
    lights.push({x:13*t,y:41*t,r:37,a:.23,color:'#c28d59',flicker:.016});
  };
}
