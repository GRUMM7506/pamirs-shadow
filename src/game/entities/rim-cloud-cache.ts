import {prompt} from './items';
import {drawCloudCacheRibbon,drawCloudCacheFaded,drawCloudCacheReward} from '../../gfx/expedition-asht-cloud-cache';
import {RIM_CLOUD_CACHE_ART as A} from '../../world/cloud-rim-cache-route';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {Entity} from '../entity';
import type {Play} from '../play';
import {RIM_CLOUD_CACHE_LAYOUT as L,RIM_CLOUD_CACHE_NOTE,RIM_CLOUD_CACHE_RECEIPT,isAuthoredRimCloudCache} from '../../world/cloud-rim-cache-route';
import {isAuthoredRimCloudRoad} from '../../world/cloud-rim-road-route';
import {cloudCacheAllows,cloudCacheLinked,cloudCacheDiscovered,cloudCachePaid,cloudCacheHasNote,CLOUD_CACHE_COINS} from '../../story/expedition-cloud-cache-route';
import type {RoomDef} from '../../world/room';
type Span=readonly[number,number,number];
type Phase='idle'|'flight'|'doubled'|'landed'|'miss'|'earned';
const center=(x:number)=>(x+.5)*TILE,cream='#dfc9a8';
const words={
 ru:{hint:'Осмотреть выцветший пояс',ready:'Край полотна скрывает проход.',miss:'Снизу есть широкая полка.',land:'На пояс легла тень. Выше лежит записка.',claim:'Прочитать записку',paid:'Пояс Мавзуны. +45 монет.',note:'Мавзуна связала ручку ведра поясом, чтобы напоить ягнят в метель.',done:'Записка уже прочитана.'},
 tg:{hint:'Миёнабанди пажмурдаро бин',ready:'Канори матоъ гузаргоҳро мепӯшонад.',miss:'Дар поён рафи васеъ ҳаст.',land:'Соя ба миёнбанд афтод. Болотар навиштаест.',claim:'Навиштаро бихон',paid:'Миёнбанди Мавзуна. +45 танга.',note:'Мавзуна дастаи сатилро бо миёнбанд баст, то дар барф ба барраҳо об диҳад.',done:'Навишта хонда шудааст.'},
 en:{hint:'Inspect the faded belt',ready:'The cloth hides a passage.',miss:'A wide shelf waits below.',land:'The belt is in shadow. A note lies above.',claim:'Read the note',paid:'Mavzuna\'s belt. +45 coins.',note:'Mavzuna bound a broken bucket handle with her belt to water lambs in a blizzard.',done:'The note has already been read.'},
} as const;
function support(p:Play,[l,r,f]:Span){const q=p.player;return q.onGround&&q.state==='normal'&&!q.inWater&&q.body.vy>=0&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&(p.map.solidRect(q.x,q.bottom,q.body.w,1)||p.map.oneWayBelow(q.x,q.bottom,q.body.w));}
function mount(p:Pick<Play,'map'>,[x,y]:readonly[number,number],floor:number){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===floor;}
function hard(p:Pick<Play,'map'>,[l,r,f]:Span){for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
export function cloudCacheSeamMounted(p:Pick<Play,'def'|'map'>,cache?:RoomDef){return isAuthoredRimCloudRoad(p.def)&&cloudCacheLinked(cache,p.def)&&mount(p,L.control,T.SOLID);}
export function cloudCacheTrialMounted(p:Pick<Play,'def'|'map'>,road?:RoomDef){return isAuthoredRimCloudCache(p.def)&&cloudCacheLinked(p.def,road)&&mount(p,L.note,T.SOLID)&&hard(p,L.launch)&&hard(p,L.target)&&hard(p,L.catch)&&hard(p,L.lip);}
export class RimCloudCacheSeam extends Entity{
 private armed=0;get gateReady(){return this.armed>0;}
 constructor(private readonly cache?:RoomDef){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 private valid(p:Play){return cloudCacheSeamMounted(p,this.cache)&&cloudCacheAllows(p.save)&&p.has('double');}
 canCross(p:Play){const q=p.player;return this.valid(p)&&this.gateReady&&q.state==='normal'&&!q.inWater&&q.bottom===11*TILE&&q.cx<31*TILE&&q.body.vx<0;}
 override update(p:Play){const q=p.player;if(!this.valid(p)||p.deathT||p.respawnT||q.state!=='normal'||p.hp<=0){this.armed=0;return;}if(p.modal)return;
 if(this.armed>0&&(q.bottom!==11*TILE||q.cx>36*TILE||q.cx<29*TILE))this.armed=0;
 if(this.armed>0)this.armed--;
 if(support(p,[32,35,11])&&Math.abs(q.cx-center(L.control[0]))<=18&&Math.abs(q.body.vx)<.8&&p.input.pressed('up')){p.input.consume();this.armed=180;p.toastMsg(words[p.game.settings.lang].ready,cream); }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!cloudCacheSeamMounted(p,this.cache))return;const ox=this.x-x,oy=this.y-y;c.save();c.translate(-ox,-oy);const phase=p.time%150;for(const r of A.ribbons)drawCloudCacheRibbon(c,p.def,r,phase,phase>=58&&phase<=104);drawCloudCacheFaded(c,p.def,A.faded,p.time);c.restore();if(!p.modal&&this.valid(p)&&!this.gateReady&&support(p,[32,35,11])&&Math.abs(p.player.cx-center(L.control[0]))<=18)prompt(p,x+8,y-24,words[p.game.settings.lang].hint);}
}
export class RimCloudCacheTrial extends Entity{
 private mode:Phase='idle';private priorX=0;private pf=0;private pv=0;private avail=false;private fromLaunch=false;private n=0;private hp=0;private second=false;
 get phase(){return this.mode;}get doubleWitness(){return this.second;}get earned(){return this.mode==='earned';}
 constructor(readonly entered:boolean,private readonly road?:RoomDef){super();this.x=L.belt[0]*TILE;this.y=L.belt[1]*TILE;}
 sample(p:Play){const q=p.player;this.priorX=q.cx;this.pf=q.bottom;this.pv=q.body.vy;this.avail=q.doubleAvail;this.fromLaunch=support(p,L.launch);}
 private valid(p:Play){return this.entered&&cloudCacheTrialMounted(p,this.road)&&cloudCacheAllows(p.save)&&p.has('double');}
 private clear(m:Phase='idle'){this.mode=m;this.n=0;this.second=false;}
 private fail(p:Play){if(this.mode==='idle'||this.mode==='miss'||this.earned)return;this.clear('miss');p.toastMsg(words[p.game.settings.lang].miss,cream); }
 recordTakeoff(p:Play,x:number,y:number){if(this.mode==='landed'||this.earned)return;if(this.mode==='flight'||this.mode==='doubled'){this.fail(p);return;}const q=p.player;if(!this.valid(p)||!this.fromLaunch||!q.onGround||q.body.vy>=0||!p.input.pressed('jump')||p.input.axisX()!==-1||x!==this.priorX||y!==this.pf)return;this.clear('flight');this.hp=p.hp;}
 recordDouble(p:Play,x:number,y:number){if(this.mode==='landed'||this.earned)return;if(this.mode!=='flight'){this.fail(p);return;}const q=p.player;
 if(!this.valid(p)||!this.avail||q.doubleAvail||q.onGround||q.inWater||q.body.vy>=0||this.pv<=0||!p.input.pressed('jump')||p.input.axisX()!==-1||x!==this.priorX||y!==this.pf||x<42.5*TILE||x>46*TILE||y>=33*TILE){this.fail(p);return;}this.second=true;this.mode='doubled';this.n=0;}
 recordInterruption(p:Play){this.fail(p);}
 private at(p:Play){return cloudCacheTrialMounted(p,this.road)&&support(p,[L.note[0]-2,L.note[0]+2,L.note[1]+1])&&Math.abs(p.player.cx-center(L.note[0]))<=18&&Math.abs(p.player.body.vx)<.8;}
 override update(p:Play){if(p.modal)return;const q=p.player;
 if(this.at(p)&&p.input.pressed('up')&&(cloudCachePaid(p.save)||this.earned)){p.input.consume();p.toastMsg(cloudCacheHasNote(p.save)||this.earned?words[p.game.settings.lang].note:words[p.game.settings.lang].done,cream);return;}
 if(!this.valid(p)||p.deathT||p.respawnT||p.hp<=0){this.clear();return;}if(this.mode==='idle'||this.mode==='miss'||this.earned)return;
 if(q.state!=='normal'||q.inWater||p.hp<this.hp||++this.n>1200){this.fail(p);return;}
 if(this.mode==='flight'||this.mode==='doubled'){
  if(q.bottom>33*TILE||q.cx>50*TILE||q.cx<31*TILE){this.fail(p);return;}
  if(q.onGround&&q.body.vy>=0){if(this.mode==='doubled'&&this.second&&support(p,L.target)){this.mode='landed';this.n=0;p.toastMsg(words[p.game.settings.lang].land,cream);}else this.fail(p);}return;
 }
 if(this.mode==='landed'){
  if(q.bottom>29*TILE+1||q.cx>40*TILE){this.fail(p);return;}
  if(!this.at(p)||!p.input.pressed('up'))return;p.input.consume();
  let awarded=false;if(p.slot>=0&&!p.disposablePreview&&cloudCacheDiscovered(p.save)&&Array.isArray(p.save.collected)&&!p.save.collected.includes(RIM_CLOUD_CACHE_NOTE)&&!cloudCachePaid(p.save)){p.save.flags[RIM_CLOUD_CACHE_RECEIPT]=1;p.save.collected.push(RIM_CLOUD_CACHE_NOTE);p.save.coins+=CLOUD_CACHE_COINS;awarded=true;p.autosave();}
  if(awarded||p.slot<0||p.disposablePreview)this.mode='earned';p.toastMsg(awarded?words[p.game.settings.lang].paid:words[p.game.settings.lang].note,cream);
 }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!cloudCacheTrialMounted(p,this.road))return;const ox=this.x-x,oy=this.y-y,rx=center(L.note[0])-ox,ry=(L.note[1]+1)*TILE-oy;drawCloudCacheReward(c,rx,ry,cloudCacheHasNote(p.save)||this.earned);if(this.at(p)&&!p.modal&&(this.mode==='landed'||this.earned||cloudCacheHasNote(p.save)))prompt(p,rx,ry-42,words[p.game.settings.lang].claim);}

}
