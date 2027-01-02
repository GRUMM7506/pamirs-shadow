import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { promptLabel } from '../../ui/labels';
import { POST_BASKET_FLAG,postBasketUnlocked } from '../../world/expedition-post-basket';
import { PostBasketMotion } from '../../world/post-basket-motion';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Anchor } from './items';

export class PostBasket extends Anchor {
  private readonly motion:PostBasketMotion;
  get deck(){return this.motion.deck;}
  get delivered(){return this.motion.delivered;}

  constructor(p:Play,tx:number,ty:number){
    super(tx,ty);this.motion=new PostBasketMotion(p.map,tx,ty);
  }

  override update(p:Play):void{
    if(this.motion.update(p.player,p.map,!p.modal&&postBasketUnlocked(p.save)))sound.sfx('lever',.65);
    this.anchor=this.motion.anchor;this.x=this.motion.ringX-this.w/2;
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const deckX=x+this.deck.x-this.x,deckY=y+this.deck.y-this.y;
    const camX=this.x-x,railY=4*TILE-(this.y-y),left=33*TILE-camX,right=63*TILE-camX;
    // The trolley hangs from the rail fixed into the roof at both banks.
    c.fillStyle='#483e39';c.fillRect(left,railY,right-left,3);
    c.fillStyle='#988462';c.fillRect(left,railY+1,right-left,1);
    for(const post of [left,right]){
      c.fillStyle='#524640';c.fillRect(post-3,railY-7,7,12);
      c.fillStyle='#c3a976';c.fillRect(post,railY-3,2,2);
    }
    const mid=x+4;
    c.strokeStyle='#9e865e';c.lineWidth=2;c.beginPath();
    c.moveTo(mid,railY+2);c.lineTo(mid,y+4);
    c.moveTo(deckX+3,deckY);c.lineTo(mid,y+4);c.lineTo(deckX+this.deck.w-3,deckY);c.stroke();
    c.fillStyle='#453229';c.fillRect(deckX,deckY,this.deck.w,5);
    c.fillRect(deckX+3,deckY+5,this.deck.w-6,6);
    c.fillRect(deckX+7,deckY+11,this.deck.w-14,3);
    c.fillStyle='#c4a575';c.fillRect(deckX,deckY,this.deck.w,2);
    for(let k=4;k<this.deck.w-6;k+=7){
      for(let j=0;j<3;j++){
        c.fillStyle=(k+j)%2?'#a0764c':'#c69a60';
        c.fillRect(deckX+k+(j%2?2:0),deckY+3+j*3,5,2);
      }
    }
    c.fillStyle='#e0bf88';c.fillRect(deckX+2,deckY+2,2,8);c.fillRect(deckX+this.deck.w-4,deckY+2,2,8);
    if(this.anchor)super.render(c,p,x,y);
  }
}

export class PostBasketLever extends Entity {
  constructor(tx:number,ty:number,private readonly linked:boolean){
    super();this.x=tx*TILE;this.y=ty*TILE;
  }
  private beside(p:Play):boolean{
    const q=p.player;
    return !p.modal&&q.onGround&&!q.inWater&&q.state==='normal'&&
      Math.abs(q.cx-this.cx)<24&&Math.abs(q.bottom-this.y-TILE)<=2;
  }
  private delivered(p:Play):boolean{
    return postBasketUnlocked(p.save)&&p.ents.some(e=>e instanceof PostBasket&&e.delivered);
  }
  override update(p:Play):void{
    if((p.save.flags[POST_BASKET_FLAG]??0)>0||!this.beside(p)||!p.input.pressed('up'))return;
    if(!this.delivered(p))return;
    p.input.consume();
    p.save.flags[POST_BASKET_FLAG]=1;p.autosave();sound.sfx('lever',.85);
    const copy={
      ru:this.linked?'Задвижка снята. Створка слева открыта.':'Задвижка снята. За створкой пока камень.',
      tg:this.linked?'Зулфин кушода шуд. Даричаи чап боз аст.':'Зулфин кушода шуд. Паси дарича ҳоло санг аст.',
      en:this.linked?'Latch released. The left shutter is open.':'Latch released. Rock still seals the far door.',
    };
    p.toastMsg(copy[p.game.settings.lang],'#a8dbc3');
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const open=(p.save.flags[POST_BASKET_FLAG]??0)>0;
    c.fillStyle='#48474a';c.fillRect(x+1,y+4,13,12);
    c.strokeStyle=open?'#a8c9ae':'#bb9875';c.lineWidth=2;c.beginPath();
    c.moveTo(x+5,y+13);c.lineTo(x+12,y+(open?13:5));c.stroke();
    if(!open&&this.beside(p)&&this.delivered(p))promptLabel(p,x+8,y-17,
      {ru:'Снять задвижку',tg:'Зулфинро кушоед',en:'Release the latch'}[p.game.settings.lang],
      p.game.input.device==='touch'?null:'↑',1,true);
  }
}
