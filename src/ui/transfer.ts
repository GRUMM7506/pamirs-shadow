/**
 * Экран «Перенос прогресса»: отдать всё, что помнит это устройство, ссылкой, кодом или файлом —
 * и принять то же самое на другом. Перед приёмом показываем, что придёт и что здесь заменится.
 */
import { FRAME, UI_W as VIEW_W } from '../config';
import { viewBoxStyle } from './screen';
import { drawText, textWidth } from '../gfx/font';
import { sound } from '../audio/sound';
import type { Game } from '../game/game';
import type { Input } from '../engine/input';
import { formatTime } from '../game/completion';
import { SLOTS } from '../game/save';
import {
  applyBundle,
  bundleEmpty,
  collectBundle,
  decodeBundle,
  diffBundle,
  encodeBundle,
  extractCode,
  linkFor,
  onlySlot,
  payloadFromHash,
  TransferError,
  type Bundle,
  type SlotDiff,
} from '../game/transfer';
import { getRoom } from '../world/world';
import { ZONES } from '../world/zones';
import { drawItem, navigate, UI } from './frame';
import { drawDivider, drawPanel, drawScrim } from './kit';
import { t } from './i18n';

/** Ссылка длиннее этого может не влезть в одно сообщение мессенджера. */
export const LONG_LINK = 3800;
const FILE_NAME = 'ten-pamira-perenos.txt';

// ─────────── Ссылка, по которой открыли игру ───────────
let incoming: Bundle | null = null;
let incomingError = '';
function readHash(): void {
  const raw = payloadFromHash(location.hash);
  if (raw === null) return;
  // убрать код из адреса: обновление страницы не должно предлагать перенос ещё раз
  history.replaceState(null, '', location.pathname + location.search);
  decodeBundle(raw).then(
    (b) => (incoming = b),
    (e: unknown) => (incomingError = e instanceof TransferError ? e.message : 'Ссылка переноса не подошла.'),
  );
}
/** Следить за адресом: сейчас и пока игра открыта (ссылку могут вставить в ту же вкладку). */
export function watchTransferLinks(): void {
  readHash();
  window.addEventListener('hashchange', readHash);
}
/** Перенос, который ждёт подтверждения (забирается один раз). */
export function takeIncoming(): Bundle | null {
  const b = incoming;
  incoming = null;
  return b;
}
export function takeIncomingError(): string {
  const e = incomingError;
  incomingError = '';
  return e;
}

// ─────────── Буфер, файл, «Поделиться» ───────────
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* нет прав или жеста — пробуем по-старому */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
function download(text: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.download = FILE_NAME;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function pickFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.txt,.json,text/plain,application/json';
    inp.onchange = (): void => {
      const f = inp.files?.[0];
      if (!f) return resolve(null);
      f.text().then(resolve, () => resolve(null));
    };
    inp.click();
  });
}
const canShare = (): boolean => typeof navigator.share === 'function';
const canPaste = (): boolean => typeof navigator.clipboard?.readText === 'function';
const coarse = (): boolean => matchMedia('(pointer: coarse)').matches;

// ─────────── Поле с кодом ───────────
/** Где на экране (в логических пикселях) лежит поле. */
const FIELD = { x: 70, y: 72, w: VIEW_W - 140, h: 92 };
/**
 * Настоящее текстовое поле поверх холста: только в него можно вставить код пальцем
 * и только из него можно скопировать, когда браузер не пускает игру к буферу.
 */
