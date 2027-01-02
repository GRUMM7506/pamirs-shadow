import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { promptLabel } from '../../ui/labels';
import { WATER_GAUGE_WEST } from '../../world/expedition-water-gauge';
import { FANN_SALT_LIFT_BRAKE } from '../../world/fann-salt-lift';
import { Entity } from '../entity';
import type { Play } from '../play';

const COPY = {
  ru: ['Потянуть сухую верёвку','Скоба над стеклом поднялась.','Сначала сними тормоз в соляной шахте.'],
  tg: ['Ресмони хушкро каш','Чангаки болои шиша боло рафт.','Аввал тормози нақби намакро кушо.'],
  en: ['Pull the dry rope','The bracket above the glass has lifted.','Release the salt-shaft brake first.'],
} as const;

export class WaterGaugeRope extends Entity {
  constructor(tx: number, ty: number) {
    super();
    this.x=tx*TILE;
    this.y=ty*TILE;
  }

  raised(p: Pick<Play,'save'>): boolean {
    return (p.save.flags[WATER_GAUGE_WEST]??0)>0;
  }

  private beside(p: Play): boolean {
    const courier=p.player;
    return !p.modal && courier.state==='normal' && courier.onGround && !courier.inWater &&
      Math.abs(courier.cx-this.cx)<=25 && Math.abs(courier.bottom-(this.y+TILE))<=2;
  }

  override update(p: Play): void {
    if (this.raised(p) || !this.beside(p) || !p.input.pressed('up')) return;
    const copy=COPY[p.game.settings.lang];
    if ((p.save.flags[FANN_SALT_LIFT_BRAKE]??0)<=0) {
      p.toastMsg(copy[2],'#c6aa8f');
      return;
    }
    p.save.flags[WATER_GAUGE_WEST]=1;
    p.autosave();
    p.toastMsg(copy[1],'#a0d4c7');
    sound.sfx('lever');
  }

  override render(c: CanvasRenderingContext2D,p: Play,x: number,y: number): void {
    const raised=this.raised(p), glassX=x-50, glassY=y-56, panelW=72;
    // Glass, not another mouth: reflections and four strong jambs keep the
    // glimpse of the lower pier in the background, as the route bends here.
    c.fillStyle='#25363b';c.fillRect(glassX-3,glassY,panelW+6,45);
    c.fillStyle='#576d66';c.fillRect(glassX,glassY+2,panelW,40);
    c.fillStyle='#183641';c.fillRect(glassX+3,glassY+5,panelW-6,34);
    c.fillStyle='#275463';c.fillRect(glassX+4,glassY+18,panelW-8,19);
    c.fillStyle='#193945';c.fillRect(glassX+4,glassY+24,panelW-8,1);
    c.fillRect(glassX+4,glassY+35,panelW-8,2);
    c.fillStyle='#302e32';c.fillRect(glassX+10,glassY+27,44,4);
    for (const dx of [15,30,49]) c.fillRect(glassX+dx,glassY+28,3,11);
    c.fillStyle='#927a69';c.fillRect(glassX+11,glassY+27,41,1);
    c.fillStyle='#a7af9a';c.fillRect(glassX+46,glassY+16,1,11);
    c.fillStyle='#dec592';c.fillRect(glassX+45,glassY+17,4,4);
    c.fillStyle='#dcab75';c.fillRect(glassX+46,glassY+18,2,1);
    c.fillStyle='#455c5a';c.fillRect(glassX+34,glassY+5,3,33);
    c.fillStyle='rgba(194,222,212,.25)';
    for(let i=0;i<7;i++) {
      c.fillRect(glassX+9+i,glassY+20-i,1,3);
      c.fillRect(glassX+48+i,glassY+20-i,1,2);
    }
    c.fillStyle='#312e31';c.fillRect(x+4,y-66,10,42);
    c.fillStyle='#66504a';c.fillRect(x+5,y-64,2,38);
    c.fillStyle='#9c785e';c.fillRect(x+9,y-60,1,62);
    c.fillStyle=raised?'#9bd3bc':'#b59170';
    c.fillRect(x+6,y-(raised?52:30),8,4);
    c.fillStyle='#c7a183';c.fillRect(x+7,y+1,5,4);
    if (!raised && this.beside(p)) {
      promptLabel(p,x+8,y-17,COPY[p.game.settings.lang][0],p.game.input.device==='touch'?null:'↑',1,true);
    }
  }
}
