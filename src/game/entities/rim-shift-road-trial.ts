import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {shiftBeamFrame,shiftApproachFrame} from '../../gfx/fann-shift-road';
import {shiftEndLinked} from '../../story/expedition-shift-end-route';
import {RIM_SHIFT_END_LAYOUT as E} from '../../world/shift-rim-end-route';
import type {RoomDef} from '../../world/room';
import {shiftRoadAllows,shiftRoadEarned} from '../../story/expedition-shift-road-route';
import {RIM_SHIFT_ROAD_ROOM,RIM_SHIFT_ROAD_RECEIPT,RIM_SHIFT_ROAD_LAYOUT as L,isAuthoredRimShiftRoad} from '../../world/shift-rim-road-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {kilnRayClear} from './rim-kiln-road-trial';

type Span=readonly[number,number,number];
type Phase='idle'|'echo'|'ready'|'flight'|'landed'|'miss'|'earned';
type Beam={solid:Solid;strong:boolean;stress:number;reset:number;heard:number;pulse:number};
const center=(x:number)=>(x+.5)*TILE,cream='#d6d1c0';
const words={
 ru:{hint:'Прислушайся к балкам при свете.',ready:'Один отзвук гаснет, другой возвращается.',miss:'Нижняя полка страхует промах.',read:'Осмотреть крепление',done:'Крепкие балки ведут к штольне.'},
 tg:{hint:'Дар рӯшноӣ ба акси садои болорҳо гӯш деҳ.',ready:'Як акси садо хомӯш шуд, дигаре баргашт.',miss:'Рафи поён аз хато нигоҳ медорад.',read:'Пайвандро бин',done:'Болорҳои мустаҳкам ба нақб мебаранд.'},
 en:{hint:'Listen to the beams in the light.',ready:'One echo fades; the other returns.',miss:'The lower shelf catches a miss.',read:'Inspect the fastening',done:'Sound beams lead to the mine.'}
} as const;
export function shiftRoadTrialMounted(p:Pick<Play,'def'|'map'>,end?:RoomDef){
 if(!isAuthoredRimShiftRoad(p.def))return false;
 for(const [x,y] of [L.control,L.read,L.crystal])if(p.map.raw(x,y)!==T.EMPTY||p.map.raw(x,y-1)!==T.EMPTY||p.map.raw(x,y+1)!==T.SOLID)return false;
 for(const [l,r,f] of [L.launch,L.ledge])for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;
 const linked=shiftEndLinked(end,p.def);
 for(let x=L.catch[0];x<=L.catch[1];x++){const soft=linked&&x>=E.roadTread[0]&&x<=E.roadTread[1];if(p.map.raw(x,L.catch[2])!==(soft?T.ONEWAY:T.SOLID))return false;}
 for(const [l,r,f] of L.retryLocal)for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.ONEWAY)return false;
 for(const [l,r,f] of [...L.good,...L.rotten])for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.EMPTY||p.map.raw(x,f-1)!==T.EMPTY||p.map.raw(x,f-2)!==T.EMPTY)return false;
 return true;
}
export class RimShiftRoadTrial extends Entity{
 readonly beams:readonly Beam[];
 private mode:Phase='idle';private order=0;private hold=0;private flight=0;private doubled=false;private priorAvail=false;private priorX=0;private priorY=0;private priorSupport=false;private origin=0;private done=false;
 get phase(){return this.mode;}get stage(){return this.order;}get holdTicks(){return this.hold;}get doubleWitness(){return this.doubled;}get heardCounts(){return this.beams.map(b=>b.heard);}get earned(){return this.done;}
 constructor(p:Play,private readonly linkedEnd?:RoomDef){
  super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;
  const specs=[L.good[0],L.rotten[0],L.good[1],L.rotten[1]];
  this.beams=specs.map(([l,r,f],i)=>({solid:{x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:4,active:true,oneWay:true,dx:0,dy:0},strong:i%2===0,stress:0,reset:0,heard:0,pulse:0}));p.map.solids.push(...this.beams.map(b=>b.solid));
 }
 private valid(p:Play){return shiftRoadTrialMounted(p,this.linkedEnd)&&shiftRoadAllows(p.save);}
 private dryGround(p:Play){const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater;}
 private hard(p:Play,[l,r,f]:Span){const q=p.player;if(!this.dryGround(p)||q.bottom!==f*TILE||q.cx<l*TILE||q.cx>=(r+1)*TILE)return false;return p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private on(p:Play,beam:Beam){const q=p.player,s=beam.solid;return s.active&&this.dryGround(p)&&q.bottom===s.y&&q.x<s.x+s.w&&q.x+q.body.w>s.x&&p.map.oneWayBelow(q.x,q.bottom,q.body.w);}
 private source(p:Play){return this.order===0?this.hard(p,L.launch):this.order<3&&this.on(p,this.beams[(this.order-1)*2]!);}
 private nearInspection(p:Play){if(this.order>1||!this.source(p))return false;const q=p.player,x=L.inspection[this.order]![0];return Math.abs(q.cx-center(x))<=12&&q.facing===-1&&Math.abs(q.body.vx)<.35&&p.input.axisX()===0&&p.input.axisY()===0;}
 private clearEcho(){this.hold=0;if(this.order<2)for(const b of this.beams.slice(this.order*2,this.order*2+2)){b.heard=0;b.pulse=0;}}
 private reset(mode:Phase='idle'){this.mode=mode;this.order=this.hold=this.flight=0;this.doubled=false;for(const b of this.beams){b.heard=0;b.pulse=0;}}
 private fail(p:Play){if(this.order>=3){this.order=2;}this.mode='miss';this.hold=this.flight=0;this.doubled=false;for(const b of this.beams.slice(this.order*2)){b.heard=0;b.pulse=0;}p.toastMsg(words[p.game.settings.lang].miss,cream);}
 sample(p:Play){const q=p.player;this.priorAvail=q.doubleAvail;this.priorX=q.cx;this.priorY=q.bottom;this.priorSupport=this.source(p);}
 recordTakeoff(p:Play,x:number,y:number){
  if(!this.valid(p)||this.done||this.mode==='miss')return;
  if(this.mode==='flight'||this.mode==='landed'){this.fail(p);return;}
  const q=p.player;
  if(this.mode==='ready'&&this.order<3&&this.priorSupport&&q.onGround&&q.body.vy<0&&p.input.pressed('jump')&&p.input.axisX()===-1&&x===this.priorX&&y===this.priorY){
   this.mode='flight';this.flight=0;this.origin=x;this.doubled=false;
  }else if(this.order>0||this.mode==='ready')this.fail(p);
 }
 recordDouble(p:Play,x:number,y:number){
  if(!this.valid(p)||this.mode!=='flight')return;
  const q=p.player;
  if(!this.doubled&&this.priorAvail&&!q.doubleAvail&&q.state==='normal'&&!q.onGround&&!q.inWater&&q.body.vy<0&&p.input.pressed('jump')&&p.input.axisX()===-1&&x===this.priorX&&y===this.priorY&&x<this.origin){
   this.doubled=true;
  }else this.fail(p);
 }
 recordInterruption(p:Play){if(!this.done&&this.mode!=='miss'&&(this.order>0||this.mode==='flight'||this.mode==='ready'))this.fail(p);}
 override update(p:Play){
  if(!shiftRoadTrialMounted(p,this.linkedEnd)||p.modal)return;const q=p.player,w=words[p.game.settings.lang];
  for(const b of this.beams){b.pulse=Math.max(0,b.pulse-1/8);if(b.strong)continue;
   if(b.solid.active){b.stress=this.on(p,b)?b.stress+1:0;if(b.stress>=10){b.solid.active=false;b.reset=0;}}
   else if(++b.reset>=65&&!(q.x<b.solid.x+b.solid.w&&q.x+q.body.w>b.solid.x&&q.y<b.solid.y+b.solid.h&&q.bottom>b.solid.y)){b.solid.active=true;b.stress=0;}
  }
  const atRead=this.hard(p,L.ledge)&&Math.abs(q.cx-center(L.read[0]))<=20&&Math.abs(q.body.vx)<.8;
  if(this.done){if(atRead&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(shiftRoadEarned(p.save)&&atRead&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);return;}
  if(!this.valid(p)||p.deathT||p.respawnT||q.state==='hurt'||q.state==='dead'){this.reset();return;}
  if(this.mode==='flight'){
   if(++this.flight>140||q.inWater){this.fail(p);return;}
   if(this.dryGround(p)){
    const landed=this.order<2?this.on(p,this.beams[this.order*2]!):this.hard(p,L.ledge);
    if(!landed||!this.doubled||q.cx>=this.origin){this.fail(p);return;}
    this.order++;this.hold=this.flight=0;this.mode=this.order===3?'landed':this.order===2?'ready':'idle';
   }return;
  }
  if(this.mode==='landed'){
   if(!this.hard(p,L.ledge)){this.fail(p);return;}
   if(atRead&&p.input.pressed('up')){
    p.input.consume();this.done=true;this.mode='earned';
    if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_SHIFT_ROAD_ROOM)&&!shiftRoadEarned(p.save)){p.save.flags[RIM_SHIFT_ROAD_RECEIPT]=1;p.autosave();}
    p.toastMsg(w.done,cream);
   }return;
  }
  if(this.mode==='miss'){if(!this.source(p))return;this.mode=this.order===2?'ready':'idle';}
  if(this.order>0&&!this.source(p)){this.fail(p);return;}
  if(this.mode==='ready'||this.order>=2)return;
  const pair=this.beams.slice(this.order*2,this.order*2+2);
  const sx=q.cx+q.facing*3,sy=q.cy+2;
  const effective=this.nearInspection(p)&&p.lighting&&p.input.down('light')&&p.light>0;
  const all=effective&&pair.every(b=>{const tx=b.solid.x+b.solid.w-TILE/2,ty=b.solid.y-2;return Math.hypot(tx-sx,ty-sy)<=150&&kilnRayClear(p,sx,sy,tx,ty);});
  if(!all){this.clearEcho();if(this.mode==='echo')this.mode='idle';return;}
  this.mode='echo';this.hold++;
  if(this.hold===6)for(const b of pair){b.heard=1;b.pulse=1;}
  if(this.hold===18){const strong=pair.find(b=>b.strong)!;strong.heard=2;strong.pulse=1;this.mode='ready';p.toastMsg(w.ready,cream);}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){
  const cx=this.x-x,cy=this.y-y,w=words[p.game.settings.lang];
  for(const b of this.beams){const s=b.solid;shiftBeamFrame(c,s.x-cx,s.y-cy,s.w,s.active,Math.min(1,b.stress/10),b.pulse,b.heard);}
  const rx=center(L.read[0])-cx,ry=(L.read[1]+1)*TILE-cy,paid=shiftRoadEarned(p.save)||this.done;
  shiftApproachFrame(c,rx,ry,paid);
  if(this.hard(p,L.ledge)&&Math.abs(p.player.cx-center(L.read[0]))<=20&&(paid||this.mode==='landed'))prompt(p,rx,ry-38,w.read);
  else if(this.nearInspection(p)&&this.mode!=='ready')prompt(p,center(L.inspection[this.order]![0])-cx,(L.launch[2])*TILE-cy-40,w.hint);
 }
}
