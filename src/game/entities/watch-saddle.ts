import {WATCH_SADDLE_WORDS as WORDS} from '../../story/expedition-watch-saddle';
import {isAuthoredWatchSaddle,WATCH_SADDLE_DONE,WATCH_SADDLE_LAYOUT,WATCH_SADDLE_BAG,watchSaddleReportReady} from '../../world/watch-saddle-route';
import {guidanceLocale,routeGuidanceEnabled,routeGuidanceMode} from '../route-guidance';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { promptLabel } from '../../ui/labels';
import { drawWatchBasket, drawWatchRingPulse, drawWatchSignal } from '../../gfx/expedition-watch-signal';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Eagle, Wolf, type Enemy } from './enemies';
import { prompt } from './items';

export {WATCH_SADDLE_DONE} from '../../world/watch-saddle-route';
const AMBER = '#ffd49a';
const GREEN = '#9fe1d0';
const RING = { x: 19 * TILE + TILE / 2, y: 6 * TILE + TILE / 2 };
type Stage = 'idle' | 'wolves' | 'ring' | 'eagles';

export class WatchSaddle extends Entity {
  private stage: Stage = 'idle';
  private wave: Enemy[] = [];

  constructor(tx: number, ty: number,readonly authored=false) {
    super();
    this.x = tx * TILE + TILE / 2;
    this.y = (ty + 1) * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(p.player.cx - this.x) < 26 && Math.abs(p.player.bottom - this.y) < 16;
  }

  private begin(p: Play, wave: Enemy[]): void {
    this.wave = wave;
    for (const enemy of wave) {
      enemy.challengeOnly = true;
      enemy.px = enemy.x;
      enemy.py = enemy.y;
      p.ents.push(enemy);
    }
  }

  private message(p:Play,key:keyof typeof WORDS,classic:string,color=AMBER):void{
    p.toastMsg(this.authored?guidanceLocale(p.game.settings.lang,WORDS[key]):classic,color);
  }

  override update(p: Play): void {
    if ((this.authored?(p.save.flags[WATCH_SADDLE_DONE]??0)>0:p.save.flags[WATCH_SADDLE_DONE]) || p.deathT > 0) return;
    const pl = p.player;
    if (this.stage === 'idle') {
      if (!this.near(p) || this.authored&&!pl.onGround || p.modal || !p.input.pressed('up')) return;
      p.input.consume();
      if (!p.has('hook')) {
        this.message(p,'needHook','Для верхнего фонаря нужна нить света.');
        return;
      }
      this.stage = 'wolves';
      this.begin(p,this.authored?WATCH_SADDLE_LAYOUT.wolves.map(([x,y])=>new Wolf(p,x,y)):[new Wolf(p,5,14),new Wolf(p,22,14)]);
      sound.sfx('lever');
      this.message(p,'wolves','1/2 · Отбей снежных волков у нижнего фонаря.');
    } else if (this.stage === 'ring') {
      const [rx,ry]=WATCH_SADDLE_LAYOUT.ring;
      const ring=this.authored?{x:(rx+.5)*TILE,y:(ry+.5)*TILE}:RING;
      if (pl.state !== 'hook' || pl.hookTarget?.x !== ring.x || pl.hookTarget.y !== ring.y ||
          Math.hypot(pl.cx - ring.x, pl.cy - ring.y) >= 27) return;
      this.stage = 'eagles';
      this.begin(p,this.authored?WATCH_SADDLE_LAYOUT.eagles.map(([x,y])=>new Eagle(p,x,y)):[new Eagle(p,23,6),new Eagle(p,26,7)]);
      sound.sfx('lever');
      this.message(p,'eagles','2/2 · Верхний фонарь зажжён. Отбей беркутов.');
    } else if (this.wave.every((e) => e.dead)) {
      const defeated = this.wave.every((e) => e.hp <= 0);
      this.wave = [];
      if (!defeated) {
        this.stage = 'idle';
        this.message(p,'abort','Дозор прерван. Начни снова у нижнего фонаря.');
      } else if (this.stage === 'wolves') {
        this.stage = 'ring';
        this.message(p,this.authored&&routeGuidanceMode(p.save.routeGuidance)==='help'?'ringHelp':'ring','Прыгни с настила и зацепи верхнее кольцо нитью.');
      } else {
        p.save.flags[WATCH_SADDLE_DONE] = 1;
        p.save.coins += 20;
        p.autosave();
        sound.sfx('gate');
        this.message(p,'reward','Оба фонаря горят. Дозор принят. +20 монет',GREEN);
      }
    }
  }

