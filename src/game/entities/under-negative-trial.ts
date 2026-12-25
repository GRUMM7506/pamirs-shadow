import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {negativeShutterFrame,negativeDripFrame,negativeDeckFrame,negativeNoteFrame} from '../../gfx/under-negative';
import {NEGATIVE_WORDS} from '../../story/expedition-negative';
import {NEGATIVE_DISCOVERY,negativeAllows,negativeDiscovered} from '../../story/expedition-negative-route';
import {UNDER_NEGATIVE_LAYOUT as L,UNDER_NEGATIVE_ROOM,isAuthoredUnderNegative} from '../../world/negative-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Phase='idle'|'forward'|'reverse'|'active'|'miss'|'earned';
type Spot=readonly[number,number];type Span=readonly[number,number,number];
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#d5e0dc';
const FORWARD=30,REVERSE=30,ACTIVE=124,REOPEN=12;
function hard(p:Play,[l,r,f]:Span):boolean{for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
function mount(p:Play,[x,y]:Spot):boolean{return p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function negativeTrialMounted(p:Play):boolean{
 if(!isAuthoredUnderNegative(p.def)||p.def.secret!==true||!mount(p,L.control)||!mount(p,L.read)||!mount(p,L.drip)||!hard(p,[L.control[0],L.near[1],L.near[2]])||!hard(p,L.far)||!hard(p,L.catch))return false;
 const [sl,st,sr,sb]=L.square;for(let y=st;y<=sb;y++)for(let x=sl;x<=sr;x++)if(p.map.raw(x,y)!==T.SOLID)return false;
 const [l,r,f]=L.gap;for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.EMPTY||p.map.raw(x,f-1)!==T.EMPTY)return false;
 return true;
}
export class UnderNegativeTrial extends Entity{
 private mode:Phase='idle';private clock=0;private distance=0;private priorX=0;private boarded=false;private landed=false;private reversed=false;private complete=false;private hp=0;
 readonly deck:Solid;
 get phase():Phase{return this.mode;}get ticks():number{return this.clock;}
 get progress():number{return Math.min(1,this.clock/(this.mode==='forward'?FORWARD:this.mode==='reverse'?REVERSE:this.mode==='miss'?REOPEN:ACTIVE));}
 get supportedDistance():number{return this.distance;}get boardedWitness():boolean{return this.boarded;}
 get reversedWitness():boolean{return this.reversed;}get landingWitness():boolean{return this.landed;}get earned():boolean{return this.complete;}
 constructor(p:Play){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;const [l,r,f]=L.gap;this.deck={x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:8,active:false,oneWay:true,dx:0,dy:0};p.map.solids.push(this.deck);}
 private ground(p:Play,[l,r,f]:Span):boolean{
  const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);
 }
 private near(p:Play,[x,y]:Spot,span:Span):boolean{
  const q=p.player;if(!this.ground(p,span)||q.bottom!==feet(y)||Math.abs(q.cx-center(x))>20||Math.abs(q.body.vx)>.72)return false;
  const dx=center(x)-q.cx,dy=feet(y)-12-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
  for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;return true;
 }
 private onDeck(p:Play):boolean{const q=p.player,s=this.deck;return s.active&&q.state==='normal'&&q.onGround&&q.body.vy>=0&&q.bottom===s.y&&q.x+q.body.w>s.x&&q.x<s.x+s.w&&q.cx>=s.x&&q.cx<s.x+s.w;}
 private reset(mode:Phase='idle'):void{this.mode=mode;this.clock=this.distance=0;this.boarded=this.landed=this.reversed=false;this.deck.active=false;}
 private fail(p:Play):void{this.reset('miss');p.toastMsg(NEGATIVE_WORDS[p.game.settings.lang].miss,cream);}
 override update(p:Play):void{
  if(!negativeTrialMounted(p)||!p.map.solids.includes(this.deck)||p.modal)return;
  const q=p.player,w=NEGATIVE_WORDS[p.game.settings.lang],done=this.earned||negativeDiscovered(p.save);
  if(p.hp<=0||p.deathT||p.respawnT){if(!done)this.reset();return;}
  if(this.mode==='idle'||this.mode==='miss'||this.mode==='earned'){
   if(this.mode==='miss')this.clock=Math.min(REOPEN,this.clock+1);
   if(this.near(p,L.read,L.far)&&p.input.pressed('up')){p.input.consume();p.toastMsg(done?w.done:w.closed,cream);return;}
   if(negativeAllows('air',p.save)&&this.near(p,L.control,L.near)&&p.input.pressed('up')&&!p.input.down('light')){
    p.input.consume();this.reset('forward');this.hp=p.hp;this.priorX=q.cx;p.toastMsg(w.forward,cream);
   }return;
  }
  if(!negativeAllows('air',p.save)||p.hp<this.hp||q.state==='hurt'||p.input.down('light')){this.fail(p);return;}
  if(this.mode==='forward'||this.mode==='reverse'){
   if(q.bottom>L.gap[2]*TILE+2||q.cx>=this.deck.x){this.fail(p);return;}
   if(++this.clock>=(this.mode==='forward'?FORWARD:REVERSE)){
    this.clock=0;
    if(this.mode==='forward'){this.mode='reverse';p.toastMsg(w.reverse,cream);}
    else{this.mode='active';this.reversed=true;this.deck.active=true;this.priorX=q.cx;p.toastMsg(w.active,cream);}
   }return;
  }
  if(this.mode==='active'){
   const on=this.onDeck(p);
   if(!this.landed){
    if(on){if(!this.boarded){this.boarded=q.cx<=this.deck.x+TILE;this.distance=0;}else this.distance=Math.max(0,this.distance+q.cx-this.priorX);}
    else if(this.boarded){
     if(this.distance>=6*TILE&&this.ground(p,L.far)&&q.cx>=this.deck.x+this.deck.w){this.landed=true;p.toastMsg(w.read,cream);}
     else if(q.cx>=this.deck.x+this.deck.w-this.deck.w/9&&this.ground(p,L.far)&&this.distance>=6*TILE){this.landed=true;p.toastMsg(w.read,cream);}
     else {this.fail(p);return;}
    }else if(q.bottom>L.gap[2]*TILE+2||q.cx>=this.deck.x+this.deck.w){this.fail(p);return;}
   }else if(!this.ground(p,L.far)){this.fail(p);return;}
   this.priorX=q.cx;
   if(this.landed&&this.near(p,L.read,L.far)&&p.input.pressed('up')){
    p.input.consume();this.complete=true;this.mode='earned';this.deck.active=false;
    if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(UNDER_NEGATIVE_ROOM)&&!negativeDiscovered(p.save)){p.save.flags[NEGATIVE_DISCOVERY]=1;p.autosave();}
    p.toastMsg(w.done,cream);return;
   }
   if(++this.clock>=ACTIVE){this.deck.active=false;if(!this.landed){this.fail(p);return;}this.clock=ACTIVE;}
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!negativeTrialMounted(p))return;
  const cx=this.x-x,cy=this.y-y,w=NEGATIVE_WORDS[p.game.settings.lang];
  negativeShutterFrame(c,center(L.control[0])-cx,feet(L.control[1])-cy,this.mode,this.progress);
  negativeDripFrame(c,center(L.drip[0])-cx,feet(L.drip[1])-cy-54,feet(L.drip[1])-cy-8,this.mode,this.progress);
  negativeDeckFrame(c,this.deck.x-cx,this.deck.y-cy,this.deck.w,this.mode,this.progress,this.deck.active);
  negativeNoteFrame(c,center(L.read[0])-cx,feet(L.read[1])-cy,this.earned||negativeDiscovered(p.save));
  if(!p.modal&&this.near(p,L.control,L.near))prompt(p,center(L.control[0])-cx,feet(L.control[1])-cy-84,w.start);
  if(!p.modal&&this.near(p,L.read,L.far))prompt(p,center(L.read[0])-cx,feet(L.read[1])-cy-64,w.read);
 }
}
