import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {chainWeightFrame,chainWinchFrame} from '../../gfx/fann-chain-weight';
import {CHAIN_WIND_TICKS,CHAIN_WORDS} from '../../story/expedition-fann-chain';
import {FANN_CHAIN_LAYOUT as L,isAuthoredFannChain} from '../../world/fann-chain';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

type Pos=readonly[number,number];
export type ChainPhase='idle'|'moving'|'returning'|'docked';
const center=(tile:number)=>(tile+.5)*TILE,feet=(tile:number)=>(tile+1)*TILE;
const cream='#e7d3b4';
export class FannChainTrial extends Entity{
  private mode:ChainPhase='idle';
  private moved=0;
  get phase():ChainPhase{return this.mode;}
  get progress():number{return this.moved/CHAIN_WIND_TICKS;}
  get weightX():number{return center(L.wet[0])+(L.dry[0]-L.wet[0])*TILE*this.progress;}
  get weightY():number{return center(L.wet[1])+(L.dry[1]-L.wet[1])*TILE*this.progress;}
  constructor(){super();this.x=center(L.control[0]);this.y=feet(L.control[1]);this.z=-1;}
  private groundedMount(p:Play,[x,y]:Pos):boolean{
    return p.map.get(x,y)===T.EMPTY&&p.map.get(x,y-1)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID;
  }
  private mounted(p:Play):boolean{
    if(!isAuthoredFannChain(p.def)||!this.groundedMount(p,L.control)||!this.groundedMount(p,L.read)||
      !this.groundedMount(p,L.dry)||p.map.get(...L.wet)!==T.WATER||L.wet[1]!==L.dry[1])return false;
    // One physical counterweight traverses this exact supported rail; it
    // cannot be moved through a wall or faked by room metadata.
    const y=L.wet[1];
    for(let x=L.wet[0];x<=L.dry[0];x++){
      const t=p.map.get(x,y);
      if((t!==T.EMPTY&&t!==T.WATER)||p.map.get(x,y-1)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return false;
    }
    return true;
  }
  private ray(p:Play,x:number,y:number):boolean{
    const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private reaches(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    return this.groundedMount(p,[x,y])&&q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===feet(y)&&
      Math.abs(q.cx-center(x))<=21&&Math.abs(q.body.vx)<=.5&&
      p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&this.ray(p,center(x),feet(y)-16);
  }
  private steady(p:Play):boolean{
    return this.reaches(p,L.control)&&p.input.down('up')&&!p.input.down('left')&&!p.input.down('right')&&
      !p.input.down('jump')&&!p.input.down('attack')&&!p.input.down('dash')&&!p.input.down('down');
  }
  nameVisible(p:Play):boolean{
    return this.mode==='docked'&&this.mounted(p)&&this.reaches(p,L.read)&&
      this.ray(p,this.weightX,this.weightY);
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.mounted(p)){this.mode='idle';this.moved=0;return;}
    if(p.modal)return;
    const words=CHAIN_WORDS[p.game.settings.lang];
    if(this.mode==='moving'){
      if(!this.steady(p)){this.mode='returning';p.toastMsg(words.returning,cream);return;}
      if(++this.moved>=CHAIN_WIND_TICKS){this.moved=CHAIN_WIND_TICKS;this.mode='docked';p.toastMsg(words.docked,cream);}
      return;
    }
    if(this.mode==='returning'){
      this.moved=Math.max(0,this.moved-2);
      if(!this.moved)this.mode='idle';
      return;
    }
    if(!p.input.pressed('up'))return;
    if(this.reaches(p,L.read)){
      p.input.consume();p.toastMsg(this.nameVisible(p)?words.name:words.closed,cream);return;
    }
    if(!this.steady(p))return;
    p.input.consume();
    if(this.mode==='docked'){p.toastMsg(words.docked,cream);return;}
    this.mode='moving';this.moved=1;p.toastMsg(words.moving,cream);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p))return;
    const camX=this.x-x,camY=this.y-y;
    chainWeightFrame(c,center(L.wet[0])-camX,center(L.wet[1])-camY,center(L.dry[0])-camX,center(L.dry[1])-camY,this.progress,this.phase);
    chainWinchFrame(c,x,y,this.progress,this.phase);
    const words=CHAIN_WORDS[p.game.settings.lang];
    if(this.reaches(p,L.control)&&this.mode==='idle')prompt(p,x,y-58,words.wind);
    else if(this.reaches(p,L.read))prompt(p,center(L.read[0])-camX,feet(L.read[1])-camY-42,words.read);
  }
}
