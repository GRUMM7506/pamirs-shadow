import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {netKnotFrame,netCatchFrame,netWinchFrame,type NetKnotPhase} from '../../gfx/tugai-net-trial';
import {NET_DRY_TICKS,NET_FIRM_TICKS,NET_LOOSEN_TICKS,NET_RAISE_TICKS,NET_WORDS} from '../../story/expedition-tugai-net';
import {TUGAI_NET_LAYOUT as L,isAuthoredTugaiNet} from '../../world/net-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Pos=readonly[number,number];
type Bank=0|1;
export type NetTrialPhase='idle'|'drying'|'firm'|'loosening'|'raising'|'raised';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const banks=[L.control,L.finish] as const;
const cream='#e1d4a8';
function mount(p:Play,[x,y]:Pos):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
export function netTrialMounted(p:Play):boolean{
  if(!isAuthoredTugaiNet(p.def)||!banks.every(b=>mount(p,b)))return false;
  for(const [l,r,y] of L.knots)for(let x=l;x<=r;x++)
    if(p.map.raw(x,y)!==T.EMPTY||p.map.raw(x,y-1)!==T.EMPTY)return false;
  return L.hammock.every(([l,r,f])=>{
    for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;
    return true;
  });
}
export class TugaiNetTrial extends Entity{
  private mode:NetTrialPhase='idle';
  private from:Bank=0;
  private elapsed=0;
  private lifted=0;
  private contacts:number[]=[];
  private wrong=false;
  readonly supports:readonly Solid[];
  get phase():NetTrialPhase{return this.mode;}
  get contacted():readonly number[]{return [...this.contacts];}
  get remaining():number{
    return this.mode==='firm'?NET_FIRM_TICKS+NET_LOOSEN_TICKS-this.elapsed:
      this.mode==='loosening'?NET_LOOSEN_TICKS-this.elapsed:0;
  }
  get progress():number{return this.lifted/NET_RAISE_TICKS;}
  get direction():Bank{return this.from;}
  constructor(p:Play){
    super();this.x=center(L.control[0]);this.y=feet(L.control[1]);
    this.supports=L.knots.map(([l,r,y])=>({x:l*TILE,y:y*TILE,w:(r-l+1)*TILE,h:5,active:false,oneWay:true,dx:0,dy:0}));
    p.map.solids.push(...this.supports);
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
  private valid(p:Play):boolean{
    return netTrialMounted(p)&&this.supports.every(s=>p.map.solids.includes(s));
  }
  private enable(active:boolean):void{for(const s of this.supports)s.active=active;}
  private reset():void{
    this.mode='idle';this.contacts=[];this.elapsed=0;this.lifted=0;this.wrong=false;this.enable(false);
  }
  private begin(bank:Bank):void{
    this.reset();this.from=bank;this.mode='drying';
  }
  private witness(p:Play):void{
    const q=p.player;
    if(!q.onGround||q.state!=='normal'||q.inWater)return;
    const i=this.supports.findIndex(s=>s.active&&q.bottom===s.y&&
      q.x<s.x+s.w&&q.x+q.body.w>s.x);
    if(i<0||i===this.contacts.at(-1))return;
    const next=this.from===0?this.contacts.length:this.supports.length-1-this.contacts.length;
    if(i!==next){this.wrong=true;return;}
    if(!this.wrong)this.contacts.push(i);
  }
  private canFinish(bank:Bank):boolean{
    return (this.mode==='firm'||this.mode==='loosening')&&bank!==this.from&&
      this.contacts.length===this.supports.length&&!this.wrong;
  }
  nameVisible(p:Play):boolean{return this.mode==='raised'&&this.valid(p)&&banks.some(b=>this.near(p,b));}
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.valid(p)){this.reset();return;}
    if(p.modal)return;
    const words=NET_WORDS[p.game.settings.lang],q=p.player;
    if(this.mode==='drying'){
      if(++this.elapsed>=NET_DRY_TICKS){this.mode='firm';this.elapsed=0;this.enable(true);}
    }else if(this.mode==='firm'||this.mode==='loosening'){
      this.witness(p);
      // Falls below the dry bank are genuine misses, not a route that
      // registers remote contacts through the hammock or central post.
      if(q.cx>59*TILE&&q.cx<82*TILE&&q.bottom>10*TILE){
        this.reset();p.toastMsg(words.miss,cream);
      }else if(++this.elapsed>=(this.mode==='firm'?NET_FIRM_TICKS:NET_LOOSEN_TICKS)){
        if(this.mode==='firm'){this.mode='loosening';this.elapsed=0;}
        else{this.reset();p.toastMsg(words.miss,cream);}
      }
    }else if(this.mode==='raising'){
      if(++this.lifted>=NET_RAISE_TICKS){this.lifted=NET_RAISE_TICKS;this.mode='raised';}
    }
    if(!p.input.pressed('up'))return;
    const i=banks.findIndex(b=>this.near(p,b));
    if(i<0)return;
    const bank=i as Bank;
    p.input.consume();
    if(this.mode==='raised'){p.toastMsg(words.raised,cream);return;}
    if(this.mode==='raising'||this.mode==='drying')return;
    if(this.canFinish(bank)){
      this.mode='raising';this.lifted=0;this.enable(true);p.toastMsg(words.raising,cream);return;
    }
    const previous=this.mode;
    this.begin(bank);p.toastMsg(previous==='idle'?words.drying:words.incomplete,cream);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.valid(p))return;
    const camX=this.x-x,camY=this.y-y,words=NET_WORDS[p.game.settings.lang];
    const phase:NetKnotPhase=this.mode==='idle'?'wet':this.mode==='drying'?'drying':this.mode==='loosening'?'loosening':'firm';
    for(let i=0;i<this.supports.length;i++){
      const s=this.supports[i]!;
      netKnotFrame(c,s.x-camX,s.y-camY,s.w,phase,this.contacts.includes(i));
    }
    netCatchFrame(c,center(L.finish[0])-camX,6*TILE-camY,feet(L.finish[1])-camY,this.progress,this.mode==='raised');
    netWinchFrame(c,center(L.control[0])-camX,feet(L.control[1])-camY,this.progress,this.mode==='raised');
    if(this.mode==='raising'||this.mode==='drying')return;
    const i=banks.findIndex(b=>this.near(p,b));if(i<0)return;
    const bank=i as Bank,b=banks[bank];
    prompt(p,center(b[0])-camX,feet(b[1])-camY-48,
      this.mode==='raised'?words.read:this.canFinish(bank)?words.finish:words.start);
  }
}
