import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {HORN_CALLED,HORN_SIGNAL as S,HORN_WORDS,hornCalled} from '../../story/expedition-horn';
import {HORN_LAYOUT as H,isAuthoredHorn} from '../../world/horn-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {drawSheep,WOOL} from './flock';
import {prompt} from './items';

export type HornPart='upper'|'lower';
type Phase='idle'|'calling'|'moving';
const cream='#e5d0a7';
const center=(x:number)=>(x+.5)*TILE;
const origin=center(H.lamb[0]),destination=center((H.pen[0]+H.pen[1])/2),lambFloor=H.pen[2]*TILE;
function rect(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}

export class HornCall extends Entity{
  phase:Phase='idle';
  age=0;
  lambX=origin;
  span=0;
  arrived=false;
  constructor(readonly part:HornPart){
    super();
    const [x,y]=part==='upper'?H.upperCall:H.lowerCall;
    this.x=center(x);this.y=(y+1)*TILE;this.w=16;this.h=14;
  }
  private mounted(p:Play):boolean{
    const [tx,ty]=this.part==='upper'?H.upperCall:H.lowerCall;
    if(!isAuthoredHorn(p.def)||p.map.get(tx,ty)!==T.EMPTY||p.map.get(tx,ty-1)!==T.EMPTY||p.map.get(tx,ty+1)!==T.SOLID)return false;
    if(this.part==='lower'){
      for(let x=H.lowerCall[0];x<=H.pen[1];x++)if(p.map.get(x,H.pen[2]-1)!==T.EMPTY||p.map.get(x,H.pen[2])!==T.SOLID)return false;
    }
    return true;
  }
  private ray(p:Play,x:number,y:number,tx:number,ty:number,max=Infinity):number{
    const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy),end=Math.min(max,d);
    if(d===0)return 0;
    for(let i=2;i<=end;i+=2)if(p.map.solidRect(x+dx*i/d,y+dy*i/d,1,1))return i-2;
    if(p.map.solidRect(x+dx*end/d,y+dy*end/d,1,1))return Math.max(0,end-2);
    return end;
  }
  private reach(p:Play):boolean{
    const q=p.player;
    if(q.state!=='normal'||!q.onGround||q.inWater||q.bottom!==this.y||
      Math.abs(q.cx-this.x)>21||Math.abs(q.body.vx)>.72)return false;
    return this.ray(p,q.cx,q.cy,this.x,this.y-10)>=Math.hypot(this.x-q.cx,this.y-10-q.cy);
  }
  private get mouth():readonly[number,number]{return [this.x+(this.part==='upper'?-9:9),this.y-12];}
  private signal(p:Play):readonly[number,boolean]{
    const [x,y]=this.mouth,d=Math.hypot(origin-x,lambFloor-9-y);
    const span=this.ray(p,x,y,origin,lambFloor-9,this.part==='upper'?S.upperRange:S.lowerRange);
    return [span,this.part==='lower'&&span>=d];
  }
  private reset():void{
    this.phase='idle';this.age=0;this.span=0;this.arrived=false;this.lambX=origin;
  }
  override update(p:Play):void{
    if(!this.mounted(p)){this.reset();return;}
    if(p.hp<=0||p.deathT>0||p.respawnT>0){this.reset();return;}
    if(p.modal)return;
    const words=HORN_WORDS[p.game.settings.lang];
    if(this.part==='lower'&&hornCalled(p.save)){
      this.phase='idle';this.lambX=destination;
      if(p.input.pressed('up')&&this.reach(p)){p.input.consume();p.toastMsg(words.note,cream);}
      return;
    }
    if(this.phase==='moving'){
      // A damaged/corrupted floor must never award the destination.
      const next=Math.min(destination,this.lambX+S.lambSpeed);
      if(p.map.solidRect(next-6,lambFloor-12,12,12)){this.reset();return;}
      this.lambX=next;
      if(this.lambX===destination){
        this.phase='idle';p.save.flags[HORN_CALLED]=1;p.autosave();
        sound.sfx('bleat',.92,.4);p.toastMsg(words.done,cream);
      }
      return;
    }
    if(this.phase==='calling'){
      const [span,success]=this.signal(p);
      this.span=Math.min(this.span,span);this.age++;
      if(this.arrived&&!success){this.arrived=false;p.toastMsg(words.blocked,cream);}
      if(this.age*S.speed>=this.span+S.fade){
        if(this.arrived){this.phase='moving';this.age=0;sound.sfx('bleat',1.15,.55);}
        else this.reset();
      }
      return;
    }
    if(!p.input.pressed('up')||!this.reach(p))return;
    p.input.consume();this.phase='calling';this.age=0;
    [this.span,this.arrived]=this.signal(p);
    sound.sfx('whistle',this.part==='upper'?.44:.38,.65);
    p.toastMsg(this.part==='upper'?words.high:this.arrived?words.low:words.blocked,cream);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p))return;
    const dir=this.part==='upper'?-1:1;
    rect(c,'#564136',x-9,y-5,18,4);rect(c,'#927659',x-8,y-1,3,2);rect(c,'#927659',x+5,y-1,3,2);
    // Curving horn with a dark lip and hammered copper body, open mouth
    // faces the intended sound path rather than a decorative arrow.
    const mark=(col:string,dx:number,dy:number,w:number,h:number)=>rect(c,col,x+(dir>0?dx:-dx-w),y+dy,w,h);
    mark('#473737',-8,-13,7,4);mark('#473737',-3,-11,9,6);mark('#473737',5,-15,5,8);
    mark('#a8794e',-7,-12,6,2);mark('#bb8656',-2,-10,8,4);mark('#d2a067',5,-14,4,6);
    mark('#7b5449',8,-15,2,8);mark('#e4bc83',-1,-10,7,1);
    const camX=this.x-x,camY=this.y-y;
    if(this.phase==='calling'&&this.span>0){
      const [mx,my]=this.mouth,dx=origin-mx,dy=lambFloor-9-my,d=Math.hypot(dx,dy),ux=dx/d,uy=dy/d;
      for(const lag of [0,11,22]){
        const at=this.age*S.speed-lag;
        if(at<0||at>this.span)continue;
        for(const j of [-4,0,4]){
          const wx=mx+ux*at-uy*j,wy=my+uy*at+ux*j;
          if(!p.map.solidRect(wx,wy,2,2))rect(c,lag===0?'#ead5a6':'#b69d78',wx-camX,wy-camY,2,2);
        }
      }
    }
    if(this.part==='lower'){
      const pos=hornCalled(p.save)?destination:this.lambX;
      drawSheep(c,pos-camX,lambFloor-camY,1,this.t,{k:.65,walk:this.phase==='moving',look:WOOL,head:this.phase==='calling'?-1:0});
    }
    if(this.phase==='idle'&&this.reach(p))prompt(p,x,y-23,this.part==='lower'&&hornCalled(p.save)?HORN_WORDS[p.game.settings.lang].inspect:HORN_WORDS[p.game.settings.lang].call);
  }
}
