import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {ridgeWallChipFrame,ridgeGripFrame,ridgeCrumbFrame,ridgeApproachFrame} from '../../gfx/varzob-ridge-road';
import {ridgeAllows,ridgeEarned} from '../../story/expedition-ridge-route';
import {RIDGE_WORDS} from '../../story/expedition-ridge';
import {RIM_RIDGE_LAYOUT as L,RIM_RIDGE_APPROACH,RIM_RIDGE_ROOM,isAuthoredRimRidge} from '../../world/ridge-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Side=1|-1;type Span=readonly[number,number,number];
const center=(x:number)=>(x+.5)*TILE,cream='#e5d1ad';
export function ridgeTrialMounted(p:Pick<Play,'def'|'map'>):boolean{
 if(!isAuthoredRimRidge(p.def))return false;
 for(const [x,y] of [L.control,L.read])if(p.map.raw(x,y)!==T.EMPTY||p.map.raw(x,y-1)!==T.EMPTY||p.map.raw(x,y+1)!==T.SOLID)return false;
 for(const [x,t,b] of [L.leftWall,L.rightWall])for(let y=t;y<=b;y++)if(p.map.raw(x,y)!==T.SOLID)return false;
 for(const [l,r,f,t] of [[...L.ceiling,T.SOLID],[...L.crumble,T.EMPTY],[...L.gap,T.EMPTY],[...L.launch,T.SOLID],[...L.finish,T.SOLID]] as const)for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==t)return false;
 return true;
}
export class RimRidgeTrial extends Entity{
 readonly crumb:Solid;private crumbT=0;private crumbReset=0;private grip=0;private jumps=0;
 private launch=false;private airborne=false;private passed=false;private landed=false;private done=false;private elapsed=0;
 get wallJumps(){return this.jumps;}get gripTicks(){return this.grip;}get earned(){return this.done;}
 get gapWitness(){return this.landed&&this.passed;}get crumbleProgress(){return Math.min(1,this.crumbT/10);}
 constructor(p:Play){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;const [l,r,f]=L.crumble;this.crumb={x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:4,active:true,oneWay:true,dx:0,dy:0};p.map.solids.push(this.crumb);}
 private valid(p:Play){return ridgeTrialMounted(p)&&ridgeAllows(p.save);}
 private support(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private contact(p:Play,side:Side){const q=p.player,[x,t,b]=side===1?L.rightWall:L.leftWall,edge=side===1?q.x+q.body.w:q.x,face=(side===1?x:x+1)*TILE;
 return q.wallDir===side&&!q.onGround&&q.state==='normal'&&Math.abs(edge-face)<=2&&q.y+4<(b+1)*TILE&&q.bottom-4>t*TILE&&p.map.solidRect(side===1?edge:edge-2,q.y+4,2,q.body.h-8);
 }
 private reset(){this.grip=this.jumps=this.elapsed=0;this.launch=this.airborne=this.passed=this.landed=false;}
 recordWallJump(p:Play,x:number,y:number,dir:number){
  if(!this.valid(p)||this.done||ridgeEarned(p.save)||this.jumps>=2)return;
  const q=p.player,side:Side=this.jumps===0?1:-1;
  if(this.grip>=4&&dir===-side&&p.input.pressed('jump')&&p.input.axisX()===dir&&q.body.vy<0&&this.contact(p,side)&&y===q.cy&&x===(side===1?q.x+q.body.w:q.x)){
   this.jumps++;this.grip=0;this.elapsed=0;p.toastMsg(RIDGE_WORDS[p.game.settings.lang].grip,cream);
  }else this.reset();
 }
 recordTakeoff(p:Play,x:number,y:number){
  if(!this.valid(p)||!this.launch||this.jumps!==2||this.airborne||this.landed)return;
  const q=p.player;if(q.onGround&&q.body.vy<0&&p.input.pressed('jump')&&p.input.axisX()===1&&x===q.cx&&y===q.bottom&&y===L.launch[2]*TILE&&x>=(L.launch[1]-1)*TILE&&x<(L.gap[0]+.25)*TILE&&q.x<L.gap[0]*TILE){this.airborne=true;this.elapsed=0;}else this.reset();
 }
 recordInterruption(p:Play){if(!this.done&&!ridgeEarned(p.save))this.reset();}
 override update(p:Play):void{
  if(!ridgeTrialMounted(p)||p.modal)return;
  const q=p.player,w=RIDGE_WORDS[p.game.settings.lang],s=this.crumb,paid=ridgeEarned(p.save);
  if(s.active&&q.onGround&&q.bottom===s.y&&q.x<s.x+s.w&&q.x+q.body.w>s.x){this.crumbT++;if(this.crumbT>=10){s.active=false;this.crumbReset=0;}}
  else if(s.active)this.crumbT=0;
  else if(++this.crumbReset>=65&&!(q.x<s.x+s.w&&q.x+q.body.w>s.x&&q.y<s.y+s.h&&q.bottom>s.y)){s.active=true;this.crumbT=0;}
  if(p.deathT||p.respawnT||q.state==='dead'||q.state==='hurt'){this.reset();return;}
  const atRead=this.support(p,L.finish)&&Math.abs(q.cx-center(L.read[0]))<=20&&Math.abs(q.body.vx)<=.8;
  if(paid||this.done){if(atRead&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(!this.valid(p)){this.reset();return;}
  if(this.jumps<2){const side:Side=this.jumps===0?1:-1;if(this.contact(p,side)&&p.input.axisX()===side)this.grip++;else this.grip=0;if(this.jumps>0&&(++this.elapsed>150||q.onGround&&q.body.vy>=0))this.reset();return;}
  if(!this.launch){if(this.support(p,L.launch)){this.launch=true;this.elapsed=0;}else if(++this.elapsed>140||q.onGround&&q.body.vy>=0)this.reset();return;}
  if(this.airborne&&!this.landed){
   if(q.cx>=(L.gap[1]+1)*TILE)this.passed=true;
   if(q.onGround&&q.body.vy>=0){if(this.support(p,L.finish)&&q.x+q.body.w>L.finish[0]*TILE){this.passed=true;this.landed=true;}else{this.reset();p.toastMsg(w.miss,cream);}}
   else if(++this.elapsed>150)this.reset();
  }
  if(this.landed&&!this.support(p,L.finish))this.reset();
  if(atRead&&this.landed&&p.input.pressed('up')){p.input.consume();this.done=true;
   if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_RIDGE_ROOM)&&!ridgeEarned(p.save)){p.save.flags[RIM_RIDGE_APPROACH]=1;p.autosave();}p.toastMsg(w.done,cream);}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!ridgeTrialMounted(p))return;const cx=this.x-x,cy=this.y-y,s=this.crumb;
  ridgeCrumbFrame(c,s.x-cx,s.y-cy,s.w,this.crumbleProgress,s.active);
  for(const [side,wall] of [[-1,L.leftWall],[1,L.rightWall]] as const){const px=(side===1?wall[0]:wall[0]+1)*TILE-cx,py=(wall[1]+wall[2]+1)/2*TILE-cy;
   ridgeGripFrame(c,px,py,side===1?-1:1,this.contact(p,side)?Math.min(1,this.grip/4):0,this.jumps>(side===1?0:1));
   ridgeWallChipFrame(c,px,py,side===1?-1:1,0,false);
  }
  const rx=center(L.read[0])-cx,ry=(L.read[1]+1)*TILE-cy;ridgeApproachFrame(c,rx,ry,this.done||ridgeEarned(p.save));
  if(!p.modal&&this.support(p,L.finish)&&Math.abs(p.player.cx-center(L.read[0]))<=20)prompt(p,rx,ry-40,RIDGE_WORDS[p.game.settings.lang].read);
 }
}
