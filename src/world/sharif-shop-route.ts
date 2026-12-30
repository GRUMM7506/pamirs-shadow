import type {RoomDef} from './room';

export const SHARIF_SHOP_ROOM='k_sharif_shop';
export const SHARIF_SHOP_LEGACY_MASK=['111','111'] as const;
// The lower row is solid foundation, not a second playable atlas deck.
export const SHARIF_SHOP_MASK=['111','000'] as const;
export const SHARIF_SHOP_OPEN='fj_sharif_open';
export const SHARIF_SHOP_LAYOUT={
  west:{arch:[29,23,27],shop:[0,6,10]},
  east:{arch:[120,23,27],shop:[89,6,10]},
  start:[45,13],workbench:[43,13],
  arch: {
    westShaft:[25,28],westTreads:[15,18,21,24,26],eastShaft:[129,134],eastTreads:[16,19,22,25],dockFloor:28,
    doubleLedge:[38,50,10],
    crown:[[38,50,10],[51,63,12],[64,68,15],[69,85,12],[86,100,14],[101,111,11],[112,128,13]],
  },
  floor:[[1,23,11],[24,65,14],[66,88,11]],
} as const;

export function isAuthoredSharifShop(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  const shape=r.footprint?.join('/');
  return r.id===SHARIF_SHOP_ROOM&&r.x===-27&&r.y===18&&r.w===3&&r.h===2&&
    (shape===SHARIF_SHOP_MASK.join('/')||shape===SHARIF_SHOP_LEGACY_MASK.join('/'));
}
