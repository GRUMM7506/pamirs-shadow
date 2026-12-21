import {ropeMarksLinked,TRAIL_ROPE_COPY} from '../../story/expedition-trail-rope';
import {isAuthoredTrailRope,ROPE_CLEAT} from '../../world/trail-rope-fixture';
import {TRAIL_MIRROR_COPY} from '../../story/expedition-trail-mirror';
import {isAuthoredTrailMirror,MIRROR_EMITTER,MIRROR_RECEIVERS} from '../../world/trail-mirror-ray';
import {RIM_COPY} from '../../story/expedition-trail-fault';
import {FAULT_RIM_SURVEY_TICKS,isAuthoredTrailFault} from '../../world/trail-fault-rim';
import {CHALK_COPY} from '../../story/expedition-trail-marks';
import {isAuthoredTrailMarks,MARKS_CHALK} from '../../world/marks-chalk';
import {routeGuidanceMode} from '../route-guidance';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { actionLabel } from '../../engine/input';
import { T } from '../../engine/tilemap';
import { disc, line, ring } from '../../gfx/bossfx';
import { drawText } from '../../gfx/font';
import { promptLabel } from '../../ui/labels';
import { FANN_RIM_DRY_DX, FANN_RIM_DRY_W, FANN_TRAIL as F } from '../../world/fann-trail';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

export type FannTrailPart = 'chalk' | 'rim' | 'mirror' | 'rope' | 'ledger';
const AMBER = '#ffd99a';
const BLUE = '#a8dfdd';
const INK = '#181724';
const STONE = '#39334a';
const STONE_L = '#706678';
const CHALK = '#c6d2bd';
const MARK_FRAMES = 20;
const SURVEY_FRAMES = 8;
// Центры вырубленных углублений, относительно основания зеркала.
const MIRROR_X = MIRROR_RECEIVERS.map(receiver=>receiver.x);
const MIRROR_Y = MIRROR_RECEIVERS.map(receiver=>receiver.y);

/** Обломок выходит из пола: рваные грани, тёмная щель и светлая кромка породы. */
function rock(ctx: CanvasRenderingContext2D, x: number, y: number, wide = false): void {
  const w = wide ? 5 : 0;
  ctx.fillStyle = INK;
  ctx.fillRect(x - 13 - w, y - 18, 39 + w * 2, 29);
  ctx.fillRect(x - 7 - w, y - 29, 28 + w, 42);
  ctx.fillRect(x - 17 - w, y + 8, 48 + w * 2, 8);
  ctx.fillStyle = STONE;
  ctx.fillRect(x - 10 - w, y - 17, 35 + w * 2, 25);
  ctx.fillRect(x - 5 - w, y - 26, 25 + w, 37);
  ctx.fillRect(x - 14 - w, y + 9, 44 + w * 2, 6);
  ctx.fillStyle = '#494056';
  line(ctx, x - 5 - w, y - 26, x + 14, y - 26, 2);
  line(ctx, x - 11 - w, y - 14, x - 5 - w, y - 24, 2);
  ctx.fillStyle = STONE_L;
  line(ctx, x - 4 - w, y - 26, x + 9, y - 27);
  line(ctx, x - 12 - w, y + 9, x - 4, y + 7);
  ctx.fillStyle = '#24202f';
  line(ctx, x + 16, y - 23, x + 12, y - 14);
  line(ctx, x + 12, y - 14, x + 18, y - 6);
  line(ctx, x + 18, y - 6, x + 12, y + 10);
  line(ctx, x - 11 - w, y + 3, x - 1, y + 1);
  ctx.fillRect(x + 25, y + 11, 2, 4);
  ctx.fillStyle = '#5c5267';
  ctx.fillRect(x - 7, y - 21, 3, 1);
  ctx.fillRect(x + 2, y + 10, 4, 1);
}

