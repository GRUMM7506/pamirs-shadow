import { phoneUI } from './phone-menu';
import {YARN_COPY} from '../story/expedition-yarn-quest';
import {fannJournalLinked} from '../story/expedition-fann-journal';
import {sharifJournalUi} from '../story/expedition-sharif-journal';
import {neonCacheJournalEntry,neonCachePlateIcon} from './neon-cache-journal';
import {echoCacheJournalEntry,echoAlbumPhoto} from './echo-cache-journal';
import {cloudEndJournalEntry} from './cloud-end-journal';
import {journalCompleted,journalShell,journalTabs} from './journal-shell';
import {riverCacheJournalEntry,riverKeepsakeEntries} from './river-cache-journal';
import {riverCacheBirdIcon} from '../gfx/tugai-river-cache';
import {COURT_KEEPSAKE_BAND as CKB,courtKeepsakeCards} from './court-cache-journal';
import {windCachePatchIcon} from '../gfx/pamir-wind-cache';
import {WIND_CACHE_JOURNAL as WCJ,windCacheJournalEntry} from './wind-cache-journal';
import {shiftLanternIcon} from '../gfx/fann-shift-end';
import {SHIFT_LANTERN_JOURNAL as SLJ,shiftLanternJournalEntry} from './shift-lantern-journal';
import {ASHT_CAMP_WORDS} from '../story/expedition-asht-camp';
import { STAR_SHUTTER_JOURNAL } from '../story/expedition-observatory-shutter';
import { guidanceLocale } from '../game/route-guidance';
import {trailRopeJournal} from '../story/expedition-trail-rope';
import {trailMirrorJournal} from '../story/expedition-trail-mirror';
import {trailFaultJournal} from '../story/expedition-trail-fault';
import {trailMarksJournal} from '../story/expedition-trail-marks';
import { VADIM_WORDS,vadimWestLinked } from '../story/expedition-vadim';
import { frescoProgress, frescoReadMenu, frescoSearch, frescoTranscription, frescoUnknown, isExpeditionFrescoId } from '../story/expedition-fresco';
import { ROUTE_GUIDANCE_MODES,routeGuidanceEnabled,routeGuidanceMode } from '../game/route-guidance';
import { drawRouteGuidance,hasAuthoredRouteGuidance,requestedRouteGuidance,ROUTE_GUIDANCE_LABEL,routeGuidanceMenuSize,routeGuidanceRegion } from './route-guidance';
import { atlas, expedition } from '../world/expedition-mode';
import { roomInfos } from './worldmap';
import { cityRoute } from '../game/city-route';
/** Пауза: продолжить, карта, способности и амулеты, журнал, настройки, выход в меню. */
import { UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { drawText, textWidth, wrapText } from '../gfx/font';
import { sound } from '../audio/sound';
import { actionLabel, fillKeys } from '../engine/input';
import type { Play } from '../game/play';
import { ABILITIES } from '../game/player';
import { ABILITY_INFO } from '../game/entities/items';
import { BOSS_NAMES } from '../story/bosses';
import { amuletCatalog,ownedAmuletCount,expeditionAmuletMode,isExpeditionAmuletId, usedSlots } from '../game/amulets';
import { FRESCO_IDS, FRESCOES, NPCS } from '../game/lore';
import { BOSS_IDS, completion, roomsSeen, formatTime, HIDDEN_BOSSES, OPTIONAL_BOSSES, secretsFound } from '../game/completion';
import { SONG, songCount } from '../game/lore';
import { questsForJournal, questsDone, questState, type QuestDef } from '../game/quests';
import { getPortrait, registerSharifPortrait } from '../gfx/portraits';
import { navigate, UI } from './frame';
import type { Modal } from './modal';
import { SettingsPanel } from './settings';
import { whereNext } from './wherenext';
import { drawBar, drawDivider, drawFramed, drawHints, drawPanel, drawScrim, drawTabs, K, menuItem, statRow } from './kit';
import { DIM, drawIcon, type IconName } from './icons';
import { zoneVignette } from './titleart';
import { PhotoMode } from './photo';
import { getLang, t } from './i18n';
import { cityQuote } from '../story/expedition-dialogue';
import { lastTap, dropTaps } from './taps';
import { listStep, questPage } from './layout';
import { ZONES, type ZoneId } from '../world/zones';
import { frescoArt, FrescoModal, registerCast } from '../game/entities/npcs';

type Page = 'main' | 'gear' | 'journal' | 'settings' | 'guidance' | 'quit';

export class PauseMenu implements Modal {
  done = false;
  page: Page = 'main';
  sel = 0;
  sub = 0;
  tab = 0;
  t = 0;
  /** Перелистывание вкладок журнала: какая вкладка была на экране, когда сменилась, в какую сторону. */
  private shownTab = 0;
  private flipAt = -99;
  private flipDir = 1;
  settings: SettingsPanel | null = null;
  private guidanceText:string|null=null;
  constructor() {
    void registerCast();
  }
  /** Идёт бой со стражами: ни карты, ни журнала — только сам бой. */
  private rush = false;
  /** Что подтверждаем в окне «точно?»: выход в меню, бой заново или смену правил. */
  private ask: 'title' | 'again' | 'setup' = 'title';
  items(): string[] {
    if (this.rush) return ['Вернуться', 'Начать заново', 'Изменить бой', 'Способности', 'Настройки', 'Выйти в меню'];
    return ['Вернуться','Карта','Способности','Журнал','Фото','Настройки',
      ...(routeGuidanceEnabled(this.rush)?[ROUTE_GUIDANCE_LABEL]:[]),'Выйти в меню'];
  }
  update(p: Play): void {
    this.t++;
    this.rush = !!p.rush;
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
          case ROUTE_GUIDANCE_LABEL:
            this.page='guidance';
            this.sub=ROUTE_GUIDANCE_MODES.indexOf(routeGuidanceMode(p.save.routeGuidance));
            this.guidanceText=null;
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
          case 'Начать заново':
          case 'Изменить бой':
          case 'Выйти в меню':
            this.ask = it[this.sel] === 'Начать заново' ? 'again' : it[this.sel] === 'Изменить бой' ? 'setup' : 'title';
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
        const native=routeGuidanceEnabled(this.rush),lang=getLang();
        const visual=echoCacheJournalEntry(p.save,native,lang)||cloudEndJournalEntry(p.save,native,lang);
        const tabs=5+Number(!!(riverCacheJournalEntry(p.save,native,lang)||neonCacheJournalEntry(p.save,native,lang)))+Number(!!visual);
        if(this.tab>=tabs)this.tab=tabs-1;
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
            const scoped = expedition&&!atlas&&!p.rush&&isExpeditionFrescoId(id);
            const m = new FrescoModal(id,frescoTranscription(id,FRESCOES[id]!,scoped),false,scoped);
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
      case 'guidance': {
        const mode=routeGuidanceMode(p.save.routeGuidance);
        this.sub=navigate(this.sub,routeGuidanceMenuSize(mode,true),inp.pressed('up'),inp.pressed('down'));
        if(back){this.page='main';this.guidanceText=null;inp.consume();break;}
        if(!ok)break;
        sound.sfx('menu');
        const selected=ROUTE_GUIDANCE_MODES[this.sub];
        if(selected){
          if(selected!==mode){
            p.save.routeGuidance=selected;
            p.autosave();
          }
          this.guidanceText=null;
        }else if(mode!=='explore'&&this.sub===3){
          this.guidanceText=requestedRouteGuidance(p);
        }else{
          this.page='main';
          this.guidanceText=null;
        }
        inp.consume();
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
            this.done = true;
            if (p.rush) {
              const to = this.ask;
              inp.consume();
              void import('./bossrush').then((m) => m.rushLeave(p, to));
            } else {
              p.autosave();
              void import('./title').then((m) => p.game.setScene(new m.Title(p.game, true), 30));
            }
          } else this.page = 'main';
        } else if (back) this.page = 'main';
        break;
    }
  }
  /** Поручения, о которых герой знает: сначала открытые, потом сделанные. */
  errands(p: Play): QuestDef[] {
    const known = questsForJournal().filter((q) => questState(p.save, q) !== 'unknown');
    return [...known.filter((q) => !q.done(p.save)), ...known.filter((q) => q.done(p.save))];
  }
  people(p: Play): string[] {
    if (expedition) return Object.keys(NPCS).filter(id => !!cityQuote(p.save, id, getLang()));
    return Object.keys(NPCS).filter((id) => NPCS[id]!.talks.some((tk) => p.save.flags['talk:' + tk.id]));
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    drawScrim(ctx, 0.8);
    switch (this.page) {
      case 'main':
      case 'quit':
        this.renderMain(ctx, p);
        break;
      case 'gear':
        this.renderGear(ctx, p);
        break;
      case 'journal':
        this.renderJournal(ctx, p);
        break;
      case 'guidance':
        drawRouteGuidance(ctx,p.input,p.game.settings.lang,this.sub,routeGuidanceMode(p.save.routeGuidance),true,this.guidanceText,hasAuthoredRouteGuidance(p));
        break;
      case 'settings':
        this.settings!.render(ctx);
        break;
    }
  }
  mainRowY(index: number, count = this.items().length): number {
    const step = phoneUI() ? Math.min(28, Math.floor(218 / count)) : 15;
    return Math.round((VIEW_H - (30 + count*step)) / 2) + 22 + index*step;
  }
  renderMain(ctx: CanvasRenderingContext2D, p: Play): void {
    this.rush = !!p.rush;
    const it = this.items();
    const mobile = phoneUI();
    const step = mobile ? Math.min(28, Math.floor(218 / it.length)) : 15;
    const w = mobile ? 180 : 158;
    const h = 30 + it.length * step;
    const x = mobile ? 14 : 30;
    let y = Math.round((VIEW_H - h) / 2);
    drawPanel(ctx, x, y, w, h, { title: t('Пауза') });
    it.forEach((s, i) => {
      const yy = this.mainRowY(i, it.length);
      menuItem(ctx, t(s), x + 26, yy, i === this.sel, { icon: PAUSE_ICONS[s], barW: w - 12, textScale: mobile ? Math.min(1.5, (w-42)/Math.max(1,textWidth(t(s)))) : 1 });
      if (mobile) Object.assign(lastTap()!, { x0: x + 4, x1: x + w - 4, y0: yy - 5, y1: yy - 5 + step, preciseY: true });
    });
    if (p.rush) {
      this.renderRush(ctx, p);
      this.renderAsk(ctx);
      return;
    }
    // сводка справа: окошко зоны, цифры, приёмы
    const s = p.save;
    const rx = 202;
    const rw = 248;
    const rh = 150;
    y = Math.round((VIEW_H - rh) / 2);
    drawPanel(ctx, rx, y, rw, rh, { style: 'glass', accent: ZONES[p.def.zone].accent });
    const z = ZONES[p.def.zone];
    const vw = rw - 12;
    ctx.fillStyle = K.ink;
    ctx.fillRect(rx + 5, y + 5, vw + 2, 30);
    ctx.drawImage(zoneVignette(p.def.zone, vw, 28), rx + 6, y + 6);
    drawText(ctx, z.name, rx + 12, y + 9, { color: '#ffffff', outline: K.ink });
    if (p.def.name) drawText(ctx, p.def.name, rx + 12, y + 20, { color: z.accent, outline: K.ink });
    drawText(ctx, p.rules.name, rx + rw - 10, y + 9, { align: 'right', color: p.rules.color, outline: K.ink });
    if (s.ngPlus > 0) drawText(ctx, `Новая игра+${s.ngPlus}`, rx + rw - 10, y + 20, { align: 'right', color: UI.teal, outline: K.ink });
    // два столбца цифр
    const c1 = rx + 10;
    const c2 = rx + rw / 2 + 4;
    const cw = rw / 2 - 16;
    const sy = y + 40;
    const route = expedition && (atlas || p.def.zone === 'city') ? cityRoute(s) : null;
    const pc = route ? 100 * route.step / route.total : completion(s,expeditionAmuletMode(p));
    statRow(ctx, 'time', t('Время'), formatTime(s.time), c1, sy, cw);
    statRow(ctx, 'coin', 'Монеты', String(s.coins), c2, sy, cw, K.coin);
    statRow(ctx, 'star', route ? 'Маршрут' : t('Пройдено'), route ? `${route.step}/${route.total}` : `${pc}%`, c1, sy + 12, cw, UI.sel);
    drawBar(ctx, c2 + 2, sy + 16, cw - 2, pc / 100, z.accent, 2);
    if (route) {
      statRow(ctx, 'map', 'Комнаты', roomsSeen(s).join('/'), c1, sy + 24, cw);
      statRow(ctx, 'secret', 'Тайники', secretsFound(s).join('/'), c2, sy + 24, cw);
      const note=routeGuidanceEnabled(this.rush)
        ? routeGuidanceMode(s.routeGuidance)==='explore'?'':t('Ориентир можно запросить в паузе.')
        : route.text;
      wrapText(note, rw - 22).forEach((line, i) =>
        drawText(ctx, line, c1, sy + 38 + i * 11, { color: UI.teal }));
    } else {
      statRow(ctx, 'guard', 'Стражи', `${BOSS_IDS.filter((b) => s.flags['boss:' + b]).length}/7`, c1, sy + 24, cw);
      statRow(ctx, 'fresco', 'Фрески', `${s.frescoes.length}/9`, c2, sy + 24, cw);
      statRow(ctx, 'song', 'Песня', `${songCount(s)}/${SONG.length}`, c1, sy + 36, cw);
      statRow(ctx, 'secret', 'Тайники', secretsFound(s).join('/'), c2, sy + 36, cw);
      statRow(ctx, 'quest', 'Поручения', questsDone(s).join('/'), c1, sy + 48, cw);
      statRow(ctx, 'heart', 'Сердца', String(s.maxHp), c2, sy + 48, cw, '#ff7a9a');
    }
    // приёмы: то, чему не учит ни одно святилище
    drawDivider(ctx, rx + 10, sy + 63, rw - 20);
    const my = sy + 69;
    drawText(ctx, fillKeys('Замах: держи {attack} и отпусти', p.input), c1, my, { color: UI.text });
    drawText(ctx, p.has('dash') ? fillKeys('Выпад: {attack} в рывке', p.input) : 'Выпад: ???', c1, my + 11, { color: p.has('dash') ? UI.text : UI.dim });
    drawText(ctx, fillKeys('Удар вниз: в прыжке {down} + {attack}', p.input), c1, my + 22, { color: UI.text });
    this.renderAsk(ctx);
  }
  private renderAsk(ctx: CanvasRenderingContext2D): void {
    if (this.page !== 'quit') return;
    const title = !this.rush ? 'Выйти? Игра сохранится.' : this.ask === 'again' ? 'Начать бой заново?' : this.ask === 'setup' ? 'Бросить бой и сменить правила?' : 'Выйти? Бой не сохранится.';
    const w = Math.max(192, textWidth(title) + 44);
    drawScrim(ctx, 0.5);
    // пункты паузы под окном больше не нажимаются: касание по ним листало бы «Да / Нет» и могло ответить «Да»
    dropTaps();
    drawPanel(ctx, VIEW_W / 2 - w / 2, VIEW_H / 2 - 22, w, 50, { title });
    menuItem(ctx, t('Да'), VIEW_W / 2 - 34, VIEW_H / 2 + 2, this.sub === 0, { align: 'center' });
    menuItem(ctx, t('Нет'), VIEW_W / 2 + 34, VIEW_H / 2 + 2, this.sub === 1, { align: 'center' });
  }
  /** Сводка боя со стражами: кто перед тобой, какой по счёту, время и правила — и ничего про мир. */
  private renderRush(ctx: CanvasRenderingContext2D, p: Play): void {
    const r = p.rush!;
    const s = p.save;
    const rx = 202;
    const rw = 248;
    const rh = 150;
    const y = Math.round((VIEW_H - rh) / 2);
    const z = ZONES[p.def.zone];
    drawPanel(ctx, rx, y, rw, rh, { style: 'glass', accent: p.rules.color });
    const vw = rw - 12;
    ctx.fillStyle = K.ink;
    ctx.fillRect(rx + 5, y + 5, vw + 2, 30);
    ctx.drawImage(zoneVignette(p.def.zone, vw, 28), rx + 6, y + 6);
    const foe = r.arenas[Math.min(r.i, r.arenas.length - 1)]!;
    drawText(ctx, BOSS_NAMES[foe.id] ?? '', rx + 12, y + 9, { color: '#ffffff', outline: K.ink });
    drawText(ctx, p.def.name ?? z.name, rx + 12, y + 20, { color: z.accent, outline: K.ink });
    drawText(ctx, p.rules.name, rx + rw - 10, y + 9, { align: 'right', color: p.rules.color, outline: K.ink });
    if (r.arenas.length > 1) drawText(ctx, `Страж ${Math.min(r.i + 1, r.arenas.length)} из ${r.arenas.length}`, rx + rw - 10, y + 20, { align: 'right', color: UI.sel, outline: K.ink });
    const c1 = rx + 10;
    const c2 = rx + rw / 2 + 4;
    const cw = rw / 2 - 16;
    const sy = y + 40;
    statRow(ctx, 'time', t('Время'), formatTime(s.time), c1, sy, cw);
    statRow(ctx, 'heart', 'Сердца', `${p.hp}/${p.maxHearts}`, c2, sy, cw, '#ff7a9a');
    const b = p.bossActive as unknown as { hp: number; maxHp: number } | null;
    statRow(ctx, 'guard', 'Страж', b ? `${Math.max(0, Math.ceil((b.hp / b.maxHp) * 100))}%` : '—', c1, sy + 12, cw, b ? p.rules.color : UI.dim);
    statRow(ctx, 'trophy', 'Зачёт', r.official ? 'да' : 'свои правила', c2, sy + 12, cw, r.official ? UI.teal : UI.dim);
    // амулеты этого боя
    drawDivider(ctx, rx + 10, sy + 27, rw - 20);
    if (s.equipped.length === 0) drawText(ctx, 'Амулеты: налегке.', c1, sy + 33, { color: UI.dim });
    const worn = amuletCatalog(expeditionAmuletMode(p)).filter((a) => s.equipped.includes(a.id));
    if (worn.length <= 4)
      worn.forEach((a, i) => {
        const ax = i % 2 ? c2 : c1;
        const ay = sy + 33 + (i >> 1) * 11;
        ctx.fillStyle = a.color;
        ctx.fillRect(ax + 1, ay + 3, 3, 3);
        drawText(ctx, isExpeditionAmuletId(a.id)?t(a.name):a.name, ax + 8, ay, { color: UI.text });
      });
    else {
      // много — значками в ряд, как на экране правил
      drawText(ctx, `Амулетов: ${worn.length}`, c1, sy + 33, { color: UI.text });
      drawText(ctx, `ячеек ${usedSlots(s.equipped,expeditionAmuletMode(p))}`, rx + rw - 10, sy + 33, { align: 'right', color: UI.teal });
      worn.forEach((a, i) => drawIcon(ctx, 'amulet', c1 + 5 + i * 15, sy + 50, amuletPal(a.color, true)));
    }
    // приёмы
    drawDivider(ctx, rx + 10, sy + 59, rw - 20);
    const my = sy + 65;
    drawText(ctx, fillKeys('Замах: держи {attack} и отпусти', p.input), c1, my, { color: UI.text });
    drawText(ctx, fillKeys('Выпад: {attack} в рывке', p.input), c1, my + 11, { color: UI.text });
    drawText(ctx, fillKeys('Удар вниз: в прыжке {down} + {attack}', p.input), c1, my + 22, { color: UI.text });
  }
  renderGear(ctx: CanvasRenderingContext2D, p: Play): void {
    drawPanel(ctx, 14, 14, VIEW_W - 28, VIEW_H - 28, { title: t('Способности') });
    // способности: семь строк с значком, кнопкой и подсказкой
    ABILITIES.forEach((a, i) => {
      const has = p.has(a);
      const y = 27 + i * 30;
      const info = ABILITY_INFO[a];
      // гнездо
      ctx.fillStyle = K.ink;
      ctx.fillRect(26, y - 1, 15, 15);
      ctx.fillStyle = has ? '#3a2a18' : '#1a1228';
      ctx.fillRect(27, y, 13, 13);
      ctx.fillStyle = has ? K.gold : '#2e2440';
      ctx.fillRect(27, y, 13, 1);
      drawIcon(ctx, ABILITY_ICON[a], 33, y + 6, has ? undefined : DIM);
      drawText(ctx, has ? info.name : '???', 48, y, { color: has ? UI.sel : K.faint });
      if (has) {
        const key = actionLabel(p.input, info.action as never);
        const kw = textWidth(key) + 6;
        ctx.fillStyle = '#2a1f3a';
        ctx.fillRect(250 - kw, y - 1, kw, 11);
        drawText(ctx, key, 247, y, { color: UI.teal, align: 'right', shadow: null });
        wrapText(info.hint, 212).slice(0, 2).forEach((l, k) => drawText(ctx, l, 48, y + 10 + k * 9, { color: k ? UI.dim : '#d8cce8', shadow: null }));
      } else drawText(ctx, 'Святилище ещё ждёт.', 48, y + 10, { color: '#3a2e4a', shadow: null });
    });
    // вертикальный разделитель
    const g = ctx.createLinearGradient(0, 30, 0, VIEW_H - 40);
    g.addColorStop(0, 'rgba(216,168,74,0)');
    g.addColorStop(0.5, 'rgba(216,168,74,0.6)');
    g.addColorStop(1, 'rgba(216,168,74,0)');
    ctx.fillStyle = g;
    ctx.fillRect(262, 30, 1, VIEW_H - 70);
    // амулеты
    const x = 274;
    drawIcon(ctx, 'amulet', x + 5, 33);
    drawText(ctx, t('Амулеты'), x + 14, 28, { color: UI.sel });
    const used = usedSlots(p.save.equipped,expeditionAmuletMode(p));
    // в бою со стражами ячеек бывает больше, чем влезает значков, — тогда числом
    if (p.save.slotsMax > GEAR_SLOT_ICONS) drawText(ctx, `${used}/${p.save.slotsMax}`, VIEW_W - 30, 28, { align: 'right', color: UI.teal });
    else for (let i = 0; i < p.save.slotsMax; i++) drawIcon(ctx, i < used ? 'slotOn' : 'slotOff', VIEW_W - 34 - (p.save.slotsMax - 1 - i) * 11, 33);
    const own = amuletCatalog(expeditionAmuletMode(p)).filter((a) => p.save.amulets.includes(a.id));
    if (own.length === 0) {
      drawText(ctx, 'Пока пусто.', x, 48, { color: UI.dim });
      drawText(ctx, 'Загляни к Мирзо на базар.', x, 59, { color: UI.dim });
    }
    // длинный список сжимается, чтобы не лечь на нижнюю строку: с описаниями влезает GEAR_FULL амулетов, дальше — одни названия
    const full = own.length <= GEAR_FULL;
    const step = full ? (own.length > 9 ? 17 : 20) : listStep(own.length, GEAR_SPAN, 15, 10);
    own.forEach((a, i) => {
      const on = p.save.equipped.includes(a.id);
      const y = 46 + i * step;
      drawIcon(ctx, 'amulet', x + 5, y + (full ? 6 : 5), amuletPal(a.color, on));
      drawText(ctx, isExpeditionAmuletId(a.id)?t(a.name):a.name, x + 14, y, { color: on ? UI.text : UI.dim });
      if (on) drawIcon(ctx, 'check', VIEW_W - 30, y + 5);
      if (full) drawText(ctx, isExpeditionAmuletId(a.id)?t(a.desc):a.desc, x + 14, y + 9, { color: '#6a5a8a', shadow: null });
    });
    // сердца, свет, осколки
    drawDivider(ctx, 30, VIEW_H - 36, VIEW_W - 60);
    const by = VIEW_H - 30;
    drawIcon(ctx, 'heart', 150, by + 5);
    drawText(ctx, `${p.maxHearts}`, 158, by, { color: '#ff9ab0' });
    drawIcon(ctx, 'lamp', 200, by + 5);
    drawText(ctx, `${p.save.lightMax}`, 208, by, { color: UI.sel });
    const sx = 250 + drawText(ctx, 'осколки сердца', 250, by, { color: UI.dim }) + 6;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = K.ink;
      ctx.fillRect(sx + i * 8, by + 1, 7, 7);
      ctx.fillStyle = i < p.save.heartShards % 4 ? '#ff3d6b' : '#2e2440';
      ctx.fillRect(sx + 1 + i * 8, by + 2, 5, 5);
    }
  }
  renderJournal(ctx: CanvasRenderingContext2D, p: Play): void {
    drawPanel(ctx, 14, 14, VIEW_W - 28, VIEW_H - 28, { title: t('Журнал') });
    const native=routeGuidanceEnabled(this.rush),lang=getLang();
    const bird=riverCacheJournalEntry(p.save,native,lang),plate=neonCacheJournalEntry(p.save,native,lang),findsEntry=bird||plate,panorama=cloudEndJournalEntry(p.save,native,lang),album=echoCacheJournalEntry(p.save,native,lang),visual=album||panorama,tabs=5+Number(!!findsEntry)+Number(!!visual);
    if(this.tab>=tabs)this.tab=tabs-1;
    const shell=journalShell(lang),labels=journalTabs(lang,findsEntry?findsEntry.tab:undefined,visual?visual.tab:undefined);
    const tabIcons:IconName[]=['fresco','quest','people','guard','summary',...(findsEntry?['secret' as const]:[]),...(visual?['map' as const]:[])];
    // With the panorama, the extra tab uses the same tap centers and text-only
    // labels, keeping every translated label and selection inside the panel.
    drawTabs(ctx,labels,visual?null:tabIcons,this.tab,20,28,440);
    drawDivider(ctx, 24, 46, VIEW_W - 48);
    const s = p.save;
    const LX = 36;
    // новая вкладка въезжает со стороны перелистывания и проявляется
    if (this.tab !== this.shownTab) {
      this.flipDir = (this.tab - this.shownTab + tabs) % tabs <= Math.floor(tabs/2) ? 1 : -1;
      this.flipAt = this.t;
      this.shownTab = this.tab;
    }
    const fk = Math.min(1, (this.t - this.flipAt) / 14);
    const fe = 1 - (1 - fk) ** 3;
    const sh = Math.round(this.flipDir * (1 - fe) * 30);
    ctx.save();
    if (fk < 1) {
      ctx.beginPath();
      ctx.rect(18, 48, VIEW_W - 36, VIEW_H - 48 - 34);
      ctx.clip();
      ctx.translate(sh, 0);
    }
    if (this.tab === 0) {
      const localized = expedition && !atlas && !p.rush;
      FRESCO_IDS.forEach((id, i) => {
        const has = s.frescoes.includes(id);
        const label=has ? frescoTranscription(id, FRESCOES[id]!, localized).title : localized ? frescoUnknown() : '— не найдена —';
        menuItem(ctx, label, LX, 54 + i * 19, i === this.sub, { textScale:phoneUI()?Math.min(1.4,169/Math.max(1,textWidth(label))):1, disabled: !has, icon:'fresco', barW:196 });
      });
      const id = FRESCO_IDS[this.sub]!;
      if (s.frescoes.includes(id)) {
        drawFramed(ctx, frescoArt(id), 262, 58, 160, 120);
        drawText(ctx, frescoTranscription(id, FRESCOES[id]!, localized).title, 342, 186, { align: 'center', color: UI.sel });
        drawText(ctx, localized ? frescoReadMenu() : 'Выбор — прочитать', 342, 200, { align: 'center', color: UI.dim });
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        ctx.fillRect(262, 58, 160, 120);
        drawIcon(ctx, 'fresco', 342, 112, DIM);
        drawText(ctx, localized ? frescoSearch() : 'Ищи на стенах старых мест.', 342, 186, { align: 'center', color: K.faint });
      }
      drawText(ctx, localized ? frescoProgress(s.frescoes) : `Найдено ${s.frescoes.length} из ${FRESCO_IDS.length}`, LX - 8, VIEW_H - 44, { color: UI.dim });
    } else if (this.tab === 1) {
      const list = this.errands(p);
      if (list.length === 0) {
        drawIcon(ctx, 'quest', VIEW_W / 2, 74, DIM);
        drawText(ctx, shell.emptyQuest, VIEW_W / 2, 88, { align: 'center', color: UI.dim });
        drawText(ctx, shell.emptyQuestHelp, VIEW_W / 2, 102, { align: 'center', color: UI.dim });
      }
      // Соседняя страница — соседняя строка для тача: касание стрелки
      // переводит выделение через край, не заводя отдельного режима управления.
      const vadimWords=expedition&&!atlas&&!this.rush?VADIM_WORDS[getLang()]:null;
      const qp = questPage(this.sub, list.length);
      if (qp.start > 0) menuItem(ctx, shell.previous, LX, 51, false, { barW: 180, color: UI.dim });
      list.slice(qp.start, qp.end).forEach((q, row) => {
        const selected = qp.start + row === this.sub;
        const done = q.done(s);
        menuItem(ctx, q.id==='fann_trail'&&vadimWords?vadimWords.quest:q.name, LX, 70 + row * 16, selected, { disabled: done && !selected, icon: done ? 'check' : 'quest', barW: 180 });
      });
      if (qp.end < list.length) menuItem(ctx, shell.next, LX, 204, false, { barW: 180, color: UI.dim });
      if (qp.count > 1) drawText(ctx, `${qp.number}/${qp.count}`, 207, VIEW_H - 44, { align: 'right', color: UI.dim });
      const q = list[this.sub];
      if (q) {
        const done = q.done(s);
        const x = 230;
        drawPanel(ctx, x - 6, 52, 222, 178, { style: 'glass', accent: done ? K.teal : K.gold, flat: true });
        const sharif=q.id==='boot'&&expedition&&!atlas&&!this.rush?sharifJournalUi():null;
        if (sharif) registerSharifPortrait();
        const face = getPortrait(q.giver);
        if (face) drawFramed(ctx, face, x + 2, 60, 48, 48);
        const vadim=q.id==='fann_trail'?vadimWords:null;
        const oldVadim=!!vadim&&!fannJournalLinked();
        const sealed=oldVadim&&!vadimWestLinked();
        const yarn=q.id==='yarn'&&expedition&&!atlas&&!this.rush?YARN_COPY[getLang()]:null;
        const vadimStatus=vadim&&getLang()==='tg'?{done:'иҷро шуд',of:'аз',reward:'Мукофот:',active:'дар роҳ'}:vadim&&getLang()==='en'?{done:'complete',of:'of',reward:'Reward:',active:'in progress'}:null;
        const observatory=q.id==='observatory'&&expedition&&!atlas&&!this.rush?STAR_SHUTTER_JOURNAL:null;
        drawText(ctx, yarn?.title??vadim?.quest??q.name, x + 58, 60, { color: UI.sel });
        drawText(ctx, observatory ? guidanceLocale(getLang(), observatory.giver) : yarn?.umed??sharif?.giver??vadim?.name??(expedition&&!atlas&&q.giver==='umed'?ASHT_CAMP_WORDS[getLang()].name:NPCS[q.giver]?.name)??'', x + 58, 72, { color: NPCS[q.giver]?.color ?? UI.dim });
        const pr = q.progress?.(s);
        if (done) {
          drawIcon(ctx, 'check', x + 63, 90);
          drawText(ctx, observatory ? guidanceLocale(getLang(), observatory.done) : yarn?.done??sharif?.done??vadimStatus?.done??shell.done, x + 70, 85, { color: UI.teal });
        } else if (pr) {
          drawText(ctx, `${pr[0]} ${observatory ? guidanceLocale(getLang(), observatory.of) : yarn?.of??sharif?.of??vadimStatus?.of??shell.of} ${pr[1]}`, x + 58, 85, { color: UI.text });
          drawBar(ctx, x + 100, 89, 100, pr[0] / Math.max(1, pr[1]));
        } else drawText(ctx, yarn?.active??sharif?.active??vadimStatus?.active??shell.active, x + 58, 85, { color: UI.text });
        drawDivider(ctx, x, 116, 210);
        const publishedRoute=q.id==='expedition_price_of_light'&&routeGuidanceEnabled(this.rush);
        const marks=oldVadim&&vadim&&!sealed?(trailMarksJournal(s,getLang())??trailFaultJournal(s,getLang())??trailMirrorJournal(s,getLang())??trailRopeJournal(s,getLang())):null;
        const chalk=marks&&done?vadim?.after:marks;
        const text=chalk??(sealed&&vadim?(done?vadim.after:vadim.recorded):null)??(done?q.after:publishedRoute?
          (routeGuidanceMode(s.routeGuidance)==='explore'?p.def.name??ZONES[p.def.zone].name:t('Ориентир можно запросить в паузе.')):q.hint(s));
        const body=wrapText(text,200).slice(0,7);
        body.forEach((l, k) => drawText(ctx, l, x + 2, 124 + k * 11, { color: UI.text }));
        const ry = 130 + body.length * 11;
        drawIcon(ctx, sharif||yarn?'quest':'coin', x + 7, ry + 5, done ? DIM : undefined);
        drawText(ctx, `${observatory ? guidanceLocale(getLang(), observatory.reward) : yarn?.rewardLabel??sharif?.rewardLabel??vadimStatus?.reward??shell.reward} ${(sealed||chalk)&&vadim?vadim.reward:q.reward}`, x + 16, ry, { color: done||sharif||yarn ? UI.dim : K.coin });
      }
      const [qd, qn] = questsDone(s);
      drawText(ctx, journalCompleted(lang,qd,qn), LX - 8, VIEW_H - 44, { color: UI.dim });
    } else if (this.tab === 2) {
      const ppl = this.people(p);
      if (ppl.length === 0) {
        drawIcon(ctx, 'people', VIEW_W / 2, 74, DIM);
        drawText(ctx, shell.emptyPeople, VIEW_W / 2, 88, { align: 'center', color: UI.dim });
      }
      // длинный список сжимается, чтобы не лечь на строку подсказок
      const step = listStep(ppl.length, JOURNAL_SPAN, 14, 11);
      ppl.forEach((id, i) => menuItem(ctx, NPCS[id]!.name, LX, 54 + i * step, i === this.sub, { icon: 'npc', barW: 180, color: NPCS[id]!.color }));
      const id = ppl[this.sub];
      if (id) {
        const d = NPCS[id]!;
        const face = getPortrait(id);
        if (face) drawFramed(ctx, face, 300, 56, 72, 72, d.color);
        drawText(ctx, d.name, 336, 136, { align: 'center', color: d.color });
        const last = [...d.talks].reverse().find((tk) => s.flags['talk:' + tk.id]);
        const line = expedition ? cityQuote(s, id, getLang()) : last?.lines.find(([w]) => w === id)?.[1] ?? '';
        const lines = wrapText(`«${line}»`, 196).slice(0, 6);
        const bh = 10 + lines.length * 11;
        drawPanel(ctx, 236, 150, 204, bh, { style: 'glass', accent: d.color, flat: true });
        // хвостик реплики
        ctx.fillStyle = 'rgba(30,18,54,0.95)';
        ctx.fillRect(333, 147, 6, 3);
        ctx.fillRect(335, 145, 2, 2);
        lines.forEach((l, k) => drawText(ctx, l, 242, 155 + k * 11, { color: UI.text }));
      }
    } else if (this.tab === 3) {
      BOSS_IDS.forEach((b, i) => this.bossCard(ctx, s, b, 31 + (i % 4) * 106, 54 + Math.floor(i / 4) * 50));
      // стражи вне песни: каждого показываем, только когда герой добрался до его зоны (балка — t_, тайный Ашт — a_)
      // о скрытом страже журнал молчит, пока тот не повержен
      const aside: string[] = [...OPTIONAL_BOSSES.filter((b) => s.visited.some((id) => id.startsWith(b === 'khurshed' ? 'a_' : 't_'))), ...HIDDEN_BOSSES.filter((b) => !!s.flags['boss:' + b])];
      if (aside.length) {
        drawDivider(ctx, 30, 160, VIEW_W - 60);
        drawText(ctx, 'Вне песни', VIEW_W / 2, 164, { align: 'center', color: UI.dim });
        aside.forEach((b, i) => this.bossCard(ctx, s, b, 31 + i * 106, 178));
      }
    } else if(visual&&this.tab===(findsEntry?6:5)){
      if(panorama){
        drawPanel(ctx,30,58,VIEW_W-60,album?77:118,{style:'glass',accent:ZONES.asht.accent,flat:true});
        drawIcon(ctx,'map',56,album?83:86,DIM);
        drawText(ctx,panorama.title,84,album?66:70,{color:UI.sel});
        drawText(ctx,panorama.thanks,84,album?80:90,{color:UI.dim});
        wrapText(panorama.detail,VIEW_W-100).forEach((line,i)=>drawText(ctx,line,48,(album?99:116)+i*12,{color:UI.text}));
      }
      if(album){
        const y=panorama?145:66;
        drawPanel(ctx,30,y,VIEW_W-60,76,{style:'glass',accent:K.teal,flat:true});
        echoAlbumPhoto(ctx,43,y+12);
        drawText(ctx,album.title,135,y+11,{color:UI.sel});
        drawText(ctx,album.detail,135,y+24,{color:UI.dim});
        wrapText(album.caption,294).forEach((line,i)=>drawText(ctx,line,135,y+41+i*12,{color:UI.text}));
      }
    } else if(this.tab===5&&findsEntry){
      const finds=riverKeepsakeEntries(s,routeGuidanceEnabled(this.rush),getLang())??[];
      finds.forEach((card,i)=>{
        const x=30+(i%2)*216,y=58+Math.floor(i/2)*(plate?58:78);
        drawPanel(ctx,x,y,204,plate?54:65,{style:'glass',accent:K.teal,flat:true});
        if(card.id==='guides')windCachePatchIcon(ctx,x+20,y+25);
        else if(card.id==='lantern')shiftLanternIcon(ctx,x+20,y+25);
        else if(card.id==='repair')drawIcon(ctx,'quest',x+20,y+25);
        else riverCacheBirdIcon(ctx,x+20,y+26);
        const title=wrapText(card.title,162),detail=wrapText(card.detail,162);
        title.forEach((line,k)=>drawText(ctx,line,x+36,y+(plate?5:12)+k*11,{color:UI.sel}));
        detail.forEach((line,k)=>drawText(ctx,line,x+36,y+(plate?7:15)+title.length*11+k*11,{color:UI.dim}));
      });
      if(plate){
        const y=finds.length>2?178:finds.length?120:66;
        drawPanel(ctx,30,y,VIEW_W-60,finds.length?54:61,{style:'glass',accent:K.teal,flat:true});
        neonCachePlateIcon(ctx,59,y+21);
        drawText(ctx,plate.title,84,y+7,{color:UI.sel});
        wrapText(plate.detail,340).forEach((line,i)=>drawText(ctx,line,84,y+20+i*12,{color:UI.dim}));
      }
    } else {
      const sx = 30;
      const sw = 190;
      const route = expedition && (atlas || p.def.zone === 'city') ? cityRoute(s) : null;
      const rows: [IconName, string, string, string?][] = route ? [
        ['time', t('Время'), formatTime(s.time)],
        ['star', 'Маршрут', `${route.step} из ${route.total}`, UI.sel],
        ['map', 'Комнат', roomsSeen(s).join(' из ')],
        ['heart', 'Падений', String(s.deaths), '#ff7a9a'],
        ['bolt', 'Рывок', s.abilities.includes('dash') ? 'есть' : 'нет'],
        ['coin', 'Монеты', String(s.coins)],
        ['quest', 'Связь', s.flags.c_dispatch_done ? 'есть' : 'нет'],
        ['time', 'Вызов Седы', s.flags.c_dispatch_lap_frames ? formatTime(s.flags.c_dispatch_lap_frames) : '—'],
        ['secret', 'Тайников', secretsFound(s).join(' из ')],
      ] : [
        ['time', t('Время'), formatTime(s.time)],
        ['star', t('Пройдено'), `${completion(s,expeditionAmuletMode(p))}%`, UI.sel],
        ['map', 'Комнат', String(s.visited.length)],
        ['heart', 'Падений', String(s.deaths), '#ff7a9a'],
        ['bolt', 'Способностей', `${s.abilities.length} из 7`],
        ['amulet', 'Амулетов', `${ownedAmuletCount(s,expeditionAmuletMode(p))} из ${amuletCatalog(expeditionAmuletMode(p)).length}`],
        ['fresco', 'Фресок', `${s.frescoes.length} из 9`],
        ['quest', 'Поручений', questsDone(s).join(' из ')],
        ['secret', 'Тайников', secretsFound(s).join(' из ')],
      ];
      rows.forEach(([ic, l, v, c], i) => {
        if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.03)';
          ctx.fillRect(sx - 4, 52 + i * 18, sw + 8, 16);
        }
        statRow(ctx, ic, l, v, sx, 55 + i * 18, sw, c);
      });
      const tx = 250;
      // Expedition guides the current room; other worlds show the song objective.
      const guided=routeGuidanceEnabled(this.rush);
      const courtKeepsakes=courtKeepsakeCards(s,guided,getLang());
      const legacyKeepsake=!courtKeepsakes&&(windCacheJournalEntry(s,guided,getLang())||shiftLanternJournalEntry(s,guided,getLang()));
      let hy=86;
      if(guided){
        drawPanel(ctx,tx-6,50,VIEW_W-tx-20,29,{style:'glass',accent:ZONES[p.def.zone].accent,flat:true});
        drawIcon(ctx,'map',tx+5,60);
        const mode=routeGuidanceMode(s.routeGuidance);
        drawText(ctx,t(ROUTE_GUIDANCE_LABEL),tx+14,55,{color:UI.sel});
        drawText(ctx,mode==='explore'?(p.def.name??ZONES[p.def.zone].name):(routeGuidanceRegion(p)??t('Ориентир можно запросить в паузе.')),
          tx,67,{color:UI.dim});
      }else{
        const nx = whereNext(s, p.def.id);
        const nz = ZONES[nx.zone];
        // The Lake-to-Steps cue still needs room for the optional return direction.
        const detailedRoute = nx.detailed || expedition && (nx.zone === 'lake' || (!atlas && (nx.room === 'k_root' || nx.room === 'k_maze' || nx.room === 'k_fann_ascent' || nx.room === 'k_fann_gallery' || nx.room === 'k_fann_echo' || nx.room === 'k_fann_return' || nx.room === 'k_boss' || nx.room === 'k_fann_drain' || nx.room === 'k_siphon' || nx.room === 'k_bellows')) || (!atlas && (nx.room === 'r_stair' || nx.room === 'r_watch' || nx.room === 'r_threshold_yard' || nx.room === 'r_hall1' || nx.room === 'r_shrine' || nx.room === 'r_court' || nx.room === 'r_temple' || nx.room === 'r_sogd_rail' || nx.room === 'r_sogd_daylight' || nx.room === 'r_market' || nx.room === 'r_crypt' || nx.room === 'r_boss' || nx.room === 'r_deep' || nx.room === 'r_sogd_edict' || nx.room === 'r_sogd_cloth' || nx.room === 'r_sogd_gate_top' || nx.room === 'r_sogd_gate_inside')));
        const body = wrapText(nx.text, 180).slice(0, detailedRoute ? 4 : 2);
        const ch = 24 + body.length * 11;
        drawPanel(ctx, tx - 6, 50, VIEW_W - tx - 20, ch, { style: 'glass', accent: nz.accent, flat: true });
        drawIcon(ctx, 'map', tx + 5, 60);
        drawText(ctx, 'Куда идти', tx + 14, 55, { color: UI.sel });
        drawText(ctx, nz.name, VIEW_W - 34, 55, { align: 'right', color: nz.accent });
        body.forEach((l, k) => drawText(ctx, l, tx, 68 + k * 11, { color: UI.text }));
        hy = 50 + ch + 8;
      }
      if (route) {
        drawIcon(ctx, 'secret', tx + 5, hy + 5);
        drawText(ctx, 'Тайники в знакомых местах', tx + 14, hy, { color: UI.sel });
        const places=[...roomInfos().values()].filter(r=>s.visited.includes(r.def.id)&&
          (guided?r.hintedSecrets.some(k=>s.collected.includes(k)):r.hintedSecrets.length));
        if(!places.length)drawText(ctx,guided?'—':'Осмотрись на крышах.',tx,hy+15,{color:K.faint});
        places.slice(0, 8).forEach(({ def, hintedSecrets: secrets }, i) => {
          const found = secrets.filter((key) => s.collected.includes(key)).length;
          const color = guided || found === secrets.length ? UI.teal : UI.dim;
          const y = hy + 15 + i * 13;
          const name = wrapText(def.name ?? def.id, 162)[0] ?? '';
          drawText(ctx, name, tx, y, { color });
          drawText(ctx, guided?String(found):`${found}/${secrets.length}`, VIEW_W - 34, y, { align: 'right', color });
        });
      } else {
        const sp = Object.entries(s.splits).sort((a, b) => a[1] - b[1]);
        drawIcon(ctx, 'time', tx + 5, hy + 5);
        drawText(ctx, 'Сплиты по зонам', tx + 14, hy, { color: UI.sel });
        if (sp.length === 0) drawText(ctx, 'Пока ни одной новой зоны.', tx, hy + 15, { color: K.faint });
        sp.forEach(([zz, f], i) => {
          const zd = ZONES[zz as ZoneId];
          const y = hy + 15 + i * (courtKeepsakes?11:legacyKeepsake?10:12);
          ctx.fillStyle = zd?.accent ?? UI.dim;
          ctx.fillRect(tx + 2, y + 3, 4, 4);
          drawText(ctx, zd?.name ?? zz, tx + 12, y, { color: UI.dim });
          drawText(ctx, formatTime(f), VIEW_W - 34, y, { align: 'right', color: UI.text });
        });
      }
      // Keep the paid Expedition keepsake below the last existing place row;
      // never add it to secret/fresco/amulet totals or reveal it before pickup.
      if(courtKeepsakes){
        for(const card of courtKeepsakes){
          drawPanel(ctx,card.x,CKB.y,CKB.w,CKB.h,{style:'glass',accent:K.teal,flat:true});
          const symbolFits=Math.max(textWidth(card.title),textWidth(card.detail))<=CKB.w-32;
          if(symbolFits){
            if(card.id==='guides')windCachePatchIcon(ctx,card.x+13,CKB.y+12);
            else if(card.id==='lantern')shiftLanternIcon(ctx,card.x+13,CKB.y+12);
            else drawIcon(ctx,'quest',card.x+13,CKB.y+12);
          }
          const textX=symbolFits?card.x+25:card.x+CKB.w/2;
          const align=symbolFits?'left':'center';
          drawText(ctx,card.title,textX,CKB.titleY,{align,color:UI.sel});
          drawText(ctx,card.detail,textX,CKB.detailY,{align,color:UI.dim});
        }
      }else{
        const guidePatch=windCacheJournalEntry(s,guided,getLang());
        if(guidePatch){
          drawPanel(ctx,WCJ.x,WCJ.y,WCJ.w,WCJ.h,{style:'glass',accent:K.teal,flat:true});
          windCachePatchIcon(ctx,WCJ.iconX,WCJ.iconY);
          drawText(ctx,guidePatch.title,WCJ.textX,WCJ.titleY,{color:UI.sel});
          drawText(ctx,guidePatch.detail,WCJ.textX,WCJ.detailY,{color:UI.dim});
        }
        const lantern=shiftLanternJournalEntry(s,guided,getLang());
        if(lantern){
          drawPanel(ctx,SLJ.x,SLJ.y,SLJ.w,SLJ.h,{style:'glass',accent:K.teal,flat:true});
          shiftLanternIcon(ctx,SLJ.iconX,SLJ.iconY);
          drawText(ctx,lantern.title,SLJ.textX,SLJ.titleY,{color:UI.sel});
          drawText(ctx,lantern.detail,SLJ.textX,SLJ.detailY,{color:UI.dim});
        }
      }
    }
    if (fk < 1) {
      // проявление: тёмная вуаль поверх въезжающей страницы тает
      ctx.globalAlpha = 0.8 * (1 - fe);
      ctx.fillStyle = '#120b20';
      ctx.fillRect(18 - sh, 48, VIEW_W - 36, VIEW_H - 48 - 34);
    }
    ctx.restore();
    drawHints(
      ctx,
      p.input,
      [
        ['left', ''],
        ['right', shell.tabs],
        ['back', shell.back],
      ],
      VIEW_H - 31,
    );
  }
  /** Карточка стража: окошко его зоны, имя, звезда. Непобеждённый — в тени. */
  private bossCard(ctx: CanvasRenderingContext2D, s: Play['save'], b: string, x: number, y: number): void {
    const beat = !!s.flags['boss:' + b];
    const z = BOSS_ZONE[b] ?? 'city';
    const w = 100;
    const h = 42;
    ctx.fillStyle = K.ink;
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.globalAlpha = beat ? 1 : 0.3;
    ctx.drawImage(zoneVignette(z, w, h), x, y);
    ctx.globalAlpha = 1;
    ctx.fillStyle = beat ? ZONES[z].accent : '#3a2e4a';
    ctx.fillRect(x - 1, y + h, w + 2, 1);
    if (beat) {
      drawIcon(ctx, 'star', x + w - 8, y + 8);
      const lines = wrapText(BOSS_NAMES[b]!, w - 10);
      lines.forEach((l, k) => drawText(ctx, l, x + w / 2, y + h - 12 - (lines.length - 1 - k) * 10, { align: 'center', color: '#ffffff', outline: K.ink }));
    } else {
      drawIcon(ctx, 'boss', x + w / 2, y + 16, DIM);
      drawText(ctx, '???', x + w / 2, y + h - 12, { align: 'center', color: UI.dim, outline: K.ink });
    }
  }
}

