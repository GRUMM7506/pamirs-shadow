import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {atlas,expedition} from '../../world/expedition-mode';
import {getRoom} from '../../world/world';
import type {RoomDef} from '../../world/room';
import {RIM_NEON_ROAD_ROOM} from '../../world/neon-rim-road-route';
import {RIM_NEON_END_ROOM,RIM_NEON_END_RECEIPT,RIM_NEON_END_LAYOUT as L} from '../../world/neon-rim-end-route';
import {neonEndLinked,neonEndSaveMounted,neonEndLocalPaid,neonEndLocalVisit,neonEndTravelReady} from '../../story/expedition-neon-end-route';
import {CAMP_REST_WORDS} from '../../story/expedition-pamir-camp';
import {drawNeonEndSamovar} from '../../gfx/expedition-city-neon-end';
import type {Play} from '../play';
import {SavePoint,prompt} from './items';
export function neonEndMounted(p:Pick<Play,'def'|'map'>,road:RoomDef|undefined=getRoom(RIM_NEON_ROAD_ROOM)){
 if(!neonEndSaveMounted(p.def)||!neonEndLinked(p.def,road))return false;
 const[x,y]=L.samovar;
 for(let j=y-4;j<=y;j++)for(let i=x-3;i<=x+4;i++)if(p.map.raw(i,j)!==T.EMPTY)return false;
 for(let i=x-3;i<=x+4;i++)if(p.map.raw(i,y+1)!==T.SOLID)return false;
 return true;
}
export function localNeonEndVisit(p:Play){return neonEndLocalVisit(p.save,(p.slot<0||p.disposablePreview)&&p.neonEndPreviewApproach===true);}
export function neonEndGrounded(p:Play){const q=p.player;return !p.deathT&&!p.respawnT&&p.hp>0&&q.state==='normal'&&q.onGround&&q.body.vy>=0&&q.bottom===(L.samovar[1]+1)*TILE&&!p.map.touches(q.x,q.y,q.body.w,q.body.h,T.WATER)&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
export class NeonEndSavePoint extends SavePoint{
 constructor(tx:number,ty:number,id:string,private readonly road=getRoom(RIM_NEON_ROAD_ROOM)){super(tx,ty,id);}
 protected activeScope(p:Play){return expedition&&!atlas&&!p.rush;}
 protected override persistRest(p:Play){if(p.slot>=0&&!p.disposablePreview)super.persistRest(p);}
 protected override canRest(p:Play){return p.ents.includes(this)&&this.saveId===RIM_NEON_END_ROOM&&this.activeScope(p)&&localNeonEndVisit(p)&&neonEndMounted(p,this.road)&&neonEndGrounded(p)&&Math.abs(p.player.cx-this.cx)<36;}
 override rest(p:Play){
  if(p.modal||!p.input.pressed('up')||!this.canRest(p))return;
  if(!neonEndLocalPaid(p.save)&&p.slot>=0&&!p.disposablePreview)p.save.flags[RIM_NEON_END_RECEIPT]=1;
  p.player.air=MOVE.airMax;p.input.consume();super.rest(p);
 }
 override arrive(p:Play){
  if(!p.ents.includes(this)||!this.activeScope(p)||!neonEndMounted(p,this.road)||!neonEndTravelReady(p.save,getRoom))return;
  p.player.air=MOVE.airMax;
  if(p.slot<0||p.disposablePreview){p.hp=p.maxHearts;p.light=p.save.lightMax;return;}
  super.arrive(p);
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){
  if(!this.activeScope(p)||!neonEndMounted(p,this.road))return;
  drawNeonEndSamovar(c,x+this.w/2,y+this.h,p.time);
  if(!this.sitting&&this.canRest(p)&&!p.modal)prompt(p,x+this.w/2,y-24,CAMP_REST_WORDS[p.game.settings.lang].prompt);
 }
}
