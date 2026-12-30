import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {cloudRoadRibbon,cloudRoadDraft,cloudRoadTrace} from '../../gfx/asht-cloud-road';
import {cloudRoadAllows,cloudRoadEarned} from '../../story/expedition-cloud-road-route';
import {RIM_CLOUD_ROAD_ROOM,RIM_CLOUD_ROAD_RECEIPT,RIM_CLOUD_ROAD_LAYOUT as L,isAuthoredRimCloudRoad} from '../../world/cloud-rim-road-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Span=readonly[number,number,number];type Spot=readonly[number,number];type Phase='idle'|'flight'|'landed'|'miss'|'earned';
const center=(x:number)=>(x+.5)*TILE,cream='#e0cca5';
const words={ru:{miss:'Нижняя полка страхует промах.',land:'Лента поднялась: путь к навесу открыт.',read:'Осмотреть крепление ленты',done:'Тёплая тяга пройдена.'},tg:{miss:'Рафи поён аз хато нигоҳ медорад.',land:'Тасма боло рафт: роҳ ба соябон боз аст.',read:'Пайванди тасмаро бин',done:'Аз ҷараёни гарм гузаштӣ.'},en:{miss:'The lower shelf catches a miss.',land:'The ribbon rose: the shelter is within reach.',read:'Inspect the ribbon fastening',done:'The warm updraft is crossed.'}} as const;
function hard(p:Pick<Play,'map'>,[l,r,f]:Span){for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
function mount(p:Pick<Play,'map'>,[x,y]:Spot){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function cloudRoadTrialMounted(p:Pick<Play,'def'|'map'>){
 if(!isAuthoredRimCloudRoad(p.def)||!mount(p,L.control)||!mount(p,L.read)||!hard(p,L.launch)||!hard(p,L.lip)||!hard(p,L.upper))return false;
 const[l,t,r,b]=L.draft;for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(p.map.raw(x,y)!==T.EMPTY)return false;
 return true;
}
export class RimCloudRoadTrial extends Entity{
 private mode:Phase='idle';private priorX=0;private priorFeet=0;private priorAvail=false;private priorSupport=false;private samplePhase=0;private sampled=false;private doubled=false;private liftN=0;private lift=0;private elapsed=0;private hp=0;
 get phase(){return this.mode;}get activeDraft(){return this.sampled;}get ribbonPhase(){return this.samplePhase;}get ribbonTaut(){return this.samplePhase>=L.taut[0]&&this.samplePhase<=L.taut[1];}get doubleWitness(){return this.doubled;}get liftTicks(){return this.liftN;}get liftDistance(){return this.lift;}get earned(){return this.mode==='earned';}
 constructor(){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 private valid(p:Play){return cloudRoadTrialMounted(p)&&cloudRoadAllows(p.save)&&p.has('double');}
 private support(p:Play,[l,r,f]:Span){const q=p.player;return q.onGround&&q.body.vy>=0&&q.state==='normal'&&!q.inWater&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private inside(p:Play){const q=p.player,[l,t,r,b]=L.draft;return q.cx>=l*TILE&&q.cx<(r+1)*TILE&&q.cy>=t*TILE&&q.cy<(b+1)*TILE;}
 applyDraft(p:Play){const q=p.player;this.sampled=false;this.samplePhase=((p.time%L.period)+L.period)%L.period;this.priorX=q.cx;this.priorFeet=q.bottom;this.priorAvail=q.doubleAvail;this.priorSupport=this.support(p,L.launch);
  if(!this.valid(p)||!this.ribbonTaut||!this.inside(p)||q.state!=='normal'||q.inWater||q.body.onGround(p.map))return;
  if(q.body.vy>L.maxRise){q.body.vy=Math.max(L.maxRise,q.body.vy-L.lift);this.sampled=true;}
 }
 private clear(mode:Phase='idle'){this.mode=mode;this.elapsed=this.liftN=this.lift=0;this.doubled=false;}
 private fail(p:Play){if(this.mode==='idle'||this.mode==='miss'||this.mode==='earned')return;this.clear('miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}
 recordTakeoff(p:Play,x:number,y:number){if(!this.valid(p)||this.earned||cloudRoadEarned(p.save))return;const q=p.player;if(this.mode==='flight'){this.fail(p);return;}if(this.mode==='landed')return;
  if(this.priorSupport&&q.onGround&&q.body.vy<0&&p.input.pressed('jump')&&p.input.axisX()===1&&x===this.priorX&&y===this.priorFeet&&x>=25*TILE&&x<28*TILE){this.clear('flight');this.hp=p.hp;}
 }
 recordDouble(p:Play,x:number,y:number){if(this.mode!=='flight')return;const q=p.player;if(!this.valid(p)||this.doubled||!this.priorAvail||q.doubleAvail||q.onGround||q.inWater||q.body.vy>=0||!p.input.pressed('jump')||p.input.axisX()!==1||x!==this.priorX||y!==this.priorFeet||!this.ribbonTaut||!this.inside(p)){this.fail(p);return;}this.doubled=true;}
 recordInterruption(p:Play){this.fail(p);}
 override update(p:Play){if(!cloudRoadTrialMounted(p)||p.modal)return;const q=p.player,w=words[p.game.settings.lang];
  if(!this.valid(p)||p.deathT||p.respawnT||q.state==='dead'||q.state==='hurt'){this.clear();return;}
  const at=this.support(p,L.upper)&&Math.abs(q.cx-center(L.read[0]))<=20&&Math.abs(q.body.vx)<.8;
  if(cloudRoadEarned(p.save)||this.earned){if(at&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(this.mode==='flight'){
   if(this.doubled&&this.sampled&&q.bottom<this.priorFeet){this.liftN++;this.lift+=this.priorFeet-q.bottom;}
   if(++this.elapsed>200||q.inWater||p.hp<this.hp||q.bottom>25*TILE+2){this.fail(p);return;}
   if(q.onGround&&q.body.vy>=0){if(this.doubled&&this.liftN>=12&&this.lift>=TILE&&this.support(p,L.lip)){this.mode='landed';this.elapsed=0;p.toastMsg(w.land,cream);}else this.fail(p);}return;
  }
  if(this.mode==='landed'){
   if(q.bottom>18*TILE+1||q.cx<35*TILE||q.inWater||++this.elapsed>1200){this.fail(p);return;}
   if(at&&p.input.pressed('up')){p.input.consume();this.mode='earned';if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_CLOUD_ROAD_ROOM)&&!cloudRoadEarned(p.save)){p.save.flags[RIM_CLOUD_ROAD_RECEIPT]=1;p.autosave();}p.toastMsg(w.done,cream);}
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!cloudRoadTrialMounted(p))return;const ox=this.x-x,oy=this.y-y;cloudRoadRibbon(c,center(29)-ox,21*TILE-oy,this.samplePhase,this.ribbonTaut);cloudRoadRibbon(c,center(35)-ox,15*TILE-oy,this.samplePhase,this.ribbonTaut);cloudRoadDraft(c,L.draft[0]*TILE-ox,L.draft[1]*TILE-oy,this.samplePhase,this.ribbonTaut);const rx=center(L.read[0])-ox,ry=(L.read[1]+1)*TILE-oy;cloudRoadTrace(c,rx,ry,this.earned||cloudRoadEarned(p.save));if(!p.modal&&this.support(p,L.upper)&&Math.abs(p.player.cx-center(L.read[0]))<=20&&(this.mode==='landed'||this.earned||cloudRoadEarned(p.save)))prompt(p,rx,ry-40,words[p.game.settings.lang].read);}
}
