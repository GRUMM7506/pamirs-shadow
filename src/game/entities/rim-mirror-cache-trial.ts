import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {mirrorCacheFloatFrame,mirrorCacheTetherFrame,mirrorCacheBoardFrame,type MirrorCacheFloatPhase} from '../../gfx/lake-mirror-cache';
import {mirrorRoadAllows} from '../../story/expedition-mirror-road-route';
import {mirrorCachePaid,mirrorCacheDiscovered} from '../../story/expedition-mirror-cache-route';
import {RIM_MIRROR_CACHE_ROOM,RIM_MIRROR_CACHE_RECEIPT,RIM_MIRROR_CACHE_LAYOUT as L,isAuthoredRimMirrorCache} from '../../world/mirror-cache-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Phase='idle'|'wet'|'crossing'|'opposed'|'refill'|'leap'|'landed'|'earned'|'miss';
const cream='#c6e1df',center=(x:number)=>(x+.5)*TILE;
const words={ru:{hint:'Поплавок ныряет под берег.',miss:'Под берегом остаётся воздух.',read:'Осмотреть метку мастера',done:'Метка мастера. +40 монет.',paid:'Метка мастера уже найдена.'},tg:{hint:'Шиновар зери соҳил ғӯта мезанад.',miss:'Зери соҳил ҳаво мемонад.',read:'Нишони усторо бин',done:'Нишони усто. +40 танга.',paid:'Нишони усто аллакай ёфт шуд.'},en:{hint:'The float dips under the bank.',miss:'Air remains beneath the bank.',read:'Inspect the maker mark',done:'Maker mark. +40 coins.',paid:'The maker mark has been found.'}} as const;
type CurrentDef={x:number,y:number,w:number,h:number,flow:number,period:number,readable:boolean};
export function mirrorCacheCurrentDefs(p:Pick<Play,'def'>){const a=(p.def.ents??[]).filter(e=>e.type==='current');const spec=([x,y,w,h]:readonly[number,number,number,number],flow:number)=>a.some(e=>e.x===x&&e.y===y&&e.w===w&&e.h===h&&e.flow===flow&&e.period===L.period&&e.readable===true);return a.length===2&&spec(L.surface,L.surfaceFlow)&&spec(L.deep,L.deepFlow);}
export function mirrorCacheTrialMounted(p:Pick<Play,'def'|'map'>){if(!isAuthoredRimMirrorCache(p.def)||!p.def.secret||!mirrorCacheCurrentDefs(p))return false;for(const [x,y] of [L.control,L.claim])if(p.map.raw(x,y)!==T.EMPTY||p.map.raw(x,y-1)!==T.EMPTY||p.map.raw(x,y+1)!==T.SOLID)return false;const [l,t,r,b]=L.sill,[a,u,c,d]=L.water,[pl,pt,pr,pb]=L.airPocket;for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(p.map.raw(x,y)!==T.SOLID)return false;for(let y=u;y<=d;y++)for(let x=a;x<=c;x++)if(p.map.raw(x,y)!==T.WATER)return false;for(let y=pt;y<=pb;y++)for(let x=pl;x<=pr;x++)if(p.map.raw(x,y)!==T.EMPTY)return false;return true;}
export function mirrorCacheCurrentAt(fields:readonly Pick<CurrentDef,'x'|'y'|'w'|'h'|'flow'>[],x:number,y:number){return fields.find(c=>x>=c.x&&x<c.x+c.w&&y>=c.y&&y<c.y+c.h)?.flow??0;}
export class RimMirrorCacheTrial extends Entity{
 private mode:Phase='idle';private wet=0;private opposed=0;private priorX=0;private priorY=0;private priorAir=600;private priorHead=false;private priorTorso=false;private sampled=0;private surfaceFlow=L.surfaceFlow as number;private deepFlow=L.deepFlow as number;private phaseTick=0;private elapsed=0;
 get phase(){return this.mode;}get submergedTicks(){return this.wet;}get opposedDistance(){return this.opposed;}get refillWitness(){return ['refill','leap','landed','earned'].includes(this.mode);}get earned(){return this.mode==='earned';}
 get floatPhase():MirrorCacheFloatPhase{const age=this.phaseTick%L.period;return this.surfaceFlow<0?'dipping':this.phaseTick< L.period?'rest':age<65?'returning':age<100?'rising':'rest';}
 get floatPosition():readonly[number,number]{const age=this.phaseTick%L.period,home=L.floatHome,dive=L.floatDive;const s=this.surfaceFlow<0?Math.min(1,age/75):this.phaseTick<L.period?0:Math.max(0,1-age/85);const y=home[1]+(dive[1]-home[1])*Math.min(1,s*2.5),x=home[0]+(dive[0]-home[0])*Math.max(0,(s-.4)/.6);return [x*TILE,y*TILE];}
 constructor(){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 sampleCurrent(p:Play,surface:number,deep:number,tick:number){const q=p.player;this.priorX=q.cx;this.priorY=q.bottom;this.priorAir=q.air;this.priorHead=p.map.at(q.cx,q.y+2)===T.WATER;this.priorTorso=p.map.at(q.cx,q.cy)===T.WATER;this.sampled=p.current(q.cx,q.cy);this.surfaceFlow=surface;this.deepFlow=deep;this.phaseTick=tick;}
 private valid(p:Play){return mirrorCacheTrialMounted(p)&&mirrorRoadAllows(p.save);}
 private support(p:Play){const q=p.player;return q.onGround&&q.body.vy>=0&&q.state==='normal'&&!q.inWater&&q.bottom===27*TILE&&q.cx>=L.bank[0]*TILE&&q.cx<(L.bank[1]+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private reset(mode:Phase='idle'){this.mode=mode;this.wet=this.opposed=this.elapsed=0;}
 recordSurface(p:Play,x:number,y:number){if(this.mode!=='refill')return;const q=p.player;if(this.valid(p)&&p.input.pressed('jump')&&p.input.axisX()===-1&&x===this.priorX&&y===this.priorY&&q.cx>=28*TILE&&q.cx<31*TILE&&q.swimming&&q.inWater&&q.body.vy<0&&p.map.at(q.cx,q.y+2)!==T.WATER&&p.map.at(q.cx,q.bottom-1)===T.WATER){this.mode='leap';this.elapsed=0;}else this.reset('miss');}
 recordInterruption(){if(['crossing','opposed','refill','leap','landed'].includes(this.mode))this.reset('miss');}
 override update(p:Play){if(!mirrorCacheTrialMounted(p)||p.modal)return;const q=p.player,w=words[p.game.settings.lang],at=this.support(p)&&Math.abs(q.cx-center(L.claim[0]))<=20&&Math.abs(q.body.vx)<.8;
  if(mirrorCachePaid(p.save)||this.earned){if(at&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.paid,cream);}return;}
  if(!this.valid(p)||p.deathT||p.respawnT||q.state==='hurt'||q.state==='dead'){this.reset();return;}
  const head=p.map.at(q.cx,q.y+2)===T.WATER,torso=p.map.at(q.cx,q.cy)===T.WATER,wet=p.map.touches(q.x,q.y,q.body.w,q.body.h,T.WATER);
  if(this.mode==='idle'||this.mode==='miss'||this.mode==='wet'){if(head&&torso&&q.swimming&&q.cx>=38*TILE&&q.air<600&&this.surfaceFlow<0&&this.deepFlow>0){this.wet++;this.mode='wet';if(this.wet>=6)this.mode='crossing';}else if(!head||this.deepFlow<=0)this.reset(this.mode==='miss'?'miss':'idle');}
  if(this.mode==='crossing'){if(this.priorHead&&this.priorTorso&&head&&torso&&q.swimming&&this.sampled>0&&this.deepFlow>0&&p.input.axisX()===-1&&q.cx<this.priorX)this.opposed+=this.priorX-q.cx;else if(this.deepFlow<=0||!wet){this.reset('miss');return;}
   if(this.opposed>=5*TILE&&q.cx<=32*TILE){this.mode='opposed';p.toastMsg(w.miss,cream);}}
  if(this.mode==='opposed'){if(q.cx<28*TILE||q.cx>33*TILE||!wet){this.reset('miss');return;}if(!head&&torso&&q.swimming&&q.air>this.priorAir&&q.air===Math.min(600,this.priorAir+6)){this.mode='refill';this.elapsed=0;}}
  if(this.mode==='refill'){if(q.cx<28*TILE||q.cx>33*TILE||++this.elapsed>180||!wet&&(q.onGround&&q.body.vy>=0||q.bottom<27*TILE)){this.reset('miss');return;}}
  if(this.mode==='leap'){if(++this.elapsed>90){this.reset('miss');return;}if(this.support(p)){this.mode='landed';}else if(q.onGround&&q.body.vy>=0&&!wet)this.reset('miss');}
  if(this.mode==='landed'){if(!this.support(p)){this.reset('miss');return;}if(at&&p.input.pressed('up')){p.input.consume();this.mode='earned';if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_MIRROR_CACHE_ROOM)&&mirrorCacheDiscovered(p.save)&&!mirrorCachePaid(p.save)){p.save.flags[RIM_MIRROR_CACHE_RECEIPT]=1;p.save.coins+=40;p.autosave();}p.toastMsg(w.done,cream);}}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){const cx=this.x-x,cy=this.y-y,[fx,fy]=this.floatPosition;mirrorCacheTetherFrame(c,[[39.5*TILE-cx,23.25*TILE-cy],[40.5*TILE-cx,28.5*TILE-cy],[fx-cx,fy-cy]]);mirrorCacheFloatFrame(c,fx-cx,fy-cy,this.floatPhase);const bx=center(L.claim[0])-cx,by=(L.claim[1]+1)*TILE-cy,paid=mirrorCachePaid(p.save)||this.earned;mirrorCacheBoardFrame(c,bx,by,this.mode==='landed',paid);if(this.support(p)&&Math.abs(p.player.cx-center(L.claim[0]))<=20&&(paid||this.mode==='landed'))prompt(p,bx,by-40,words[p.game.settings.lang].read);}
}