class CodeField {
  readonly el: HTMLTextAreaElement;
  private box = '';
  constructor(
    readonly canvas: HTMLCanvasElement,
    value: string,
    readOnly: boolean,
    on: { input: (v: string) => void; enter: () => void; escape: () => void },
  ) {
    const el = document.createElement('textarea');
    el.id = 'transfer-code';
    el.value = value;
    el.readOnly = readOnly;
    el.spellcheck = false;
    el.autocapitalize = 'off';
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('autocomplete', 'off');
    el.setAttribute('aria-label', readOnly ? 'Код переноса' : 'Вставь код или ссылку переноса');
    el.placeholder = readOnly ? '' : 'TP1z…';
    el.style.cssText =
      'position:fixed;z-index:5;box-sizing:border-box;margin:0;padding:6px;resize:none;outline:none;border:1px solid #d8a84a;border-radius:0;' +
      'background:#120a22;color:#f4ecd8;font:13px ui-monospace,Menlo,Consolas,monospace;line-height:1.3;word-break:break-all;' +
      '-webkit-user-select:text;user-select:text;touch-action:auto;';
    // телефон приближает страницу, если шрифт поля мельче 16px
    if (coarse()) el.style.fontSize = '16px';
    // клавиши в поле — это текст, а не управление игрой
    el.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        on.escape();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        on.enter();
      }
    });
    // отпускание клавиши игре отдаём: поле открывают Enter-ом, и его «отпустили» приходит уже сюда —
    // без этого игра считала бы Enter зажатым и проглотила бы следующее нажатие
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    el.addEventListener('input', () => on.input(el.value));
    document.body.appendChild(el);
    this.el = el;
    this.place();
    if (!coarse()) {
      el.focus();
      if (readOnly) el.select();
    } else if (readOnly) el.addEventListener('focus', () => el.select());
  }
  /** Держать поле на своём месте в кадре, как бы ни растянули окно. */
  place(): void {
    const b = viewBoxStyle(FIELD.x + FRAME.ox, FIELD.y + FRAME.oy, FIELD.w, FIELD.h);
    const box = `${b.left}|${b.top}|${b.width}|${b.height}|${b.rot ? 1 : 0}`;
    if (box === this.box) return;
    this.box = box;
    const [l, tp, w, h, rot] = box.split('|');
    this.el.style.left = `${l}px`;
    this.el.style.top = `${tp}px`;
    this.el.style.width = `${w}px`;
    this.el.style.height = `${h}px`;
    this.el.style.transform = rot === '1' ? 'rotate(90deg)' : '';
  }
  remove(): void {
    this.el.remove();
  }
}

type Page = 'menu' | 'paste' | 'show' | 'accept';
/** Что переносим: -1 — всё, иначе номер слота. */
type Pick = number;

