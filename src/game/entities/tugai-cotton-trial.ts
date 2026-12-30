import {TILE} from '../../config';
import {Body,T} from '../../engine/tilemap';
import {cottonBaleFrame,cottonLineFrame} from '../../gfx/tugai-cotton-trial';
import {COTTON_PASS,cottonPassEarned} from '../../story/expedition-tugai-cotton-route';
import {COTTON_CRANE_SPEED,COTTON_PULL_SPEED,COTTON_ROLL_SPEED,COTTON_WORDS} from '../../story/expedition-tugai-cotton';
import {TUGAI_COTTON_LAYOUT as L,isAuthoredTugaiCotton,TUGAI_COTTON_ROOM} from '../../world/cotton-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Pos=readonly[number,number];
export type CottonPhase='idle'|'rolling'|'caught'|'pulling'|'retrieving'|'settled';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const cream='#e8d6ad';
const radius=11;
function mount(p:Play,[x,y]:Pos):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
export function cottonTrialMounted(p:Play):boolean{
  if(!isAuthoredTugaiCotton(p.def)||![L.control,L.origin,L.catch,L.shelf,L.retry,L.rollTurn].every(v=>mount(p,v)))return false;
  for(const [l,r,f] of L.run)for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;
  const [wl,wt,wr,wb]=L.water;
  for(let y=wt;y<=wb;y++)for(let x=wl;x<=wr;x++)if(p.map.raw(x,y)!==T.WATER)return false;
  return true;
}
export class TugaiCottonTrial extends Entity{
  private mode:CottonPhase='idle';
  private wheel=0;
  private local=false;
  private rollDir:1|-1=-1;
  private liftStage:0|1|2=0;
  private pulled=0;
  private pullLength=1;
  private receipt=false;
  private readonly bale=new Body(radius*2,radius*2);
  get phase():CottonPhase{return this.mode;}
  get baleX():number{return this.bale.cx;}
  get baleY():number{return this.bale.cy;}
  get angle():number{return this.wheel;}
  get localRetry():boolean{return this.local;}
  get progress():number{return this.mode==='settled'?1:Math.min(1,this.pulled/this.pullLength);}
  get earned():boolean{return this.receipt;}
  constructor(p:Play){
    super();this.x=center(L.control[0]);this.y=feet(L.control[1]);
    // spawnEntity runs before the new room is added to save.visited. A
    // preexisting receipt without its prior room visit was never earned.
    this.receipt=cottonPassEarned(p.save);
    if(p.save.flags[COTTON_PASS]===1&&!this.receipt)delete p.save.flags.t_cotton_pass;
    if(this.receipt){this.mode='settled';this.local=true;this.place(L.shelf);}
    else this.place(L.origin);
  }
  private place([x,y]:Pos):void{
    this.bale.x=center(x)-radius;this.bale.y=feet(y)-2*radius;
    this.bale.vx=this.bale.vy=this.bale.rx=this.bale.ry=0;
  }
  private ray(p:Play,x:number,y:number):boolean{
    const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private near(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    return mount(p,[x,y])&&q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===feet(y)&&
      Math.abs(q.cx-center(x))<=20&&Math.abs(q.body.vx)<=.72&&
      p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&this.ray(p,center(x),feet(y)-16);
  }
  catchable(p:Play):boolean{
    const q=p.player;
    return this.mode==='rolling'&&this.rollDir===1&&this.near(p,L.catch)&&this.bale.onGround(p.map)&&
      this.bale.y+this.bale.h===feet(L.catch[1])&&Math.abs(q.cx-this.bale.cx)<=26&&
      Math.abs(q.cy-this.bale.cy)<=18&&this.ray(p,this.bale.cx,this.bale.cy);
  }
  private steady(p:Play):boolean{
    return this.near(p,L.catch)&&p.input.down('up')&&!p.input.down('left')&&!p.input.down('right')&&
      !p.input.down('jump')&&!p.input.down('attack')&&!p.input.down('dash')&&!p.input.down('down');
  }
  private reset():void{
    this.mode=this.receipt?'settled':'idle';this.local=this.receipt;this.wheel=0;this.pulled=0;this.liftStage=0;
    this.place(this.receipt?L.shelf:L.origin);
  }
  private begin():void{
    this.mode='rolling';this.rollDir=this.local?1:-1;this.bale.vx=COTTON_ROLL_SPEED*this.rollDir;this.bale.vy=0;
    this.pulled=0;
  }
  private roll(p:Play):void{
    const b=this.bale,old=b.cx,turnX=center(L.rollTurn[0]);
    const dx=this.rollDir===-1?Math.max(-COTTON_ROLL_SPEED,turnX-b.cx):COTTON_ROLL_SPEED;
    b.moveX(p.map,dx);
    b.vy=Math.min(5.5,b.vy+.34);
    if(b.moveY(p.map,b.vy))b.vy=0;
    this.wheel+=(b.cx-old)/radius;
    if(this.rollDir===-1&&b.cx<=turnX&&b.y+b.h===feet(L.rollTurn[1])&&b.onGround(p.map)){
      this.rollDir=1;b.rx=0;b.vx=COTTON_ROLL_SPEED;
    }
    if(this.rollDir===1&&p.map.touches(b.x,b.y,b.w,b.h,T.WATER,1)){
      this.transport('retrieving');p.toastMsg(COTTON_WORDS[p.game.settings.lang].miss,cream);
    }
  }
  private transport(mode:'pulling'|'retrieving'):void{
    this.mode=mode;this.liftStage=0;this.bale.rx=this.bale.ry=this.bale.vx=this.bale.vy=0;
    this.pulled=0;
    const [x,y]=L.shelf,top=(y-1)*TILE,restY=feet(y)-this.bale.h;
    this.pullLength=Math.max(1,Math.abs(this.bale.y-top)+Math.abs(this.bale.cx-center(x))+Math.abs(restY-top));
  }
  private shuttle(p:Play,speed:number):boolean{
    const b=this.bale,[x,y]=L.shelf,top=(y-1)*TILE,restY=feet(y)-b.h,homeX=center(x);
    const oldX=b.x,oldY=b.y;
    if(this.liftStage===0){
      b.moveY(p.map,Math.sign(top-b.y)*Math.min(speed,Math.abs(top-b.y)));
      if(b.y===top){this.liftStage=1;b.ry=0;}
    }else if(this.liftStage===1){
      b.moveX(p.map,Math.sign(homeX-b.cx)*Math.min(speed,Math.abs(homeX-b.cx)));
      if(b.cx===homeX){this.liftStage=2;b.rx=0;}
    }else{
      b.moveY(p.map,Math.sign(restY-b.y)*Math.min(speed,Math.abs(restY-b.y)));
    }
    this.pulled+=Math.abs(b.x-oldX)+Math.abs(b.y-oldY);
    return this.liftStage===2&&b.cx===homeX&&b.y===restY&&b.onGround(p.map);
  }
  nameVisible(p:Play):boolean{return this.mode==='settled'&&this.receipt&&cottonPassEarned(p.save)&&
    (this.near(p,L.shelf)||this.near(p,L.catch));}
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!cottonTrialMounted(p)){this.reset();return;}
    if(p.modal)return;
    const words=COTTON_WORDS[p.game.settings.lang];
    if(this.mode==='rolling'){
      if(p.input.pressed('up')&&this.near(p,L.catch)){
        p.input.consume();
        if(this.catchable(p)){this.mode='caught';this.bale.vx=this.bale.vy=this.bale.rx=this.bale.ry=0;p.toastMsg(words.caught,cream);return;}
        p.toastMsg(this.bale.cx>center(L.catch[0])+26?words.late:words.early,cream);
      }
      this.roll(p);return;
    }
    if(this.mode==='caught'){
      if(!this.near(p,L.catch)){this.transport('retrieving');p.toastMsg(words.slipped,cream);return;}
      if(this.steady(p))this.transport('pulling');
      return;
    }
    if(this.mode==='pulling'){
      if(!this.steady(p)){this.transport('retrieving');p.toastMsg(words.slipped,cream);return;}
      if(this.shuttle(p,COTTON_PULL_SPEED)){
        // No reward until the actual bale reaches solid dry shelf and
        // the hero maintains the real local grounded haul throughout.
        if(!this.receipt&&p.save.visited.includes(TUGAI_COTTON_ROOM)){
          this.receipt=true;p.save.flags[COTTON_PASS]=1;p.autosave();
        }
        this.mode='settled';this.local=true;p.toastMsg(words.done,cream);
      }
      return;
    }
    if(this.mode==='retrieving'){
      if(this.shuttle(p,COTTON_CRANE_SPEED)){this.mode='idle';this.local=true;this.pulled=0;p.toastMsg(words.ready,cream);}
      return;
    }
    if(!p.input.pressed('up'))return;
    if(this.nameVisible(p)){p.input.consume();p.toastMsg(words.done,cream);return;}
    if(this.mode!=='idle'||!this.near(p,this.local?L.retry:L.control))return;
    p.input.consume();this.begin();p.toastMsg(words.rolling,cream);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!cottonTrialMounted(p))return;
    const camX=this.x-x,camY=this.y-y,words=COTTON_WORDS[p.game.settings.lang];
    cottonLineFrame(c,center(L.anchor[0])-camX,center(L.anchor[1])-camY,this.baleX-camX,this.baleY-camY,this.phase,this.progress);
    cottonBaleFrame(c,this.baleX-camX,this.baleY-camY,this.angle,this.phase);
    const show=(pos:Pos,word:string)=>prompt(p,center(pos[0])-camX,feet(pos[1])-camY-50,word);
    if(this.nameVisible(p))show(this.near(p,L.shelf)?L.shelf:L.catch,words.read);
    else if(this.mode==='idle'&&this.near(p,this.local?L.retry:L.control))show(this.local?L.retry:L.control,this.local?words.retry:words.release);
    else if(this.catchable(p))show(L.catch,words.catch);
    else if(this.mode==='caught'&&this.near(p,L.catch))show(L.catch,words.pull);
  }
}
