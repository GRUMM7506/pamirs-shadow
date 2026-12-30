import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {trackGustFlagFrame,trackGustSailFrame} from '../../gfx/pamir-track-gust';
import {TRACK_FOLD_TICKS,TRACK_GUST_MAX,TRACK_GUST_WORDS,trackGustValue,trackGustDeclining,type GustIndex} from '../../story/expedition-pamir-track-two';
import {PAMIR_TRACK02_LAYOUT as L,isAuthoredPamirTrack02} from '../../world/pamir-track02-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Pos=readonly[number,number];
type Mode='idle'|'outward'|'turn'|'returning'|'ready'|'folding'|'folded'|'miss';
type Flight={gap:GustIndex;dir:1|-1;adverse:boolean;entered:boolean;waning:boolean;crossed:boolean;age:number;lastX:number};
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e8d3b0';
const legs=[{gap:0,dir:1,adverse:true},{gap:1,dir:1,adverse:false},{gap:1,dir:-1,adverse:true}] as const;
function mount(p:Play,[x,y]:Pos):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
export function trackGustMounted(p:Play):boolean{
  if(!isAuthoredPamirTrack02(p.def)||![L.first,L.second,L.sail].every(a=>mount(p,a)))return false;
  for(const [l,r,f] of L.gaps){
    if(p.map.raw(l-1,f)!==T.SOLID||p.map.raw(r+1,f)!==T.SOLID)return false;
    for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.EMPTY||p.map.raw(x,f-1)!==T.EMPTY)return false;
  }
  return true;
}
export class PamirTrackGust extends Entity{
  private mode:Mode='idle';
  private next=0;
  private turned=false;
  private active:Flight|null=null;
  private foldTicks=0;
  private witness:boolean[]=[];
  get phase():Mode{return this.mode;}
  get crossings():number{return this.next;}
  get turnWitness():boolean{return this.turned;}
  get foldProgress():number{return this.foldTicks/TRACK_FOLD_TICKS;}
  get folded():boolean{return this.mode==='folded';}
  get flight():Readonly<Flight>|null{return this.active?{...this.active}:null;}
  get waningWitnesses():readonly boolean[]{return [...this.witness];}
  constructor(){super();this.x=center(L.first[0]);this.y=feet(L.first[1]);}
  wind(i:GustIndex,p:Play):number{return trackGustValue(i,p.time);}
  waning(i:GustIndex,p:Play):boolean{return trackGustDeclining(i,p.time);}
  private ray(p:Play,a:Pos,b:Pos):boolean{
    const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,1,1))return false;
    return true;
  }
  private near(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    return mount(p,[x,y])&&q.onGround&&q.state==='normal'&&!q.inWater&&q.bottom===feet(y)&&
      Math.abs(q.cx-center(x))<=20&&Math.abs(q.body.vx)<=.72&&
      p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&this.ray(p,[q.cx,q.cy],[center(x),feet(y)-16]);
  }
  private reset():void{this.mode='idle';this.next=0;this.turned=false;this.active=null;this.foldTicks=0;this.witness=[];}
  private runningMode():Mode{return this.next<2?'outward':this.next===2?(this.turned?'returning':'turn'):'ready';}
  private fail(p:Play,why:'early'|'miss'):void{
    this.active=null;this.mode='miss';p.toastMsg(TRACK_GUST_WORDS[p.game.settings.lang][why],cream);
  }
  /** Only an actual native grounded jump from the exact approach edge starts
   * a leg. Entering the mouth and landing on the opposite hard support are
   * observed afterwards with the player's real trajectory. */
  recordTakeoff(p:Play,x:number,y:number):void{
    const q=p.player,leg=legs[this.next];
    if(!leg||this.active||this.mode==='idle'||this.mode==='folded'||this.mode==='folding'||this.next===2&&!this.turned||
      !trackGustMounted(p)||!p.input.pressed('jump')||!q.onGround||q.state!=='normal'||q.body.vy>=0||
      x!==q.cx||y!==q.bottom||p.input.axisX()!==leg.dir)return;
    const [l,r,f]=L.gaps[leg.gap],from=leg.dir===1?l:r+1,tx=Math.floor(x/TILE);
    const distance=(from*TILE-x)*leg.dir;
    if(y!==f*TILE||distance<0||distance>2*TILE||p.map.raw(tx,f)!==T.SOLID)return;
    this.active={...leg,entered:false,waning:false,crossed:false,age:0,lastX:x};
    this.mode=this.runningMode();
  }
  private updateFlight(p:Play):void{
    const a=this.active;if(!a)return;
    const q=p.player,[l,r,f]=L.gaps[a.gap],from=(a.dir===1?l:r+1)*TILE,to=(a.dir===1?r+1:l)*TILE;
    const x=q.cx,dx=(x-a.lastX)*a.dir;
    if(!a.entered&&(x-from)*a.dir>=0&&dx>0){
      a.entered=true;
      a.waning=this.waning(a.gap,p);
    }
    if(a.entered&&(x-to)*a.dir>=0&&dx>0)a.crossed=true;
    a.lastX=x;
    if(q.onGround&&q.body.vy>=0){
      const tx=Math.floor(x/TILE),target=(x-to)*a.dir>=0&&(x-to)*a.dir<=6*TILE;
      if(a.entered&&a.crossed&&target&&q.bottom===f*TILE&&p.map.raw(tx,f)===T.SOLID){
        if(a.adverse&&!a.waning){this.fail(p,'early');return;}
        this.witness.push(a.waning);this.next++;this.active=null;this.mode=this.runningMode();
        const w=TRACK_GUST_WORDS[p.game.settings.lang];
        if(this.next===1)p.toastMsg(w.first,cream);
        else if(this.next===3)p.toastMsg(w.success,cream);
        return;
      }
      this.fail(p,a.entered&&a.adverse&&!a.waning?'early':'miss');return;
    }
    if(++a.age>100||q.bottom>f*TILE+TILE){this.fail(p,a.entered&&a.adverse&&!a.waning?'early':'miss');}
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!trackGustMounted(p)){this.reset();return;}
    if(p.modal)return;
    const w=TRACK_GUST_WORDS[p.game.settings.lang];
    if(this.active){this.updateFlight(p);return;}
    if(this.mode==='folding'){
      if(!p.input.down('up')||!this.near(p,L.sail)){
        this.foldTicks=0;this.mode='ready';p.toastMsg(w.interrupted,cream);return;
      }
      if(++this.foldTicks>=TRACK_FOLD_TICKS){this.mode='folded';p.toastMsg(w.done,cream);}
      return;
    }
    if(!p.input.pressed('up'))return;
    if(this.mode==='idle'&&this.near(p,L.first)){
      p.input.consume();this.mode='outward';p.toastMsg(w.start,cream);return;
    }
    if(this.next===2&&!this.turned&&this.near(p,L.second)){
      p.input.consume();this.turned=true;this.mode='returning';p.toastMsg(w.turnDone,cream);return;
    }
    if(this.next===3&&this.near(p,L.sail)){
      p.input.consume();
      if(this.mode==='folded'){p.toastMsg(w.done,cream);return;}
      this.mode='folding';this.foldTicks=0;p.toastMsg(w.holding,cream);
    }
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!trackGustMounted(p))return;
    const camX=this.x-x,camY=this.y-y,w=TRACK_GUST_WORDS[p.game.settings.lang];
    trackGustFlagFrame(c,center(L.first[0])-camX,feet(L.first[1])-camY,this.wind(0,p),'first',this.next>=1,TRACK_GUST_MAX);
    trackGustFlagFrame(c,center(L.second[0])-camX,feet(L.second[1])-camY,this.wind(1,p),'second',this.turned,TRACK_GUST_MAX);
    trackGustSailFrame(c,center(L.sail[0])-camX,feet(L.sail[1])-camY,this.foldProgress,this.folded);
    if(this.mode==='idle'&&this.near(p,L.first))prompt(p,x,y-46,w.begin);
    if(this.next===2&&!this.turned&&this.near(p,L.second))prompt(p,center(L.second[0])-camX,feet(L.second[1])-camY-46,w.turn);
    if(this.next===3&&this.mode!=='folding'&&this.near(p,L.sail))prompt(p,center(L.sail[0])-camX,feet(L.sail[1])-camY-55,this.folded?w.read:w.fold);
  }
}