/** Насечки лежат в породе; края неодинаковые, как у настоящего мела и сколов. */
function cuts(ctx: CanvasRenderingContext2D, x: number, y: number, count: number, color: string): void {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = '#171623';
    line(ctx, x + i * 6 + 1, y + 1, x + i * 6 - 1, y + 7, 2);
    ctx.fillStyle = color;
    line(ctx, x + i * 6, y, x + i * 6 - 2, y + 6);
    ctx.fillRect(x + i * 6 - 1, y + 2, 2, 2);
  }
}

/** Тёмная ниша в общей стене, не отдельная табличка. */
function mirrorNiche(ctx: CanvasRenderingContext2D, x: number, y: number, n: number, lit: boolean): void {
  ctx.fillStyle = '#2b263c';
  ctx.fillRect(x - 12, y - 7, 23, 15);
  ctx.fillRect(x - 8, y - 11, 16, 23);
  ctx.fillStyle = INK;
  ctx.fillRect(x - 8, y - 5, 16, 14);
  ctx.fillRect(x - 5, y - 8, 11, 19);
  ctx.fillStyle = '#61556e';
  line(ctx, x - 11, y - 6, x - 6, y - 10);
  line(ctx, x - 6, y - 10, x + 3, y - 9);
  ctx.fillStyle = '#494355';
  line(ctx, x + 8, y - 3, x + 10, y + 7);
  if (n === 0) {
    ctx.fillStyle = lit ? '#90b9c7' : '#425669';
    line(ctx, x - 1, y - 6, x - 3, y + 1);
    line(ctx, x - 3, y + 1, x + 1, y + 6);
    ctx.fillRect(x + 2, y + 9, 1, 4);
  } else {
    cuts(ctx, x - (n === 2 ? 2 : 0), y - 4, n, lit ? CHALK : '#777484');
  }
  ctx.fillStyle = lit ? '#b2c9bf' : '#575164';
  ctx.fillRect(x - 8, y + 10, 7, 1);
}

export class FannTrail extends Entity {
  private warm = 0;
  private chalkFrame=-1;
  /** Разведка обвала живёт только в комнате; в слот пишется уже проверенная опора. */
  private surveyed = false;
  private wetNotice = false;
  /** Поворот между попытками. Подтверждённый поворот восстанавливается из флага. */
  private angle = 0;
  private reflectionT = 0;

  constructor(tx: number, ty: number, readonly part: FannTrailPart,private readonly authoredChalk=false,private readonly authoredRim=false,private readonly authoredMirror=false,private readonly authoredRope=false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(this.cx - p.player.cx) < 38 && Math.abs(this.cy - p.player.cy) < 26;
  }

  /** Постоянный ореол освещает метки; проверка зеркала требует направить свет рукой. */
  private directedLight(p: Play): boolean {
    return p.lighting && (!p.perk('starjump') || p.input.down('light'));
  }

  private set(p: Play, flag: string, text: string): void {
    p.save.flags[flag] = 1;
    p.autosave();
    sound.sfx('lever');
    p.toastMsg(text, BLUE);
  }

  private onDryRim(p: Play): boolean {
    const pl = p.player;
    const left = this.x + FANN_RIM_DRY_DX * TILE;
    const floor = this.y + TILE;
    // Достаточно широкая полка для шага со стиком. Люк, пролёт над ним и вода не подходят.
    if (!pl.onGround || pl.inWater || Math.abs(pl.bottom - floor) > 1 ||
      pl.body.x < left || pl.body.x + pl.body.w > left + FANN_RIM_DRY_W * TILE) return false;
    for (let i = 0; i < FANN_RIM_DRY_W; i++)
      if (p.map.get(Math.floor(left / TILE) + i, Math.floor(floor / TILE)) !== T.SOLID) return false;
    return true;
  }

  private clearSight(p:Play,tx:number,ty:number):boolean {
    return this.clearRay(p,p.player.cx,p.player.cy,tx,ty);
  }

  private clearRay(p:Play,fromX:number,fromY:number,toX:number,toY:number):boolean {
    const dx=toX-fromX,dy=toY-fromY,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
    for(let i=1;i<=steps;i++)if(p.map.solidRect(fromX+dx*i/steps,fromY+dy*i/steps,1,1))return false;
    return true;
  }

