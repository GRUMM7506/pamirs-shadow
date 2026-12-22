import { TILE } from '../config';
import { CELL_H, CELL_W, type RoomDef } from '../world/room';
import { isAuthoredSharifArch, SHARIF_ARCH_ROOM } from '../world/sharif-arch-route';
import { isAuthoredSharifShop, SHARIF_SHOP_LAYOUT, SHARIF_SHOP_OPEN, SHARIF_SHOP_ROOM } from '../world/sharif-shop-route';
import { sharifBootProof } from './expedition-sharif-boot';

export { SHARIF_SHOP_OPEN };
export type SharifShopBranch='west'|'east';

export function sharifShopOpened(flags: Readonly<Record<string, unknown>>): boolean {
  return sharifBootProof(flags[SHARIF_SHOP_OPEN]);
}

export function isSharifShopPair(from: RoomDef,to: RoomDef): boolean {
  return (from.id===SHARIF_ARCH_ROOM&&to.id===SHARIF_SHOP_ROOM)||
    (from.id===SHARIF_SHOP_ROOM&&to.id===SHARIF_ARCH_ROOM);
}

/** The reciprocal stroke and its floor must exist at the atlas position;
 * registering the same room ID or a clear-looking mouth is not enough. */
export function sharifShopPairLinked(arch: RoomDef|undefined,shop: RoomDef|undefined,branch: SharifShopBranch): boolean {
  if(!arch||!shop||!isAuthoredSharifArch(arch)||!isAuthoredSharifShop(shop))return false;
  const {arch:[ax,at,ab],shop:[sx,st,sb]}=SHARIF_SHOP_LAYOUT[branch];
  const offset=(shop.y-arch.y)*CELL_H, step=branch==='west'?1:-1;
  if(arch.x*CELL_W+ax+step!==shop.x*CELL_W+sx||at!==offset+st||ab!==offset+sb||
      arch.rows[ab+1]?.[ax]!=='#'||shop.rows[sb+1]?.[sx]!=='#')return false;
  const flag=branch==='west'?SHARIF_SHOP_OPEN:'ab:double';
  for(const [def,x,t,b] of [[arch,ax,at,ab],[shop,sx,st,sb]] as const){
    for(let y=t;y<=b;y++)if(def.rows[y]?.[x]!=='.')return false;
    const gates=def.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)??[];
    if(gates.length!==1||gates[0]?.flag!==flag||gates[0]?.h!==b-t+1||(gates[0]?.w??1)!==1)return false;
  }
  return true;
}

/** Called only by the actual body crossing handler. A saved room, preview,
 * position override or bare room load has no source history to offer here. */
export function sharifShopCrossedBranch(from: RoomDef,to: RoomDef,dir: 'l'|'r'|'u'|'d',
  oldX:number,newX:number,newY:number): SharifShopBranch|null {
  if(!isSharifShopPair(from,to)||(dir!=='l'&&dir!=='r'))return null;
  const fromArch=from.id===SHARIF_ARCH_ROOM;
  const branch=(fromArch?dir==='r':dir==='l')?'west':'east';
  const [x,top,bottom]=SHARIF_SHOP_LAYOUT[branch][fromArch?'arch':'shop'];
  const pilotY=Math.floor(newY/TILE);
  if(pilotY<top||pilotY>bottom||!sharifShopPairLinked(fromArch?from:to,fromArch?to:from,branch))return null;
  const plane=(x+(dir==='r'?1:0))*TILE;
  return (dir==='r'?oldX<=plane&&newX>=plane:oldX>=plane&&newX<=plane)&&oldX!==newX?branch:null;
}
