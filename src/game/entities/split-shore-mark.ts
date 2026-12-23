import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { T } from '../../engine/tilemap';
import { SPLIT_SHORE_MARK, SPLIT_SHORE_WORDS, splitShoreMarked } from '../../story/expedition-split-shore';
import { promptLabel } from '../../ui/labels';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const SAND='#dac28c';
const paint=(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void=>{
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
};

/** The physical wing trace at the ford; explicitly not one of Arzu's survey entities. */
export class SplitShoreMark extends Entity {
  readonly base:number;

  constructor(tx:number,ty:number) {
    super();
    this.x=tx*TILE-7;
    this.w=TILE+14;
    this.base=(ty+1)*TILE;
    this.y=this.base-16;
    this.h=16;
  }

  nearMark(p:Play):boolean {
    const q=p.player;
    return q.state==='normal'&&q.onGround&&q.body.onGround(p.map)&&!q.inWater&&!q.wading&&
      q.bottom===this.base&&Math.abs(q.cx-this.cx)<=18&&
      p.map.get(Math.floor(this.cx/TILE),this.base/TILE)===T.SOLID&&
      !p.map.solidRect(Math.floor(Math.min(q.cx,this.cx)),this.base-9,Math.ceil(Math.abs(q.cx-this.cx))+1,1);
  }

  override update(p:Play):void {
    if(p.modal||splitShoreMarked(p.save)||!p.input.pressed('up')||p.input.pressed('attack')||
        !this.nearMark(p))return;
    p.input.consume();
    p.save.flags[SPLIT_SHORE_MARK]=1;
    p.autosave();
    p.toastMsg(SPLIT_SHORE_WORDS[p.game.settings.lang].traced,SAND);
    sound.sfx('clink',.75,.35);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const base=y+this.h,cx=x+this.w/2;
    // Three shallow wing-tip drags in silt and two distinct feather quills,
    // resting on true stone. The same trace stays after the player copies it.
    paint(c,'#4b5143',cx-16,base-2,31,2);
    paint(c,'#746950',cx-13,base-3,23,1);
    for(let row=0;row<3;row++){
      for(let i=0;i<7-row;i++){
        const rise=Math.floor(i*.4);
        paint(c,row===0?'#ad8960':'#876e4e',cx-2+row*5-i,base-3-row-rise,1,1);
      }
    }
    for(let i=0;i<12;i++){
      const rise=Math.floor(i/2);
      if(i>2&&i<11)paint(c,i%3===0?'#c5a77e':'#a28665',cx-13+i,base-4-rise,2,3);
      paint(c,'#e2c49a',cx-13+i,base-2-rise,1,1);
    }
    for(let i=0;i<9;i++){
      const rise=Math.floor(i/2);
      if(i>1&&i<8)paint(c,'#aea288',cx+5+i,base-3-rise,1,2);
      paint(c,'#d0bd93',cx+5+i,base-2-rise,1,1);
    }
    if(!this.nearMark(p))return;
    const words=SPLIT_SHORE_WORDS[p.game.settings.lang];
    if(splitShoreMarked(p.save))promptLabel(p,cx,base-26,words.already,null);
    else prompt(p,cx,base-26,words.inspect);
  }
}