  private seesChalk(p:Play):boolean {
    const hero=p.player;
    const tx=this.x+8,ty=this.y-3;
    if(Math.abs(hero.cx-tx)>=38||Math.abs(hero.bottom-(this.y+TILE))>2||!hero.onGround||
      hero.inWater||hero.state!=='normal'||!isAuthoredTrailMarks(p.def)||p.rush)return false;
    return this.clearSight(p,tx,ty);
  }

  private realTrailLight(p:Play):boolean {
    return p.lighting&&(p.perk('starjump')||(p.has('light')&&p.light>0&&p.input.down('light')));
  }

  private updateChalk(p:Play):void {
    const f=p.save.flags,frame=p.input.frame;
    if((f[F.chalk]??0)>0)return;
    if(p.modal||(f[F.quest]??0)<=0||!this.seesChalk(p)||!this.realTrailLight(p)){
      this.warm=0;this.chalkFrame=-1;return;
    }
    if(frame===this.chalkFrame)return; // one exposure per actual input update
    if(frame!==this.chalkFrame+1)this.warm=0; // a pause, release or lost input breaks the read
    this.chalkFrame=frame;
    if(++this.warm>=MARKS_CHALK.ticks)this.set(p,F.chalk,CHALK_COPY[p.game.settings.lang].read);
  }

  private rimSurveyVisible(p:Play):boolean {
    const px=this.x+16,py=this.y-8,hero=p.player;
    return isAuthoredTrailFault(p.def)&&!p.rush&&Math.abs(hero.cx-px)<42&&
      Math.abs(hero.cy-py)<30&&this.clearSight(p,px,py);
  }

  private rimDryEdgeVisible(p:Play):boolean {
    const x=this.x+(FANN_RIM_DRY_DX+FANN_RIM_DRY_W/2)*TILE,y=this.y+10;
    return Math.hypot(p.player.cx-x,p.player.cy-y)<150&&this.clearSight(p,x,y);
  }

  private rimCanRead(p:Play):boolean {
    const hero=p.player;
    return hero.onGround&&!hero.inWater&&hero.state==='normal'&&Math.abs(hero.bottom-(this.y+TILE))<=2&&
      this.rimSurveyVisible(p);
  }

  private updateAuthoredRim(p:Play):void {
    const f=p.save.flags,frame=p.input.frame,copy=RIM_COPY[p.game.settings.lang],hero=p.player;
    if((f[F.rim]??0)>0)return;
    if(!isAuthoredTrailFault(p.def)||p.rush||(f[F.quest]??0)<=0||(f[F.chalk]??0)<=0){
      this.surveyed=false;this.warm=0;this.chalkFrame=-1;return;
    }
    if(p.modal){
      this.warm=0;this.chalkFrame=-1;return;
    }
    if(!this.surveyed){
      if(!this.rimCanRead(p)||!this.realTrailLight(p)){
        this.warm=0;this.chalkFrame=-1;return;
      }
      if(frame===this.chalkFrame)return;
      if(frame!==this.chalkFrame+1)this.warm=0;
      this.chalkFrame=frame;
      if(++this.warm<FAULT_RIM_SURVEY_TICKS)return;
      this.surveyed=true;
      sound.sfx('blip',.8,.6);
      p.toastMsg(copy.glimpse,AMBER);
    }
    // Light discloses the survey, but does not certify a footing. Both
    // stone tiles support the full body, and no trapped water touches it.
    if(hero.state==='normal'&&this.onDryRim(p)&&
      !p.map.touches(hero.x,hero.y,hero.body.w,hero.body.h,T.WATER)){
      this.set(p,F.rim,copy.read);
    }
  }

  private mirrorCanUse(p:Play):boolean {
    const hero=p.player;
    return !p.modal&&isAuthoredTrailMirror(p.def)&&!p.rush&&hero.state==='normal'&&hero.onGround&&!hero.inWater&&
      Math.abs(hero.cx-this.cx)<34&&Math.abs(hero.bottom-(this.y+TILE))<=2&&
      this.clearSight(p,this.x+MIRROR_EMITTER.x,this.y+MIRROR_EMITTER.y);
  }

