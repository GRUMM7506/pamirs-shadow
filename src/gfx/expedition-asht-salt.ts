import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {ASHT_CAMP_LAYOUT,isAuthoredAshtCamp} from '../world/asht-camp-route';
import {ASHT_SALT_LAYOUT,isAuthoredAshtSalt} from '../world/asht-salt-route';
import {CELL_H,type RoomDef} from '../world/room';
import {line} from './bossfx';

const WALL='#',AIR='.';
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const stoneTop=(r:RoomDef,x:number,f:number)=>at(r,x,f)===WALL&&at(r,x,f-1)===AIR;
export const SALT_CRUST='#cbbca0';
const SALT_CHIP='#e0ccb0';
const BANK=28;
type Paint=(c:CanvasRenderingContext2D)=>void;

function crust(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!stoneTop(r,x,f))return;
  const n=hash2(x,f,135),px=x*TILE,py=f*TILE;
  c.fillStyle='#9c876a';c.fillRect(px+1,py-2,10,1);
  c.fillStyle=SALT_CRUST;c.fillRect(px+3+Math.floor(3*n),py-3,3+Math.floor(5*n),1);
  if(n>.42){c.fillStyle=SALT_CHIP;c.fillRect(px+8,py-4,2,1);}
}

export const SALT_PILE='#684f42';
function pile(c:CanvasRenderingContext2D,x:number,top:number,bed:number):void{
  const px=x*TILE+8,py=top*TILE+4,end=bed*TILE+2;
  c.fillStyle='#493e36';c.fillRect(px-4,py,8,end-py);
  c.fillStyle=SALT_PILE;c.fillRect(px-3,py,5,end-py);
  c.fillStyle='#96795d';c.fillRect(px-3,py,1,end-py);
  c.fillStyle='#584b3e';c.fillRect(px-6,end-4,12,3);
}

export function expeditionAshtSaltArchitecture(room:RoomDef):Paint|undefined{
  if(!isAuthoredAshtSalt(room))return;
  return c=>{
    c.save();
    // Thin, irregular salt efflorescence only on the actual exposed banks.
    for(const [l,r,f] of [[66,88,BANK],[18,28,31]] as const)
      for(let x=l;x<=r;x++)if(hash2(x,f,32)>.2)crust(c,room,x,f);
    // Six rear piles are drawn only between a real board/stone bracket and
    // the next actual stone footing; the air pocket and pin stay uncovered.
    for(const x of [32,37,44,49,55,60]){
      if(at(room,x,BANK)!=='=')continue;
      const bed=Array.from({length:15},(_,i)=>BANK+1+i).find(y=>at(room,x,y)===WALL);
      if(bed===undefined)continue;
      pile(c,x,BANK,bed);
      const dx=x===49?-6:6,xx=x*TILE+8;
      c.fillStyle='#aa8b5f';c.fillRect(xx-5,BANK*TILE+3,11,2);
      c.fillStyle='#69533f';line(c,xx+dx,BANK*TILE+5,xx,BANK*TILE+17,3);
    }
    // Connect the bell wall to the actual bed; neither the air cavity nor the
    // bottom opening is painted over. The roof has the deck piles above it.
    const [left,top,right,bottom]=ASHT_SALT_LAYOUT.air;
    for(const x of [left-1,right+1]){
      const foot=ASHT_SALT_LAYOUT.water[3]+1;
      if(at(room,x,top-1)===WALL&&at(room,x,bottom+1)===WALL&&at(room,x,foot)===WALL)
        pile(c,x,bottom+1,foot);
    }
    c.restore();
  };
}

function joined(camp:RoomDef,salt:RoomDef):boolean{
  if(!isAuthoredAshtCamp(camp)||!isAuthoredAshtSalt(salt)||!camp.secret||!salt.secret||
      camp.x!==salt.x+salt.w||camp.y!==salt.y+1)return false;
  const [x,top,end]=ASHT_CAMP_LAYOUT.salt;
  for(let y=top;y<=end;y++)if(at(camp,x,y)!==AIR||at(salt,89,y+CELL_H)!==AIR)return false;
  return true;
}
export function isAshtSaltPreviewPair(from:RoomDef,to:RoomDef,i:number,j:number):boolean{
  return (i===-1&&j===0&&joined(from,to))||(i===3&&j===1&&joined(to,from));
}
export function expeditionAshtSaltApron(room:RoomDef,from:RoomDef|undefined,dx:number):Paint|undefined{
  if(!from||dx!==-1||!joined(from,room))return;
  return c=>{c.save();crust(c,room,87,BANK);crust(c,room,88,BANK);c.restore();};
}
