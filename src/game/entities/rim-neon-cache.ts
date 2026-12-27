import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {Entity} from '../entity';
import type {Play} from '../play';
import type {RoomDef} from '../../world/room';
import {prompt} from './items';
import {RIM_NEON_CACHE_LAYOUT as L,RIM_NEON_CACHE_RECEIPT,RIM_NEON_CACHE_PLATE} from '../../world/neon-rim-cache-route';
import {neonCacheLinked,neonCacheAllows,neonCacheDiscovered,neonCachePaid,neonCacheHasPlate,NEON_CACHE_COINS} from '../../story/expedition-neon-cache-route';
import {drawNeonCacheReflection,drawNeonCachePlate} from '../../gfx/expedition-city-neon-cache';
type Span=readonly[number,number,number];type Phase='idle'|'flight'|'doubled'|'ready'|'miss';
const center=(x:number)=>(x+.5)*TILE,cream='#d6c0a5';
const words={
 ru:{hint:'В стекле ещё осталось окно.',miss:'Стекло потемнело.',ready:'За обрешёткой дрогнула рама.',claim:'Осмотреть сменную пластину',paid:'Сменная пластина. +40 монет.',done:'Пластина уже в журнале.',read:'Осмотреть отпечаток',note:'На дереве остался отпечаток.'},
 tg:{hint:'Дар шиша ҳанӯз тирезае мондааст.',miss:'Шиша торик шуд.',ready:'Паси панҷара чорчӯба ҷунбид.',claim:'Лавҳаи ивазиро бин',paid:'Лавҳаи ивазӣ. +40 танга.',done:'Лавҳа аллакай дар дафтар аст.',read:'Изро бин',note:'Дар чӯб изе боқӣ монд.'},
 en:{hint:'A window remains in the glass.',miss:'The glass went dark.',ready:'A frame shifted behind the slats.',claim:'Inspect the spare sign plate',paid:'Spare sign plate. +40 coins.',done:'The plate is already in the journal.',read:'Inspect the imprint',note:'An imprint remains in the wood.'}
} as const;
function ground(p:Play,[l,r,f]:Span,oneWay=false){const q=p.player;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&(oneWay?p.map.oneWayBelow(q.x,q.bottom,q.body.w):p.map.solidRect(q.x,q.bottom,q.body.w,1));}
function raw(p:Pick<Play,'map'>,l:number,r:number,f:number,t:number){for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==t)return false;return true;}
export function neonCacheSeamMounted(p:Pick<Play,'map'|'def'>,cache?:RoomDef){const [l,r,f]=L.high,[u,v,b]=L.stance;return neonCacheLinked(cache,p.def)&&raw(p,l,r,f,T.ONEWAY)&&raw(p,l,r,f-1,T.EMPTY)&&raw(p,l,r,f-2,T.EMPTY)&&raw(p,u,v,b,T.SOLID)&&raw(p,u,v,b-1,T.EMPTY)&&raw(p,u,v,b-2,T.EMPTY)&&p.map.raw(L.reflection[0],4)===T.SOLID&&p.map.raw(...L.reflection)===T.EMPTY;}
export function neonCacheClaimMounted(p:Pick<Play,'map'|'def'>,road?:RoomDef){const[x,y]=L.claim;return neonCacheLinked(p.def,road)&&raw(p,x-1,x+1,y,T.EMPTY)&&raw(p,x-1,x+1,y-1,T.EMPTY)&&raw(p,x-1,x+1,y+1,T.SOLID);}
export class RimNeonCacheSeam extends Entity{
 private mode:Phase='idle';private dwell=0;private elapsed=0;private hp=0;private first=false;private left=false;private reversed=false;private doubled=false;private high=false;private priorX=0;private priorFeet=0;private priorGround=false;private priorDouble=false;private priorState='normal';private priorVx=0;private priorFace=0;private priorReady=false;
 get phase(){return this.mode;}get reflectionWitness(){return this.dwell;}get takeoffWitness(){return this.first;}get reversalWitness(){return this.reversed;}get doubleWitness(){return this.doubled;}get landingWitness(){return this.high;}get gateReady(){return this.mode==='ready'&&this.first&&this.reversed&&this.doubled&&this.high;}
 constructor(private readonly cache?:RoomDef){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 private valid(p:Play){return p.ents.includes(this)&&neonCacheSeamMounted(p,this.cache)&&neonCacheAllows(p.save)&&p.has('double')&&!p.deathT&&!p.respawnT&&p.hp>0;}
 reflectionVisible(p:Play){const q=p.player;return neonCacheSeamMounted(p,this.cache)&&ground(p,L.stance)&&q.facing===-1&&Math.abs(q.cx-center(L.control[0]))<=18&&Math.abs(q.body.vx)<.8;}
 sample(p:Play){const q=p.player;this.priorX=q.cx;this.priorFeet=q.bottom;this.priorGround=q.onGround;this.priorDouble=q.doubleAvail;this.priorState=q.state;this.priorVx=q.body.vx;this.priorFace=q.facing;this.priorReady=this.reflectionVisible(p)&&this.dwell>=12;}
 private clear(m:Phase='idle'){this.mode=m;this.dwell=this.elapsed=0;this.first=this.left=this.reversed=this.doubled=this.high=false;}
 private fail(p:Play){if(this.mode==='idle'||this.mode==='miss')return;this.clear('miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}
 recordTakeoff(p:Play,x:number,y:number){const q=p.player;
  if(this.mode==='ready'||this.mode==='flight'||this.mode==='doubled'){this.fail(p);return;}
  if(!this.valid(p)||!this.priorReady||!this.priorGround||!this.priorDouble||this.priorState!=='normal'||this.priorFace!==-1||!q.onGround||!p.input.pressed('jump')||p.input.axisX()!==-1||q.body.vy>=0||x!==this.priorX||y!==this.priorFeet)return;
  this.clear('flight');this.first=true;this.hp=p.hp;
 }
 recordDouble(p:Play,x:number,y:number){const q=p.player;
  if(this.mode!=='flight'){if(this.mode==='doubled'||this.mode==='ready')this.fail(p);return;}
  if(!this.valid(p)||!this.first||!this.left||!this.reversed||this.priorVx<=0||this.priorState!=='normal'||this.priorGround||!this.priorDouble||q.doubleAvail||q.onGround||q.inWater||q.body.vy>=0||!p.input.pressed('jump')||p.input.axisX()!==1||q.facing!==1||x!==this.priorX||y!==this.priorFeet){this.fail(p);return;}
  this.doubled=true;this.mode='doubled';this.elapsed=0;
 }
 recordInterruption(p:Play){this.fail(p);}
 canCross(p:Play){const q=p.player;return this.valid(p)&&this.gateReady&&q.state==='normal'&&!q.inWater&&q.cx>=29*TILE&&q.body.vx>0;}
 override update(p:Play){
  const q=p.player;if(p.modal)return;
  if(!this.valid(p)||q.state!=='normal'){this.clear();return;}
  if(this.mode==='idle'||this.mode==='miss'){
   this.dwell=this.reflectionVisible(p)?Math.min(12,this.dwell+1):0;
   return;
  }
  if(q.inWater||p.hp<this.hp||q.cx<20*TILE||q.cx>31*TILE){this.fail(p);return;}
  const dx=q.cx-this.priorX;
  if(this.mode==='flight'){
   if(this.priorGround&&!q.onGround&&dx<0||!q.onGround&&dx<-.1&&p.input.axisX()===-1)this.left=true;
   if(this.left&&!this.priorGround&&!q.onGround&&dx>.1&&q.body.vx>0&&p.input.axisX()===1&&q.facing===1)this.reversed=true;
   if(q.onGround&&q.body.vy>=0||++this.elapsed>90)this.fail(p);return;
  }
  if(this.mode==='doubled'){
   if(ground(p,L.high,true)){this.high=true;this.mode='ready';this.elapsed=0;p.toastMsg(words[p.game.settings.lang].ready,cream);}
   else if(q.onGround&&q.body.vy>=0||++this.elapsed>100)this.fail(p);
   return;
  }
  if(this.mode==='ready'&&(q.cx<24*TILE||q.bottom>11*TILE+1||++this.elapsed>240))this.fail(p);
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!neonCacheSeamMounted(p,this.cache))return;drawNeonCacheReflection(c,p.def,this.reflectionVisible(p),this.x-x,this.y-y);/* no direct button/result hint before actual reflection */}
}
export class RimNeonCacheClaim extends Entity{
 private done=false;get earned(){return this.done;}
 constructor(readonly entered:boolean,private readonly road?:RoomDef){super();this.x=L.claim[0]*TILE;this.y=L.claim[1]*TILE;}
 private at(p:Play){return p.ents.includes(this)&&neonCacheClaimMounted(p,this.road)&&!p.deathT&&!p.respawnT&&p.hp>0&&ground(p,[L.claim[0]-1,L.claim[0]+1,L.claim[1]+1])&&Math.abs(p.player.cx-center(L.claim[0]))<=18&&Math.abs(p.player.body.vx)<.8;}
 override update(p:Play){
  if(p.modal||!p.input.pressed('up')||!this.at(p))return;
  const w=words[p.game.settings.lang];if(neonCacheHasPlate(p.save)||this.done){p.input.consume();p.toastMsg(neonCacheHasPlate(p.save)?w.done:w.note,cream);return;}
  // Actual arrival, exact one-time durable archive and valid local mount.
  if(!this.entered||!neonCacheAllows(p.save)||!p.has('double')||!neonCacheDiscovered(p.save)||!Array.isArray(p.save.collected)||p.save.collected.includes(RIM_NEON_CACHE_PLATE)||neonCachePaid(p.save)||(p.save.flags[RIM_NEON_CACHE_RECEIPT]!==undefined&&p.save.flags[RIM_NEON_CACHE_RECEIPT]!==0))return;
  p.input.consume();
  if(p.slot>=0&&!p.disposablePreview){p.save.flags[RIM_NEON_CACHE_RECEIPT]=1;p.save.collected.push(RIM_NEON_CACHE_PLATE);p.save.coins+=NEON_CACHE_COINS;p.autosave();p.toastMsg(w.paid,cream);}
  else p.toastMsg(w.note,cream);
  this.done=true;
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!neonCacheClaimMounted(p,this.road))return;const claimed=neonCacheHasPlate(p.save)||this.done;drawNeonCachePlate(c,x+TILE/2,y+TILE,claimed);if(!p.modal&&this.at(p)&&(this.entered||claimed))prompt(p,x+TILE/2,y-30,claimed?words[p.game.settings.lang].read:words[p.game.settings.lang].claim);}
}