  private mirrorHasBeam(p:Play):boolean {
    // Unlike reading a mark, the reflected shot must be deliberately aimed even with Star.
    return p.has('light')&&p.input.down('light')&&p.lighting&&p.light>0;
  }

  private receiverClear(p:Play,angle:number):boolean {
    const receiver=MIRROR_RECEIVERS[angle]!;
    return this.clearRay(p,this.x+MIRROR_EMITTER.x,this.y+MIRROR_EMITTER.y,this.x+receiver.x,this.y+receiver.y);
  }

  private updateAuthoredMirror(p:Play):void {
    if(this.reflectionT>0)this.reflectionT--;
    const f=p.save.flags;
    if((f[F.aligned]??0)>0||!this.mirrorCanUse(p)||!p.input.pressed('up'))return;
    const held=p.input.down('light'),lit=this.mirrorHasBeam(p);
    p.input.consume();
    const copy=TRAIL_MIRROR_COPY[p.game.settings.lang];
    if((f[F.chalk]??0)<=0||(f[F.rim]??0)<=0){
      p.toastMsg(copy.missing,AMBER);return;
    }
    if(!held){
      this.angle=(this.angle+1)%MIRROR_RECEIVERS.length;
      this.reflectionT=0;
      sound.sfx('blip');
      p.toastMsg(copy.turned,AMBER);
      return;
    }
    if(!lit){p.toastMsg(p.has('light')?copy.empty:copy.needLight,AMBER);return;}
    if(!this.receiverClear(p,this.angle)){p.toastMsg(copy.blocked,AMBER);return;}
    this.reflectionT=54;
    if(this.angle===2){
      this.set(p,F.aligned,copy.aligned);
    }else p.toastMsg(this.angle===1?copy.single:copy.wet,AMBER);
  }

  private ropeCanUse(p:Play):boolean {
    const hero=p.player;
    return !p.modal&&isAuthoredTrailRope(p.def)&&!p.rush&&hero.state==='normal'&&hero.onGround&&!hero.inWater&&
      Math.abs(hero.cx-this.cx)<=30&&Math.abs(hero.bottom-(this.y+TILE))<=2&&
      !p.map.touches(hero.x,hero.y,hero.body.w,hero.body.h,T.WATER)&&
      this.clearSight(p,this.x+8,this.y-5);
  }

  private updateAuthoredRope(p:Play):void {
    const f=p.save.flags;
    if((f[F.rope]??0)>0||!this.ropeCanUse(p)||!p.input.pressed('up'))return;
    const copy=TRAIL_ROPE_COPY[p.game.settings.lang];
    p.input.consume();
    if((f[F.aligned]??0)<=0){
      p.toastMsg(copy.waiting,AMBER);
      return;
    }
    // The tied rope is the old proof. Its associated gate animates separately.
    this.set(p,F.rope,ropeMarksLinked()?copy.opening:copy.fixed);
  }

