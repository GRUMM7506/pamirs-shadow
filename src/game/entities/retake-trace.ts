import {MOVE,TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {RETAKE_CUE as C,RETAKE_WORDS} from '../../story/expedition-retake';
import {RETAKE_LAYOUT as L,isAuthoredRetake} from '../../world/retake-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const cream='#e7d3b4';
const middle=center(L.trace[0]),floor=feet(L.trace[1]);
const range=30,cross=12;
function rect(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
export class RetakeTrace extends Entity{
  cycle=0;
  solved=false;
  private previousX:number|undefined;
  private previousGhost:number|undefined;
  private crossing=false;
  private intersected=false;
  constructor(){super();this.x=middle;this.y=floor;this.w=16;this.h=16;}
  get returning():boolean{return this.cycle>=C.backStart&&this.cycle<=C.backEnd;}
  get ghostX():number|null{
    if(this.cycle>=C.outStart&&this.cycle<=C.outEnd)return middle+range-2*range*(this.cycle-C.outStart)/(C.outEnd-C.outStart);
    if(this.returning)return middle-range+2*range*(this.cycle-C.backStart)/(C.backEnd-C.backStart);
    return null;
  }
  private mounted(p:Play):boolean{
    const [l,r,y]=L.gap,[vx,vy]=L.view,ty=L.trace[1],m=p.map;
    return isAuthoredRetake(p.def)&&!!p.def.secret&&m.get(l-1,ty+1)===T.SOLID&&m.get(r+1,ty+1)===T.SOLID&&
      Array.from({length:r-l+1},(_,i)=>l+i).every(x=>m.get(x,ty)===T.EMPTY&&m.get(x,ty-1)===T.EMPTY&&
        (m.get(x,y)===T.ONEWAY||m.get(x,y)===T.SOLID))&&m.get(vx,vy)===T.EMPTY&&m.get(vx,vy-1)===T.EMPTY&&m.get(vx,vy+1)===T.SOLID;
  }
  private ray(p:Play,x:number,y:number):boolean{
    const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private local(p:Play):boolean{
    const [x,y]=L.view,q=p.player;
    return this.solved&&Math.abs(q.cx-center(x))<=60&&Math.abs(q.bottom-feet(y))<24&&this.ray(p,center(x),feet(y)-16);
  }
  private watches(p:Play):boolean{
    const q=p.player,tx=Math.floor(q.cx/TILE);
    return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===floor&&Math.abs(q.body.vx)<.72&&
      Math.abs(q.cx-middle)<=82&&p.map.get(tx,L.trace[1]+1)===T.SOLID&&this.ray(p,middle,floor-24);
  }
  private reaches(p:Play):boolean{
    const [x,y]=L.view,q=p.player;
    return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===feet(y)&&Math.abs(q.cx-center(x))<=20&&Math.abs(q.body.vx)<.72&&
      p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&this.ray(p,center(x),feet(y)-16);
  }
  private resetDash():void{this.crossing=false;this.intersected=false;this.previousX=undefined;this.previousGhost=undefined;}
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.mounted(p)){this.cycle=0;this.solved=false;this.resetDash();return;}
    if(p.modal)return;
    this.cycle=(this.cycle+1)%C.period;
    const q=p.player,ghost=this.ghostX,words=RETAKE_WORDS[p.game.settings.lang];
    // A genuine physical leftbound dash must begin to the right of the
    // centre zone and finish beyond the left side without breaking state.
    // The relative positions must actually exchange during its return.
    if(!this.solved&&this.returning&&ghost!==null&&Array.isArray(p.save.abilities)&&p.save.abilities.includes('dash')&&
      q.state==='dash'&&!q.dashUp&&q.dashDir===-1&&q.body.vx<=-MOVE.dashSpeed+.01&&
      Math.abs(q.bottom-floor)<=12&&!q.inWater&&this.ray(p,ghost,floor-24)){
      if(!this.crossing&&q.cx>=middle+cross&&q.cx<=middle+60){this.crossing=true;this.intersected=false;}
      if(this.crossing&&this.previousX!==undefined&&this.previousGhost!==undefined){
        if(this.previousX-q.cx<1||this.previousX-q.cx>MOVE.dashSpeed+1){this.crossing=false;this.intersected=false;}
        else if(this.previousX>=this.previousGhost&&q.cx<=ghost)this.intersected=true;
      }
      if(this.crossing&&this.intersected&&q.cx<=middle-cross){this.solved=true;p.toastMsg(words.ready,cream);this.resetDash();}
      else{this.previousX=q.cx;this.previousGhost=ghost;}
    }else this.resetDash();
    if(p.input.pressed('up')&&this.reaches(p)){
      p.input.consume();p.toastMsg(this.local(p)?words.signed:words.closed,cream);
    }else if(p.input.pressed('up')&&this.watches(p)){
      p.input.consume();p.toastMsg(this.solved?words.ready:words.need,cream);
    }
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p))return;
    const cx=this.x-x,cy=this.y-y,ghost=this.ghostX;
    if(!this.solved&&ghost!==null){
      const gx=ghost-cx,gy=floor-cy-24,d=this.returning?1:-1;
      // A low, recognizable performer silhouette, not an entity or enemy.
      // Direction readable from the pointed shoe and two trailing strokes.
      rect(c,'#6d586e',gx-4,gy-4,8,6);rect(c,'#ac93a9',gx-2,gy-6,5,5);
      rect(c,'#9f829d',gx-4,gy+2,7,8);rect(c,'#bca3b2',gx+d*3-1,gy+4,4,2);
      rect(c,'#8e778e',gx-3,gy+10,3,5);rect(c,'#c1a9b7',gx+d*2-2,gy+13,5,2);
      rect(c,'#a1879e',gx-d*10,gy+6,5,1);rect(c,'#755f78',gx-d*15,gy+10,4,1);
    }
    if(this.local(p)){
      const u=center(L.view[0])-cx,v=feet(L.view[1])-cy;
      // Theatre's recognizable three cuts on the old signature panel.
      rect(c,'#c5a992',u-6,v-25,12,3);rect(c,'#957c87',u-3,v-22,7,7);
      rect(c,'#b699a5',u-8,v-15,16,2);rect(c,'#92778a',u-4,v-13,9,5);
      for(let i=0;i<3;i++){rect(c,'#d1baa2',u-9+i*7,v-6,4,1);rect(c,'#d1baa2',u-7+i*7,v-8,1,2);}
    }
    if(this.reaches(p))prompt(p,center(L.view[0])-cx,feet(L.view[1])-cy-43,RETAKE_WORDS[p.game.settings.lang].read);
    else if(this.watches(p))prompt(p,p.player.cx-cx,floor-cy-43,RETAKE_WORDS[p.game.settings.lang].watch);
  }
}
