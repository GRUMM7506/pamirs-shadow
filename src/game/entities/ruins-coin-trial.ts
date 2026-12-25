import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {coinMeasureFrame,coinWeightFrame,coinCageFrame,coinMarkerFrame} from '../../gfx/panjakent-coin';
import {COIN_WORDS} from '../../story/expedition-coin';
import {coinAllows,coinDiscovered,COIN_DISCOVERY} from '../../story/expedition-coin-route';
import {RUINS_COIN_LAYOUT as L,RUINS_COIN_ROOM,isAuthoredRuinsCoin} from '../../world/coin-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Phase='idle'|'held'|'riding'|'flight'|'landed'|'earned'|'miss';
type Stage='rest'|'rising'|'aligned'|'falling'|'docked';
type Spot=readonly[number,number];type Span=readonly[number,number,number];
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e5d4ab';
const riseT=60,alignT=18,fallT=60;
function hard(p:Play,[l,r,f]:Span):boolean{for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
function mounted(p:Play,[x,y]:Spot):boolean{return p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function coinTrialMounted(p:Play):boolean{
 if(!isAuthoredRuinsCoin(p.def)||p.def.secret!==true||!hard(p,L.launch)||!hard(p,L.ledge)||!mounted(p,L.pickup)||!mounted(p,L.read)||!L.measures.every(m=>mounted(p,m)))return false;
 for(const [l,r,f] of [L.cageRest,L.cageTop])for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.EMPTY||p.map.raw(x,f-1)!==T.EMPTY)return false;
 return true;
}
function solid([l,r,f]:Span):Solid{return{x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:8,active:true,oneWay:true,dx:0,dy:0};}
export class RuinsCoinTrial extends Entity{
 private mode:Phase='idle';private stage:Stage='rest';private measures:[boolean,boolean]=[false,false];private hasLoad=false;
 private cycle=0;private rideX=0;private rideY=0;private waited=false;private launched=false;private elapsed=0;private hp=0;
 readonly cage:Solid;
 get phase():Phase{return this.mode;}get cagePhase():Stage{return this.stage;}
 get checked():readonly[boolean,boolean]{return this.measures;}
 get loaded():boolean{return this.hasLoad;}get carriedX():number{return this.rideX;}get carriedY():number{return this.rideY;}
 get alignedWitness():boolean{return this.waited;}get launchWitness():boolean{return this.launched;}
 get earned():boolean{return this.mode==='earned';}
 constructor(p:Play){
  super();this.x=L.pickup[0]*TILE;this.y=L.pickup[1]*TILE;
  const done=coinDiscovered(p.save);this.cage=solid(done?L.cageTop:L.cageRest);if(done){this.stage='docked';this.hasLoad=true;this.measures=[true,true];}
  p.map.solids.push(this.cage);
 }
 private valid(p:Play):boolean{return coinTrialMounted(p)&&p.map.solids.includes(this.cage)&&this.cage.active;}
 private ride(p:Play):boolean{const q=p.player,s=this.cage;return q.bottom===s.y&&q.body.vy>=0&&q.x+q.body.w>s.x&&q.x<s.x+s.w;}
 private board(p:Play):boolean{return p.player.onGround&&this.ride(p)&&p.player.state==='normal'&&!p.player.inWater&&Math.abs(p.player.body.vx)<=.72;}
 private hardGround(p:Play,[l,r,f]:Span):boolean{
  const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);
 }
 private near(p:Play,[x,y]:Spot,span:Span):boolean{
  const q=p.player;if(!this.hardGround(p,span)||q.bottom!==feet(y)||Math.abs(q.cx-center(x))>20||Math.abs(q.body.vx)>.72)return false;
  const dx=center(x)-q.cx,dy=feet(y)-13-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
  for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;return true;
 }
 private clearProof():void{this.rideX=this.rideY=this.elapsed=0;this.waited=this.launched=false;}
 private fail(p:Play):void{this.mode='miss';this.clearProof();p.toastMsg(COIN_WORDS[p.game.settings.lang].miss,cream);}
 private start(p:Play):void{this.mode='riding';this.stage='rising';this.cycle=0;this.hp=p.hp;this.clearProof();p.toastMsg(COIN_WORDS[p.game.settings.lang].ride,cream);}
 private move(p:Play,x:number,y:number):void{
  const q=p.player,s=this.cage,rider=this.ride(p),dx=x-s.x,dy=y-s.y,oldX=q.cx,oldY=q.bottom;
  s.x=x;s.y=y;s.dx=dx;s.dy=dy;
  if(rider){
   if(dy!==0)q.body.moveY(p.map,dy);if(dx!==0)q.body.moveX(p.map,dx);if(dy<0)q.body.y=y-q.body.h;q.platformDx=dx;
   if(this.mode==='riding'&&this.stage==='rising'){
    this.rideX+=Math.max(0,Math.min(-dx,oldX-q.cx));this.rideY+=Math.max(0,Math.min(-dy,oldY-q.bottom));
   }
  }
 }
 private advance(p:Play):void{
  const s=this.cage,loX=L.cageRest[0]*TILE,loY=L.cageRest[2]*TILE,hiX=L.cageTop[0]*TILE,hiY=L.cageTop[2]*TILE;
  const lerp=(a:number,b:number,k:number)=>Math.round(a+(b-a)*k);
  if(this.mode==='earned'||coinDiscovered(p.save)){
   if(this.stage==='docked')return;
   // An actual supported stop travels to the marker, rather than
   // teleporting a rider or pretending a stationary sprite is a lift.
   const toward=(a:number,b:number)=>a+Math.sign(b-a)*Math.min(3,Math.abs(b-a));
   this.move(p,toward(s.x,hiX),toward(s.y,hiY));
   if(s.x===hiX&&s.y===hiY)this.stage='docked';else this.stage='rising';return;
  }
  if(this.stage==='rest'||this.stage==='docked')return;
  const t=++this.cycle;
  if(t<=riseT){this.stage='rising';this.move(p,lerp(loX,hiX,t/riseT),lerp(loY,hiY,t/riseT));
   if(t===riseT){this.stage='aligned';if(this.mode==='riding'&&this.ride(p)&&this.rideX>=6*TILE&&this.rideY>=4*TILE)this.waited=true;}}
  else if(t<=riseT+alignT){this.stage='aligned';this.move(p,hiX,hiY);}
  else if(t<=riseT+alignT+fallT){this.stage='falling';const k=(t-riseT-alignT)/fallT;this.move(p,lerp(hiX,loX,k),lerp(hiY,loY,k));
   if(t===riseT+alignT+1&&this.mode==='riding')this.fail(p);}
  else{this.stage='rest';this.move(p,loX,loY);}
 }
 recordTakeoff(p:Play,x:number,y:number):void{
  if(!this.valid(p)||this.mode!=='riding'||!coinAllows('pivot',p.save))return;
  const q=p.player,s=this.cage;
  if(this.stage==='aligned'&&this.waited&&this.rideX>=6*TILE&&this.rideY>=4*TILE&&q.onGround&&q.body.vy<0&&
    p.input.pressed('jump')&&p.input.down('left')&&q.cx===x&&q.bottom===y&&y===s.y&&q.x+q.body.w>s.x&&q.x<s.x+s.w){
   this.mode='flight';this.launched=true;this.elapsed=0;return;
  }
  this.fail(p);
 }
 recordInterruption(p:Play):void{if(this.mode==='riding'||this.mode==='flight'||this.mode==='landed')this.fail(p);}
 override update(p:Play):void{
  if(!this.valid(p)||p.modal)return;
  const q=p.player,w=COIN_WORDS[p.game.settings.lang],done=coinDiscovered(p.save)||this.earned;
  if(p.hp<=0||p.deathT||p.respawnT){
   if(!done){this.mode='idle';this.stage='rest';this.hasLoad=false;this.measures=[false,false];this.cycle=0;this.clearProof();Object.assign(this.cage,solid(L.cageRest));}return;
  }
  q.platformDx=0;if(this.hasLoad||done)this.advance(p);
  if(done){if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(!coinAllows('pivot',p.save)){if(this.mode!=='idle'){this.mode='miss';this.clearProof();}return;}
  if(this.mode==='idle'){
   if(!p.input.pressed('up'))return;
   for(const index of [0,1] as const)if(this.near(p,L.measures[index],L.launch)){p.input.consume();this.measures[index]=true;p.toastMsg(w.checked,cream);return;}
   if(this.near(p,L.pickup,L.launch)){p.input.consume();if(!this.measures.every(Boolean)){p.toastMsg(w.wait,cream);return;}this.mode='held';this.hp=p.hp;p.toastMsg(w.held,cream);}return;
  }
  if(p.hp!==this.hp||q.inWater){if(this.mode==='held')this.mode='idle';else this.fail(p);this.hp=p.hp;return;}
  if(this.mode==='held'){if(this.stage==='rest'&&this.board(p)&&p.input.pressed('up')){p.input.consume();this.hasLoad=true;this.start(p);}return;}
  if(this.mode==='miss'){if(this.stage==='rest'&&this.board(p)&&this.hasLoad&&p.input.pressed('up')){p.input.consume();this.start(p);}return;}
  if(this.mode==='riding'){if(!this.ride(p))this.fail(p);return;}
  if(this.mode==='flight'){
   if(q.onGround&&q.body.vy>=0){if(this.launched&&this.waited&&this.hardGround(p,L.ledge)){this.mode='landed';p.toastMsg(w.read,cream);}else this.fail(p);return;}
   if(++this.elapsed>100)this.fail(p);return;
  }
  if(this.mode==='landed'){
   if(!this.hardGround(p,L.ledge)){this.fail(p);return;}
   if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){
    p.input.consume();this.mode='earned';
    if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RUINS_COIN_ROOM)&&!coinDiscovered(p.save)){p.save.flags[COIN_DISCOVERY]=1;p.autosave();}
    p.toastMsg(w.done,cream);
   }
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!this.valid(p))return;const camX=this.x-x,camY=this.y-y,q=p.player,w=COIN_WORDS[p.game.settings.lang],s=this.cage,done=this.earned||coinDiscovered(p.save);
  for(const i of [0,1] as const)coinMeasureFrame(c,center(L.measures[i][0])-camX,feet(L.measures[i][1])-camY,i,this.measures[i]||done);
  coinCageFrame(c,s.x-camX,s.y-camY,s.w,this.stage,this.hasLoad||done,Math.min(1,this.cycle/(riseT+alignT+fallT)),14*TILE-camY);
  if(this.mode==='held')coinWeightFrame(c,q.cx+q.facing*8-camX,q.cy-2-camY,'held',q.facing as 1|-1);
  else if(this.hasLoad||done)coinWeightFrame(c,s.x+s.w/2-camX,s.y-10-camY,'load');
  else coinWeightFrame(c,center(L.pickup[0])-camX,feet(L.pickup[1])-10-camY,'rack');
  const rx=center(L.read[0])-camX,ry=feet(L.read[1])-camY;coinMarkerFrame(c,rx,ry,done);
  if(p.modal)return;
  if(!done&&this.mode==='idle'){
   for(const i of [0,1] as const)if(this.near(p,L.measures[i],L.launch)&&!this.measures[i])prompt(p,center(L.measures[i][0])-camX,feet(L.measures[i][1])-camY-36,w.measure);
   if(this.near(p,L.pickup,L.launch))prompt(p,center(L.pickup[0])-camX,feet(L.pickup[1])-camY-33,this.measures.every(Boolean)?w.pickup:w.wait);
  }
  if(!done&&this.stage==='rest'&&this.board(p)&&(this.mode==='held'||this.mode==='miss'))prompt(p,s.x+s.w/2-camX,s.y-camY-38,this.mode==='held'?w.load:w.retry);
  if(!done&&this.mode==='landed'&&this.near(p,L.read,L.ledge))prompt(p,rx,ry-42,w.read);
 }
}
