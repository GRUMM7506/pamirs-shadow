import {T} from '../../engine/tilemap';
import {ASHT_SALT_WORDS} from '../../story/expedition-asht-salt';
import {ASHT_SALT_LAYOUT,isAuthoredAshtSalt} from '../../world/asht-salt-route';
import {ASHT_CAMP_WORDS} from '../../story/expedition-asht-camp';
import {ASHT_CAMP_LAYOUT,isAuthoredAshtCamp} from '../../world/asht-camp-route';
import {atlas,expedition} from '../../world/expedition-mode';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { ASHT_WATER as A } from '../../world/asht-water';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

export type WaterPart = 'pin' | 'valve' | 'trough';

const BRASS = '#d8a25a';
const FOAM = '#bce6c0';
const WATER = '#60b8a8';
const WARN = '#ffda98';

/** Чека в рассоле и кран отдельной цистерны. Рассол в поилку не попадает. */
export class AshtWater extends Entity {
  private opened = 0;

  constructor(tx: number, ty: number, readonly part: WaterPart, p: Play) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.opened = this.flowing(p) ? 1 : 0;
  }

  private campTrough(p:Play):boolean {
    const [x,y]=ASHT_CAMP_LAYOUT.trough;
    return this.part==='trough'&&expedition&&!atlas&&!p.rush&&!!p.def&&isAuthoredAshtCamp(p.def)&&this.x===x*TILE&&this.y===y*TILE;
  }

  private authoredSalt(p:Play):boolean {
    return this.part!=='trough'&&expedition&&!atlas&&!p.rush&&!!p.def&&isAuthoredAshtSalt(p.def);
  }

  private saltAnchor():boolean {
    if(this.part==='trough')return false;
    const [x,y]=ASHT_SALT_LAYOUT[this.part];
    return this.x===x*TILE&&this.y===y*TILE;
  }

  private flowing(p:Play):boolean {
    return this.campTrough(p)||this.authoredSalt(p)?(p.save.flags[A.flowing]??0)>0:!!p.save.flags[A.flowing];
  }

  private saltReach(p:Play):boolean {
    if(!this.saltAnchor())return false;
    const pl=p.player;
    if(pl.state!=='normal'||Math.abs(pl.cx-this.cx)>24)return false;
    const x=this.x+(this.part==='pin'?9:5),y=this.y+(this.part==='pin'?8:4);
    // Use the post-movement head position, not merely the previous frame swimming bit.
    if(this.part==='pin'){
      if(!p.has('swim')||!pl.swimming||p.map.at(pl.cx,pl.y+2)!==T.WATER||
        p.map.at(pl.cx,pl.cy)!==T.WATER||p.map.at(x,y)!==T.WATER||Math.abs(pl.cy-y)>20)return false;
    }else if(!pl.onGround||pl.inWater||pl.bottom!==this.y+TILE||
      !p.map.solidRect(pl.body.x,pl.bottom,1,1)||!p.map.solidRect(pl.body.x+pl.body.w-1,pl.bottom,1,1))return false;
    const dx=x-pl.cx,dy=y-pl.cy,count=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3));
    for(let i=1;i<=count;i++){
      if(p.map.solidRect(pl.cx+dx*i/count,pl.cy+dy*i/count,1,1))return false;
    }
    return true;
  }

  private near(p: Play): boolean {
    const pl = p.player;
    if(this.authoredSalt(p))return this.saltReach(p);
    if(this.campTrough(p))return pl.onGround&&!pl.inWater&&pl.bottom===this.y+TILE&&Math.abs(pl.cx-this.cx)<26;
    if (this.part === 'pin') return pl.swimming && Math.abs(pl.cx - this.cx) < 22 && Math.abs(pl.cy - this.cy) < 20;
    return pl.onGround && Math.abs(pl.cx - this.cx) < 26 && Math.abs(pl.bottom - (this.y + this.h)) < 10;
  }

  private label(p: Play): string | null {
    const f = p.save.flags;
    if(this.authoredSalt(p)){
      if(!this.saltAnchor()||this.flowing(p)||(f[A.quest]??0)>=2)return null;
      const words=ASHT_SALT_WORDS[p.game.settings.lang];
      if(this.part==='pin')return (f[A.pin]??0)>0?null:f[A.quest]===1?words.takePin:words.inspectPin;
      return f[A.quest]===1&&(f[A.pin]??0)>0?words.fitPin:words.inspectValve;
    }
    if(this.campTrough(p))return ASHT_CAMP_WORDS[p.game.settings.lang].trough;
    if (this.part === 'pin') return f[A.pin] ? null : f[A.quest] ? 'Взять чеку' : 'Осмотреть чеку';
    if (this.part === 'valve') return f[A.flowing] ? null : f[A.pin] ? 'Поставить чеку и открыть' : 'Осмотреть кран';
    return null;
  }

  override update(p: Play): void {
    const f = p.save.flags;
    if (this.flowing(p) && this.opened < 1) this.opened = Math.min(1, this.opened + 0.035);
    if (p.modal || !this.near(p) || !this.label(p) || !p.input.pressed('up')) return;
    p.input.consume();
    if(this.authoredSalt(p)){
      const words=ASHT_SALT_WORDS[p.game.settings.lang];
      if(f[A.quest]!==1){p.toastMsg(words.noErrand,WARN);return;}
      if(this.part==='pin'){
        f[A.pin]=1;
        p.toastMsg(words.found,FOAM);
      }else if((f[A.pin]??0)<=0){p.toastMsg(words.loose,WARN);return;}
      else{
        f[A.flowing]=1;
        sound.sfx('splash',0.9,0.3);
        p.toastMsg(words.running,FOAM);
      }
      sound.sfx('lever');
      p.autosave();
      return;
    }
    if(this.campTrough(p)){
      const words=ASHT_CAMP_WORDS[p.game.settings.lang],flowing=this.flowing(p);
      p.toastMsg(flowing?words.wet:words.dry,flowing?FOAM:WARN);
      return;
    }
    if (!f[A.quest]) {
      p.toastMsg('Умед у загона знает, что здесь случилось.', WARN);
      return;
    }
    if (this.part === 'pin') {
      f[A.pin] = 1;
      sound.sfx('lever');
      p.toastMsg('Чека на руках. Всплыви и вернись к крану на настиле правого берега.', FOAM);
    } else if (!f[A.pin]) {
      p.toastMsg('Рукоять не держится без круглой чеки. Она лежит в озере слева.', WARN);
      return;
    } else {
      f[A.flowing] = 1;
      sound.sfx('lever');
      sound.sfx('splash', 0.9, 0.3);
      p.toastMsg('Вода пошла по желобу к загону. Вернись к Умеду.', FOAM);
    }
    p.autosave();
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const scopedSalt=this.authoredSalt(p);
    if(scopedSalt&&!this.saltAnchor())return;
    const rect = (c: string, dx: number, dy: number, w: number, h: number) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x + dx), Math.round(y + dy), w, h);
    };
    if (this.part === 'pin') {
      if(scopedSalt){
        if((p.save.flags[A.pin]??0)>0||this.flowing(p)||(p.save.flags[A.quest]??0)>=2)return;
      }else if(p.save.flags[A.pin])return;
      const blink = this.t % 100 < 12;
      // Солёный налёт на гальке. Скоба получается из контура, а не светлой плитки.
      rect('#44757a', 0, 12, 17, 4);
      rect('#77928b', 1, 12, 13, 1);
      rect('#79564c', 10, 8, 14, 3);
      rect(BRASS, 12, 7, 12, 2);
      ctx.strokeStyle = blink ? '#fff1bd' : BRASS;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(Math.round(x + 9), Math.round(y + 8), 4, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (this.part === 'valve') {
      // Горловина земляной цистерны на сухом берегу и отдельный открытый жёлоб.
      rect('#463435', -24, 16, 4, 48);
      rect('#996a51', -24, 16, 1, 48);
      rect('#463435', 37, 16, 4, 48);
      rect('#996a51', 37, 16, 1, 48);
      rect('#3d3036', -23, 13, 29, 3);
      rect('#856052', -21, 12, 26, 2);
      // Силуэт глиняной цистерны: узкая горловина, округлые плечи, обвязанная шейка.
      const rim = [6, 8, 10, 13, 15, 17, 18, 18, 18, 17, 15, 13];
      for (let j = 0; j < rim.length; j++) {
        const w = rim[j]!;
        const py = -13 + j * 2;
        rect('#553841', -15 - w, py, 2 * w, 2);
        rect(j < 6 ? '#a5654a' : '#8a523f', -14 - w, py, w + 11, 2);
        rect(j < 6 ? '#cc9064' : '#b17052', -10 - w, py, 4, 2);
      }
      rect('#875339', -25, -16, 18, 4);
      rect('#d09267', -25, -17, 18, 2);
      rect('#463031', -22, -17, 12, 1);
      rect('#663e37', -30, -3, 29, 2);
      rect('#c58858', -30, -4, 26, 1);
      rect('#523a3a', -26, 5, 23, 1);
      rect('#b47c54', -25, 4, 18, 1);
      rect('#543a3e', 0, -6, 8, 18);
      rect('#9c6b50', 2, -5, 4, 15);
      rect('#765048', 7, 7, 45, 6);
      rect('#bf8562', 7, 7, 45, 1);
      rect('#3a3041', 10, 8, 40, 3);
      const d = Math.round(12 * this.opened);
      rect('#694140', 3, -15 - d, 4, 17);
      rect('#d19258', -3, -15 - d, 16, 4);
      rect('#fed18b', -2, -15 - d, 13, 1);
      rect(p.save.flags[A.pin] && this.opened > 0 ? FOAM : '#3b2c36', 5, -3 - d, 3, 2);
      if (this.opened > 0) {
        rect(WATER, 8, 9, Math.round(42 * this.opened), 2);
        rect(FOAM, 9 + (this.t >> 1) % Math.max(1, Math.floor(40 * this.opened)), 9, 3, 1);
      }
    } else {
      // Выход жёлоба у настоящего загона: вода остаётся после загрузки.
      rect('#684747', -35, -7, 22, 5);
      rect('#c18c66', -35, -8, 22, 2);
      rect('#67444b', -19, 9, 56, 7);
      rect('#473442', -22, 4, 62, 9);
      rect('#9f6e57', -22, 3, 62, 3);
      rect('#bd8c6b', -20, 13, 58, 2);
      for (const dx of [-17, 30]) {
        rect('#563a37', dx, 11, 4, 5);
        rect('#a16f4e', dx, 11, 1, 4);
      }
      rect('#9e6850', -17, 11, 47, 1);
      if (this.opened > 0) {
        rect(WATER, -14, -4, 3, 12);
        rect(WATER, -18, 6, 53, 3);
        rect(FOAM, -17 + (this.t >> 2) % 44, 6, 7, 1);
      }
    }
    const label = this.label(p);
    if (label && !p.modal && this.near(p)) prompt(p, this.cx, this.y - (this.part === 'pin' ? 12 : 31), label);
  }
}
