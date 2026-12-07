/** Пауза: продолжить, карта, способности и амулеты, журнал, настройки, выход в меню. */
import { VIEW_H, VIEW_W } from '../config';
import { drawText, wrapText } from '../gfx/font';
import { sound } from '../audio/sound';
import { actionLabel, fillKeys } from '../engine/input';
import type { Play } from '../game/play';
import { ABILITIES } from '../game/player';
import { ABILITY_INFO } from '../game/entities/items';
import { AMULETS, usedSlots } from '../game/amulets';
import { FRESCO_IDS, FRESCOES, NPCS } from '../game/lore';
import { BOSS_IDS, completion, formatTime, OPTIONAL_BOSSES, secretsFound } from '../game/completion';
import { SONG, songCount } from '../game/lore';
import { QUESTS, questsDone, questState, type QuestDef } from '../game/quests';
import { getPortrait } from '../gfx/portraits';
import { drawFrame, drawItem, navigate, UI } from './frame';
import type { Modal } from './modal';
import { SettingsPanel } from './settings';
import { addTap } from './taps';
import { PhotoMode } from './photo';
import { t } from './i18n';
import { ZONES, type ZoneId } from '../world/zones';
import { frescoArt, FrescoModal, registerCast } from '../game/entities/npcs';

type Page = 'main' | 'gear' | 'journal' | 'settings' | 'quit';
const BOSS_NAMES: Record<string, string> = {
  serpent: 'Аждаҳо из вывесок',
  dev: 'Дев моста',
  nahang: 'Наҳанг',
  bronze: 'Бронзовый страж',
  dark: 'Сердце тьмы',
  leopard: 'Дух барса',
  shadow: 'Тень Памира',
  boar: 'Секач',
  albasty: 'Албасты',
  khurshed: 'Чабан Хуршед',
};

