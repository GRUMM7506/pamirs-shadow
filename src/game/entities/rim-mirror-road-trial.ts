import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {mirrorRoadCurrentFrame,mirrorRoadTraceFrame} from '../../gfx/lake-mirror-road';
import {mirrorRoadAllows,mirrorRoadEarned} from '../../story/expedition-mirror-road-route';
import {RIM_MIRROR_ROAD_LAYOUT as L,RIM_MIRROR_ROAD_ROOM,RIM_MIRROR_ROAD_RECEIPT,isAuthoredRimMirrorRoad} from '../../world/mirror-road-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Phase='idle'|'wet'|'pocket'|'reverse'|'leap'|'double'|'landed'|'earned'|'miss';
type Span=readonly[number,number,number];type Spot=readonly[number,number];
const center=(x:number)=>(x+.5)*TILE,cream='#c6e1df';
const words={ru:{rest:'Карман воздуха.',reverse:'Струя повернула.',clear:'Край свода остался позади.',miss:'Нижний карман страхует промах.',read:'Осмотреть след',done:'След холодной струи.'},tg:{rest:'Ҷои нафас.',reverse:'Ҷараён гашт.',clear:'Канори сақф пас монд.',miss:'Ҷои поён аз хато нигоҳ медорад.',read:'Изро бин',done:'Изи ҷараёни сард.'},en:{rest:'Air pocket.',reverse:'The current turned.',clear:'Past the stone lip.',miss:'The lower pocket catches a miss.',read:'Inspect the trace',done:'Trace of the cold current.'}} as const;
function hard(p:Pick<Play,'map'>,[l,r,f]:Span){for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
function mount(p:Pick<Play,'map'>,[x,y]:Spot){return p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function mirrorRoadCurrentDef(p:Pick<Play,'def'>){const a=(p.def.ents??[]).filter(e=>e.type==='current');const [x,y,w,h]=L.current;return a.length===1&&a[0]?.x===x&&a[0]?.y===y&&a[0]?.w===w&&a[0]?.h===h&&a[0]?.flow===L.flow&&a[0]?.period===L.period&&a[0]?.readable===true;}
export function mirrorRoadTrialMounted(p:Pick<Play,'def'|'map'>){
 if(!isAuthoredRimMirrorRoad(p.def)||!mirrorRoadCurrentDef(p)||!mount(p,L.control)||!mount(p,L.rest)||!mount(p,L.read)||!hard(p,L.pocketShelf)||!hard(p,L.ledge))return false;
 const [l,t,r,b]=L.lip,[wl,wt,wr,wb]=L.water;
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(p.map.raw(x,y)!==T.SOLID)return false;
 for(let y=wt;y<=wb;y++)for(let x=wl;x<=wr;x++)if(p.map.raw(x,y)!==T.WATER)return false;
 return true;
}
export class RimMirrorRoadTrial extends Entity{
 private mode:Phase='idle';private wet=0;private pocket=false;private reverse=0;private surface=false;private usedDouble=false;private drySeen=false;private elapsed=0;private hp=0;
 private priorX=0;private priorY=0;private priorAvail=false;private priorWet=false;private sampled=0;private field=0;
 get phase(){return this.mode;}get submergedTicks(){return this.wet;}get pocketWitness(){return this.pocket;}get reverseDistance(){return this.reverse;}get surfaceWitness(){return this.surface;}get doubleWitness(){return this.usedDouble;}get earned(){return this.mode==='earned';}get currentFlow(){return this.field;}
 constructor(){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 sampleCurrent(p:Play,flow:number){const q=p.player;this.priorX=q.cx;this.priorY=q.bottom;this.priorAvail=q.doubleAvail;this.priorWet=p.map.at(q.cx,q.cy)===T.WATER;this.field=flow;this.sampled=p.current(q.cx,q.cy);}
 private valid(p:Play){return mirrorRoadTrialMounted(p)&&mirrorRoadAllows(p.save);}
 private wetBody(p:Play){const q=p.player;return p.map.touches(q.x,q.y,q.body.w,q.body.h,T.WATER);}
 private support(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private reset(mode:Phase='idle',keepPocket=false){this.mode=mode;this.reverse=this.elapsed=0;this.surface=this.usedDouble=this.drySeen=false;if(!keepPocket){this.wet=0;this.pocket=false;}}
 private fail(p:Play){this.reset('miss',this.pocket);p.toastMsg(words[p.game.settings.lang].miss,cream);}
 recordSurface(p:Play,x:number,y:number){if(!this.valid(p)||this.mode!=='reverse')return;const q=p.player;if(this.pocket&&this.reverse>=5*TILE&&this.field>0&&p.map.at(q.cx,q.bottom-1)===T.WATER&&q.swimming&&q.inWater&&p.input.pressed('jump')&&p.input.axisX()===1&&x===this.priorX&&y===this.priorY&&q.cx>=43*TILE&&q.cx<47*TILE&&p.map.at(q.cx,q.y+2)!==T.WATER&&q.body.vy<0){this.mode='leap';this.surface=true;this.elapsed=0;this.hp=p.hp;}else if(q.swimming)this.fail(p);}
 recordSecond(p:Play,x:number,y:number){if(!this.valid(p)||this.mode!=='leap')return;const q=p.player;if(this.surface&&this.priorAvail&&!q.doubleAvail&&p.input.pressed('jump')&&p.input.axisX()===1&&q.body.vy<0&&!q.onGround&&q.state==='normal'&&!q.inWater&&!this.wetBody(p)&&x===this.priorX&&y===this.priorY&&q.x>=(L.lip[2]+1)*TILE&&q.bottom<=23.65*TILE){this.mode='double';this.usedDouble=true;this.elapsed=0;}else this.fail(p);}
 recordInterruption(p:Play){if(['reverse','leap','double','landed'].includes(this.mode))this.fail(p);}
 override update(p:Play){if(!mirrorRoadTrialMounted(p)||p.modal)return;const q=p.player,w=words[p.game.settings.lang];
  const read=this.support(p,L.ledge)&&Math.abs(q.cx-center(L.read[0]))<=22&&Math.abs(q.body.vx)<.8;
  if(mirrorRoadEarned(p.save)||this.earned){if(read&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(!this.valid(p)||p.deathT||p.respawnT||q.state==='dead'||q.state==='hurt'){this.reset();return;}
  const head=p.map.at(q.cx,q.y+2)===T.WATER,torso=p.map.at(q.cx,q.cy)===T.WATER;
  if(['idle','wet','miss','pocket','reverse'].includes(this.mode)){
   if(head&&torso&&q.swimming&&q.air<600){this.wet++;if(this.mode==='idle'||this.mode==='miss')this.mode='wet';}
   if(this.wet>=6&&this.support(p,L.pocketShelf)&&q.air===600){if(this.mode!=='pocket')p.toastMsg(w.rest,cream);this.pocket=true;this.mode='pocket';this.reverse=0;}
   if(this.mode==='pocket'&&this.pocket&&torso&&!q.onGround){this.mode='reverse';this.reverse=0;}
   if(this.mode==='reverse'){if(this.sampled>0&&this.priorWet&&q.cx>this.priorX&&p.input.axisX()===1&&q.swimming)this.reverse+=q.cx-this.priorX;else if(this.sampled<0)this.reverse=0; if(this.support(p,L.ledge)||q.onGround&&!this.wetBody(p)&&!this.support(p,L.pocketShelf))this.reset();}
   if(read&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.miss,cream);}return;
  }
  if(this.mode==='leap'){const dry=!this.wetBody(p);if(dry)this.drySeen=true;else if(this.drySeen){this.fail(p);return;}if(q.onGround&&q.body.vy>=0||++this.elapsed>85||p.hp<this.hp)this.fail(p);return;}
  if(this.mode==='double'){if(this.wetBody(p)||++this.elapsed>100||p.hp<this.hp){this.fail(p);return;}if(q.onGround&&q.body.vy>=0){if(this.support(p,L.ledge)){this.mode='landed';p.toastMsg(w.clear,cream);}else this.fail(p);}return;}
  if(this.mode==='landed'){if(!this.support(p,L.ledge)){this.fail(p);return;}if(read&&p.input.pressed('up')){p.input.consume();this.mode='earned';if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_MIRROR_ROAD_ROOM)&&!mirrorRoadEarned(p.save)){p.save.flags[RIM_MIRROR_ROAD_RECEIPT]=1;p.autosave();}p.toastMsg(w.done,cream);}}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){const cx=this.x-x,cy=this.y-y;mirrorRoadCurrentFrame(c,center(L.rest[0])-cx,(L.rest[1]+1)*TILE-29-cy,this.field,Math.abs(L.flow));const rx=center(L.read[0])-cx,ry=(L.read[1]+1)*TILE-cy;mirrorRoadTraceFrame(c,rx,ry,this.earned||mirrorRoadEarned(p.save));if(this.support(p,L.ledge)&&Math.abs(p.player.cx-center(L.read[0]))<=22)prompt(p,rx,ry-40,words[p.game.settings.lang].read);}
}
