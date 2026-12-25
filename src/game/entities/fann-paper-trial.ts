import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {paperLampFrame,paperPageFrame,paperSeamFrame,paperSheetFrame,paperLatchFrame} from '../../gfx/fann-paper-trial';
import {PAPER_WORDS} from '../../story/expedition-paper';
import {PAPER_DISCOVERY,paperAllows,paperDiscovered} from '../../story/expedition-paper-route';
import {FANN_PAPER_LAYOUT as L,FANN_PAPER_ROOM,isAuthoredFannPaper} from '../../world/paper-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Phase='idle'|'aligned'|'carrying'|'earned';
type Spot=readonly[number,number];
const c=(x:number)=>(x+.5)*TILE,f=(y:number)=>(y+1)*TILE,cream='#ead7a3';
function mount(p:Play,[x,y]:Spot):boolean{return p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
function ray(p:Play,x:number,y:number,tx:number,ty:number):{x:number;y:number;clear:boolean}{
 const dx=tx-x,dy=ty-y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
 let lx=x,ly=y;
 for(let i=0;i<=n;i++){
  const nx=x+dx*i/n,ny=y+dy*i/n;
  if(p.map.solidRect(nx,ny,1,1)||p.map.at(nx,ny)===T.ONEWAY&&ny%TILE<8)return {x:lx,y:ly,clear:false};
  lx=nx;ly=ny;
 }return {x:tx,y:ty,clear:true};
}
export function paperTrialMounted(p:Play):boolean{
 return isAuthoredFannPaper(p.def)&&p.def.secret===true&&mount(p,L.control)&&mount(p,L.page)&&mount(p,L.latch)&&
 p.map.raw(L.seam[0],L.seam[1])===T.EMPTY&&p.map.raw(L.seam[0]+1,L.seam[1])===T.SOLID;
}
export class FannPaperTrial extends Entity{
 private mode:Phase='idle';private angle=0;private aimed=false;private lifted=false;private hp=0;private open=0;
 get phase():Phase{return this.mode;}get detent():number{return this.angle;}get alignedWitness():boolean{return this.aimed;}get carryWitness():boolean{return this.lifted;}
 get earned():boolean{return this.mode==='earned';}get latchProgress():number{return this.open/12;}
 constructor(p:Play){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;if(paperDiscovered(p.save))this.open=12;}
 get beamTarget():{x:number;y:number}{return {x:c(L.seam[0]),y:c(L.seam[1]+(this.angle-1)*2)};}
 beam(p:Play):{x:number;y:number;clear:boolean}{const t=this.beamTarget;return ray(p,c(L.beamSource[0]),c(L.beamSource[1]),t.x,t.y);}
 private supported(p:Play,[x,y]:Spot):boolean{
  const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===f(y)&&Math.abs(q.cx-c(x))<=22&&Math.abs(q.body.vx)<=.75&&
   p.map.raw(Math.floor(q.cx/TILE),y+1)===T.SOLID&&ray(p,q.cx,q.cy,c(x),f(y)-12).clear;
 }
 private reset():void{this.mode='idle';this.angle=0;this.aimed=this.lifted=false;this.open=0;}
 override update(p:Play):void{
  if(!paperTrialMounted(p)||p.modal)return;
  const done=this.earned||paperDiscovered(p.save),w=PAPER_WORDS[p.game.settings.lang];
  if(p.hp<=0||p.deathT||p.respawnT){if(!done)this.reset();return;}
  if(done){this.open=Math.min(12,this.open+1);if(this.supported(p,L.latch)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(!paperAllows('cave',p.save)||this.mode!=='idle'&&p.hp<this.hp||p.player.state==='hurt'){this.reset();return;}
  if(this.mode==='aligned'&&!this.beam(p).clear){this.mode='idle';this.aimed=false;}
  if(!p.input.pressed('up'))return;
  if(this.supported(p,L.control)&&!this.lifted){
   p.input.consume();this.angle=(this.angle+1)%3;this.aimed=this.angle===1&&this.beam(p).clear;
   this.mode=this.aimed?'aligned':'idle';this.hp=p.hp;p.toastMsg(this.aimed?w.aligned:w.wrong,cream);return;
  }
  if(this.supported(p,L.page)){
   p.input.consume();
   if(this.mode==='aligned'&&this.aimed&&this.angle===1&&this.beam(p).clear){this.lifted=true;this.mode='carrying';this.hp=p.hp;p.toastMsg(w.carry,cream);}
   else if(!this.lifted)p.toastMsg(w.closed,cream);
   return;
  }
  if(this.supported(p,L.latch)){
   p.input.consume();if(this.mode!=='carrying'||!this.aimed||!this.lifted||!this.beam(p).clear){p.toastMsg(w.need,cream);return;}
   this.mode='earned';
   if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(FANN_PAPER_ROOM)&&!paperDiscovered(p.save)){p.save.flags[PAPER_DISCOVERY]=1;p.autosave();}
   p.toastMsg(w.done,cream);
  }
 }
 override render(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!paperTrialMounted(p))return;
  const dx=this.x-x,dy=this.y-y,w=PAPER_WORDS[p.game.settings.lang],done=this.earned||paperDiscovered(p.save),phase=done?'earned':this.mode;
  const sourceX=c(L.beamSource[0]),sourceY=c(L.beamSource[1]),beam=this.beam(p);
  paperLampFrame(ctx,sourceX-dx,sourceY-dy,beam.x-dx,beam.y-dy,phase,this.latchProgress,Math.hypot(beam.x-sourceX,beam.y-sourceY)>1);
  paperSeamFrame(ctx,c(L.seam[0])-dx,c(L.seam[1])-dy,phase,this.latchProgress);
  paperPageFrame(ctx,c(L.page[0])-dx,f(L.page[1])-dy,phase,this.latchProgress);
  if(phase==='carrying')paperSheetFrame(ctx,p.player.cx+8*p.player.facing-dx,p.player.cy-dy,'held',p.player.facing===1?1:-1);
  paperLatchFrame(ctx,c(L.latch[0])-dx,f(L.latch[1])-dy,done,this.latchProgress);
  if(done)paperSheetFrame(ctx,c(L.latch[0])-dx,f(L.latch[1])-20-dy,'latch');
  if(p.modal)return;
  if(!done&&!this.lifted&&this.supported(p,L.control))prompt(p,c(L.control[0])-dx,f(L.control[1])-dy-70,w.turn);
  if(!done&&!this.lifted&&this.supported(p,L.page))prompt(p,c(L.page[0])-dx,f(L.page[1])-dy-52,w.lift);
  if(this.supported(p,L.latch))prompt(p,c(L.latch[0])-dx,f(L.latch[1])-dy-54,w.latch);
 }
}
