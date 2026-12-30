import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {FRAME_WORDS} from '../../story/expedition-frame';
import {FRAME_LAYOUT as L,isAuthoredFrame} from '../../world/frame-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

type View='upper'|'lower';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const cream='#e0cbb0';

export class FrameView extends Entity{
  constructor(){
    super();this.x=center(L.view[0]);this.y=feet(L.view[1]);this.w=16;this.h=16;
  }
  private mounted(p:Play,[x,y]:readonly[number,number]):boolean{
    return isAuthoredFrame(p.def)&&!!p.def.secret&&p.map.get(x,y)===T.EMPTY&&
      p.map.get(x,y-1)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID;
  }
  private reaches(p:Play,part:View):boolean{
    const at=part==='upper'?L.upper:L.view,to=part==='upper'?L.upper:L.signature;
    if(!this.mounted(p,at)||!this.mounted(p,to))return false;
    const [tx,ty]=at,[rx,ry]=to,q=p.player;
    if(q.state!=='normal'||!q.onGround||q.inWater||q.bottom!==feet(ty)||Math.abs(q.cx-center(tx))>20||
      Math.abs(q.body.vx)>.72||p.map.get(Math.floor(q.cx/TILE),ty+1)!==T.SOLID)return false;
    const dx=center(rx)-q.cx,dy=feet(ry)-12-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private view(p:Play):View|undefined{
    return this.reaches(p,'lower')?'lower':this.reaches(p,'upper')?'upper':undefined;
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||p.modal||!p.input.pressed('up'))return;
    const part=this.view(p);if(!part)return;
    p.input.consume();
    const w=FRAME_WORDS[p.game.settings.lang];p.toastMsg(part==='lower'?w.signed:w.empty,cream);
  }
  override render(_c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const part=this.view(p);if(!part)return;
    const camX=this.x-x,camY=this.y-y,at=part==='upper'?L.upper:L.view;
    prompt(p,center(at[0])-camX,feet(at[1])-camY-48,FRAME_WORDS[p.game.settings.lang][part]);
  }
}
