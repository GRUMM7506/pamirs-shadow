import { actionLabel } from '../../engine/input';
import { promptLabel } from '../../ui/labels';
import { local } from '../../story/lost-address';
import { HISOR_WATCH_CHANGE_KEPT as WATCH } from '../../world/expedition-hisor-watch-change';
import { HISOR_SEAL_TRIAL_READ as READ } from '../../world/expedition-hisor-seal-test';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { frameIndex, NPC_CX, NPC_FY, npcSprite } from '../../gfx/npcsprites';
import { Entity } from '../entity';
import { NPCS } from '../lore';
import type { Play } from '../play';
import { prompt } from './items';

const RAW = 'hisor_pressure_seen';
const PULSE = 70;
const CHANNEL = 44;
const SHIFT = 78;

export class SealTrial extends Entity {
  pulse = 0;
  charge = 0;
  private requireRelease = false;
  private inputFrame = -1;
  private lightCancelRevision = -1;

  constructor(tx: number, ty: number, private readonly readOnRelease = false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 33;
  }

  override update(p: Play): void {
    if (p.save.flags[READ]) return;
    if(this.readOnRelease){
      const {frame,lightCancelRevision}=p.input;
      if((this.inputFrame>=0&&frame!==this.inputFrame+1)||
        (this.lightCancelRevision>=0&&lightCancelRevision!==this.lightCancelRevision)){
        this.charge=0;
        this.requireRelease=p.input.down('light');
      }
      this.inputFrame=frame;
      this.lightCancelRevision=lightCancelRevision;
    }
    if (p.modal) {
      if (this.readOnRelease) { this.charge = 0; this.requireRelease = true; }
      return;
    }
    // Player samples onGround before taking off; rising that same tick is not standing.
    const near = this.near(p) && (!this.readOnRelease ||
      p.player.onGround && p.player.body.vy >= 0 && p.player.state === 'normal');
    // Постоянный ореол нельзя погасить. Для него отпускание кнопки тоже завершает
    // намеренное удержание луча, а сама демонстрация затвора остаётся обязательной.
    const heldLight = p.lighting && (!p.perk('starjump') || p.input.down('light'));
    if (this.pulse > 0) {
      if (++this.pulse < PULSE) return;
      this.pulse = 0;
      this.requireRelease = this.readOnRelease ? p.input.down('light') : heldLight;
      p.save.flags[RAW] = 1;
      p.autosave();
      p.toastMsg(this.readOnRelease ? local(
        'Обод остановил поток. Погаси свет, затем удерживай {light} у медной борозды.',
        'Ҳалқа ҷараёнро боздошт. Нурро хомӯш кун, баъд назди ҷӯяки мисин {light}-ро нигоҳ дор.',
        'The rim stopped the flow. Let go, then hold {light} beside the copper groove.'
      ) : 'Обод остановил поток. Отпусти свет и снова удерживай {light} у медной борозды.', '#e5c891');
      return;
    }
    if(this.readOnRelease && p.save.flags[RAW]){
      this.channelToRelease(p,near);
      return;
    }
    if (!near || !p.lighting) {
      this.charge = Math.max(0, this.charge - 2);
    }
    if (!heldLight) this.requireRelease = false;
    if (!near) return;
    if (p.input.pressed('up') && !p.save.flags[RAW]) {
      p.input.consume();
      this.pulse = 1;
      sound.sfx('gate');
      p.toastMsg(this.readOnRelease ? local(
        'Из пробной щели хлынули голоса. Чёрный обод их остановил.',
        'Аз шикофи санҷишӣ овозҳо ҷорӣ шуданд. Ҳалқаи сиёҳ онҳоро боздошт.',
        'Voices poured through the trial slit. The black rim stopped them.'
      ) : 'Из пробной щели хлынули голоса. Чёрный обод их остановил.', '#b5b6ed');
      return;
    }
    if (!p.save.flags[RAW] || !p.lighting || this.requireRelease) return;
    if (++this.charge < CHANNEL) return;
    this.finishReading(p);
  }

