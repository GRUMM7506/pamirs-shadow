import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import type { Solid } from '../../engine/tilemap';
import { promptLabel } from '../../ui/labels';
import { rearPedalUnlocked,rearPlatformReady,TURN_PLATFORM_LAYOUT,TURN_REAR_FLAG } from '../../world/expedition-turn-platform';
import { Entity } from '../entity';
import type { Play } from '../play';

const COPY={
  ru:['Нажать педаль','Настил опустился. За ним открылась тыльная створка.','Настил опустился к верхней полке. Дальше пока камень.','Педаль ещё держится: нужна победа над Тьмой.'],
  tg:['Педалро зер кун','Тахтафарш поён рафт. Даричаи пушти он кушода шуд.','Тахтафарш то рафи боло поён рафт. Пеш ҳоло санг аст.','Педал ҳоло баста аст: Торикиро мағлуб кардан лозим.'],
  en:['Press the pedal','The deck lowered and the rear shutter opened.','The deck reached the upper ledge. Rock still seals the far end.','The pedal is still locked: the Dark guardian must fall.'],
} as const;

export class TurnPedal extends Entity {
  constructor(tx:number,ty:number,private readonly linked:boolean){
    super();this.x=tx*TILE;this.y=ty*TILE;
  }
  private beside(p:Play):boolean {
    const q=p.player;
    return !p.modal&&q.state==='normal'&&q.onGround&&!q.inWater&&
      Math.abs(q.cx-this.cx)<=25&&Math.abs(q.bottom-this.y-TILE)<=2;
  }
  override update(p:Play):void {
    if(rearPlatformReady(p.save)||!this.beside(p)||!p.input.pressed('up'))return;
    const copy=COPY[p.game.settings.lang];
    if(!rearPedalUnlocked(p.save)){p.toastMsg(copy[3],'#cab99a');return;}
    p.input.consume();
    p.save.flags[TURN_REAR_FLAG]=1;
    p.autosave();
    sound.sfx('lever',.86);
    p.toastMsg(copy[this.linked?1:2],'#a0d4c7');
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const down=rearPlatformReady(p.save);
    c.fillStyle='#39333a';c.fillRect(x-3,y+8,22,8);c.fillRect(x+2,y+1,3,9);
    c.fillStyle='#836550';c.fillRect(x-2,y+13,18,2);
    c.strokeStyle='#9b805c';c.lineWidth=2;c.beginPath();c.moveTo(x+4,y+10);c.lineTo(x+13,y+(down?11:2));c.stroke();
    c.fillStyle=down?'#92b6a6':'#cc9a6e';c.fillRect(x+11,y+(down?10:1),9,3);
    c.fillStyle='#b28a6d';c.fillRect(x-16,y+10,19,2);
    if(!down&&this.beside(p))promptLabel(p,x+8,y-18,COPY[p.game.settings.lang][0],p.game.input.device==='touch'?null:'↑',1,true);
  }
}

/** A parked deck is not standable across the lip; only the cable lowers
 * its real one-way solid. The inset catch and shaft remain independent. */
export class TurnDeck extends Entity {
  readonly solid:Solid;
  constructor(p:Play,tx:number,ty:number,width:number){
    super();this.x=tx*TILE;this.y=(rearPlatformReady(p.save)?TURN_PLATFORM_LAYOUT.deck[3]:ty)*TILE;
    this.w=width*TILE;this.h=6;
    this.solid={x:this.x,y:this.y,w:this.w,h:this.h,active:true,oneWay:true,dx:0,dy:0};
    p.map.solids.push(this.solid);
  }
  override update(p:Play):void {
    const target=TURN_PLATFORM_LAYOUT.deck[3]*TILE;
    const dy=rearPlatformReady(p.save)?Math.max(0,Math.min(4,target-this.y)):0;
    this.y+=dy;
    this.solid.y=this.y;this.solid.dy=dy;
  }
  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void {
    const cap=y-(this.y-TURN_PLATFORM_LAYOUT.deck[2]*TILE)-13;
    for(const edge of [x+4,x+this.w-5]){
      c.fillStyle='#504c53';c.fillRect(edge-3,cap,8,6);
      c.fillStyle='#bca382';c.fillRect(edge,cap+3,2,y-cap);
      c.fillStyle='#8d6960';c.fillRect(edge-2,y-4,6,6);
    }
    c.fillStyle='#493542';c.fillRect(x,y,this.w,7);
    c.fillStyle='#a88461';c.fillRect(x,y,this.w,2);
    c.fillStyle='#a7bdba';c.fillRect(x,y+5,this.w,1);
    for(let i=4;i<this.w;i+=11){c.fillStyle='#cfab7d';c.fillRect(x+i,y+2,2,2);}
  }
}
