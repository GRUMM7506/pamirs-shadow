import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {riverCacheAllows,riverCacheLinked,riverCacheDiscovered,riverCachePaid,riverCacheHasBird,RIVER_CACHE_COINS} from '../../story/expedition-river-cache-route';
import {RIM_RIVER_CACHE_RECEIPT,RIM_RIVER_CACHE_BIRD,RIM_RIVER_CACHE_LAYOUT as L,isAuthoredRimRiverCache} from '../../world/river-rim-cache-route';
import {isAuthoredRimRiverRoad} from '../../world/river-rim-road-route';
import type {RoomDef} from '../../world/room';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {riverCacheClaimFrame,riverCacheRootMark,riverCacheLeafCurrent} from '../../gfx/tugai-river-cache';
const center=(x:number)=>(x+.5)*TILE,cream='#dce2ba';
const words={
 ru:{hint:'Листья исчезают под корнем.',pocket:'Здесь вода не достаёт до свода.',ready:'Корни чуть разошлись.',miss:'У настила можно перевести дух.',claim:'Осмотреть птицу из коры',paid:'Птица из коры. +30 монет.',done:'Птица уже в журнале.',note:'Остался след резьбы.'},
 tg:{hint:'Баргҳо зери реша нопадид мешаванд.',pocket:'Об ба сақф намерасад.',ready:'Решаҳо каме ҷудо шуданд.',miss:'Назди тахтаҳо нафас гирифтан мумкин аст.',claim:'Парандаи пӯсти дарахтро бин',paid:'Парандаи пӯсти дарахт. +30 танга.',done:'Паранда аллакай дар дафтар аст.',note:'Изи кандакорӣ боқист.'},
 en:{hint:'Leaves disappear beneath the root.',pocket:'Water does not reach the ceiling here.',ready:'The roots parted slightly.',miss:'Catch your breath by the deck.',claim:'Inspect the bark bird',paid:'Bark bird. +30 coins.',done:'The bird is already in the journal.',note:'A carving trace remains.'},
} as const;
type Phase='idle'|'entry'|'under'|'pocket'|'surface'|'leap'|'ready'|'miss';
type Span=readonly[number,number,number];type Box=readonly[number,number,number,number];
function fill(p:Pick<Play,'map'>,[l,t,r,b]:Box,tile:number){for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(p.map.raw(x,y)!==tile)return false;return true;}
function ground(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&(p.map.oneWayBelow(q.x,q.bottom,q.body.w)||p.map.solidRect(q.x,q.bottom,q.body.w,1));}
function rawMount(p:Pick<Play,'map'>,[x,y]:readonly[number,number],floor:number){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===floor;}
export function riverCacheRoadMountMap(p:Pick<Play,'map'>){return rawMount(p,L.control,T.ONEWAY)&&fill(p,L.root,T.SOLID)&&fill(p,[1,13,3,19],T.WATER)&&fill(p,[6,13,7,19],T.WATER)&&fill(p,[1,17,7,19],T.WATER)&&fill(p,[1,6,3,10],T.EMPTY)&&fill(p,[1,11,3,11],T.ONEWAY);}
export function riverCacheSeamMounted(p:Pick<Play,'def'|'map'>,cache?:RoomDef){return isAuthoredRimRiverRoad(p.def)&&riverCacheLinked(cache,p.def)&&riverCacheRoadMountMap(p);}
export function riverCacheClaimMounted(p:Pick<Play,'def'|'map'>,road?:RoomDef){return isAuthoredRimRiverCache(p.def)&&riverCacheLinked(p.def,road)&&rawMount(p,L.claim,T.SOLID);}
export class RimRiverCacheSeam extends Entity{
 private mode:Phase='idle';private crossedRoot=false;private refill=0;private jumped=false;private elapsed=0;private hp=0;private priorX=0;private priorBottom=0;private priorHead=false;private priorTorso=false;private priorAir:number=MOVE.airMax;
 get phase(){return this.mode;}get underWitness(){return this.crossedRoot;}get airRecovery(){return this.refill;}get pocketWitness(){return this.refill>=12;}get surfaceWitness(){return this.jumped;}get gateReady(){return this.mode==='ready'&&this.crossedRoot&&this.pocketWitness&&this.jumped;}
 constructor(private readonly cache?:RoomDef){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 sample(p:Play){const q=p.player;this.priorX=q.cx;this.priorBottom=q.bottom;this.priorHead=p.map.at(q.cx,q.y+2)===T.WATER;this.priorTorso=p.map.at(q.cx,q.cy)===T.WATER;this.priorAir=q.air;}
 private valid(p:Play){return riverCacheSeamMounted(p,this.cache)&&riverCacheAllows(p.save)&&p.has('swim');}
 private clear(mode:Phase='idle'){this.mode=mode;this.crossedRoot=this.jumped=false;this.refill=this.elapsed=0;}
 private fail(p:Play){if(this.mode==='idle'||this.mode==='miss')return;this.clear('miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}
 recordInterruption(p:Play){this.fail(p);}
 recordSurface(p:Play,x:number,y:number){if(this.mode!=='surface')return;const q=p.player;
  if(this.valid(p)&&this.crossedRoot&&this.pocketWitness&&this.priorTorso&&!this.priorHead&&q.swimming&&q.inWater&&p.input.pressed('jump')&&q.body.vy<0&&x===this.priorX&&y===this.priorBottom&&q.cx>=1*TILE&&q.cx<4*TILE&&p.map.at(q.cx,q.bottom-1)===T.WATER){this.jumped=true;this.mode='leap';this.elapsed=0;}else this.fail(p);
 }
 canCross(p:Play){const q=p.player;return this.valid(p)&&this.gateReady&&q.state==='normal'&&!q.inWater&&q.bottom===11*TILE&&q.cx<2*TILE&&q.body.vx<0;}
 override update(p:Play){
  if(!riverCacheSeamMounted(p,this.cache)||p.deathT||p.respawnT||p.hp<=0){this.clear();return;}if(p.modal)return;
  const q=p.player,w=words[p.game.settings.lang],xx=q.cx/TILE,head=p.map.at(q.cx,q.y+2)===T.WATER,torso=p.map.at(q.cx,q.cy)===T.WATER,sub=head&&torso&&q.swimming,wet=p.map.touches(q.x,q.y,q.body.w,q.body.h,T.WATER),dx=q.cx-this.priorX;
  if(this.mode==='idle'||this.mode==='miss'){if(this.valid(p)&&ground(p,[8,11,11])&&Math.abs(q.cx-center(L.control[0]))<=18&&Math.abs(q.body.vx)<.8&&p.input.pressed('up')){p.input.consume();this.clear('entry');this.hp=p.hp;p.toastMsg(w.hint,cream);}return;}
  if(!this.valid(p)||q.state!=='normal'||p.hp<this.hp){this.fail(p);return;}
  if(this.mode==='entry'){if(sub&&xx>=6.2&&xx<7.8&&q.y>=17*TILE&&q.air<MOVE.airMax){this.mode='under';this.elapsed=0;}
   else if(++this.elapsed>500||xx<5.9||xx>=12)this.fail(p);return;}
  if(this.mode==='under'){
   if(!sub||!this.priorHead||!this.priorTorso||q.y<17*TILE||Math.abs(dx)>5||xx>=8||++this.elapsed>500){this.fail(p);return;}
   if(xx>=3.7&&xx<=5.8&&dx<0&&p.input.axisX()===-1)this.crossedRoot=true;
   if(this.crossedRoot&&q.x+q.body.w<=4*TILE&&xx<3.7&&dx<0&&p.input.axisX()===-1){this.mode='pocket';this.elapsed=0;p.toastMsg(w.pocket,cream);}return;
  }
  if(this.mode==='pocket'){
   if(!wet||xx<1||xx>=4||Math.abs(dx)>5||++this.elapsed>650){this.fail(p);return;}
   if(!head&&torso&&q.swimming&&q.air>this.priorAir&&q.air===Math.min(MOVE.airMax,this.priorAir+6))this.refill+=q.air-this.priorAir;
   if(this.pocketWitness){this.mode='surface';this.elapsed=0;}return;
  }
  if(this.mode==='surface'){if(!wet||xx<1||xx>=4||++this.elapsed>500)this.fail(p);return;}
  if(this.mode==='leap'){
   if(++this.elapsed>120||xx<.6||xx>=4){this.fail(p);return;}
   if(ground(p,[1,3,11])){this.mode='ready';this.elapsed=0;p.toastMsg(w.ready,cream);}else if(q.onGround&&q.body.vy>=0&&!wet)this.fail(p);return;
  }
  if(this.mode==='ready'&&(xx>=4||q.bottom>11*TILE+1||q.inWater||++this.elapsed>300))this.fail(p);
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!riverCacheSeamMounted(p,this.cache))return;const cx=x+TILE/2,f=y+TILE;riverCacheRootMark(c,cx,f,this.t);riverCacheLeafCurrent(c,L.current[0]*TILE-(this.x-x),L.current[1]*TILE-(this.y-y),this.t);if(!p.modal&&this.valid(p)&&(this.mode==='idle'||this.mode==='miss')&&ground(p,[8,11,11])&&Math.abs(p.player.cx-center(L.control[0]))<=18)prompt(p,cx,f-33,words[p.game.settings.lang].hint);}
}
export class RimRiverCacheClaim extends Entity{
 readonly entered:boolean;private done=false;get earned(){return this.done;}
 constructor(entered:boolean,private readonly road?:RoomDef){super();this.x=L.claim[0]*TILE;this.y=L.claim[1]*TILE;this.entered=entered;}
 private at(p:Play){return riverCacheClaimMounted(p,this.road)&&ground(p,[5,9,11])&&Math.abs(p.player.cx-center(L.claim[0]))<=18&&Math.abs(p.player.body.vx)<.8;}
 override update(p:Play){if(!this.at(p)||p.modal||!p.input.pressed('up'))return;const w=words[p.game.settings.lang];if(riverCachePaid(p.save)||this.done){p.input.consume();p.toastMsg(riverCacheHasBird(p.save)?w.done:w.note,cream);return;}if(!this.entered)return;
  p.input.consume();let awarded=false;if(p.slot>=0&&!p.disposablePreview&&riverCacheDiscovered(p.save)&&Array.isArray(p.save.collected)&&!p.save.collected.includes(RIM_RIVER_CACHE_BIRD)){p.save.flags[RIM_RIVER_CACHE_RECEIPT]=1;p.save.collected.push(RIM_RIVER_CACHE_BIRD);p.save.coins+=RIVER_CACHE_COINS;awarded=true;p.autosave();}
  this.done=awarded||p.slot<0||p.disposablePreview;p.toastMsg(awarded?w.paid:riverCacheHasBird(p.save)?w.done:w.note,cream);
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){const cx=x+TILE/2,f=y+TILE,paid=riverCacheHasBird(p.save)||this.done;riverCacheClaimFrame(c,cx,f,this.entered&&!riverCachePaid(p.save)||paid,paid);if(this.at(p)&&(this.entered||paid)&&!p.modal)prompt(p,cx,f-46,words[p.game.settings.lang].claim);}
}