  private channelToRelease(p: Play,near:boolean):void {
    const down=p.input.down('light');
    if(!near || !p.has('light')){
      this.charge=0;
      this.requireRelease=down;
      return;
    }
    if(!down){
      const read=!this.requireRelease&&this.charge===CHANNEL&&p.input.deliberateLightRelease();
      this.charge=0;
      this.requireRelease=false;
      if(read)this.finishReading(p);
      return;
    }
    if(this.requireRelease||!p.lighting){
      this.charge=0;
      this.requireRelease=true;
      return;
    }
    // Holding across room entry, a cancelled tab or an exhausted lamp is not
    // a new attempt, even if the hero reaches the groove with that input.
    if(this.charge===0&&!p.input.pressed('light'))return;
    if(this.charge<CHANNEL&&++this.charge===CHANNEL){
      p.toastMsg(local(
        'Отметка загорелась. Отпусти {light}, не отходя.',
        'Нишона равшан шуд. Аз ҷо наҷунбида {light}-ро сар деҳ.',
        'The mark lit up. Release {light} without stepping away.'
      ),'#ffda90');
      sound.sfx('blip',.8,.3);
    }
  }

  private finishReading(p: Play):void {
    p.save.flags[READ] = 1;
    p.autosave();
    sound.sfx('lamp');
    p.toastMsg(this.readOnRelease ? local(
      'Из потока отделился один голос. На ободе вырезано имя Хуршеда: он держал затвор изнутри.',
      'Аз ҷараён як овоз ҷудо шуд. Дар ҳалқа номи Хуршед канда шудааст: ӯ оббандро аз дарун нигоҳ медошт.',
      'One voice separated from the flow. Khurshed’s name is cut into the rim: he held the seal from the inside.'
    ) : 'Из потока отделился один голос. На ободе вырезано имя Хуршеда: он держал затвор изнутри.', '#f3d49a');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const read = !!p.save.flags[READ];
    const raw = this.pulse > 0;
    const cx = x + 8, cy = y - 30;
    const amount = read ? 1 : this.charge / CHANNEL;
    const px = (ink: string, ax: number, ay: number, w: number, h: number) => {
      ctx.fillStyle = ink;
      ctx.fillRect(ax, ay, w, h);
    };
    // Клинчатая арка, в которую вставлен чёрный обод. Нижняя плитка совпадает с педалью.
    for (let row = -42; row <= 47; row++) {
      const r = row < 0 ? Math.floor(41 * Math.sqrt(1 - (row / 42) ** 2)) : 41;
      px('#2a2430', cx - r - 3, cy + row, 2 * r + 7, 1);
      if (r < 5) continue;
      px('#514043', cx - r + 1, cy + row, 2 * r - 1, 1);
      for (const side of [-1, 1]) {
        const edge = cx + side * r - 3;
        px((row + 42) % 8 === 0 ? '#37303a' : '#82615b', edge, cy + row, 7, 1);
        if ((row + 42) % 8 !== 0) px('#ae8471', edge + 1, cy + row, 1, 1);
      }
    }
    px('#84635a', cx - 44, cy + 43, 89, 2);
    px('#4e3a43', cx - 42, cy + 45, 85, 3);
    const rim = (r: number, ink: string, w: number) => {
      ctx.lineWidth = w;
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    };
    ctx.fillStyle = '#201928';
    ctx.beginPath();
    ctx.arc(cx, cy, 21, 0, Math.PI * 2);
    ctx.fill();
    rim(24, '#a98068', 5);
    rim(20, '#211923', 4);
    for (const [dx, dy] of [[-17,-17],[17,-17],[-17,17],[17,17]]) {
      px('#553a3c', cx + dx - 2, cy + dy - 2, 5, 5);
      px('#d0a680', cx + dx - 1, cy + dy - 1, 2, 2);
    }

    if (raw) {
      // Поток упирается в тёмный обод, даже когда заслонка ушла в сторону.
      for (let i = 0; i < 8; i++) {
        const t = ((this.pulse + i * 7) % 38) / 38;
        const edge = (i % 2 ? 1 : -1) * Math.round(Math.sin(t * Math.PI) * 17);
        const dy = (i * 7) % 23 - 11;
        ctx.strokeStyle = i % 3 === 0 ? '#ffd0de' : '#d88cbc';
        ctx.lineWidth = i % 3 === 0 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * 0.3);
        ctx.quadraticCurveTo(cx + edge * 0.2, cy + dy + 7, cx + edge, cy + dy);
        ctx.stroke();
      }
      rim(17, '#b278a7', 1);
    } else {
      // Закрывающая заслонка перенаправляет свет по отдельной медной борозде к табличке.
      for (const dir of [-1, 1]) {
        px('#503941', cx + (dir < 0 ? -15 : 2), cy - 13, 13, 26);
        for (let j = -11; j < 12; j += 5) px('#795452', cx + (dir < 0 ? -14 : 3), cy + j, 11, 1);
      }
      px('#bd8566', cx - 1, cy - 13, 2, 26);
    }
    const channel = [[cx,cy + 13],[cx + 13,cy + 13],[cx + 24,cy + 27],[cx + 60,cy + 27]] as const;
    const furrow = (ink: string, width: number, fraction: number) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = width;
      ctx.beginPath();
      let left = fraction * 67;
      ctx.moveTo(...channel[0]);
      for (let i = 1; i < channel.length && left > 0; i++) {
        const [bx, by] = channel[i - 1]!, [ex, ey] = channel[i]!;
        const len = Math.hypot(ex - bx, ey - by);
        const t = Math.min(1, left / len);
        ctx.lineTo(bx + t * (ex - bx), by + t * (ey - by));
        left -= len;
      }
      ctx.stroke();
    };
    furrow('#704f49', 4, 1);
    if (amount > 0 && !raw) furrow('#ffda90', 2, amount);
    px('#4b3641', cx + 44, cy + 6, 52, 20);
    px(read ? '#b58e67' : '#806156', cx + 46, cy + 7, 48, 16);
    if (read) drawText(ctx, 'ХУРШЕД', cx + 70, cy + 10, { align: 'center', color: '#382135', shadow: null });
    else {
      px('#5f4648', cx + 57, cy + 12, 26, 1);
      px('#6d514e', cx + 51, cy + 17, 36, 1);
    }
    px('#674d4c', cx - 15, y + 11, 30, 5);
    px('#b18a6c', cx - 13, y + 10, 26, 2);
    const leverX = cx + (raw ? 14 : -13);
    ctx.strokeStyle = '#a17d61';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, y + 10);
    ctx.lineTo(leverX, y - 2);
    ctx.stroke();
    px('#dab489', leverX - 3, y - 4, 6, 3);
    if (!read && !raw && this.near(p)) {
      if (!p.save.flags[RAW]) prompt(p,cx,y-80,this.readOnRelease
        ? local('Приоткрыть щель','Шикофро каме кушо','Open a slit'):'Приоткрыть щель');
      else if(this.readOnRelease && p.has('light') && p.player.onGround)
        promptLabel(p,cx,y-80,this.charge===CHANNEL
          ? local('Отпусти свет','Нурро сар деҳ','Release Light')
          : local('Удерживай свет','Нурро нигоҳ дор','Hold Light'),
        p.input.device==='touch'?null:actionLabel(p.input,'light'));
    }
  }

  override lights(p: Play): void {
    const live = this.pulse > 0 || this.charge > 0 || !!p.save.flags[READ];
    if (live) p.lightLayer.add(this.x + 8, this.y - 30, 65, this.pulse ? '#e6a2d7' : '#f4d69b', 0.55);
  }
}

