import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {trackOverhangNetFrame} from '../../gfx/pamir-track-overhang';
import {TRACK_OVERHANG_WORDS} from '../../story/expedition-pamir-track-four';
import {PAMIR_TRACK04_LAYOUT as L,isAuthoredPamirTrack04} from '../../world/pamir-track04-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

type Pos=readonly[number,number];
type Phase='idle'|'armed'|'under'|'emerged'|'second'|'landed'|'stretching'|'stretched'|'miss';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const cream='#e8d5b0';
function owned(p:Play):boolean{return p.save.abilities.includes('double')&&p.has('double');}
function mount(p:Play,[x,y]:Pos):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
export function trackOverhangMounted(p:Play):boolean{
  if(!isAuthoredPamirTrack04(p.def)||!mount(p,L.control)||!mount(p,L.finish))return false;
  for(const [l,r,f] of [L.launch,L.ceiling,L.ledge])
    for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;
  for(let x=L.secondNet[0];x<=L.secondNet[1];x++)
    if(p.map.raw(x,L.secondNet[2])!==T.EMPTY)return false;
  return true;
}
export class PamirTrackOverhang extends Entity{
  private mode:Phase='idle';
  private groundLeap=false;
  private emerged=false;
  private second=false;
  private xSecond=0;
  private ySecond=0;
  private ticks=0;
  private netTicks=0;
  readonly net:Solid;
  get phase():Phase{return this.mode;}
  get takeoffWitness():boolean{return this.groundLeap;}
  get emergenceWitness():boolean{return this.emerged;}
  get secondWitness():boolean{return this.second;}
  get secondX():number{return this.xSecond;}
  get secondY():number{return this.ySecond;}
  get stretched():boolean{return this.net.active;}
  get progress():number{return this.netTicks/30;}
  constructor(p:Play){super();this.x=center(L.control[0]);this.y=feet(L.control[1]);
    const [l,r,f]=L.secondNet;
    this.net={x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:8,active:false,oneWay:true,dx:0,dy:0};
    p.map.solids.push(this.net);
  }
  private valid(p:Play):boolean{return trackOverhangMounted(p)&&p.map.solids.includes(this.net);}
  private clear(mode:Phase='idle'):void{
    this.mode=mode;this.groundLeap=this.emerged=this.second=false;
    this.xSecond=this.ySecond=this.ticks=this.netTicks=0;this.net.active=false;
  }
  private active(p:Play):boolean{
    return this.valid(p)&&owned(p)&&(this.mode==='armed'||this.mode==='under'||this.mode==='emerged'||this.mode==='second');
  }
  private near(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    if(!mount(p,[x,y])||!q.onGround||q.state!=='normal'||q.inWater||q.bottom!==feet(y)||
      Math.abs(q.cx-center(x))>20||Math.abs(q.body.vx)>.72||p.map.raw(Math.floor(q.cx/TILE),y+1)!==T.SOLID)return false;
    const dx=center(x)-q.cx,dy=feet(y)-16-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private fail(p:Play,early=false):void{
    this.mode='miss';
    const w=TRACK_OVERHANG_WORDS[p.game.settings.lang];
    p.toastMsg(early?w.early:w.miss,cream);
  }
  recordTakeoff(p:Play,x:number,y:number):void{
    const q=p.player,[l,r,f]=L.launch,[cl,cr]=L.ceiling,tx=Math.floor(x/TILE);
    if(!this.active(p)||this.groundLeap||!p.input.pressed('jump')||!q.onGround||!q.doubleAvail||
      q.state!=='normal'||q.body.vy>=0||x!==q.cx||y!==q.bottom||y!==f*TILE||p.input.axisX()!==1||
      tx<l||tx>r||tx<cl||tx>cr||p.map.raw(tx,f)!==T.SOLID)return;
    this.groundLeap=true;this.mode='under';this.ticks=0;
  }
  recordSecond(p:Play,x:number,y:number):void{
    const q=p.player;
    if(!this.active(p)||!this.groundLeap||this.second||!p.input.pressed('jump')||q.doubleAvail||
      q.onGround||q.state!=='normal'||q.body.vy>=0||x!==q.cx||y!==q.bottom)return;
    if(!this.emerged||q.x<(L.ceiling[1]+1)*TILE){this.fail(p,true);return;}
    if(p.input.axisX()!==1||y>=(L.launch[2]+1)*TILE){this.fail(p);return;}
    this.second=true;this.xSecond=x;this.ySecond=y;this.mode='second';
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.valid(p)){this.clear();return;}
    if(p.modal)return;
    const q=p.player,w=TRACK_OVERHANG_WORDS[p.game.settings.lang];
    if(this.mode==='landed'||this.mode==='stretched'){
      if(p.input.pressed('up')&&this.near(p,L.finish)){
        p.input.consume();
        if(this.mode==='stretched')p.toastMsg(w.done,cream);
        else this.mode='stretching';
      }
      return;
    }
    if(this.mode==='stretching'){
      if(!this.near(p,L.finish)){this.mode='landed';this.netTicks=0;return;}
      if(++this.netTicks>=30){this.netTicks=30;this.net.active=true;this.mode='stretched';p.toastMsg(w.done,cream);}
      return;
    }
    if(this.mode==='idle'||this.mode==='miss'){
      if(p.input.pressed('up')&&this.near(p,L.control)){
        p.input.consume();
        if(!owned(p)){p.toastMsg(w.need,cream);return;}
        this.clear('armed');p.toastMsg(w.armed,cream);
      }
      return;
    }
    if(!owned(p)){this.clear();return;}
    if(!this.groundLeap)return;
    if(!this.emerged&&q.x>=(L.ceiling[1]+1)*TILE&&!q.onGround&&q.doubleAvail&&q.body.vx>0){
      this.emerged=true;this.mode='emerged';p.toastMsg(w.emerged,cream);
    }
    if(q.onGround&&q.body.vy>=0){
      const [l,r,f]=L.ledge;
      // Native ledge assist can catch with the body's leading edge while
      // its centre is still just outside the tile. Require actual hard
      // support overlap, not a rounded centre tile or mere proximity.
      if(this.emerged&&this.second&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&
        p.map.solidRect(q.x,q.bottom,q.body.w,1)){
        this.mode='landed';p.toastMsg(w.earned,cream);
      }else this.fail(p);
      return;
    }
    if(++this.ticks>140)this.fail(p);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.valid(p))return;
    const camX=this.x-x,camY=this.y-y,w=TRACK_OVERHANG_WORDS[p.game.settings.lang];
    trackOverhangNetFrame(c,this.net.x-camX,this.net.y-camY,this.net.w,this.progress,this.stretched);
    if((this.mode==='idle'||this.mode==='miss')&&this.near(p,L.control))prompt(p,x,y-44,w.start);
    if(this.mode==='landed'&&this.near(p,L.finish))prompt(p,center(L.finish[0])-camX,feet(L.finish[1])-camY-54,w.pull);
  }
}
