import {MOVE,TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {lampHallLetter,lampWindowFrame} from '../../gfx/under-lamp-window';
import {UNDER_LAMP_HALL_SLATE,UNDER_LAMP_LETTER,UNDER_LAMP_TIMING as C,UNDER_LAMP_WORDS,underLampLetterEarned} from '../../story/expedition-under-lamp';
import {UNDER_LAMP_LAYOUT as L,isAuthoredUnderLamp} from '../../world/under-lamp-route';
import {underLampAllows} from '../../story/expedition-under-lamp-route';
import {isAuthoredUnderHall} from '../../world/under-hall-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

type Phase='idle'|'warning'|'moving'|'brake';
type Pos=readonly[number,number];
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const floor=L.deck*TILE,start=center(L.control[0]),finish=center(L.brake[0]),cream='#e7d3b4';
const [gapL,gapR]=L.gap,gapLeft=gapL*TILE,gapRight=(gapR+1)*TILE,mid=(gapLeft+gapRight)/2;
function supported(p:Play,[x,y]:Pos):boolean{
  return p.map.get(x,y)===T.EMPTY&&p.map.get(x,y-1)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID;
}
function ray(p:Play,x:number,y:number):boolean{
  const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
  for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
  return true;
}
function grounded(p:Play,pos:Pos,radius:number):boolean{
  const q=p.player,[x,y]=pos;
  return supported(p,pos)&&q.state==='normal'&&q.onGround&&!q.inWater&&
    q.bottom===feet(y)&&Math.abs(q.cx-center(x))<=radius&&Math.abs(q.body.vx)<=.5&&
    p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&ray(p,center(x),feet(y)-16);
}
function neutral(p:Play):boolean{
  return !p.input.down('left')&&!p.input.down('right')&&!p.input.down('jump')&&!p.input.down('dash')&&!p.input.down('attack');
}

export class UnderLampTrial extends Entity{
  private mode:Phase='idle';
  private elapsed=0;
  private still=0;
  private takeoff=false;
  private overGap=false;
  private safeLanding=false;
  private previousX=0;
  private reveal=0;
  get phase():Phase{return this.mode;}
  get tick():number{return this.elapsed;}
  readonly halfWidth=C.halfWidth;
  get apertureX():number{
    return this.mode==='moving'?start+(finish-start)*Math.min(1,this.elapsed/C.travel):this.mode==='brake'?finish:start;
  }
  get jumped():boolean{return this.takeoff;}
  get crossed():boolean{return this.safeLanding;}
  get quiet():number{return this.still;}
  get letterVisible():boolean{return this.reveal>0;}
  constructor(){super();this.x=start;this.y=floor;this.w=16;this.h=16;}
  private mounted(p:Play):boolean{
    if(!isAuthoredUnderLamp(p.def)||!p.def.secret||!supported(p,L.control)||!supported(p,L.brake))return false;
    const [nl,nr,ny]=L.net,[cl,cr,cy]=L.catch,m=p.map;
    if(nl!==gapL||nr!==gapR||cl!==gapL||cr!==gapR||
      !supported(p,[gapL-1,L.deck-1])||!supported(p,[gapR+1,L.deck-1]))return false;
    for(let x=gapL;x<=gapR;x++){
      if(m.get(x,L.deck)!==T.EMPTY||m.get(x,L.deck-1)!==T.EMPTY||m.get(x,L.deck-2)!==T.EMPTY||
        m.get(x,ny)!==T.ONEWAY||m.get(x,cy)!==T.SOLID)return false;
    }
    return true;
  }
  private reset():void{
    this.mode='idle';this.elapsed=0;this.still=0;this.takeoff=false;this.overGap=false;this.safeLanding=false;this.previousX=0;this.reveal=0;
  }
  private miss(p:Play,early=false):void{
    this.reset();p.toastMsg(early?UNDER_LAMP_WORDS[p.game.settings.lang].early:UNDER_LAMP_WORDS[p.game.settings.lang].miss,cream);
  }
  /** Called only on the native Player ground-jump event. A coyote jump
   * below the deck, a jump after missing the bank, or an airborne repeat
   * cannot invent the left-bank takeoff. */
  recordTakeoff(p:Play,x:number,y:number):void{
    const q=p.player;
    if(this.mode!=='moving'||!this.mounted(p)||p.hp<=0||q.state!=='normal'||!q.onGround||q.inWater||
      y!==floor||q.bottom!==floor||q.body.vy>=0||x!==q.cx||
      x<gapLeft-2*TILE||x>=gapLeft||Math.abs(x-this.apertureX)>this.halfWidth-MOVE.hitboxW/2||
      p.map.get(Math.floor(x/TILE),L.deck)!==T.SOLID)return;
    this.takeoff=true;this.overGap=false;
  }
  private inAperture(p:Play):boolean{
    const q=p.player;
    // Native horizontal motion, including the fastest allowed running
    // perk, remains below this bound. No single-frame skip can satisfy it.
    return q.state==='normal'&&!q.inWater&&Number.isFinite(q.cx)&&Number.isFinite(q.bottom)&&
      q.bottom>=floor-5*TILE&&q.bottom<=floor&&Math.abs(q.cx-this.apertureX)<=this.halfWidth-MOVE.hitboxW/2&&
      Math.abs(q.cx-this.previousX)<=4.9;
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.player.state==='dead'||!this.mounted(p)||!underLampAllows(p.save)){this.reset();return;}
    if(p.modal||p.respawnT>0)return;
    const words=UNDER_LAMP_WORDS[p.game.settings.lang],q=p.player,up=p.input.pressed('up'),atControl=grounded(p,L.control,18);
    if(this.mode==='idle'){
      if(this.reveal>0)this.reveal--;
      if(up&&atControl){
        p.input.consume();if(!neutral(p))return;
        this.reset();this.mode='warning';this.previousX=q.cx;p.toastMsg(words.wait,cream);
      }
      return;
    }
    if(up&&atControl){p.input.consume();this.miss(p);return;}
    if(this.mode==='warning'){
      if(!atControl||!neutral(p)){this.miss(p,true);return;}
      if(++this.elapsed>=C.warning){
        this.mode='moving';this.elapsed=0;this.previousX=q.cx;p.toastMsg(words.moving,cream);
      }
      return;
    }
    if(this.mode==='moving'){
      this.elapsed++;
      if(!this.inAperture(p)){this.miss(p);return;}
      // A true airborne body must cross the centre of the actual gap and
      // regain the far hard bank, without descending into the safety net.
      if(this.takeoff&&!q.onGround&&this.previousX<=mid&&q.cx>=mid)this.overGap=true;
      if(this.takeoff&&this.overGap&&q.onGround&&q.bottom===floor&&q.cx>=gapRight&&
        p.map.get(Math.floor(q.cx/TILE),L.deck)===T.SOLID)this.safeLanding=true;
      if(this.takeoff&&!this.safeLanding&&q.onGround&&q.bottom===floor&&q.cx<gapLeft){this.takeoff=false;this.overGap=false;}
      this.previousX=q.cx;
      if(this.elapsed>=C.travel){
        if(!this.safeLanding){this.miss(p);return;}
        this.mode='brake';this.elapsed=0;this.still=0;p.toastMsg(words.brake,cream);
      }
      return;
    }
    this.elapsed++;
    if(!this.inAperture(p)){this.miss(p);return;}
    this.previousX=q.cx;
    if(grounded(p,L.brake,13)&&neutral(p))this.still++;
    else this.still=0;
    if(this.still>=C.quiet){
      const earned=underLampLetterEarned(p.save);
      const visited=Array.isArray(p.save.visited)&&p.save.visited.includes(p.def.id);
      this.reset();
      if(!visited)return;
      if(!earned){p.save.flags[UNDER_LAMP_LETTER]=1;this.reveal=90;p.autosave();}
      p.toastMsg(earned?words.again:words.done,cream);
    }else if(this.elapsed>=C.brake)this.miss(p);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p))return;
    const camX=this.x-x,camY=this.y-y;
    const target=this.mode==='warning'?C.warning:this.mode==='moving'?C.travel:this.mode==='brake'?C.brake:1;
    lampWindowFrame(c,start-camX,finish-camX,floor-camY,this.apertureX-camX,this.halfWidth,this.mode,this.elapsed/target);
    // The projection belongs to the rear panel, not the low Hall slate:
    // place it above the hero's head at the exact successful brake stance.
    if(this.letterVisible&&underLampLetterEarned(p.save))lampHallLetter(c,finish-camX,floor-camY-24,true);
    if(grounded(p,L.control,18)){
      const words=UNDER_LAMP_WORDS[p.game.settings.lang];
      prompt(p,start-camX,floor-camY-72,this.mode!=='idle'?words.cancel:underLampLetterEarned(p.save)?words.repeat:words.start);
    }
  }
}

