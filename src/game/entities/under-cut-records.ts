import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {cutCueFrame,cutRecordingFrame} from '../../gfx/under-cut-recordings';
import {CUT_PLAY_TICKS,CUT_RECORDINGS,CUT_WORDS,cutHasEarlyStep} from '../../story/expedition-under-cut';
import {UNDER_CUT_LAYOUT as L,isAuthoredUnderCut} from '../../world/under-cut-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {UnderCutCompare} from '../../ui/under-cut-compare';

type Pos=readonly[number,number];
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const cream='#e7d3b4';

export class UnderCutRecords extends Entity{
  private active:number|null=null;
  private elapsed=0;
  private review:number|null=null;
  private observed=[false,false,false];
  private armed=false;
  private completed=false;
  get playing():number|null{return this.active;}
  get tick():number{return this.elapsed;}
  get reviewing():number|null{return this.review;}
  get seen():readonly boolean[]{return [...this.observed];}
  get choosing():boolean{return this.armed;}
  get solved():boolean{return this.completed;}
  get heroVisible():boolean{
    const r=this.active===null?undefined:CUT_RECORDINGS[this.active];
    return !!r&&this.elapsed>=r.heroStart&&this.elapsed<=r.heroEnd;
  }
  get visibleSteps():readonly number[]{
    const index=this.active??this.review,r=index===null?undefined:CUT_RECORDINGS[index];
    return r?r.steps.filter(t=>(this.active===null?CUT_PLAY_TICKS:this.elapsed)>=t):[];
  }

  constructor(){super();this.x=center(L.choice[0]);this.y=feet(L.choice[1]);this.w=16;this.h=16;}

  private mounted(p:Play,[x,y]:Pos):boolean{
    return isAuthoredUnderCut(p.def)&&!!p.def.secret&&p.map.get(x,y)===T.EMPTY&&
      p.map.get(x,y-1)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID;
  }
  private allMounted(p:Play):boolean{
    return [L.choice,L.cue,...L.stations].every(pos=>this.mounted(p,pos));
  }
  private ray(p:Play,x:number,y:number):boolean{
    const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private reaches(p:Play,pos:Pos):boolean{
    const q=p.player,[x,y]=pos;
    return this.mounted(p,pos)&&q.state==='normal'&&q.onGround&&!q.inWater&&
      q.bottom===feet(y)&&Math.abs(q.cx-center(x))<=21&&Math.abs(q.body.vx)<=.5&&
      p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&this.ray(p,center(x),feet(y)-16);
  }
  private watches(p:Play,pos:Pos):boolean{
    return this.reaches(p,pos)&&!p.input.down('left')&&!p.input.down('right')&&!p.input.down('jump')&&
      !p.input.down('dash')&&!p.input.down('attack');
  }
  cueVisible(p:Play):boolean{
    const [x,y]=L.cue,q=p.player;
    return this.completed&&this.mounted(p,L.cue)&&Math.abs(q.cx-center(x))<=72&&
      Math.abs(q.bottom-feet(y))<24&&this.ray(p,center(x),feet(y)-20);
  }
  private stop():void{this.active=null;this.elapsed=0;}
  private reset():void{this.stop();this.review=null;this.observed=[false,false,false];this.armed=false;this.completed=false;}

  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.allMounted(p)){this.reset();return;}
    if(p.modal)return;
    const words=CUT_WORDS[p.game.settings.lang];
    if(this.review!==null){
      const pos=L.stations[this.review];
      if(!pos||!this.watches(p,pos))this.review=null;
    }
    if(this.active!==null){
      const pos=L.stations[this.active];
      if(!pos||!this.watches(p,pos))this.stop();
      else if(++this.elapsed>=CUT_PLAY_TICKS){
        this.observed[this.active]=true;this.review=this.active;
        this.stop();p.toastMsg(words.watched,cream);
      }
      // Never allow a selection on the same tick that ended a showing.
      if(p.input.pressed('up'))p.input.consume();
      return;
    }
    if(!p.input.pressed('up'))return;
    if(this.reaches(p,L.choice)){
      p.input.consume();
      if(this.completed){p.toastMsg(words.solved,cream);return;}
      if(this.observed.every(Boolean)){
        const ready=()=>p.ents.includes(this)&&p.hp>0&&!p.deathT&&!p.respawnT&&
          !this.completed&&this.observed.every(Boolean)&&this.allMounted(p)&&this.reaches(p,L.choice);
        this.armed=true;
        p.modal=new UnderCutCompare(p.game.settings.lang,ready,index=>{
          this.armed=false;
          if(index===null||!ready()||!cutHasEarlyStep(index))return;
          this.completed=true;
          p.toastMsg(words.solved,cream);
        });
      }
      else p.toastMsg(words.need,cream);
      return;
    }
    if(this.reaches(p,L.cue)){
      p.input.consume();p.toastMsg(this.cueVisible(p)?words.cue:words.closed,cream);return;
    }
    const index=L.stations.findIndex(pos=>this.reaches(p,pos));
    if(index<0)return;
    p.input.consume();
    // A physical station always shows its own film. The console alone can
    // compare the collected reels, without another trip across the room.
    this.active=index;this.elapsed=0;this.review=null;
    if(!this.observed.some(Boolean))p.toastMsg(words.start,cream);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.allMounted(p))return;
    const camX=this.x-x,camY=this.y-y;
    const pos=([u,v]:Pos):readonly[number,number]=>[center(u)-camX,feet(v)-camY];
    for(let i=0;i<L.stations.length;i++){
      const station=L.stations[i]!,[u,v]=pos(station);
      const review=this.review===i&&this.watches(p,station);
      const phase=this.active===i||review?'playing':this.completed?'solved':this.armed?'choosing':this.observed[i]?'seen':'idle';
      cutRecordingFrame(c,u,v,i,this.active===i?this.elapsed:review?CUT_PLAY_TICKS:0,phase);
    }
    const [cx,cy]=pos(L.choice);
    // Three equal markers on the console report only observation, not truth.
    for(let i=0;i<3;i++){
      c.fillStyle=this.observed[i]?'#d2b996':'#6a5969';
      c.fillRect(Math.round(cx-11+i*8),Math.round(cy-12),5,2);
    }
    const [dx,dy]=pos(L.cue);
    cutCueFrame(c,dx,dy,this.cueVisible(p));
    const words=CUT_WORDS[p.game.settings.lang];
    if(this.reaches(p,L.choice))prompt(p,cx,cy-44,words.compare);
    else if(this.reaches(p,L.cue))prompt(p,dx,dy-68,words.read);
    else{
      const i=L.stations.findIndex(s=>this.reaches(p,s));
      if(i>=0){
        const [u,v]=pos(L.stations[i]!);
        prompt(p,u,v-66,this.active===i?words.watching:this.observed[i]?words.repeat:words.watch);
      }
    }
  }
}
