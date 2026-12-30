import {TILE} from '../../config';
import {Body,T} from '../../engine/tilemap';
import {ridgeCapricornFrame,ridgeChargeCueFrame,ridgeBeltFrame,type RidgeCapricornPhase} from '../../gfx/varzob-ridge-capricorn';
import {ridgeEarned} from '../../story/expedition-ridge-route';
import {ridgeEndPaid} from '../../story/expedition-ridge-end-route';
import {RIDGE_END_WORDS} from '../../story/expedition-ridge-end';
import {RIM_RIDGE_END_LAYOUT as L,RIM_RIDGE_PAYOFF,RIM_RIDGE_END_ROOM,isAuthoredRimRidgeEnd} from '../../world/ridge-end-route';
import {Entity,type HitKind} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
const center=(x:number)=>(x+.5)*TILE,cream='#e7cfa4',floor=L.stage[2]*TILE;
const CRACK=center(45),HOME=center(L.boss[0]);
export const RIDGE_CAPRICORN_TIMING={scratch:46,chargeSpeed:3.8,stagger:16,open:98,recover:18} as const;
export function ridgeBossMounted(p:Pick<Play,'def'|'map'>):boolean{
 if(!isAuthoredRimRidgeEnd(p.def))return false;
 for(const [x,y] of [L.control,L.boss,L.claim])if(p.map.raw(x,y)!==T.EMPTY||p.map.raw(x,y-1)!==T.EMPTY||p.map.raw(x,y+1)!==T.SOLID)return false;
 for(const [l,r,f,t] of [[...L.stage,T.SOLID],[...L.crack,T.SOLID],[...L.shelf,T.ONEWAY],[...L.catch,T.SOLID],[...L.gap,T.EMPTY]] as const)for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==t)return false;
 return true;
}
export class RimRidgeCapricorn extends Entity{
 readonly body=new Body(36,32);maxHp=20;hp=20;
 private mode:RidgeCapricornPhase='idle';private activeFight=false;private phaseT=0;private facing:1|-1=-1;private hurtT=0;
 private starts=0;private cracks=0;private hits=0;private pogos=0;private won=false;private claimedHere=false;
 get phase(){return this.mode;}get active(){return this.activeFight;}get timer(){return this.phaseT;}
 get chargeDirection(){return this.facing;}get crackCharges(){return this.cracks;}get actualHits(){return this.hits;}get pogoHits(){return this.pogos;}get earned(){return this.won;}get claimed(){return this.claimedHere;}
 constructor(p:Play){super();this.w=36;this.h=32;this.maxHp=p.save.difficulty==='easy'?17:p.save.difficulty==='hard'?25:20;this.hp=this.maxHp;this.body.x=HOME-this.w/2;this.body.y=floor-this.h;this.sync();}
 private sync(){this.x=this.body.x;this.y=this.body.y;}
 private move(p:Play,dx:number){this.body.moveX(p.map,dx);this.sync();}
 private phaseTo(m:RidgeCapricornPhase){this.mode=m;this.phaseT=0;this.touchDamage=m==='charge'?1:0;this.hittable=this.activeFight&&m!=='defeat';this.solidHit=m!=='open'&&m!=='stagger';}
 private reset(){
  this.activeFight=false;this.hp=this.maxHp;this.won=this.claimedHere=false;this.cracks=this.hits=this.pogos=0;this.body.x=HOME-this.w/2;this.body.y=floor-this.h;this.body.rx=this.body.ry=0;this.sync();this.phaseTo('idle');this.hittable=false;this.solidHit=false;this.enemy=false;
 }
 private onDeck(p:Play,x:number,r=22){const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===floor&&Math.abs(q.cx-center(x))<=r&&Math.abs(q.body.vx)<.9&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private nearArena(p:Play){const q=p.player;return q.cx>=L.arena[0]*TILE&&q.cx<(L.arena[1]+1)*TILE&&q.bottom<=floor+2&&q.bottom>=6*TILE&&!q.inWater;}
 override onHit(p:Play,dmg:number,_dir:number,kind:HitKind='melee'):boolean{
  const q=p.player,a=p.attack;
  if(!this.activeFight||!this.hittable||!ridgeEarned(p.save)||!a?.hit.has(this)||kind==='light'||this.hp<=0)return false;
  const actualPogo=kind==='pogo'&&a.dir==='down'&&Array.isArray(p.save.abilities)&&p.save.abilities.includes('pogo')&&q.body.vy>0&&!q.onGround&&q.bottom<=this.y+12;
  if(this.mode!=='open'&&!(this.mode==='stagger'&&actualPogo))return false;
  this.hp=Math.max(0,this.hp-dmg);this.hits++;this.hurtT=9;
  if(actualPogo){this.pogos++;this.phaseTo('open');this.phaseT=-28;}
  if(this.hp===0){this.won=this.starts>0&&this.hits>0;this.activeFight=false;this.phaseTo('defeat');this.hittable=false;this.enemy=false;}
  return true;
 }
 override update(p:Play):void{
  if(!ridgeBossMounted(p)||p.modal)return;
  const q=p.player,w=RIDGE_END_WORDS[p.game.settings.lang],paid=ridgeEndPaid(p.save);
  if(this.hurtT>0)this.hurtT--;
  if(p.deathT||p.respawnT||q.state==='dead'){if(!paid)this.reset();return;}
  if(paid||this.claimedHere){if(this.onDeck(p,L.claim[0])&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.record,cream);}return;}
  if(!ridgeEarned(p.save)){if(this.activeFight)this.reset();return;}
  if(this.onDeck(p,L.control[0])&&p.input.pressed('up')){
   p.input.consume();if(this.activeFight){this.reset();return;}
   if(!this.won){this.reset();this.starts++;this.activeFight=true;this.enemy=true;this.phaseTo('idle');}
   return;
  }
  if(this.won){if(this.onDeck(p,L.claim[0])&&p.input.pressed('up')){p.input.consume();this.claimedHere=true;
   if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_RIDGE_END_ROOM)&&!ridgeEndPaid(p.save)){p.save.flags[RIM_RIDGE_PAYOFF]=1;p.save.coins+=80;p.autosave();}p.toastMsg(w.done,cream);}return;}
  if(!this.activeFight)return;
  // Waiting at the safe switch is allowed. Once a charge begins, leaving
  // the arena or dropping below its stage freely cancels the local trial.
  if(this.mode!=='idle'&&(q.cx>65*TILE||q.cx<36*TILE||q.bottom>floor+TILE)){this.reset();return;}
  this.phaseT++;
  if(this.mode==='idle'){if(this.nearArena(p)){this.facing=q.cx<this.cx?-1:1;this.phaseTo('scratch');p.toastMsg(w.tell,cream);}return;}
  if(this.mode==='scratch'){if(this.phaseT>=RIDGE_CAPRICORN_TIMING.scratch)this.phaseTo('charge');return;}
  if(this.mode==='charge'){
   const old=this.cx;this.move(p,this.facing*RIDGE_CAPRICORN_TIMING.chargeSpeed);
   const crossed=(old-CRACK)*(this.cx-CRACK)<=0&&old!==this.cx&&p.map.raw(Math.floor(this.cx/TILE),L.crack[2])===T.SOLID;
   if(crossed){this.cracks++;this.phaseTo('stagger');return;}
   if(this.cx<=center(L.arena[0])||this.cx>=center(L.arena[1])||this.phaseT>130){this.phaseTo('recover');return;}
  }else if(this.mode==='stagger'){if(this.phaseT>=RIDGE_CAPRICORN_TIMING.stagger)this.phaseTo('open');}
  else if(this.mode==='open'){if(this.phaseT>=RIDGE_CAPRICORN_TIMING.open)this.phaseTo('recover');}
  else if(this.mode==='recover'){
   const dx=HOME-this.cx;
   if(Math.abs(dx)>2){this.move(p,Math.sign(dx)*Math.min(2,Math.abs(dx)));this.phaseT=0;}
   else if(this.phaseT>=RIDGE_CAPRICORN_TIMING.recover)this.phaseTo('idle');
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!ridgeBossMounted(p))return;const cx=this.x-x,cy=this.y-y,w=RIDGE_END_WORDS[p.game.settings.lang],paid=ridgeEndPaid(p.save);
  if(!paid&&!this.claimedHere){
   const end=this.facing===-1?center(L.arena[0]):center(L.arena[1]);
   ridgeChargeCueFrame(c,Math.min(this.cx,end)-cx,floor-cy,Math.max(this.cx,end)-cx,this.facing,this.mode,Math.min(1,this.phaseT/RIDGE_CAPRICORN_TIMING.scratch));
   ridgeCapricornFrame(c,x,y,this.w,this.h,this.mode,this.facing,this.phaseT,this.hurtT>0);
   if(this.activeFight){c.fillStyle='#352934';c.fillRect(x,y-7,this.w,3);c.fillStyle='#d69a63';c.fillRect(x,y-7,this.w*this.hp/this.maxHp,3);}
  }
  const rx=center(L.claim[0])-cx;ridgeBeltFrame(c,rx,floor-cy,this.won,paid||this.claimedHere);
  if(!p.modal){
   if(!paid&&!this.won&&this.onDeck(p,L.control[0]))prompt(p,center(L.control[0])-cx,floor-cy-40,this.activeFight?w.cancel:w.start);
   if((paid||this.won)&&this.onDeck(p,L.claim[0]))prompt(p,rx,floor-cy-40,paid||this.claimedHere?w.read:w.claim);
  }
 }
}
