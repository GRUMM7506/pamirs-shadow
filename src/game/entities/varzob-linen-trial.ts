import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {linenFabricFrame,linenBundleFrame,linenMapFrame,linenSecretSheetFrame} from '../../gfx/varzob-linen';
import {LINEN_WORDS} from '../../story/expedition-linen';
import {linenAllows,linenDiscovered,LINEN_DISCOVERY} from '../../story/expedition-linen-route';
import {VARZOB_LINEN_LAYOUT as L,VARZOB_LINEN_ROOM,isAuthoredVarzobLinen} from '../../world/linen-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {windGust} from '../player';
import {prompt} from './items';

type Pos=readonly[number,number];type Span=readonly[number,number,number];
type Phase='idle'|'held'|'loaded'|'ready'|'approach'|'far'|'launch'|'double'|'landed'|'earned'|'miss';
type NearStage='loose'|'sagging'|'clap'|'lifting'|'settled';
type FarStage='rising'|'crest'|'falling'|'trough';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e5d3ac';
const sagT=24,clapT=18,liftT=36,farPeriod=120;
function hardSpan(p:Play,[l,r,f]:Span):boolean{for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
function support(p:Play,[l,r,f]:Span):boolean{
 const q=p.player;return q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);
}
export function linenTrialMounted(p:Play):boolean{
 if(!isAuthoredVarzobLinen(p.def)||p.def.secret!==true||!hardSpan(p,L.launch)||!hardSpan(p,L.ledge))return false;
 for(const [l,r,f] of [L.near,L.nearSag,L.nearSettled,L.far,L.farLow])for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.EMPTY||p.map.raw(x,f-1)!==T.EMPTY)return false;
 return p.map.raw(L.pickup[0],L.pickup[1])===T.EMPTY&&p.map.raw(L.pickup[0],L.pickup[1]-1)===T.EMPTY&&
  p.map.raw(L.read[0],L.read[1])===T.EMPTY&&p.map.raw(L.read[0],L.read[1]-1)===T.EMPTY;
}
function solid([l,r,f]:Span):Solid{return {x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:8,active:true,oneWay:true,dx:0,dy:0};}
export class VarzobLinenTrial extends Entity {
 private mode:Phase='idle';private stage:NearStage='loose';private cycle=0;private farTime=0;
 private hasLoad=false;private witnessedClap=false;private witnessedFar=false;private witnessedDouble=false;
 private clapFrames=0;private takeoffY=0;private priorVy=0;private elapsed=0;private hp=0;
 private startX=0;private startY=0;private sagY=0;
 readonly nearSolid:Solid;readonly farSolid:Solid;
 get phase():Phase{return this.mode;}get nearStage():NearStage{return this.stage;}
 get loaded():boolean{return this.hasLoad;}get clapWitness():boolean{return this.witnessedClap;}
 get farWitness():boolean{return this.witnessedFar;}get doubleWitness():boolean{return this.witnessedDouble;}
 get earned():boolean{return this.mode==='earned';}
 get farPhase():FarStage{
  if(this.farSolid.y===L.far[2]*TILE)return 'crest';
  if(this.farSolid.y>=L.farLow[2]*TILE-2)return 'trough';
  return this.farTime%farPeriod<farPeriod/2?'rising':'falling';
 }
 constructor(p:Play){super();this.x=center(L.pickup[0]);this.y=feet(L.pickup[1]);this.nearSolid=solid(L.near);this.farSolid=solid(L.farLow);p.map.solids.push(this.nearSolid,this.farSolid);}
 private valid(p:Play):boolean{return linenTrialMounted(p)&&p.map.solids.includes(this.nearSolid)&&p.map.solids.includes(this.farSolid)&&this.nearSolid.active&&this.farSolid.active;}
 private on(p:Play,s:Solid):boolean{const q=p.player;return q.onGround&&q.body.vy>=0&&q.bottom===s.y&&q.x+q.body.w>s.x&&q.x<s.x+s.w;}
 private riding(p:Play,s:Solid):boolean{const q=p.player;return q.bottom===s.y&&q.body.vy>=0&&q.x+q.body.w>s.x&&q.x<s.x+s.w;}
 private move(p:Play,s:Solid,x:number,y:number):void{
  const q=p.player,rider=this.riding(p,s),dx=x-s.x,dy=y-s.y;s.x=x;s.y=y;s.dx=dx;s.dy=dy;
  if(rider){if(dy!==0)q.body.moveY(p.map,dy);if(dx!==0)q.body.moveX(p.map,dx);if(dy<0)q.body.y=y-q.body.h;q.platformDx=dx;}
 }
 private near(p:Play,[x,y]:Pos,span:Span):boolean{
  const q=p.player;if(!support(p,span)||q.state!=='normal'||q.inWater||q.bottom!==feet(y)||Math.abs(q.cx-center(x))>20||Math.abs(q.body.vx)>.72)return false;
  const dx=center(x)-q.cx,dy=feet(y)-16-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
  for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;return true;
 }
 private onNear(p:Play):boolean{return this.on(p,this.nearSolid)&&p.player.state==='normal'&&Math.abs(p.player.body.vx)<=.72&&!p.player.inWater;}
 private clearProof():void{this.witnessedFar=this.witnessedDouble=false;this.takeoffY=this.priorVy=this.elapsed=0;}
 private fail(p:Play):void{this.clearProof();this.mode='miss';p.toastMsg(LINEN_WORDS[p.game.settings.lang].miss,cream);}
 private startClap(p:Play,initial:boolean):void{
  this.mode='loaded';this.stage='sagging';this.cycle=this.clapFrames=0;this.witnessedClap=false;this.clearProof();
  this.startX=this.nearSolid.x;this.startY=this.nearSolid.y;this.sagY=initial?L.nearSag[2]*TILE:this.startY+8;
  p.toastMsg(LINEN_WORDS[p.game.settings.lang].wait,cream);
 }
 private advanceNear(p:Play):void{
  if(this.stage==='loose'||this.stage==='settled')return;
  const t=++this.cycle,n=this.nearSolid,lerp=(a:number,b:number,k:number)=>Math.round(a+(b-a)*Math.max(0,Math.min(1,k)));
  if(t<=sagT){this.stage='sagging';this.move(p,n,this.startX,lerp(this.startY,this.sagY,t/sagT));}
  else if(t<=sagT+clapT){this.stage='clap';const bump=Math.round(3*Math.sin((t-sagT)*Math.PI/6));this.move(p,n,this.startX,this.sagY+bump);if(this.riding(p,n))this.clapFrames++;}
  else{
   this.stage='lifting';const k=(t-sagT-clapT)/liftT;this.move(p,n,lerp(this.startX,L.nearSettled[0]*TILE,k),lerp(this.sagY,L.nearSettled[2]*TILE,k));
   if(t>=sagT+clapT+liftT){this.stage='settled';this.witnessedClap=this.clapFrames>=9;this.mode=this.witnessedClap&&this.riding(p,n)?'ready':'miss';
    if(this.mode==='ready')p.toastMsg(LINEN_WORDS[p.game.settings.lang].ready,cream);}
  }
 }
 private advanceFar(p:Play):void{
  if(this.stage!=='settled')return;
  const t=++this.farTime,k=(1-Math.cos((t%farPeriod)/farPeriod*Math.PI*2))/2;
  this.move(p,this.farSolid,L.far[0]*TILE,Math.round((L.farLow[2]+(L.far[2]-L.farLow[2])*k)*TILE));
 }
 recordTakeoff(p:Play,x:number,y:number):void{
  if(!this.valid(p)||!this.hasLoad||!this.witnessedClap||!linenAllows('drying',p.save))return;
  const q=p.player;if(!p.input.pressed('jump')||!q.onGround||q.body.vy>=0||q.cx!==x||q.bottom!==y)return;
  if(this.mode==='ready'&&y===this.nearSolid.y&&q.x+q.body.w>this.nearSolid.x&&q.x<this.nearSolid.x+this.nearSolid.w){this.mode='approach';this.elapsed=0;return;}
  // This callback is pre-motion, so use the exact previous actual contact
  // and the current real collider crest. A high decorative surface alone
  // is not accepted, and an ordinary jump cannot climb this ledge.
  if(this.mode==='far'&&this.witnessedFar&&this.farPhase==='crest'&&q.doubleAvail&&y===this.farSolid.y&&
    q.x+q.body.w>this.farSolid.x&&q.x<this.farSolid.x+this.farSolid.w){
   this.mode='launch';this.takeoffY=y;this.elapsed=0;this.priorVy=q.body.vy;return;
  }
  if(this.mode==='far'||this.mode==='approach'||this.mode==='launch'||this.mode==='double')this.fail(p);
 }
 recordSecond(p:Play,x:number,y:number):void{
  if(!this.valid(p)||!linenAllows('drying',p.save))return;const q=p.player;
  if(this.mode==='launch'&&this.witnessedFar&&p.input.pressed('jump')&&!q.doubleAvail&&!q.onGround&&q.body.vy<0&&q.cx===x&&q.bottom===y&&
    y<=this.takeoffY-3*TILE&&this.priorVy>=-1.6&&this.priorVy<=2){this.mode='double';this.witnessedDouble=true;this.elapsed=0;return;}
  if(this.mode==='launch'||this.mode==='double'||this.mode==='far'||this.mode==='approach')this.fail(p);
 }
 recordInterruption(p:Play):void{if(['approach','far','launch','double','landed'].includes(this.mode))this.fail(p);}
 override update(p:Play):void{
  if(!this.valid(p))return;
  if(p.hp<=0||p.deathT>0||p.respawnT>0){
   this.mode='idle';this.stage='loose';this.hasLoad=this.witnessedClap=false;this.cycle=this.farTime=this.clapFrames=0;this.clearProof();
   Object.assign(this.nearSolid,solid(L.near));Object.assign(this.farSolid,solid(L.farLow));return;
  }
  if(p.modal)return;
  const q=p.player,w=LINEN_WORDS[p.game.settings.lang];
  if(linenDiscovered(p.save)||this.mode==='earned'){
   if(p.input.pressed('up')&&this.near(p,L.read,L.ledge)){p.input.consume();p.toastMsg(w.done,cream);}return;
  }
  q.platformDx=0;
  if(this.hasLoad){this.advanceNear(p);this.advanceFar(p);}
  if(!linenAllows('drying',p.save)){
   if(this.mode!=='idle'){this.clearProof();this.witnessedClap=false;this.mode=this.hasLoad?'miss':'idle';}return;
  }
  if(this.mode==='idle'){
   if(p.input.pressed('up')&&this.near(p,L.pickup,L.launch)){p.input.consume();this.mode='held';this.hp=p.hp;p.toastMsg(w.held,cream);}return;
  }
  if(this.mode==='held'){
   if(p.hp!==this.hp||q.inWater){this.mode='idle';return;}
   if(p.input.pressed('up')&&this.onNear(p)){p.input.consume();this.hasLoad=true;this.startClap(p,true);}return;
  }
  if(p.hp!==this.hp||q.inWater){this.fail(p);this.hp=p.hp;return;}
  if(this.mode==='loaded')return;
  if(this.mode==='miss'){
   if(p.input.pressed('up')&&this.stage==='settled'&&this.onNear(p)){p.input.consume();this.hp=p.hp;this.clearProof();
    if(this.witnessedClap){this.mode='ready';p.toastMsg(w.ready,cream);}else this.startClap(p,false);}
   return;
  }
  if(this.mode==='ready'){
   if(q.onGround&&q.body.vy>=0&&!this.on(p,this.nearSolid))this.fail(p);return;
  }
  if(this.mode==='approach'){
   if(this.on(p,this.farSolid)){this.mode='far';this.witnessedFar=true;p.toastMsg(w.far,cream);}
   else if(q.onGround&&q.body.vy>=0&&!this.on(p,this.nearSolid))this.fail(p);
   else if(++this.elapsed>110)this.fail(p);
   return;
  }
  if(this.mode==='far'){if(q.onGround&&q.body.vy>=0&&!this.on(p,this.farSolid))this.fail(p);return;}
  if(this.mode==='launch'||this.mode==='double'){
   if(q.onGround&&q.body.vy>=0){if(this.mode==='double'&&this.witnessedDouble&&support(p,L.ledge)){this.mode='landed';p.toastMsg(w.read,cream);}else this.fail(p);return;}
   this.priorVy=q.body.vy;if(++this.elapsed>140)this.fail(p);return;
  }
  if(this.mode==='landed'){
   if(!support(p,L.ledge)){this.fail(p);return;}
   if(p.input.pressed('up')&&this.near(p,L.read,L.ledge)){
    p.input.consume();this.mode='earned';
    if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(VARZOB_LINEN_ROOM)&&!linenDiscovered(p.save)){p.save.flags[LINEN_DISCOVERY]=1;p.autosave();}
    p.toastMsg(w.done,cream);
   }
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!this.valid(p))return;const camX=this.x-x,camY=this.y-y,n=this.nearSolid,f=this.farSolid,w=LINEN_WORDS[p.game.settings.lang],q=p.player,done=this.earned||linenDiscovered(p.save);
  linenFabricFrame(c,n.x-camX,n.y-camY,n.w,this.stage,this.hasLoad,Math.min(1,this.cycle/(sagT+clapT+liftT)),19*TILE-camY);
  linenFabricFrame(c,f.x-camX,f.y-camY,f.w,this.farPhase,false,this.farTime%farPeriod/farPeriod,14*TILE-camY);
  if(!done){if(this.mode==='held')linenBundleFrame(c,q.cx+q.facing*8-camX,q.cy-2-camY,'held',q.facing as 1|-1);
   else if(this.hasLoad)linenBundleFrame(c,n.x+n.w/2-camX,n.y-10-camY,'load');else linenBundleFrame(c,x,y-10,'bench');}
  linenMapFrame(c,center(L.read[0])-camX,feet(L.read[1])-camY,done);
  if(this.mode==='idle'&&!done&&this.near(p,L.pickup,L.launch))prompt(p,x,y-44,w.pickup);
  if(this.mode==='held'&&this.onNear(p))prompt(p,n.x+n.w/2-camX,n.y-camY-40,w.deposit);
  if(this.mode==='miss'&&this.onNear(p)&&this.stage==='settled')prompt(p,n.x+n.w/2-camX,n.y-camY-40,w.retry);
  if(this.mode==='landed'&&this.near(p,L.read,L.ledge))prompt(p,center(L.read[0])-camX,feet(L.read[1])-camY-52,w.read);
 }
}
/** Only the actual hidden drying collar carries this moving visual trace.
 * This cloth has no collision, no new passage, no state or sound. */
export class VarzobLinenSheetCue extends Entity {
 constructor(){super();this.x=15*TILE;this.y=24*TILE+2;this.z=-1;}
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{linenSecretSheetFrame(c,x,y,40,34,Math.sin(p.roomTime/16)*windGust(p.time));}
}
