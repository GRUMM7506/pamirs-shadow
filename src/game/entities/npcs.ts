/** NPC, фрески и торговец. Фигурки и портреты собираются кодом из описаний в lore.ts. */
import { TILE, VIEW_H, VIEW_W } from '../../config';
import { Pix } from '../../gfx/pixels';
import { registerFace } from '../../gfx/portraits';
import { PK } from '../../gfx/particles';
import { drawText, wrapText } from '../../gfx/font';
import { sound } from '../../audio/sound';
import { Entity } from '../entity';
import type { Play } from '../play';
import { FRESCOES, NPCS, SONG, songCount, type FrescoDef, type Gift, type NpcDef, type Talk } from '../lore';
import { applyQuestGift, ITEM_NAMES, questById, questTalk } from '../quests';
import { prompt } from './items';
import { SHOPS } from '../amulets';
import { drawFrame, UI } from '../../ui/frame';
import type { Modal } from '../../ui/modal';

let registered = false;
/** Регистрирует портреты и голоса всех персонажей (один раз). */
export async function registerCast(): Promise<void> {
  if (registered) return;
  registered = true;
  const { registerSpeaker } = await import('../../ui/dialog');
  for (const [id, d] of Object.entries(NPCS)) {
    registerFace(id, d.face);
    registerSpeaker(id, d.name, d.color, d.pitch);
  }
}

// ─────────── Фигурка NPC ───────────
const bodyCache = new Map<string, HTMLCanvasElement[]>();
function npcBody(id: string, d: NpcDef): HTMLCanvasElement[] {
  const hit = bodyCache.get(id);
  if (hit) return hit;
  const f = d.face;
  const frames: HTMLCanvasElement[] = [];
  for (let fr = 0; fr < 2; fr++) {
    const p = new Pix(16, 26);
    const by = fr; // дыхание: плечи чуть ниже
    const skin = f.skin;
    // ноги
    p.rect(5, 21, 2, 5, '#2a2234');
    p.rect(9, 21, 2, 5, '#2a2234');
    // туловище (халат)
    p.rect(3, 10 + by, 10, 12 - by, f.cloth);
    p.rect(3, 21, 10, 1, f.cloth2 ?? f.cloth);
    p.rect(7, 10 + by, 2, 11 - by, f.cloth2 ?? f.cloth);
    // руки
    p.rect(2, 11 + by, 1, 7, f.cloth);
    p.rect(13, 11 + by, 1, 7, f.cloth);
    p.set(2, 18 + by, skin);
    p.set(13, 18 + by, skin);
    // голова
    p.rect(5, 3, 6, 7, skin);
    p.set(6, 6, f.eyes ?? '#1a1020');
    p.set(9, 6, f.eyes ?? '#1a1020');
    if (f.glasses) p.rect(5, 6, 6, 1, '#c8d8f8');
    // волосы/головной убор
    const hc = f.hatColor ?? f.hair;
    switch (f.hat) {
      case 'tubeteika':
        p.rect(5, 1, 6, 3, hc);
        p.set(7, 2, f.hatColor2 ?? '#fff');
        p.set(9, 2, f.hatColor2 ?? '#fff');
        break;
      case 'turban':
        p.rect(4, 0, 8, 4, hc);
        p.rect(4, 2, 8, 1, f.hatColor2 ?? hc);
        break;
      case 'hood':
        p.rect(4, 1, 8, 3, hc);
        p.rect(4, 3, 1, 6, hc);
        p.rect(11, 3, 1, 6, hc);
        break;
      case 'scarf':
        p.rect(4, 1, 8, 3, hc);
        p.rect(4, 3, 1, 7, hc);
        p.rect(11, 3, 1, 7, hc);
        p.set(6, 2, f.hatColor2 ?? hc);
        p.set(9, 2, f.hatColor2 ?? hc);
        break;
      case 'helmet':
        p.rect(4, 1, 8, 3, hc);
        p.rect(4, 3, 8, 1, f.hatColor2 ?? hc);
        break;
      case 'cap':
        p.rect(5, 1, 6, 3, hc);
        p.rect(10, 3, 3, 1, hc);
        break;
      default:
        p.rect(5, 2, 6, 2, f.hair);
    }
    if (f.beard === 'long') p.rect(5, 8, 6, 5, f.beardColor ?? f.hair);
    else if (f.beard === 'short') p.rect(5, 8, 6, 2, f.beardColor ?? f.hair);
    else if (f.beard === 'mustache') p.rect(6, 8, 4, 1, f.beardColor ?? f.hair);
    if (f.old) p.set(12, 17, '#8a6a3a'); // посох
    if (f.old) p.rect(14, 8, 1, 18, '#8a6a3a');
    p.outline('#0d0716');
    frames.push(p.toCanvas());
  }
  bodyCache.set(id, frames);
  return frames;
}