export class PauseMenu implements Modal {
  done = false;
  page: Page = 'main';
  sel = 0;
  sub = 0;
  tab = 0;
  t = 0;
  settings: SettingsPanel | null = null;
  constructor() {
    void registerCast();
  }
  items(): string[] {
    return ['Вернуться', 'Карта', 'Способности', 'Журнал', 'Фото', 'Настройки', 'Выйти в меню'];
  }
  update(p: Play): void {
    this.t++;
    const inp = p.input;
    const ok = inp.pressed('confirm') || inp.pressed('jump');
    const back = (inp.pressed('back') || inp.pressed('pause')) && !ok;
    switch (this.page) {
      case 'main': {
        const it = this.items();
        const ns = navigate(this.sel, it.length, inp.pressed('up'), inp.pressed('down'));
        if (ns !== this.sel) sound.sfx('blip', 1.2, 0.3);
        this.sel = ns;
        if (this.t > 3 && back) {
          this.done = true;
          inp.consume();
          return;
        }
        if (!ok) return;
        sound.sfx('menu');
        switch (it[this.sel]) {
          case 'Вернуться':
            this.done = true;
            inp.consume();
            break;
          case 'Карта':
            this.done = true;
            p.openMap();
            break;
          case 'Способности':
            this.page = 'gear';
            break;
          case 'Журнал':
            this.page = 'journal';
            this.sub = 0;
            break;
          case 'Фото':
            this.done = true;
            inp.consume();
            p.modal = new PhotoMode(p);
            break;
          case 'Настройки':
            this.settings = new SettingsPanel(p.game);
            this.page = 'settings';
            break;
          case 'Выйти в меню':
            this.page = 'quit';
            this.sub = 1;
            break;
        }
        break;
      }
      case 'gear':
        if (back || ok) this.page = 'main';
        break;
      case 'journal': {
        const tabs = 5;
        if (inp.pressed('left')) this.tab = (this.tab + tabs - 1) % tabs;
        if (inp.pressed('right')) this.tab = (this.tab + 1) % tabs;
        if (inp.pressed('left') || inp.pressed('right')) {
          this.sub = 0;
          sound.sfx('blip', 1, 0.3);
        }
        const n = this.tab === 0 ? FRESCO_IDS.length : this.tab === 1 ? this.errands(p).length : this.tab === 2 ? this.people(p).length : 1;
        this.sub = navigate(this.sub, Math.max(1, n), inp.pressed('up'), inp.pressed('down'));
        if (ok && this.tab === 0) {
          const id = FRESCO_IDS[this.sub]!;
          if (p.save.frescoes.includes(id)) {
            const m = new FrescoModal(id, FRESCOES[id]!, false);
            const orig = m.update.bind(m);
            m.update = (pl: Play): void => {
              orig(pl);
              if (m.done) {
                m.done = false;
                pl.modal = this;
              }
            };
            p.modal = m;
          } else sound.sfx('deny');
        } else if (back) this.page = 'main';
        break;
      }
      case 'settings':
        this.settings!.update(inp);
        if (this.settings!.done) {
          this.page = 'main';
          p.cam.shakeEnabled = p.game.settings.shake;
        }
        break;
      case 'quit':
        this.sub = navigate(this.sub, 2, inp.pressed('left') || inp.pressed('up'), inp.pressed('right') || inp.pressed('down'));
        if (ok) {
          if (this.sub === 0) {
            p.autosave();
            this.done = true;
            void import('./title').then((m) => p.game.setScene(new m.Title(p.game, true), 30));
          } else this.page = 'main';
        } else if (back) this.page = 'main';
        break;
    }
  }
  /** Поручения, о которых герой знает: сначала открытые, потом сделанные. */
  errands(p: Play): QuestDef[] {
    const known = QUESTS.filter((q) => questState(p.save, q) !== 'unknown');
    return [...known.filter((q) => !q.done(p.save)), ...known.filter((q) => q.done(p.save))];
  }
  people(p: Play): string[] {
    return Object.keys(NPCS).filter((id) => NPCS[id]!.talks.some((tk) => p.save.flags['talk:' + tk.id]));
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    ctx.fillStyle = 'rgba(7,4,13,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    switch (this.page) {
      case 'main':
      case 'quit': {
        const it = this.items();
        const w = 170;
        const h = 30 + it.length * 15;
        const x = 36;
        const y = (VIEW_H - h) / 2;
        drawFrame(ctx, x, y, w, h, t('Пауза'));
        it.forEach((s, i) => drawItem(ctx, t(s), x + 26, y + 22 + i * 15, i === this.sel));
        // сводка справа
        const s = p.save;
        const rx = 240;
        drawFrame(ctx, rx, y, 200, h);
        drawText(ctx, `${t('Время')}: ${formatTime(s.time)}`, rx + 14, y + 12);
        if (s.ngPlus > 0) drawText(ctx, `Новая игра+${s.ngPlus}`, rx + 186, y + 12, { color: UI.teal, align: 'right' });
        drawText(ctx, `${t('Пройдено')}: ${completion(s)}%`, rx + 14, y + 24);
        drawText(ctx, `Монеты: ${s.coins}`, rx + 14, y + 36, { color: '#ffe9a8' });
        drawText(ctx, p.rules.name, rx + 186, y + 36, { color: p.rules.color, align: 'right' });
        drawText(ctx, `Стражи: ${BOSS_IDS.filter((b) => s.flags['boss:' + b]).length} из 7`, rx + 14, y + 48);
        drawText(ctx, `Фрески: ${s.frescoes.length} из 9 · Песня: ${songCount(s)} из ${SONG.length}`, rx + 14, y + 60);
        drawText(ctx, `Тайники: ${secretsFound(s).join(' из ')} · Поручения: ${questsDone(s).join(' из ')}`, rx + 14, y + 72, { color: UI.dim });
        // приёмы: то, чему не учит ни одно святилище
        ctx.fillStyle = UI.goldD;
        ctx.fillRect(rx + 14, y + 87, 172, 1);
        drawText(ctx, fillKeys('Замах: держи {attack} и отпусти', p.input), rx + 14, y + 92, { color: UI.text });
        drawText(ctx, p.has('dash') ? fillKeys('Выпад: {attack} в рывке', p.input) : 'Выпад: ???', rx + 14, y + 104, { color: p.has('dash') ? UI.text : UI.dim });
        drawText(ctx, fillKeys('Удар вниз: в прыжке {down} + {attack}', p.input), rx + 14, y + 116, { color: UI.text });
        if (this.page === 'quit') {
          drawFrame(ctx, VIEW_W / 2 - 90, VIEW_H / 2 - 26, 180, 52, 'Выйти? Игра сохранится.');
          drawItem(ctx, t('Да'), VIEW_W / 2 - 34, VIEW_H / 2 + 2, this.sub === 0, false, 'center');
          drawItem(ctx, t('Нет'), VIEW_W / 2 + 34, VIEW_H / 2 + 2, this.sub === 1, false, 'center');
        }
        break;
      }
      case 'gear':
        this.renderGear(ctx, p);
        break;
      case 'journal':
        this.renderJournal(ctx, p);
        break;
      case 'settings':
        this.settings!.render(ctx);
        break;
    }
  }
  renderGear(ctx: CanvasRenderingContext2D, p: Play): void {
    drawFrame(ctx, 14, 10, VIEW_W - 28, VIEW_H - 20, t('Способности'));
    ABILITIES.forEach((a, i) => {
      const has = p.has(a);
      const y = 32 + i * 30;
      const info = ABILITY_INFO[a];
      ctx.fillStyle = has ? '#ffd46b' : '#3a2e4a';
      ctx.beginPath();
      ctx.arc(34, y + 8, 5, 0, Math.PI * 2);
      ctx.fill();
      drawText(ctx, has ? info.name : '???', 46, y, { color: has ? UI.sel : UI.dim });
      if (has) {
        wrapText(info.hint, 205).slice(0, 2).forEach((l, k) => drawText(ctx, l, 46, y + 10 + k * 10, { color: k ? UI.dim : UI.text }));
        drawText(ctx, actionLabel(p.input, info.action as never), 254, y, { color: UI.teal, align: 'right' });
      }
    });
    const x = 272;
    drawText(ctx, t('Амулеты'), x, 32, { color: UI.sel });
    drawText(ctx, `ячейки ${usedSlots(p.save.equipped)}/${p.save.slotsMax}`, VIEW_W - 30, 32, { align: 'right', color: UI.dim });
    const own = AMULETS.filter((a) => p.save.amulets.includes(a.id));
    if (own.length === 0) drawText(ctx, 'Пока пусто. Загляни к Мирзо на базар.', x, 44, { color: UI.dim });
    own.forEach((a, i) => {
      const on = p.save.equipped.includes(a.id);
      ctx.fillStyle = a.color;
      ctx.fillRect(x, 46 + i * 20, 6, 6);
      drawText(ctx, (on ? '● ' : '') + a.name, x + 10, 43 + i * 20, { color: on ? UI.text : UI.dim });
      drawText(ctx, a.desc, x + 10, 52 + i * 20, { color: '#6a5a8a', shadow: null });
    });
    drawText(ctx, `Сердца ${p.save.maxHp} · свет ${p.save.lightMax} · осколки ${p.save.heartShards % 4}/4`, VIEW_W / 2, VIEW_H - 26, { align: 'center', color: UI.dim });
  }
  renderJournal(ctx: CanvasRenderingContext2D, p: Play): void {
    drawFrame(ctx, 14, 10, VIEW_W - 28, VIEW_H - 20, t('Журнал'));
    const tabs = [t('Фрески'), 'Поручения', 'Люди', 'Стражи', 'Итоги'];
    tabs.forEach((s, i) => {
      const tx = 62 + i * 89;
      drawText(ctx, (i === this.tab ? '‹ ' : '') + s + (i === this.tab ? ' ›' : ''), tx, 32, { align: 'center', color: i === this.tab ? UI.sel : UI.dim });
      addTap({ x0: tx - 40, x1: tx + 40, y0: 27, y1: 44, ax: tx, ay: 32, sel: i === this.tab, noConfirm: true });
    });
    ctx.fillStyle = UI.goldD;
    ctx.fillRect(24, 44, VIEW_W - 48, 1);
    const s = p.save;
    if (this.tab === 0) {
      FRESCO_IDS.forEach((id, i) => {
        const has = s.frescoes.includes(id);
        drawItem(ctx, has ? FRESCOES[id]!.title : '— не найдена —', 44, 50 + i * 14, i === this.sub, !has);
      });
      const id = FRESCO_IDS[this.sub]!;
      if (s.frescoes.includes(id)) {
        ctx.drawImage(frescoArt(id), 260, 50, 160, 120);
        drawText(ctx, 'Выбор — прочитать', 340, 180, { align: 'center', color: UI.dim });
      }
    } else if (this.tab === 1) {
      const list = this.errands(p);
      if (list.length === 0) {
        drawText(ctx, 'Пока никто ни о чём не просил.', VIEW_W / 2, 60, { align: 'center', color: UI.dim });
        drawText(ctx, 'Говори с людьми: у курьера всегда найдётся работа.', VIEW_W / 2, 74, { align: 'center', color: UI.dim });
      }
      list.forEach((q, i) => {
        const done = q.done(s);
        drawItem(ctx, (done ? '★ ' : '') + q.name, 44, 50 + i * 14, i === this.sub, done && i !== this.sub);
      });
      const q = list[this.sub];
      if (q) {
        const done = q.done(s);
        const x = 236;
        const face = getPortrait(q.giver);
        if (face) ctx.drawImage(face, x, 50, 40, 40);
        drawText(ctx, q.name, x + 48, 52, { color: UI.sel });
        drawText(ctx, NPCS[q.giver]?.name ?? '', x + 48, 64, { color: NPCS[q.giver]?.color ?? UI.dim });
        const pr = q.progress?.(s);
        drawText(ctx, done ? 'выполнено' : pr ? `${pr[0]} из ${pr[1]}` : 'в пути', x + 48, 76, { color: done ? UI.teal : UI.text });
        if (pr && !done) {
          // полоска прогресса
          ctx.fillStyle = '#2a2038';
          ctx.fillRect(x + 100, 79, 96, 3);
          ctx.fillStyle = UI.gold;
          ctx.fillRect(x + 100, 79, Math.round((96 * pr[0]) / Math.max(1, pr[1])), 3);
        }
        ctx.fillStyle = UI.goldD;
        ctx.fillRect(x, 96, 200, 1);
        const body = wrapText(done ? q.after : q.hint(s), 200).slice(0, 6);
        body.forEach((l, k) => drawText(ctx, l, x, 102 + k * 11, { color: UI.text }));
        drawText(ctx, `Награда: ${q.reward}`, x, 108 + body.length * 11, { color: done ? UI.dim : '#ffe9a8' });
      }
      const [qd, qn] = questsDone(s);
      drawText(ctx, `Выполнено ${qd} из ${qn}`, 44, VIEW_H - 38, { color: UI.dim });
    } else if (this.tab === 2) {
      const ppl = this.people(p);
      if (ppl.length === 0) drawText(ctx, 'Ты ещё ни с кем не говорил. Нажми вверх рядом с человеком.', VIEW_W / 2, 60, { align: 'center', color: UI.dim });
      ppl.forEach((id, i) => drawItem(ctx, NPCS[id]!.name, 44, 50 + i * 14, i === this.sub));
      const id = ppl[this.sub];
      if (id) {
        const face = getPortrait(id);
        if (face) ctx.drawImage(face, 260, 50, 72, 72);
        const d = NPCS[id]!;
        const last = [...d.talks].reverse().find((tk) => s.flags['talk:' + tk.id]);
        const line = last?.lines.find(([w]) => w === id)?.[1] ?? '';
        wrapText(`«${line}»`, 180).slice(0, 6).forEach((l, k) => drawText(ctx, l, 260, 126 + k * 11, { color: d.color }));
      }
    } else if (this.tab === 3) {
      BOSS_IDS.forEach((b, i) => {
        const beat = !!s.flags['boss:' + b];
        drawText(ctx, beat ? '★ ' + BOSS_NAMES[b] : '☆ ???', 44, 52 + i * 18, { color: beat ? UI.sel : UI.dim });
      });
      // стражи вне песни: каждого показываем, только когда герой добрался до его зоны (балка — t_, тайный Ашт — a_)
      const aside = OPTIONAL_BOSSES.filter((b) => s.visited.some((id) => id.startsWith(b === 'khurshed' ? 'a_' : 't_')));
      if (aside.length) {
        drawText(ctx, 'Вне песни', 260, 52, { color: UI.dim });
        aside.forEach((b, i) => {
          const beat = !!s.flags['boss:' + b];
          drawText(ctx, beat ? '★ ' + BOSS_NAMES[b] : '☆ ???', 260, 70 + i * 18, { color: beat ? UI.sel : UI.dim });
        });
      }
    } else {
      const lines = [
        `${t('Время')}: ${formatTime(s.time)}`,
        `${t('Пройдено')}: ${completion(s)}%`,
        `Комнат: ${s.visited.length}`,
        `Падений: ${s.deaths}`,
        `Способностей: ${s.abilities.length} из 7`,
        `Амулетов: ${s.amulets.length} из ${AMULETS.length}`,
        `Фресок: ${s.frescoes.length} из 9`,
        `Поручений: ${questsDone(s).join(' из ')}`,
        `Тайников: ${secretsFound(s).join(' из ')}`,
      ];
      lines.forEach((l, i) => drawText(ctx, l, 44, 52 + i * 15));
      const sp = Object.entries(s.splits).sort((a, b) => a[1] - b[1]);
      drawText(ctx, 'Сплиты по зонам', 260, 52, { color: UI.sel });
      sp.forEach(([z, f], i) => {
        drawText(ctx, ZONES[z as ZoneId]?.name ?? z, 260, 66 + i * 12, { color: UI.dim });
        drawText(ctx, formatTime(f), VIEW_W - 34, 66 + i * 12, { align: 'right', color: UI.text });
      });
    }
    drawText(ctx, '← → вкладки', VIEW_W / 2, VIEW_H - 24, { align: 'center', color: '#4a3e5a' });
  }
}
