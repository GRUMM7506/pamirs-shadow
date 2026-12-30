import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {shiftCacheQuietFrame,shiftCacheSurveyFrame,shiftCacheSheetFrame} from '../../gfx/fann-shift-cache';
import {shiftCacheLinked,shiftCachePaid,shiftCacheDiscovered} from '../../story/expedition-shift-cache-route';
import {shiftRoadAllows} from '../../story/expedition-shift-road-route';
import {RIM_SHIFT_CACHE_ROOM,RIM_SHIFT_CACHE_RECEIPT,RIM_SHIFT_CACHE_LAYOUT as L,isAuthoredRimShiftCache} from '../../world/shift-rim-cache-route';
import {RIM_SHIFT_ROAD_ROOM,isAuthoredRimShiftRoad} from '../../world/shift-rim-road-route';
import {getRoom} from '../../world/world';
import type {RoomDef} from '../../world/room';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {kilnRayClear} from './rim-kiln-road-trial';
type Phase='idle'|'echo'|'quiet'|'lit'|'flight'|'armed';
const center=(x:number)=>(x+.5)*TILE,cream='#d6d1c0';
const words={
 ru:{tap:'Проверить крепление',quiet:'Два отзвука. У третьей балки тишина.',lit:'На камне проступила старая высотная засечка.',claim:'Прочитать листок смены',paid:'Кабк, Хомӯш, Чароғак: домой все вместе. +50 монет.',done:'Кабк, Хомӯш, Чароғак: домой все вместе.'},
 tg:{tap:'Пайвандро бисанҷ',quiet:'Ду акси садо. Назди болори сеюм хомӯшист.',lit:'Дар санг нишонаи кӯҳнаи баландӣ намудор шуд.',claim:'Варақи навбатро бихон',paid:'Кабк, Хомӯш, Чароғак: ба хона ҳама якҷо. +50 танга.',done:'Кабк, Хомӯш, Чароғак: ба хона ҳама якҷо.'},
 en:{tap:'Test the fastening',quiet:'Two echoes. Silence at the third beam.',lit:'An old survey notch appears on the stone.',claim:'Read the crew sheet',paid:'Kabk, Khomush, Charoghak: home together. +50 coins.',done:'Kabk, Khomush, Charoghak: home together.'}
} as const;
export function shiftCacheSeamMounted(p:Pick<Play,'def'|'map'>,cache:RoomDef|undefined=getRoom(RIM_SHIFT_CACHE_ROOM)){
 if(!isAuthoredRimShiftRoad(p.def)||!shiftCacheLinked(cache,p.def))return false;
 const [x,y]=L.control;if(p.map.raw(x,y)!==T.EMPTY||p.map.raw(x,y-1)!==T.EMPTY||p.map.raw(x,y+1)!==T.SOLID)return false;
 for(const [l,r,f] of [L.roadDrop,L.beam])for(let i=l;i<=r;i++)if(p.map.raw(i,f)!==T.ONEWAY)return false;
 return true;
}
export function shiftCacheClaimMounted(p:Pick<Play,'def'|'map'>,road:RoomDef|undefined=getRoom(RIM_SHIFT_ROAD_ROOM)){
 const [x,y]=L.claim;return isAuthoredRimShiftCache(p.def)&&shiftCacheLinked(p.def,road)&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
export class RimShiftCacheSeam extends Entity{
 private mode:Phase='idle';private ticks=0;private heard=0;private exposure=0;private doubled=false;private priorAvail=false;private priorX=0;private priorFeet=0;private priorStand=false;private flight=0;private armedT=0;
 get phase(){return this.mode;}get heardCount(){return this.heard;}get echoTicks(){return this.ticks;}get lightTicks(){return this.exposure;}get doubleWitness(){return this.doubled;}get gateReady(){return this.mode==='armed';}
 constructor(private readonly replayCache?:RoomDef){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 private ground(p:Play){const q=p.player;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0;}
 private stand(p:Play){const q=p.player;return this.ground(p)&&q.bottom===(L.control[1]+1)*TILE&&Math.abs(q.cx-center(L.control[0]))<=12&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private stable(p:Play){const q=p.player;return this.stand(p)&&q.facing===-1&&Math.abs(q.body.vx)<.35&&!p.input.axisX()&&!p.input.down('down');}
 private onBeam(p:Play){const q=p.player,[l,r,f]=L.beam;return this.ground(p)&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&p.map.oneWayBelow(q.x,q.bottom,q.body.w);}
 private valid(p:Play){return shiftCacheSeamMounted(p,this.replayCache)&&shiftRoadAllows(p.save);}
 reset(){this.mode='idle';this.ticks=this.heard=this.exposure=this.flight=this.armedT=0;this.doubled=false;}
 canCross(p:Play){const q=p.player;return this.valid(p)&&this.gateReady&&this.armedT<=300&&!q.onGround&&q.state==='normal'&&q.body.vy>=0&&q.cx>=L.road[0]*TILE&&q.cx<(L.road[1]+1)*TILE&&q.bottom>=L.road[2]*TILE;}
 sample(p:Play){const q=p.player;this.priorAvail=q.doubleAvail;this.priorX=q.cx;this.priorFeet=q.bottom;this.priorStand=this.stand(p);}
 recordTakeoff(p:Play,x:number,y:number){const q=p.player;
  if(this.gateReady)return;
  if(this.valid(p)&&this.mode==='lit'&&this.priorStand&&p.input.pressed('jump')&&p.input.axisX()===-1&&q.body.vy<0&&x===this.priorX&&y===this.priorFeet){this.mode='flight';this.flight=0;this.doubled=false;}
  else if(this.mode!=='idle')this.reset();
 }
 recordDouble(p:Play,x:number,y:number){if(this.gateReady)return;const q=p.player;
  if(this.valid(p)&&this.mode==='flight'&&!this.doubled&&this.priorAvail&&!q.doubleAvail&&!q.onGround&&!q.inWater&&q.state==='normal'&&p.input.pressed('jump')&&q.body.vy<0&&x===this.priorX&&y===this.priorFeet&&y>8*TILE&&x>=(L.beam[0]-1)*TILE&&x<(L.beam[1]+2)*TILE)this.doubled=true;else if(this.mode!=='idle')this.reset();
 }
 recordInterruption(){if(this.mode!=='idle')this.reset();}
 override update(p:Play){if(p.modal)return;const q=p.player,w=words[p.game.settings.lang];
  if(!this.valid(p)||p.deathT||p.respawnT||q.state!=='normal'||q.inWater){this.reset();return;}
  if(this.mode==='armed'){if(++this.armedT>300||q.cx<72*TILE||q.cx>82*TILE||q.bottom<6*TILE||q.bottom>18*TILE)this.reset();return;}
  if(this.mode==='flight'){if(++this.flight>130){this.reset();return;}if(this.ground(p)){if(this.doubled&&this.onBeam(p)){this.mode='armed';this.armedT=0;}else this.reset();}return;}
  if(this.mode==='lit'){if(!this.stand(p))this.reset();return;}
  if(this.mode==='idle'){if(this.stable(p)&&p.input.pressed('up')){p.input.consume();this.mode='echo';this.ticks=0;}return;}
  if(!this.stable(p)){this.reset();return;}
  if(this.mode==='echo'){this.ticks++;if(this.ticks===6)this.heard=1;if(this.ticks===18){this.heard=2;this.mode='quiet';p.toastMsg(w.quiet,cream);}return;}
  const sx=q.cx+q.facing*3,sy=q.cy+2,tx=L.mark[0]*TILE,ty=L.mark[1]*TILE;
  const actual=p.lighting&&p.input.down('light')&&p.light>0&&Math.hypot(tx-sx,ty-sy)<=150&&kilnRayClear(p,sx,sy,tx,ty);
  this.exposure=actual?this.exposure+1:0;if(this.exposure>=8){this.mode='lit';p.toastMsg(w.lit,cream);}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){const cx=this.x-x,cy=this.y-y,phase=this.mode==='flight'?'lit':this.mode,lit=['lit','flight','armed'].includes(this.mode);shiftCacheQuietFrame(c,center(L.control[0])-cx,(L.control[1]+1)*TILE-cy,phase,this.heard,lit,Math.min(1,this.ticks/18));shiftCacheSurveyFrame(c,L.mark[0]*TILE-cx,L.mark[1]*TILE-cy,lit,this.gateReady);if(this.valid(p)&&this.stable(p)&&this.mode==='idle')prompt(p,center(L.control[0])-cx,(L.control[1]+1)*TILE-cy-40,words[p.game.settings.lang].tap);}
}
export class RimShiftCacheClaim extends Entity{
 readonly entered:boolean;private done=false;
 get earned(){return this.done;}
 constructor(p:Play,private readonly replayRoad?:RoomDef){super();this.x=L.claim[0]*TILE;this.y=L.claim[1]*TILE;this.entered=p.shiftCacheArrival;}
 private at(p:Play){const q=p.player;return shiftCacheClaimMounted(p,this.replayRoad)&&q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===(L.claim[1]+1)*TILE&&Math.abs(q.cx-center(L.claim[0]))<=18&&Math.abs(q.body.vx)<.8&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 override update(p:Play){if(!this.at(p)||p.modal||!p.input.pressed('up'))return;const w=words[p.game.settings.lang];if(shiftCachePaid(p.save)||this.done){p.input.consume();p.toastMsg(w.done,cream);return;}if(!this.entered)return;p.input.consume();this.done=true;if(p.slot>=0&&!p.disposablePreview&&shiftCacheDiscovered(p.save)&&!shiftCachePaid(p.save)){p.save.flags[RIM_SHIFT_CACHE_RECEIPT]=1;p.save.coins+=50;p.autosave();}p.toastMsg(w.paid,cream);}
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){const cx=x+TILE/2,fy=y+TILE,paid=shiftCachePaid(p.save)||this.done;shiftCacheSheetFrame(c,cx,fy,this.entered||paid,paid);if(this.at(p)&&(this.entered||paid))prompt(p,cx,fy-40,words[p.game.settings.lang].claim);}
}
