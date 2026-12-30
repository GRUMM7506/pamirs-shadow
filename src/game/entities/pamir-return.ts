import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { windGust } from '../player';
import { DialogModal } from '../../ui/dialog';
import { atlas, expedition } from '../../world/expedition-mode';
import { isAuthoredReturnVane, returnVaneHasClearPull, RETURN_VANE_LAYOUT, RETURN_VANE_WINCH_GATE } from '../../world/expedition-return-vane';
import { local } from '../../story/lost-address';
import { PAMIR_RETURN as R } from '../../world/pamir-return';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Anchor, prompt } from './items';

const LINEN = '#ffe2aa';
const GREEN = '#9fe1d0';

function authoredVane(p:Play):boolean {
  return expedition&&!atlas&&!p.rush&&!!p.def&&isAuthoredReturnVane(p.def);
}

export class ReturnVane extends Anchor {
  private hoistedAt: number | null = null;

  override update(p: Play): void {
    const pl = p.player;
    const authored=authoredVane(p),f=p.save.flags;
    const raised=authored?(f[R.raised]??0)>0:!!f[R.raised];
    const rescued=authored?(f[RETURN_VANE_WINCH_GATE]??0)>0:!!f.pamir_relief_done;
    if (raised || !rescued || pl.state !== 'hook' ||
        pl.hookTarget?.x !== this.cx || pl.hookTarget.y !== this.cy ||
        Math.hypot(pl.cx - this.cx, pl.cy - this.cy) >= 27) return;
    if (authored && (!p.has('hook') || !returnVaneHasClearPull(p.map,pl.cx,pl.cy,this.cx,this.cy))) return;
    this.hoistedAt = p.time;
    p.save.flags[R.raised] = 1;
    p.autosave();
    sound.sfx('lever');
    p.toastMsg(authored?local(
      'Полотно поднято. У оконца справа дождись ответа Хисора.',
      'Парчам боло шуд. Назди равзанаи рост ҷавоби Ҳисорро интизор шав.',
      'The cloth is up. Wait for Hisor’s reply at the window to the right.',
    ):'Полотно на ветру. Теперь поднимись к оконцу и проверь, видит ли его Хисор.', LINEN);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if(authoredVane(p)){
      // The signal mast continues into the bedrock of the dry catch.
      const base=y+RETURN_VANE_LAYOUT.catch[2]*TILE-this.y;
      ctx.fillStyle='#252733';ctx.fillRect(x-7,y+13,6,base-y-13);
      ctx.fillStyle='#807365';ctx.fillRect(x-6,y+13,2,base-y-13);
      ctx.fillStyle='#554b4b';ctx.fillRect(x-13,base-3,18,3);
    }
    drawStoryProp(ctx, 'mast', x + 1, y + 13);
    const raised = !!p.save.flags[R.raised];
    const lift = raised ? this.hoistedAt === null ? 1 : Math.min(1, (p.time - this.hoistedAt) / 30) : 0;
    const top = y - 9 - Math.round(lift * 56);
    const width = 9 + Math.round(lift * 35);
    const wind = windGust(p.time);
    ctx.fillStyle = '#c9b595';
    ctx.fillRect(x - 3, y - 70, 1, 73);
    const sent = !!p.save.flags[R.sent];
    // Woven cloth bends in narrow strips; the hem and pale stitched stripe follow the wind.
    for (let i = 0; i < width; i++) {
      const bend = raised ? Math.round(Math.sin(p.time / 9 - i * 0.15) * i * lift * wind / 9) : Math.floor(i / 4);
      const fold = i % 11;
      ctx.fillStyle = sent ? fold < 3 ? '#4e776f' : '#85a798' : fold < 3 ? '#7c443d' : '#b86d53';
      ctx.fillRect(x - 2 + i, top + bend, 1, 14);
      ctx.fillStyle = sent ? '#a7c5ac' : '#dda979';
      ctx.fillRect(x - 2 + i, top + bend, 1, 1);
      ctx.fillStyle = '#dfc99b';
      ctx.fillRect(x - 2 + i, top + bend + 5, 1, 2);
      if (i % 3 === 0) {
        ctx.fillStyle = '#816455';
        ctx.fillRect(x - 2 + i, top + bend + 13, 1, 1);
      }
    }
    super.render(ctx, p, x, y);
  }
}

/** В Хисор передают показание, не «всё в порядке» по одному звону. */
export class ReturnWindow extends Entity {
  constructor(tx: number, ty: number, private readonly hisor = false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(p.player.cx - this.cx) < 28 && Math.abs(p.player.cy - this.cy) < 27;
  }

