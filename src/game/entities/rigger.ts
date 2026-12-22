import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { T } from '../../engine/tilemap';
import { RIGGER_FLOAT,RIGGER_WORDS,riggerFloatPlaced,riggerFloatReady } from '../../story/expedition-rigger';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const PULL=12;
const CORD='#d2ae81';
const AQUA='#abd1c3';

function drawFloat(c:CanvasRenderingContext2D,x:number,y:number){
  c.fillStyle='#302d39';c.fillRect(x-6,y-3,12,7);c.fillRect(x-3,y-5,6,11);
  c.fillStyle='#b97d5d';c.fillRect(x-5,y-2,10,5);c.fillRect(x-2,y-4,4,9);
  c.fillStyle='#ecc4a0';c.fillRect(x-5,y,10,1);
  c.fillStyle='#5e4f55';c.fillRect(x-3,y+3,6,1);
}

/** Fitting the knot is temporary. Only a separate, uninterrupted grounded
 * pull in the actual direction of the dangling end proves that it holds. */
export class RiggerKnot extends Entity {
  seated=false;
  pullPx=0;

  constructor(x:number,y:number){
    super();
    this.x=x*TILE;this.y=y*TILE;
  }

  supported(p:Play,reach:number):boolean{
    const pl=p.player,b=pl.body,floor=this.y+TILE;
    if(pl.state!=='normal'||!pl.onGround||pl.inWater||pl.wading||
      pl.bottom!==floor||Math.abs(pl.cx-this.cx)>reach||!b.onGround(p.map))return false;
    const row=floor/TILE;
    for(let tx=Math.floor(b.x/TILE);tx<=Math.floor((b.x+b.w-1)/TILE);tx++)
      if(p.map.get(tx,row)!==T.SOLID)return false;
    if(p.map.get(Math.floor(this.cx/TILE),row)!==T.SOLID)return false;
    for(let x=Math.min(this.cx,pl.cx);x<=Math.max(this.cx,pl.cx);x++)
      if(p.map.solidRect(x,this.y+6,1,1))return false;
    return true;
  }

  override update(p:Play):void{
    if(riggerFloatReady(p.save.flags)||p.modal)return;
    const words=RIGGER_WORDS[p.game.settings.lang];
    if(!this.seated){
      if(!p.input.pressed('up')||!this.supported(p,15))return;
      p.input.consume();
      this.seated=true;
      sound.sfx('cut',0.85,0.25);
      p.toastMsg(words.seated,CORD);
      return;
    }
    if(!this.supported(p,32)){
      this.seated=false;this.pullPx=0;
      return;
    }
    const pl=p.player;
    if(!p.input.down('left')||p.input.down('right')||pl.body.vx>=0||pl.x>=pl.prevX||pl.cx>=this.cx){
      this.pullPx=0;
      return;
    }
    // Count actual swept movement, not elapsed ticks, intent or animation.
    // Crossing from the far side does not count until the body really
    // moves away from the knot, on the left tail's side.
    this.pullPx+=Math.min(this.cx,pl.prevX+pl.body.w/2)-pl.cx;
    if(this.pullPx<PULL)return;
    p.save.flags[RIGGER_FLOAT]=1;
    p.autosave();
    sound.sfx('clink',0.92,0.32);
    p.toastMsg(words.ready,AQUA);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const ready=riggerFloatReady(p.save.flags),installed=riggerFloatPlaced(p.save.flags),cx=x+8;
    // The broken end is shorter than the matching notch and both arms
    // share one actual floor. The loose rope points left, not to an exit.
    c.fillStyle='#453a43';c.fillRect(cx-8,y+2,16,14);
    c.fillStyle='#8a776b';c.fillRect(cx-6,y+11,12,4);
    c.fillStyle='#b1a595';c.fillRect(cx-8,y+3,7,4);
    c.fillStyle='#777176';c.fillRect(cx+3,y+3,5,4);
    c.fillStyle=ready?AQUA:CORD;
    const tail=ready?12:Math.round(7+Math.min(12,this.pullPx));
    c.fillRect(cx-tail,y+6,tail+2,2);
    c.fillRect(cx-tail-3,y+(this.pullPx||ready?6:9),4,2);
    if(this.seated||ready){
      c.fillRect(cx-1,y+3,4,7);
      c.fillStyle='#625658';c.fillRect(cx,y+5,2,2);
    }
    if(ready&&!installed)drawFloat(c,cx+10,y+9);
    if(!ready&&this.supported(p,this.seated?32:15))
      prompt(p,cx,y-16,this.seated?RIGGER_WORDS[p.game.settings.lang].pull:RIGGER_WORDS[p.game.settings.lang].seat);
  }
}

/** The stock is physically visible at the dry observation rail only after
 * d485 places it, never merely from a nearby room or archived address. */
export class RiggerFloatPost extends Entity {
  constructor(x:number,y:number){
    super();
    this.x=x*TILE;this.y=y*TILE;
  }

  placed(p:Play):void{
    sound.sfx('clink',0.82,0.32);
    p.toastMsg(RIGGER_WORDS[p.game.settings.lang].placed,AQUA);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    c.fillStyle='#413a47';c.fillRect(x+3,y+1,7,15);
    c.fillStyle='#806c5f';c.fillRect(x+4,y+1,2,13);
    c.fillStyle='#908580';c.fillRect(x+3,y+2,10,2);c.fillRect(x+2,y+13,9,3);
    if(!riggerFloatPlaced(p.save.flags))return;
    c.fillStyle=CORD;c.fillRect(x+12,y+2,1,5);
    drawFloat(c,x+12,y+9);
  }
}
