import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {riverRoadTraceFrame} from '../../gfx/tugai-river-road';
import {riverCurrentMatches} from '../../story/expedition-river-cache-route';
import {RIM_RIVER_CACHE_GATE,RIM_RIVER_CACHE_LAYOUT as C} from '../../world/river-rim-cache-route';
import {riverRoadAllows,riverRoadEarned} from '../../story/expedition-river-road-route';
import {RIM_RIVER_ROAD_ROOM,RIM_RIVER_ROAD_RECEIPT,RIM_RIVER_ROAD_LAYOUT as L,isAuthoredRimRiverRoad} from '../../world/river-rim-road-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Phase='idle'|'entry'|'first'|'pocket'|'second-entry'|'second'|'surface'|'leap'|'bank'|'earned'|'miss';
type Span=readonly[number,number,number];type Box=readonly[number,number,number,number];type Spot=readonly[number,number];
const center=(x:number)=>(x+.5)*TILE,cream='#d5e2c2';
const words={
 ru:{start:'Осмотреть следы брода',first:'Воздух остался между опорами.',pocket:'Под корнями можно дышать.',second:'Вторая опора осталась позади.',bank:'Лестница держится над берегом.',miss:'Сухой настил остаётся открыт.',read:'Осмотреть метку у лестницы',done:'Следы брода пройдены.'},
 tg:{start:'Изҳои гузаргоҳро бин',first:'Байни такягоҳҳо ҳаво ҳаст.',pocket:'Зери решаҳо нафас гир.',second:'Такягоҳи дуюм пас монд.',bank:'Нардбон болои соҳил аст.',miss:'Гузаргоҳи хушк боз аст.',read:'Нишонаи назди нардбонро бин',done:'Аз гузаргоҳи зери об гузаштӣ.'},
 en:{start:'Inspect the ford tracks',first:'Air remains between the pilings.',pocket:'Breathe beneath the roots.',second:'The second piling is behind you.',bank:'The ladder rests above the bank.',miss:'The dry deck remains open.',read:'Inspect the ladder mark',done:'The ford tracks are crossed.'},
} as const;
function fill(p:Pick<Play,'map'>,[l,t,r,b]:Box,tile:number){for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(p.map.raw(x,y)!==tile)return false;return true;}
function hard(p:Pick<Play,'map'>,[l,r,f]:Span){return fill(p,[l,f,r,f],T.SOLID);}
function mount(p:Pick<Play,'map'>,[x,y]:Spot){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function riverRoadCurrentDef(p:Pick<Play,'def'>){
 const a=p.def.ents?.filter(e=>e.type==='current')??[];
 if(a.filter(e=>riverCurrentMatches(e,L.current,L.flow)).length!==1)return false;
 if(a.length===1)return true;
 // A second current is only permitted on the exact authored auxiliary western face.
 const g=p.def.ents?.filter(e=>e.type==='gate'&&e.x===C.road[0]&&e.y===C.road[1])??[];
 return a.length===2&&g.length===1&&g[0]?.flag===RIM_RIVER_CACHE_GATE&&g[0]?.w===1&&g[0]?.h===5&&a.filter(e=>riverCurrentMatches(e,C.current,C.flow)).length===1;
}
export function riverRoadTrialMounted(p:Pick<Play,'def'|'map'>){
 if(!isAuthoredRimRiverRoad(p.def)||!riverRoadCurrentDef(p)||!mount(p,L.control)||!mount(p,L.read)||!hard(p,L.launch)||!hard(p,L.bank)||!hard(p,L.ledge)||!fill(p,L.firstRoot,T.SOLID)||!fill(p,L.secondRoot,T.SOLID)||!fill(p,L.pocket,T.EMPTY)||!fill(p,L.surface,T.EMPTY)||!fill(p,L.under,T.WATER))return false;
 for(const [l,r] of [[20,23],[29,33],[39,48]])if(!fill(p,[l!,25,r!,26],T.WATER))return false;
 for(const f of L.ladderTreads)for(let x=L.ladder[0];x<=L.ladder[1];x++)if(p.map.raw(x,f)!==T.ONEWAY)return false;
 return true;
}
export class RimRiverRoadTrial extends Entity{
 private mode:Phase='idle';private underFirst=false;private refill=0;private underSecond=false;private jumped=false;private bank=false;private priorX=0;private priorBottom=0;private priorHead=false;private priorTorso=false;private priorAir=600;private hp=5;private elapsed=0;
 get phase(){return this.mode;}get firstWitness(){return this.underFirst;}get airRecovery(){return this.refill;}get pocketWitness(){return this.refill>=12;}get secondWitness(){return this.underSecond;}get surfaceWitness(){return this.jumped;}get bankWitness(){return this.bank;}get earned(){return this.mode==='earned';}
 constructor(){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 sample(p:Play){const q=p.player;this.priorX=q.cx;this.priorBottom=q.bottom;this.priorHead=p.map.at(q.cx,q.y+2)===T.WATER;this.priorTorso=p.map.at(q.cx,q.cy)===T.WATER;this.priorAir=q.air;}
 private valid(p:Play){return riverRoadTrialMounted(p)&&riverRoadAllows(p.save)&&p.has('swim');}
 private support(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&!p.map.touches(q.x,q.y,q.body.w,q.body.h,T.WATER)&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private near(p:Play,spot:Spot,span:Span){return this.support(p,span)&&Math.abs(p.player.cx-center(spot[0]))<=20&&Math.abs(p.player.body.vx)<.8;}
 private clear(mode:Phase='idle'){this.mode=mode;this.underFirst=this.underSecond=this.jumped=this.bank=false;this.refill=this.elapsed=0;}
 private fail(p:Play){if(this.mode==='idle'||this.mode==='miss'||this.mode==='earned')return;this.clear('miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}
 recordSurface(p:Play,x:number,y:number){
  if(this.mode!=='surface')return;
  const q=p.player;if(this.valid(p)&&this.underFirst&&this.pocketWitness&&this.underSecond&&this.priorTorso&&!this.priorHead&&q.swimming&&q.inWater&&p.input.pressed('jump')&&p.input.axisX()===1&&q.body.vy<0&&x===this.priorX&&y===this.priorBottom&&q.cx>=45*TILE&&q.cx<49*TILE&&p.map.at(q.cx,q.bottom-1)===T.WATER){this.jumped=true;this.mode='leap';this.elapsed=0;}else this.fail(p);
 }
 recordInterruption(p:Play){this.fail(p);}
 override update(p:Play){
  if(!riverRoadTrialMounted(p)||p.deathT||p.respawnT||p.hp<=0){this.clear();return;}if(p.modal)return;const q=p.player,w=words[p.game.settings.lang],read=this.near(p,L.read,L.ledge),start=this.near(p,L.control,L.launch);
  if(riverRoadEarned(p.save)||this.earned){if(read&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(this.mode==='idle'||this.mode==='miss'){
   if(start&&this.valid(p)&&p.input.pressed('up')){p.input.consume();this.clear('entry');this.hp=p.hp;p.toastMsg(w.start,cream);}
   return;
  }
  if(!this.valid(p)||q.state==='dead'||q.state==='hurt'||p.hp<this.hp){this.fail(p);return;}
  const head=p.map.at(q.cx,q.y+2)===T.WATER,torso=p.map.at(q.cx,q.cy)===T.WATER,wet=p.map.touches(q.x,q.y,q.body.w,q.body.h,T.WATER),sub=head&&torso&&q.swimming,xx=q.cx/TILE,deep=q.y>=27*TILE;
  if(this.mode==='entry'){
   if(sub&&xx>=20&&xx<24&&q.air<600){this.mode='first';this.elapsed=0;}
   else if(++this.elapsed>360||xx>=24||xx<16)this.fail(p);return;
  }
  if(this.mode==='first'){
   if(!sub||++this.elapsed>600||xx<19.8){this.fail(p);return;}
   // Continuous actual submersion below the first solid root. Neither a dry visit to the pocket nor a jump over the roof counts.
   if(xx>=24&&xx<29&&deep&&q.cx>this.priorX&&p.input.axisX()===1)this.underFirst=true;
   if(this.underFirst&&q.x>=29*TILE&&xx<34){this.mode='pocket';this.elapsed=0;p.toastMsg(w.first,cream);}return;
  }
  if(this.mode==='pocket'){
   if(xx<28.8||xx>=34||!wet||++this.elapsed>900){this.fail(p);return;}
   if(!head&&torso&&q.swimming&&q.air>this.priorAir&&q.air===Math.min(600,this.priorAir+6)){this.refill+=q.air-this.priorAir;if(this.pocketWitness){this.mode='second-entry';this.elapsed=0;p.toastMsg(w.pocket,cream);}}return;
  }
  if(this.mode==='second-entry'){
   if(xx<28.8||xx>=34||!wet||++this.elapsed>900){this.fail(p);return;}
   if(sub&&deep&&xx>=29&&xx<34){this.mode='second';this.elapsed=0;}return;
  }
  if(this.mode==='second'){
   if(!sub||++this.elapsed>600||xx<29){this.fail(p);return;}
   if(xx>=34&&xx<39&&deep&&q.cx>this.priorX&&p.input.axisX()===1)this.underSecond=true;
   if(this.underSecond&&q.x>=39*TILE&&xx<49){this.mode='surface';this.elapsed=0;p.toastMsg(w.second,cream);}return;
  }
  if(this.mode==='surface'){if(!wet||xx<39||xx>=49||++this.elapsed>600)this.fail(p);return;}
  if(this.mode==='leap'){
   if(++this.elapsed>120){this.fail(p);return;}
   if(this.support(p,L.bank)){this.bank=true;this.mode='bank';this.elapsed=0;p.toastMsg(w.bank,cream);}
   else if(q.onGround&&q.body.vy>=0&&!wet)this.fail(p);return;
  }
  if(this.mode==='bank'){
   if(wet||xx<48.5||xx>=57||q.bottom>25*TILE+1||++this.elapsed>600){this.fail(p);return;}
   if(this.bank&&read&&p.input.pressed('up')){p.input.consume();this.mode='earned';if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_RIVER_ROAD_ROOM)&&!riverRoadEarned(p.save)){p.save.flags[RIM_RIVER_ROAD_RECEIPT]=1;p.autosave();}p.toastMsg(w.done,cream);}
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!riverRoadTrialMounted(p))return;const dx=this.x-x,dy=this.y-y,w=words[p.game.settings.lang],paid=riverRoadEarned(p.save)||this.earned,rx=center(L.read[0])-dx,ry=(L.read[1]+1)*TILE-dy;riverRoadTraceFrame(c,rx,ry,paid);if(!p.modal&&(paid||this.mode==='bank')&&this.near(p,L.read,L.ledge))prompt(p,rx,ry-40,w.read);if(!p.modal&&!paid&&this.valid(p)&&(this.mode==='idle'||this.mode==='miss')&&this.near(p,L.control,L.launch))prompt(p,center(L.control[0])-dx,(L.control[1]+1)*TILE-dy-40,w.start);}
}
