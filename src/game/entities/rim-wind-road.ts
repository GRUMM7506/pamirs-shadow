import {windCacheRoadMountMap} from './rim-wind-cache';
import type {RoomDef} from '../../world/room';
import {windCacheLinked} from '../../story/expedition-wind-cache-route';
import {RIM_WIND_CACHE_LAYOUT as C} from '../../world/wind-rim-cache-route';
import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {windRoadStreamerFrame,windRoadBrakeFrame} from '../../gfx/pamir-wind-road';
import {windRoadAllows,windRoadEarned} from '../../story/expedition-wind-road-route';
import {RIM_WIND_ROAD_ROOM,RIM_WIND_ROAD_RECEIPT,RIM_WIND_ROAD_LAYOUT as L,isAuthoredRimWindRoad,RIM_WIND_ROAD_WIND,rimWindRoadWind} from '../../world/wind-rim-road-route';
import {windRoadRingAvailable} from '../../world/wind-road-wind';
import {Entity} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';
type Pos=readonly[number,number];
type Span=readonly[number,number,number];
type Phase='idle'|'ready'|'lower'|'lower-flight'|'middle'|'upper'|'upper-flight'|'landed'|'earned'|'miss'|'retry-upper';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e8d5b0';
const rings=[L.first,L.second] as const;
const words={
 ru:{start:'Проверить натяжение',ready:'Нижнее кольцо ждёт затишья.',middle:'Второе кольцо дрогнет после порыва.',miss:'Ниже есть страховочная полка.',read:'Осмотреть отметку',done:'Две серьги пройдены. След ведёт дальше.'},
 tg:{start:'Кашиши нахро бисанҷ',ready:'Ҳалқаи поён оромии шамолро интизор аст.',middle:'Ҳалқаи дуюм пас аз вазиши шамол меҷунбад.',miss:'Поён рафи эҳтиётӣ ҳаст.',read:'Нишонаро бин',done:'Аз ду ҳалқа гузаштӣ. Из ба пеш мебарад.'},
 en:{start:'Test the tension',ready:'The lower ring waits for a lull.',middle:'The second ring moves after the gust.',miss:'There is a safety shelf below.',read:'Inspect the mark',done:'Both rings are crossed. The trail goes on.'}
} as const;
function mount(p:Pick<Play,'map'>,[x,y]:Pos){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
function hard(p:Pick<Play,'map'>,[l,r,f]:Span){for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
export function windRoadMounted(p:Pick<Play,'def'|'map'>,cache?:RoomDef){
 if(!isAuthoredRimWindRoad(p.def)||![L.control,L.stop,L.read].every(a=>mount(p,a))||![L.launch,L.middle,L.ledge,L.catch].every(a=>hard(p,a)))return false;
 const a=p.def.ents?.filter(e=>e.type==='anchor')??[];
 const linked=windCacheLinked(cache,p.def);
 return a.length===(linked?3:2)&&(!linked||windCacheRoadMountMap(p)&&a.filter(e=>e.x===C.ring[0]&&e.y===C.ring[1]).length===1)&&rings.every(([x,y],i)=>{
  const [rx,roof]=i===0?L.firstRoof:L.secondRoof;
  if(rx!==x||p.map.raw(x,roof)!==T.SOLID||a.filter(e=>e.x===x&&e.y===y).length!==1)return false;
  for(let z=roof+1;z<=y;z++)if(p.map.raw(x,z)!==T.EMPTY)return false;
  return true;
 });
}
export class RimWindRoadTrial extends Entity{
 private mode:Phase='idle';private lower=false;private pop1=false;private stop=false;private upper=false;private pop2=false;private sample:{distance:number;t:number;released:boolean}|null=null;private buttonReleased=false;private elapsed=0;private hp=5;
 get phase(){return this.mode;}get lowerWitness(){return this.lower;}get lowerReleased(){return this.pop1;}get middleWitness(){return this.stop;}get upperWitness(){return this.upper;}get upperReleased(){return this.pop2;}get earned(){return this.mode==='earned';}
 constructor(private readonly cache?:RoomDef){super();this.x=center(L.control[0]);this.y=feet(L.control[1]);}
 private valid(p:Play){if(!windRoadMounted(p,this.cache))return false;const a=p.ents.filter(e=>e instanceof Anchor&&!e.dead);const linked=windCacheLinked(this.cache,p.def);
 return a.length===(linked?3:2)&&(!linked||a.filter(e=>e.cx===center(C.ring[0])&&e.cy===center(C.ring[1])).length===1)&&rings.every(([x,y])=>a.filter(e=>e.cx===center(x)&&e.cy===center(y)).length===1);}
 private allows(p:Play){return windRoadAllows(p.save)&&p.has('hook');}
 private ground(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private near(p:Play,a:Pos,b:Span){return this.ground(p,b)&&Math.abs(p.player.cx-center(a[0]))<=18&&Math.abs(p.player.body.vx)<.8;}
 private clear(mode:Phase='idle'){this.mode=mode;this.lower=this.pop1=this.stop=this.upper=this.pop2=this.buttonReleased=false;this.elapsed=0;this.sample=null;}
 private fail(p:Play){if(this.mode==='idle'||this.mode==='earned'||this.mode==='miss'||this.mode==='retry-upper')return;
  if(this.stop&&this.pop1){this.mode='retry-upper';this.upper=this.pop2=this.buttonReleased=false;this.sample=null;this.elapsed=0;}else this.clear('miss');
  p.toastMsg(words[p.game.settings.lang].miss,cream);}
 recordInterruption(p:Play){this.fail(p);}
 recordHook(p:Play,x:number,y:number){if(!this.valid(p)||!this.allows(p)||this.mode==='idle'||this.mode==='miss'||this.mode==='earned'||this.mode==='retry-upper')return;
  const q=p.player;
  if(q.state!=='hook'||q.hookT!==0||q.hookTarget?.x!==x||q.hookTarget.y!==y||!p.input.pressed('dash')||!windRoadRingAvailable(x,y,p.time)){this.fail(p);return;}
  const i=this.mode==='ready'?0:this.mode==='middle'&&this.stop?1:-1;
  if(i<0){this.fail(p);return;}
  const [ax,ay]=rings[i as 0|1],bank=i===0?L.launch:L.middle;
  if(x!==center(ax)||y!==center(ay)||q.cx>=x||q.cx<(bank[0]-1)*TILE||q.bottom>bank[2]*TILE+1||q.bottom<(bank[2]-5)*TILE){this.fail(p);return;}
  if(i===0){this.lower=true;this.mode='lower';}else{this.upper=true;this.mode='upper';}
  this.sample=null;this.elapsed=0;this.buttonReleased=false;
 }
 private follow(p:Play,i:0|1){const q=p.player,[x,y]=rings[i],ax=center(x),ay=center(y);
  if(q.state==='hook'){
   if(q.hookTarget?.x!==ax||q.hookTarget.y!==ay||q.hookT>50||q.hookT>1&&p.input.pressed('dash')){this.fail(p);return;}
   if(!p.input.down('dash'))this.buttonReleased=true;
   this.sample={distance:Math.hypot(q.cx-ax,q.cy-ay),t:q.hookT,released:!p.input.down('dash')};return;
  }
  if(q.state!=='normal'||!this.sample||this.sample.distance>=10||this.sample.t>=50||q.body.vy!==-MOVE.hookPop||q.stateT!==0||Math.hypot(q.cx-ax,q.cy-ay)>10||!this.buttonReleased||!this.sample.released||p.input.down('dash')){this.fail(p);return;}
  if(i===0){this.pop1=true;this.mode='lower-flight';}else{this.pop2=true;this.mode='upper-flight';}
  this.elapsed=0;this.sample=null;
 }
 override update(p:Play){
  if(!this.valid(p)||p.hp<=0||p.deathT||p.respawnT){this.clear();return;}if(p.modal)return;
  const q=p.player,w=words[p.game.settings.lang],paid=windRoadEarned(p.save)||this.earned;
  if(paid){if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(this.mode==='idle'||this.mode==='miss'){
   if(this.near(p,L.control,L.launch)&&p.input.pressed('up')&&this.allows(p)){p.input.consume();this.clear('ready');this.hp=p.hp;p.toastMsg(w.ready,cream);}return;
  }
  if(!this.allows(p)||q.state==='hurt'||p.hp<this.hp){this.clear('miss');return;}
  if(this.mode==='retry-upper'){if(this.ground(p,L.middle)){this.mode='middle';this.elapsed=0;}return;}
  if(this.mode==='ready'||this.mode==='middle'){
   const bank=this.mode==='ready'?L.launch:L.middle;
   if(this.ground(p,bank)){this.elapsed=0;return;}
   if(q.state!=='normal'||q.onGround&&q.body.vy>=0||++this.elapsed>90||q.cx<(bank[0]-1)*TILE||q.cx>(bank[1]+3)*TILE)this.fail(p);return;
  }
  if(this.mode==='lower'||this.mode==='upper'){this.follow(p,this.mode==='lower'?0:1);return;}
  if(this.mode==='lower-flight'||this.mode==='upper-flight'){
   if(q.state!=='normal'||++this.elapsed>120){this.fail(p);return;}
   if(q.onGround&&q.body.vy>=0){
    if(this.mode==='lower-flight'&&this.pop1&&this.ground(p,L.middle)){this.stop=true;this.mode='middle';this.elapsed=0;p.toastMsg(w.middle,cream);}
    else if(this.mode==='upper-flight'&&this.stop&&this.pop2&&this.ground(p,L.ledge)){this.mode='landed';p.toastMsg(w.read,cream);}
    else this.fail(p);
   }return;
  }
  if(this.mode==='landed'){
   if(!this.ground(p,L.ledge)){this.fail(p);return;}
   if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){p.input.consume();this.mode='earned';if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_WIND_ROAD_ROOM)&&!windRoadEarned(p.save)){p.save.flags[RIM_WIND_ROAD_RECEIPT]=1;p.autosave();}p.toastMsg(w.done,cream);}
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){
  if(!this.valid(p))return;const camX=this.x-x,camY=this.y-y,w=words[p.game.settings.lang],paid=windRoadEarned(p.save)||this.earned;
  for(const [i,[rx,ry]] of rings.entries()){const mount=i===0?L.control:L.stop;windRoadStreamerFrame(c,center(mount[0])-camX,feet(mount[1])-32-camY,rimWindRoadWind(center(rx),center(ry),p.time),RIM_WIND_ROAD_WIND,windRoadRingAvailable(center(rx),center(ry),p.time));}
  windRoadBrakeFrame(c,center(L.read[0])-camX,feet(L.read[1])-camY,paid);
  if(!p.modal&&this.allows(p)&&(this.mode==='idle'||this.mode==='miss')&&this.near(p,L.control,L.launch))prompt(p,center(L.control[0])-camX,feet(L.control[1])-camY-45,w.start);
  if(!p.modal&&(paid||this.mode==='landed')&&this.near(p,L.read,L.ledge))prompt(p,center(L.read[0])-camX,feet(L.read[1])-camY-45,w.read);
 }
}