  override update(p: Play): void {
    const f = p.save.flags;
    const authored=authoredVane(p);
    const sent=authored?(f[R.sent]??0)>0:!!f[R.sent];
    if (this.hisor || sent || p.modal || !this.near(p) || !p.input.pressed('up')) return;
    if (authored && (!p.player.onGround || (f[RETURN_VANE_WINCH_GATE]??0)<=0)) return;
    p.input.consume();
    if (authored?(f[R.raised]??0)<=0:!f[R.raised]) {
      p.toastMsg(authored?local(
        'Полотно ещё внизу. Потяни красное кольцо Нитью света.',
        'Парчам ҳанӯз поён аст. Ҳалқаи сурхро бо Риштаи нур бикаш.',
        'The cloth is still down. Pull the red ring with the Thread of Light.',
      ):'Полотна не видно. Потяни красное кольцо нитью света.', LINEN);
      return;
    }
    p.modal = new DialogModal(authored?[
      { who:'alpinist', speakerName:'Мадина', text:local(
        'Хисор видит полотно. В их копии уже написано «вернулся», на три удара раньше. Мой первый доклад опередил лебёдку.',
        'Ҳисор парчамро мебинад. Дар нусхаи онҳо «баргашт» аллакай навишта шудааст, се зарб пештар. Гузориши аввалам аз ғарғара пеш гузашт.',
        'Hisor sees the cloth. Their copy already says “returned,” three beats too early. My first report beat the winch.') },
      { who:'hero', text:local(
        'Не стирай то время. Пусть будет видно, сколько он ждал.',
        'Он вақтро пок накун. Бигзор маълум бошад, ки ӯ чӣ қадар интизор шуд.',
        'Leave the old time. Let them see how long he waited.') },
      { who:'alpinist', speakerName:'Мадина', text:local(
        'Добавляю: «На площадке. Жив. Поднят после закрытия смены». И своё имя.',
        'Илова мекунам: «Дар майдонча. Зинда. Баъд аз анҷоми навбат боло бароварда шуд». Ва номи худамро.',
        'I’m adding: “On the platform. Alive. Raised after the shift ended.” And my name.') },
      { who:'hero', text:local(
        'Если у ворот спросят, кто это видел, пусть спрашивают меня. Я был там.',
        'Агар назди дарвоза пурсанд, ки инро кӣ дидааст, аз ман пурсанд. Ман он ҷо будам.',
        'If they ask at the gate who saw it, tell them to ask me. I was there.') },
    ]:[
      { who: 'alpinist', text: 'Хисор видит полотно. В их копии уже стоит «вернулся» и время: три удара назад. Моя отметка дошла туда раньше человека.' },
      { who: 'hero', text: 'Не стирай старое время. Пусть рядом будет видно, сколько он ждал.' },
      { who: 'alpinist', text: 'Пишу: «В Укрытии. Жив. Извлечён после закрытия смены». И своё имя. Пусть копия уйдёт такой.' },
      { who: 'hero', text: 'Если у ворот спросят, кто видел, пусть спрашивают меня. Я был там.' },
    ], () => {
      f[R.sent] = 1;
      p.autosave();
      sound.sfx('gate');
      p.toastMsg(authored?local(
        'Хисор принял обе отметки. На станцию — налево.',
        'Ҳисор ҳар ду қайдро қабул кард. Ба истгоҳ аз чап баргард.',
        'Hisor accepted both entries. Return to the station on the left.',
      ):'Хисор принял исправление. Иди влево через станцию и укрытие. Подъём к Пику открыт.', GREEN);
    });
  }

  private replyFlash(p: Play): boolean {
    const phase = p.time % 115;
    return phase < 17 || (phase >= 29 && phase < 46);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.hisor && !f[R.sent]) return;
    drawStoryProp(ctx, 'window', x + 8, y + 16, +!!f[R.sent] + (this.hisor ? 2 : 0));
    if (!this.hisor && f[R.raised]) {
      const flash = f[R.sent] || this.replyFlash(p);
      // A distant lantern is seen through the observation slit.
      ctx.fillStyle = '#263244';
      ctx.fillRect(x - 7, y - 13, 12, 9);
      ctx.fillStyle = '#49566a';
      ctx.fillRect(x - 3, y - 15, 4, 4);
      ctx.fillStyle = f[R.sent] ? '#a8e4c5' : flash ? '#fff1b6' : '#a17765';
      ctx.fillRect(x - 4, y - 13, 7, 6);
      if (flash) {
        ctx.fillStyle = 'rgba(247,192,107,0.35)';
        ctx.fillRect(x - 6, y - 14, 11, 8);
      }
    }
    if (this.hisor) {
      drawText(ctx, 'ПАМИР: ПРИНЯТО', x + 8, y - 38, { align: 'center', color: GREEN });
    } else if (!f[R.sent] && this.near(p)) {
      prompt(p, x - 69, y - 25, authoredVane(p)
        ? local('Посмотреть в оконце','Аз равзана нигоҳ кун','Look through the window')
        : 'Посмотреть в оконце');
    }
  }
  override lights(p: Play): void {
    if (!this.hisor && p.save.flags[R.raised] && !p.save.flags[R.sent] && this.replyFlash(p))
      p.lightLayer.add(this.x - 2, this.y - 10, 23, '#ffd096', 0.48);
  }
}