  private drawAuthoredRope(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const fixed=(p.save.flags[F.rope]??0)>0;
    const hookX=x+ROPE_CLEAT.x*TILE-this.x,hookY=y+ROPE_CLEAT.y*TILE-this.y;
    // Iron eye planted in the workdeck and a second shoe attached to the roof collar.
    ctx.fillStyle='#332f39';ctx.fillRect(x-4,y+11,25,5);ctx.fillRect(x+2,y-8,12,20);
    ctx.fillStyle='#8b7663';ctx.fillRect(x-3,y+11,23,1);ctx.fillRect(x+4,y-8,7,18);
    ctx.fillStyle='#d4ba98';ring(ctx,x+8,y-5,4);
    cuts(ctx,x+17,y-4,2,CHALK);
    ctx.fillStyle='#3b3338';ctx.fillRect(Math.round(hookX-12),Math.round(hookY-6),17,8);
    ctx.fillStyle='#9f896e';ctx.fillRect(Math.round(hookX-12),Math.round(hookY-6),16,2);
    if(fixed){
      for(const [color,width] of [[INK,3],['#c3aa82',1]] as const){
        ctx.fillStyle=color;
        line(ctx,x+8,y-5,hookX-6,y-15,width);
        line(ctx,hookX-6,y-15,hookX,hookY,width);
      }
      ctx.fillStyle=BLUE;
      ctx.fillRect(x+6,y-6,5,2);ctx.fillRect(Math.round(hookX-2),Math.round(hookY-2),4,2);
    }else{
      ctx.fillStyle=INK;disc(ctx,x+17,y+6,8);
      ctx.fillStyle='#bc9b73';ring(ctx,x+17,y+6,7);ring(ctx,x+17,y+6,4);
      line(ctx,x+8,y-5,x+13,y+2);line(ctx,x+19,y+10,x+24,y+13);
      if(this.ropeCanUse(p)){
        const copy=TRAIL_ROPE_COPY[p.game.settings.lang];
        prompt(p,x+8,y-24,p.game.input.device==='touch'?copy.touchTie:copy.tie);
      }
    }
  }

