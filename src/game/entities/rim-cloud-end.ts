import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {atlas,expedition} from '../../world/expedition-mode';
import {getRoom} from '../../world/world';
import type {RoomDef} from '../../world/room';
import {RIM_CLOUD_ROAD_ROOM} from '../../world/cloud-rim-road-route';
import {RIM_CLOUD_END_ROOM,RIM_CLOUD_END_RECEIPT,RIM_CLOUD_END_LAYOUT as L} from '../../world/cloud-rim-end-route';
import {cloudEndLinked,cloudEndSaveMounted,cloudEndLocalPaid,cloudEndTravelReady} from '../../story/expedition-cloud-end-route';
import {cloudRoadEarned} from '../../story/expedition-cloud-road-route';
import {CAMP_REST_WORDS} from '../../story/expedition-pamir-camp';
import {drawCloudEndSamovar} from '../../gfx/expedition-asht-cloud-end';
import type {Play} from '../play';
import {SavePoint,prompt} from './items';
export function cloudEndMounted(p:Pick<Play,'def'|'map'>,road:RoomDef|undefined=getRoom(RIM_CLOUD_ROAD_ROOM)){
 if(!cloudEndSaveMounted(p.def)||!cloudEndLinked(p.def,road))return false;
 const[x,y]=L.samovar;
 for(let j=y-4;j<=y;j++)for(let i=x-3;i<=x+4;i++)if(p.map.raw(i,j)!==T.EMPTY)return false;
 for(let i=x-3;i<=x+4;i++)if(p.map.raw(i,y+1)!==T.SOLID)return false;
 return true;
}
export function localCloudEndVisit(p:Play){return cloudRoadEarned(p.save)&&Array.isArray(p.save.visited)&&p.save.visited.includes(RIM_CLOUD_ROAD_ROOM)&&p.save.visited.includes(RIM_CLOUD_END_ROOM);}
export function cloudEndGrounded(p:Play){const q=p.player;return !p.deathT&&!p.respawnT&&p.hp>0&&q.state==='normal'&&q.onGround&&q.body.vy>=0&&q.bottom===(L.samovar[1]+1)*TILE&&!p.map.touches(q.x,q.y,q.body.w,q.body.h,T.WATER)&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
export class CloudEndSavePoint extends SavePoint{
 constructor(tx:number,ty:number,id:string,private readonly road=getRoom(RIM_CLOUD_ROAD_ROOM)){super(tx,ty,id);}
 protected activeScope(p:Play){return expedition&&!atlas&&!p.rush;}
 protected override persistRest(p:Play){if(!p.disposablePreview)super.persistRest(p);}
 protected override canRest(p:Play){return p.ents.includes(this)&&this.saveId===RIM_CLOUD_END_ROOM&&this.activeScope(p)&&localCloudEndVisit(p)&&cloudEndMounted(p,this.road)&&cloudEndGrounded(p)&&Math.abs(p.player.cx-this.cx)<36;}
 override rest(p:Play){if(p.modal||!p.input.pressed('up')||!this.canRest(p))return;if(!cloudEndLocalPaid(p.save)&&p.slot>=0&&!p.disposablePreview)p.save.flags[RIM_CLOUD_END_RECEIPT]=1;p.player.air=MOVE.airMax;p.input.consume();super.rest(p);}
 override arrive(p:Play){if(!p.ents.includes(this)||!this.activeScope(p)||!cloudEndMounted(p,this.road)||!cloudEndTravelReady(p.save,getRoom))return;p.player.air=MOVE.airMax;if(p.disposablePreview){p.hp=p.maxHearts;p.light=p.save.lightMax;return;}super.arrive(p);}
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!this.activeScope(p)||!cloudEndMounted(p,this.road))return;drawCloudEndSamovar(c,x+this.w/2,y+this.h,p.time);if(!this.sitting&&this.canRest(p))prompt(p,x+this.w/2,y-12,CAMP_REST_WORDS[p.game.settings.lang].prompt);}
}
