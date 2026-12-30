import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {closetHingeFrame,closetChestFrame,closetScarfFrame} from '../../gfx/asht-closet';
import {CLOSET_WORDS} from '../../story/expedition-asht-closet';
import {closetAllows,closetDiscovered,CLOSET_DISCOVERY} from '../../story/expedition-asht-closet-route';
import {ASHT_CLOSET_LAYOUT as L,ASHT_CLOSET_ROOM,isAuthoredAshtCloset} from '../../world/asht-closet-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e6d3a9';
type Phase='idle'|'lit'|'submerged'|'recovered'|'earned';
type Spot=readonly[number,number];
function mounted(p:Play,[x,y]:Spot):boolean{return p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function closetTrialMounted(p:Play):boolean{
 if(!isAuthoredAshtCloset(p.def)||p.def.secret!==true||!mounted(p,L.hinge)||!mounted(p,L.light)||!mounted(p,L.chest))return false;
 const [l,t,r,b]=L.bell;
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(p.map.raw(x,y)!==T.EMPTY)return false;
 const [kl,kr,kf]=L.keel;
 for(let x=kl;x<=kr;x++)if(p.map.raw(x,kf)!==T.WATER)return false;
 return p.map.raw(L.bubble[0],L.bubble[1])===T.WATER;
}
function clear(p:Play,x:number,y:number):boolean{
 const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
 for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
 return true;
}
export class AshtClosetTrial extends Entity{
 private mode:Phase='idle';private exposure=0;private lastLit=-2;private wetTicks=0;private airAtBubble=600;
 private lastAir=600;private hp=0;private litWitness=false;private diveWitness=false;private airWitness=false;
 get phase():Phase{return this.mode;}get hingeProgress():number{return Math.min(1,this.exposure/24);}
 get hingeWitness():boolean{return this.litWitness;}get submergedWitness():boolean{return this.diveWitness;}get bubbleWitness():boolean{return this.airWitness;}
 get earned():boolean{return this.mode==='earned';}get submergedTicks():number{return this.wetTicks;}
 constructor(){super();this.x=L.hinge[0]*TILE;this.y=L.hinge[1]*TILE;}
 private valid(p:Play):boolean{return closetTrialMounted(p)&&closetAllows('stairs',p.save);}
 private dryNear(p:Play,[x,y]:Spot,radius:number):boolean{
  const q=p.player;
  return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===feet(y)&&Math.abs(q.cx-center(x))<=radius&&
   p.map.solidRect(q.x,q.bottom,q.body.w,1)&&clear(p,center(x),feet(y)-12);
 }
 override onLit(p:Play):void{
  if(!this.valid(p)||this.mode!=='idle'||p.modal||!p.lighting||!p.input.down('light')||!p.save.abilities.includes('light')||p.light<=0)return;
  const q=p.player;if(!this.dryNear(p,L.hinge,64)||(this.cx-q.cx)*q.facing<=0||Math.hypot(this.cx-q.cx,this.cy-q.cy)>=p.lightRadius())return;
  // The native Charog callback is the only producer; elapsed consecutive
  // actual illuminated ticks, not a key or cosmetic aura, reach the hinge.
  if(this.lastLit===p.time)return;
  this.exposure=this.lastLit===p.time-1?this.exposure+1:1;this.lastLit=p.time;
  if(this.exposure>=24){this.litWitness=true;this.mode='lit';this.hp=p.hp;this.lastAir=q.air;p.toastMsg(CLOSET_WORDS[p.game.settings.lang].lit,cream);}
 }
 override update(p:Play):void{
  if(!this.valid(p)||p.modal||p.deathT||p.respawnT)return;
  const q=p.player,w=CLOSET_WORDS[p.game.settings.lang],done=closetDiscovered(p.save)||this.earned;
  if(done){if(this.dryNear(p,L.chest,22)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.scarf,cream);}return;}
  if(this.mode==='idle'){if(this.lastLit<p.time-1)this.exposure=0;return;}
  if(q.state==='dead'||p.hp<this.hp){this.mode='idle';this.exposure=this.wetTicks=0;this.litWitness=this.diveWitness=this.airWitness=false;return;}
  const [l,t,r,b]=L.bell;
  const head=q.y+2,wet=p.save.abilities.includes('swim')&&q.swimming&&p.map.at(q.cx,head)===T.WATER&&p.map.at(q.cx,q.cy)===T.WATER;
  const atBubble=Math.abs(q.cx-center(L.bubble[0]))<=2*TILE&&Math.abs(q.cy-center(L.bubble[1]))<=2*TILE;
  if(this.mode==='lit'){
   if(wet&&atBubble&&q.air<this.lastAir){this.wetTicks++;this.airAtBubble=q.air;if(this.wetTicks>=10){this.mode='submerged';this.diveWitness=true;}}
   else this.wetTicks=0;
  }
  if(this.mode==='submerged'&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&head>=t*TILE&&head<(b+1)*TILE&&p.map.at(q.cx,head)===T.EMPTY&&q.air>this.airAtBubble){
   this.airWitness=true;this.mode='recovered';p.toastMsg(w.dive,cream);
  }
  this.lastAir=q.air;
  if(this.dryNear(p,L.chest,22)&&p.input.pressed('up')){
   p.input.consume();
   if(this.mode!=='recovered'||!this.litWitness||!this.diveWitness||!this.airWitness){p.toastMsg(w.closed,cream);return;}
   this.mode='earned';
   if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(ASHT_CLOSET_ROOM)&&!closetDiscovered(p.save)){p.save.flags[CLOSET_DISCOVERY]=1;p.autosave();}
   p.toastMsg(w.done,cream);
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!closetTrialMounted(p))return;
  const camX=this.x-x,camY=this.y-y,w=CLOSET_WORDS[p.game.settings.lang],done=this.earned||closetDiscovered(p.save);
  closetHingeFrame(c,center(L.hinge[0])-camX,feet(L.hinge[1])-camY,this.litWitness||done,this.hingeProgress);
  const chestX=center(L.chest[0])-camX,chestY=feet(L.chest[1])-camY;
  closetChestFrame(c,chestX,chestY,done);
  if(done)closetScarfFrame(c,chestX,chestY-24);
  if(p.modal)return;
  if(this.dryNear(p,L.hinge,64)&&!this.litWitness&&!done)prompt(p,x+8,y-27,w.hinge);
  if(this.dryNear(p,L.chest,22))prompt(p,chestX,chestY-44,w.read);
 }
}
