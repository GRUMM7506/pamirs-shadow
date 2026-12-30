import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {atlas,expedition} from '../../world/expedition-mode';
import {getRoom} from '../../world/world';
import type {RoomDef} from '../../world/room';
import {RIM_RIVER_ROAD_ROOM} from '../../world/river-rim-road-route';
import {RIM_RIVER_END_ROOM,RIM_RIVER_END_RECEIPT,RIM_RIVER_END_LAYOUT as L} from '../../world/river-rim-end-route';
import {riverEndLinked,riverEndSaveMounted,riverEndLocalPaid,riverEndTravelReady} from '../../story/expedition-river-end-route';
import {riverRoadEarned} from '../../story/expedition-river-road-route';
import {CAMP_REST_WORDS} from '../../story/expedition-pamir-camp';
import {drawRiverEndSamovar} from '../../gfx/expedition-tugai-river-end';
import type {Play} from '../play';import {SavePoint,prompt} from './items';
export function riverEndMounted(p:Pick<Play,'def'|'map'>,road:RoomDef|undefined=getRoom(RIM_RIVER_ROAD_ROOM)){if(!riverEndSaveMounted(p.def)||!riverEndLinked(p.def,road))return false;const[x,y]=L.samovar;for(let j=y-2;j<=y;j++)for(let i=x-3;i<=x+3;i++)if(p.map.raw(i,j)!==T.EMPTY)return false;for(let i=x-3;i<=x+3;i++)if(p.map.raw(i,y+1)!==T.SOLID)return false;return true;}
export function localVisit(p:Play){return riverRoadEarned(p.save)&&Array.isArray(p.save.visited)&&p.save.visited.includes(RIM_RIVER_ROAD_ROOM)&&p.save.visited.includes(RIM_RIVER_END_ROOM);}
export function grounded(p:Play){const q=p.player;return !p.deathT&&!p.respawnT&&p.hp>0&&q.state==='normal'&&q.onGround&&q.body.vy>=0&&q.bottom===33*TILE&&!p.map.touches(q.x,q.y,q.body.w,q.body.h,T.WATER)&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
export class RiverEndSavePoint extends SavePoint{
 constructor(tx:number,ty:number,id:string,private readonly road=getRoom(RIM_RIVER_ROAD_ROOM)){super(tx,ty,id);}
 protected activeScope(p:Play){return expedition&&!atlas&&!p.rush;}
 protected override persistRest(p:Play){if(!p.disposablePreview)super.persistRest(p);}
 protected override canRest(p:Play){return p.ents.includes(this)&&this.saveId===RIM_RIVER_END_ROOM&&this.activeScope(p)&&localVisit(p)&&riverEndMounted(p,this.road)&&grounded(p)&&Math.abs(p.player.cx-this.cx)<36;}
 override rest(p:Play){if(p.modal||!p.input.pressed('up')||!this.canRest(p))return;if(!riverEndLocalPaid(p.save)&&p.slot>=0&&!p.disposablePreview)p.save.flags[RIM_RIVER_END_RECEIPT]=1;p.player.air=MOVE.airMax;p.input.consume();super.rest(p);}
 override arrive(p:Play){if(!p.ents.includes(this)||!this.activeScope(p)||!riverEndMounted(p,this.road)||!riverEndTravelReady(p.save,getRoom))return;p.player.air=MOVE.airMax;if(p.disposablePreview){p.hp=p.maxHearts;p.light=p.save.lightMax;return;}super.arrive(p);}
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!this.activeScope(p)||!riverEndMounted(p,this.road))return;drawRiverEndSamovar(c,x+this.w/2,y+this.h,p.time);if(!this.sitting&&this.canRest(p))prompt(p,x+this.w/2,y-12,CAMP_REST_WORDS[p.game.settings.lang].prompt);}
}
