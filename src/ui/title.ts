import { ROUTE_GUIDANCE_MODES,routeGuidanceEnabled,routeGuidanceMode } from '../game/route-guidance';
import { drawRouteGuidance,routeGuidanceName,ROUTE_GUIDANCE_LABEL,routeGuidanceMenuSize } from './route-guidance';
import { phoneTitleBox, phoneUI } from './phone-menu';
import { otherWorld, WORLD_SWITCH_ITEM, worldSwitchAvailable, worldSwitchRow, worldSwitchUrl, worldSwitchWords } from './world-mode-switch';
import { cityRoute } from '../game/city-route';
import { expedition,atlas } from '../world/expedition-mode';
/** Титульный экран: живой фон зон, логотип, меню, три слота, экспорт/импорт, настройки, титры. */
import { addTap, beginTapFrame, lastTap } from './taps';
import { installHelp, installMode, promptInstall } from './install';
import { applyUpdate, BUILD, checkUpdate, justUpdated, playedBefore, updateReady, updateSupported } from './update';
import { takeUnseenNews, visibleNews, type News } from './news';
import { FRAME, UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { fillFrame, fillRow } from './viewframe';
import { makeCanvas } from '../gfx/canvas';
import { drawText, textWidth, wrapText } from '../gfx/font';
import { drawBackground, getBackground } from '../gfx/backgrounds';
import { cancelAtmosPreparation, prepareAtmos } from '../gfx/atmos-prebaked';
import { sound } from '../audio/sound';
import type { Game, Scene } from '../game/game';
import { Prologue } from './prologue';
import { Play } from '../game/play';
import { deleteSlot, deserialize, exportSave, loadSlot, newSave, ngPlusSave, pickSaveFile, SLOTS, slotSnapshot, sameSlotSnapshot, storage, STORE, storeSet, writeSlot, type SaveData, type SlotSnapshot } from '../game/save';
import { readSaveFile } from '../game/transfer';
import { completion, formatTime } from '../game/completion';
import { skinOwned } from '../game/skins';
import { DIFFICULTIES, hardcoreUnlocked, RULES, type Difficulty } from '../game/difficulty';
import { getRoom } from '../world/world';
import { isClassic95 } from '../world/classic-profile';
import { retiredRoom } from '../game/classic-checkpoint';
import { ZONE_ORDER, ZONES } from '../world/zones';
import { navigate, UI } from './frame';
import { drawBar, drawDivider, drawHints, drawPanel, drawPlate, drawStar, K, menuItem, neonText, vignette } from './kit';
import { keyLabel, type Action, type KeyStyle } from '../engine/input';
import { activeStories } from '../mod/load';
import { drawIcon } from './icons';
import { drawIcon as drawAppIcon } from '../gfx/icon';
import { drawGlow } from '../gfx/light';
import { drawLogo, drawMotes, drawOrnament, drawSun, logoSize, updateMotes, zoneVignette } from './titleart';
import { SettingsPanel } from './settings';
import { takeIncoming, takeIncomingError, TransferPanel } from './transfer';
import { t } from './i18n';

const LAST_KEY = STORE.last;

/** На телефоне кнопок нет — просим коснуться экрана. */
let appIco: HTMLCanvasElement | null = null;
/** Тёмная колонна под главным меню (запекается на высоту): плато в середине, мягкие края. */
const columns = new Map<number, HTMLCanvasElement>();
function menuColumn(h: number): HTMLCanvasElement {
  let c = columns.get(h);
  if (c) return c;
  const w = 330;
  c = makeCanvas(w, h);
  const g = c.getContext('2d')!;
  const hx = g.createLinearGradient(0, 0, w, 0);
  hx.addColorStop(0, 'rgba(7,4,13,0)');
  hx.addColorStop(0.22, 'rgba(7,4,13,0.7)');
  hx.addColorStop(0.5, 'rgba(7,4,13,0.84)');
  hx.addColorStop(0.78, 'rgba(7,4,13,0.7)');
  hx.addColorStop(1, 'rgba(7,4,13,0)');
  g.fillStyle = hx;
  g.fillRect(0, 0, w, h);
  // края сверху и снизу тают
  g.globalCompositeOperation = 'destination-in';
  const vy = g.createLinearGradient(0, 0, 0, h);
  vy.addColorStop(0, 'rgba(0,0,0,0)');
  vy.addColorStop(0.18, 'rgba(0,0,0,1)');
  vy.addColorStop(0.82, 'rgba(0,0,0,1)');
  vy.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = vy;
  g.fillRect(0, 0, w, h);
  columns.set(h, c);
  return c;
}
const appIcon = (): HTMLCanvasElement => (appIco ??= drawAppIcon(16));
const anyKey = (): string => (matchMedia('(pointer: coarse)').matches ? 'Коснись экрана' : 'Нажми любую кнопку');

export function lastSlot(): number {
  const v = Number(storage()?.getItem(LAST_KEY) ?? -1);
  return Number.isFinite(v) ? v : -1;
}

export function startGame(game: Game, save: SaveData, slot: number, fresh = false): void {
  storeSet(LAST_KEY, String(slot));
  // An existing slot is read at activation, not written back just for opening.
  // Only explicitly confirmed new games need an initial durable save.
  if (fresh) writeSlot(slot, save);
  sound.unlock();
  // Подготовка идёт во время прежнего затемнения; медленная сеть не блокирует вход.
  warmSaveAtmos(save);
  const play=new Play(game, save, slot);
  if (fresh && !isClassic95() && save.room==='c_roof') game.setScene(new Prologue(game,()=>game.setScene(play)),40);
  else game.setScene(play,40);
}

/** Выбранная зона готовится, пока игрок ещё находится в меню. */
function warmSaveAtmos(save: SaveData | null | undefined): void {
  const id = save?.room ?? 'c_roof';
  const backup = isClassic95() ? retiredRoom(id, { classic95: isClassic95(), lookup: getRoom })?.[0] : undefined;
  void prepareAtmos((getRoom(id) ?? (backup ? getRoom(backup) : undefined))?.zone ?? 'city');
}

type Page = 'press' | 'main' | 'slots' | 'slot' | 'diff' | 'guidance' | 'keys' | 'confirm' | 'settings' | 'transfer' | 'credits' | 'install' | 'news' | 'edition';

export class Title implements Scene {
  readonly id = 'Title';
  t = 0;
  page: Page = 'press';
  sel = 0;
  slotSel = 0;
  slotMenuSel = 0;
  /** Выбор сложности для новой игры. */
  diffSel = 1;
  private lastPlayableDiffSel = 1;
  private guidanceSel = 1;
  private editionSel: 0 | 1 = 1;
  keysSel = 0;
  /** Сохранение, которое ждёт выбора сложности (новая игра или NG+). */
  private pending: SaveData | null = null;
  /** Сохранение из файла, которое ждёт ответа «заменить слот?» (страница confirm). */
  private incoming: SaveData | null = null;
  private slotSnapshots: SlotSnapshot[] = [];
  private pendingSlot: {slot:number; snapshot:SlotSnapshot} | null = null;
  settings: SettingsPanel | null = null;
  transfer: TransferPanel | null = null;
  slots: (SaveData | null)[] = [];
  msg = '';
  msgT = 0;
  zoneI = 0;
  /** Логотип: где он сейчас и насколько проявлен (плавно едет между страницами). */
  logoY = 40;
  logoA = 0;
  /** Кадр, когда открылось главное меню: пункты проявляются лесенкой. */
  menuT = 0;
  /** С какого кадра проявляется логотип (при возврате из игры — сразу). */
  private introT = 0;
  constructor(
    readonly game: Game,
    skipPress = false,
  ) {
    this.refresh();
    if (skipPress) {
      this.page = 'main';
      this.introT = -200;
      this.menuT = -200;
    }
    const upd = justUpdated();
    if (upd) this.say(upd, 300);
    this.news = takeUnseenNews(playedBefore, __VERSION__, visibleNews(skinOwned('star')));
    this.newsAuto = this.news.length > 0;
  }
  /** Что показывает страница «Что нового»: после обновления — непрочитанное, из меню — последние версии. */
  news: News[] = [];
  /** После обновления страница откроется сама, как только покажется меню. */
  private newsAuto = false;
  /** Короткая строка внизу экрана. */
  say(m: string, frames = 150): void {
    this.msg = m;
    this.msgT = frames;
  }
  /** Новая версия уже скачана, игрок ещё не знает. */
  updateNoticed = false;
  enter(): void {
    sound.music('title');
    warmSaveAtmos(this.slots[lastSlot()]);
  }
  leave(): void {
    this.transfer?.dispose();
    cancelAtmosPreparation();
  }
  refresh(): void {
    this.slots = [];
    this.slotSnapshots = [];
    for (let i = 0; i < SLOTS; i++) {
      const snapshot = slotSnapshot(i);
      this.slotSnapshots.push(snapshot);
      let save:SaveData|null = null;
      if(snapshot.save !== null)try{save=deserialize(snapshot.save);}catch{/* Corrupt/unreadable save stays unavailable. */}
      this.slots.push(save);
    }
  }
  /** A menu snapshot can become stale while a second tab plays or deletes a slot.
   * Do not resurrect, replace or erase storage based on what the menu used to show.
   * This is an action-time guard, not a lock for two concurrent Play sessions. */
  private slotChanged(page:'slots'|'main'='slots'): void {
    this.pending=null;
    this.incoming=null;
    this.pendingSlot=null;
    this.refresh();
    this.page=page;
    this.sel=0;
    this.slotMenuSel=0;
    sound.sfx('deny');
    this.say(t('Слот изменился. Выбери заново.'),240);
    this.game.input.consume();
  }
  private armSlot(i:number):boolean{
    const before=this.slotSnapshots[i];
    if(!before||!sameSlotSnapshot(before,slotSnapshot(i))){this.slotChanged();return false;}
    this.pendingSlot={slot:i,snapshot:before};
    return true;
  }
  private checkArmedSlot():boolean{
    const op=this.pendingSlot;
    if(!op||op.slot!==this.slotSel||!sameSlotSnapshot(op.snapshot,slotSnapshot(op.slot))){
      this.slotChanged();return false;
    }
    return true;
  }
  private resumeSlot(i:number,page:'main'|'slots'):void{
    const current=Number.isInteger(i)&&i>=0&&i<SLOTS?loadSlot(i):null;
    if(!current){this.slotChanged(page);return;}
    startGame(this.game,current,i);
  }
  mainItems(): string[] {
    const out: string[] = [];
    const last = lastSlot();
    if (last >= 0 && this.slots[last]) out.push('Продолжить');
    if (updateReady()) out.unshift('Обновить игру');
    out.push('Играть');
    if (this.slots.some((s) => s?.flags.cleared)) out.push('Бой со стражами');
    if (installMode()) out.push('Установить игру');
    out.push('Достижения', 'Облик', 'Магнитофон', 'Настройки', 'Перенос прогресса');
    if (updateSupported() && !updateReady()) out.push('Проверить обновления');
    out.push('Вступление', 'Что нового', 'Титры');
    if (this.canSwitchEdition()) out.push(WORLD_SWITCH_ITEM);
    return expedition ? out.filter(item => !['Перенос прогресса','Бой со стражами'].includes(item)) : out;
  }
  private canSwitchEdition(): boolean {
    return worldSwitchAvailable(atlas, typeof location === 'undefined' ? '' : location.search);
  }
  private mainLabel(item: string): string {
    return item === WORLD_SWITCH_ITEM ? worldSwitchWords(expedition, this.game.settings.lang).action : t(item);
  }
  private slotHasBytes(i: number): boolean {
    const snapshot = this.slotSnapshots[i];
    return !!snapshot && (snapshot.save !== null || snapshot.trail !== null);
  }
  slotItemLabel(item: string): string {
    return t(expedition && item === 'Стереть' ? 'Удалить мир' : item);
  }
  slotItems(): string[] {
    const s = this.slots[this.slotSel];
    if (expedition) {
      if (s) return ['Играть', 'Стереть', 'Назад'];
      return this.slotHasBytes(this.slotSel) ? ['Стереть', 'Назад'] : ['Новая игра', 'Назад'];
    }
    if (!s) return ['Новая игра', 'Импорт', 'Назад'];
    const out = ['Играть'];
    if (s.flags.cleared) out.push('Новая игра+');
    out.push('Экспорт', 'Импорт', 'Стереть', 'Назад');
    return out;
  }
  update(): void {
    this.t++;
    if (this.msgT > 0) this.msgT--;
    if (updateReady() && !this.updateNoticed) {
      this.updateNoticed = true;
      this.say('Вышла новая версия — «Обновить игру» в меню', 300);
    }
    if (this.t % 600 === 0) this.zoneI = (this.zoneI + 1) % ZONE_ORDER.length;
    updateMotes(this.t);
    const inp = this.game.input;
    const ok = inp.pressed('confirm') || inp.pressed('jump');
    const back = inp.pressed('back') && !ok;
    switch (this.page) {
      case 'press':
        if (this.t > 10 && (inp.cur !== 0 || this.anyTouch)) {
          sound.unlock();
          sound.sfx('menu');
          this.page = 'main';
          this.menuT = this.t;
          inp.consume();
        }
        break;
      case 'main': {
        if (this.newsAuto) {
          this.newsAuto = false;
          this.page = 'news';
          break;
        }
        // открыли игру по ссылке переноса — сразу спросить, принимать ли
        const arrived = takeIncoming();
        if (arrived) {
          this.transfer = new TransferPanel(this.game, arrived);
          this.page = 'transfer';
          break;
        }
        const err = takeIncomingError();
        if (err) this.say(err, 360);
        const items = this.mainItems();
        this.sel = this.nav(this.sel, items.length);
        if (ok) this.mainPick(items[this.sel]!);
        break;
      }
      case 'transfer': {
        const tr = this.transfer!;
        tr.update(inp);
        if (tr.done) {
          tr.dispose();
          if (tr.result) this.say(tr.result, 300);
          this.transfer = null;
          this.refresh();
          if (tr.applied) {
            this.page = 'slots';
            this.slotSel = Math.max(0, lastSlot());
            warmSaveAtmos(this.slots[this.slotSel]);
          } else this.page = 'main';
        }
        break;
      }
      case 'slots':
        {
          const inp = this.game.input;
          const ns = navigate(this.slotSel, SLOTS, inp.pressed('up') || inp.pressed('left'), inp.pressed('down') || inp.pressed('right'));
          if (ns !== this.slotSel) {
            sound.sfx('blip', 1.2, 0.3);
            warmSaveAtmos(this.slots[ns]);
          }
          this.slotSel = ns;
        }
        if (ok) {
          sound.sfx('menu');
          this.page = 'slot';
          this.slotMenuSel = 0;
        } else if (back) this.page = 'main';
        break;
      case 'slot': {
        const items = this.slotItems();
        this.slotMenuSel = this.nav(this.slotMenuSel, items.length);
        if (ok) this.slotPick(items[this.slotMenuSel]!);
        else if (back) this.page = 'slots';
        break;
      }
      case 'diff': {
        const guided=routeGuidanceEnabled();
        this.diffSel=this.nav(this.diffSel,DIFFICULTIES.length+Number(guided));
        const choice=DIFFICULTIES[this.diffSel];
        if(choice&&(choice!=='hardcore'||hardcoreUnlocked(this.slots)))this.lastPlayableDiffSel=this.diffSel;
        if(ok&&guided&&this.diffSel===DIFFICULTIES.length&&this.pending){
          sound.sfx('menu');
          this.guidanceSel=ROUTE_GUIDANCE_MODES.indexOf(routeGuidanceMode(this.pending.routeGuidance));
          this.page='guidance';
          break;
        }
        if (ok) {
          const d = DIFFICULTIES[this.diffSel]!;
          if (d === 'hardcore' && !hardcoreUnlocked(this.slots)) {
            sound.sfx('deny');
            this.say('Хардкор откроется после первого прохождения.');
          } else if (this.pending) {
            if(!this.checkArmedSlot())break;
            sound.sfx('menu');
            this.pending.difficulty = d;
            // первая игра с клавиатуры: спросить, как удобнее (стрелки, WASD + мышь, WASD + J K L)
            const g = this.game;
            if (!g.settings.keysAsked && g.input.device === 'kb' && !matchMedia('(pointer: coarse)').matches) {
              this.keysSel = g.input.keyStyle;
              this.page = 'keys';
            } else {
              startGame(g, this.pending, this.slotSel, true);
              this.pending = null;
              this.pendingSlot = null;
            }
          }
        } else if (back) {
          this.page = 'slot';
          this.pending = null;
          this.pendingSlot = null;
        }
        break;
      }
      case 'guidance': {
        const pending=this.pending;
        if(!pending||!routeGuidanceEnabled()){this.page='diff';break;}
        this.guidanceSel=this.nav(this.guidanceSel,routeGuidanceMenuSize(routeGuidanceMode(pending.routeGuidance),false));
        if(ok){
          const mode=ROUTE_GUIDANCE_MODES[this.guidanceSel];
          if(mode)pending.routeGuidance=mode;
          sound.sfx('menu');
        }
        if(ok||back){
          this.page='diff';
          this.diffSel=this.lastPlayableDiffSel;
          inp.consume();
        }
        break;
      }
      case 'keys': {
        this.keysSel = this.nav(this.keysSel, 3);
        if (ok && this.pending) {
          if(!this.checkArmedSlot())break;
          sound.sfx('menu');
          const g = this.game;
          g.settings.keysAsked = true;
          g.settings.keyStyle = this.keysSel as KeyStyle;
          g.input.setKeyStyle(g.settings.keyStyle, g.settings.keyHints !== 0);
          g.input.lastUsed = {};
          g.saveSettings();
          startGame(g, this.pending, this.slotSel, true);
          this.pending = null;
          this.pendingSlot = null;
        } else if (back) this.page = 'diff';
        break;
      }
      case 'confirm':
        this.slotMenuSel = this.nav(this.slotMenuSel, 2);
        if (ok) {
          if (this.slotMenuSel === 0 && !this.checkArmedSlot()) break;
          if (this.slotMenuSel === 0 && this.incoming) this.putImported(this.slotSel, this.incoming);
          else if (this.slotMenuSel === 0) {
            const deleted = deleteSlot(this.slotSel);
            sound.sfx(deleted ? 'break' : 'deny');
            this.refresh();
            this.say(t(deleted
              ? (expedition ? 'Мир удалён.' : 'Слот стёрт.')
              : 'Не удалось полностью удалить сохранение.'), 240);
          }
          this.incoming = null;
          this.pendingSlot = null;
          this.page = 'slots';
          inp.consume();
        } else if (back) {
          this.incoming = null;
          this.pendingSlot = null;
          this.slotMenuSel = 0;
          this.page = 'slot';
          inp.consume();
        }
        break;
      case 'settings':
        this.settings!.update(inp);
        if (this.settings!.done) {
          this.page = 'main';
          this.settings = null;
          sound.setVolumes(this.game.settings.music, this.game.settings.sfx);
          warmSaveAtmos(this.slots[lastSlot()]);
        }
        break;
      case 'edition':
        this.editionSel = this.nav(this.editionSel, 2) === 0 ? 0 : 1;
        if (back || ok && this.editionSel === 1) {
          this.page = 'main';
          this.sel = Math.max(0, this.mainItems().indexOf(WORLD_SWITCH_ITEM));
          inp.consume();
        } else if (ok && this.editionSel === 0 && this.canSwitchEdition()) {
          inp.consume();
          location.assign(worldSwitchUrl(location.href, otherWorld(expedition)));
        }
        break;
      case 'credits':
      case 'install':
      case 'news':
        if (ok || back) this.page = 'main';
        break;
    }
  }
  anyTouch = false;
  installKind: 'ios' | 'menu' = 'menu';
  private nav(sel: number, n: number): number {
    const inp = this.game.input;
    const ns = navigate(sel, n, inp.pressed('up'), inp.pressed('down'));
    if (ns !== sel) sound.sfx('blip', 1.2, 0.3);
    return ns;
  }
  mainPick(it: string): void {
    sound.sfx('menu');
    switch (it) {
      case 'Продолжить': {
        this.resumeSlot(lastSlot(),'main');
        break;
      }
      case WORLD_SWITCH_ITEM:
        if (this.canSwitchEdition()) {
          // Menu items can reflow when fullscreen removes the Install item.
          // Never let the tap which opened this choice navigate away.
          this.editionSel = 1;
          this.page = 'edition';
          this.game.input.consume();
        }
        break;
      case 'Играть':
        this.refresh();
        this.page = 'slots';
        this.slotSel = Math.max(0, lastSlot());
        warmSaveAtmos(this.slots[this.slotSel]);
        break;
      case 'Бой со стражами':
        void import('./bossrush').then((m) => this.game.setScene(new m.RushSetup(this.game), 20));
        break;
      case 'Достижения':
        void import('./achievements').then((m) => this.game.setScene(new m.AchievementsScene(this.game), 20));
        break;
      case 'Облик':
        void import('./skins').then((m) => this.game.setScene(new m.SkinsScene(this.game), 20));
        break;
      case 'Магнитофон':
        void import('./tape').then((m) => this.game.setScene(new m.TapeScene(this.game), 20));
        break;
      case 'Настройки':
        this.settings = new SettingsPanel(this.game);
        this.page = 'settings';
        break;
      case 'Перенос прогресса':
        this.transfer = new TransferPanel(this.game);
        this.page = 'transfer';
        break;
      case 'Что нового':
        this.news = visibleNews(skinOwned('star')).slice(0, 2);
        this.page = 'news';
        break;
      case 'Вступление':
        sound.unlock();
        this.game.setScene(new Prologue(this.game,()=>this.game.setScene(this)),18);
        break;
      case 'Титры':
        this.page = 'credits';
        break;
      case 'Обновить игру':
        if (applyUpdate(() => this.say('Не удалось обновить. Попробуй ещё раз.', 300))) this.say('Обновляю…', 900);
        else this.say('Нажми «Проверить обновления».', 300);
        break;
      case 'Проверить обновления':
        this.say('Проверяю…', 1200);
        void checkUpdate().then((res) => {
          if (res === 'ready') this.updateNoticed = true;
          this.say(
            res === 'ready' ? 'Новая версия скачана — выбери «Обновить игру»' : res === 'offline' ? 'Нет сети — проверю позже' : res === 'retry' ? 'Не удалось проверить. Попробуй ещё раз.' : `У тебя последняя версия (${BUILD})`,
            300,
          );
        });
        break;
      case 'Установить игру': {
        const mode = installMode();
        if (mode === 'prompt')
          void promptInstall().then((ok) => {
            this.msg = ok ? 'Готово! Ищи значок на главном экране.' : 'Можно установить позже — пункт останется в меню.';
            this.msgT = 200;
          });
        else if (mode) {
          this.installKind = mode;
          this.page = 'install';
        }
        break;
      }
    }
  }
  /** Перед новой игрой — экран сложности; курсор на предложенной. */
  pickDifficulty(save: SaveData, suggest: Difficulty): void {
    this.pending = save;
    warmSaveAtmos(save);
    this.diffSel = Math.max(0, DIFFICULTIES.indexOf(suggest));
    this.lastPlayableDiffSel=this.diffSel;
    this.page = 'diff';
  }
  slotPick(it: string): void {
    sound.sfx('menu');
    const i = this.slotSel;
    const s = this.slots[i];
    switch (it) {
      case 'Новая игра':
        if (s || (expedition && this.slotHasBytes(i)) || !this.armSlot(i)) break;
        this.pickDifficulty(newSave(), 'normal');
        break;
      case 'Играть':
        this.resumeSlot(i,'slots');
        break;
      case 'Новая игра+': {
        if (!s||!s.flags.cleared||!this.armSlot(i)) break;
        this.pickDifficulty(ngPlusSave(s), s.difficulty);
        break;
      }
      case 'Экспорт':
        if (s) {
          exportSave(s, i);
          this.say('Файл сохранён.');
        }
        break;
      case 'Импорт':
        void pickSaveFile().then((text) => {
          // окно выбора закрыли без файла или меню за это время ушло — ничего не трогаем
          if (text === null || this.game.scene !== this || (this.page !== 'slot' && this.page !== 'slots')) return;
          const d = readSaveFile(text);
          if (!d) {
            sound.sfx('deny');
            this.say('Файл не подошёл: это не сохранение игры.', 240);
            return;
          }
          this.refresh();
          this.slotSel = i;
          if(!this.armSlot(i))return;
          if (this.slots[i]) {
            // слот занят — сначала спросить: чужой файл не должен молча стереть игру
            this.incoming = d;
            this.page = 'confirm';
            this.slotMenuSel = 1;
          } else if(this.checkArmedSlot()){
            this.putImported(i,d);
            this.pendingSlot=null;
          }
        });
        break;
      case 'Стереть':
        if ((!s && (!expedition || !this.slotHasBytes(i))) || !this.armSlot(i)) break;
        this.incoming = null;
        this.page = 'confirm';
        this.slotMenuSel = 1;
        this.game.input.consume();
        break;
      case 'Назад':
        this.page = 'slots';
        break;
    }
  }
  /** Записать сохранение из файла в слот. */
  private putImported(slot: number, d: SaveData): void {
    if (writeSlot(slot, d)) {
      this.say('Сохранение загружено.');
      sound.sfx('chest');
    } else {
      this.say('Не удалось записать: браузер не даёт места.', 240);
      sound.sfx('deny');
    }
    this.refresh();
  }
  /** Куда едет логотип и виден ли он на этой странице. */
  private logoTarget(): [number, number] {
    switch (this.page) {
      case 'press':
      case 'main':
        return [this.page==='main' && phoneUI()?8:36, 1];
      case 'slots':
      case 'slot':
      case 'confirm':
        return [8, 1];
      default:
        return [8, 0];
    }
  }
  /** Что уже прогрето: бит 1 — меню на середине проявления, 2 — меню целиком, 4 — слоты. */
  private warmed = 0;
  /**
   * Прогрев: пока на экране «нажми кнопку», меню и карточки слотов один раз рисуются под фоном.
   * Кэши панелей, виньетки зон и шейдеры градиентов готовы заранее — первый показ меню не дёргается.
   */
  private warmUp(ctx: CanvasRenderingContext2D): void {
    const bit = this.t < 23 ? 1 : this.t < 26 ? 2 : 4;
    if (this.warmed & bit) return;
    this.warmed |= bit;
    const mt = this.menuT;
    // середина проявления: полупрозрачные пункты на дробных y — у видеокарты это свои пути отрисовки
    this.menuT = bit === 1 ? this.t - 14 : this.t - 200;
    ctx.save();
    if (bit !== 4) this.renderMain(ctx);
    else this.renderSlots(ctx);
    ctx.restore();
    this.menuT = mt;
    beginTapFrame();
  }
  render(ctx: CanvasRenderingContext2D): void {
    // прогрев — до фона: кадр затем рисуется поверх целиком, игрок прогрева не видит
    if (this.page === 'press' && this.t >= 20 && this.warmed !== 7) this.warmUp(ctx);
    const z = ZONE_ORDER[this.zoneI]!;
    const bg = getBackground(z);
    // фон — на весь видимый кадр, остальное меню — в опорном
    ctx.translate(-FRAME.ox, -FRAME.oy);
    drawBackground(ctx, bg, this.t * 0.6, 0, this.t);
    ctx.translate(FRAME.ox, FRAME.oy);
    // плавная смена зон
    const ph = this.t % 600;
    if (ph < 30 || ph > 570) {
      ctx.fillStyle = '#07040d';
      ctx.globalAlpha = ph < 30 ? 1 - ph / 30 : (ph - 570) / 30;
      fillFrame(ctx);
      ctx.globalAlpha = 1;
    }
    // цвет: края темнее
    ctx.fillStyle = 'rgba(7,4,13,0.25)';
    fillFrame(ctx);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = vignette(ctx);
    fillFrame(ctx);
    ctx.globalAlpha = 1;
    drawMotes(ctx, this.t);

    // логотип: проявляется при первом запуске, плавно переезжает между страницами
    const [ty, ta] = this.logoTarget();
    const intro = Math.max(0, Math.min(1, (this.t - this.introT - 8) / 70));
    const ease = 1 - (1 - intro) ** 3;
    this.logoY += (ty - this.logoY) * 0.18;
    this.logoA += (ta - this.logoA) * 0.2;
    const la = ease * this.logoA;
    const L = logoSize();
    const home = this.page === 'press' || this.page === 'main';
    const ly = this.logoY + (1 - ease) * 10;
    if (la > 0.01) {
      drawSun(ctx, VIEW_W / 2, ly + L.h - 6, la * Math.max(0, Math.min(1, (this.logoY - 8) / 28)), this.t);
      drawLogo(ctx, VIEW_W / 2, ly, la, this.t);
    }
    if (home) {
      const sa = Math.max(0, Math.min(1, (this.t - this.introT - 50) / 40)) * this.logoA;
      drawOrnament(ctx, VIEW_W / 2, ly + L.h + 2, sa);
      ctx.globalAlpha = sa;
      if (this.page === 'main' && this.canSwitchEdition()) {
        const active = worldSwitchWords(expedition, this.game.settings.lang).active;
        const scale = phoneUI() ? 1.45 : 1.25;
        const w = textWidth(active, scale) + 18;
        const y = ly + L.h + 10;
        if (phoneUI()) ctx.globalAlpha *= Math.max(0, Math.min(1, (17 - this.logoY) / 8));
        ctx.fillStyle = '#100c21d9';
        ctx.fillRect(VIEW_W / 2 - w / 2, y - 2, w, Math.ceil(11 * scale) + 4);
        drawText(ctx, active, VIEW_W / 2, y, { align:'center', scale, color:'#bdffeb' });
      } else neonText(ctx, 'свет, горы и один курьер', VIEW_W / 2, ly + L.h + 12, '#bffff6', K.teal, 0.3, 'center');
      ctx.globalAlpha = 1;
    }


    switch (this.page) {
      case 'press': {
        const a = Math.max(0, Math.min(1, (this.t - this.introT - 90) / 30));
        const pulse = 0.55 + 0.45 * Math.sin(this.t * 0.07);
        // подложка: приглашение не спорит с неоновыми вывесками фона
        ctx.globalAlpha = a;
        const pc = menuColumn(34);
        ctx.drawImage(pc, Math.round(VIEW_W / 2 - pc.width / 2), 174);
        ctx.globalAlpha = a * pulse;
        const s = t(anyKey());
        if (phoneUI()) drawText(ctx,s,VIEW_W / 2,183,{align:'center',scale:1.6,color:K.sel});
        else neonText(ctx, s, VIEW_W / 2, 186, K.sel, '#ff9a5a', 0.25, 'center');
        ctx.globalAlpha = a;
        const hw = textWidth(s,phoneUI()?1.6:1) / 2;
        drawStar(ctx, VIEW_W / 2 - hw - 12, 191);
        drawStar(ctx, VIEW_W / 2 + hw + 12, 191);
        ctx.globalAlpha = 1;
        break;
      }
      case 'main':
        this.renderMain(ctx);
        break;
      case 'slots':
      case 'slot':
      case 'confirm':
        this.renderSlots(ctx);
        break;
      case 'diff':
        this.renderDiff(ctx);
        break;
      case 'guidance':
        drawRouteGuidance(ctx,this.game.input,this.game.settings.lang,this.guidanceSel,routeGuidanceMode(this.pending?.routeGuidance),false,null);
        break;
      case 'keys':
        this.renderKeys(ctx);
        break;
      case 'settings':
        this.settings!.render(ctx);
        break;
      case 'transfer':
        this.transfer!.render(ctx);
        break;
      case 'edition':
        this.renderEdition(ctx);
        break;
      case 'install':
        this.renderInstall(ctx);
        break;
      case 'credits':
        this.renderCredits(ctx);
        break;
      case 'news':
        this.renderNews(ctx);
        break;
    }
    // нижняя строка: версия, зона фона
    const fg = ctx.createLinearGradient(0, VIEW_H - 22, 0, VIEW_H);
    fg.addColorStop(0, 'rgba(7,4,13,0)');
    fg.addColorStop(1, 'rgba(7,4,13,0.75)');
    ctx.fillStyle = fg;
    fillRow(ctx, VIEW_H - 22, 22 + FRAME.oy);
    if (this.msgT > 0) {
      ctx.globalAlpha = Math.min(1, this.msgT / 20);
      const mw = textWidth(this.msg) + 24;
      drawPanel(ctx, VIEW_W / 2 - mw / 2, VIEW_H - 30, mw, 15, { style: 'glass', flat: true });
      drawText(ctx, this.msg, VIEW_W / 2, VIEW_H - 27, { align: 'center', color: UI.teal });
      ctx.globalAlpha = 1;
    }
    // чужой сюжет поверх встроенного — сказать об этом рядом с версией
    // рядом с версией — название набора правок, если автор его дал (и пометка черновика при разработке)
    const story = activeStories[activeStories.length - 1];
    const name = story?.title ? `${t('сюжет')}: ${story.title.length > 28 ? story.title.slice(0, 27) + '…' : story.title}` : '';
    const draft = story?.source === 'draft' ? (name ? ` (${t('черновик')})` : t('черновик')) : '';
    const tag = expedition ? t('4.0 · Экспедиция · отдельные слоты') : name || draft ? `${BUILD} · ${name}${draft}` : BUILD;
    drawText(ctx, tag, 6, VIEW_H - 12, { color: story ? K.dim : K.faint, shadow: null });
    const zn = ZONES[z].name;
    drawText(ctx, zn, VIEW_W - 6, VIEW_H - 12, { align: 'right', color: UI.dim });
    ctx.fillStyle = ZONES[z].accent;
    const zx = VIEW_W - 12 - textWidth(zn);
    ctx.fillRect(zx - 1, VIEW_H - 7, 3, 1);
    ctx.fillRect(zx, VIEW_H - 8, 1, 3);
  }
  /** Где стоит i-й пункт главного меню. Длинное меню (обновление, установка, бой со стражами) ужимается, чтобы не наехать на строку внизу. */
  mainY(i: number): number {
    const n = this.mainItems().length;
    if (phoneUI()) {
      const b = phoneTitleBox(n,i);
      return b.y+Math.floor((b.h-12)/2);
    }
    // с «Магнитофоном» пунктов стало больше: ряд не ниже, чем был при том же наборе до него
    const step = n > 11 ? 12 : n > 10 ? 13 : n > 8 ? 14 : 15;
    return (n > 9 ? 112 : 120) + i * Math.min(step, Math.floor(130 / (n - 1)));
  }
  mainPoint(i:number):{x:number;y:number} {
    if(phoneUI()){const b=phoneTitleBox(this.mainItems().length,i);return {x:b.x+b.w/2,y:b.y+b.h/2};}
    return {x:VIEW_W/2,y:this.mainY(i)+5};
  }
  /** Главное меню: тёмная колонна под пунктами, пункты проявляются лесенкой. */
  renderMain(ctx: CanvasRenderingContext2D): void {
    const items = this.mainItems();
    if (phoneUI()) {
      for(const [i,it] of items.entries()){
        const {x,y,w,h}=phoneTitleBox(items.length,i), primary=i===0, on=i===this.sel, cx=x+w/2;
        const switching=it===WORLD_SWITCH_ITEM;
        const text=this.mainLabel(it), sc=primary?1.65:1.3;
        // Echo the gold frame and neon lettering of the game, without hiding the city.
        const bg=ctx.createLinearGradient(x,y,x,y+h);
        bg.addColorStop(0,primary?'rgba(61,33,34,.91)':'rgba(23,15,35,.78)');
        bg.addColorStop(1,primary?'rgba(20,12,25,.87)':'rgba(10,6,24,.62)');
        ctx.fillStyle=bg;
        ctx.fillRect(x+1,y+2,w-2,h-4);
        ctx.strokeStyle=on?K.goldL:primary?K.goldD:switching?K.teal:'rgba(129,103,157,.46)';
        ctx.lineWidth=1;
        ctx.strokeRect(x+0.5,y+2.5,w-1,h-5);
        if(primary){
          drawStar(ctx,x+9,y+h/2);drawStar(ctx,x+w-9,y+h/2);
        }else if(on){
          ctx.fillStyle=K.gold;ctx.fillRect(x+2,y+4,2,h-8);
        }
        const width=w-(primary?34:10);
        let lines=wrapText(text,width/sc), scale=sc;
        if(lines.length>2 || lines.length===2 && h<26){
          scale=Math.min(sc,width/Math.max(1,textWidth(text)));lines=[text];
        }else if(lines.length===1)scale=Math.min(sc,width/Math.max(1,textWidth(text)));
        else scale=Math.min(sc,1.15);
        const lh=Math.ceil(scale*10), top=y+(h-lines.length*lh)/2;
        lines.forEach((line,j)=>drawText(ctx,line,cx,top+j*lh,{align:'center',scale,color:on?K.sel:primary?K.goldL:switching?K.teal:K.text}));
        addTap({x0:x,x1:x+w,y0:y,y1:y+h,ax:0,ay:i,sel:on,preciseY:true});
      }
      return;
    }
    const y0 = this.mainY(0);
    const step = this.mainY(1) - y0;
    const y1 = y0 + (items.length - 1) * step + 10;
    const ma = Math.max(0, Math.min(1, (this.t - this.menuT) / 20));
    ctx.globalAlpha = ma;
    // колонна-подложка: широкая и мягкая со всех сторон — неон вывесок фона уходит под неё
    const cv = menuColumn(y1 - y0 + 44);
    ctx.drawImage(cv, Math.round(VIEW_W / 2 - cv.width / 2), y0 - 22);
    drawDivider(ctx, VIEW_W / 2 - 70, y0 - 9, 140);
    drawDivider(ctx, VIEW_W / 2 - 70, y1 + 6, 140);
    ctx.globalAlpha = 1;
    items.forEach((it, i) => {
      const a = Math.max(0, Math.min(1, (this.t - this.menuT - 6 - i * 4) / 16));
      const e = 1 - (1 - a) ** 2;
      menuItem(ctx, this.mainLabel(it), VIEW_W / 2, y0 + i * step, i === this.sel, { align: 'center', alpha: e, dy: Math.round((1 - e) * 6), color: it === 'Обновить игру' || it === WORLD_SWITCH_ITEM ? K.teal : undefined });
    });
  }
  private renderEdition(ctx: CanvasRenderingContext2D): void {
    const words = worldSwitchWords(expedition, this.game.settings.lang);
    drawPanel(ctx, 70, 58, 340, 156, { style:'glass' });
    const scale = phoneUI() ? 1.45 : 1.25;
    drawText(ctx, words.active, 240, 72, {align:'center',scale,color:K.teal});
    const rows = wrapText(words.note, 300 / scale);
    rows.forEach((line,i)=>drawText(ctx,line,240,96+i*14*scale,{align:'center',scale,color:K.text}));
    for(const i of [0,1] as const) {
      const {x,y,w,h} = worldSwitchRow(i), on = this.editionSel===i;
      const label = i===0 ? words.action : words.stay;
      ctx.fillStyle = on ? '#392b3be0' : '#151021d9';
      ctx.fillRect(x,y,w,h);
      ctx.strokeStyle = on ? K.goldL : i===0 ? K.teal : K.dim;
      ctx.strokeRect(x+.5,y+.5,w-1,h-1);
      drawText(ctx,label,x+w/2,y+(h-11*scale)/2,{align:'center',scale,color:on?K.sel:i===0?K.teal:K.text});
      addTap({x0:x,x1:x+w,y0:y,y1:y+h,ax:240,ay:y+h/2,sel:on,preciseY:true});
    }
  }
  /** Как поставить игру значком: телефон-подсказка слева, два шага справа, что это даёт — внизу. */
  renderInstall(ctx: CanvasRenderingContext2D): void {
    const ios = this.installKind === 'ios';
    const steps = installHelp(this.installKind);
    const w = 352;
    const h = 176;
    const x = Math.round((VIEW_W - w) / 2);
    const y = Math.round((VIEW_H - h) / 2) - 4;
    drawPanel(ctx, x, y, w, h, { title: t('Установить игру') });
    const cyc = this.t % 300;
    const phase = cyc < 150 ? 0 : 1;
    const k = (cyc % 150) / 150;
    // телефон
    const px = x + 22;
    const py = y + 20;
    const pw = 58;
    const ph = 104;
    ctx.fillStyle = K.ink;
    ctx.fillRect(px - 1, py + 2, pw + 2, ph - 4);
    ctx.fillRect(px + 2, py - 1, pw - 4, ph + 2);
    ctx.fillStyle = '#3a2e52';
    ctx.fillRect(px, py + 2, pw, ph - 4);
    ctx.fillRect(px + 2, py, pw - 4, ph);
    ctx.fillStyle = '#5a4a7a';
    ctx.fillRect(px + 2, py, pw - 4, 1);
    const sx = px + 4;
    const sy = py + 8;
    const sw = pw - 8;
    const sh = ph - 18;
    ctx.fillStyle = K.ink;
    ctx.fillRect(px + pw / 2 - 6, py + 3, 12, 2);
    ctx.fillRect(px + pw / 2 - 5, py + ph - 6, 10, 2);
    if (phase === 0) {
      // страница игры в браузере: крошечный титул и строка браузера
      const g = ctx.createLinearGradient(0, sy, 0, sy + sh);
      g.addColorStop(0, '#1a0b3a');
      g.addColorStop(1, '#4a1450');
      ctx.fillStyle = g;
      ctx.fillRect(sx, sy, sw, sh);
      ctx.fillStyle = '#ffc14a';
      ctx.fillRect(sx + sw / 2 - 8, sy + 30, 16, 6);
      ctx.fillStyle = '#ff5a9a';
      ctx.fillRect(sx + 8, sy + 24, sw - 16, 3);
      ctx.fillStyle = '#c8b8e8';
      for (let i = 0; i < 3; i++) ctx.fillRect(sx + sw / 2 - 9 + (i % 2) * 2, sy + 44 + i * 6, 18 - (i % 2) * 4, 2);
      const barY = ios ? sy + sh - 9 : sy;
      ctx.fillStyle = '#d8d0e8';
      ctx.fillRect(sx, barY, sw, 9);
      ctx.fillStyle = '#8a80a0';
      ctx.fillRect(sx + 3, ios ? barY + 3 : barY + 3, sw - 16, 3);
      // кнопка, на которую жать: «Поделиться» внизу или три точки вверху
      const bx = ios ? sx + sw / 2 : sx + sw - 5;
      const by = barY + 4;
      ctx.fillStyle = '#2a6aff';
      if (ios) {
        ctx.fillRect(bx - 2, by - 2, 5, 5);
        ctx.fillStyle = '#d8d0e8';
        ctx.fillRect(bx - 1, by - 1, 3, 3);
        ctx.fillStyle = '#2a6aff';
        ctx.fillRect(bx, by - 4, 1, 5);
        ctx.fillRect(bx - 1, by - 3, 3, 1);
      } else for (let i = 0; i < 3; i++) ctx.fillRect(bx, by - 3 + i * 3, 1, 2);
      const r = 3 + k * 10;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = UI.sel;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx + 0.5, by + 0.5, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(this.t * 0.2);
      drawGlow(ctx, '#ffd46b', bx, by, 10);
      ctx.globalAlpha = 1;
    } else {
      // главный экран: сетка значков, наш появляется с подскоком
      ctx.fillStyle = '#16223a';
      ctx.fillRect(sx, sy, sw, sh);
      const g = ctx.createLinearGradient(0, sy, 0, sy + sh);
      g.addColorStop(0, 'rgba(90,60,160,0.5)');
      g.addColorStop(1, 'rgba(40,140,170,0.25)');
      ctx.fillStyle = g;
      ctx.fillRect(sx, sy, sw, sh);
      const tiles = ['#3a8a5a', '#c85a3a', '#4a6ad8', '#d8a83a', '#8a4ac8', '#3aa0b8', '#b84a7a', '#5a5a6a'];
      for (let i = 0; i < 9; i++) {
        const tx = sx + 5 + (i % 3) * 14;
        const ty = sy + 8 + Math.floor(i / 3) * 18;
        if (i === 7) continue;
        ctx.fillStyle = tiles[i % tiles.length]!;
        ctx.fillRect(tx, ty, 10, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(tx, ty, 10, 1);
      }
      const tx = sx + 5 + 14;
      const ty = sy + 8 + 2 * 18;
      const a = Math.min(1, k * 4);
      const pop = k < 0.25 ? 0.4 + a * 0.75 : 1 + Math.max(0, 0.15 - (k - 0.25)) * 0.6;
      const sz = Math.round(16 * pop);
      ctx.globalAlpha = 0.5 * a;
      drawGlow(ctx, '#ff9a4a', tx + 5, ty + 5, 16);
      ctx.globalAlpha = a;
      ctx.drawImage(appIcon(), tx + 5 - sz / 2, ty + 5 - sz / 2, sz, sz);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#e8e0f8';
      ctx.fillRect(tx - 1, ty + 13, 12, 1);
    }
    // шаги
    const cx = x + 98;
    let ly = y + 26;
    steps.forEach((s, i) => {
      const on = i === phase;
      ctx.fillStyle = K.ink;
      ctx.fillRect(cx - 1, ly - 2, 13, 13);
      ctx.fillStyle = on ? K.gold : '#3a2e52';
      ctx.fillRect(cx, ly - 1, 11, 11);
      drawText(ctx, String(i + 1), cx + 6, ly, { align: 'center', color: on ? K.ink : UI.dim, shadow: null });
      const lines = wrapText(s, w - 130);
      lines.forEach((l, j) => drawText(ctx, l, cx + 18, ly + j * 11, { color: on ? UI.text : UI.dim }));
      if (on) drawStar(ctx, cx - 7, ly + 4);
      ly += lines.length * 11 + 12;
    });
    // что это даёт
    drawDivider(ctx, cx, y + 92, w - 120);
    const perks: [Parameters<typeof drawIcon>[1], string][] = [
      ['star', 'Свой значок на экране'],
      ['door', 'Открывается во весь экран'],
      ['check', 'Играет без сети'],
    ];
    perks.forEach(([ic, s], i) => {
      drawIcon(ctx, ic, cx + 5, y + 106 + i * 12);
      drawText(ctx, s, cx + 14, y + 101 + i * 12, { color: UI.teal });
    });
    drawText(ctx, t(anyKey()), VIEW_W / 2, y + h - 20, { align: 'center', color: UI.dim });
  }
  renderCredits(ctx: CanvasRenderingContext2D): void {
    drawPanel(ctx, 70, 44, VIEW_W - 140, 188, { title: t('Титры') });
    drawIcon(ctx, 'lamp', VIEW_W / 2, 62);
    const lines: [string, string][] = [
      ['Тень Памира', UI.sel],
      ['Всё — графика, музыка, звуки и шрифт —', UI.text],
      ['сгенерировано кодом. Ни одного скачанного файла.', UI.text],
      ['', ''],
      ['Мир и персонажи придуманы с нуля.', UI.text],
      ['Вдохновлено горами Таджикистана', UI.text],
      ['и запахом чая в чайхане.', UI.text],
      ['', ''],
      ['Спасибо, что играешь.', UI.teal],
    ];
    lines.forEach(([l, c], i) => {
      if (i === 3 || i === 7) drawDivider(ctx, VIEW_W / 2 - 50, 78 + i * 15 + 5, 100, false);
      else drawText(ctx, l, VIEW_W / 2, 74 + i * 15, { align: 'center', color: c });
    });
  }
  /** «Что нового»: версия, заголовок и несколько строк — без прокрутки, сколько влезет. */
  renderNews(ctx: CanvasRenderingContext2D): void {
    const x = 56;
    const y = 30;
    const w = VIEW_W - 112;
    const h = 212;
    drawPanel(ctx, x, y, w, h, { title: t('Что нового') });
    let ly = y + 26;
    const bottom = y + h - 26;
    for (const n of this.news) {
      const rows = n.lines.map((l) => wrapText(l, w - 44));
      const need = 14 + rows.reduce((s, r) => s + r.length * 11 + 3, 0);
      if (ly + need > bottom) break;
      if (ly > y + 26) drawDivider(ctx, VIEW_W / 2 - 50, ly - 6, 100, false);
      drawText(ctx, `${n.v} — ${n.title}`, x + 16, ly, { color: UI.sel });
      ly += 14;
      for (const r of rows) {
        // точка рисуется, а не печатается: такого знака в шрифте игры нет
        ctx.fillStyle = UI.teal;
        ctx.fillRect(x + 17, ly + 3, 3, 3);
        r.forEach((s, i) => drawText(ctx, s, x + 26, ly + i * 11, { color: UI.text }));
        ly += r.length * 11 + 3;
      }
      ly += 8;
    }
    drawText(ctx, t(anyKey()), VIEW_W / 2, y + h - 20, { align: 'center', color: UI.dim });
  }
  renderDiff(ctx: CanvasRenderingContext2D): void {
    const open = hardcoreUnlocked(this.slots);
    const mobile = phoneUI();
    drawPanel(ctx, 60, 30, VIEW_W - 120, 214, { title: t('Сложность') });
    DIFFICULTIES.forEach((d, i) => {
      const r = RULES[d];
      const locked = d === 'hardcore' && !open;
      const y = 50 + i * 42;
      const on = i === this.diffSel;
      // камень цвета сложности
      ctx.fillStyle = K.ink;
      ctx.fillRect(77, y, 9, 9);
      ctx.fillStyle = locked ? '#3a2e4a' : r.color;
      ctx.fillRect(78, y + 1, 7, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      if (!locked) ctx.fillRect(79, y + 2, 2, 1);
      menuItem(ctx, locked ? `${r.name} — закрыто` : r.name, 96, y, on, { disabled: locked, barW: 300, noStar: true, textScale:mobile?1.4:1 });
      if (mobile) Object.assign(lastTap()!,{x0:74,x1:VIEW_W-74,y0:y-5,y1:y+36,preciseY:true});
      if (locked) drawIcon(ctx, 'lock', VIEW_W - 86, y + 5);
      const lines = locked ? ['Откроется после первого прохождения игры.'] : r.desc;
      lines.forEach((l, k) => drawText(ctx, l, 96, y + (mobile ? 16 : 13) + k * (mobile ? 12 : 10), { scale:mobile?Math.min(1.25,286/Math.max(1,textWidth(l))):1,color: on ? UI.text : UI.dim }));
    });
    drawDivider(ctx, 90, 218, VIEW_W - 180);
    if(routeGuidanceEnabled()){
      const mode=routeGuidanceMode(this.pending?.routeGuidance);
      menuItem(ctx,`${t(ROUTE_GUIDANCE_LABEL)}: ${routeGuidanceName(mode,this.game.settings.lang)}`,96,223,
        this.diffSel===DIFFICULTIES.length,{barW:300,noStar:true});
      const tap=lastTap();if(tap){tap.x1=VIEW_W-80;tap.y0=219;tap.y1=239;}
    }else drawText(ctx, t('Сложность выбирается один раз — на всё прохождение.'), VIEW_W / 2, 224, { align: 'center', color: UI.teal });
    drawHints(ctx,this.game.input,[
      ['confirm',routeGuidanceEnabled()&&this.diffSel===DIFFICULTIES.length?'выбрать':'начать'],
      ['back','назад'],
    ]);
  }
  /** «Как удобнее играть?» — три набора клавиш; все работают сразу, выбор — для подсказок. */
  renderKeys(ctx: CanvasRenderingContext2D): void {
    const inp = this.game.input;
    drawPanel(ctx, 60, 30, VIEW_W - 120, 214, { title: t('Как удобнее играть?') });
    const names = ['Стрелки + Z X C', 'WASD + мышь', 'WASD + J K L'];
    const colors = ['#ffd46b', '#9ae8ff', '#c8a0ff'];
    names.forEach((name, i) => {
      const st = i as KeyStyle;
      const k = (a: Action): string => keyLabel(inp.codeFor(a, st) ?? inp.bindings[a][0] ?? '');
      const y = 52 + i * 46;
      const on = i === this.keysSel;
      ctx.fillStyle = K.ink;
      ctx.fillRect(77, y, 9, 9);
      ctx.fillStyle = colors[i]!;
      ctx.fillRect(78, y + 1, 7, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(79, y + 2, 2, 1);
      menuItem(ctx, t(name), 96, y, on, { barW: 300, noStar: true });
      const lines = [
        `${k('left')} ${k('right')} — ${t('идти')} · ${k('jump')} — ${t('прыжок')} · ${k('attack')} — ${t('удар')}`,
        `${k('dash')} — ${t('рывок')} · ${k('up')} — ${t('говорить')} · ${k('heal')} — ${t('лечение')}`,
      ];
      lines.forEach((l, n) => drawText(ctx, l, 96, y + 13 + n * 10, { color: on ? UI.text : UI.dim }));
    });
    drawDivider(ctx, 90, 196, VIEW_W - 180);
    drawText(ctx, t('Работают все три сразу — выбор нужен для подсказок.'), VIEW_W / 2, 203, { align: 'center', color: UI.teal });
    drawText(ctx, t('Сменить клавиши: Настройки → Управление.'), VIEW_W / 2, 215, { align: 'center', color: UI.dim });
    drawHints(ctx, inp, [
      ['confirm', 'начать'],
      ['back', 'назад'],
    ]);
  }
  renderSlots(ctx: CanvasRenderingContext2D): void {
    const mobile = phoneUI();
    const sc = mobile ? 1.4 : 1;
    const w = 128;
    const gap = 12;
    const x0 = (VIEW_W - (w * 3 + gap * 2)) / 2;
    const y = 60;
    const h = 120;
    for (let i = 0; i < SLOTS; i++) {
      const s = this.slots[i];
      const x = x0 + i * (w + gap);
      const on = i === this.slotSel;
      const room = s ? getRoom(s.room) : undefined;
      const zone = s ? (room ? ZONES[room.zone] : ZONES.city) : null;
      if (on) {
        // подсветка выбранной карточки
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.12 + 0.05 * Math.sin(this.t * 0.08);
        ctx.fillStyle = zone?.accent ?? K.teal;
        ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      drawPanel(ctx, x, y, w, h, { style: 'glass', accent: on ? (zone?.accent ?? K.teal) : '#6a5a8a' });
      if (this.page === 'slots') addTap({ x0: x, x1: x + w, y0: y, y1: y + h, ax: x, ay: y, sel: on });
      drawPlate(ctx, `${t('Слот')} ${i + 1}`, x + w / 2, y, on ? K.sel : UI.dim);
      if (!s || !zone) {
        drawIcon(ctx, 'lamp', x + w / 2, y + 44, on ? undefined : DIMLAMP);
        const broken = expedition && this.slotHasBytes(i);
        drawText(ctx, t(broken ? 'Ошибка сохранения' : 'Пусто'), x + w / 2, y + 58, { align: 'center', color: on ? UI.text : UI.dim });
        if (!broken) drawText(ctx, 'Новая история', x + w / 2, y + 72, { align: 'center', color: K.faint, shadow: null });
        continue;
      }
      // окошко зоны
      const vx = Math.round(x + 6);
      const vy = y + 10;
      const vw = w - 12;
      ctx.fillStyle = K.ink;
      ctx.fillRect(vx - 1, vy - 1, vw + 2, 36);
      ctx.drawImage(zoneVignette(zone.id, vw, 34), vx, vy);
      ctx.globalAlpha = on ? 0.9 : 0.4;
      ctx.fillStyle = zone.accent;
      ctx.fillRect(vx - 1, vy + 34, vw + 2, 1);
      ctx.globalAlpha = 1;
      const lines = wrapText(zone.name, (w - 16) / sc);
      lines.slice(0, 2).forEach((l, k) => drawText(ctx, l, x + w / 2, vy + (mobile ? 18 : 24) - (Math.min(lines.length,2) - 1) * (mobile ? 13 : 10) + k * (mobile ? 13 : 10), { scale: sc, align: 'center', color: on ? '#ffffff' : zone.accent, outline: K.ink }));
      // время и процент
      const ry = y + 50;
      drawIcon(ctx, 'time', x + 14, ry + 5);
      drawText(ctx, formatTime(s.time), x + 22, ry, { scale: sc, color: UI.text });
      const route = expedition ? cityRoute(s) : null;
      const pc = route ? route.step / route.total * 100 : completion(s,expedition&&!atlas);
      drawText(ctx, route ? `${route.step}/${route.total}` : `${pc}%`, x + w - 10, ry, { scale: sc, align: 'right', color: UI.sel });
      drawBar(ctx, x + 10, ry + (mobile ? 17 : 13), w - 20, pc / 100, zone.accent, 2);
      // сердца и способности
      const hy = y + 72;
      for (let k = 0; k < Math.min(s.maxHp, 14); k++) heart(ctx, x + 10 + k * 7, hy);
      for (let k = 0; k < s.abilities.length; k++) {
        const ax = x + 10 + k * 7;
        ctx.fillStyle = '#ffd46b';
        ctx.fillRect(ax + 2, hy + 9, 1, 5);
        ctx.fillRect(ax, hy + 11, 5, 1);
        ctx.fillRect(ax + 1, hy + 10, 3, 3);
      }
      // сложность, прохождение, NG+
      drawDivider(ctx, x + 8, y + 94, w - 16, false);
      drawText(ctx, RULES[s.difficulty].name, x + w / 2, y + 100, { scale: sc, align: 'center', color: RULES[s.difficulty].color });
      if (s.flags.cleared) drawIcon(ctx, 'star', x + 14, y + 105);
      if (s.ngPlus > 0) drawText(ctx, `+${s.ngPlus}`, x + w - 10, y + 100, { align: 'right', color: UI.teal });
    }
    if (this.page === 'slot') {
      const items = this.slotItems();
      if (this.phoneSlotActions()) {
        this.renderPhoneSlotActions(ctx, items);
        return;
      }
      const bw = Math.max(w - 28, ...items.map(it => textWidth(this.slotItemLabel(it)) + 30));
      const bx = Math.max(8, Math.min(VIEW_W - bw - 8, x0 + this.slotSel * (w + gap) + (w - bw) / 2));
      const bh = 12 + items.length * 13;
      // длинное меню слота (NG+, экспорт…) встаёт поверх низа карточки, но не уходит за экран
      const by = Math.min(190, VIEW_H - 10 - bh);
      drawPanel(ctx, bx, by, bw, bh);
      items.forEach((it, i) => menuItem(ctx, this.slotItemLabel(it), bx + 20, by + 6 + i * 13, i === this.slotMenuSel, { color: it === 'Стереть' ? '#ff7aa0' : undefined, barW: bw - 8 }));
    } else if (this.page === 'confirm') {
      this.renderSlotConfirmation(ctx);
    } else {
      if (this.game.input.device !== 'touch') {
        const hc = menuColumn(26);
        ctx.drawImage(hc, Math.round(VIEW_W / 2 - hc.width / 2), 190);
      }
      drawHints(ctx, this.game.input, [
        ['confirm', 'выбрать'],
        ['back', 'назад'],
      ], 198);
    }
  }
  private phoneSlotActions(): boolean {
    return expedition && (this.game.input.device === 'touch' || matchMedia('(pointer: coarse)').matches);
  }
  private renderPhoneSlotActions(ctx: CanvasRenderingContext2D, items: readonly string[]): void {
    const cx = VIEW_W / 2;
    const h = 46;
    const step = h + 7;
    const y = Math.max(36, Math.round((VIEW_H - items.length * step) / 2));
    ctx.fillStyle = 'rgba(7,4,13,0.74)';
    fillFrame(ctx);
    drawPlate(ctx, t('Слот') + ' ' + String(this.slotSel + 1), cx, y - 14, K.sel);
    items.forEach((item, i) => this.renderSlotButton(ctx,
      this.slotItemLabel(item), y + i * step, h, i === this.slotMenuSel, item === 'Стереть' ? '#ff7aa0' : K.teal));
  }
  private renderSlotButton(ctx: CanvasRenderingContext2D, label: string, y: number, h: number, selected: boolean, color: string): void {
    // All choices share a vertical axis. Touch uses the same up/down actions as the keyboard.
    const cx = VIEW_W / 2, w = 280;
    drawPanel(ctx, cx - w / 2, y, w, h, { style: 'glass', accent: selected ? K.sel : color });
    drawText(ctx, label, cx, y + Math.floor(h / 2) - 7, { align: 'center', color: selected ? K.sel : color, scale: 1.6 });
    addTap({ x0: cx - w / 2, x1: cx + w / 2, y0: y, y1: y + h, ax: cx, ay: y + h / 2, sel: selected, preciseY: true });
  }
  private renderSlotConfirmation(ctx: CanvasRenderingContext2D): void {
    const cx = VIEW_W / 2;
    const panelW = 344;
    const title = this.incoming ? 'Заменить сохранение в слоте {n}?'
      : expedition ? 'Удалить мир в слоте {n}?' : 'Удалить сохранение в слоте {n}?';
    ctx.fillStyle = 'rgba(7,4,13,0.74)';
    fillFrame(ctx);
    drawPanel(ctx, cx - panelW / 2, 38, panelW, 202, { accent: '#ff7aa0' });
    const heading = t(title).replace('{n}', String(this.slotSel + 1));
    drawText(ctx, heading, cx, 57, { align: 'center', color: K.sel, scale: Math.min(1.5, (panelW - 32) / textWidth(heading)) });
    const detail = t(this.incoming ? 'Текущий прогресс будет заменён.' : 'Прогресс в этом слоте не восстановить.');
    drawText(ctx, detail, cx, 81, { align: 'center', color: K.text, scale: Math.min(1.25, (panelW - 32) / textWidth(detail)) });
    const labels = [this.incoming ? 'Заменить' : (expedition ? 'Удалить мир' : 'Стереть'), 'Отмена'];
    // On phones a repeat tap where «Удалить мир» was lands on Cancel, not on Delete.
    // With two rows either arrow still toggles between the same two logical choices.
    const order = this.phoneSlotActions() ? [1, 0] : [0, 1];
    order.forEach((i, row) => this.renderSlotButton(ctx, t(labels[i]!), 106 + row * 65, 50,
      i === this.slotMenuSel, i === 0 ? '#ff7aa0' : K.teal));
  }
}

/** Сердечко 5×5 для карточки слота. */
function heart(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = '#ff3d6b';
  ctx.fillRect(x, y + 1, 5, 2);
  ctx.fillRect(x + 1, y, 1, 1);
  ctx.fillRect(x + 3, y, 1, 1);
  ctx.fillRect(x + 1, y + 3, 3, 1);
  ctx.fillRect(x + 2, y + 4, 1, 1);
  ctx.fillStyle = '#ffc0d0';
  ctx.fillRect(x + 1, y + 1, 1, 1);
}

const DIMLAMP = { g: '#6a5a88', G: '#3a2e4a', w: '#8a7aa8' };