/** Выбор реплик по прогрессу и запись прочитанного. */
export function pickTalk(p: Play, id: string): { lines: Talk; gift?: Gift; key: string | null } {
  const d = NPCS[id]!;
  const s = p.save;
  // поручения — вперёд: с ними пришли по делу
  const q = questTalk(s, id);
  if (q) return { lines: q.lines, gift: q.gift, key: 'talk:' + q.id };
  const ok = d.talks.filter((t) => t.when(s));
  const fresh = ok.find((t) => !s.flags['talk:' + t.id]);
  if (fresh) return { lines: fresh.lines, gift: fresh.gift, key: 'talk:' + fresh.id };
  const n = (s.flags['idle:' + id] ?? 0) + 1;
  s.flags['idle:' + id] = n;
  const line = d.idle[n % Math.max(1, d.idle.length)] ?? '...';
  return { lines: [[id, line]], gift: d.idleGift?.(s), key: null };
}

export function applyGift(p: Play, g: Gift | undefined, x: number, y: number): void {
  if (!g) return;
  if (g.coins) {
    p.save.coins += g.coins;
    p.toastMsg(`+${g.coins} монет`, '#ffe9a8');
    sound.sfx('coin');
  }
  if (g.light) {
    p.light = p.save.lightMax;
    p.parts.burst(x, y, 30, '#9ae8ff', 2, p.rng, 50, 0, 1, PK.GLOW);
    sound.sfx('upgrade');
  }
  if (g.map) {
    for (const z of g.map) p.save.flags['map:' + z] = 1;
    p.toastMsg('Карта дополнена', '#c8a0ff');
    sound.sfx('chest');
  }
  if (g.flag) p.save.flags[g.flag] = 1;
  if (g.heal) {
    p.heal(99);
    p.parts.burst(x, y, 18, '#ff9ab8', 1.6, p.rng, 40, 0, 1, PK.GLOW);
    if (!g.coins && !g.song) p.toastMsg('Накормили: здоровье полное', '#ff9ab8');
    sound.sfx('healed');
  }
  if (g.heart) {
    p.save.maxHp += 1;
    p.heal(99);
    p.toastMsg('+1 сердце', '#ff9ab8');
    p.ring(x, y, 40, '#ff9ab8', 26);
    sound.sfx('upgrade');
  }
  if (g.shard) {
    p.save.heartShards++;
    if (p.save.heartShards % 2 === 0) {
      p.save.maxHp++;
      p.heal(99);
      p.toastMsg('Сердце стало крепче! +1 к здоровью', '#ff7aa0');
    } else p.toastMsg('Осколок сердца (1/2). Найди ещё один.', '#ff7aa0');
    p.ring(x, y, 34, '#ff7aa0', 24);
    sound.sfx('upgrade');
  }
  if (g.vessel) {
    p.save.lightMax++;
    p.light = p.save.lightMax;
    p.toastMsg('Сосуд света: свет чароға вмещает больше', '#ffd46b');
    p.ring(x, y, 34, '#ffd46b', 24);
    sound.sfx('upgrade');
  }
  const fresh = !!g.quest && !p.save.flags['q:' + g.quest];
  applyQuestGift(p.save, g);
  if (g.give) {
    p.toastMsg(`Получено: ${ITEM_NAMES[g.give] ?? g.give}`, '#c8a0ff');
    sound.sfx('chest');
  }
  if (g.timer === 'bread') {
    p.toastMsg('Лепёшки горячие! Бегом в руины, на согдийский рынок.', '#ffb05a');
    sound.sfx('chest');
  }
  if (g.quest && fresh) {
    p.questNote = { head: 'Новое поручение', name: questById(g.quest)?.name ?? g.quest, t: 0, color: '#9ae8ff' };
    sound.sfx('blip', 0.8, 0.5);
  }
  if (g.done) {
    p.questNote = { head: 'Поручение выполнено', name: questById(g.done)?.name ?? g.done, t: 0, color: '#ffd46b' };
    sound.sfx('secret');
  }
  if (g.song && !p.save.flags['song:' + g.song]) {
    p.save.flags['song:' + g.song] = 1;
    const n = songCount(p.save);
    if (n >= SONG.length && !p.save.flags['song:all']) {
      // песня собрана: её споют у ворот — сердце в подарок и подмога в последнем бою
      p.save.flags['song:all'] = 1;
      p.save.maxHp += 1;
      p.heal(99);
      p.toastMsg('Песня собрана! +1 сердце', '#ffd46b');
      sound.sfx('upgrade');
    } else {
      p.toastMsg(`Строка песни: ${n} из ${SONG.length}`, '#ffd46b');
      sound.sfx('chest');
    }
    p.ring(x, y, 34, '#ffd46b', 24);
  }
  p.autosave();
}

