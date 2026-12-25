import {TILE,MOVE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {mailbagLatchFrame,mailbagSuspendedFrame,mailbagTagFrame,mailbagDeckFrame} from '../../gfx/pamir-mailbag';
import {MAILBAG_WORDS} from '../../story/expedition-mailbag';
import {MAILBAG_DISCOVERY,mailbagAllows,mailbagDiscovered} from '../../story/expedition-mailbag-route';
import {PAMIR_MAILBAG_LAYOUT as L,PAMIR_MAILBAG_ROOM,isAuthoredPamirMailbag} from '../../world/mailbag-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';
type Phase='idle'|'ready'|'hook'|'flight'|'released'|'landed'|'earned'|'miss';
type Spot=readonly[number,number];type Span=readonly[number,number,number];
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e2d5b5';
const DEPLOY=12;
function hard(p:Play,[l,r,f]:Span):boolean{for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
function mount(p:Play,[x,y]:Spot):boolean{return p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
function ray(p:Play,x:number,y:number,tx:number,ty:number):boolean{
 const dx=tx-x,dy=ty-y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
 for(let i=1;i<=n;i++)if(p.map.solidRect(x+dx*i/n,y+dy*i/n,1,1))return false;return true;
}
export function mailbagTrialMounted(p:Play):boolean{
 if(!isAuthoredPamirMailbag(p.def)||p.def.secret!==true||!mount(p,L.control)||!mount(p,L.read)||!hard(p,L.launch)||!hard(p,L.ledge)||!hard(p,L.catch))return false;
 const anchors=p.def.ents?.filter(e=>e.type==='anchor')??[];
 if(anchors.length!==1||anchors[0]?.x!==L.ring[0]||anchors[0]?.y!==L.ring[1]||p.map.raw(L.ring[0],L.ring[1])!==T.EMPTY||p.map.raw(L.clasp[0],L.clasp[1])!==T.EMPTY)return false;
 const [bl,br,bt,bb]=L.block;for(let y=bt;y<=bb;y++)for(let x=bl;x<=br;x++)if(p.map.raw(x,y)!==T.SOLID)return false;
 const [l,r,f]=L.bridge;for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.EMPTY||p.map.raw(x,f-1)!==T.EMPTY)return false;
 return true;
}
export class PamirMailbagTrial extends Entity{
 private mode:Phase='idle';private launched=false;private hit=false;private popped=false;private released=false;private boarded=false;private landed=false;
 private elapsed=0;private deploy=0;private hp=0;private sample:{distance:number;t:number}|null=null;private buttonReleased=false;
 readonly bridge:Solid;
 get phase():Phase{return this.mode;}get launchWitness():boolean{return this.launched;}get hookWitness():boolean{return this.hit;}
 get popWitness():boolean{return this.popped;}get releaseWitness():boolean{return this.released;}get bridgeWitness():boolean{return this.boarded;}
 get landingWitness():boolean{return this.landed;}get progress():number{return Math.min(1,this.deploy/DEPLOY);}get earned():boolean{return this.mode==='earned';}
 constructor(p:Play){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;const [l,r,f]=L.bridge,done=mailbagDiscovered(p.save);
  this.bridge={x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:8,active:done,oneWay:true,dx:0,dy:0};if(done)this.deploy=DEPLOY;
  p.map.solids.push(this.bridge);}
 private valid(p:Play):boolean{
  if(!mailbagTrialMounted(p)||!p.map.solids.includes(this.bridge))return false;
  const rings=p.ents.filter(e=>e instanceof Anchor&&!e.dead);
  return rings.length===1&&rings[0]?.cx===center(L.ring[0])&&rings[0]?.cy===center(L.ring[1]);
 }
 private ground(p:Play,[l,r,f]:Span):boolean{
  const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);
 }
 private near(p:Play,[x,y]:Spot,span:Span):boolean{
  const q=p.player;return this.ground(p,span)&&q.bottom===feet(y)&&Math.abs(q.cx-center(x))<=20&&Math.abs(q.body.vx)<=.72&&ray(p,q.cx,q.cy,center(x),feet(y)-12);
 }
 private claspReach(p:Play):boolean{
  const q=p.player,x=center(L.clasp[0]),y=center(L.clasp[1]);
  return q.state==='normal'&&!q.onGround&&!q.inWater&&q.body.vy<0&&q.cx>=center(L.ring[0])&&Math.hypot(q.cx-x,q.cy-y)<=24&&ray(p,q.cx,q.cy,x,y);
 }
 private onBridge(p:Play):boolean{
  const q=p.player,s=this.bridge;
  return s.active&&q.state==='normal'&&q.onGround&&q.body.vy>=0&&q.bottom===s.y&&q.x+q.body.w>s.x&&q.x<s.x+s.w&&q.cx>=s.x&&q.cx<s.x+s.w;
 }
 private reset(mode:Phase='idle'):void{this.mode=mode;this.launched=this.hit=this.popped=this.released=this.boarded=this.landed=this.buttonReleased=false;this.elapsed=this.deploy=0;this.sample=null;this.bridge.active=false;}
 private fail(p:Play):void{this.reset('miss');p.toastMsg(MAILBAG_WORDS[p.game.settings.lang].miss,cream);}
 private active(p:Play):boolean{return this.valid(p)&&mailbagAllows('board',p.save)&&['ready','hook','flight','released','landed'].includes(this.mode);}
 recordTakeoff(p:Play,x:number,y:number):void{
  if(!this.active(p))return;const q=p.player;
  if(this.mode==='ready'&&!this.launched&&q.onGround&&q.state==='normal'&&!q.inWater&&q.bottom===L.launch[2]*TILE&&q.cx===x&&q.bottom===y&&q.body.vy<0&&
    p.input.pressed('jump')&&p.input.down('right')&&q.cx>=(L.launch[1]-1)*TILE&&q.cx<(L.launch[1]+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1)){
   this.launched=true;this.elapsed=0;return;
  }this.fail(p);
 }
 recordHook(p:Play,x:number,y:number):void{
  if(!this.active(p))return;const q=p.player,ax=center(L.ring[0]),ay=center(L.ring[1]);
  if(this.mode==='ready'&&this.launched&&!q.onGround&&q.state==='hook'&&q.hookT===0&&q.hookTarget?.x===x&&q.hookTarget.y===y&&
    x===ax&&y===ay&&q.cx<ax&&p.input.pressed('dash')&&p.input.down('right')&&!p.input.down('up')){
   this.mode='hook';this.hit=true;this.sample=null;this.elapsed=0;return;
  }this.fail(p);
 }
 recordInterruption(p:Play):void{if(this.active(p))this.fail(p);}
 override update(p:Play):void{
  if(!this.valid(p)||p.modal)return;const q=p.player,w=MAILBAG_WORDS[p.game.settings.lang],done=this.earned||mailbagDiscovered(p.save);
  if(p.hp<=0||p.deathT||p.respawnT){if(!done)this.reset();return;}
  if(done){if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(this.mode==='idle'||this.mode==='miss'){
   if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.closed,cream);}
   else if(this.near(p,L.control,L.launch)&&p.input.pressed('up')){p.input.consume();if(!mailbagAllows('board',p.save)){p.toastMsg(w.need,cream);return;}this.reset('ready');this.hp=p.hp;p.toastMsg(w.ready,cream);}
   return;
  }
  if(!mailbagAllows('board',p.save)||p.hp<this.hp||q.state==='hurt'){this.fail(p);return;}
  if(this.mode==='ready'){
   if(this.launched&&(q.onGround&&q.body.vy>=0||++this.elapsed>90||p.input.pressed('up'))){this.fail(p);return;}
   if(!this.launched&&!this.ground(p,L.launch)){this.fail(p);return;}return;
  }
  if(this.mode==='hook'){
   if(p.input.pressed('up')){p.input.consume();this.fail(p);return;}
   const ax=center(L.ring[0]),ay=center(L.ring[1]);
   if(q.state==='hook'){
    if(q.hookTarget?.x!==ax||q.hookTarget.y!==ay||q.hookT>50){this.fail(p);return;}
    if(!p.input.down('dash'))this.buttonReleased=true;
    this.sample={distance:Math.hypot(ax-q.cx,ay-q.cy),t:q.hookT};return;
   }
   // Native Hook may also record hookUsed on timeout. Only the actual
   // close approach and native pop (not a wall/timeout exit) count.
   if(q.state!=='normal'||!this.sample||this.sample.distance>=10||this.sample.t>=50||q.body.vy!==-MOVE.hookPop||q.stateT!==0||
    Math.hypot(q.cx-ax,q.cy-ay)>10||!this.buttonReleased||p.input.down('dash')||p.input.down('up')){this.fail(p);return;}
   this.mode='flight';this.popped=true;this.elapsed=0;return;
  }
  if(this.mode==='flight'){
   if(q.state!=='normal'||q.onGround&&q.body.vy>=0||++this.elapsed>64){this.fail(p);return;}
   if(p.input.pressed('up')){
    p.input.consume();
    if(this.popped&&this.claspReach(p)){this.mode='released';this.released=true;this.elapsed=this.deploy=0;p.toastMsg(w.released,cream);}
    else this.fail(p);
   }return;
  }
  if(this.mode==='released'){
   if(q.state!=='normal'||++this.elapsed>120){this.fail(p);return;}
   this.deploy=Math.min(DEPLOY,this.deploy+1);this.bridge.active=this.deploy===DEPLOY;
   if(q.onGround&&q.body.vy>=0){
    if(this.onBridge(p)){this.boarded=true;}
    else if(this.boarded&&this.ground(p,L.ledge)){this.mode='landed';this.landed=true;p.toastMsg(w.read,cream);}
    else if(!this.boarded||!this.ground(p,L.ledge)){this.fail(p);return;}
   }else if(this.boarded){this.fail(p);return;}
   return;
  }
  if(this.mode==='landed'){
   if(!this.ground(p,L.ledge)){this.fail(p);return;}
   if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){
    p.input.consume();this.mode='earned';
    if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(PAMIR_MAILBAG_ROOM)&&!mailbagDiscovered(p.save)){p.save.flags[MAILBAG_DISCOVERY]=1;p.autosave();}
    p.toastMsg(w.done,cream);
   }
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!this.valid(p))return;const dx=this.x-x,dy=this.y-y,w=MAILBAG_WORDS[p.game.settings.lang],done=this.earned||mailbagDiscovered(p.save);
  const phase=done?'earned':this.mode;
  mailbagLatchFrame(c,center(L.clasp[0])-dx,center(L.clasp[1])-dy,phase,this.progress);
  mailbagSuspendedFrame(c,center(L.ring[0]-2)-dx,center(L.ring[1]-2)-dy,phase,this.progress);
  mailbagDeckFrame(c,this.bridge.x-dx,this.bridge.y-dy,this.bridge.w,this.progress,this.bridge.active);
  const rx=center(L.read[0])-dx,ry=feet(L.read[1])-dy;mailbagTagFrame(c,rx,ry,done);
  const cx=center(L.control[0])-dx,f=feet(L.control[1])-dy;
  if(!p.modal&&!done&&this.near(p,L.control,L.launch))prompt(p,cx,f-72,w.start);
  if(!p.modal&&this.mode==='flight'&&this.claspReach(p))prompt(p,center(L.clasp[0])-dx,center(L.clasp[1])-dy-26,w.release);
  if(!p.modal&&this.near(p,L.read,L.ledge))prompt(p,rx,ry-60,w.read);
 }
}