  override update(p: Play): void {
    if(this.authoredRope){this.updateAuthoredRope(p);return;}
    if(this.authoredMirror){this.updateAuthoredMirror(p);return;}
    if(this.authoredRim){this.updateAuthoredRim(p);return;}
    if(this.authoredChalk){this.updateChalk(p);return;}

    if (this.part === 'ledger') return;
    if (this.reflectionT > 0) this.reflectionT--;
    const f = p.save.flags;
    const near = this.near(p);
    const light = p.lighting && near;
    if (this.part === 'rope') {
      if (!near || !p.input.pressed('up') || f[F.rope]) return;
      p.input.consume();
      if (!f[F.aligned]) {
        p.toastMsg('Пока обход не отмечен лучом, верёвка ведёт только в тупик.', AMBER);
        return;
      }
      this.set(p, F.rope, 'Верёвка на двух новых креплениях. Верхняя решётка открыта: наверх, к Вадиму.');
      return;
    }
    if (this.part === 'mirror') {
      if (!near || !p.input.pressed('up') || f[F.aligned]) return;
      const checking = this.directedLight(p);
      p.input.consume();
      if (!f[F.chalk] || !f[F.rim]) {
        p.toastMsg('Сначала прочти обе старые метки. Без них не ясно, куда посылать луч.', AMBER);
      } else if (!checking) {
        this.angle = (this.angle + 1) % 3;
        this.reflectionT = 0;
        sound.sfx('blip');
        p.toastMsg(p.perk('starjump')
          ? 'Зеркало повёрнуто. Держи {light} и нажми {up}, чтобы проверить луч.'
          : 'Зеркало повёрнуто. Подсвети его чароғом и проверь отражение.', AMBER);
      } else if (this.angle !== 2) {
        this.reflectionT = 54;
        p.toastMsg(this.angle === 1 ? 'Луч на одинарной насечке. Это слепая штольня.' : 'Луч уходит в мокрый свод. На нём нет метки.', AMBER);
      } else {
        this.set(p, F.aligned, 'Луч лёг на две насечки. Сухой обход открыт. Закрепи верёвку в соседней шахте.');
      }
      return;
    }
    if (f[F[this.part]] || !f[F.quest]) return;
    if (this.part === 'rim') {
      if (!this.surveyed) {
        this.warm = light ? this.warm + 1 : 0;
        if (this.warm < SURVEY_FRAMES) return;
        this.surveyed = true;
        sound.sfx('blip', 0.8, 0.6);
        p.toastMsg('Блик выдаёт мокрую трещину. Проверь ногами сухой край с двумя насечками.', AMBER);
      }
      if (this.onDryRim(p)) {
        this.set(p, F.rim, 'Сухой каменный край держит. Две насечки ведут к спуску: теперь можно к зеркалу.');
      } else if (!this.wetNotice && p.player.inWater && p.player.cx < this.x - TILE && p.player.cx > this.x - 8 * TILE) {
        this.wetNotice = true;
        p.toastMsg('Мокрая грань уходит в воду. Сухой край с двумя насечками — по другую сторону спуска.', AMBER);
      }
      return;
    }
    this.warm = light ? this.warm + 1 : 0;
    if (this.warm >= MARK_FRAMES)
      this.set(p, F.chalk, 'Под стрелкой проступила приписка: «К выходу две насечки». У обвала проверь вторую метку.');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.part === 'ledger') {
      ctx.fillStyle = '#3e3544';
      ctx.fillRect(x - 3, y - 23, 32, 25);
      ctx.fillStyle = '#c0a992';
      ctx.fillRect(x, y - 21, 26, 19);
      drawText(ctx, f[F.quest] === 2 ? 'ОБХОД' : 'ОБМЕР', x + 13, y - 31, { align: 'center', color: AMBER });
      ctx.fillStyle = f[F.quest] === 2 ? '#457a6e' : '#8d5957';
      ctx.fillRect(x + 5, y - 17, f[F.quest] === 2 ? 16 : 9, 2);
      ctx.fillRect(x + 11, y - 15, 2, 9);
      if (f[F.quest] === 2) ctx.fillRect(x + 11, y - 7, 10, 2);
      return;
    }
    if (this.part === 'rope') {
      if(this.authoredRope){this.drawAuthoredRope(ctx,p,x,y);return;}
      const fixed = !!f[F.rope];
      // Скоба забита в старую крепь, бухта лежит на полке; ни один конец не висит сам по себе.
      ctx.fillStyle = INK;
      ctx.fillRect(x + 3, y - 10, 11, 8);
      ctx.fillStyle = '#76757b';
      ctx.fillRect(x + 5, y - 9, 7, 6);
      ctx.fillStyle = '#b6aa8a';
      ctx.fillRect(x + 6, y - 9, 5, 1);
      cuts(ctx, x + 17, y - 5, 2, CHALK);
      if (fixed) {
        ctx.fillStyle = INK;
        line(ctx, x + 8, y - 5, x + 36, y - 1, 3);
        line(ctx, x + 36, y - 1, x + 63, y - 8, 3);
        line(ctx, x + 63, y - 8, x + 63, y + 74, 3);
        ctx.fillStyle = '#b8aa88';
        line(ctx, x + 8, y - 5, x + 36, y - 1);
        line(ctx, x + 36, y - 1, x + 63, y - 8);
        line(ctx, x + 63, y - 8, x + 63, y + 74);
        ctx.fillStyle = '#6d6257';
        for (let n = 0; n < 13; n++) ctx.fillRect(x + 63, y - 3 + n * 6, 2, 2);
        ctx.fillStyle = '#b6b3a1';
        ctx.fillRect(x + 59, y - 10, 9, 3);
        ctx.fillStyle = BLUE;
        ctx.fillRect(x + 6, y - 5, 5, 2);
        ctx.fillRect(x + 61, y - 8, 5, 2);
      } else {
        ctx.fillStyle = INK;
        disc(ctx, x + 8, y + 5, 9);
        ctx.fillStyle = '#a89777';
        ring(ctx, x + 8, y + 5, 7);
        ring(ctx, x + 8, y + 5, 4);
        line(ctx, x + 8, y - 5, x + 14, y + 9);
        line(ctx, x + 14, y + 9, x + 23, y + 13);
        if (this.near(p)) prompt(p, x + 8, y - 24, 'Закрепить верёвку');
      }
      return;
    }
    if (this.part === 'mirror') {
      const solved = this.authoredMirror?(f[F.aligned]??0)>0:!!f[F.aligned];
      const angle = solved ? 2 : this.angle;
      const near=this.authoredMirror?this.mirrorCanUse(p):this.near(p);
      const clear=this.authoredMirror&&near&&this.receiverClear(p,angle);
      const beam=this.authoredMirror?clear&&this.mirrorHasBeam(p):solved||this.reflectionT>0||(near&&this.directedLight(p));
      const highlight=this.authoredMirror?(beam||(clear&&(solved||this.reflectionT>0))):beam;
      for (let i = 0; i < 3; i++) {
        const visible=!this.authoredMirror||!p.map.solidRect(this.x+MIRROR_X[i]!,this.y+MIRROR_Y[i]!,1,1);
        if(visible)mirrorNiche(ctx, x + MIRROR_X[i]!, y + MIRROR_Y[i]!, i, angle === i && highlight);
      }
      if (beam) {
        ctx.save();
        ctx.globalAlpha = solved ? 0.75 : 0.6;
        ctx.fillStyle = angle === 2 ? '#b8ece1' : '#d7bd8e';
        line(ctx, x + 8, y - 9, x + MIRROR_X[angle]!, y + MIRROR_Y[angle]!);
        ctx.globalAlpha *= 0.2;
        line(ctx, x + 9, y - 9, x + MIRROR_X[angle]! + 1, y + MIRROR_Y[angle]!, 2);
        ctx.restore();
      }
      // Отражающая пластина на железной оси, вбитой в низкий каменный выступ.
      ctx.fillStyle = INK;
      ctx.fillRect(x - 11, y + 9, 39, 7);
      ctx.fillRect(x - 6, y + 3, 30, 9);
      ctx.fillStyle = STONE;
      ctx.fillRect(x - 7, y + 9, 33, 5);
      ctx.fillRect(x - 4, y + 5, 25, 6);
      ctx.fillStyle = STONE_L;
      line(ctx, x - 5, y + 4, x + 16, y + 4);
      ctx.fillStyle = '#34343e';
      ctx.fillRect(x + 6, y - 4, 4, 14);
      ctx.fillStyle = INK;
      disc(ctx, x + 8, y - 9, 10);
      ctx.fillStyle = '#929d9d';
      disc(ctx, x + 8, y - 9, 8);
      ctx.fillStyle = '#455364';
      disc(ctx, x + 8, y - 8, 6);
      ctx.fillStyle = beam ? '#e2f4df' : '#b1c8bd';
      line(ctx, x + 2 + angle * 2, y - 14, x + 12 - angle * 2, y - 4, 2);
      ctx.fillStyle = '#a48e6b';
      ctx.fillRect(x - 4, y - 10, 3, 3);
      ctx.fillRect(x + 18, y - 10, 3, 3);
      if(!solved&&near){
        if(this.authoredMirror){
          const copy=TRAIL_MIRROR_COPY[p.game.settings.lang];
          const held=p.input.down('light');
          const words=p.game.input.device==='touch'?(held?copy.touchTest:copy.touchTurn):(held?copy.test:copy.turn);
          prompt(p,x+8,y-27,words);
        }else prompt(p,x+8,y-27,this.directedLight(p)?'Проверить луч':'Повернуть зеркало');
      }
      return;
    }