export class Npc extends Entity {
  readonly d: NpcDef;
  talking = false;
  label = 'Поговорить';
  constructor(
    p: Play,
    tx: number,
    ty: number,
    readonly id: string,
  ) {
    super();
    void registerCast();
    this.d = NPCS[id] ?? NPCS.rafik!;
    this.w = 16;
    this.h = 26;
    this.x = tx * TILE;
    this.y = (ty + 1) * TILE - 26;
    this.z = -1;
    void p;
  }
  near(p: Play): boolean {
    const pl = p.player;
    return Math.abs(pl.cx - this.cx) < 26 && Math.abs(pl.bottom - (this.y + this.h)) < 18;
  }
  override update(p: Play): void {
    if (this.talking) {
      if (!p.modal) this.talking = false;
      return;
    }
    if (this.near(p) && p.player.onGround && p.input.pressed('up') && p.player.state === 'normal') this.talk(p);
  }
  talk(p: Play): void {
    this.talking = true;
    const t = pickTalk(p, this.id);
    if (t.key) p.save.flags[t.key] = 1;
    p.input.consume();
    void Promise.all([registerCast(), import('../../ui/dialog')]).then(([, m]) => {
      p.modal = new m.DialogModal(
        t.lines.map(([who, text]) => ({ who, text })),
        (pl) => applyGift(pl, t.gift, this.cx, this.y),
      );
    });
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const fr = npcBody(this.id, this.d)[Math.floor(this.t / 40) % 2]!;
    const face = p.player.cx < this.cx ? -1 : 1;
    if (face < 0) {
      ctx.save();
      ctx.translate(x + 16, y);
      ctx.scale(-1, 1);
      ctx.drawImage(fr, 0, 0);
      ctx.restore();
    } else ctx.drawImage(fr, x, y);
    if (!this.talking && this.near(p)) prompt(p, x + 8, y - 16, this.label);
    else if (!this.talking && (questTalk(p.save, this.id) || this.d.talks.some((t) => t.when(p.save) && !p.save.flags['talk:' + t.id]))) {
      // «есть что сказать»
      const b = Math.round(Math.sin(this.t * 0.1));
      ctx.fillStyle = this.d.color;
      ctx.fillRect(x + 7, y - 9 + b, 2, 4);
      ctx.fillRect(x + 7, y - 4 + b, 2, 1);
    }
  }
  override lights(p: Play): void {
    if (this.d.face.glow) p.lightLayer.add(this.cx, this.cy, 50, this.d.face.glow, 0.5, 0.1);
  }
}

