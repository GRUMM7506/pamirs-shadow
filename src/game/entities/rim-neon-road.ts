import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {RIM_NEON_ROAD_ROOM,RIM_NEON_ROAD_RECEIPT,RIM_NEON_ROAD_LAYOUT as L,isAuthoredRimNeonRoad,rimNeonRoadGust} from '../../world/neon-rim-road-route';
import {neonRoadAllows,neonRoadEarned} from '../../story/expedition-neon-road-route';
import {NEON_ROAD_ART,drawNeonRoadCloth} from '../../gfx/expedition-city-neon-road';
type Span=readonly[number,number,number];type Spot=readonly[number,number];
type Phase='idle'|'flight'|'dash'|'afterDash'|'doubled'|'landed'|'miss'|'earned';
const center=(x:number)=>(x+.5)*TILE,cream='#d2bbba';
const words={
 ru:{hint:'Полотно показывает ветер, но не держит.',miss:'Жёлоб внизу ведёт к началу.',land:'Карниз сухой. Метка у следующего навеса.',read:'Осмотреть крепление',done:'Мост пройден.'},
 tg:{hint:'Матоъ бодро нишон медиҳад, вазнро намебардорад.',miss:'Новаи поён ба аввал мебарад.',land:'Канор хушк аст. Нишона назди соябони навбатӣ.',read:'Пайвандро бин',done:'Аз пул гузаштӣ.'},
 en:{hint:'Cloth shows the wind, but bears no weight.',miss:'The lower gutter leads back to the start.',land:'The ledge is dry. A mark waits by the next awning.',read:'Inspect the fastening',done:'The bridge is crossed.'},
} as const;
const gapLeft=L.gap[0]*TILE,gapRight=(L.gap[1]+1)*TILE,beamRight=(L.beam[2]+1)*TILE;
function hard(p:Pick<Play,'map'>,[l,r,f]:Span){for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
function mount(p:Pick<Play,'map'>,[x,y]:Spot){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function neonRoadMounted(p:Pick<Play,'def'|'map'>){
 if(!isAuthoredRimNeonRoad(p.def)||![L.start,L.control,L.read].every(v=>mount(p,v))||![L.launch,L.target,L.catch,L.lower].every(v=>hard(p,v)))return false;
 const[l,t,r,b]=L.beam;
 for(let x=l;x<=r;x++)for(let y=t;y<=b;y++)if(p.map.raw(x,y)!==T.SOLID)return false;
 for(const x of [l,r])for(let y=t-3;y<=t;y++)if(p.map.raw(x,y)!==T.SOLID)return false;
 for(let x=L.gap[0];x<=L.gap[1];x++)if(p.map.raw(x,L.gap[2])!==T.EMPTY)return false;
 return true;
}
function support(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
export class RimNeonRoadTrial extends Entity{
 private mode:Phase='idle';private elapsed=0;private hp=0;private priorX=0;private priorFeet=0;private priorVy=0;private priorState='normal';
 private priorDash=false;private priorDouble=false;private priorStar=false;private priorGround=false;private launchGround=false;
 private dashLast=0;private credit=0;private trueDash=false;private trueDouble=false;private clearBeam=false;
 get phase(){return this.mode;}get dashWitness(){return this.trueDash;}get dashDistance(){return this.credit;}get doubleWitness(){return this.trueDouble;}get beamCleared(){return this.clearBeam;}get landingWitness(){return this.mode==='landed'||this.earned;}get earned(){return this.mode==='earned';}
 constructor(){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 private valid(p:Play){return neonRoadMounted(p)&&neonRoadAllows(p.save)&&Array.isArray(p.save.abilities)&&p.save.abilities.includes('dash')&&p.has('dash')&&p.has('double');}
 sample(p:Play){const q=p.player;this.priorX=q.cx;this.priorFeet=q.bottom;this.priorVy=q.body.vy;this.priorState=q.state;this.priorDash=q.dashAvail;this.priorDouble=q.doubleAvail;this.priorStar=q.starAvail;this.priorGround=q.onGround;this.launchGround=support(p,L.launch);}
 private clear(m:Phase='idle'){this.mode=m;this.elapsed=this.credit=this.dashLast=0;this.trueDash=this.trueDouble=this.clearBeam=false;}
 private fail(p:Play){if(this.mode==='idle'||this.mode==='miss'||this.mode==='earned')return;this.clear('miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}
 recordTakeoff(p:Play,x:number,y:number){const q=p.player;
  if(this.mode==='landed'||this.earned||neonRoadEarned(p.save))return;
  if(this.mode==='flight'||this.mode==='dash'||this.mode==='afterDash'||this.mode==='doubled'){this.fail(p);return;}
  if(!this.valid(p)||!this.launchGround||!this.priorGround||this.priorState!=='normal'||!this.priorDash||!this.priorDouble||!q.onGround||q.body.vy>=0||!p.input.pressed('jump')||p.input.axisX()!==1||x!==this.priorX||y!==this.priorFeet||x<(L.launch[1]-3)*TILE||x>=gapLeft)return;
  this.clear('flight');this.hp=p.hp;
 }
 private dashStart(p:Play,dir:number){const q=p.player;return this.valid(p)&&this.mode==='flight'&&this.priorState==='normal'&&!this.priorGround&&this.priorDash&&!q.dashAvail&&q.dashCd>0&&this.priorDouble&&p.input.pressed('dash')&&p.input.axisX()===1&&dir===1&&q.dashDir===1&&this.priorX>=gapLeft-3*TILE&&this.priorX<gapRight&&this.priorFeet<L.launch[2]*TILE&&q.bottom===this.priorFeet;}
 recordDash(p:Play,x:number,y:number,dir:number){const q=p.player;
  if(this.mode==='landed'||this.earned)return;
  if(!this.dashStart(p,dir)||q.state!=='dash'||q.dashUp||q.dashT!==MOVE.dashFrames||q.stateT!==0||q.body.vy!==0||x!==this.priorX||y!==q.cy){this.fail(p);return;}
  this.mode='dash';this.trueDash=true;this.dashLast=x;this.credit=0;
 }
 private gapCredit(a:number,b:number){return Math.max(0,Math.min(b,gapRight)-Math.max(a,gapLeft));}
 recordBlink(p:Play,x:number,y:number,dir:number){const q=p.player;
  if(this.mode==='landed'||this.earned)return;
  const d=x-this.priorX;
  if(!this.dashStart(p,dir)||!p.perk?.('blink')||q.state!=='normal'||q.blinkX!==this.priorX||q.blinkY!==this.priorFeet||q.blinkT<=0||x!==q.cx||y!==q.cy||d<2*TILE||d>MOVE.blinkDist+1||q.body.vx<=0){this.fail(p);return;}
  this.credit=this.gapCredit(this.priorX,x);if(this.credit<2*TILE){this.fail(p);return;}this.trueDash=true;this.mode='afterDash';
 }
 recordDouble(p:Play,x:number,y:number){const q=p.player;
  if(this.mode==='landed'||this.earned)return;
  // Star's additional jump is permitted only after the actual owned Double was
  // consumed here. It never creates this witness.
  if(this.mode==='doubled'&&this.trueDouble&&!this.priorDouble&&this.priorStar&&!q.starAvail&&p.perk?.('starjump'))return;
  if(this.mode!=='afterDash'||!this.valid(p)||!this.trueDash||this.credit<2*TILE||this.priorState!=='normal'||this.priorGround||!this.priorDouble||q.doubleAvail||q.onGround||q.inWater||q.body.vy>=0||this.priorVy<0||x!==this.priorX||y!==this.priorFeet||!p.input.pressed('jump')||p.input.axisX()!==1||x<gapLeft||x>=gapRight){this.fail(p);return;}
  this.trueDouble=true;this.mode='doubled';
 }
 recordInterruption(p:Play){if(this.mode==='flight'||this.mode==='dash'||this.mode==='afterDash'||this.mode==='doubled')this.fail(p);}
 private at(p:Play){return support(p,L.lower)&&Math.abs(p.player.cx-center(L.read[0]))<=18&&Math.abs(p.player.body.vx)<.8;}
 override update(p:Play){
  if(p.modal)return;const q=p.player,w=words[p.game.settings.lang];
  if(!this.valid(p)||p.deathT||p.respawnT||p.hp<=0||q.state==='dead'||q.state==='hurt'){this.clear();return;}
  if(neonRoadEarned(p.save)||this.earned){if(this.at(p)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(this.mode==='idle'||this.mode==='miss')return;
  if(p.hp<this.hp||q.inWater||++this.elapsed>1500){this.fail(p);return;}
  if(this.mode==='landed'){
   if(q.cx<gapLeft||support(p,L.launch)){this.fail(p);return;}
   if(this.at(p)&&p.input.pressed('up')){p.input.consume();this.mode='earned';
    // Future e793 may consume a local preview witness; no ordinary slot write.
    if(p.slot<0||p.disposablePreview)p.recordNeonPreviewApproach?.();
    if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_NEON_ROAD_ROOM)&&!neonRoadEarned(p.save)){p.save.flags[RIM_NEON_ROAD_RECEIPT]=1;p.autosave();}
    p.toastMsg(w.done,cream);
   }
   return;
  }
  if(this.mode==='dash'){
   const dx=q.cx-this.dashLast;
   if(dx<0||dx>MOVE.dashSpeed+2||q.dashUp){this.fail(p);return;}
   this.credit+=this.gapCredit(this.dashLast,q.cx);this.dashLast=q.cx;
   if(q.state!=='dash'){if(q.state!=='normal'||q.dashT>0||this.credit<2*TILE){this.fail(p);return;}this.mode='afterDash';}
  }
  if(this.mode==='doubled'&&q.x>=beamRight)this.clearBeam=true;
  if(this.elapsed>240||q.bottom>L.catch[2]*TILE+1||q.cx<gapLeft-4*TILE||q.cx>(L.target[1]+1)*TILE){this.fail(p);return;}
  if(q.onGround&&q.body.vy>=0){if(this.mode==='doubled'&&this.trueDash&&this.trueDouble&&this.clearBeam&&support(p,L.target)){this.mode='landed';this.elapsed=0;p.toastMsg(w.land,cream);}else this.fail(p);}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!neonRoadMounted(p))return;const camX=this.x-x,camY=this.y-y;
  for(const span of NEON_ROAD_ART.cables)drawNeonRoadCloth(c,p.def,span,p.time,rimNeonRoadGust(p.time),camX,camY);
  const rx=center(L.read[0])-camX,ry=(L.read[1]+1)*TILE-camY;
  // Readable fastening fixed to the actual lower floor, no fake platform.
  c.save();c.fillStyle='#302235';c.fillRect(rx-7,ry-18,14,18);c.fillStyle='#76535a';c.fillRect(rx-6,ry-17,12,16);c.fillStyle='#b78972';c.fillRect(rx-4,ry-15,8,1);c.fillRect(rx-3,ry-12,6,2);c.fillStyle=this.earned||neonRoadEarned(p.save)?'#8db2a3':'#d2bbba';c.fillRect(rx-2,ry-9,4,4);c.restore();
  if(!p.modal&&this.at(p)&&(this.mode==='landed'||this.earned||neonRoadEarned(p.save)))prompt(p,rx,ry-38,words[p.game.settings.lang].read);
 }
}
