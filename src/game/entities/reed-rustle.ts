import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { Entity } from '../entity';
import type { Play } from '../play';
import { REED_SEA_LAYOUT } from '../../world/expedition-reed-sea';

/** Short, local two-part warning. Nothing is stored and dead threats are quiet. */
export class ReedRustle extends Entity {
  private cooldown=0;
  private reply=0;
  constructor(tx:number,ty:number){
    super();
    this.x=tx*TILE;this.y=ty*TILE;
  }

  override update(p:Play):void {
    const threat=p.ents.some(e=>e.enemy&&!e.dead&&Math.abs(e.cx-(REED_SEA_LAYOUT.hopper[0]+.5)*TILE)<70&&
      e.cy>18*TILE&&e.cy<29*TILE);
    if(this.cooldown>0)this.cooldown--;
    const pl=p.player,local=pl.cx>=this.x-4*TILE&&pl.cx<=this.x+1.5*TILE&&
      Math.abs(pl.bottom-this.y)<=2*TILE&&pl.facing<0&&!pl.inWater;
    if(!threat||!local){this.reply=0;return;}
    if(this.reply>0&&!--this.reply)sound.sfx('step',1.28,.48);
    if(this.cooldown>0)return;
    this.cooldown=180;this.reply=13;
    sound.sfx('step',.77,.62);
    const lang=p.game?.settings.lang;
    p.toastMsg(lang==='tg'?'[Аз пеш дар қамиш хиширрос шунида мешавад.]'
      :lang==='en'?'[A rustle in the reeds ahead.]':'[В камышах впереди шорох.]','#d7bd82');
  }
}
