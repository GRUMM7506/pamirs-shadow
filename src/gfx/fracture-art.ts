/** Visible branching cracks, only for actual breakable tiles. */
import { TILE } from '../config';
import { ZONES, type ZoneId } from '../world/zones';
import { Pix } from './pixels';
import { fracturePalette } from './terrain-relief';

export const FRACTURE_VARIANTS=4;
export function fracturePixels(id: ZoneId, variant: number): Pix {
  const p=new Pix(TILE,TILE);
  const {core,rim,glint,chip}=fracturePalette(ZONES[id]);
  const flip=(variant&1)!==0,skew=(variant&2)!==0;
  const X=(x:number)=>flip?15-x:x;
  const branch=(pts:readonly (readonly [number,number])[],th=1)=>{
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1]!,b=pts[i]!;
      p.line(X(a[0]+1),a[1],X(b[0]+1),b[1],rim);
      p.line(X(a[0]),a[1],X(b[0]),b[1],core,th);
    }
  };
  const mid=skew?9:7;
  branch([[4,1],[6,4],[mid,7],[mid-2,10],[7,14]],2);
  branch([[mid,7],[11,5],[13,2]]);
  branch([[mid-2,10],[3,11],[1,13]]);
  branch([[mid,7],[12,9],[14,12]]);
  p.set(X(7),4,glint);p.set(X(mid+1),7,glint);p.set(X(mid-1),11,glint);
  p.set(X(12),8,chip);p.set(X(3),3,chip);p.set(X(10),12,chip);
  return p;
}
const cache=new Map<string,HTMLCanvasElement>();
export function fractureTile(id: ZoneId, variant: number):HTMLCanvasElement {
  const v=variant%FRACTURE_VARIANTS,key=`${id}:${v}`;
  const hit=cache.get(key);if(hit)return hit;
  const c=fracturePixels(id,v).toCanvas();cache.set(key,c);return c;
}
