import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {fillKeys} from '../../engine/input';
import {T} from '../../engine/tilemap';
import {LINE_EXPOSURE,LINE_SHADOW_TRACE,LINE_WORDS,lineTraceKnown} from '../../story/expedition-line';
import {DialogModal} from '../../ui/dialog';
import {promptLabel} from '../../ui/labels';
import {LINE_LAYOUT as L} from '../../world/line-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {routeGuidanceMode} from '../route-guidance';
import {prompt} from './items';

type Anchor=readonly [number,number];
type Slit=0|1;
const AMBER='#d8b486';
const CHARCOAL='#544239';

function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}

function clear(p:Play,x:number,y:number):boolean{
  const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
  for(let i=0;i<=n;i++){
    const f=i/n;
    if(p.map.solidRect(q.cx+dx*f,q.cy+dy*f,1,1))return false;
  }
  return true;
}

function standing(p:Play,[x,y]:Anchor):boolean{
  const q=p.player,f=(y+1)*TILE;
  if(q.state!=='normal'||q.bottom!==f||!q.onGround||!q.body.onGround(p.map)||q.inWater||q.wading||
     Math.abs(q.cx-(x+.5)*TILE)>19||p.map.get(x,y)!==T.EMPTY||
     p.map.get(x,y+1)!==T.SOLID)return false;
  for(let i=Math.floor(q.x/TILE);i<=Math.floor((q.x+q.body.w-1)/TILE);i++)
    if(p.map.get(i,y+1)!==T.SOLID)return false;
  return clear(p,(x+.5)*TILE,f-10);
}

export class LineSighting extends Entity {
  slit:Slit|null=null;
  exposure=0;
  traces=0;
  private releasedLight=false;
  private lastTick=-Infinity;

  constructor(){
    super();
    this.w=24;this.h=18;
    this.x=(L.station[0]+.5)*TILE-this.w/2;
    this.y=(L.station[1]+1)*TILE-this.h;
  }

  private clearExposure():void{this.exposure=0;this.lastTick=-Infinity;}

  override update(p:Play):void{
    if(p.modal||p.deathT>0||p.respawnT>0){this.clearExposure();return;}
    const words=LINE_WORDS[p.game.settings.lang];
    if(lineTraceKnown(p.save)){
      this.clearExposure();
      if(p.input.pressed('up')&&standing(p,L.slate)){
        p.input.consume();
        p.modal=new DialogModal([{who:'hero',speakerName:words.name,text:words.under,silent:true}]);
      }
      return;
    }
    if(!standing(p,L.station)){this.clearExposure();return;}
    const light=p.input.down('light');
    if(p.input.pressed('up')){
      p.input.consume();
      this.slit=this.slit===0?1:0;
      this.releasedLight=!light;
      this.clearExposure();
      sound.sfx('clink',.5,this.slit===0?.74:.89);
      return;
    }
    if(!light)this.releasedLight=true;
    const slit=this.slit;
    if(slit===null||!this.releasedLight||!p.has('light')||!light||!p.lighting||p.light<=0||(this.traces&(1<<slit))){
      this.clearExposure();return;
    }
    const [x,y]=L.slits[slit];
    if(!clear(p,(x+.5)*TILE,(y+.5)*TILE)){this.clearExposure();return;}
    if(this.lastTick===p.time)return;
    if(this.lastTick!==p.time-1)this.exposure=0;
    this.lastTick=p.time;
    if(++this.exposure<LINE_EXPOSURE)return;
    this.traces|=1<<slit;
    this.clearExposure();
    if(this.traces!==3){
      p.toastMsg(words.trace,AMBER);
      sound.sfx('step',.45,.65);
      return;
    }
    p.save.flags[LINE_SHADOW_TRACE]=1;
    p.autosave();
    p.toastMsg(words.joined,AMBER);
    sound.sfx('clink',.65,.59);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const frameX=x+this.w/2,frameY=y+this.h,slate=frameX+(L.slate[0]-L.station[0])*TILE;
    const known=lineTraceKnown(p.save),traces=known?3:this.traces,slit=this.slit;
    // Two different profiles meet on one vertical edge; the line is not a route arrow.
    if(traces&1){
      for(const [l,d,w] of [[-10,-13,10],[-8,-12,8],[-6,-11,6],[-5,-10,5]])ink(c,CHARCOAL,slate+l,frameY+d,w,1);
      ink(c,CHARCOAL,slate-1,frameY-9,1,6);
    }
    if(traces&2){
      for(const [l,d,w] of [[0,-15,9],[0,-14,8],[0,-13,5],[0,-12,3]])ink(c,CHARCOAL,slate+l,frameY+d,w,1);
      ink(c,CHARCOAL,slate,frameY-11,1,8);
    }
    if(slit!==null&&!known){
      const camX=this.x-x,camY=this.y-y;
      const [tx,ty]=L.slits[slit],wx=(tx+.5)*TILE,wy=(ty+.5)*TILE;
      const sx=wx-camX,sy=wy-camY;
      // Barycentric dots never cross stone, and do not add to the scene's light emitters.
      if(this.exposure>0&&standing(p,L.station)&&clear(p,wx,wy)){
        const px=p.player.cx-camX,py=p.player.cy-camY,len=Math.hypot(sx-px,sy-py);
        const count=Math.max(1,Math.ceil(len/6));
        for(let i=1;i<count;i++){
          const t=i/count;
          ink(c,'#bd9b70',px+(sx-px)*t,py+(sy-py)*t,1,1);
        }
        ink(c,AMBER,sx-1,sy-1,3,2);
      }
      ink(c,AMBER,frameX+(slit?4:-6),frameY-12,3,1);
    }
    if(p.modal)return;
    const words=LINE_WORDS[p.game.settings.lang];
    if(known){
      if(standing(p,L.slate))prompt(p,slate,frameY-24,words.read);
    }else if(standing(p,L.station)){
      if(slit!==null&&!(traces&(1<<slit))&&p.has('light')&&routeGuidanceMode(p.save.routeGuidance)!=='explore')
        promptLabel(p,frameX,frameY-27,fillKeys(words.hold,p.input),null);
      else prompt(p,frameX,frameY-27,slit===null?words.first:words.other);
    }
  }
}
