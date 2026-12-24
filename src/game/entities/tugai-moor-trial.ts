import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {moorBoatFrame,moorLineFrame,moorCarriageFrame,type MoorBoatPhase} from '../../gfx/tugai-moor-trial';
import {cottonPassEarned} from '../../story/expedition-tugai-cotton-route';
import {MOOR_DRIFT_SPEED,MOOR_ROPE_SPEED,MOOR_SETTLE_TICKS,MOOR_WORDS} from '../../story/expedition-tugai-moor';
import {TUGAI_MOOR_LAYOUT as L,isAuthoredTugaiMoor} from '../../world/moor-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Pos=readonly[number,number];
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const cream='#e5d5af';
function mount(p:Play,[x,y]:Pos):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
export function moorTrialMounted(p:Play):boolean{
  if(!isAuthoredTugaiMoor(p.def)||!mount(p,L.control)||!mount(p,L.ribbon))return false;
  const route=L.carriage,top=route.start[2];
  for(let x=route.end[0];x<route.start[1];x++)
    if(p.map.raw(x,top)!==T.EMPTY||p.map.raw(x,top-1)!==T.EMPTY)return false;
  for(const [l,t,r,b] of L.water)for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)
    if(p.map.raw(x,y)!==T.WATER)return false;
  return true;
}
export class TugaiMoorTrial extends Entity{
  private mode:MoorBoatPhase='idle';
  private craft=center(L.boat[0]);
  private carried=0;
  private sawPile=false;
  private quiet=0;
  readonly carriage:Solid;
  get phase():MoorBoatPhase{return this.mode;}
  get boatX():number{return this.craft;}
  get boatY():number{return L.boat[2]*TILE;}
  get carriageX():number{return this.carriage.x;}
  get rideDistance():number{return this.carried;}
  get pileWitness():boolean{return this.sawPile;}
  get progress():number{return this.mode==='moored'?1:this.quiet/MOOR_SETTLE_TICKS;}
  constructor(p:Play){
    super();this.x=center(L.control[0]);this.y=feet(L.control[1]);const [l,r,f]=L.carriage.start;
    this.carriage={x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:8,active:true,oneWay:true,dx:0,dy:0};
    p.map.solids.push(this.carriage);
  }
  private valid(p:Play):boolean{return moorTrialMounted(p)&&p.map.solids.includes(this.carriage);}
  private ray(p:Play,x:number,y:number,u:number,v:number):boolean{
    const dx=u-x,dy=v-y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(x+dx*i/n,y+dy*i/n,1,1))return false;
    return true;
  }
  private near(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    return mount(p,[x,y])&&q.onGround&&q.state==='normal'&&!q.inWater&&q.bottom===feet(y)&&
      Math.abs(q.cx-center(x))<=20&&Math.abs(q.body.vx)<=.72&&
      p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&this.ray(p,q.cx,q.cy,center(x),feet(y)-16);
  }
  private riding(p:Play):boolean{
    const q=p.player,s=this.carriage;
    return s.active&&q.bottom===s.y&&q.x+q.body.w>s.x&&q.x<s.x+s.w&&q.body.vy>=0;
  }
  private actualBoard(p:Play):boolean{
    const q=p.player;
    return this.riding(p)&&q.onGround&&!q.inWater&&q.state==='normal'&&q.cx>=this.carriage.x+6&&
      q.cx<(L.launch[0]*TILE-2);
  }
  private moveCarriage(p:Play,target:number,credit:boolean):void{
    const s=this.carriage,q=p.player,old=s.x;
    const nx=Math.round(old+Math.sign(target-old)*Math.min(Math.abs(target-old),MOOR_ROPE_SPEED));
    const dx=nx-old,riding=this.riding(p);
    s.x=nx;s.dx=dx;
    if(riding){
      const before=q.body.x;q.body.moveX(p.map,dx);q.platformDx=dx;
      if(credit&&dx<0)this.carried+=Math.max(0,before-q.body.x);
    }else q.platformDx=0;
  }
  private moveBoat(p:Play,target:number,speed:number):boolean{
    const nx=this.craft+Math.sign(target-this.craft)*Math.min(Math.abs(target-this.craft),speed);
    // Both edges of the real hull remain over the real west basin;
    // the boat never crosses the masonry pile or leaves actual water.
    if(p.map.at(nx-21,this.boatY)!==T.WATER||p.map.at(nx+21,this.boatY)!==T.WATER||
      p.map.solidRect(nx-21,this.boatY-10,42,10))return false;
    this.craft=nx;return this.craft===target;
  }
  private startDrift():void{this.mode='drifting';this.quiet=0;}
  private returning(p:Play,miss:boolean):void{
    this.mode='returning';this.quiet=0;
    p.toastMsg(MOOR_WORDS[p.game.settings.lang][miss?'missed':'slip'],cream);
  }
  private reset():void{
    this.mode='idle';this.craft=center(L.boat[0]);this.carried=0;this.sawPile=false;this.quiet=0;
    this.carriage.x=L.carriage.start[0]*TILE;this.carriage.dx=0;
  }
  private tetherVisible(p:Play):boolean{
    const q=p.player,[x,y]=L.blueRibbon,ax=center(x),ay=center(y);
    return this.ray(p,q.cx,q.cy,ax,ay)&&this.ray(p,ax,ay,this.craft,this.boatY-4);
  }
  catchable(p:Play):boolean{
    return this.mode==='drifting'&&this.sawPile&&this.near(p,L.ribbon)&&
      this.craft>=center(L.boatMoor[0]-2)&&this.craft<=center(L.boatMoor[0])-4&&this.tetherVisible(p);
  }
  private steady(p:Play):boolean{
    return this.near(p,L.ribbon)&&p.input.down('up')&&!p.input.down('left')&&!p.input.down('right')&&
      !p.input.down('jump')&&!p.input.down('attack')&&!p.input.down('dash')&&!p.input.down('down');
  }
  nameVisible(p:Play):boolean{return this.mode==='moored'&&this.valid(p)&&this.near(p,L.ribbon);}
  receiptRead(p:Play):boolean{return this.nameVisible(p)&&cottonPassEarned(p.save);}
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.valid(p)){this.reset();return;}
    if(p.modal)return;
    const q=p.player,words=MOOR_WORDS[p.game.settings.lang],right=L.carriage.start[0]*TILE,left=L.carriage.end[0]*TILE;
    if(this.mode==='ready'){
      this.moveCarriage(p,right,false);
      if(this.carriage.x===right&&this.actualBoard(p)){
        this.startDrift();p.toastMsg(words.drifting,cream);
      }
      return;
    }
    if(this.mode==='drifting'){
      this.moveCarriage(p,left,true);
      if(this.carried>=6*TILE&&q.onGround&&!q.inWater&&q.bottom===feet(L.ribbon[1])&&
        q.cx>=L.pile[0]*TILE&&q.cx<(L.pile[1]+1)*TILE)this.sawPile=true;
      if(p.input.pressed('up')&&this.near(p,L.ribbon)){
        p.input.consume();
        if(this.catchable(p)){this.mode='caught';p.toastMsg(words.caught,cream);return;}
        p.toastMsg(this.sawPile?(this.craft>center(L.boatMoor[0])-4?words.late:words.early):words.needRide,cream);
      }
      if(this.moveBoat(p,center(L.boatMoor[0]),MOOR_DRIFT_SPEED))this.returning(p,true);
      return;
    }
    if(this.mode==='caught'){
      if(!this.near(p,L.ribbon)){this.returning(p,false);return;}
      if(this.steady(p))this.mode='holding';
      return;
    }
    if(this.mode==='holding'){
      if(!this.steady(p)){this.returning(p,false);return;}
      if(this.moveBoat(p,center(L.boatMoor[0]),.58)){
        this.quiet=Math.min(MOOR_SETTLE_TICKS,this.quiet+1);
        if(this.quiet===MOOR_SETTLE_TICKS){
          this.mode='moored';p.toastMsg(cottonPassEarned(p.save)?words.receipt:words.plain,cream);
        }
      }
      return;
    }
    if(this.mode==='returning'){
      this.moveCarriage(p,this.sawPile?left:right,false);
      const atOrigin=this.moveBoat(p,center(L.boat[0]),2.6);
      if(atOrigin&&this.carriage.x===(this.sawPile?left:right)){
        this.mode='idle';if(!this.sawPile)this.carried=0;
      }
      return;
    }
    if(!p.input.pressed('up'))return;
    if(this.nameVisible(p)){p.input.consume();p.toastMsg(this.receiptRead(p)?words.receipt:words.plain,cream);return;}
    if(this.mode!=='idle')return;
    if(this.near(p,L.control)){
      p.input.consume();this.mode='ready';this.carried=0;this.sawPile=false;this.quiet=0;p.toastMsg(words.ready,cream);
    }else if(this.near(p,L.ribbon)){
      p.input.consume();
      if(this.sawPile){this.startDrift();p.toastMsg(words.drifting,cream);}
      else p.toastMsg(words.needRide,cream);
    }
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.valid(p))return;
    const camX=this.x-x,camY=this.y-y,words=MOOR_WORDS[p.game.settings.lang],s=this.carriage;
    moorCarriageFrame(c,s.x-camX,center(L.carriage.anchor[1])-camY,s.y-camY,s.w);
    moorBoatFrame(c,this.craft-camX,this.boatY-camY,this.phase,this.progress);
    const anchor=this.mode==='returning'?[L.westBank[1],L.westBank[2]-1] as const:L.blueRibbon;
    moorLineFrame(c,center(anchor[0])-camX,center(anchor[1])-camY,
      this.craft-camX,this.boatY-4-camY,this.phase,this.progress);
    const show=(pos:Pos,word:string)=>prompt(p,center(pos[0])-camX,feet(pos[1])-camY-49,word);
    if(this.nameVisible(p))show(L.ribbon,words.read);
    else if(this.mode==='idle'&&this.near(p,L.control))show(L.control,words.start);
    else if(this.mode==='idle'&&this.sawPile&&this.near(p,L.ribbon))show(L.ribbon,words.retry);
    else if(this.catchable(p))show(L.ribbon,words.catch);
    else if(this.mode==='caught'&&this.near(p,L.ribbon))show(L.ribbon,words.hold);
  }
}