/** «Способности»: сколько амулетов влезает с описаниями, высота списка названий (до разделителя) и сколько значков ячеек встаёт в ряд. */
const GEAR_FULL = 11;
const GEAR_SPAN = 177;
const GEAR_SLOT_ICONS = 9;
/** Журнал: от первой строки списка (y = 54) до последней, чтобы та не легла на подсказки (y = 239). */
const JOURNAL_SPAN = 171;

const PAUSE_ICONS: Record<string, IconName> = {
  'Начать заново': 'boss',
  'Изменить бой': 'amulet',
  Вернуться: 'play',
  Карта: 'map',
  Способности: 'bolt',
  Журнал: 'book',
  Фото: 'camera',
  [ROUTE_GUIDANCE_LABEL]:'map',
  Настройки: 'gear',
  'Выйти в меню': 'door',
};

const ABILITY_ICON: Record<string, IconName> = {
  dash: 'bolt',
  pogo: 'blade',
  wall: 'hand',
  swim: 'wave',
  light: 'lamp',
  double: 'wings',
  hook: 'ring',
};

/** Где живёт страж — фон его карточки. */
const BOSS_ZONE: Record<string, ZoneId> = {
  serpent: 'city',
  dev: 'varzob',
  nahang: 'lake',
  bronze: 'ruins',
  dark: 'caves',
  leopard: 'pamir',
  shadow: 'hisor',
  boar: 'tugai',
  albasty: 'tugai',
  khurshed: 'asht',
  tigran: 'under',
};

/** Амулет своего цвета; снятый — приглушённый. */
function amuletPal(color: string, on: boolean): Record<string, string> {
  return on ? { t: color, T: color, g: '#ffd46b' } : { t: color, T: color, g: '#7a6a8a', G: '#3a2e4a', w: color };
}
