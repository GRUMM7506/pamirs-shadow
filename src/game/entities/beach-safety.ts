import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { promptLabel } from '../../ui/labels';
import { BEACH_OVERLOOK_CLIFF } from '../../world/expedition-beach-overlook';
import { UPPER_PIER_NET } from '../../world/expedition-upper-pier';
import { Entity } from '../entity';
import type { Play } from '../play';

const COPY={
  ru:['Закрепить страховку','Канат закреплён.','Сначала спусти лестницу на Верхней пристани.'],
  tg:['Таноби бехатариро банд','Таноб маҳкам шуд.','Аввал нардбонро дар Бандари боло поён деҳ.'],
  en:['Secure the safety line','The rope is secure.','Lower the ladder at the Upper Pier first.'],
} as const;

export class BeachSafety extends Entity {
  constructor(tx:number,ty:number){
    super();this.x=tx*TILE;this.y=ty*TILE;
  }

  secured(p:Pick<Play,'save'>):boolean {
    return (p.save.flags[BEACH_OVERLOOK_CLIFF]??0)>0;
  }

  private beside(p:Play):boolean {
    const q=p.player;
    return !p.modal&&q.state==='normal'&&q.onGround&&!q.inWater
      &&Math.abs(q.cx-this.cx)<=25&&Math.abs(q.bottom-this.y-TILE)<=2;
  }

  override update(p:Play):void {
    if(this.secured(p)||!this.beside(p)||!p.input.pressed('up'))return;
    const c=COPY[p.game.settings.lang];
    if((p.save.flags[UPPER_PIER_NET]??0)<=0){p.toastMsg(c[2],'#c8ac87');return;}
    p.save.flags[BEACH_OVERLOOK_CLIFF]=1;
    p.autosave();
    sound.sfx('hook',.84,.68);
    p.toastMsg(c[1],'#afd1bf');
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const fixed=this.secured(p);
    c.fillStyle='#0c1920';c.fillRect(x-2,y+4,23,11);
    c.fillStyle='#46555b';c.fillRect(x+1,y+2,16,9);
    c.fillStyle='#758b80';c.fillRect(x+2,y+2,13,2);
    c.fillStyle='#ceb489';c.fillRect(x+3,y+5,2,2);c.fillRect(x+13,y+6,2,2);
    c.fillStyle='#775c42';c.fillRect(x+14,y-1,3,6);c.fillRect(x+12,y-3,6,2);
    if(fixed){
      c.fillStyle='#c29d69';
      for(let i=0;i<35;i++)c.fillRect(x+16+i,y-1-Math.floor(i/14),2,2);
      c.fillStyle='#efd29a';c.fillRect(x+47,y-6,4,7);
      c.fillStyle='#a07a55';c.fillRect(x+47,y+1,3,15);
      c.fillStyle='#bd9a6d';c.fillRect(x+48,y+1,1,15);
    }else{
      c.strokeStyle='#bd9b69';c.lineWidth=2;
      c.beginPath();c.ellipse(x+23,y+8,7,4,0,0,2*Math.PI);c.stroke();
      c.beginPath();c.ellipse(x+23,y+8,4,2,0,0,2*Math.PI);c.stroke();
    }
    if(!fixed&&this.beside(p))promptLabel(p,x+8,y-18,COPY[p.game.settings.lang][0],p.game.input.device==='touch'?null:'↑',1,true);
  }
}

export class BeachShoreWindow extends Entity {
  constructor(tx:number,ty:number,readonly mark:number) {
    super();this.x=tx*TILE;this.y=ty*TILE;
  }

  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void {
    // A row of small arched sightlines cut through the retaining wall, with
    // the repeated stonework but distinct shutters/white route stripe.
    const top=y-27;
    // The old viewing hoods sit on the very deck the player walks on.
    // The far hood straddles the corner: its right post continues to the
    // lower brace while the left foot stays on the upper stone.
    for(const [dx,span] of [[-14,57],[29,this.mark===2?89:57]] as const){
      c.fillStyle='#242831';c.fillRect(x+dx,top+48,5,span);
      c.fillStyle='#615344';c.fillRect(x+dx+1,top+49,2,span-3);
      c.fillStyle='#a18b6c';c.fillRect(x+dx,top+46,5,3);
      c.fillStyle='#4c5052';c.fillRect(x+dx-2,top+46+span,9,4);
    }
    c.fillStyle='#403831';
    for(let i=0;i<6;i++){
      c.fillRect(x-14+i*4,top+66+i*4,6,2);
      c.fillRect(x+29-i*4,top+66+i*4,6,2);
    }
    c.fillStyle='#283137';
    c.fillRect(x-18,top+15,51,37);c.fillRect(x-14,top+9,44,13);
    c.fillRect(x-9,top+4,34,11);c.fillRect(x-2,top+1,20,7);
    c.fillStyle='#526464';
    c.fillRect(x-14,top+15,3,33);c.fillRect(x-10,top+9,4,8);
    c.fillRect(x-6,top+5,6,5);c.fillRect(x-1,top+2,18,3);
    c.fillStyle='#122a35';c.fillRect(x-8,top+16,33,31);
    c.fillRect(x-4,top+11,25,7);c.fillRect(x+1,top+8,15,5);
    c.fillStyle=this.mark===2?'#41747c':'#285761';
    c.fillRect(x-7,top+30,31,16);c.fillRect(x-1,top+26,14,3);
    c.fillStyle='#1c3645';c.fillRect(x+3,top+39,21,4);c.fillRect(x+7,top+41,2,5);c.fillRect(x+18,top+41,2,5);
    c.fillStyle='#9c876b';
    c.fillRect(x-16,top+48,47,3);c.fillRect(x-13,top+51,43,2);
    if(this.mark===0){
      c.fillStyle='#6b5b50';c.fillRect(x-6,top+19,9,27);c.fillRect(x-5,top+22,2,23);
    }else if(this.mark===1){
      c.fillStyle='#8d7658';c.fillRect(x+5,top+14,3,32);c.fillRect(x-7,top+28,31,2);
    }else{
      c.fillStyle='#f0dda9';
      c.fillRect(x+25,top+40,6,2);c.fillRect(x+28,top+38,2,6);c.fillRect(x+26,top+44,5,2);
    }
  }
}
