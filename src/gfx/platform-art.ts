/** Deterministic regional platforms. The continuous top edge is never removed. */
import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { ZONES, type ZoneId } from '../world/zones';
import { mix } from './canvas';
import { Pix } from './pixels';

export const PLATFORM_VARIANTS = 24;
type Surface = readonly [string,string,string,string,string,string];
const MATERIALS: Record<ZoneId, Surface> = {
  city: ['#a2f2e6','#3fe0d0','#4a4268','#252039','#171228','#8a82b0'],
  varzob: ['#e8b070','#ba8451','#8d603d','#533926','#30251f','#b8a177'],
  lake: ['#ddc9a0','#9ba8a0','#52706b','#2e4749','#1c2e36','#a0c5bc'],
  ruins: ['#fff0c0','#e4bd78','#a8784a','#69462d','#392417','#c49862'],
  caves: ['#e0c094','#ac8c66','#79614f','#45383c','#251c2a','#b8a487'],
  pamir: ['#ffffff','#dce8f5','#8190a1','#495569','#283442','#bccfe0'],
  hisor: ['#e0a070','#ae7149','#8e5335','#502d22','#2c1b1c','#a69aa2'],
  tugai: ['#e8d088','#c4a05c','#9b783c','#654821','#382817','#d4bd80'],
  asht: ['#f0c888','#cda16c','#a37044','#66422c','#39261c','#e6d2bc'],
  under: ['#d0ced8','#91929c','#555761','#2d2e36','#13141b','#a6a6ae'],
};

export function platformEdge(zid: ZoneId): string {
  return MATERIALS[zid][0];
}

export function platformPixels(zid: ZoneId, left: boolean, right: boolean, variant: number, moving = false): Pix {
  const v = ((variant % PLATFORM_VARIANTS) + PLATFORM_VARIANTS) % PLATFORM_VARIANTS;
  const [edge,cap,body,shade,deep,detail] = MATERIALS[zid];
  const p = new Pix(TILE, moving ? 8 : TILE);
  const top = moving ? mix(ZONES[zid].top[0], '#ffffff', .4) : edge;
  const lip = moving ? ZONES[zid].top[0] : cap;
  const kind = v % 4;
  const n = (x: number,y: number) => hash2(x,y,v*61+109);
  p.rect(0,0,TILE,1,top);
  p.rect(0,1,TILE,1,lip);
  p.rect(0,2,TILE,3,body);
  p.rect(0,5,TILE,1,shade);
  for(let x=0;x<TILE;x++){
    const length = moving ? 2 : 1 + (kind===2 && x>=4 && x<12 ? 2 : n(x>>2,20)>.62 ? 1 : 0);
    for(let k=0;k<length;k++)p.set(x,6+k,k===length-1?deep:shade);
    if(n(x,11)>.74)p.set(x,1,mix(lip,top,.28));
    if(n(x>>1,15)>.65)p.set(x,2,mix(body,cap,.26));
  }
  switch(zid){
    case 'city':
      p.rect(0,3,TILE,1,shade);
      p.rect(0,4,TILE,1,mix(ZONES.city.top[2],deep,.42));
      for(let x=2+(v%3);x<15;x+=5){p.set(x,2,detail);p.set(x,3,deep);}
      if(kind===1)p.line(2,5,6,2,detail);
      if(kind===3)p.line(9,2,13,5,detail);
      break;
    case 'ruins':
      for(let x=3+(v%5);x<TILE-1;x+=7){p.set(x,2,shade);p.set(x,3,deep);p.set(x+1,4,mix(body,cap,.5));}
      if(kind===0||kind===2){
        for(let x=3;x<13;x+=4){p.set(x,3,detail);p.set(x-1,4,shade);p.set(x+1,4,shade);}
      }else p.line(3,3,7,4,mix(shade,body,.3));
      break;
    case 'pamir':
      for(let x=0;x<TILE;x++){
        if(n(x>>1,25)>.58)p.set(x,2,mix(cap,edge,.42));
        if(n(x,22)>.8)p.set(x,3,detail);
      }
      for(let x=3+(v%4);x<14;x+=7){p.set(x,4,deep);p.set(x+1,4,detail);}
      if(!moving && kind===2){p.rect(5,7,2,3,detail);p.set(5,10,mix(detail,shade,.5));}
      break;
    case 'under':
      p.line(2+(v%4),2,6+(v%4),4,deep);
      p.line(8,3,12,4,shade);p.set(10+(v%3),2,detail);
      break;
    default: {
      const seam=4+(v%5);
      for(let x=seam;x<TILE-1;x+=8){p.rect(x,2,1,3,shade);p.set(x-1,2,detail);}
      for(let i=0;i<3;i++){
        const x=1+Math.floor(n(i,31)*11), y=2+i;
        const len=2+Math.floor(n(i,32)*3);
        p.rect(x,y,Math.min(len,15-x),1,mix(body,i===1?shade:cap,.52));
      }
      if(zid==='caves'||zid==='hisor'||zid==='tugai'){
        const band=3+(v%4)*3;
        const metal=zid==='hisor'?'#46414a':zid==='tugai'?'#bda16b':'#bba37b';
        p.rect(band,2,2,4,metal);p.set(band,3,detail);p.set(band+1,4,shade);
      }
      if(zid==='lake')for(let x=1;x<15;x++)if(n(x>>1,42)>.65)p.set(x,5,mix(shade,'#6e9489',.55));
      if(zid==='asht'&&kind===3)p.rect(4,3,4,1,'#e1c19b');
      break;
    }
  }
  // End caps and braces stay inside the original tile footprint.
  if(left){p.rect(0,2,1,4,shade);p.set(1,3,detail);}
  if(right){p.rect(15,2,1,4,deep);p.set(14,3,detail);}
  if(!moving){
    for(const side of [0,1]){
      if(!(side===0?left:right))continue;
      const x=side===0?2:13, dir=side===0?1:-1, h=3+(kind%3);
      p.rect(x,6,2,h,shade);p.rect(x,6,1,h-1,body);
      p.line(x+dir,6+h-2,x+dir*4,6,shade);p.set(x,6,detail);
    }
  }else for(let x=3+(v%3);x<14;x+=7){p.set(x,6,detail);p.set(x+1,6,deep);}
  return p;
}

const cache = new Map<string, HTMLCanvasElement>();
export function platformTile(zid: ZoneId, left: boolean, right: boolean, v: number, moving = false): HTMLCanvasElement {
  const key = `${zid}:${+left}${+right}:${v}:${+moving}`;
  const hit=cache.get(key);
  if(hit)return hit;
  const c=platformPixels(zid,left,right,v,moving).toCanvas();
  if(cache.size>=256){
    const oldest=cache.keys().next().value;
    if(oldest!==undefined)cache.delete(oldest);
  }
  cache.set(key,c);
  return c;
}
