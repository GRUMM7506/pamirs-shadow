import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {trackSnowBandFrame,trackSnowRopeFrame,trackSnowFacetFrame} from '../../gfx/pamir-track-snow';
import {trackAllows} from '../../story/expedition-pamir-track-route';
import {TRACK_SNOW_KEY,trackSnowReleased} from '../../story/expedition-pamir-track-ten-route';
import {TRACK_SNOW_WORDS} from '../../story/expedition-pamir-track-ten';
import {PAMIR_TRACK10_ROOM,PAMIR_TRACK10_LAYOUT as L,isAuthoredPamirTrack10} from '../../world/pamir-track10-route';
import {Entity,type HitKind} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';

type Pos=readonly[number,number];
type Span=readonly[number,number,number];
type Phase='idle'|'armed'|'pogo-flight'|'bounce'|'band1'|'first'|'ring-released'|'second'|'hook-flight'|'band2'|'under'|'emerged'|'double'|'ready'|'released'|'miss';
type HookSample={distance:number,t:number,buttonUp:boolean};
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e8d5b0';
const bandSpans=[L.band1,L.band2,L.band3] as const,ringsLayout=[L.first,L.second] as const;
function owned(p:Play):boolean{return trackAllows(p.save)&&(['pogo','hook','double'] as const).every(a=>p.save.abilities.includes(a)&&p.has(a));}
function solidSpan(p:Play,[l,r,f]:Span,oneWay=false):boolean{
 for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==(oneWay?T.ONEWAY:T.SOLID))return false;
 return true;
}
function supported(p:Play,[l,r,f]:Span,oneWay=false):boolean{
 const q=p.player;return q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&
  (oneWay?p.map.oneWayBelow(q.x,q.bottom,q.body.w):p.map.solidRect(q.x,q.bottom,q.body.w,1));
}
export function trackSnowMounted(p:Play):boolean{
 if(!isAuthoredPamirTrack10(p.def)||!solidSpan(p,L.launch)||!solidSpan(p,L.band1)||!solidSpan(p,L.band2)||!solidSpan(p,L.band3)||!solidSpan(p,L.ceiling))return false;
 for(let x=L.facet[0];x<=L.facet[1];x++)if(p.map.raw(x,L.facet[2])!==T.ICE)return false;
 const authored=p.def.ents?.filter(e=>e.type==='anchor')??[];
 return authored.length===2&&ringsLayout.every(([x,y])=>authored.filter(e=>e.x===x&&e.y===y).length===1&&p.map.raw(x,y)===T.EMPTY)&&
  p.map.raw(L.control[0],L.control[1])===T.EMPTY&&p.map.raw(L.control[0],L.control[1]-1)===T.EMPTY&&
  p.map.raw(L.rope[0],L.rope[1])===T.EMPTY&&p.map.raw(L.rope[0],L.rope[1]-1)===T.EMPTY;
}
export class PamirTrackSnow extends Entity{
 private mode:Phase='idle';
 private count=0;
 private ticks=0;
 private hp=0;
 private rise=false;
 private strikeY=0;
 private sample:HookSample|null=null;
 private angled=false;
 private buttonReleased=false;
 private buffered=false;
 private pop1=false;
 private pop2=false;
 private secondX=0;
 private tookSecond=false;
 get phase():Phase{return this.mode;}
 get completedBands():number{return this.count;}
 get strikeWitness():boolean{return this.rise||this.mode==='bounce'||this.count>0;}
 get firstReleased():boolean{return this.pop1;}
 get secondReleased():boolean{return this.pop2;}
 get secondWitness():boolean{return this.tookSecond;}
 get doubleX():number{return this.secondX;}
 get released():boolean{return this.mode==='released';}
 constructor(){super();const [l,r,f]=L.facet;this.x=l*TILE;this.y=f*TILE;this.w=(r-l+1)*TILE;this.h=5;this.hittable=true;}
 private valid(p:Play):boolean{
  const rings=p.ents.filter(e=>e instanceof Anchor&&!e.dead);
  return trackSnowMounted(p)&&rings.length===2&&ringsLayout.every(([x,y])=>rings.filter(e=>e.cx===center(x)&&e.cy===center(y)).length===1);
 }
 private active(p:Play):boolean{return this.valid(p)&&owned(p)&&!['idle','miss','released'].includes(this.mode);}
 private reset(mode:Phase='idle'):void{this.mode=mode;this.count=this.ticks=this.hp=this.strikeY=this.secondX=0;this.rise=this.angled=this.buttonReleased=this.buffered=this.pop1=this.pop2=this.tookSecond=false;this.sample=null;}
 private fail(p:Play):void{
  const previous=Math.min(this.count,2),hp=this.hp;
  this.reset('miss');this.count=previous;this.hp=hp;
  if(previous===2)this.pop1=this.pop2=true;
  p.toastMsg(TRACK_SNOW_WORDS[p.game.settings.lang].miss,cream);
 }
 private near(p:Play,[x,y]:Pos,span:Span,oneWay=false):boolean{
  const q=p.player;if(!supported(p,span,oneWay)||q.state!=='normal'||q.inWater||Math.abs(q.cx-center(x))>20||Math.abs(q.body.vx)>.72||q.bottom!==feet(y))return false;
  const dx=center(x)-q.cx,dy=feet(y)-16-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
  for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
  return true;
 }
 recordInterruption(p:Play):void{if(this.active(p))this.fail(p);}
 recordTakeoff(p:Play,x:number,y:number):void{
  if(!this.active(p))return;const q=p.player,span=this.mode==='armed'?L.launch:this.mode==='band2'?L.doubleLaunch:null;
  if(!span||!p.input.pressed('jump')||!q.onGround||q.state!=='normal'||q.body.vy>=0||q.cx!==x||q.bottom!==y||
    y!==span[2]*TILE||p.input.axisX()!==1||x<span[0]*TILE||x>=(span[1]+1)*TILE){this.fail(p);return;}
  this.mode=this.mode==='armed'?'pogo-flight':'under';this.ticks=0;
 }
 recordSecond(p:Play,x:number,y:number):void{
  if(!this.active(p))return;const q=p.player;
  if(this.mode!=='emerged'||!p.input.pressed('jump')||q.doubleAvail||q.onGround||q.state!=='normal'||q.body.vy>=0||q.cx!==x||q.bottom!==y||
    q.x<(L.ceiling[1]+1)*TILE||p.input.axisX()!==1||y>=(L.doubleLaunch[2]+1)*TILE){this.fail(p);return;}
  this.mode='double';this.tookSecond=true;this.secondX=x;this.ticks=0;
 }
 override onHit(p:Play,_dmg:number,_dir:number,kind:HitKind):boolean{
  const q=p.player,swing=p.attack;
  if(!this.valid(p)||kind!=='pogo'||!p.has('pogo')||!swing||swing.dir!=='down'||!swing.hit.has(this)||swing.pogoDone||swing.t>13||
    q.onGround||q.inWater||q.state!=='normal'||q.body.vy<=0||q.bottom<this.y-20||q.bottom>this.y+1)return false;
  const box=p.attackBox(swing);
  if(box.x+box.w<=this.x||box.x>=this.x+this.w||box.y+box.h<=this.y||box.y>=this.y+this.h)return false;
  swing.pogoDone=true;q.pogo();p.attackCd=Math.min(p.attackCd,10);q.pogoSafe=12;
  if(this.active(p)&&this.mode==='pogo-flight'&&q.body.vx>0){this.mode='bounce';this.strikeY=q.bottom;this.ticks=0;}
  else if(this.active(p))this.fail(p);
  return false;
 }
 recordHook(p:Play,x:number,y:number):void{
  if(!this.active(p))return;const q=p.player;
  if(q.state!=='hook'||q.hookT!==0||q.hookTarget?.x!==x||q.hookTarget.y!==y||!p.input.pressed('dash')){this.fail(p);return;}
  const [a,b]=ringsLayout;
  if(this.mode==='band1'&&this.count===1&&x===center(a[0])&&y===center(a[1])&&q.cx<x&&q.bottom===L.band1[2]*TILE){
    this.mode='first';this.sample=null;this.angled=this.buttonReleased=this.buffered=false;this.ticks=0;p.toastMsg(TRACK_SNOW_WORDS[p.game.settings.lang].first,cream);return;
  }
  if(this.mode==='ring-released'&&this.pop1&&!q.onGround&&q.body.vy>0&&x===center(b[0])&&y===center(b[1])&&q.cx<x&&q.cy<y){
    this.mode='second';this.sample=null;this.ticks=0;return;
  }
  this.fail(p);
 }
 private follow(p:Play,i:0|1):void{
  const q=p.player,[x,y]=ringsLayout[i],ax=center(x),ay=center(y);
  if(q.state==='hook'){
    if(q.hookTarget?.x!==ax||q.hookTarget.y!==ay||q.hookT>50){this.fail(p);return;}
    const dx=ax-q.cx,dy=ay-q.cy,distance=Math.hypot(dx,dy),buttonUp=!p.input.down('dash');
    if(i===0){if(q.hookT>1&&p.input.pressed('dash'))this.buffered=true;if(buttonUp)this.buttonReleased=true;
      if(q.hookT>=5&&dx>=2&&Math.abs(dx)>=Math.abs(dy)*.35&&q.body.vx>0)this.angled=true;}
    this.sample={distance,t:q.hookT,buttonUp};return;
  }
  const last=this.sample;
  if(q.state!=='normal'||!last||last.distance>=10||last.t>=50||q.body.vy!==-MOVE.hookPop||q.stateT!==0||Math.hypot(q.cx-ax,q.cy-ay)>10){this.fail(p);return;}
  if(i===0){if(!this.buttonReleased||!last.buttonUp||p.input.down('dash')||this.buffered||!this.angled){this.fail(p);return;}
    this.pop1=true;this.mode='ring-released';}else{this.pop2=true;this.mode='hook-flight';}
  this.ticks=0;this.sample=null;
 }
 override update(p:Play):void{
  if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.valid(p)){this.reset();return;}if(p.modal)return;
  const q=p.player,w=TRACK_SNOW_WORDS[p.game.settings.lang];
  if(this.mode==='released'||trackSnowReleased(p.save)){
    if(p.input.pressed('up')&&this.near(p,L.rope,L.band3)){p.input.consume();p.toastMsg(w.done,cream);}return;
  }
  if(this.mode==='idle'||this.mode==='miss'){
    if(this.count>0&&(!owned(p)||supported(p,L.launch)))this.reset('miss');
    if(p.hp!==this.hp&&this.count>0)this.reset('miss');
    if(p.input.pressed('up')&&owned(p)&&this.count===1&&this.near(p,L.retry1,L.band1)){
      p.input.consume();this.mode='band1';this.hp=p.hp;p.toastMsg(w.band1,cream);return;
    }
    if(p.input.pressed('up')&&owned(p)&&this.count===2&&this.near(p,L.retry2,L.band2)){
      p.input.consume();this.mode='band2';this.hp=p.hp;p.toastMsg(w.band2,cream);return;
    }
    if(p.input.pressed('up')&&this.near(p,L.control,L.launch)){
      p.input.consume();if(!owned(p)){p.toastMsg(w.need,cream);return;}this.reset('armed');this.hp=p.hp;p.toastMsg(w.armed,cream);
    }return;
  }
  if(!owned(p)||p.hp!==this.hp||q.inWater){this.reset('miss');return;}
  if(this.mode==='ready'){
    if(!supported(p,L.band3)){this.fail(p);return;}
    if(p.input.pressed('up')&&this.near(p,L.rope,L.band3)){
      p.input.consume();this.mode='released';
      if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(PAMIR_TRACK10_ROOM)&&!trackSnowReleased(p.save)){
        p.save.flags[TRACK_SNOW_KEY]=1;p.autosave();
      }
      p.toastMsg(w.done,cream);
    }return;
  }
  if(this.mode==='armed'){if(!supported(p,L.launch))this.fail(p);return;}
  if(this.mode==='band1'){if(!supported(p,L.band1))this.fail(p);return;}
  if(this.mode==='band2'){if(!supported(p,L.band2))this.fail(p);return;}
  if(this.mode==='first'||this.mode==='second'){this.follow(p,this.mode==='first'?0:1);return;}
  if(q.state!=='normal'){this.fail(p);return;}
  if(this.mode==='bounce'&&!q.onGround&&q.body.vy<0&&q.bottom<this.strikeY-6)this.rise=true;
  if(this.mode==='under'&&q.x>=(L.ceiling[1]+1)*TILE&&!q.onGround&&q.doubleAvail&&q.body.vx>0){this.mode='emerged';p.toastMsg(w.emerged,cream);}
  if(q.onGround&&q.body.vy>=0){
    if(this.mode==='bounce'&&this.rise&&supported(p,L.band1)){this.count=1;this.mode='band1';p.toastMsg(w.band1,cream);}
    else if(this.mode==='hook-flight'&&this.pop1&&this.pop2&&supported(p,L.band2)){this.count=2;this.mode='band2';p.toastMsg(w.band2,cream);}
    else if(this.mode==='double'&&this.tookSecond&&supported(p,L.band3)){this.count=3;this.mode='ready';p.toastMsg(w.ready,cream);}
    else this.fail(p);
    this.ticks=0;return;
  }
  if(++this.ticks>150)this.fail(p);
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!this.valid(p))return;const camX=this.x-x,camY=this.y-y,w=TRACK_SNOW_WORDS[p.game.settings.lang],released=this.released||trackSnowReleased(p.save);
  trackSnowFacetFrame(c,x,y,this.w,this.strikeWitness||released);
  for(let i=0;i<3;i++){const [l,r,f]=bandSpans[i as 0|1|2];trackSnowBandFrame(c,l*TILE-camX,f*TILE-camY,(r-l+1)*TILE,i as 0|1|2,released||this.count>i);}
  const [rx,ry]=L.rope;trackSnowRopeFrame(c,center(rx)-camX,feet(ry)-camY,released);
  if((this.mode==='idle'||this.mode==='miss')&&!released&&this.near(p,L.control,L.launch))prompt(p,center(L.control[0])-camX,feet(L.control[1])-camY-43,w.start);
  if(this.mode==='miss'&&this.count===1&&this.near(p,L.retry1,L.band1))prompt(p,center(L.retry1[0])-camX,feet(L.retry1[1])-camY-43,w.retry);
  if(this.mode==='miss'&&this.count===2&&this.near(p,L.retry2,L.band2))prompt(p,center(L.retry2[0])-camX,feet(L.retry2[1])-camY-43,w.retry);
  if(this.mode==='ready'&&this.near(p,L.rope,L.band3))prompt(p,center(rx)-camX,feet(ry)-camY-54,w.pull);
 }
}
