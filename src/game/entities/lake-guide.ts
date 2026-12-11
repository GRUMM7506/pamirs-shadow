import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { DialogModal } from '../../ui/dialog';
import { LAKE_GUIDE as GUIDE } from '../../world/lake-guide';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

/** Проводник соединяет живого человека на берегу со звонком, не подменяя голос воспоминанием. */
export class LakeGuide extends Entity {
  constructor(tx: number, ty: number, readonly part: 'bank' | 'bell') {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(this.cx - p.player.cx, this.cy - p.player.cy) < 34;
  }

  override update(p: Play): void {
    if (p.modal || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    if (!p.has('swim')) {
      p.toastMsg('Сначала освой плавание в соседней Пещере пловца.', '#c3dce4');
      return;
    }
    const flags = p.save.flags;
    if (this.part === 'bell') {
      if (!flags[GUIDE.line]) {
        p.toastMsg('Звонку не к чему привязать нить. Возьми проводник у Зебо в Бухте.', '#c3dce4');
        return;
      }
      if (p.player.inWater) {
        p.toastMsg('Поднимись на сухой уступ. Там руки свободны и можно завязать узел.', '#c3dce4');
        return;
      }
      if (!flags[GUIDE.bell]) {
        flags[GUIDE.bell] = 1;
        p.autosave();
        sound.sfx('lamp');
        p.toastMsg('Два удара ушли на берег. Трос поднял обратную заслонку: нижний поток несёт к Бухте.', '#bde8de');
      } else {
        p.toastMsg('Один удар в ответ. Возвращайся по нижнему течению или передохни в верхней нише.', '#bde8de');
      }
      return;
    }
    if (flags[GUIDE.done]) {
      p.toastMsg('Зебо: «Белый флажок поднят. Теперь у Глубины знают, на какой берег возвращаться».', '#bde8de');
      return;
    }
    if (!flags[GUIDE.line]) {
      p.modal = new DialogModal([
        { who: 'Зебо', text: 'Из Глубины кажется, что зовут с берега. Иногда это только эхо. Вот проводник. На сухом уступе привяжи его к звонку: он прозвучит дважды. Я отвечу один раз.' },
        { who: 'hero', text: 'Пойду по нити. Если над ней два пути, выберу по дыханию.' },
      ], (scene) => {
        scene.save.flags[GUIDE.line] = 1;
        scene.autosave();
        sound.sfx('lever');
        scene.toastMsg('Проводник с тобой. Над тихим потоком есть воздух, внизу течение быстрее.', '#bde8de');
      });
      return;
    }
    if (!flags[GUIDE.bell]) {
      p.toastMsg('Зебо ждёт два удара. Звонок на сухой полке за Раздвоенным потоком.', '#c3dce4');
      return;
    }
    p.modal = new DialogModal([
      { who: 'Зебо', text: 'Услышала два. А третий звук, который ты мог слышать, это эхо. Оно не знает, кто ждёт на берегу.' },
      { who: 'hero', text: 'Я думал, если зовут, надо сразу идти. Оказывается, важно знать, кто ответит.' },
      { who: 'Зебо', text: 'Верно. Поднимаю белый флажок. Теперь и у Глубины есть обратная нитка.' },
    ], (scene) => {
      scene.save.flags[GUIDE.done] = 1;
      scene.autosave();
      sound.sfx('gate');
      scene.toastMsg('Проводник закреплён. Оба спуска в Глубину открыты.', '#bde8de');
    });
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    const fixed = !!f[GUIDE.bell];
    if (this.part === 'bank') {
      ctx.fillStyle = '#493d58';
      ctx.fillRect(x - 37, y - 20, 73, 33);
      ctx.fillStyle = '#855578';
      ctx.fillRect(x + 16, y - 3, 11, 18);
      ctx.fillStyle = '#c99883';
      ctx.fillRect(x + 18, y - 12, 7, 9);
      ctx.fillStyle = '#b5a2b7';
      ctx.fillRect(x + 15, y - 14, 12, 5);
      ctx.fillStyle = '#bca78b';
      ctx.fillRect(x - 28, y - 6, 14, 14);
      drawText(ctx, f[GUIDE.done] ? 'БЕРЕГ НА СВЯЗИ' : 'БУХТА', x - 1, y - 31, { align: 'center', color: f[GUIDE.done] ? '#c6f1e1' : '#e2c1ba', shadow: null });
      if (f[GUIDE.done]) {
        ctx.fillStyle = '#efe9dc';
        ctx.fillRect(x + 34, y - 35, 2, 45);
        ctx.fillRect(x + 22, y - 35, 12, 7);
      }
    } else {
      ctx.fillStyle = '#574052';
      ctx.fillRect(x + 6, y - 22, 3, 38);
      ctx.fillStyle = fixed ? '#ebcc86' : '#b79b8a';
      ctx.fillRect(x + 1, y - 12, 13, 8);
      ctx.fillRect(x - 1, y - 5, 17, 2);
      if (fixed) ctx.fillRect(x + 7, y, 45, 2);
      drawText(ctx, fixed ? 'ДВА УДАРА' : 'ЗВОНОК', x + 8, y - 36, { align: 'center', color: '#e2c3ad', shadow: null });
    }
    if (!this.near(p)) return;
    if (this.part === 'bank') prompt(p, x + 8, y - 49, 'Поговорить с Зебо');
    else if (!f[GUIDE.line]) prompt(p, x + 8, y - 49, 'Нужен проводник Зебо');
    else if (!p.player.inWater) prompt(p, x + 8, y - 49, fixed ? 'Послушать ответ' : 'Привязать и позвонить');
  }

  override lights(p: Play): void {
    if (this.part === 'bank' ? p.save.flags[GUIDE.done] : p.save.flags[GUIDE.bell])
      p.lightLayer.add(this.cx, this.y - 8, 46, this.part === 'bank' ? '#b5e3e4' : '#eccf91', 0.46);
  }
}