export class TransferPanel {
  page: Page = 'menu';
  sel = 0;
  done = false;
  /** Что получилось: строка для заглавного экрана. */
  result = '';
  /** Приняли перенос: заглавный экран перечитает слоты. */
  applied = false;
  private all: Bundle;
  pick: Pick = -1;
  /** Готовый код (пусто — ещё считается). */
  code = '';
  private codeFor = -2;
  private field: CodeField | null = null;
  /** Перенос, ждущий «Принять». */
  bundle: Bundle | null = null;
  private diff: SlotDiff[] = [];
  private acceptSel = 0;
  private note = '';
  private noteT = 0;
  /** Вернуться не в меню переноса, а сразу на заглавный экран (пришли по ссылке). */
  private direct = false;
  /** Пункт меню, на который вернуться после «Отмена». */
  private back = 'Вставить код';
  constructor(
    readonly game: Game,
    arrived: Bundle | null = null,
  ) {
    this.all = collectBundle();
    this.encode();
    if (arrived) {
      this.direct = true;
      this.offer(arrived);
    }
  }
  private say(m: string, frames = 240): void {
    this.note = m;
    this.noteT = frames;
  }
  private current(): Bundle {
    return this.pick < 0 ? this.all : onlySlot(this.all, this.pick);
  }
  get empty(): boolean {
    return bundleEmpty(this.all);
  }
  get link(): string {
    return this.code ? linkFor(this.code, location.href) : '';
  }
  private encode(): void {
    const forPick = this.pick;
    this.code = '';
    this.codeFor = forPick;
    void encodeBundle(this.current()).then((c) => {
      if (this.codeFor === forPick) this.code = c;
    });
  }
  /** Варианты «что переносим»: всё и каждый непустой слот. */
  private picks(): Pick[] {
    const out: Pick[] = [-1];
    this.all.slots.forEach((s, i) => s && out.push(i));
    return out.length > 2 ? out : [-1];
  }
  private pickName(): string {
    return this.pick < 0 ? 'всё' : `слот ${this.pick + 1}`;
  }
  items(): string[] {
    const out: string[] = [];
    if (this.picks().length > 1) out.push('Что переносим');
    out.push('Скопировать ссылку', 'Скопировать код');
    if (canShare()) out.push('Отправить…');
    out.push('Сохранить файлом', 'Вставить код', 'Загрузить файл', 'Назад');
    return out;
  }
  private isSend(it: string): boolean {
    return it !== 'Вставить код' && it !== 'Загрузить файл' && it !== 'Назад';
  }
  private hint(it: string): string[] {
    if (this.empty && this.isSend(it)) return ['Здесь пока нечего переносить — сначала поиграй.'];
    switch (it) {
      case 'Что переносим':
        return ['Всё сразу — или один слот, если код нужен покороче.'];
      case 'Скопировать ссылку':
        return this.link.length > LONG_LINK
          ? ['Ссылка длинная: мессенджер может её обрезать.', 'Надёжнее — файлом или одним слотом.']
          : ['Пошли ссылку себе и открой на другом устройстве —', 'игра сама предложит перенос.'];
      case 'Скопировать код':
        return ['На другом устройстве: «Перенос прогресса» →', '«Вставить код».'];
      case 'Отправить…':
        return ['Откроет «Поделиться»: мессенджер, почта, заметки.'];
      case 'Сохранить файлом':
        return ['Файл с кодом. На другом устройстве — «Загрузить файл».'];
      case 'Вставить код':
        return ['Код или ссылка с другого устройства.'];
      case 'Загрузить файл':
        return ['Файл, сохранённый на другом устройстве.'];
    }
    return ['Настройки остаются на устройстве: они про него, а не про тебя.'];
  }
  update(inp: Input): void {
    if (this.noteT > 0) this.noteT--;
    const ok = inp.pressed('confirm') || inp.pressed('jump');
    const back = inp.pressed('back') && !ok;
    switch (this.page) {
      case 'menu': {
        const items = this.items();
        const ns = navigate(this.sel, items.length, inp.pressed('up'), inp.pressed('down'));
        if (ns !== this.sel) sound.sfx('blip', 1.2, 0.3);
        this.sel = ns;
        const it = items[this.sel]!;
        if (it === 'Что переносим' && (inp.pressed('left') || inp.pressed('right'))) this.cycle(inp.pressed('left') ? -1 : 1);
        else if (ok) this.choose(it);
        else if (back) this.done = true;
        break;
      }
      case 'paste': {
        const n = canPaste() ? 2 : 1;
        const ns = navigate(this.sel, n, inp.pressed('up'), inp.pressed('down'));
        if (ns !== this.sel) sound.sfx('blip', 1.2, 0.3);
        this.sel = ns;
        if (ok && n === 2 && this.sel === 0) this.pasteFromClipboard();
        else if (ok || back) this.toMenu();
        break;
      }
      case 'show':
        if (ok || back) this.toMenu();
        break;
      case 'accept': {
        const ns = navigate(this.acceptSel, 2, inp.pressed('up') || inp.pressed('left'), inp.pressed('down') || inp.pressed('right'));
        if (ns !== this.acceptSel) sound.sfx('blip', 1.2, 0.3);
        this.acceptSel = ns;
        if (ok && this.acceptSel === 0) this.accept();
        else if (ok || back) this.decline();
        break;
      }
    }
  }
  private cycle(d: number): void {
    const ps = this.picks();
    this.pick = ps[(ps.indexOf(this.pick) + d + ps.length) % ps.length]!;
    sound.sfx('blip', 1.2, 0.3);
    this.encode();
  }
  private choose(it: string): void {
    if (it === 'Назад') {
      sound.sfx('menu');
      this.done = true;
      return;
    }
    if (this.isSend(it) && (this.empty || !this.code)) {
      sound.sfx('deny');
      if (!this.empty) this.say('Секунду, собираю код…', 60);
      return;
    }
    sound.sfx('menu');
    switch (it) {
      case 'Что переносим':
        this.cycle(1);
        break;
      case 'Скопировать ссылку':
        this.copy(this.link, 'Ссылка скопирована. Открой её на другом устройстве.');
        break;
      case 'Скопировать код':
        this.copy(this.code, 'Код скопирован. Вставь его на другом устройстве.');
        break;
      case 'Отправить…':
        this.share();
        break;
      case 'Сохранить файлом':
        download(this.code);
        this.say('Файл сохранён.');
        break;
      case 'Вставить код':
        this.openField('paste', '');
        break;
      case 'Загрузить файл':
        void pickFile().then((text) => {
          if (text === null) this.say('Файл не прочитался.');
          else this.receive(text, 'В файле нет кода переноса.');
        });
        break;
    }
  }
  private copy(text: string, okMsg: string): void {
    void copyText(text).then((ok) => {
      if (ok) {
        this.say(okMsg);
        sound.sfx('chest');
      } else this.openField('show', text);
    });
  }
  private share(): void {
    const link = this.link;
    const file = new File([this.code], FILE_NAME, { type: 'text/plain' });
    // длинную ссылку мессенджер режет — отдаём файлом, если устройство умеет
    const data: ShareData =
      link.length > LONG_LINK && navigator.canShare?.({ files: [file] }) ? { title: 'Тень Памира', files: [file] } : { title: 'Тень Памира', text: 'Мой прогресс в «Тени Памира»', url: link };
    navigator.share(data).catch((e: unknown) => {
      // отменил сам — молчим; не пустил браузер — отдаём ссылку в буфер
      if ((e as { name?: string } | null)?.name !== 'AbortError') this.copy(link, 'Ссылка скопирована. Открой её на другом устройстве.');
    });
  }
  private pasteFromClipboard(): void {
    sound.sfx('menu');
    navigator.clipboard.readText().then(
      (text) => this.receive(text, 'В буфере нет кода переноса.'),
      () => this.say('Браузер не дал буфер — вставь в поле сам.'),
    );
  }
  private openField(page: 'paste' | 'show', value: string): void {
    this.closeField();
    this.page = page;
    this.sel = 0;
    this.field = new CodeField(this.game.canvas, value, page === 'show', {
      input: (v) => {
        if (page === 'paste' && extractCode(v)) this.receive(v, '');
      },
      enter: () => {
        if (page === 'paste') this.receive(this.field?.el.value ?? '', 'Это не код переноса.');
      },
      escape: () => this.toMenu(),
    });
  }
  private closeField(): void {
    if (!this.field) return;
    this.field.remove();
    this.field = null;
    // клавиатура возвращается игре
    this.game.canvas.focus();
  }
  private toMenu(): void {
    sound.sfx('menu');
    this.closeField();
    this.page = 'menu';
    this.sel = Math.max(0, this.items().indexOf('Вставить код'));
  }
  /** Разобрать то, что принесли, и показать подтверждение. */
  receive(text: string, emptyMsg: string): void {
    if (!text.trim()) {
      if (emptyMsg) this.say(emptyMsg);
      return;
    }
    decodeBundle(text).then(
      (b) => this.offer(b),
      (e: unknown) => {
        sound.sfx('deny');
        this.say(e instanceof TransferError ? e.message : 'Код не подошёл.');
      },
    );
  }
  private offer(b: Bundle): void {
    if (bundleEmpty(b)) {
      this.say('В этом коде пусто: переносить нечего.');
      return;
    }
    this.closeField();
    this.bundle = b;
    this.diff = diffBundle(b);
    if (this.page !== 'accept') this.back = this.page === 'paste' ? 'Вставить код' : (this.items()[this.sel] ?? 'Вставить код');
    this.page = 'accept';
    // если здесь пройдено больше — курсор на «Отмена»: случайным нажатием не стереть
    this.acceptSel = this.diff.some((d) => d.loses) ? 1 : 0;
    sound.sfx('menu');
  }
  private accept(): void {
    if (!this.bundle) return;
    const res = applyBundle(this.bundle);
    const changed = res.slots > 0 || res.ach > 0 || res.cleared || res.rush;
    const failed = res.failedSlots.length > 0 || res.otherFailed;
    sound.sfx(changed ? 'chest' : failed ? 'deny' : 'menu');
    const parts: string[] = [];
    if (res.slots) parts.push(`Прогресс перенесён: слотов — ${res.slots}.`);
    else if (changed) parts.push('Общий прогресс обновлён.');
    if (res.failedSlots.length) parts.push(`Не записаны слоты: ${res.failedSlots.map((i) => i + 1).join(', ')}.`);
    if (res.otherFailed) parts.push('Не все данные записаны.');
    this.result = parts.join(' ') || 'Нет новых данных для записи.';
    this.applied = res.slots > 0;
    this.bundle = null;
    this.done = true;
  }
  private decline(): void {
    sound.sfx('menu');
    this.bundle = null;
    if (this.direct) {
      this.result = 'Перенос отменён. Здесь ничего не изменилось.';
      this.done = true;
    } else {
      this.page = 'menu';
      this.sel = Math.max(0, this.items().indexOf(this.back));
    }
  }
  /** Убрать за собой поле, если экран закрыли извне. */
  dispose(): void {
    this.field?.remove();
    this.field = null;
  }

