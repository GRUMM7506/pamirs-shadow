import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {copperVaneFrame,copperFrostFrame,copperFrameNote} from '../../gfx/pamir-copper';
import {COPPER_WORDS} from '../../story/expedition-copper';
import {COPPER_DISCOVERY,copperTrialAllows,copperDiscovered} from '../../story/expedition-copper-route';
import {PAMIR_COPPER_LAYOUT as L,PAMIR_COPPER_ROOM,PAMIR_COPPER_WIND,isAuthoredPamirCopper,pamirCopperWind} from '../../world/copper-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';
type Phase='idle'|'ready'|'hook'|'flight'|'landed'|'earned'|'miss';
type Spot=readonly[number,number];type Span=readonly[number,number,number];
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e4d3ae';
export const COPPER_REVERSE_MIN=.18;
function hard(p:Play,[l,r,f]:Span):boolean{for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
function mount(p:Play,[x,y]:Spot):boolean{return p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function copperTrialMounted(p:Play):boolean{
 if(!isAuthoredPamirCopper(p.def)||p.def.secret!==true||!mount(p,L.control)||!mount(p,L.read)||!hard(p,L.launch)||!hard(p,L.ledge)||!hard(p,L.catch))return false;
 const anchors=p.def.ents?.filter(e=>e.type==='anchor')??[];
 return anchors.length===1&&anchors[0]?.x===L.ring[0]&&anchors[0]?.y===L.ring[1]&&p.map.raw(L.ring[0],L.ring[1])===T.EMPTY;
}
export class PamirCopperTrial extends Entity{
 private mode:Phase='idle';private launched=false;private hit=false;private popped=false;private landed=false;private elapsed=0;private hp=0;
 private sample:{distance:number;t:number}|null=null;private windAtHook=0;private buttonReleased=false;
 get phase():Phase{return this.mode;}get launchWitness():boolean{return this.launched;}get hookWitness():boolean{return this.hit;}
 get popWitness():boolean{return this.popped;}get landingWitness():boolean{return this.landed;}get hookWind():number{return this.windAtHook;}
 get earned():boolean{return this.mode==='earned';}
 constructor(){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 getReverse(p:Play):number{return pamirCopperWind(center(L.ring[0]),center(L.ring[1]),p.time);}
 private valid(p:Play):boolean{
  if(!copperTrialMounted(p))return false;
  const rings=p.ents.filter(e=>e instanceof Anchor&&!e.dead);
  return rings.length===1&&rings[0]?.cx===center(L.ring[0])&&rings[0]?.cy===center(L.ring[1]);
 }
 private ground(p:Play,[l,r,f]:Span):boolean{
  const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);
 }
 private near(p:Play,[x,y]:Spot,span:Span):boolean{
  const q=p.player;if(!this.ground(p,span)||q.bottom!==feet(y)||Math.abs(q.cx-center(x))>20||Math.abs(q.body.vx)>.72)return false;
  const dx=center(x)-q.cx,dy=feet(y)-12-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
  for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;return true;
 }
 private reset(mode:Phase='idle'):void{this.mode=mode;this.launched=this.hit=this.popped=this.landed=this.buttonReleased=false;this.elapsed=this.windAtHook=0;this.sample=null;}
 private fail(p:Play):void{this.reset('miss');p.toastMsg(COPPER_WORDS[p.game.settings.lang].miss,cream);}
 private active(p:Play):boolean{return this.valid(p)&&copperTrialAllows(p.save)&&['ready','hook','flight','landed'].includes(this.mode);}
 recordTakeoff(p:Play,x:number,y:number):void{
  if(!this.active(p))return;
  const q=p.player;
  if(this.mode==='ready'&&!this.launched&&q.onGround&&q.state==='normal'&&!q.inWater&&q.bottom===L.launch[2]*TILE&&q.cx===x&&q.bottom===y&&q.body.vy<0&&
    p.input.pressed('jump')&&p.input.down('right')&&q.cx>=(L.launch[1]-1)*TILE&&q.cx<(L.launch[1]+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1)){
   this.launched=true;this.elapsed=0;return;
  }
  this.fail(p);
 }
 recordHook(p:Play,x:number,y:number):void{
  if(!this.active(p))return;const q=p.player,ax=center(L.ring[0]),ay=center(L.ring[1]),wind=pamirCopperWind(q.cx,q.cy,p.time);
  if(this.mode==='ready'&&this.launched&&!q.onGround&&q.state==='hook'&&q.hookT===0&&q.hookTarget?.x===x&&q.hookTarget.y===y&&x===ax&&y===ay&&
    q.cx<ax&&p.input.pressed('dash')&&p.input.down('right')&&wind>=COPPER_REVERSE_MIN){
   this.mode='hook';this.hit=true;this.windAtHook=wind;this.sample=null;this.elapsed=0;return;
  }
  this.fail(p);
 }
 recordInterruption(p:Play):void{if(this.active(p))this.fail(p);}
 override update(p:Play):void{
  if(!this.valid(p)||p.modal)return;const q=p.player,w=COPPER_WORDS[p.game.settings.lang],done=this.earned||copperDiscovered(p.save);
  if(p.hp<=0||p.deathT||p.respawnT){if(!done)this.reset();return;}
  if(done){if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(this.mode==='idle'||this.mode==='miss'){
   if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.closed,cream);}
   else if(this.near(p,L.control,L.launch)&&p.input.pressed('up')){p.input.consume();if(!copperTrialAllows(p.save)){p.toastMsg(w.need,cream);return;}this.reset('ready');this.hp=p.hp;p.toastMsg(w.ready,cream);}
   return;
  }
  if(!copperTrialAllows(p.save)||p.hp<this.hp||q.state==='hurt'){this.fail(p);return;}
  if(this.mode==='ready'){
   if(this.launched&&(q.onGround&&q.body.vy>=0||++this.elapsed>90)){this.fail(p);return;}
   if(!this.launched&&!this.ground(p,L.launch)){this.fail(p);return;}
   return;
  }
  if(this.mode==='hook'){
   const ax=center(L.ring[0]),ay=center(L.ring[1]);
   if(q.state==='hook'){
    if(q.hookTarget?.x!==ax||q.hookTarget.y!==ay||q.hookT>50){this.fail(p);return;}
    if(!p.input.down('dash'))this.buttonReleased=true;
    this.sample={distance:Math.hypot(ax-q.cx,ay-q.cy),t:q.hookT};return;
   }
   if(q.state!=='normal'||!this.sample||this.sample.distance>=10||this.sample.t>=50||q.body.vy!==-MOVE.hookPop||q.stateT!==0||
     Math.hypot(q.cx-ax,q.cy-ay)>10||!this.buttonReleased||p.input.down('dash')){this.fail(p);return;}
   this.mode='flight';this.popped=true;this.elapsed=0;return;
  }
  if(this.mode==='flight'){
   if(q.state!=='normal'||++this.elapsed>100){this.fail(p);return;}
   if(q.onGround&&q.body.vy>=0){
    if(this.hit&&this.popped&&this.ground(p,L.ledge)){this.mode='landed';this.landed=true;p.toastMsg(w.read,cream);}
    else this.fail(p);
   }return;
  }
  if(this.mode==='landed'){
   if(!this.ground(p,L.ledge)){this.fail(p);return;}
   if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){
    p.input.consume();this.mode='earned';
    if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(PAMIR_COPPER_ROOM)&&!copperDiscovered(p.save)){p.save.flags[COPPER_DISCOVERY]=1;p.autosave();}
    p.toastMsg(w.done,cream);
   }
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!this.valid(p))return;const dx=this.x-x,dy=this.y-y,w=COPPER_WORDS[p.game.settings.lang],wind=this.getReverse(p),done=this.earned||copperDiscovered(p.save);
  const cx=center(L.control[0])-dx,f=feet(L.control[1])-dy;
  copperVaneFrame(c,cx,f-40,wind,this.mode,PAMIR_COPPER_WIND);copperFrostFrame(c,cx,f,wind,this.mode,PAMIR_COPPER_WIND);
  const rx=center(L.read[0])-dx,ry=feet(L.read[1])-dy;copperFrameNote(c,rx,ry,done);
  if(!p.modal&&!done&&this.near(p,L.control,L.launch))prompt(p,cx,f-74,w.start);
  if(!p.modal&&this.near(p,L.read,L.ledge))prompt(p,rx,ry-64,w.read);
 }
}