export class UnderLampLetter extends Entity{
  constructor(){super();this.x=center(UNDER_LAMP_HALL_SLATE[0]);this.y=feet(UNDER_LAMP_HALL_SLATE[1]);this.w=16;this.h=16;}
  static mounted(p:Play):boolean{
    const [x,y]=UNDER_LAMP_HALL_SLATE;
    return isAuthoredUnderHall(p.def)&&!!p.def.secret&&[x-1,x,x+1].every(u=>supported(p,[u,y]));
  }
  visible(p:Play):boolean{
    const [x,y]=UNDER_LAMP_HALL_SLATE,q=p.player;
    return UnderLampLetter.mounted(p)&&underLampLetterEarned(p.save)&&
      Math.abs(q.cx-center(x))<=84&&Math.abs(q.bottom-feet(y))<30&&ray(p,center(x),feet(y)-18);
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.modal||!this.visible(p)||!grounded(p,UNDER_LAMP_HALL_SLATE,21)||!p.input.pressed('up'))return;
    p.input.consume();p.toastMsg(UNDER_LAMP_WORDS[p.game.settings.lang].hall,cream);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.visible(p))return;
    lampHallLetter(c,x,y,true);
    if(grounded(p,UNDER_LAMP_HALL_SLATE,21))prompt(p,x,y-42,UNDER_LAMP_WORDS[p.game.settings.lang].read);
  }
}