  render(ctx: CanvasRenderingContext2D): void {
    this.field?.place();
    if (this.page === 'accept') this.renderAccept(ctx);
    else if (this.page === 'menu') this.renderMenu(ctx);
    else this.renderField(ctx);
    if (this.noteT > 0) {
      ctx.globalAlpha = Math.min(1, this.noteT / 20);
      drawText(ctx, this.note, VIEW_W / 2, 251, { align: 'center', color: UI.teal });
      ctx.globalAlpha = 1;
    }
  }
  private renderMenu(ctx: CanvasRenderingContext2D): void {
    drawScrim(ctx, 0.5);
    drawPanel(ctx, 60, 40, VIEW_W - 120, 206, { title: t('Перенос прогресса') });
    const items = this.items();
    const x = 150;
    let y = 58;
    const head = (s: string): void => {
      drawText(ctx, s, x - 10, y, { color: UI.dim });
      const w = textWidth(s);
      drawDivider(ctx, x - 6 + w, y + 4, VIEW_W - 120 - (x - 60) - w - 14, false);
      y += 12;
    };
    head('С этого устройства');
    items.forEach((it, i) => {
      if (it === 'Вставить код') {
        y += 4;
        head('На это устройство');
      }
      if (it === 'Назад') y += 5;
      const off = this.isSend(it) && (this.empty || !this.code);
      const label = it === 'Что переносим' ? `Что переносим: ${this.pickName()}` : it;
      drawItem(ctx, label, x, y, i === this.sel, off);
      if (it === 'Скопировать код' && this.code) drawText(ctx, `${this.code.length} зн.`, VIEW_W - 76, y, { align: 'right', color: UI.dim });
      y += 13;
    });
    const lines = this.hint(items[this.sel]!);
    lines.forEach((l, k) => drawText(ctx, l, VIEW_W / 2, 215 + k * 10 + (lines.length === 1 ? 5 : 0), { align: 'center', color: UI.teal }));
  }
  private renderField(ctx: CanvasRenderingContext2D): void {
    const paste = this.page === 'paste';
    drawScrim(ctx, 0.5);
    drawPanel(ctx, 60, 40, VIEW_W - 120, 206, { title: paste ? 'Вставь код или ссылку' : 'Скопируй сам' });
    // рамка под полем: видна, пока настоящее поле не встало на место
    ctx.fillStyle = '#120a22';
    ctx.fillRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
    drawText(ctx, paste ? 'Игра узнает код сама, как только он окажется в поле.' : 'Браузер не пустил игру к буферу обмена.', VIEW_W / 2, 58, { align: 'center' });
    const tips = paste
      ? coarse()
        ? ['Подержи палец в поле и выбери «Вставить».']
        : ['Ctrl+V в поле. Esc — назад.']
      : coarse()
        ? ['Подержи палец в поле: «Выбрать всё» → «Скопировать».']
        : ['Ctrl+C — текст уже выделен. Esc — назад.'];
    tips.forEach((l, k) => drawText(ctx, l, VIEW_W / 2, 172 + k * 10, { align: 'center', color: UI.teal }));
    let y = 194;
    let i = 0;
    if (paste && canPaste()) {
      drawItem(ctx, 'Вставить из буфера', VIEW_W / 2, y, this.sel === i++, false, 'center');
      y += 15;
    }
    drawItem(ctx, t('Назад'), VIEW_W / 2, y, this.sel === i || !paste, false, 'center');
  }
  private renderAccept(ctx: CanvasRenderingContext2D): void {
    drawScrim(ctx, 0.5);
    drawPanel(ctx, 40, 40, VIEW_W - 80, 206, { title: 'Принять прогресс?' });
    const b = this.bundle;
    if (!b) return;
    const cols = [56, 110, 262];
    drawText(ctx, 'Придёт', cols[1]!, 60, { color: UI.dim });
    drawText(ctx, 'Сейчас здесь', cols[2]!, 60, { color: UI.dim });
    const cell = (v: SlotDiff['come']): string => {
      if (!v) return '—';
      const room = getRoom(v.room);
      return `${v.pct}% · ${formatTime(v.time)} · ${room ? ZONES[room.zone].name : '?'}`;
    };
    const fit = (s: string, w: number): string => {
      while (textWidth(s) > w && s.length > 4) s = s.slice(0, -2) + '…';
      return s;
    };
    for (let i = 0; i < SLOTS; i++) {
      const d = this.diff[i]!;
      const y = 74 + i * 24;
      drawText(ctx, `${t('Слот')} ${i + 1}`, cols[0]!, y, { color: UI.sel });
      drawText(ctx, fit(cell(d.come), 146), cols[1]!, y, { color: d.come ? UI.text : UI.dim });
      drawText(ctx, fit(cell(d.here), 162), cols[2]!, y, { color: d.here ? UI.text : UI.dim });
      const verdict = !d.come ? 'не тронем' : !d.here ? 'ляжет в пустой слот' : d.loses ? 'заменит — здесь пройдено больше!' : 'заменит здешний';
      drawText(ctx, verdict, cols[1]!, y + 10, { color: !d.come ? UI.dim : d.loses ? '#ff6b7a' : UI.teal });
    }
    const extra: string[] = [];
    if (b.ach.length) extra.push(`достижений: ${b.ach.length}`);
    if (b.cleared) extra.push('хардкор открыт');
    if (b.rush > 0) extra.push(`рекорд боя: ${formatTime(b.rush)}`);
    drawText(ctx, extra.length ? `Ещё придёт — ${extra.join(', ')}.` : 'Достижений и рекордов в переносе нет.', VIEW_W / 2, 150, { align: 'center' });
    drawText(ctx, 'Достижения сложатся, рекорд останется лучший из двух.', VIEW_W / 2, 162, { align: 'center', color: UI.dim });
    if (this.diff.some((d) => d.loses)) drawText(ctx, 'Заменённый слот вернуть нельзя.', VIEW_W / 2, 180, { align: 'center', color: '#ff6b7a' });
    drawItem(ctx, 'Принять', VIEW_W / 2 - 40, 210, this.acceptSel === 0, false, 'center');
    drawItem(ctx, 'Отмена', VIEW_W / 2 + 40, 210, this.acceptSel === 1, false, 'center');
  }
}
