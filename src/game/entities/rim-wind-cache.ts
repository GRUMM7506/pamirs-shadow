import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {windGust} from '../player';
import {windCacheStrapFrame,windCacheClaimFrame} from '../../gfx/pamir-wind-cache';
import {windRoadAllows} from '../../story/expedition-wind-road-route';
import {windCacheLinked,windCachePaid,windCacheHasPatch,windCacheDiscovered,WIND_CACHE_PATCH_KEY} from '../../story/expedition-wind-cache-route';
import {RIM_WIND_CACHE_RECEIPT,RIM_WIND_CACHE_LAYOUT as L,isAuthoredRimWindCache} from '../../world/wind-rim-cache-route';
import {RIM_WIND_ROAD_LAYOUT as P,isAuthoredRimWindRoad} from '../../world/wind-rim-road-route';
import type {RoomDef} from '../../world/room';
import {Entity} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e8d5b0';
export const WIND_CACHE_WIND=.12;
export function windCacheWind(px:number,py:number,time:number){return px>=43*TILE&&px<55*TILE&&py>=TILE&&py<11*TILE?-WIND_CACHE_WIND*windGust(time):0;}
export const windCacheRing=(x:number,y:number)=>x===center(L.ring[0])&&y===center(L.ring[1]);
const words={
 ru:{hint:'Красная стропа идёт против ветра.',ready:'Под снегом глубокая полка.',miss:'Внизу безопасная опора.',claim:'Осмотреть мешок проводников',paid:'Нашивка проводников. +60 монет.',done:'Нашивка уже в витрине.',note:'Старый мешок сохранился под снегом.'},
 tg:{hint:'Тасмаи сурх бар зидди бод меҷунбад.',ready:'Зери барф рафи чуқур ҳаст.',miss:'Поён такягоҳи бехатар ҳаст.',claim:'Халтаи роҳбаладонро бин',paid:'Нишони роҳбаладон. +60 танга.',done:'Нишон аллакай дар маҷмӯа аст.',note:'Халтаи кӯҳна зери барф мондааст.'},
 en:{hint:'The red strap strains against the wind.',ready:'A deep shelf lies beneath the snow.',miss:'There is a safe ledge below.',claim:'Inspect the guides sack',paid:'Guides patch. +60 coins.',done:'The patch is already in the collection.',note:'An old sack sheltered beneath the snow.'}
} as const;
type Phase='idle'|'ready'|'hook'|'flight'|'landed'|'miss';
type Span=readonly[number,number,number];
function ground(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&(p.map.oneWayBelow(q.x,q.bottom,q.body.w)||p.map.solidRect(q.x,q.bottom,q.body.w,1));}
function mount(p:Pick<Play,'map'>,[x,y]:readonly[number,number]){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function windCacheRoadMountMap(p:Pick<Play,'map'>){
 const [rx,ry]=L.ring,[hx,hy]=L.ringRoof;if(hx!==rx||p.map.raw(hx,hy)!==T.SOLID)return false;
 for(let y=hy+1;y<=ry;y++)if(p.map.raw(rx,y)!==T.EMPTY)return false;
 for(const [l,r,f] of [L.shelf,L.roadTread])for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.ONEWAY)return false;
 return true;
}
export function windCacheSeamMounted(p:Pick<Play,'def'|'map'>,cache?:RoomDef){return isAuthoredRimWindRoad(p.def)&&windCacheLinked(cache,p.def)&&mount(p,L.control)&&windCacheRoadMountMap(p);}
export function windCacheClaimMounted(p:Pick<Play,'def'|'map'>,road?:RoomDef){return isAuthoredRimWindCache(p.def)&&windCacheLinked(p.def,road)&&mount(p,L.claim);}
export class RimWindCacheSeam extends Entity{
 private mode:Phase='idle';private hooked=false;private popped=false;private landed=false;private released=false;private sample:{distance:number;t:number;released:boolean}|null=null;private elapsed=0;
 get phase(){return this.mode;}get hookWitness(){return this.hooked;}get hookReleased(){return this.popped;}get landingWitness(){return this.landed;}get gateReady(){return this.mode==='landed'&&this.landed;}
 constructor(private readonly cache:RoomDef|undefined){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 private valid(p:Play){if(!windCacheSeamMounted(p,this.cache))return false;const a=p.ents.filter(e=>e instanceof Anchor&&!e.dead);return a.length===3&&[P.first,P.second,L.ring].every(([x,y])=>a.filter(e=>e.cx===center(x)&&e.cy===center(y)).length===1);}
 private allows(p:Play){return windRoadAllows(p.save)&&p.has('hook');}
 private clear(mode:Phase='idle'){this.mode=mode;this.hooked=this.popped=this.landed=this.released=false;this.sample=null;this.elapsed=0;}
 private fail(p:Play){if(this.mode==='idle'||this.mode==='miss')return;this.clear('miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}
 ringReady(p:Play){return this.valid(p)&&this.allows(p)&&this.mode==='ready';}
 canCross(p:Play){const q=p.player,[l,r]=L.road;return this.valid(p)&&this.allows(p)&&this.gateReady&&q.state==='normal'&&q.body.vy<=0&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&q.cy<TILE;}
 recordHook(p:Play,x:number,y:number){const q=p.player;if(!this.ringReady(p)||!windCacheRing(x,y)||q.state!=='hook'||q.hookT!==0||q.hookTarget?.x!==x||q.hookTarget.y!==y||!p.input.pressed('dash')||q.cx<=x){this.fail(p);return;}this.mode='hook';this.hooked=true;this.elapsed=0;}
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
  if(this.mode==='idle'||this.mode==='miss'){if(this.allows(p)&&ground(p,[52,54,11])&&Math.abs(q.cx-center(L.control[0]))<18&&Math.abs(q.body.vx)<.8&&p.input.pressed('up')){p.input.consume();this.clear('ready');p.toastMsg(w.hint,cream);}return;}
  if(!this.allows(p)||q.state==='hurt'){this.fail(p);return;}
  if(this.mode==='ready'){if(q.state!=='normal'||++this.elapsed>240||q.cx<49*TILE||q.cx>55*TILE||q.bottom>11*TILE+1)this.fail(p);return;}
  if(this.mode==='hook'){this.follow(p);return;}
  if(this.mode==='flight'){if(q.state!=='normal'||++this.elapsed>120){this.fail(p);return;}if(q.onGround&&q.body.vy>=0){if(this.hooked&&this.popped&&ground(p,L.shelf)){this.landed=true;this.mode='landed';this.elapsed=0;p.toastMsg(w.ready,cream);}else this.fail(p);}return;}
  if(this.mode==='landed'&&(q.state!=='normal'||++this.elapsed>300||q.bottom>6*TILE||q.cx<43*TILE||q.cx>47*TILE))this.fail(p);
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!this.valid(p))return;const camX=this.x-x,camY=this.y-y;const sx=center(L.strap[0]),sy=center(L.strap[1]);windCacheStrapFrame(c,sx-camX,sy-camY,windCacheWind(sx,sy,p.time),WIND_CACHE_WIND);if(!p.modal&&this.allows(p)&&(this.mode==='idle'||this.mode==='miss')&&ground(p,[52,54,11])&&Math.abs(p.player.cx-center(L.control[0]))<18)prompt(p,center(L.control[0])-camX,feet(L.control[1])-camY-45,words[p.game.settings.lang].hint);}
}
export class RimWindCacheClaim extends Entity{
 readonly entered:boolean;private done=false;
 get earned(){return this.done;}
 constructor(p:Play,private readonly road?:RoomDef){super();this.x=L.claim[0]*TILE;this.y=L.claim[1]*TILE;this.entered=p.windCacheArrival;}
 private at(p:Play){const q=p.player;return windCacheClaimMounted(p,this.road)&&ground(p,L.upper)&&Math.abs(q.cx-center(L.claim[0]))<=18&&Math.abs(q.body.vx)<.8;}
 override update(p:Play){if(!this.at(p)||p.modal||!p.input.pressed('up'))return;const w=words[p.game.settings.lang];if(windCachePaid(p.save)||this.done){p.input.consume();p.toastMsg(windCacheHasPatch(p.save)?w.done:w.note,cream);return;}if(!this.entered)return;p.input.consume();this.done=true;let awarded=false;if(p.slot>=0&&!p.disposablePreview&&windCacheDiscovered(p.save)&&!windCachePaid(p.save)&&Array.isArray(p.save.collected)){p.save.flags[RIM_WIND_CACHE_RECEIPT]=1;if(!p.save.collected.includes(WIND_CACHE_PATCH_KEY)){p.save.collected.push(WIND_CACHE_PATCH_KEY);p.save.coins+=60;awarded=true;}p.autosave();}p.toastMsg(awarded?w.paid:windCacheHasPatch(p.save)?w.done:w.note,cream);}
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){const cx=x+TILE/2,fy=y+TILE,paid=windCacheHasPatch(p.save)||this.done;windCacheClaimFrame(c,cx,fy,this.entered&&!windCachePaid(p.save)||paid,paid);if(this.at(p)&&(this.entered||paid))prompt(p,cx,fy-40,words[p.game.settings.lang].claim);}
}
