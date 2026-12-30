import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {CHALK_CUE as C,CHALK_WORDS} from '../../story/expedition-chalk';
import {CHALK_LAYOUT as L,isAuthoredChalk} from '../../world/chalk-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

type Station='observer'|'noisy'|'silent'|'contour';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const cream='#e7d3b4';
function rect(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
export class ChalkEcho extends Entity{
  cycle=0;
  watching=false;
  quietTicks=0;
  observed=false;
  solved=false;
  constructor(){super();this.x=center(L.observer[0]);this.y=feet(L.observer[1]);this.w=16;this.h=16;}
  get firstPulse():boolean{return this.cycle>=C.first&&this.cycle<=C.firstEnd;}
  get secondPulse():boolean{return this.cycle>=C.second&&this.cycle<=C.secondEnd;}
  private mounted(p:Play,s:Station):boolean{
    const [x,y]=L[s];
    return isAuthoredChalk(p.def)&&!!p.def.secret&&p.map.get(x,y)===T.EMPTY&&p.map.get(x,y-1)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID;
  }
  private ray(p:Play,x:number,y:number):boolean{
    const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private ground(p:Play,s:Station,radius=14):boolean{
    const q=p.player,[x,y]=L[s];
    return this.mounted(p,s)&&q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===feet(y)&&
      Math.abs(q.cx-center(x))<=radius&&Math.abs(q.body.vx)<=.5&&p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID;
  }
  private reaches(p:Play,s:Station):boolean{
    const [x,y]=L[s];
    return this.ground(p,s,s==='observer'?16:14)&&this.ray(p,center(x),feet(y)-10);
  }
  private watchingBoth(p:Play):boolean{
    return this.reaches(p,'observer')&&!p.input.down('left')&&!p.input.down('right')&&!p.input.down('jump')&&
      !p.input.down('dash')&&!p.input.down('attack')&&this.ray(p,center(L.noisy[0]),feet(L.noisy[1])-3)&&
      this.ray(p,center(L.silent[0]),feet(L.silent[1])-3);
  }
  private resetObservation():void{this.watching=false;this.quietTicks=0;this.observed=false;}
  private reset():void{this.cycle=0;this.resetObservation();this.solved=false;}
  private localContour(p:Play):boolean{
    const [x,y]=L.contour;
    return this.solved&&this.mounted(p,'contour')&&Math.abs(p.player.cx-center(x))<=66&&
      Math.abs(p.player.bottom-feet(y))<20&&this.ray(p,center(x),feet(y)-16);
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!(['observer','noisy','silent','contour'] as const).every(s=>this.mounted(p,s))){
      this.reset();return;
    }
    if(p.modal)return;
    this.cycle=(this.cycle+1)%C.period;
    const w=CHALK_WORDS[p.game.settings.lang];
    if(!this.observed){
      if(this.cycle<C.first||this.cycle>C.second||!this.watchingBoth(p)){
        this.watching=false;this.quietTicks=0;
      }else{
        if(this.firstPulse&&!this.watching){this.watching=true;this.quietTicks=0;}
        if(this.watching)this.quietTicks++;
        if(this.watching&&this.cycle===C.second&&this.quietTicks>=C.quietMin){
          this.observed=true;this.watching=false;p.toastMsg(w.ready,cream);
        }
      }
    }
    if(!p.input.pressed('up'))return;
    if(this.reaches(p,'observer')){
      p.input.consume();p.toastMsg(this.observed?w.ready:w.wait,cream);return;
    }
    if(this.reaches(p,'contour')&&this.localContour(p)){
      p.input.consume();p.toastMsg(w.contour,cream);return;
    }
    const part=this.reaches(p,'noisy')?'noisy':this.reaches(p,'silent')?'silent':null;
    if(!part)return;
    p.input.consume();
    if(!this.observed){p.toastMsg(w.need,cream);return;}
    if(part==='noisy'){this.resetObservation();this.solved=false;p.toastMsg(w.noisy,cream);}
    else{this.solved=true;p.toastMsg(w.silent,cream);}
  }
  private footprints(c:CanvasRenderingContext2D,x:number,y:number,repeat:boolean):void{
    // A pair of stable chalk heel/toe silhouettes. Both candidates get
    // identical marks for the first step; only one physically repeats it
    // later. The second is shifted slightly, not distinguished by color.
    const off=repeat?5:0;
    for(const [dx,dy] of [[-5,-6],[3,-3]] as const){
      rect(c,'#514d54',x+dx+off-1,y+dy-1,7,4);
      rect(c,'#e6d7bd',x+dx+off,y+dy,4,2);
      rect(c,'#d3c3ad',x+dx+off+3,y+dy+1,2,2);
    }
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!(['observer','noisy','silent','contour'] as const).every(s=>this.mounted(p,s)))return;
    const camX=this.x-x,camY=this.y-y;
    const pos=(s:Station):readonly[number,number]=>[center(L[s][0])-camX,feet(L[s][1])-camY];
    const [nx,ny]=pos('noisy'),[sx,sy]=pos('silent');
    if(this.firstPulse){this.footprints(c,nx,ny,false);this.footprints(c,sx,sy,false);}
    if(this.secondPulse)this.footprints(c,nx,ny,true);
    if(this.localContour(p)){
      const [u,v]=pos('contour');
      // Old small stage silhouette appears on the actual nearby blank
      // plaque, not on a connected-room preview. Grounded base and frame
      // posts echo the theatre; no door, chest, or story receipt is drawn.
      rect(c,'#baa789',u-10,v-28,20,1);
      rect(c,'#baa789',u-10,v-28,1,15);rect(c,'#baa789',u+9,v-28,1,15);
      rect(c,'#cdbda2',u-10,v-14,20,1);
      rect(c,'#cdbda2',u-12,v-10,24,2);rect(c,'#a69683',u-9,v-8,18,2);
      rect(c,'#a69683',u-8,v-6,2,2);rect(c,'#a69683',u+6,v-6,2,2);
    }
    const w=CHALK_WORDS[p.game.settings.lang];
    const st=this.reaches(p,'observer')?'observer':this.reaches(p,'noisy')?'noisy':this.reaches(p,'silent')?'silent':
      this.localContour(p)&&this.reaches(p,'contour')?'contour':null;
    if(st){const [ax,ay]=pos(st);prompt(p,ax,ay-42,st==='observer'?w.observe:st==='contour'?w.read:w.choose);}
  }
}
