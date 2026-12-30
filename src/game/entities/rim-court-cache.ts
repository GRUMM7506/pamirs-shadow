import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {courtCacheRivetFrame,courtCacheReceiptFrame} from '../../gfx/hisor-court-cache';
import {kilnRayClear} from './rim-kiln-road-trial';
import {courtCacheLinked,courtCacheAllows,courtCacheDiscovered} from '../../story/expedition-court-cache-route';
import {courtCachePaid,courtCacheHasSlip,COURT_CACHE_SLIP_KEY,COURT_CACHE_COINS} from '../../story/expedition-court-cache-reward';
import {RIM_COURT_CACHE_RECEIPT,RIM_COURT_CACHE_LAYOUT as L,isAuthoredRimCourtCache} from '../../world/court-rim-cache-route';
import {RIM_COURT_ROAD_LAYOUT as P,isAuthoredRimCourtRoad} from '../../world/court-rim-road-route';
import type {RoomDef} from '../../world/room';
import {Entity} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e8d5b0';
export const courtCacheRing=(x:number,y:number)=>x===center(L.ring[0])&&y===center(L.ring[1]);
const words={
 ru:{hint:'На заклёпке остался светлый след.',ready:'Стык почти не виден.',miss:'Внизу сухая опора.',lit:'Медный стык поддался.',claim:'Прочитать расписку',paid:'Расписка о ремонте. +55 монет.',done:'Расписка уже в журнале.',note:'Старый стол мастера.'},
 tg:{hint:'Дар парчин изи равшан мондааст.',ready:'Дарз қариб намоён нест.',miss:'Поён такягоҳи хушк ҳаст.',lit:'Дарзи мисӣ кушода шуд.',claim:'Расидро хон',paid:'Расиди таъмир. +55 танга.',done:'Расид аллакай дар дафтар аст.',note:'Мизи кӯҳнаи усто.'},
 en:{hint:'A pale mark remains on the rivet.',ready:'The joint is barely visible.',miss:'There is a dry ledge below.',lit:'The copper joint yielded.',claim:'Read the repair slip',paid:'Repair slip. +55 coins.',done:'The slip is already in the journal.',note:'The old worktable.'}
} as const;
type Phase='idle'|'ready'|'hook'|'flight'|'landed'|'lit'|'miss';
type Span=readonly[number,number,number];
function ground(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&(p.map.oneWayBelow(q.x,q.bottom,q.body.w)||p.map.solidRect(q.x,q.bottom,q.body.w,1));}
function mount(p:Pick<Play,'map'>,[x,y]:readonly[number,number]){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function courtCacheRoadMountMap(p:Pick<Play,'map'>){
 const [rx,ry]=L.ring,[hx,hy]=L.ringRoof;if(hx!==rx||p.map.raw(hx,hy)!==T.SOLID)return false;
 for(let y=hy+1;y<=ry;y++)if(p.map.raw(rx,y)!==T.EMPTY)return false;
 for(let x=L.shelf[0];x<=L.shelf[1];x++)if(p.map.raw(x,L.shelf[2])!==T.ONEWAY)return false;
 if(p.map.raw(...L.rivet)!==T.EMPTY||p.map.raw(...L.rivetBack)!==T.SOLID)return false;
 return true;
}
export function courtCacheSeamMounted(p:Pick<Play,'def'|'map'>,cache?:RoomDef){return isAuthoredRimCourtRoad(p.def)&&courtCacheLinked(cache,p.def)&&mount(p,L.control)&&courtCacheRoadMountMap(p);}
export function courtCacheClaimMounted(p:Pick<Play,'def'|'map'>,road?:RoomDef){return isAuthoredRimCourtCache(p.def)&&courtCacheLinked(p.def,road)&&mount(p,L.claim);}
export class RimCourtCacheSeam extends Entity{
 private mode:Phase='idle';private hooked=false;private popped=false;private landed=false;private released=false;private sample:{distance:number;t:number;released:boolean}|null=null;private elapsed=0;private samples=0;private shining=false;
 get phase(){return this.mode;}get lightWitness(){return this.samples;}get rivetLit(){return this.shining;}get hookWitness(){return this.hooked;}get hookReleased(){return this.popped;}get landingWitness(){return this.landed;}get gateReady(){return this.mode==='lit'&&this.landed;}
 constructor(private readonly cache:RoomDef|undefined){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 private valid(p:Play){if(!courtCacheSeamMounted(p,this.cache))return false;const a=p.ents.filter(e=>e instanceof Anchor&&!e.dead);return a.length===3&&[P.first,P.second,L.ring].every(([x,y])=>a.filter(e=>e.cx===center(x)&&e.cy===center(y)).length===1);}
 private allows(p:Play){return courtCacheAllows(p.save)&&p.has('hook')&&p.has('light');}
 private clear(mode:Phase='idle'){this.mode=mode;this.hooked=this.popped=this.landed=this.released=false;this.sample=null;this.elapsed=0;this.samples=0;this.shining=false;}
 private fail(p:Play){if(this.mode==='idle'||this.mode==='miss')return;this.clear('miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}
 ringReady(p:Play){return this.valid(p)&&this.allows(p)&&this.mode==='ready';}
 canCross(p:Play){const q=p.player;return this.valid(p)&&this.allows(p)&&this.gateReady&&q.state==='normal'&&!q.inWater&&q.bottom===L.roadFloor[2]*TILE&&q.cx<TILE*2&&q.body.vx<0;}
 recordHook(p:Play,x:number,y:number){const q=p.player;if(!this.ringReady(p)||!courtCacheRing(x,y)||q.state!=='hook'||q.hookT!==0||q.hookTarget?.x!==x||q.hookTarget.y!==y||!p.input.pressed('dash')||p.input.axisX()!==-1||q.cx<=x){this.fail(p);return;}this.mode='hook';this.hooked=true;this.elapsed=0;}
 recordInterruption(p:Play){this.fail(p);}
 private follow(p:Play){const q=p.player,ax=center(L.ring[0]),ay=center(L.ring[1]);if(q.state==='hook'){
  if(q.hookTarget?.x!==ax||q.hookTarget.y!==ay||q.hookT>50||q.hookT>1&&p.input.pressed('dash')){this.fail(p);return;}
  if(!p.input.down('dash'))this.released=true;
  this.sample={distance:Math.hypot(q.cx-ax,q.cy-ay),t:q.hookT,released:!p.input.down('dash')};return;
 }
 if(q.state!=='normal'||!this.sample||this.sample.distance>=10||this.sample.t>=50||q.body.vy!==-MOVE.hookPop||q.stateT!==0||Math.hypot(q.cx-ax,q.cy-ay)>10||!this.released||!this.sample.released||p.input.down('dash')){this.fail(p);return;}
 this.popped=true;this.mode='flight';this.sample=null;this.elapsed=0;
 }
 override update(p:Play){if(!this.valid(p)||p.hp<=0||p.deathT||p.respawnT){this.clear();return;}if(p.modal)return;const q=p.player,w=words[p.game.settings.lang];
  if(this.mode==='idle'||this.mode==='miss'){if(this.allows(p)&&ground(p,L.roadFloor)&&Math.abs(q.cx-center(L.control[0]))<18&&Math.abs(q.body.vx)<.8&&p.input.pressed('up')){p.input.consume();this.clear('ready');p.toastMsg(w.hint,cream);}return;}
  if(!this.allows(p)||q.state==='hurt'){this.fail(p);return;}
  if(this.mode==='ready'){if(q.state!=='normal'||++this.elapsed>240||q.cx<5*TILE||q.cx>11*TILE||q.bottom>11*TILE+1)this.fail(p);return;}
  if(this.mode==='hook'){this.follow(p);return;}
  if(this.mode==='flight'){if(q.state!=='normal'||++this.elapsed>120){this.fail(p);return;}if(q.onGround&&q.body.vy>=0){if(this.hooked&&this.popped&&ground(p,L.shelf)){this.landed=true;this.mode='landed';this.elapsed=0;p.toastMsg(w.ready,cream);}else this.fail(p);}return;}
  if(this.mode==='landed'){
  const [rx,ry]=L.rivet,sx=q.cx+q.facing*3,sy=q.cy+2,tx=center(rx),ty=center(ry);
  this.shining=ground(p,L.shelf)&&Math.abs(q.body.vx)<.8&&q.facing===-1&&p.input.down('light')&&p.lighting&&p.light>0&&Math.hypot(tx-sx,ty-sy)<=150&&kilnRayClear(p,sx,sy,tx,ty);
  this.samples=this.shining?this.samples+1:0;
  if(this.samples>=18){this.mode='lit';this.elapsed=0;p.toastMsg(w.lit,cream);return;}
  if(!ground(p,L.shelf)||++this.elapsed>600)this.fail(p);return;
 }
 if(this.mode==='lit'){this.shining=false;if(q.state!=='normal'||++this.elapsed>300||q.cx>7*TILE||q.bottom>11*TILE+1)this.fail(p);}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!this.valid(p))return;const camX=this.x-x,camY=this.y-y;courtCacheRivetFrame(c,center(L.rivet[0])-camX,center(L.rivet[1])-camY,this.shining,this.gateReady);if(!p.modal&&this.allows(p)&&(this.mode==='idle'||this.mode==='miss')&&ground(p,L.roadFloor)&&Math.abs(p.player.cx-center(L.control[0]))<18)prompt(p,center(L.control[0])-camX,feet(L.control[1])-camY-45,words[p.game.settings.lang].hint);}
}
export class RimCourtCacheClaim extends Entity{
 readonly entered:boolean;private done=false;
 get earned(){return this.done;}
 constructor(p:Play,private readonly road?:RoomDef){super();this.x=L.claim[0]*TILE;this.y=L.claim[1]*TILE;this.entered=p.courtCacheArrival;}
 private at(p:Play){const q=p.player;return courtCacheClaimMounted(p,this.road)&&ground(p,L.upper)&&Math.abs(q.cx-center(L.claim[0]))<=18&&Math.abs(q.body.vx)<.8;}
 override update(p:Play){if(!this.at(p)||p.modal||!p.input.pressed('up'))return;const w=words[p.game.settings.lang];if(courtCachePaid(p.save)||this.done){p.input.consume();p.toastMsg(courtCacheHasSlip(p.save)?w.done:w.note,cream);return;}if(!this.entered)return;p.input.consume();let awarded=false;if(p.slot>=0&&!p.disposablePreview&&courtCacheDiscovered(p.save)&&!courtCachePaid(p.save)&&Array.isArray(p.save.collected)&&!p.save.collected.includes(COURT_CACHE_SLIP_KEY)){p.save.flags[RIM_COURT_CACHE_RECEIPT]=1;p.save.collected.push(COURT_CACHE_SLIP_KEY);p.save.coins+=COURT_CACHE_COINS;awarded=true;p.autosave();}this.done=awarded||p.slot<0||p.disposablePreview;p.toastMsg(awarded?w.paid:courtCacheHasSlip(p.save)?w.done:w.note,cream);}
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){const cx=x+TILE/2,fy=y+TILE,paid=courtCacheHasSlip(p.save)||this.done;courtCacheReceiptFrame(c,cx,fy,this.entered&&!courtCachePaid(p.save)||paid,paid);if(this.at(p)&&(this.entered||paid))prompt(p,cx,fy-40,words[p.game.settings.lang].claim);}
}
