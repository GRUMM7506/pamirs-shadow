import {TILE} from '../config';
import {isAuthoredPostBasket,POST_BASKET_LAYOUT} from '../world/expedition-post-basket';
import {REED_LAYOUT as R,isAuthoredReedBundles} from '../world/reed-bundles-route';
import {SPLIT_LAYOUT as S,isAuthoredSplit} from '../world/split-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Paint=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const tile=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];

export function reedBundlesArchitecture(r:RoomDef,base?:Paint):Paint|undefined{
  const baskets=isAuthoredPostBasket(r)&&tile(r,POST_BASKET_LAYOUT.reeds[0],POST_BASKET_LAYOUT.reeds[2])==='.';
  const reeds=isAuthoredReedBundles(r);
  const split=isAuthoredSplit(r);
  if(!baskets&&!reeds&&!split)return base;
  return (c,lights)=>{
    base?.(c,lights);c.save();
    if(baskets){
      const a=R.basketCabin,right=a.x+a.w-1;
      for(let f=a.y+a.dy-1;f<=a.y;f++){
        if(tile(r,right,f)!=='.'||tile(r,right+1,f)!=='#')continue;
        const x=(right+1)*TILE-6,y=f*TILE;
        c.fillStyle='#323b32';c.fillRect(x,y,6,TILE);
        c.fillStyle='#636855';c.fillRect(x+3,y,2,TILE);
        if(f%5===0){c.fillStyle='#9a8163';c.fillRect(x-3,y+9,8,4);}
      }
    }
    if(split){
      for(const [l,right,f] of S.boards)for(const tx of [l,right]){
        if(tile(r,tx,f)!=='='||tile(r,tx,S.floor[2])!=='#')continue;
        const px=tx*TILE+7,y=f*TILE,feet=S.floor[2]*TILE;
        c.fillStyle='#40473c';c.fillRect(px,y+3,4,feet-y-3);
        c.fillStyle='#6d7053';c.fillRect(px+2,y+4,1,feet-y-4);
        c.fillStyle='#585e4e';c.fillRect(px-3,feet-3,9,3);
      }
      const [l,right]=S.shaft.span;
      const tail=S.shaft.treads.at(-1)!,foot=S.floor[2],post=right-1;
      // The final shaft brace rests on the dry lip beside the ford.
      if(tile(r,post,tail)==='='&&tile(r,post,foot)==='#'){
        const px=post*TILE+8,y=tail*TILE,baseY=foot*TILE;
        c.fillStyle='#41483b';c.fillRect(px,y+3,5,baseY-y-3);
        c.fillStyle='#737863';c.fillRect(px+1,y+4,2,baseY-y-4);
        c.fillStyle='#5b6251';c.fillRect(px-3,baseY-4,10,4);
      }
      for(const f of S.shaft.treads)for(const [x,d] of [[l,-1],[right,1]] as const){
        if(tile(r,x,f)!=='='||tile(r,x+d,f+1)!=='#')continue;
        const px=(x+(d>0?1:0))*TILE,py=f*TILE;
        c.fillStyle='#43493e';c.fillRect(px-(d>0?8:2),py+4,10,5);
        c.fillStyle='#8f876b';c.fillRect(px-(d>0?4:1),py+6,2,2);
      }
    }
    if(reeds){
      if(tile(r,S.reed.reed[0],S.reed.reed[2])==='.'){
        for(const a of [S.reedUpper,S.reedLower]){
          const col=a.x+a.w-1;
          for(let f=a.y+a.dy-1;f<a.y;f++){
            if(tile(r,col,f)!=='.'||tile(r,col+1,f)!=='#')continue;
            const x=(col+1)*TILE-6,y=f*TILE;
            c.fillStyle='#303b32';c.fillRect(x,y,6,TILE);
            c.fillStyle='#66745b';c.fillRect(x+3,y,1,TILE);
            if(f%5===0){c.fillStyle='#91816a';c.fillRect(x-2,y+10,9,4);}
          }
        }
      }
      for(const [left,right,f] of R.recovery){
        // A narrow rear knee ends on the stone bed below the real water
        // line. It never reads as another platform or a floating block.
        for(const x of [left,right]){
          if(tile(r,x,f)!=='='||tile(r,x,R.pool.bed)!=='#')continue;
          const px=x*TILE+7,y=f*TILE,bed=R.pool.bed*TILE;
          c.fillStyle='#424b3d';c.fillRect(px,y+4,4,bed-y-4);
          c.fillStyle='#777660';c.fillRect(px+1,y+5,1,bed-y-5);
          c.fillStyle='#565e4f';c.fillRect(px-3,bed-4,9,4);
        }
      }
      const [nl,nr]=R.north.span;
      for(const f of R.north.treads)for(const [x,d] of [[nl,-1],[nr,1]] as const){
        if(tile(r,x,f)!=='='||tile(r,x+d,f+1)!=='#')continue;
        const px=(x+(d>0?1:0))*TILE,y=f*TILE;
        c.fillStyle='#404a3c';c.fillRect(px-(d>0?8:2),y+3,10,5);
        c.fillStyle='#6d725a';c.fillRect(px-(d>0?4:1),y+6,5,6);
        c.fillStyle='#a38863';c.fillRect(px-(d>0?3:0),y+7,2,2);
      }
      // The bottom boarding tread stands over the solid west shelf;
      // this short foot is distinct from the long headroom of the shaft.
      const bottom=R.north.treads.at(-1)!;
      const shelf=R.west[2],postX=nr-1;
      if(tile(r,postX,bottom)==='='&&tile(r,postX,shelf)==='#'){
        const px=postX*TILE+9,y=bottom*TILE,feet=shelf*TILE;
        c.fillStyle='#434c3e';c.fillRect(px,y+3,4,feet-y-3);
        c.fillStyle='#74725b';c.fillRect(px+1,y+4,1,feet-y-4);
        c.fillStyle='#5e6350';c.fillRect(px-3,feet-4,9,4);
      }
      const [dl,dr,deck]=R.drawingDeck;
      for(const x of [dl,dr])if(tile(r,x,deck)==='='&&tile(r,x,R.drawingFloor[2])==='#'){
        const px=x*TILE+4,y=deck*TILE,bed=R.drawingFloor[2]*TILE;
        c.fillStyle='#414a3e';c.fillRect(px,y+3,5,bed-y-3);
        c.fillStyle='#686353';c.fillRect(px+2,y+4,1,bed-y-4);
        c.fillStyle='#596252';c.fillRect(px-3,bed-4,11,4);
      }
      const [tx,ty]=R.drawing,x=(tx-4)*TILE,y=(ty-3)*TILE+9;
      if(tile(r,tx,ty+1)==='#'&&tile(r,tx,ty)==='.'){
        // The sign describes the same bend visible on this old chalked
        // slab: the spit, then the short wet-foot marks, never a map arrow.
        c.fillStyle='#3a4839';c.fillRect(x,y,56,35);
        c.fillStyle='#52604a';c.fillRect(x+2,y+2,52,31);
        c.fillStyle='#625e44';c.fillRect(x+28,y+12,11,7);
        c.fillRect(x+35,y+16,7,7);
        for(const [x0,y0,x1,y1] of [[4,9,16,13],[16,13,23,23],[23,23,36,25],[36,25,49,19]] as const){
          c.fillStyle='#98a5a0';line(c,x+x0,y+y0,x+x1,y+y1,2);
        }
        c.fillStyle='#b8aa85';for(let i=0;i<3;i++)c.fillRect(x+21+i*4,y+14+i*2,2,3);
      }
      for(const [tx,fy] of [[20,8],[44,8],[55,8]] as const){
        if(tile(r,tx,fy)!=='#'||tile(r,tx,fy-1)!=='.')continue;
        const bx=tx*TILE+5,by=fy*TILE;
        for(let i=0;i<5;i++){
          c.fillStyle=i%2?'#7f8452':'#556f4c';line(c,bx+i,by,bx+i*3-4,by-8-(i%3)*4);
        }
      }
    }
    c.restore();
  };
}
