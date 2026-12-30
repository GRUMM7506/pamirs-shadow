import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {kilnRoadVentFrame,kilnRoadTraceFrame} from '../../gfx/ruins-kiln-road';
import {kilnRoadAllows,kilnRoadEarned} from '../../story/expedition-kiln-road-route';
import {RIM_KILN_ROAD_ROOM,RIM_KILN_ROAD_RECEIPT,RIM_KILN_ROAD_LAYOUT as L,isAuthoredRimKilnRoad} from '../../world/kiln-rim-road-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Span=readonly[number,number,number];type Spot=readonly[number,number];type Column=readonly[number,number,number,number];
const center=(x:number)=>(x+.5)*TILE,cream='#e5d1ad';
const words={ru:{lit:'Сажа дрогнула. Пошла тяга.',hint:'У тяги свой шов.',miss:'Нижняя полка страхует промах.',read:'Осмотреть след тяги',done:'Оба шва отзываются.'},tg:{lit:'Дуда ҷунбид. Ҳаво кашид.',hint:'Ҳавокаш дарзи худро дорад.',miss:'Рафи поён аз хато нигоҳ медорад.',read:'Изи ҳавокашро бин',done:'Ҳар ду дарз посух медиҳанд.'},en:{lit:'The soot stirred. A draft rose.',hint:'The draft has its own seam.',miss:'The lower shelf catches a miss.',read:'Inspect the draft trace',done:'Both seams answered.'}} as const;
export function kilnRayClear(p:Pick<Play,'map'>,sx:number,sy:number,tx:number,ty:number){const n=Math.max(1,Math.ceil(Math.hypot(tx-sx,ty-sy)));for(let i=0;i<=n;i++){const x=sx+(tx-sx)*i/n,y=sy+(ty-sy)*i/n,t=p.map.at(x,y);if(t===T.SOLID||t===T.ONEWAY||p.map.solidRect(x,y,1,1))return false;}return true;}
function hard(p:Pick<Play,'map'>,[l,r,f]:Span){for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
function mount(p:Pick<Play,'map'>,[x,y]:Spot){return p.map.raw(x,y)!==T.EMPTY?false:p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function kilnRoadTrialMounted(p:Pick<Play,'def'|'map'>){if(!isAuthoredRimKilnRoad(p.def)||![L.control,L.stance2,L.read,L.crystal].every(a=>mount(p,a))||![L.launch1,L.middle,L.ledge].every(a=>hard(p,a)))return false;
 for(const [l,t,r,b] of [L.column1,L.column2])for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(p.map.raw(x,y)!==T.EMPTY)return false;return true;}
export class RimKilnRoadTrial extends Entity{
 private exposure=[0,0];private lit=[false,false];private stageN=0;private launch=0;private elapsed=0;private lift=0;private liftN=0;private minFeet=Infinity;private priorX=0;private priorFeet=0;private sampled=0;private done=false;
 get vent1Lit(){return this.lit[0]===true;}get vent2Lit(){return this.lit[1]===true;}get ventProgress(){return this.exposure.map(n=>n/18);}
 get stage(){return this.stageN;}get liftDistance(){return this.lift;}get liftTicks(){return this.liftN;}get activeDraft(){return this.sampled;}get earned(){return this.done;}
 constructor(){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 private valid(p:Play){return kilnRoadTrialMounted(p)&&kilnRoadAllows(p.save);}
 private support(p:Play,[l,r,f]:Span){const q=p.player;return q.onGround&&q.body.vy>=0&&q.state==='normal'&&!q.inWater&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private inside(p:Play,[l,t,r,b]:Column){const q=p.player;return q.cx>=l*TILE&&q.cx<(r+1)*TILE&&q.cy>=t*TILE&&q.cy<(b+1)*TILE;}
 applyDraft(p:Play){const q=p.player;this.sampled=0;this.priorX=q.cx;this.priorFeet=q.bottom;if(!this.valid(p)||q.state!=='normal'||q.inWater||q.body.onGround(p.map))return;
  for(const i of [0,1])if(this.lit[i]&&this.inside(p,i===0?L.column1:L.column2)&&q.body.vy>-L.draftCap){q.body.vy=Math.max(-L.draftCap,q.body.vy-L.draftAccel);this.sampled=i+1;}
 }
 private resetLaunch(){this.launch=this.elapsed=this.lift=this.liftN=0;this.minFeet=Infinity;}
 private fail(p:Play){this.resetLaunch();p.toastMsg(words[p.game.settings.lang].miss,cream);}
 recordTakeoff(p:Play,x:number,y:number){if(!this.valid(p)||kilnRoadEarned(p.save)||this.done)return;const q=p.player;if(this.launch){this.fail(p);return;}const i=this.stageN===0?1:this.stageN===1?2:0;
  if(i&&this.lit[i-1]&&p.input.pressed('jump')&&p.input.axisX()===1&&q.onGround&&q.body.vy<0&&x===this.priorX&&y===this.priorFeet&&y===(i===1?27:21)*TILE&&q.cx>=(i===1?31.5:42.5)*TILE&&q.cx<(i===1?33:44)*TILE){this.launch=i;this.elapsed=0;this.minFeet=q.bottom;}
 }
 recordInterruption(p:Play){if(this.launch)this.fail(p);}
 override update(p:Play){if(!kilnRoadTrialMounted(p)||p.modal)return;const q=p.player,w=words[p.game.settings.lang],paid=kilnRoadEarned(p.save);
  if(p.deathT||p.respawnT||q.state==='dead'||q.state==='hurt'){this.exposure=[0,0];this.lit=[false,false];this.stageN=0;this.resetLaunch();return;}
  if(!this.valid(p)){this.exposure=[0,0];this.lit=[false,false];this.stageN=0;this.resetLaunch();return;}
  for(const i of [0,1])if(!this.lit[i]){
   const spot=i===0?L.stance1:L.stance2,vent=i===0?L.vent1:L.vent2,face=i===0?1:-1,span=i===0?L.launch1:L.middle;
   const lit=p.lighting&&p.input.down('light')&&p.light>0&&q.facing===face&&this.support(p,span)&&Math.abs(q.cx-center(spot[0]))<=12&&Math.abs(q.body.vx)<.8&&kilnRayClear(p,q.cx+q.facing*3,q.cy+2,center(vent[0]),center(vent[1]));
   this.exposure[i]=lit?(this.exposure[i]??0)+1:0;if((this.exposure[i]??0)>=18){this.lit[i]=true;p.toastMsg(w.lit,cream);}
  }
  const at=this.support(p,L.ledge)&&Math.abs(q.cx-center(L.read[0]))<=20&&Math.abs(q.body.vx)<.8;
  if(paid||this.done){if(at&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(this.launch){this.minFeet=Math.min(this.minFeet,q.bottom);if(this.sampled===this.launch&&q.bottom<this.priorFeet){this.lift+=this.priorFeet-q.bottom;this.liftN++;}
   if(++this.elapsed>180||q.inWater){this.fail(p);return;}
   if(q.onGround&&q.body.vy>=0){const want=this.launch===1?L.middle:L.ledge;if(this.support(p,want)&&this.lift>=3*TILE&&this.liftN>=12&&this.minFeet<=want[2]*TILE){this.stageN=this.launch;this.resetLaunch();}else this.fail(p);}
  }
  if(this.stageN===2){if(!this.support(p,L.ledge)){this.stageN=1;return;}if(at&&p.input.pressed('up')){p.input.consume();this.done=true;if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_KILN_ROAD_ROOM)&&!kilnRoadEarned(p.save)){p.save.flags[RIM_KILN_ROAD_RECEIPT]=1;p.autosave();}p.toastMsg(w.done,cream);}}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){const cx=this.x-x,cy=this.y-y;for(const i of [0,1]){const v=i===0?L.vent1:L.vent2;kilnRoadVentFrame(c,center(v[0])-cx,center(v[1])-cy,1,'soot',this.lit[i]?L.draftAccel:0,(this.exposure[i]??0)/18,i===0?[24,0]:[80,0]);}kilnRoadVentFrame(c,center(L.smooth[0])-cx,center(L.smooth[1])-cy,1,'smooth',0,0);const rx=center(L.read[0])-cx,ry=(L.read[1]+1)*TILE-cy;kilnRoadTraceFrame(c,rx,ry,this.done||kilnRoadEarned(p.save));if(this.support(p,L.ledge)&&Math.abs(p.player.cx-center(L.read[0]))<=20)prompt(p,rx,ry-40,words[p.game.settings.lang].read);}
}
