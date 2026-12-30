import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {LAKE_ECHO as E,LAKE_ECHO_WORDS} from '../../story/expedition-lake-horn';
import {LAKE_HORN_LAYOUT as L,isAuthoredLakeHorn} from '../../world/lake-horn-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

export type LakeEchoPhase='idle'|'outward'|'returning'|'complete';
const floor=(tile:number)=>(tile+1)*TILE;
const source:readonly[number,number]=[(L.horn[0]+1.2)*TILE,floor(L.horn[1])-29];
const mirror:readonly[number,number]=[(L.reflector[0]+.5)*TILE,floor(L.reflector[1])-20];
const dx=mirror[0]-source[0],dy=mirror[1]-source[1],dist=Math.hypot(dx,dy);
const cream='#e9d3a9';
function rect(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
export class LakeHornEcho extends Entity{
  phase:LakeEchoPhase='idle';
  cycle=0;
  travelled=0;
  reflected=false;
  constructor(){super();this.x=(L.horn[0]+.5)*TILE;this.y=floor(L.horn[1]);this.w=16;this.h=16;}
  get paused():boolean{return this.cycle>=E.move;}
  private mounted(p:Play):boolean{
    return isAuthoredLakeHorn(p.def)&&[L.horn,L.reflector].every(([x,y])=>p.map.get(x,y)===T.EMPTY&&
      p.map.get(x,y-1)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID);
  }
  private ray(p:Play,x:number,y:number,tx:number,ty:number):boolean{
    const a=tx-x,b=ty-y,n=Math.max(1,Math.ceil(Math.hypot(a,b)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(x+a*i/n,y+b*i/n,1,1))return false;
    return true;
  }
  private reach(p:Play):boolean{
    const q=p.player,f=L.horn[1]+1;
    return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===f*TILE&&Math.abs(q.cx-this.x)<=21&&
      Math.abs(q.body.vx)<=.72&&p.map.get(Math.floor(q.cx/TILE),f)===T.SOLID&&this.ray(p,q.cx,q.cy,this.x,this.y-12);
  }
  private reset():void{this.phase='idle';this.cycle=this.travelled=0;this.reflected=false;}
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.mounted(p)){this.reset();return;}
    if(p.modal)return;
    this.cycle=(this.cycle+1)%(E.move+E.pause);
    const w=LAKE_ECHO_WORDS[p.game.settings.lang];
    if(this.phase==='outward'||this.phase==='returning'){
      if(!this.paused||!this.ray(p,...source,...mirror)){
        p.toastMsg(this.paused?w.blocked:w.miss,cream);this.phase='idle';this.travelled=0;this.reflected=false;return;
      }
      this.travelled=Math.min(dist,this.travelled+E.speed);
      if(this.travelled===dist){
        if(this.phase==='outward'){this.phase='returning';this.travelled=0;this.reflected=true;}
        else{this.phase='complete';this.travelled=0;p.toastMsg(w.done,cream);}
      }
      return;
    }
    if(!p.input.pressed('up')||!this.reach(p))return;
    p.input.consume();
    if(!this.paused){p.toastMsg(w.spinning,cream);return;}
    if(!this.ray(p,...source,...mirror)){p.toastMsg(w.blocked,cream);return;}
    this.phase='outward';this.travelled=0;this.reflected=false;p.toastMsg(w.launched,cream);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p))return;
    const camX=this.x-x,camY=this.y-y,px=mirror[0]-camX,py=mirror[1]-camY;
    // One local rotating vane. The exact native cycle angle visibly stops
    // on its brass index at 120; unlike remote Wheel cage time this clock
    // belongs to the same physical actor as both pulse legs.
    const angle=this.paused?0:this.cycle*Math.PI/15;
    const arm=(a:number):void=>{
      const ux=Math.cos(a),uy=Math.sin(a);
      for(let i=-12;i<=12;i+=2){
        const xx=px+ux*i,yy=py+uy*i;
        rect(c,'#443a35',xx-2,yy-2,4,4);
        rect(c,this.paused?'#d2b583':'#a77c56',xx-1,yy-1,2,2);
      }
    };
    arm(angle);arm(angle+Math.PI/2);
    rect(c,'#403c3b',px-3,py-3,6,6);
    rect(c,this.paused?'#efe0ab':'#ad8660',px-2,py-2,4,4);
    if(this.phase==='outward'||this.phase==='returning'){
      const returning=this.phase==='returning';
      for(const lag of [0,9,18]){
        const d=this.travelled-lag;
        if(d<0)continue;
        const f=(returning?dist-d:d)/dist,sx=source[0]+dx*f,sy=source[1]+dy*f;
        for(const j of [-3,0,3]){
          const wx=sx-dy/dist*j,wy=sy+dx/dist*j;
          if(!p.map.solidRect(wx,wy,1,1))rect(c,returning?'#9dc7ca':'#f3d49a',wx-camX,wy-camY,2,2);
        }
      }
      if(returning&&this.travelled<12)rect(c,'#e7dfbb',px-5,py-5,10,1);
    }
    if(this.reach(p))prompt(p,x,y-43,LAKE_ECHO_WORDS[p.game.settings.lang].call);
  }
}
