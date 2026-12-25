import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {glassWingFrame,glassFireflyFrame} from '../../gfx/fann-glass-trial';
import {GLASS_WORDS} from '../../story/expedition-glass';
import {GLASS_DISCOVERY,glassAllows,glassDiscovered} from '../../story/expedition-glass-route';
import {FANN_GLASS_LAYOUT as L,FANN_GLASS_ROOM,isAuthoredFannGlass} from '../../world/glass-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Phase='idle'|'wet'|'leap'|'clear'|'double'|'landed'|'earned'|'miss';
type Spot=readonly[number,number];type Span=readonly[number,number,number];
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#c6e1df';
function hard(p:Play,[l,r,f]:Span):boolean{for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
function mount(p:Play,[x,y]:Spot):boolean{return p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function glassTrialMounted(p:Play):boolean{
 if(!isAuthoredFannGlass(p.def)||p.def.secret!==true||!mount(p,L.control)||!mount(p,L.read)||!hard(p,L.ledge)||!hard(p,L.catch))return false;
 const [l,r,t,b]=L.lip,[wl,wt,wr,wb]=L.poolWater;
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(p.map.raw(x,y)!==T.SOLID)return false;
 for(let y=wt;y<=wb;y++)for(let x=wl;x<=wr;x++)if(p.map.raw(x,y)!==T.WATER)return false;
 return true;
}
function rayClear(p:Play,x:number,y:number,tx:number,ty:number):boolean{
 const dx=tx-x,dy=ty-y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
 for(let i=0;i<=n;i++)if(p.map.solidRect(x+dx*i/n,y+dy*i/n,1,1))return false;return true;
}
export class FannGlassTrial extends Entity{
 private mode:Phase='idle';private wet=0;private submerged=false;private leaped=false;private cleared=false;private usedDouble=false;
 private drySeen=false;private priorAvail=false;private priorX=0;private priorY=0;private elapsed=0;private hp=0;
 get phase():Phase{return this.mode;}get submergedTicks():number{return this.wet;}
 get submergedWitness():boolean{return this.submerged;}get surfaceWitness():boolean{return this.leaped;}
 get clearanceWitness():boolean{return this.cleared;}get doubleWitness():boolean{return this.usedDouble;}
 get earned():boolean{return this.mode==='earned';}
 constructor(){super();this.x=L.read[0]*TILE;this.y=L.read[1]*TILE;}
 private valid(p:Play):boolean{return glassTrialMounted(p)&&glassAllows('pool',p.save);}
 private localWet(p:Play):boolean{
  const q=p.player,[l,t,r,b]=L.poolWater;
  return q.cx>=l*TILE&&q.cx<(r+1)*TILE&&q.cy>=t*TILE-2*TILE&&q.cy<(b+1)*TILE&&
   p.map.touches(q.x,q.y,q.body.w,q.body.h,T.WATER);
 }
 private reallyDry(p:Play):boolean{
  const q=p.player;return !p.map.touches(q.x,q.y,q.body.w,q.body.h,T.WATER);
 }
 private beyondLip(p:Play):boolean{return p.player.x>=(L.lip[1]+1)*TILE;}
 private supported(p:Play,[l,r,f]:Span):boolean{
  const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&
   p.map.solidRect(q.x,q.bottom,q.body.w,1);
 }
 private near(p:Play,[x,y]:Spot,span:Span):boolean{
  const q=p.player;return this.supported(p,span)&&q.bottom===feet(y)&&Math.abs(q.cx-center(x))<=23&&Math.abs(q.body.vx)<=.72&&
   rayClear(p,q.cx,q.cy,center(x),feet(y)-12);
 }
 private reset(mode:Phase='idle'):void{
  this.mode=mode;this.wet=this.elapsed=0;this.submerged=this.leaped=this.cleared=this.usedDouble=this.drySeen=false;
 }
 private fail(p:Play):void{this.reset('miss');p.toastMsg(GLASS_WORDS[p.game.settings.lang].miss,cream);}
 recordSurface(p:Play,x:number,y:number):void{
  if(!this.valid(p))return;
  if(['leap','clear','double','landed'].includes(this.mode)){this.fail(p);return;}
  if(this.mode!=='wet'||!this.submerged)return;
  const q=p.player,[l,r]=L.launch;
  // Player.updateSwim emits jump only at the real head-clear surface, before
  // movement. A submerged Jump stroke never emits this event.
  if(q.state==='normal'&&q.swimming&&q.inWater&&!q.wading&&p.input.pressed('jump')&&p.input.down('right')&&q.cx===x&&q.bottom===y&&
    q.cx>=l*TILE&&q.cx<(r+1)*TILE&&q.body.vy<0&&this.localWet(p)&&p.map.at(q.cx,q.y+4)!==T.WATER&&this.priorX===x&&this.priorY===y){
   this.mode='leap';this.leaped=true;this.elapsed=0;this.drySeen=false;this.hp=p.hp;
   p.toastMsg(GLASS_WORDS[p.game.settings.lang].clear,cream);return;
  }
  if(q.swimming)this.fail(p);
 }
 recordSecond(p:Play,x:number,y:number):void{
  if(!this.valid(p))return;
  if(this.mode==='double'||this.mode==='landed'){this.fail(p);return;}
  if(!['leap','clear'].includes(this.mode))return;
  const q=p.player;
  // Double and the Star fallback share the djump event. Only actual owned
  // previously available Double, consumed in this native event, qualifies.
  if(this.leaped&&this.submerged&&this.priorAvail&&!q.doubleAvail&&p.input.pressed('jump')&&!q.onGround&&!q.swimming&&!q.inWater&&
    q.state==='normal'&&q.body.vy<0&&q.cx===x&&q.bottom===y&&this.priorX===x&&this.priorY===y&&this.beyondLip(p)&&this.reallyDry(p)){
   this.cleared=this.usedDouble=true;this.drySeen=true;this.mode='double';this.elapsed=0;return;
  }
  this.fail(p);
 }
 recordInterruption(p:Play):void{if(['leap','clear','double','landed'].includes(this.mode))this.fail(p);}
 override update(p:Play):void{
  if(!glassTrialMounted(p)||p.modal)return;
  const q=p.player,w=GLASS_WORDS[p.game.settings.lang],done=glassDiscovered(p.save)||this.earned;
  const sample=()=>{this.priorX=q.cx;this.priorY=q.bottom;this.priorAvail=q.doubleAvail;};
  if(p.hp<=0||p.deathT||p.respawnT){if(!done)this.reset();sample();return;}
  if(done){if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}sample();return;}
  if(!glassAllows('pool',p.save)){this.reset();sample();return;}
  if(this.mode==='idle'||this.mode==='miss'||this.mode==='wet'){
   const underwater=this.localWet(p)&&q.swimming&&p.map.at(q.cx,q.y+2)===T.WATER&&p.map.at(q.cx,q.cy)===T.WATER&&q.cx<(L.lip[1]+1)*TILE;
   if(underwater){this.wet++;if(this.wet>=6){if(!this.submerged)p.toastMsg(w.surface,cream);this.submerged=true;this.mode='wet';}}
   else if(!this.localWet(p)){this.reset(this.mode==='miss'?'miss':'idle');}
   else if(!this.submerged)this.wet=0;
   if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.closed,cream);}
   sample();return;
  }
  if(p.hp<this.hp||q.state==='hurt'){this.fail(p);sample();return;}
  if(this.mode==='leap'||this.mode==='clear'){
   const dry=this.reallyDry(p);
   if(this.drySeen&&!dry||q.onGround&&q.body.vy>=0||++this.elapsed>75){this.fail(p);sample();return;}
   if(dry)this.drySeen=true;
   if(dry&&this.beyondLip(p)&&!this.cleared){this.cleared=true;this.mode='clear';p.toastMsg(w.second,cream);}
   sample();return;
  }
  if(this.mode==='double'){
   if(!this.reallyDry(p)||++this.elapsed>90){this.fail(p);sample();return;}
   if(q.onGround&&q.body.vy>=0){if(this.usedDouble&&this.leaped&&this.cleared&&this.supported(p,L.ledge)){this.mode='landed';p.toastMsg(w.read,cream);}else this.fail(p);}
   sample();return;
  }
  if(this.mode==='landed'){
   if(!this.supported(p,L.ledge)){this.fail(p);sample();return;}
   if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){
    p.input.consume();this.mode='earned';
    if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(FANN_GLASS_ROOM)&&!glassDiscovered(p.save)){p.save.flags[GLASS_DISCOVERY]=1;p.autosave();}
    p.toastMsg(w.done,cream);
   }
  }
  sample();
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!glassTrialMounted(p))return;
  const camX=this.x-x,camY=this.y-y,w=GLASS_WORDS[p.game.settings.lang],done=this.earned||glassDiscovered(p.save);
  const rx=center(L.read[0])-camX,ry=feet(L.read[1])-camY;glassWingFrame(c,rx,ry,done);
  const [wl,wt]=L.poolWater,sy=wt*TILE,flyY=sy-24,path=(t:number)=>(wl+3.5+2.5*Math.sin(t/37))*TILE;
  const flyX=path(p.roomTime),reflectionX=path(p.roomTime-8);
  const visible=p.map.at(flyX,flyY)===T.EMPTY&&p.map.at(reflectionX,sy+2)===T.WATER&&rayClear(p,flyX,flyY,flyX,sy-1)&&rayClear(p,reflectionX,flyY,reflectionX,sy-1);
  glassFireflyFrame(c,flyX-camX,flyY-camY,reflectionX-camX,sy-camY,visible);
  if(!p.modal&&!done&&this.near(p,L.control,L.leftBank))prompt(p,center(L.control[0])-camX,feet(L.control[1])-camY-32,w.dive);
  if(!p.modal&&this.near(p,L.read,L.ledge))prompt(p,rx,ry-42,w.read);
 }
}
