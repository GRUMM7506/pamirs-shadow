import {TILE,MOVE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {windEndLadderFrame,windEndLeverFrame} from '../../gfx/pamir-wind-end';
import {windRoadEarned} from '../../story/expedition-wind-road-route';
import {RIM_WIND_ROAD_ROOM} from '../../world/wind-rim-road-route';
import {windEndLocalPaid,windEndSaveMounted} from '../../story/expedition-wind-end-route';
import {RIM_WIND_END_ROOM,RIM_WIND_END_RECEIPT,RIM_WIND_END_LAYOUT as L,isAuthoredRimWindEnd} from '../../world/wind-rim-end-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {Anchor,SavePoint,prompt} from './items';
type Pos=readonly[number,number];
type Span=readonly[number,number,number];
type Phase='idle'|'hook'|'flight'|'landed'|'deployed'|'rested'|'miss';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e8d5b0';
const words={
 ru:{lever:'Опустить аварийную лестницу',down:'Лестница опущена. Чай ждёт.',miss:'Внизу страховочная полка.'},
 tg:{lever:'Нардбони эҳтиётиро поён фарор',down:'Нардбон поён аст. Чой интизор аст.',miss:'Рафи эҳтиётӣ дар поён аст.'},
 en:{lever:'Lower the emergency ladder',down:'The ladder is down. Tea is waiting.',miss:'There is a safety shelf below.'}
} as const;
function mount(p:Pick<Play,'map'>,[x,y]:Pos){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
function hard(p:Pick<Play,'map'>,[l,r,f]:Span){for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
export function windEndMounted(p:Pick<Play,'def'|'map'>){
 if(!isAuthoredRimWindEnd(p.def)||!windEndSaveMounted(p.def)||![L.control,L.lever,L.samovar].every(a=>mount(p,a))||![L.launch,L.ledge,L.catch].every(a=>hard(p,a)))return false;
 const a=p.def.ents?.filter(e=>e.type==='anchor')??[],[rx,ry]=L.ring,[hx,hy]=L.ringRoof;
 if(a.length!==1||a[0]?.x!==rx||a[0]?.y!==ry||rx!==hx||p.map.raw(hx,hy)!==T.SOLID)return false;
 for(let y=hy+1;y<=ry;y++)if(p.map.raw(rx,y)!==T.EMPTY)return false;
 for(let x=L.ladder[0];x<=L.ladder[1];x++){
  if(p.map.raw(x,45)!==T.SOLID)return false;
  for(const f of L.ladderTreads)if(p.map.raw(x,f)!==T.EMPTY)return false;
  for(const f of L.lookoutTreads)if(p.map.raw(x,f)!==T.ONEWAY)return false;
 }
 return true;
}
export class RimWindEndTrial extends Entity{
 readonly steps:readonly Solid[];
 private mode:Phase='idle';private hooked=false;private popped=false;private landed=false;private didRest=false;private sampled:{distance:number;t:number;released:boolean}|null=null;private buttonReleased=false;private priorLaunch=false;private elapsed=0;
 get phase(){return this.mode;}get hookWitness(){return this.hooked;}get hookReleased(){return this.popped;}get landingWitness(){return this.landed;}get ladderDeployed(){return this.steps.every(s=>s.active);}get rested(){return this.didRest;}
 constructor(p:Play){super();this.x=center(L.control[0]);this.y=feet(L.control[1]);const [l,r]=L.ladder;
  this.steps=L.ladderTreads.map(f=>({x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:5,active:windEndLocalPaid(p.save),oneWay:true,dx:0,dy:0}));p.map.solids.push(...this.steps);
  if(this.ladderDeployed)this.mode='deployed';
 }
 private valid(p:Play){if(!windEndMounted(p)||!this.steps.every(s=>p.map.solids.includes(s)))return false;const a=p.ents.filter(e=>e instanceof Anchor&&!e.dead);return a.length===1&&a[0]?.cx===center(L.ring[0])&&a[0]?.cy===center(L.ring[1]);}
 private allows(p:Play){return windRoadEarned(p.save)&&Array.isArray(p.save.abilities)&&p.save.abilities.includes('hook')&&p.has('hook');}
 private ground(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private near(p:Play,a:Pos,range=18){return this.ground(p,L.ledge)&&Math.abs(p.player.cx-center(a[0]))<=range&&Math.abs(p.player.body.vx)<.8;}
 private reset(p:Play,mode:Phase='idle'){this.mode=mode;this.hooked=this.popped=this.landed=this.didRest=this.buttonReleased=false;this.sampled=null;this.priorLaunch=false;this.elapsed=0;
  const paid=windEndLocalPaid(p.save);for(const s of this.steps)s.active=paid;if(paid)this.mode='deployed';
 }
 private fail(p:Play){if(this.mode==='hook'||this.mode==='flight'){this.reset(p,'miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}}
 sample(p:Play){this.priorLaunch=this.ground(p,L.launch);}
 recordHook(p:Play,x:number,y:number){
  if(this.ladderDeployed||!this.valid(p)||!this.allows(p))return;
  const q=p.player;
  if((this.mode==='idle'||this.mode==='miss')&&this.priorLaunch&&q.state==='hook'&&q.hookT===0&&q.hookTarget?.x===x&&q.hookTarget.y===y&&x===center(L.ring[0])&&y===center(L.ring[1])&&q.cx<x&&p.input.pressed('dash')){
   this.mode='hook';this.hooked=true;this.sampled=null;this.buttonReleased=false;this.elapsed=0;
  }else this.fail(p);
 }
 recordInterruption(p:Play){this.fail(p);}
 private follow(p:Play){const q=p.player,ax=center(L.ring[0]),ay=center(L.ring[1]);
  if(q.state==='hook'){
   if(q.hookTarget?.x!==ax||q.hookTarget.y!==ay||q.hookT>50||q.hookT>1&&p.input.pressed('dash')){this.fail(p);return;}
   if(!p.input.down('dash'))this.buttonReleased=true;
   this.sampled={distance:Math.hypot(q.cx-ax,q.cy-ay),t:q.hookT,released:!p.input.down('dash')};return;
  }
  if(q.state!=='normal'||!this.sampled||this.sampled.distance>=10||this.sampled.t>=50||q.body.vy!==-MOVE.hookPop||q.stateT!==0||Math.hypot(q.cx-ax,q.cy-ay)>10||!this.buttonReleased||!this.sampled.released||p.input.down('dash')){this.fail(p);return;}
  this.popped=true;this.mode='flight';this.sampled=null;this.elapsed=0;
 }
 canRest(p:Play){return this.valid(p)&&windRoadEarned(p.save)&&this.ladderDeployed&&(this.landed||windEndLocalPaid(p.save)||this.didRest)&&this.near(p,L.samovar,35);}
 markRested(){this.didRest=true;this.mode='rested';}
 override update(p:Play){
  if(!this.valid(p)||p.hp<=0||p.deathT||p.respawnT){this.reset(p);return;}if(p.modal)return;
  if(windEndLocalPaid(p.save)&&!this.ladderDeployed){for(const s of this.steps)s.active=true;this.mode='deployed';}
  const q=p.player,w=words[p.game.settings.lang];
  if(this.ladderDeployed||this.mode==='idle'||this.mode==='miss')return;
  if(!this.allows(p)||q.state==='hurt'){this.fail(p);return;}
  if(this.mode==='hook'){this.follow(p);return;}
  if(this.mode==='flight'){
   if(q.state!=='normal'||++this.elapsed>120){this.fail(p);return;}
   if(q.onGround&&q.body.vy>=0){if(this.hooked&&this.popped&&this.ground(p,L.ledge)){this.landed=true;this.mode='landed';}else this.fail(p);}return;
  }
  if(this.mode==='landed'){
   if(!this.ground(p,L.ledge)){this.reset(p,'miss');return;}
   if(this.near(p,L.lever)&&p.input.pressed('up')){p.input.consume();for(const s of this.steps)s.active=true;this.mode='deployed';p.toastMsg(w.down,cream);}
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){
  if(!this.valid(p))return;const camX=this.x-x,camY=this.y-y,w=words[p.game.settings.lang],deployed=this.ladderDeployed;
  windEndLadderFrame(c,this.steps[0]!.x-camX,this.steps[0]!.w,this.steps.map(s=>s.y-camY),deployed);
  windEndLeverFrame(c,center(L.lever[0])-camX,feet(L.lever[1])-camY,deployed);
  if(!p.modal&&this.mode==='landed'&&this.near(p,L.lever))prompt(p,center(L.lever[0])-camX,feet(L.lever[1])-camY-45,w.lever);
 }
}
/** The actual SavePoint remains the authority for rest, checkpoint and menu.
 * Only this authored station requires a genuine native ring/ladder witness. */
export class WindEndSavePoint extends SavePoint{
 protected override persistRest(p:Play):void {if(!p.disposablePreview)super.persistRest(p);}
 protected override canRest(p:Play){return p.ents.includes(this)&&this.saveId===RIM_WIND_END_ROOM&&p.windEndTrial?.canRest(p)===true;}
 override rest(p:Play){
  const q=p.player,a=p.windEndTrial;
  if(!a||!this.canRest(p)||p.modal||q.state!=='normal'||!q.onGround||!p.input.pressed('up'))return;
  if(!windEndLocalPaid(p.save)&&p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_WIND_END_ROOM)&&p.save.visited.includes(RIM_WIND_ROAD_ROOM))p.save.flags[RIM_WIND_END_RECEIPT]=1;
  a.markRested();q.air=MOVE.airMax;p.input.consume();super.rest(p);
 }
}
