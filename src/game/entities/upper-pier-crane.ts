import { spyNetReady } from '../../story/expedition-spy-checkpoint';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { promptLabel } from '../../ui/labels';
import { UPPER_PIER_NET } from '../../world/expedition-upper-pier';
import { WATER_GAUGE_WEST } from '../../world/expedition-water-gauge';
import { Entity } from '../entity';
import type { Play } from '../play';

const COPY={
  ru:['Прислушаться у крана','Глухой стук справа. Поднимись по раскосам и прыгни на правое плечо.','Отпустить лестницу и трос','Лестница легла на нижний настил.','Сначала подними скобу у водомера.'],
  tg:['Назди кран гӯш кун','Аз рост тақ-тақи паст меояд. Аз такяҳо боло баро ва ба бозуи рост ҷаҳ.','Нардбону танобро поён деҳ','Нардбон ба тахтаҳои поён расид.','Аввал чангаки назди обсанҷро боло бардор.'],
  en:['Listen at the crane','A dull knock to the right. Climb the braces and jump onto the right arm.','Lower the ladder and rope','The ladder has reached the lower deck.','Lift the bracket at the gauge first.'],
} as const;

export class UpperPierCrane extends Entity {
  private knocked=0;

  constructor(tx:number,ty:number,readonly winch:boolean){
    super();
    this.x=tx*TILE;this.y=ty*TILE;
  }

  deployed(p:Pick<Play,'save'>):boolean {
    return spyNetReady(p.save.flags);
  }

  private beside(p:Play):boolean {
    const q=p.player;
    return !p.modal&&q.state==='normal'&&q.onGround&&!q.inWater
      &&Math.abs(q.cx-this.cx)<=25&&Math.abs(q.bottom-this.y-TILE)<=2;
  }

  override update(p:Play):void {
    if(this.knocked>0)this.knocked--;
    if(!this.beside(p)||!p.input.pressed('up'))return;
    const c=COPY[p.game.settings.lang];
    if(!this.winch){
      this.knocked=32;
      sound.sfx('land',.72,.52);
      p.toastMsg(c[1],'#cfb18a');
      return;
    }
    if(this.deployed(p))return;
    const west:unknown=p.save.flags[WATER_GAUGE_WEST];
    if(!(west===true||typeof west==='number'&&Number.isFinite(west)&&west>0)){
      p.toastMsg(c[4],'#cfb18a');
      return;
    }
    p.save.flags[UPPER_PIER_NET]=1;
    p.autosave();
    sound.sfx('lever',.86);
    p.toastMsg(c[3],'#a0d4c7');
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const cpy=COPY[p.game.settings.lang],down=this.deployed(p);
    // Timber rises out of the deck; a dark arm, bronze bracket and pale rope
    // read separately even against turquoise water at low scale.
    c.fillStyle='#302a2d'; c.fillRect(x+2,y-48,12,64);
    c.fillStyle='#54433b'; c.fillRect(x+4,y-46,5,62);
    c.fillStyle='#ad8666'; c.fillRect(x+4,y-46,1,60);
    c.fillStyle='#272a31'; c.fillRect(x-8,y-49,43,8);
    c.fillStyle='#987757'; c.fillRect(x-8,y-49,43,2);
    c.fillStyle='#65756c'; c.fillRect(x+6,y-19,8,6);
    c.fillStyle='#d4ae75'; c.fillRect(x+8,y-18,2,2);
    if(this.winch){
      const drum=x+23,rail=x+83;
      c.fillStyle='#231f28'; c.fillRect(drum-5,y-30,11,12);
      c.fillStyle='#a07e5c'; c.fillRect(drum-4,y-29,9,10);
      c.fillStyle='#c29b68'; c.fillRect(x+26,y-28,63,2);
      c.fillStyle='#534039'; c.fillRect(x+33,y-42,59,8);
      c.fillStyle='#8f7960'; c.fillRect(x+33,y-41,59,1);
      c.fillStyle='#77776a'; c.fillRect(rail+3,y-34,7,10);
      c.fillStyle='#ddbd84'; c.fillRect(rail+5,y-26,2,down?168:34);
      if(down){
        // Rungs align with the real lower deck. The collision-bearing
        // steps sit alongside so return uses familiar jumps, not a new input.
        c.fillStyle='#664b38'; c.fillRect(rail,y+14,3,128);c.fillRect(rail+15,y+14,3,128);
        c.fillStyle='#bb9768';
        for(let dy=18;dy<140;dy+=10)c.fillRect(rail+2,y+dy,14,2);
      }else{
        c.fillStyle='#bb9768';
        for(let i=0;i<3;i++)c.fillRect(rail+2,y-7+i*4,13,2);
      }
    }else{
      c.fillStyle='#b99d71';c.fillRect(x+32,y-42,1,39);
      c.fillStyle=this.knocked>0?'#eed397':'#9c7358';
      c.fillRect(x+28,y-18,10,10);
      if(this.knocked>0){
        c.fillStyle='#edca8b'; c.fillRect(x+39,y-16,5,1); c.fillRect(x+46,y-18,3,1);
      }
    }
    if((!this.winch||!down)&&this.beside(p)) {
      promptLabel(p,x+8,y-18,cpy[this.winch?2:0],p.game.input.device==='touch'?null:'↑',1,true);
    }
  }
}