// ─────────── Фрески ───────────
const frescoCache = new Map<string, HTMLCanvasElement>();
export function frescoArt(id: string, w = 40, h = 30): HTMLCanvasElement {
  const key = `${id}:${w}`;
  const hit = frescoCache.get(key);
  if (hit) return hit;
  const f = FRESCOES[id] ?? FRESCOES.varzob_river!;
  const fade = (c: string): string => {
    const a = parseInt(c.slice(1), 16);
    const b = 0xc8a878;
    const ch = (sh: number): number => Math.round(((a >> sh) & 255) * 0.6 + ((b >> sh) & 255) * 0.4);
    return '#' + ((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0');
  };
  const [c1, c2, c3] = f.colors.map(fade) as [string, string, string];
  const p = new Pix(w, h);
  let seed = 0;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  p.rect(0, 0, w, h, '#c8a878');
  p.rect(1, 1, w - 2, h - 2, '#e0c898');
  // выцветший фон
  for (let i = 0; i < w * h * 0.12; i++) p.set(Math.floor(rnd() * w), Math.floor(rnd() * h), '#d0b080');
  // горы/волны
  for (let x = 2; x < w - 2; x++) {
    const hy = Math.round(h * 0.62 + Math.sin(x * 0.3 + seed) * 3 + Math.sin(x * 0.11) * 2);
    for (let y = hy; y < h - 2; y++) p.set(x, y, (x + y) % 5 === 0 ? c3 : c1);
  }
  // солнце/лампа
  const sx = 6 + Math.floor(rnd() * (w - 12));
  p.circle(sx, Math.round(h * 0.3), 3, c2);
  // фигурки
  const n = 2 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const fx = 4 + Math.floor(((i + 0.5) / n) * (w - 8));
    const fy = Math.round(h * 0.62) - 7;
    p.rect(fx, fy + 2, 2, 5, c3);
    p.set(fx, fy, c3);
    p.set(fx + 1, fy, c3);
    p.set(fx + 2, fy + 3, c2);
  }
  // орнаментная рамка
  for (let x = 0; x < w; x += 3) {
    p.set(x, 0, '#7a3a1a');
    p.set(x, h - 1, '#7a3a1a');
  }
  // трещины
  for (let i = 0; i < 3; i++) {
    let x = Math.floor(rnd() * w);
    let y = 0;
    while (y < h) {
      p.set(x, y, '#8a6a4a');
      y++;
      x += Math.floor(rnd() * 3) - 1;
    }
  }
  const c = p.toCanvas();
  frescoCache.set(key, c);
  return c;
}

export class FrescoModal implements Modal {
  done = false;
  t = 0;
  lines: string[];
  constructor(
    readonly id: string,
    readonly f: FrescoDef,
    readonly fresh: boolean,
  ) {
    this.lines = wrapText(f.text, 250);
  }
  update(p: Play): void {
    this.t++;
    if (this.t > 30 && (p.input.pressed('jump') || p.input.pressed('attack') || p.input.pressed('confirm') || p.input.pressed('back'))) {
      this.done = true;
      p.input.consume();
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    const k = Math.min(1, this.t / 20);
    ctx.fillStyle = `rgba(7,4,13,${0.75 * k})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (this.t < 8) return;
    const w = 300;
    const h = 166 + this.lines.length * 11;
    const x = (VIEW_W - w) / 2;
    const y = (VIEW_H - h) / 2;
    drawFrame(ctx, x, y, w, h, this.fresh ? 'Найдена фреска' : 'Фреска');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(frescoArt(this.id), VIEW_W / 2 - 60, y + 20, 120, 90);
    drawText(ctx, this.f.title, VIEW_W / 2, y + 116, { align: 'center', color: UI.sel });
    this.lines.forEach((l, i) => drawText(ctx, l, VIEW_W / 2, y + 130 + i * 11, { align: 'center' }));
    drawText(ctx, `Фресок: ${p.save.frescoes.length} из ${Object.keys(FRESCOES).length}`, VIEW_W / 2, y + h - 16, { align: 'center', color: UI.dim });
  }
}

export class Fresco extends Entity {
  constructor(
    p: Play,
    tx: number,
    ty: number,
    readonly id: string,
  ) {
    super();
    this.w = 40;
    this.h = 30;
    this.x = tx * TILE + TILE / 2 - 20;
    this.y = (ty + 1) * TILE - 30 - 10;
    this.z = -2;
    void p;
  }
  get found(): boolean {
    return false;
  }
  near(p: Play): boolean {
    const pl = p.player;
    return Math.abs(pl.cx - this.cx) < 26 && pl.bottom > this.y && pl.bottom < this.y + this.h + 24;
  }
  override update(p: Play): void {
    const have = p.save.frescoes.includes(this.id);
    if (!have && this.t % 10 === 0) p.parts.spawn(this.x + p.rng.range(0, 40), this.y + p.rng.range(0, 30), 0, -0.2, 50, '#ffd46b', 1, 0, PK.GLOW);
    if (this.near(p) && p.player.onGround && p.input.pressed('up') && p.player.state === 'normal') {
      const def = FRESCOES[this.id];
      if (!def) return;
      p.input.consume();
      if (!have) {
        p.save.frescoes.push(this.id);
        sound.sfx('secret');
        p.flash = 4;
        p.flashColor = '#ffe9a8';
        p.autosave();
      } else sound.sfx('menu');
      p.modal = new FrescoModal(this.id, def, !have);
    }
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const have = p.save.frescoes.includes(this.id);
    ctx.globalAlpha = have ? 1 : 0.8;
    ctx.drawImage(frescoArt(this.id), x, y);
    ctx.globalAlpha = 1;
    if (this.near(p)) prompt(p, x + 20, y - 14, have ? 'Рассмотреть' : 'Изучить фреску');
  }
  override lights(p: Play): void {
    if (!p.save.frescoes.includes(this.id)) p.lightLayer.add(this.cx, this.cy, 40, '#ffd46b', 0.35, 0.12);
  }
}

// ─────────── Торговец ───────────
export class Merchant extends Npc {
  constructor(
    p: Play,
    tx: number,
    ty: number,
    readonly shop = 'city',
  ) {
    super(p, tx, ty, SHOPS[shop]?.keeper ?? 'merchant');
    this.label = 'Торговать';
  }
  override talk(p: Play): void {
    this.talking = true;
    p.input.consume();
    sound.sfx('menu');
    void Promise.all([registerCast(), import('../../ui/shop')]).then(([, m]) => {
      p.modal = new m.ShopModal(this.shop);
    });
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    // прилавок с коврами
    ctx.fillStyle = '#5a3418';
    ctx.fillRect(x - 22, y + 14, 60, 12);
    const sd = SHOPS[this.shop] ?? SHOPS.city!;
    ctx.fillStyle = sd.cloth;
    ctx.fillRect(x - 22, y + 14, 60, 4);
    ctx.fillStyle = '#ffd27a';
    for (let i = 0; i < 60; i += 5) ctx.fillRect(x - 22 + i, y + 16, 2, 1);
    // навес
    ctx.fillStyle = sd.awning;
    ctx.fillRect(x - 26, y - 20, 68, 4);
    ctx.fillStyle = '#ffd46b';
    for (let i = 0; i < 68; i += 8) ctx.fillRect(x - 26 + i, y - 16, 4, 3);
    ctx.fillStyle = '#5a3418';
    ctx.fillRect(x - 25, y - 16, 2, 42);
    ctx.fillRect(x + 39, y - 16, 2, 42);
    // товар: амулеты блестят
    const cols = ['#ff7a5a', '#5ef0e0', '#ffd46b', '#c8a0ff'];
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(x - 18 + i * 6 + (i > 1 ? 34 : 0), y + 10, 3, 3);
    });
    super.render(ctx, p, x, y);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.y, 70, '#ffb05a', 0.4, 0.1);
  }
}
