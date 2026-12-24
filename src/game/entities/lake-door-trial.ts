import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {lakeDoorHandleFrame,lakeDoorCordFrame,lakeHomeHookFrame,lakeDoorShutterFrame,lakeDoorBedroomFrame} from '../../gfx/lake-door-trial';
import {lakeDoorHookAllowed,lakeDoorHookMounted,lakeDoorRoomOpened,LAKE_DOOR_ROOM_PROOF} from '../../story/expedition-lake-door-route';
import {LAKE_DOOR_OPEN_TICKS,LAKE_DOOR_WORDS} from '../../story/expedition-lake-door';
import {LAKE_DOOR_LAYOUT as L,isAuthoredLakeDoor} from '../../world/lake-door';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

type Pos=readonly[number,number];
export type LakeDoorPhase='idle'|'inspected'|'opening'|'opened';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const cream='#d8e2d2';
function mount(p:Play,[x,y]:Pos):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
function ray(p:Play,x:number,y:number):boolean{
  const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
  for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
  return true;
}
function reaches(p:Play,[x,y]:Pos):boolean{
  const q=p.player;
  return !p.modal&&mount(p,[x,y])&&q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===feet(y)&&
    Math.abs(q.cx-center(x))<=20&&Math.abs(q.body.vx)<=.72&&
    p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&ray(p,center(x),feet(y)-16);
}
export class LakeDoorHook extends Entity{
  constructor(){super();this.x=center(L.hook[0]);this.y=feet(L.hook[1]);}
  opened(p:Play):boolean{return lakeDoorRoomOpened(p.save);}
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!p.input.pressed('up')||!lakeDoorHookMounted(p.def)||!reaches(p,L.hook))return;
    p.input.consume();
    const words=LAKE_DOOR_WORDS[p.game.settings.lang];
    if(this.opened(p)){p.toastMsg(words.hookOpen,cream);return;}
    if(!lakeDoorHookAllowed(p.save)){p.toastMsg(words.hookNeed,cream);return;}
    // This is the independent, witnessed atlas action. Old kitchen or
    // rubbing receipts alone never reconstruct it; no other key changes.
    p.save.flags[LAKE_DOOR_ROOM_PROOF]=1;p.autosave();p.toastMsg(words.hookDone,cream);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!lakeDoorHookMounted(p.def)||!mount(p,L.hook))return;
    const opened=this.opened(p);
    lakeHomeHookFrame(c,x,y,opened);
    if(!opened&&reaches(p,L.hook))prompt(p,x,y-53,LAKE_DOOR_WORDS[p.game.settings.lang].hook);
  }
}
export function lakeDoorTrialMounted(p:Play):boolean{
  if(!isAuthoredLakeDoor(p.def)||!mount(p,L.handle)||!mount(p,L.cord)||!mount(p,L.bedroom)||
    p.map.raw(...L.reflection)!==T.WATER)return false;
  const [x,t,b]=L.shutter;
  for(let y=t;y<=b;y++)if(p.map.raw(x,y)!==T.EMPTY)return false;
  return p.map.raw(x,b+1)===T.SOLID;
}
export class LakeDoorTrial extends Entity{
  private mode:LakeDoorPhase='idle';
  private raised=0;
  readonly solid:Solid;
  get phase():LakeDoorPhase{return this.mode;}
  get progress():number{return this.raised/LAKE_DOOR_OPEN_TICKS;}
  constructor(p:Play){
    super();this.x=center(L.cord[0]);this.y=feet(L.cord[1]);
    const [x,top,bottom]=L.shutter;
    this.solid={x:x*TILE,y:top*TILE,w:TILE,h:(bottom-top+1)*TILE,active:true,oneWay:false,dx:0,dy:0};
    p.map.solids.push(this.solid);
  }
  private mounted(p:Play):boolean{return lakeDoorTrialMounted(p)&&p.map.solids.includes(this.solid);}
  private reset():void{
    this.mode='idle';this.raised=0;
    this.solid.active=true;this.solid.h=(L.shutter[2]-L.shutter[1]+1)*TILE;
  }
  nameVisible(p:Play):boolean{return this.mode==='opened'&&this.mounted(p)&&reaches(p,L.bedroom);}
  override update(p:Play):void{
    if(!this.mounted(p)){this.reset();this.solid.active=false;return;}
    if(p.hp<=0||p.deathT>0||p.respawnT>0){this.reset();return;}
    if(p.modal)return;
    const words=LAKE_DOOR_WORDS[p.game.settings.lang];
    if(this.mode==='opening'){
      this.raised=Math.min(LAKE_DOOR_OPEN_TICKS,this.raised+1);
      this.solid.h=Math.round((L.shutter[2]-L.shutter[1]+1)*TILE*(1-this.progress));
      this.solid.active=this.solid.h>0;
      if(this.raised===LAKE_DOOR_OPEN_TICKS){this.mode='opened';p.toastMsg(words.opened,cream);}
      return;
    }
    if(!p.input.pressed('up'))return;
    if(reaches(p,L.handle)){
      p.input.consume();if(this.mode==='idle')this.mode='inspected';p.toastMsg(words.seen,cream);return;
    }
    if(reaches(p,L.cord)){
      p.input.consume();
      if(this.mode==='idle'){p.toastMsg(words.cordNeed,cream);return;}
      if(this.mode==='inspected'){this.mode='opening';p.toastMsg(words.opening,cream);return;}
      p.toastMsg(words.opened,cream);return;
    }
    if(this.nameVisible(p)){p.input.consume();p.toastMsg(words.memory,cream);}
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p))return;
    const camX=this.x-x,camY=this.y-y,words=LAKE_DOOR_WORDS[p.game.settings.lang];
    const [hx,hy]=L.handle,[rx,ry]=L.reflection,[sx,st,sb]=L.shutter,[bx,by]=L.bedroom;
    lakeDoorHandleFrame(c,center(hx)-camX,center(hy)-camY,center(rx)-camX,center(ry)-camY,this.phase);
    lakeDoorCordFrame(c,x,y,this.phase);
    lakeDoorShutterFrame(c,sx*TILE-camX,st*TILE-camY,(sb-st+1)*TILE,this.progress);
    // The recognizable private room is revealed only after the genuine
    // opening and a local upper-landing approach, not in adjacent art.
    const q=p.player,revealed=this.mode==='opened'&&q.cx>=36*TILE&&q.bottom<=feet(by)+1&&
      ray(p,center(bx),feet(by)-16);
    lakeDoorBedroomFrame(c,(sx+1)*TILE-camX,feet(by)-camY,revealed);
    if(reaches(p,L.handle))prompt(p,center(hx)-camX,feet(hy)-camY-40,words.handle);
    else if(reaches(p,L.cord)&&this.mode!=='opening')prompt(p,x,y-51,words.cord);
    else if(this.nameVisible(p))prompt(p,center(bx)-camX,feet(by)-camY-47,words.read);
  }
}
