import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {lakeChimeStationFrame,lakeChimePulse,lakeChimeIndicator,lakeChimeReflection,type LakeChimePhase} from '../../gfx/lake-chime-trial';
import {CHIME_SPEED,CHIME_WORDS} from '../../story/expedition-lake-chime';
import {LAKE_CHIME_LAYOUT as L,isAuthoredLakeChime} from '../../world/lake-chime-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Pos=readonly[number,number];
type Tune=0|1|2;
type Leg='outbound'|'return'|'arrived'|'lost';
type Pulse={source:Pos;target:Pos;position:Pos;progress:number;length:number;leg:Leg;mirror:Pos;aimed:boolean;reflected:boolean};
const mounts=[L.pipeA,L.pipeB] as const;
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const pivot=([x,y]:Pos):Pos=>[center(x),feet(y)-31];
const receiver:Pos=[center(L.receiver[0]),feet(L.receiver[1])-52];
const mirrors:readonly[Pos,Pos]=[[center(L.reflect2[0]),center(L.reflect2[1])],[center(L.reflect[0]),center(L.reflect[1])]];
const facing=[-1,1] as const,correct=[2,0] as const;
const step=Math.PI/5,cream='#e6d3af';
function dist(a:Pos,b:Pos):number{return Math.hypot(b[0]-a[0],b[1]-a[1]);}
function offset(i:0|1):number{
  const a=pivot(mounts[i]),b=mirrors[i];
  return Math.atan2(b[1]-a[1],Math.abs(b[0]-a[0]))-(correct[i]-1)*step;
}
function mount(p:Play,[x,y]:Pos):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
export function lakeChimeMounted(p:Play):boolean{
  return isAuthoredLakeChime(p.def)&&[...mounts,L.receiver].every(a=>mount(p,a))&&
    [L.reflect,L.reflect2].every(([x,y])=>p.map.raw(x,y)===T.WATER)&&
    mirrors.every(([x,y])=>!p.map.solidRect(x,y,1,1));
}
export class LakeChimeTrial extends Entity{
  private tunes:[Tune,Tune]=[1,1];
  private mode:LakeChimePhase='idle';
  private waves:Pulse[]=[];
  get settings():readonly[Tune,Tune]{return [...this.tunes];}
  get phase():LakeChimePhase{return this.mode;}
  get arrived():readonly boolean[]{return this.waves.map(w=>w.leg==='arrived');}
  get reflected():readonly boolean[]{return this.waves.map(w=>w.reflected);}
  get pulsePositions():readonly Pos[]{return this.waves.map(w=>[...w.position]);}
  constructor(){super();this.x=center(L.receiver[0]);this.y=feet(L.receiver[1]);}
  private ray(p:Play,a:Pos,b:Pos):boolean{
    const n=Math.max(1,Math.ceil(dist(a,b)));
    for(let i=1;i<=n;i++){
      const x=a[0]+(b[0]-a[0])*i/n,y=a[1]+(b[1]-a[1])*i/n;
      if(p.map.solidRect(x,y,1,1)||p.map.get(Math.floor(x/TILE),Math.floor(y/TILE))===T.ONEWAY&&y%TILE<8)return false;
    }
    return true;
  }
  private near(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    return mount(p,[x,y])&&q.onGround&&q.state==='normal'&&!q.inWater&&q.bottom===feet(y)&&
      Math.abs(q.cx-center(x))<=20&&Math.abs(q.body.vx)<=.72&&
      p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&this.ray(p,[q.cx,q.cy],[center(x),feet(y)-16]);
  }
  private reset():void{this.tunes=[1,1];this.mode='idle';this.waves=[];}
  private outgoing(i:0|1):Pulse{
    const origin=pivot(mounts[i]),angle=(this.tunes[i]-1)*step+offset(i),dx=facing[i]*Math.cos(angle),dy=Math.sin(angle),mirror=mirrors[i];
    const source:Pos=[origin[0]+22*dx,origin[1]+22*dy];
    const aim=(mirror[0]-source[0])*dx+(mirror[1]-source[1])*dy;
    const cross=Math.abs((mirror[0]-source[0])*dy-(mirror[1]-source[1])*dx);
    const aimed=aim>0&&cross<2;
    const target:Pos=aimed?mirror:[source[0]+600*dx,source[1]+600*dy];
    return {source,target,position:source,progress:0,length:dist(source,target),leg:'outbound',mirror,aimed,reflected:false};
  }
  private advance(p:Play,w:Pulse):void{
    if(w.leg!=='outbound'&&w.leg!=='return')return;
    const travelled=Math.min(w.length,w.progress+CHIME_SPEED),f=travelled/Math.max(1,w.length);
    const pos:Pos=[w.source[0]+(w.target[0]-w.source[0])*f,w.source[1]+(w.target[1]-w.source[1])*f];
    if(!this.ray(p,w.position,pos)){w.leg='lost';return;}
    w.position=pos;w.progress=travelled;
    if(travelled!==w.length)return;
    if(w.leg==='return'){w.leg='arrived';return;}
    if(!w.aimed||dist(w.position,w.mirror)>.01){w.leg='lost';return;}
    w.reflected=true;w.leg='return';w.source=w.mirror;w.target=receiver;w.length=dist(w.source,w.target);w.progress=0;
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!lakeChimeMounted(p)){this.reset();return;}
    if(p.modal)return;
    const w=CHIME_WORDS[p.game.settings.lang];
    if(this.mode==='outbound'||this.mode==='return'){
      // A real local listening stance is needed until the paired reply arrives.
      if(!this.near(p,L.receiver)){this.mode='miss';this.waves=[];p.toastMsg(w.interrupted,cream);return;}
      for(const wave of this.waves)this.advance(p,wave);
      if(this.waves.every(a=>a.leg==='arrived')){
        this.mode='matched';p.toastMsg(w.matched,cream);
      }else if(this.waves.every(a=>a.leg==='lost'||a.leg==='arrived')){
        this.mode='miss';p.toastMsg(w.miss,cream);
      }else if(this.waves.some(a=>a.reflected))this.mode='return';
      return;
    }
    if(!p.input.pressed('up'))return;
    for(const i of [0,1] as const)if(this.near(p,mounts[i])){
      p.input.consume();this.tunes[i]=((this.tunes[i]+1)%3) as Tune;this.mode='idle';this.waves=[];p.toastMsg(w.adjusted,cream);return;
    }
    if(this.near(p,L.receiver)){
      p.input.consume();
      if(this.mode==='matched'){p.toastMsg(w.done,cream);return;}
      this.mode='outbound';this.waves=[this.outgoing(0),this.outgoing(1)];p.toastMsg(w.launched,cream);
    }
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!lakeChimeMounted(p))return;
    const camX=this.x-x,camY=this.y-y,w=CHIME_WORDS[p.game.settings.lang];
    for(const i of [0,1] as const){
      const [tx,ty]=mounts[i];
      lakeChimeStationFrame(c,center(tx)-camX,feet(ty)-camY,this.tunes[i],this.mode,facing[i],offset(i));
      if(this.near(p,mounts[i]))prompt(p,center(tx)-camX,feet(ty)-camY-57,w.tune);
    }
    lakeChimeIndicator(c,x,y-30,this.mode,this.arrived,this.reflected);
    for(const wave of this.waves)if(wave.leg==='outbound'||wave.leg==='return'){
      if(wave.leg==='return'&&wave.progress<=8*CHIME_SPEED)lakeChimeReflection(c,wave.mirror[0]-camX,wave.mirror[1]-camY,'return');
      lakeChimePulse(c,wave.source[0]-camX,wave.source[1]-camY,wave.target[0]-camX,wave.target[1]-camY,wave.progress/Math.max(1,wave.length),wave.leg);
    }
    if(this.near(p,L.receiver)&&this.mode!=='outbound'&&this.mode!=='return')prompt(p,x,y-84,this.mode==='matched'?w.read:w.test);
  }
}
