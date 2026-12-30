import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {SALT_STUDY_WORDS} from '../../story/expedition-salt-step';
import {STEP_LAYOUT as S,isAuthoredSaltStep} from '../../world/salt-step-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

const cream='#e1c6a1';

function mounted(p:Play):boolean{
  const [tx,ty]=S.study;
  return isAuthoredSaltStep(p.def)&&p.map.get(tx,ty)===T.EMPTY&&
    p.map.get(tx,ty-1)===T.EMPTY&&p.map.get(tx,ty+1)===T.SOLID;
}

function canRead(p:Play):boolean{
  const [tx,ty]=S.study,q=p.player;
  return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===(ty+1)*TILE&&
    Math.abs(q.cx-(tx+.5)*TILE)<=17&&Math.abs(q.body.vx)<=.72;
}

export class SaltStudy extends Entity {
  constructor(){
    super();
    this.x=(S.study[0]+.5)*TILE;this.y=(S.study[1]+1)*TILE;
    this.w=12;this.h=13;
  }

  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||p.modal||!mounted(p)||!canRead(p)||!p.input.pressed('up'))return;
    p.input.consume();
    p.toastMsg(SALT_STUDY_WORDS[p.game.settings.lang].account,cream);
  }

  override render(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!mounted(p))return;
    const ax=Math.round(x),ay=Math.round(y);
    ctx.fillStyle='#695041';ctx.fillRect(ax-2,ay-10,4,10);
    ctx.fillStyle='#524044';ctx.fillRect(ax-6,ay-13,12,8);
    ctx.fillStyle='#ad8a64';ctx.fillRect(ax-5,ay-12,10,6);
    ctx.fillStyle='#786050';ctx.fillRect(ax-3,ay-11,5,1);ctx.fillRect(ax-2,ay-9,5,1);
    if(canRead(p))prompt(p,ax,ay-19,SALT_STUDY_WORDS[p.game.settings.lang].read);
  }
}