  private authoredPresentation(p:Play):boolean{
    return this.authored&&routeGuidanceEnabled(!!p.rush)&&this.x===(WATCH_SADDLE_LAYOUT.watch[0]+.5)*TILE&&
      this.y===(WATCH_SADDLE_LAYOUT.watch[1]+1)*TILE&&
      isAuthoredWatchSaddle(p.def);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if(this.authoredPresentation(p)){
      const done=(p.save.flags[WATCH_SADDLE_DONE]??0)>0;
      drawWatchSignal(ctx,x,y,done?'recorded':this.stage==='idle'?'banked':'watch',p.time);
      const [lx,ly]=WATCH_SADDLE_LAYOUT.lamp;
      drawWatchSignal(ctx,x+(lx+.5)*TILE-this.x,y+(ly+1)*TILE-this.y,
        done?'recorded':this.stage==='eagles'?'watch':'banked',p.time,true);
      if(!done&&this.stage==='ring'){
        const [rx,ry]=WATCH_SADDLE_LAYOUT.ring;
        drawWatchRingPulse(ctx,x+(rx+.5)*TILE-this.x,y+(ry+.5)*TILE-this.y,p.time);
      }
      if(!this.near(p))return;
      const lang=p.game.settings.lang;
      if(done)promptLabel(p,x,y-49,guidanceLocale(lang,WORDS.done),null);
      else if(this.stage==='idle')prompt(p,x,y-49,guidanceLocale(lang,WORDS.action));
      else if(this.stage==='ring'){
        const mode=routeGuidanceMode(p.save.routeGuidance);
        if(mode!=='explore')promptLabel(p,x,y-49,guidanceLocale(lang,mode==='help'?WORDS.ringHelp:WORDS.ring),null);
      }
      return;
    }
    const done = !!p.save.flags[WATCH_SADDLE_DONE];
    this.lantern(ctx, x, y - 21, this.stage !== 'idle' || done ? AMBER : '#9ba7b1');
    const upper = done ? GREEN : this.stage === 'eagles' ? AMBER
      : this.stage === 'ring' && p.time % 42 < 28 ? '#fff6cd' : '#8a99a2';
    this.lantern(ctx, x + (23 * TILE + 8 - this.x), y - 122, upper);
    if (!this.near(p)) return;
    if (done) promptLabel(p, x - 61, y - 39, 'Оба фонаря горят', null);
    else if (this.stage === 'idle') prompt(p, x - 64, y - 39, 'Начать дозор (2 волны)');
    else if (this.stage === 'ring') promptLabel(p, x - 70, y - 39, 'К верхнему кольцу', null);
  }

  private lantern(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
    ctx.fillStyle = '#252c3e';
    ctx.fillRect(x - 5, y + 7, 11, 2);
    ctx.fillRect(x - 4, y - 5, 9, 13);
    ctx.fillRect(x - 6, y - 4, 13, 2);
    ctx.fillStyle = '#987a66';
    ctx.fillRect(x - 2, y - 7, 5, 2);
    ctx.fillStyle = color;
    ctx.fillRect(x - 2, y - 2, 5, 8);
    ctx.fillStyle = '#524653';
    ctx.fillRect(x, y - 2, 1, 8);
  }

  override lights(p: Play): void {
    if(this.authoredPresentation(p)){
      const done=(p.save.flags[WATCH_SADDLE_DONE]??0)>0, color=done?GREEN:AMBER;
      if(done||this.stage!=='idle')p.lightLayer.add(this.x,this.y-29,39,color,.43);
      if(done||this.stage==='eagles'){
        const [lx,ly]=WATCH_SADDLE_LAYOUT.lamp;p.lightLayer.add((lx+.5)*TILE,(ly+1)*TILE-20,48,color,.53);
      }
      return;
    }
    const done = !!p.save.flags[WATCH_SADDLE_DONE];
    if (done || this.stage !== 'idle') p.lightLayer.add(this.x, this.y - 20, 37, AMBER, 0.44);
    if (done || this.stage === 'eagles' || this.stage === 'ring')
      p.lightLayer.add(23 * TILE + 8, this.y - 122, 43, done ? GREEN : AMBER, 0.5);
  }
}


/** Only the optional manual release records the atlas's existing basket proof. */
export class WatchSaddleBasket extends Entity {
  constructor(tx:number,ty:number){
    super();
    this.x=(tx+.5)*TILE;
    this.y=(ty+1)*TILE;
  }

  private near(p:Play):boolean{
    return p.player.onGround&&p.player.state==='normal'&&Math.abs(p.player.cx-this.x)<25&&
      Math.abs(p.player.bottom-this.y)<1;
  }

  override update(p:Play):void{
    if(p.deathT>0||p.modal||!this.near(p)||!p.input.pressed('up')||(p.save.flags[WATCH_SADDLE_BAG]??0)>0)return;
    p.input.consume();
    if(!watchSaddleReportReady(p.save)){
      p.toastMsg(guidanceLocale(p.game.settings.lang,(p.save.flags[WATCH_SADDLE_DONE]??0)>0?WORDS.needReport:WORDS.basketLocked),AMBER);
      return;
    }
    p.save.flags[WATCH_SADDLE_BAG]=1;
    p.autosave();
    sound.sfx('lever');
    p.toastMsg(guidanceLocale(p.game.settings.lang,WORDS.basketReleased),GREEN);
  }

  override render(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const released=(p.save.flags[WATCH_SADDLE_BAG]??0)>0;
    drawWatchBasket(ctx,x,y,released);
    if(!released&&this.near(p)&&watchSaddleReportReady(p.save))
      prompt(p,x,y-34,guidanceLocale(p.game.settings.lang,WORDS.basketAction));
  }
}
