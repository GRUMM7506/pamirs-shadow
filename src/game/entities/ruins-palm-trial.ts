import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {palmProjectionFrame,palmSketchFrame} from '../../gfx/panjakent-palm';
import {PALM_WORDS} from '../../story/expedition-palm';
import {PALM_DISCOVERY,palmAllows,palmDiscovered} from '../../story/expedition-palm-route';
import {RUINS_PALM_LAYOUT as L,RUINS_PALM_ROOM,isAuthoredRuinsPalm} from '../../world/palm-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

type Phase='idle'|'beam'|'shadow'|'aligned'|'earned';
type Spot=readonly[number,number];
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e0c893';
export const PALM_LAMP_X=center(33),PALM_LAMP_Y=center(4),PALM_SCREEN_Y=Math.round(10.65*TILE);
export const PALM_NOTCH_X=PALM_LAMP_X+(center(19)-7-PALM_LAMP_X)*(PALM_SCREEN_Y-PALM_LAMP_Y)/(11*TILE-20+6-PALM_LAMP_Y);
const tolerance=5,stableNeeded=8;
function mount(p:Play,[x,y]:Spot):boolean{return p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function palmTrialMounted(p:Play):boolean{
 if(!isAuthoredRuinsPalm(p.def)||p.def.secret!==true||!mount(p,L.stance)||!mount(p,L.read)||!mount(p,L.control))return false;
 const [l,t,r,b]=L.baffle;
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(p.map.raw(x,y)!==T.SOLID)return false;
 return p.map.raw(L.lamp[0],L.lamp[1])===T.EMPTY&&p.map.raw(L.lamp[0],2)===T.SOLID;
}
function clearRay(p:Play,x1:number,y1:number,x2:number,y2:number):boolean{
 const dx=x2-x1,dy=y2-y1,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
 for(let i=0;i<=n;i++)if(p.map.solidRect(x1+dx*i/n,y1+dy*i/n,1,1))return false;
 return true;
}
export class RuinsPalmTrial extends Entity{
 private mode:Phase='idle';private stable=0;private leftBeam=false;private oldX=0;
 get phase():Phase{return this.mode;}get stableTicks():number{return this.stable;}
 get beamWitness():boolean{return this.leftBeam;}get earned():boolean{return this.mode==='earned';}
 constructor(){super();this.x=L.stance[0]*TILE;this.y=L.stance[1]*TILE;}
 private grounded(p:Play):boolean{
  const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===L.deck[2]*TILE&&
   p.map.solidRect(q.x,q.bottom,q.body.w,1);
 }
 private inBeam(p:Play):boolean{
  const q=p.player;return q.cx>=L.beam[0]*TILE&&q.cx<(L.beam[1]+1)*TILE&&
   clearRay(p,PALM_LAMP_X,PALM_LAMP_Y,q.cx,q.cy);
 }
 private at(p:Play,[x,y]:Spot,radius:number):boolean{
  const q=p.player;return this.grounded(p)&&q.bottom===feet(y)&&Math.abs(q.cx-center(x))<=radius&&
   Math.abs(q.body.vx)<=.72&&clearRay(p,q.cx,q.cy,center(x),feet(y)-12);
 }
 /** The same world-coordinate projected fingertip drives both visible
  * shadow and acceptance. The fixed lamp is independent of Charog reserve,
  * Star aura and global lighting. Held Light specifically washes this
  * local shadow, even when the reserve is empty. */
 projection(p:Play):number|null{
  const q=p.player;
  if(!palmTrialMounted(p)||!palmAllows('shrine',p.save)||!this.grounded(p)||this.inBeam(p)||p.input.down('light')||q.facing!==-1)return null;
  const hx=q.cx-7,hy=q.y+6;
  if(hx>=PALM_LAMP_X||hy<=PALM_LAMP_Y||hy>=PALM_SCREEN_Y)return null;
  const px=PALM_LAMP_X+(hx-PALM_LAMP_X)*(PALM_SCREEN_Y-PALM_LAMP_Y)/(hy-PALM_LAMP_Y);
  if(px<17*TILE||px>=22*TILE||!clearRay(p,PALM_LAMP_X,PALM_LAMP_Y,hx,hy)||!clearRay(p,hx,hy,px,PALM_SCREEN_Y))return null;
  return px;
 }
 private reset():void{this.mode='idle';this.stable=0;this.leftBeam=false;}
 override update(p:Play):void{
  if(!palmTrialMounted(p)||p.modal||p.deathT||p.respawnT)return;
  const w=PALM_WORDS[p.game.settings.lang],q=p.player,done=palmDiscovered(p.save)||this.earned;
  if(done){if(this.at(p,L.read,25)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.sketch,cream);}return;}
  if(!palmAllows('shrine',p.save)){this.reset();return;}
  const inBeam=this.inBeam(p),ground=this.grounded(p);
  if(this.mode==='idle'){
   if(inBeam&&this.at(p,L.control,25)&&p.input.pressed('up')){
    p.input.consume();this.mode='beam';this.oldX=q.cx;this.stable=0;this.leftBeam=false;p.toastMsg(w.armed,cream);
   }else if(this.at(p,L.stance,25)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.miss,cream);}
   return;
  }
  if(!ground||Math.abs(q.cx-this.oldX)>8){this.reset();return;}
  const oldX=this.oldX;this.oldX=q.cx;
  if(this.mode==='beam'){
   if(!inBeam){
    // Real departure through the LEFT edge of the actual beam via the
    // under-baffle opening; jumps/teleports/right exit do not arm the lane.
    if(q.cx<L.beam[0]*TILE&&oldX>=L.beam[0]*TILE&&q.cx<oldX&&!p.input.down('light')){
     this.leftBeam=true;this.mode='shadow';
    }else this.reset();
   }
   return;
  }
  if(inBeam){this.mode='beam';this.stable=0;this.leftBeam=false;return;}
  const px=this.projection(p),aligned=this.leftBeam&&px!==null&&Math.abs(px-PALM_NOTCH_X)<=tolerance&&Math.abs(q.body.vx)<=.72;
  this.stable=aligned?Math.min(stableNeeded,this.stable+1):0;this.mode=this.stable>=stableNeeded?'aligned':'shadow';
  if(this.at(p,L.stance,25)&&p.input.pressed('up')){
   p.input.consume();
   if(this.mode!=='aligned'){p.toastMsg(w.miss,cream);return;}
   this.mode='earned';
   if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RUINS_PALM_ROOM)&&!palmDiscovered(p.save)){p.save.flags[PALM_DISCOVERY]=1;p.autosave();}
   p.toastMsg(w.done,cream);
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!palmTrialMounted(p))return;const camX=this.x-x,camY=this.y-y,w=PALM_WORDS[p.game.settings.lang],done=this.earned||palmDiscovered(p.save);
  const projection=this.projection(p);
  palmProjectionFrame(c,PALM_LAMP_X-camX,PALM_LAMP_Y-camY,PALM_SCREEN_Y-camY,projection===null?null:projection-camX,PALM_NOTCH_X-camX,done?'earned':this.mode);
  const sx=center(L.read[0])-camX,sy=feet(L.read[1])-camY;palmSketchFrame(c,sx,sy,done);
  if(p.modal)return;
  if(!done&&this.at(p,L.control,25)&&this.inBeam(p))prompt(p,center(L.control[0])-camX,feet(L.control[1])-camY-38,w.start);
  if(!done&&this.at(p,L.stance,25))prompt(p,center(L.stance[0])-camX,feet(L.stance[1])-camY-36,this.mode==='aligned'?w.aligned:w.shadow);
  if(done&&this.at(p,L.read,25))prompt(p,sx,sy-40,w.read);
 }
}
