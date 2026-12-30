import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {kilnRayClear} from './rim-kiln-road-trial';
import {isAuthoredRimEchoRoad} from '../../world/echo-rim-road-route';
import {RIM_ECHO_CACHE_LAYOUT as L,RIM_ECHO_CACHE_RECEIPT,RIM_ECHO_CACHE_FRAME,isAuthoredRimEchoCache} from '../../world/echo-rim-cache-route';
import {echoCacheAllows,echoCacheLinked,echoCacheDiscovered,echoCachePaid,echoCacheHasFrame,ECHO_CACHE_COINS} from '../../story/expedition-echo-cache-route';
import type {RoomDef} from '../../world/room';
// Replace only draw imports/signatures with art worker's confirmed names.
import {drawEchoCacheOptics,drawEchoCacheAlbum} from '../../gfx/expedition-under-echo-cache';
type Spot=readonly[number,number];type Span=readonly[number,number,number];
type Point=readonly[number,number];
type Frame=(typeof L.frames)[number];
export type ShadowProjection={frame:'left'|'right';lamp:Point;castFrom:readonly[Point,Point];castTo:readonly[Point,Point];receiverX:number;intersects:boolean;aligned:boolean};
type Phase='idle'|'left'|'turned'|'ready'|'passed'|'miss'|'earned';
const center=(x:number)=>(x+.5)*TILE,cream='#d8c9be';
export const ECHO_CACHE_OPTICS={exposure:18,tolerance:5,ready:220,travel:1000,range:150} as const;
const words={
 ru:{edge:'Пыль на краю рамы дрогнула.',left:'Контур не совпадает с меткой.',turn:'След смотрит в другую сторону.',right:'Контур лёг на вырез.',miss:'Кадр потерян. Можно попробовать снова.',passed:'За тенью остался кадр.',claim:'Взять вырезанный кадр',paid:'Вырезанный кадр. +50 монет.',note:'Мы сохранили этот миг не потому, что он был хорошим, а чтобы не забыть, как вернулись.'},
 tg:{edge:'Ғубори канори қоб ҷунбид.',left:'Хат ба нишона рост намеояд.',turn:'Из ба тарафи дигар менигарад.',right:'Хат ба буриш рост омад.',miss:'Кадр гум шуд. Боз кӯшиш кун.',passed:'Паси соя кадре монд.',claim:'Кадри буридаро бигир',paid:'Кадри бурида. +50 танга.',note:'Ин лаҳзаро нигоҳ доштем, на барои он ки хуб буд, балки то бозгаштамонро фаромӯш накунем.'},
 en:{edge:'Dust stirred along the frame.',left:'The outline misses its notch.',turn:'The trace faces the other way.',right:'The outline fits the cut.',miss:'The frame is lost. Try again.',passed:'A frame waits behind the shadow.',claim:'Take the cut frame',paid:'Cut frame. +50 coins.',note:'We kept this moment not because it was good, but so we would remember how we came back.'},
} as const;
function ground(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&(p.map.solidRect(q.x,q.bottom,q.body.w,1)||p.map.oneWayBelow(q.x,q.bottom,q.body.w));}
function hard(p:Pick<Play,'map'>,[l,r,f]:Span){for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
function mount(p:Pick<Play,'map'>,[x,y]:Spot){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
function lampOn(p:Play){return p.lighting&&p.input.down('light')&&p.light>0;}
function frameProjection(p:Pick<Play,'map'>,s:Point,f:Frame,side:'left'|'right'):ShadowProjection|null{
 const [sx,sy]=s,dx=f.x-sx,far=f.receiverX-f.x;
 if(Math.sign(dx)!==(side==='left'?-1:1)||dx*far<=0)return null;
 const from=[[f.x,f.yTop],[f.x,f.yBottom]] as const;
 for(const v of from)if(Math.hypot(v[0]-sx,v[1]-sy)>ECHO_CACHE_OPTICS.range||!kilnRayClear(p,sx,sy,v[0],v[1]))return null;
 const k=(f.receiverX-sx)/dx,y0=sy+(f.yTop-sy)*k,y1=sy+(f.yBottom-sy)*k;
 // Both edge rays, and center, must remain in the actual room until the receiver.
 for(const y of [f.yTop,(f.yTop+f.yBottom)/2,f.yBottom]){
  const endY=sy+(y-sy)*(k-Math.abs(1/dx)),endX=f.receiverX-Math.sign(far);
  if(!kilnRayClear(p,f.x,y,endX,endY))return null;
 }
 const intersects=y1>=f.receiverTop&&y0<=f.receiverBottom;
 const aligned=intersects&&y0>=f.receiverTop&&y1<=f.receiverBottom&&Math.abs(y0-f.notchTop)<=ECHO_CACHE_OPTICS.tolerance&&Math.abs(y1-f.notchBottom)<=ECHO_CACHE_OPTICS.tolerance;
 return {frame:side,lamp:s,castFrom:from,castTo:[[f.receiverX,y0],[f.receiverX,y1]],receiverX:f.receiverX,intersects,aligned};
}
export function echoCacheProjection(p:Play){
 if(!lampOn(p))return null;
 const q=p.player,side=q.facing===-1?'left':'right';
 return frameProjection(p,[q.cx+q.facing*3,q.cy+2],L.frames[side==='left'?0:1],side);
}
export function echoCacheSeamMounted(p:Pick<Play,'def'|'map'>,cache?:RoomDef){return isAuthoredRimEchoRoad(p.def)&&echoCacheLinked(cache,p.def)&&mount(p,L.controlRoad)&&p.map.raw(...L.seamMark)===T.EMPTY;}
export function echoCacheTrialMounted(p:Pick<Play,'def'|'map'>,road?:RoomDef){
 if(!isAuthoredRimEchoCache(p.def)||!echoCacheLinked(p.def,road)||![L.turn,L.claim,L.start].every(v=>mount(p,v))||!hard(p,L.stance)||!hard(p,L.catch))return false;
 for(const [l,t,r,b] of [L.leftBox,L.rightBox]){for(let x=l;x<=r;x++){if(p.map.raw(x,t-1)!==T.SOLID)return false;for(let y=t;y<=b;y++)if(p.map.raw(x,y)!==T.EMPTY)return false;}}
 const[x,t,b]=L.gate;for(let y=t;y<=b;y++)if(p.map.raw(x,y)!==T.EMPTY)return false;
 return p.map.raw(x,t-1)===T.SOLID&&p.map.raw(x,b+1)===T.SOLID;
}
export class RimEchoCacheSeam extends Entity{
 private exposure=0;private armed=0;
 get lightWitness(){return this.exposure;}get gateReady(){return this.armed>0;}
 constructor(private readonly cache?:RoomDef){super();this.x=L.controlRoad[0]*TILE;this.y=L.controlRoad[1]*TILE;}
 private valid(p:Play){return echoCacheSeamMounted(p,this.cache)&&echoCacheAllows(p.save)&&p.has('light')&&p.has('hook');}
 canCross(p:Play){const q=p.player;return this.valid(p)&&this.gateReady&&q.state==='normal'&&!q.inWater&&q.bottom===28*TILE&&q.cx>=59*TILE&&q.body.vx>0;}
 override update(p:Play){const q=p.player;if(p.modal)return;
  if(!this.valid(p)||p.deathT||p.respawnT||q.state!=='normal'||p.hp<=0){this.exposure=this.armed=0;return;}
  if(this.armed>0){this.armed--;if(q.bottom!==28*TILE||q.cx<54*TILE||q.cx>=61*TILE)this.armed=0;return;}
  const sx=q.cx+3,sy=q.cy+2,tx=center(L.seamMark[0]),ty=center(L.seamMark[1]);
  const lit=ground(p,[55,58,28])&&Math.abs(q.cx-center(L.controlRoad[0]))<=12&&Math.abs(q.body.vx)<.8&&q.facing===1&&lampOn(p)&&Math.hypot(tx-sx,ty-sy)<=150&&kilnRayClear(p,sx,sy,tx,ty);
  this.exposure=lit?this.exposure+1:0;
  if(this.exposure>=18){this.armed=180;p.toastMsg(words[p.game.settings.lang].edge,cream);}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!echoCacheSeamMounted(p,this.cache))return;
  // Wall-like closed face. Show subtle illuminated scratched frame seam, not a map hint.
  if(this.exposure<=0||!lampOn(p))return;
  const px=center(L.seamMark[0])-(this.x-x),py=center(L.seamMark[1])-(this.y-y);
  c.save();c.globalAlpha=.3+.25*Math.min(1,this.exposure/18);c.fillStyle='#c3a58b';c.fillRect(px-3,py-1,5,1);c.fillRect(px-2,py,1,5);c.fillRect(px+1,py+2,3,1);c.restore();
 }
}
export class RimEchoCacheTrial extends Entity{
 private mode:Phase='idle';private leftN=0;private rightN=0;private openT=0;private returnT=0;private travelT=0;private hp=0;
 private prevFacing=0;private prevRight=0;private fromLeft=false;private crossedGate=false;private turned=false;private crossed=false;private projectionNow:ShadowProjection|null=null;private ghost:ShadowProjection|null=null;
 get phase(){return this.mode;}get lightWitness(){return this.leftN;}get alignmentWitness(){return this.rightN;}
 get turnWitness(){return this.turned;}get passageWitness(){return this.crossed;}get earned(){return this.mode==='earned';}
 get projection(){return this.projectionNow;}get latchedProjection(){return this.ghost;}
 get gateReady(){return this.mode==='ready'&&this.openT>0||this.mode==='passed'||this.earned||this.returnT>0;}
 constructor(readonly entered:boolean,private readonly road?:RoomDef){super();this.x=L.turn[0]*TILE;this.y=L.turn[1]*TILE;}
 private valid(p:Play){return this.entered&&echoCacheTrialMounted(p,this.road)&&echoCacheAllows(p.save)&&p.has('light')&&p.has('hook');}
 private clear(m:Phase='idle'){this.mode=m;this.leftN=this.rightN=this.openT=this.travelT=0;this.fromLeft=this.crossedGate=this.turned=this.crossed=false;this.ghost=null;}
 private fail(p:Play){if(this.mode==='idle'||this.mode==='miss'||this.earned)return;this.clear('miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}
 private at(p:Play){return ground(p,[L.claim[0]-2,L.claim[0]+2,L.claim[1]+1])&&Math.abs(p.player.cx-center(L.claim[0]))<=18&&Math.abs(p.player.body.vx)<.8;}
 override update(p:Play){
  if(p.modal)return;
  const q=p.player,w=words[p.game.settings.lang],face=q.facing,oldFacing=this.prevFacing,oldRight=this.prevRight;
  this.prevFacing=face;this.prevRight=q.x+q.body.w;
  this.projectionNow=echoCacheProjection(p);
  if(!echoCacheTrialMounted(p,this.road))return;
  const g=L.gate[0]*TILE,far=g+TILE;
  // From the physically right side, allow ordinary no-kit return even if failed.
  // Cancel on full arrival left; no extra persistent flag and no reward proof.
  if(q.state==='normal'&&!q.inWater&&q.bottom===11*TILE&&q.x>=far&&q.cx<=far+3*TILE&&q.body.vx<0)this.returnT=150;
  else if(this.returnT>0&&(q.x+q.body.w<=g||q.bottom>11*TILE+1))this.returnT=0;
  else if(this.returnT>0)this.returnT--;
  if(p.deathT||p.respawnT||q.state==='dead'||p.hp<=0){this.returnT=0;this.clear();return;}
  const claimed=echoCacheHasFrame(p.save)&&echoCacheDiscovered(p.save);
  if((claimed||this.earned)&&this.at(p)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.note,cream);return;}
  if(claimed||this.earned)return;
  if(!this.valid(p)){this.clear();return;}
  if(q.state==='hurt'||(this.mode!=='idle'&&this.mode!=='miss'&&p.hp<this.hp)){this.fail(p);return;}
  const lit=lampOn(p),stand=ground(p,L.stance),stable=stand&&Math.abs(q.body.vx)<.8,proj=this.projectionNow;
  if(this.mode==='idle'||this.mode==='miss'){
   this.leftN=stable&&lit&&face===-1&&proj?.frame==='left'&&proj.intersects&&!proj.aligned?this.leftN+1:0;
   if(this.leftN>=ECHO_CACHE_OPTICS.exposure){this.mode='left';this.hp=p.hp;this.leftN=ECHO_CACHE_OPTICS.exposure;p.toastMsg(w.left,cream);}
   return;
  }
  if(this.mode==='left'||this.mode==='turned'){
   if(!lit||!stand){this.fail(p);return;}
   if(this.mode==='left'&&oldFacing===-1&&face===1&&p.input.pressed('right')&&p.input.axisX()===1){this.mode='turned';this.turned=true;this.rightN=0;p.toastMsg(w.turn,cream);}
   if(this.mode==='turned'){
    if(face!==1){this.fail(p);return;}
    this.rightN=stable&&proj?.frame==='right'&&proj.aligned?this.rightN+1:0;
    if(this.rightN>=ECHO_CACHE_OPTICS.exposure&&proj){this.mode='ready';this.rightN=ECHO_CACHE_OPTICS.exposure;this.openT=ECHO_CACHE_OPTICS.ready;this.fromLeft=q.x+q.body.w<=g;this.ghost=proj;p.toastMsg(w.right,cream);}
   }
   return;
  }
  if(this.mode==='ready'){
   if(!lit||q.state!=='normal'||q.inWater||q.bottom!==11*TILE||--this.openT<=0){this.fail(p);return;}
   // Need continuous physical traversal, not a teleported center. Preserve
   // fromLeft only during this live open window; sample previous right edge.
   if(Math.abs(q.x+q.body.w-oldRight)>8){this.fail(p);return;}
   if(this.fromLeft&&q.body.vx>0&&q.x<far&&q.x+q.body.w>g)this.crossedGate=true;
   if(this.fromLeft&&this.crossedGate&&q.body.vx>0&&oldRight<=far+q.body.w&&q.x>=far){this.crossed=true;this.mode='passed';this.travelT=0;p.toastMsg(w.passed,cream);}
   else if(q.cx<26*TILE||q.cx>far+2*TILE)this.fail(p);
   return;
  }
  if(this.mode==='passed'){
   if(!this.crossed||q.cx<g||++this.travelT>ECHO_CACHE_OPTICS.travel){this.fail(p);return;}
   if(!this.at(p)||!p.input.pressed('up'))return;p.input.consume();
   let awarded=false;
   if(p.slot>=0&&!p.disposablePreview&&echoCacheDiscovered(p.save)&&Array.isArray(p.save.collected)&&!p.save.collected.includes(RIM_ECHO_CACHE_FRAME)&&!echoCachePaid(p.save)){p.save.flags[RIM_ECHO_CACHE_RECEIPT]=1;p.save.collected.push(RIM_ECHO_CACHE_FRAME);p.save.coins+=ECHO_CACHE_COINS;awarded=true;p.autosave();}
   if(awarded||p.slot<0||p.disposablePreview)this.mode='earned';p.toastMsg(awarded?w.paid:w.note,cream);
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!echoCacheTrialMounted(p,this.road))return;
  const camX=this.x-x,camY=this.y-y,rx=center(L.claim[0])-camX,ry=(L.claim[1]+1)*TILE-camY;
  const [gx,gt,gb]=L.gate;
  const opened=p.map.solids.some(g=>g.x===gx*TILE&&g.y===gt*TILE&&g.w===TILE&&g.h===(gb-gt+1)*TILE&&!g.active);
  drawEchoCacheOptics(c,{projection:this.projectionNow?[this.projectionNow]:[],lampOn:lampOn(p),visibleAt:(wx,wy)=>p.map.at(wx,wy)!==T.SOLID&&p.map.at(wx,wy)!==T.ONEWAY&&!p.map.solidRect(wx,wy,1,1),opened,receivers:[[208,96,176],[656,64,176]],stationary:this.ghost?[this.ghost.receiverX-1,this.ghost.castTo[0][1],this.ghost.castTo[1][1]]:undefined},camX,camY);
  const paid=echoCacheHasFrame(p.save)&&echoCacheDiscovered(p.save);
  drawEchoCacheAlbum(c,rx,ry,paid||this.earned);
  if(!p.modal&&this.at(p)&&(this.mode==='passed'||paid||this.earned))prompt(p,rx,ry-40,paid||this.earned?words[p.game.settings.lang].note:words[p.game.settings.lang].claim);
 }
}
