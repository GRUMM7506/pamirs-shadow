import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {drawText} from '../../gfx/font';
import {errandProof,errandState} from '../../story/expedition-errand-state';
import {WATERLINE as Q,WATERLINE_WORDS as W} from '../../story/expedition-waterline';
import {promptLabel} from '../../ui/labels';
import {WATERLINE_LAYOUT as L} from '../../world/waterline-mark';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

export type WaterlinePart='west'|'east'|'post';
const TOLERANCE=2,LIFT=.55,LIMIT=L.rise+15;
const PEARL='#d9e2cf',BLUE='#9ed3cf';

/** Дощечка поднимается, пока держат «вверх», и остаётся только точно на старой полосе. */
export class WaterlineMark extends Entity{
  /** Высота зарубки над полом. */
  lift=0;
  private holding=false;

  constructor(tx:number,ty:number,readonly part:WaterlinePart){
    super();
    this.x=tx*TILE;this.y=ty*TILE;this.z=-1;
  }

  private near(p:Play):boolean{
    const q=p.player,tx=this.x/TILE,ty=this.y/TILE;
    return q.state==='normal'&&q.onGround&&!q.inWater&&!q.wading&&q.bottom===this.y+TILE&&Math.abs(q.cx-this.cx)<=18&&
      p.map.get(tx,ty)===T.EMPTY&&p.map.get(tx,ty+1)===T.SOLID;
  }
  private marked(p:Play):boolean{return this.part!=='post'&&(errandState(p.save,Q.quest)===1||errandState(p.save,Q.quest)===2)&&errandProof(p.save,Q[this.part]);}

  override update(p:Play):void{
    const state=errandState(p.save,Q.quest);
    if(this.part==='post'){
      if(state!==2||p.modal||!p.input.pressed('up')||!this.near(p))return;
      p.input.consume();p.toastMsg(W.post(),PEARL);
      return;
    }
    if(this.marked(p)){this.lift=L.rise;this.holding=false;return;}
    if(state!==1||p.modal||p.deathT>0||p.respawnT>0||!this.near(p)){
      this.holding=false;this.lift=Math.max(0,this.lift-2);return;
    }
    // После промаха не нужно ждать пола: ниже полосы дощечку можно подхватить снова.
    if(!this.holding&&p.input.pressed('up')&&this.lift<L.rise-TOLERANCE)this.holding=true;
    if(!this.holding){this.lift=Math.max(0,this.lift-2);return;}
    if(p.input.down('up')&&this.lift<LIMIT){
      this.lift=Math.min(LIMIT,this.lift+LIFT);
      if(Math.floor(this.lift/6)>Math.floor((this.lift-LIFT)/6))sound.sfx('step',1.5,.18);
      return;
    }
    this.holding=false;
    const off=this.lift-L.rise;
    if(Math.abs(off)>TOLERANCE){
      sound.sfx('clink',.55,.3);p.toastMsg(off<0?W.low():W.high(),PEARL);
      return;
    }
    this.lift=L.rise;
    p.save.flags[Q[this.part]]=1;
    p.autosave();
    sound.sfx('chest');
    p.ring(this.cx,this.y+TILE-L.rise,20,BLUE,14);
    p.toastMsg(errandProof(p.save,Q.west)&&errandProof(p.save,Q.east)?W.both():W.first(this.part),BLUE);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const cx=Math.round(x+this.w/2),floor=Math.round(y+TILE),state=errandState(p.save,Q.quest);
    const r=(col:string,dx:number,dy:number,w:number,h:number)=>{c.fillStyle=col;c.fillRect(cx+dx,floor+dy,w,h);};
    if(this.part==='post'){
      r('#2a2733',-6,-46,12,46);r('#695447',-5,-45,10,45);r('#8b705a',-5,-45,2,45);r('#4b3b39',2,-45,3,45);
      r('#b0a58c',-7,-47,14,3);
      for(const h of [8,24])r('#3d3338',-5,-h,10,1);
      if(state!==2)return;
      r(BLUE,-9,-14,18,2);r('#33474c',-9,-12,18,1);
      r('#e8d9b0',-13,-42,26,9);r('#6b4c41',-13,-34,26,1);
      r('#60484a',-10,-39,20,1);r('#60484a',-10,-37,15,1);r(PEARL,-9,-32,18,2);
      if(!p.modal&&this.near(p))prompt(p,cx,floor-60,W.read());
      return;
    }
    const marked=this.marked(p);
    if(!marked&&state!==1)return;
    const top=-Math.round(this.lift);
    // Рейка стоит на полу, зарубка — светлая выемка на подвижной дощечке.
    r('#33291f',-2,-L.rise-12,4,L.rise+12);r('#8a6c4e',-1,-L.rise-12,2,L.rise+12);
    r('#4b3528',-8,top-4,16,9);r('#c19a6c',-7,top-3,14,7);
    r(marked?BLUE:PEARL,-7,top,14,1);r('#4b3528',5,top-1,2,3);
    if(marked||p.modal||!this.near(p))return;
    if(this.holding)drawText(c,W.release(),cx,floor-L.rise-34,{align:'center',color:PEARL});
    else promptLabel(p,cx,floor-L.rise-26,W.hold(),null);
  }
}
