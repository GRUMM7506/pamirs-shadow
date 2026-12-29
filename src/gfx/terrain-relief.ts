/** Broad carved stone faces and architectural relief. Baked once, no new opaque pixels. */
import { hash2 } from '../engine/rng';
import type { ZoneDef } from '../world/zones';
import { hexRgb, mix } from './canvas';

type Point = readonly [number, number];
type Layer = Uint8ClampedArray;
type Style = readonly [number, number, string, boolean];
const STYLES: Record<ZoneDef['id'], Style> = {
  city: [72,52,'#78699c',true],
  ruins: [76,66,'#c4a06c',true],
  hisor: [68,62,'#bc8460',true],
  caves: [53,49,'#8575c4',false],
  pamir: [67,47,'#9bb5d0',false],
  lake: [65,42,'#75a7a3',false],
  varzob: [79,43,'#a0927a',false],
  tugai: [69,40,'#a6a16e',false],
  asht: [78,47,'#d5a47e',false],
  under: [59,53,'#898c98',false],
};

/** The same artwork crosses ordinary and hidden walls; the alpha masks never change. */
export function sculptWalls(w: number, h: number, z: ZoneDef, seed: number, front: Layer, back: Layer | undefined, fake?: Layer): void {
  const [stepX,stepY,hue,architecture]=STYLES[z.id];
  const tint=hexRgb(hue);
  for(const rear of [true,false]){
    if (rear && !back) continue;
    const salt=seed+(rear?919:709);
    const at=(x:number,y:number):Layer|undefined=>{
      if(x<0||y<0||x>=w||y>=h)return undefined;
      const i=(y*w+x)*4+3;
      if(rear)return back && back[i]!>0?back:undefined;
      if(front[i]!>0)return front;
      return fake&&fake[i]!>0?fake:undefined;
    };
    const main=rear?back!:front, spare=rear?undefined:fake;
    const f=rear?.86:1;
    const tr=tint[0]!,tg=tint[1]!,tb=tint[2]!;
    // One horizontal run of the same light: the hottest loop of the whole bake.
    const run=(y:number,x0:number,x1:number,k:number,glaze:number)=>{
      const m=1+(k-1)*f, gf=glaze*f;
      for(let i=(y*w+x0)*4,end=(y*w+x1)*4;i<end;i+=4){
        let a=main;
        if(a[i+3]===0){
          if(!spare||spare[i+3]===0)continue;
          a=spare;
        }
        const r=a[i]!,g=a[i+1]!,b=a[i+2]!;
        if(gf===0){
          a[i]=Math.round(Math.min(255,r*m));
          a[i+1]=Math.round(Math.min(255,g*m));
          a[i+2]=Math.round(Math.min(255,b*m));
          continue;
        }
        const value=r>g?(r>b?r:b):(g>b?g:b);
        const t=gf*Math.min(1,value/48),q=1-t;
        a[i]=Math.round(Math.min(255,r*m*q+tr*t));
        a[i+1]=Math.round(Math.min(255,g*m*q+tg*t));
        a[i+2]=Math.round(Math.min(255,b*m*q+tb*t));
      }
    };
    const touch=(x:number,y:number,k:number,glaze=0)=>{
      if(x>=0&&y>=0&&x<w&&y<h)run(y,x,x+1,k,glaze);
    };
    const poly=(pts:readonly Point[],k:number,g=0)=>{
      let lo=Infinity,hi=-Infinity;
      for(const p of pts){if(p[1]<lo)lo=p[1];if(p[1]>hi)hi=p[1];}
      const top=Math.max(0,Math.floor(lo)),bottom=Math.min(h,Math.ceil(hi));
      const xs:number[]=[];
      for(let y=top;y<bottom;y++){
        const yy=y+.5;
        xs.length=0;
        for(let i=0;i<pts.length;i++){
          const a=pts[i]!,b=pts[i+1===pts.length?0:i+1]!;
          if((a[1]<=yy&&b[1]>yy)||(b[1]<=yy&&a[1]>yy))
            xs.push(a[0]+(yy-a[1])*(b[0]-a[0])/(b[1]-a[1]));
        }
        if(xs.length>2)xs.sort((a,b)=>a-b);
        else if(xs.length===2&&xs[0]!>xs[1]!)xs.reverse();
        for(let j=0;j+1<xs.length;j+=2){
          const from=Math.max(0,Math.ceil(xs[j]!-.5)),to=Math.min(w,Math.ceil(xs[j+1]!-.5));
          if(from<to)run(y,from,to,k,g);
        }
      }
    };
    const line=(x:number,y:number,x1:number,y1:number,k:number,g=0)=>{
      x=Math.round(x);y=Math.round(y);x1=Math.round(x1);y1=Math.round(y1);
      const dx=Math.abs(x1-x),dy=-Math.abs(y1-y),sx=x<x1?1:-1,sy=y<y1?1:-1;
      let err=dx+dy;
      for(;;){
        touch(x,y,k,g);if(x===x1&&y===y1)break;
        const e=2*err;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}
      }
    };
    for(let gy=0;gy*stepY<h;gy++)for(let gx=0;gx*stepX<w;gx++){
      const r=(i:number)=>hash2(gx*17+i,gy*19-i,salt+i*31);
      const x=gx*stepX+Math.floor(r(1)*15)-5;
      const y=gy*stepY+Math.floor(r(2)*13)-4;
      const ww=Math.min(w-x,Math.floor(stepX*(.72+r(3)*.23)));
      const hh=Math.min(h-y,Math.floor(stepY*(.74+r(4)*.20)));
      if(ww<20||hh<20)continue;
      let cover=0,all=0;
      for(let v=4;v<hh;v+=8)for(let u=4;u<ww;u+=8){all++;if(at(x+u,y+v))cover++;}
      if(!all||cover/all<(architecture?.75:.42))continue;
      const l=x+3,rr=x+ww-3,t=y+3,b=y+hh-3;
      if(architecture){
        // Recessed panels are intentionally non-emissive and never suggest an open doorway.
        const cx=Math.round((l+rr)/2),shoulder=t+Math.floor(hh*.22);
        const outline:Point[]=z.id==='city'?[[l,t],[rr,t],[rr,b],[l,b]]:
          [[l,shoulder],[cx-8,t+4],[cx,t],[cx+8,t+4],[rr,shoulder],[rr,b],[l,b]];
        poly(outline,1.42,.10);
        const inner:Point[]=z.id==='city'?[[l+3,t+3],[rr-3,t+3],[rr-3,b-3],[l+3,b-3]]:
          [[l+3,shoulder+1],[cx-7,t+8],[cx,t+4],[cx+7,t+8],[rr-3,shoulder+1],[rr-3,b-3],[l+3,b-3]];
        poly(inner,.58);
        poly(inner.map(([u,v]):Point=>[u+1,v+1]),1.30,.07);
        line(l,shoulder,l,b,1.55,.08);line(rr,shoulder,rr,b,.50);
        line(l,b,rr,b,.50);line(l+1,b-1,rr-1,b-1,1.38,.06);
        if(z.id==='city'){
          for(let v=t+9;v<b-3;v+=9){line(l+5,v,rr-5,v,.58);line(l+5,v+1,rr-5,v+1,1.32,.045);}
          if(r(6)>.55)line(cx,t+5,cx,b-5,1.42,.08);
          for(const u of [l+2,rr-2])for(const v of [t+2,b-2])touch(u,v,1.7,.12);
        }else{
          const cy=Math.round((shoulder+b)/2),radius=Math.min(10,Math.floor(hh*.19));
          for(let v=-radius;v<=radius;v++)for(let u=-radius;u<=radius;u++){
            const dist=Math.sqrt(u*u+v*v),angle=Math.atan2(v,u);
            const petal=radius*(.49+.32*Math.abs(Math.cos(angle*(z.id==='ruins'?4:2))));
            if(Math.abs(dist-radius)<.75||Math.abs(dist-petal)<.7)touch(cx+u,cy+v,u+v<0?1.65:.48,.08);
            else if(dist<2)touch(cx+u,cy+v,1.55,.08);
          }
        }
      }else{
        // Fractured broad stone slabs, with a light-facing plane and a shaded flank.
        const cx=Math.round(x+ww*(.37+r(5)*.24)),cy=Math.round(y+hh*(.39+r(6)*.22));
        const q=Math.round(y+hh*(.10+r(7)*.16));
        poly([[l,t+9],[cx-7,t],[rr-5,q],[rr,cy+3],[rr-12,b],[cx-10,b-3],[l,cy+8]],.66);
        poly([[l+2,t+10],[cx-7,t+2],[rr-6,q+2],[cx+2,cy],[l+3,cy+6]],1.50,.12);
        poly([[cx+2,cy],[rr-6,q+2],[rr-2,cy+3],[rr-12,b-2],[cx+1,b-6]],.72,.025);
        poly([[l+3,cy+6],[cx+2,cy],[cx+1,b-6],[cx-10,b-5],[l+3,cy+8]],1.22,.06);
        line(l+3,t+10,cx-7,t+2,1.58,.09);line(cx-7,t+2,rr-6,q+2,1.46,.08);
        line(cx+2,cy,rr-6,q+2,1.38,.07);line(cx+2,cy,cx+1,b-6,.58);
        if(z.id==='varzob'||z.id==='asht'||z.id==='lake'||z.id==='tugai'){
          for(let j=0;j<2;j++){
            const sy=Math.round(y+hh*(.36+j*.18)),bend=Math.round((r(8+j)-.5)*9);
            line(l+6,sy,cx,sy+bend,.73);line(cx,sy+bend,rr-9,sy+bend-2,.72);
            line(l+6,sy+1,cx,sy+bend+1,1.35,.06);
          }
        }else if(z.id==='caves'||z.id==='pamir'){
          if(r(9)>.35){
            poly([[cx-9,t+8],[cx+6,t+6],[cx+2,cy-1],[cx-5,cy+6]],1.36,.16);
            line(cx-9,t+8,cx-5,cy+6,1.46,.12);
          }
        }
      }
    }
  }
}

export function fracturePalette(z: ZoneDef): { core:string; rim:string; glint:string; chip:string } {
  const pale=z.id==='caves'||z.id==='pamir'?'#d4efff':z.id==='under'?'#e5dfed':'#ffe3b1';
  return {core:mix(z.rock[0],'#08050d',.72),rim:mix(z.rock[4],pale,.78),glint:pale,chip:mix(z.rock[3],pale,.45)};
}