export class WatchRelief extends Entity {
  shift = 0;
  private handoffFrame = -1;

  constructor(tx: number, ty: number, private readonly stayThroughHandoff = false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 38;
  }

  override update(p: Play): void {
    if (p.save.flags[WATCH]) return;
    if(this.stayThroughHandoff){
      const frame=p.input.frame;
      const continuous=this.handoffFrame<0||frame===this.handoffFrame+1;
      this.handoffFrame=frame;
      const position=this.near(p)&&p.player.onGround&&p.player.body.vy>=0&&p.player.state==='normal';
      if(!continuous||!position||p.modal||(p.save.flags[READ]??0)<=0)this.shift=0;
      if(!position||p.modal)return;
    }else if(p.modal)return;
    if (this.shift > 0) {
      if (++this.shift < SHIFT) return;
      p.save.flags[WATCH] = 1;
      p.autosave();
      sound.sfx('gate');
      p.toastMsg(this.stayThroughHandoff ? local(
        'Сафар держит обод обеими руками. «Я принял пост. Только не обещай от моего имени».',
        'Сафар ҳалқаро бо ҳар ду даст медорад. «Навбатро қабул кардам. Танҳо аз номи ман ваъда надеҳ».',
        'Safar has both hands on the rim. “I’ve taken the watch. Just don’t promise anything in my name.”'
      ):'Сафар держит обод обеими руками. «Теперь путь открыт. Только не обещай от моего имени».', '#e9cf9e');
      return;
    }
    if (!this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    if (this.stayThroughHandoff ? (p.save.flags[READ]??0)<=0 : !p.save.flags[READ]) {
      p.toastMsg(this.stayThroughHandoff ? local(
        'Сафар: «Сначала прочти малый затвор. Засов сам ничего не объяснит».',
        'Сафар: «Аввал оббанди хурдро бихон. Зулфин худаш чизеро шарҳ намедиҳад».',
        'Safar: “Read the trial seal first. Just pulling the bolt won’t explain anything.”'
      ):'Сафар: «Сначала посмотри пробный затвор. Тут нельзя просто выдернуть засов».', '#e9cf9e');
      return;
    }
    this.shift = 1;
    sound.sfx('lever');
    p.toastMsg(this.stayThroughHandoff ? local(
      'Сафар: «Сорок лет боялся встать на его место. Теперь сам подержу. Побудь рядом, пока я не возьмусь обеими руками».',
      'Сафар: «Чил сол аз гирифтани ҷои ӯ метарсидам. Акнун худам медорам. То бо ҳар ду даст нагирам, наздам бимон».',
      'Safar: “For forty years I was afraid to take his place. I’ll hold it myself now. Stay until I have both hands on it.”'
    ):'Сафар: «Сорок лет боялся встать на его место. Теперь сам подержу. Ты иди, я не уйду».', '#e9cf9e');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const on = !!p.save.flags[WATCH];
    const progress = on ? 1 : this.shift / SHIFT;
    const cx = x - 15, cy = y - 12;
    const npcX = x + Math.round(43 - 40 * Math.min(1, progress * 1.85));
    const ink = (col: string, ax: number, ay: number, w: number, h: number) => {
      ctx.fillStyle = col;
      ctx.fillRect(ax, ay, w, h);
    };
    // Опора и цепь механически связывают обод с люком, а не с надписью около персонажа.
    ink('#473541', cx - 9, cy - 36, 18, 63);
    ink('#82625b', cx - 8, cy - 35, 2, 58);
    for (let j = -29; j < 24; j += 9) ink('#6e5154', cx - 6, cy + j, 12, 1);
    ink('#715454', cx - 14, y + 12, 28, 4);
    ctx.fillStyle = '#332834';
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = on ? '#d2aa79' : '#a07b6d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + Math.max(0, progress - 0.5) * 2.4;
      ctx.strokeStyle = '#ba916f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * 12, cy + Math.sin(angle) * 12);
      ctx.stroke();
    }
    ink('#c79f7a', cx - 2, cy - 2, 5, 4);
    const tip = x - 63;
    for (let dx = tip; dx < cx - 12; dx += 4) {
      const droop = on ? 0 : Math.round(Math.sin((dx - tip) / (cx - 12 - tip) * Math.PI) * (6 - progress * 6));
      ink(on ? '#b59a79' : '#826872', dx, cy + 7 + droop, 3, 2);
    }
    ink('#6f5159', tip - 2, cy + 7, 5, y + 14 - cy - 7);
    ink('#b98d73', tip - 1, cy + 7, 1, y + 12 - cy - 7);
    const pressed = on || progress > 0.54;
    const sprite = npcSprite('hisor_bobo', NPCS.bobo!.face);
    const tick = p.time;
    const moving = this.shift > 0 && !pressed;
    const lift = moving ? Math.abs(Math.round(Math.sin(tick / 4) * 2)) : 0;
    const frame = frameIndex(+pressed, Math.floor(tick / 23) % 2, Number(tick % 143 >= 137), 0);
    ctx.save();
    ctx.translate(npcX, y + 16 - lift);
    if (pressed || moving || p.player.cx < this.x + npcX - x) ctx.scale(-1, 1);
    ctx.drawImage(sprite.frames[frame]!, -NPC_CX, -NPC_FY);
    ctx.restore();
    if(!on&&this.near(p)){
      if(this.shift===0)prompt(p,x+8,y-54,this.stayThroughHandoff
        ?local('Поговорить с Сафаром','Бо Сафар суҳбат кун','Talk to Safar'):'Поговорить с Сафаром');
      else if(this.stayThroughHandoff)
        promptLabel(p,x+8,y-54,local('Останься у обода','Назди ҳалқа бимон','Stay by the rim'),null);
    }
  }
}