    const rim = this.part === 'rim';
    const sameFace=this.authoredChalk&&this.seesChalk(p);
    const seen = this.authoredChalk||this.authoredRim?(f[F[this.part]]??0)>0:!!f[F[this.part]];
    const revealed = seen || (rim && this.surveyed);
    const lighting = this.authoredRim?this.rimSurveyVisible(p)&&this.realTrailLight(p)
      :this.authoredChalk?sameFace&&this.realTrailLight(p):this.near(p)&&p.lighting;
    rock(ctx, x, y, rim);
    // Крупная старая стрелка видна и в темноте. Под ней — мелкая, до света почти стёртая запись.
    ctx.fillStyle = '#96876e';
    line(ctx, x + 6, y - 14, x - 6, y - 11, 2);
    line(ctx, x - 6, y - 11, x - 1, y - 17);
    line(ctx, x - 6, y - 11, x, y - 6);
    if (rim) {
      const showSurvey=!this.authoredRim||this.rimSurveyVisible(p);
      const showDry=!this.authoredRim||this.rimDryEdgeVisible(p);
      ctx.fillStyle = lighting || (revealed&&showSurvey) ? '#8faab5' : '#414d65';
      line(ctx, x + 19, y - 21, x + 14, y - 13);
      line(ctx, x + 14, y - 13, x + 20, y - 5);
      line(ctx, x + 20, y - 5, x + 14, y + 11);
      const drop = Math.floor(this.t / 5) % 13;
      ctx.fillRect(x + 16, y + 1 + drop, 1, 2);
      if(showSurvey)cuts(ctx, x - 8, y + 2, 1, revealed ? '#a8b6bc' : '#5c596c');
      const dry = x + FANN_RIM_DRY_DX * TILE;
      const dryCenter = dry + FANN_RIM_DRY_W * TILE / 2;
      ctx.fillStyle = seen&&showDry ? '#a8c6b5' : '#5c596c';
      ctx.fillRect(dry + 1, y + 15, FANN_RIM_DRY_W * TILE - 2, 1);
      if(showDry&&(!this.authoredRim||revealed))cuts(ctx, dryCenter - 3, y + 10, 2, revealed ? CHALK : '#656174');
      if (revealed&&showDry) {
        // Две отметки на самом несущем камне, а не над люком. Свет только показывает выбор.
        ctx.fillStyle = seen ? BLUE : '#a2b4ad';
        ctx.fillRect(dryCenter - 5, y + 20, 3, 2);
        ctx.fillRect(dryCenter + 1, y + 22, 3, 2);
      }
    } else if(!this.authoredChalk||(sameFace&&(seen||((f[F.quest]??0)>0&&lighting)))) {
      const alpha = revealed ? 1 : lighting ? 0.35 + 0.65 * this.warm / MARK_FRAMES : 0.15;
      ctx.save();
      ctx.globalAlpha = alpha;
      cuts(ctx, x + 1, y - 3, 2, CHALK);
      ctx.fillStyle = '#a9b8a5';
      ctx.fillRect(x - 5, y + 8, 2, 1);
      ctx.fillRect(x + 11, y + 6, 1, 1);
      ctx.restore();
    }
    if(this.authoredChalk){
      if(!seen&&sameFace&&!p.modal&&!lighting&&(f[F.quest]??0)>0&&routeGuidanceMode(p.save.routeGuidance)!=='explore'){
        const copy=CHALK_COPY[p.game.settings.lang];
        promptLabel(p,x+8,y-40,p.has('light')&&p.light<=0?copy.empty:copy.pale,null);
      }
    }else if(this.authoredRim){
      if(!revealed&&!p.modal&&!lighting&&this.rimCanRead(p)&&(f[F.quest]??0)>0&&(f[F.chalk]??0)>0&&
        routeGuidanceMode(p.save.routeGuidance)!=='explore'){
        const copy=RIM_COPY[p.game.settings.lang];
        promptLabel(p,x+8,y-40,p.has('light')&&p.light<=0?copy.empty:copy.pale,null);
      }
    }else if (!revealed && this.near(p) && !p.lighting)
      promptLabel(p, x + 8, y - 40, `Держи ${actionLabel(p.input, 'light')}`, null);
  }

  override lights(p: Play): void {
    if(this.part==='mirror'&&p.save.flags[F.aligned]){
      if(!this.authoredMirror)p.lightLayer.add(this.x+63,this.y-43,73,BLUE,0.4);
      else if((p.save.flags[F.aligned]??0)>0&&this.mirrorCanUse(p)&&this.receiverClear(p,2)&&this.mirrorHasBeam(p))
        p.lightLayer.add(this.x+63,this.y-43,33,BLUE,.25);
    }
    if (this.part === 'rim' && (this.surveyed || (this.authoredRim?(p.save.flags[F.rim]??0)>0:p.save.flags[F.rim]))&&
      (!this.authoredRim||this.rimDryEdgeVisible(p)))
      p.lightLayer.add(this.x + (FANN_RIM_DRY_DX + FANN_RIM_DRY_W / 2) * TILE, this.y + 13, 27, BLUE, 0.18);
  }
}
