import type {SaveData} from '../game/save';
import type {RoomDef} from '../world/room';
import {SHARIF_SHOP_LAYOUT,SHARIF_SHOP_ROOM} from '../world/sharif-shop-route';
import {sharifShopOpened,sharifShopPairLinked} from './expedition-sharif-shop-receipt';

export function sharifShopCheckpointReady(s:Pick<SaveData,'flags'|'visited'>,
  shop:RoomDef|undefined,arch:RoomDef|undefined):boolean {
  if(!s.visited.includes(SHARIF_SHOP_ROOM)||!sharifShopOpened(s.flags)||!shop||!sharifShopPairLinked(arch,shop,'west'))return false;
  const [x,y]=SHARIF_SHOP_LAYOUT.start;
  const starts=shop.ents?.filter(e=>e.type==='start');
  return starts?.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&shop.rows[y+1]?.[x]==='#'&&
    shop.rows[y]?.[x]==='.'&&shop.rows[y-1]?.[x]==='.';
}
