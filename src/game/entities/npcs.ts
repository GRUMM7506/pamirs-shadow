/** NPC, фрески и торговец. Фигурки и портреты собираются кодом из описаний в lore.ts. */
import { TILE, VIEW_H, VIEW_W } from '../../config';
import { Pix } from '../../gfx/pixels';
import { stallArt, STALL_CX, STALL_FY } from '../../gfx/stalls';
import { frameIndex, NPC_CX, NPC_FY, NPC_H, NPC_W, npcSprite } from '../../gfx/npcsprites';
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
    registerFace(id, d.face, d.color);
    registerSpeaker(id, d.name, d.color, d.pitch);
  }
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
    p.questNote = {
      head: 'Новое поручение',
      name: questById(g.quest)?.name ?? g.quest,
      t: 0,
      color: '#9ae8ff',
    };
    sound.sfx('blip', 0.8, 0.5);
  }
  if (g.done) {
    p.questNote = {
      head: 'Поручение выполнено',
      name: questById(g.done)?.name ?? g.done,
      t: 0,
      color: '#ffd46b',
    };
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
  // ── оживление (только вид: ни ГСЧ, ни сохранения не трогает) ──
  /** Куда развёрнуто тело: 1 — вправо. */
  protected dir = 0;
  /** Голова повёрнута к герою, а тело ещё нет. */
  protected look = 0;
  private turnT = 0;
  private greetT = 0;
  private wasNear = false;
  /** На сколько фигурка приподнята (продавец стоит на приступке за прилавком). */
  protected lift = 0;
  /** Есть непрочитанное — висит «!»; 2 — поручение. */
  protected news = 0;
  protected animate(p: Play): void {
    const spr = npcSprite(this.id, this.d.face);
    const base = spr.look.dir ?? 1;
    if (!this.dir) this.dir = base;
    const pl = p.player;
    const dx = pl.cx - this.cx;
    const toHero = dx < 0 ? -1 : 1;
    const near = this.talking || this.near(p);
    const notice = Math.abs(dx) < 120 && Math.abs(pl.bottom - (this.y + this.h)) < 70;
    if (near && this.dir !== toHero) {
      // сначала голова, через миг — всё тело
      if (++this.turnT > 9) {
        this.dir = toHero;
        this.turnT = 0;
      }
    } else if (!near && !notice && this.dir !== base) {
      if (++this.turnT > 100) {
        this.dir = base;
        this.turnT = 0;
      }
    } else this.turnT = 0;
    this.look = (near || notice) && this.dir !== toHero ? 1 : 0;
    if (near && !this.wasNear && !this.talking) this.greetT = 46;
    this.wasNear = near;
    if (this.greetT > 0) this.greetT--;
    if (this.t % 15 === 0)
      this.news = questTalk(p.save, this.id)
        ? 2
        : this.d.talks.some((t) => t.when(p.save) && !p.save.flags['talk:' + t.id])
          ? 1
          : 0;
  }
  /** Номер позы: 0 — покой, 1..acts — своё дело, acts+1 — рука у сердца. */
  protected pose(acts: number): number {
    if (this.greetT > 0) return acts + 1;
    if (this.talking || this.wasNear || acts <= 0) return 0;
    const h = this.hash();
    const per = 250 + (h % 160);
    const ph = (this.t + h * 7) % per;
    const step = 11;
    // своё дело: туда и обратно, иногда дважды
    const len = acts * step;
    if (ph < len) return 1 + Math.floor(ph / step);
    if (h % 2 === 0 && ph >= len + 30 && ph < len * 2 + 30) return 1 + Math.floor((ph - len - 30) / step);
    return 0;
  }
  private hashV = -1;
  protected hash(): number {
    if (this.hashV < 0) {
      let v = 17;
      for (let i = 0; i < this.id.length; i++) v = (v * 31 + this.id.charCodeAt(i)) % 100003;
      this.hashV = (v + Math.round(this.x)) % 100003;
    }
    return this.hashV;
  }
  override update(p: Play): void {
    this.animate(p);
    if (this.talking) {
      if (!p.modal) this.talking = false;
      return;
    }
    if (this.near(p) && p.player.onGround && p.input.pressed('up') && p.player.state === 'normal')
      this.talk(p);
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
  /** Нарисовать фигурку: опора — середина ступней. */
  protected drawFigure(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const spr = npcSprite(this.id, this.d.face);
    const h = this.hash();
    const act = this.pose(spr.acts);
    const breath = Math.floor((this.t + h) / 46) % 2;
    const ph = (this.t + h * 13) % (150 + (h % 70));
    const blink = ph < 5 || (h % 3 === 0 && ph > 10 && ph < 14) ? 1 : 0;
    const fr = spr.frames[frameIndex(act, breath, blink, this.look)]!;
    const ax = Math.round(x + this.w / 2);
    const ay = Math.round(y + this.h);
    const dir = this.dir || 1;
    // тень под ногами
    ctx.fillStyle = 'rgba(5,2,10,0.32)';
    ctx.fillRect(ax - 6, ay - 1, 12, 1);
    ctx.fillRect(ax - 4, ay, 8, 1);
    if (dir > 0) ctx.drawImage(fr, ax - NPC_CX, ay - NPC_FY);
    else {
      ctx.save();
      ctx.translate(ax, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(fr, -NPC_CX, ay - NPC_FY);
      ctx.restore();
    }
    // пар от пиалы и лепёшки, капли духа родника, блик монеты
    const fx = spr.fx[act] ?? spr.fx[0]!;
    const px = ax + fx.x * dir;
    const py = ay + fx.y;
    const prop = spr.look.prop;
    if (prop === 'piala' || prop === 'bread') {
      ctx.fillStyle = '#f4ecd8';
      for (let i = 0; i < 3; i++) {
        const k = (this.t * 0.35 + i * 9) % 27;
        ctx.globalAlpha = 0.5 * (1 - k / 27);
        ctx.fillRect(Math.round(px + Math.sin(k * 0.35 + i * 2) * 1.5 * dir), Math.round(py - k / 3), 1, 1);
      }
      ctx.globalAlpha = 1;
    } else if (prop === 'water') {
      ctx.fillStyle = '#c8f0ff';
      for (let i = 0; i < 3; i++) {
        const k = (this.t * 0.5 + i * 13) % 39;
        ctx.globalAlpha = 0.8 * (1 - k / 39);
        ctx.fillRect(ax + (i - 1) * 4 * dir, ay - 3 + Math.round(k / 4), 1, 1);
      }
      ctx.globalAlpha = 1;
    } else if (
      (prop === 'coins' || prop === 'abacus' || prop === 'telescope') &&
      act > 0 &&
      (this.t >> 2) % 3 === 0
    ) {
      ctx.fillStyle = '#fff4c8';
      ctx.fillRect(px, py, 1, 1);
    }
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    this.drawFigure(ctx, x, y);
    this.drawMarks(ctx, p, x, y);
  }
  /** Подпись «↑ Поговорить» рядом или пузырь «!», если есть новое. */
  protected drawMarks(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const top = Math.round(y + this.h) - npcSprite(this.id, this.d.face).headUp - this.lift;
    if (!this.talking && this.near(p)) prompt(p, x + 8, top - 14, this.label);
    else if (!this.talking && this.news)
      newsMark(
        ctx,
        Math.round(x + this.w / 2),
        top - 3 + Math.round(Math.sin(this.t * 0.1)),
        this.news === 2 ? '#ffd46b' : this.d.color,
        this.news === 2,
      );
  }
  override lights(p: Play): void {
    if (this.d.face.glow) p.lightLayer.add(this.cx, this.cy, 50, this.d.face.glow, 0.5, 0.1);
    const L = npcSprite(this.id, this.d.face).look;
    if (L.helmet === 'miner') {
      // налобный фонарь: мигает, когда Вадим по нему стучит
      if (this.pose(npcSprite(this.id, this.d.face).acts) !== 2)
        p.lightLayer.add(this.cx + 6 * (this.dir || 1), this.y + 1, 34, '#fff4c8', 0.4, 0.08);
    }
  }
}

/** «Есть что сказать»: пузырь с восклицанием; у поручения — золотой, с искрой. */
export function newsMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottom: number,
  color: string,
  quest: boolean,
): void {
  const x = cx - 4;
  const y = bottom - 11;
  ctx.fillStyle = '#0d0716';
  ctx.fillRect(x, y + 1, 9, 8);
  ctx.fillRect(x + 1, y, 7, 10);
  ctx.fillRect(cx - 1, y + 10, 3, 1);
  ctx.fillStyle = quest ? color : '#1e1430';
  ctx.fillRect(x + 1, y + 1, 7, 8);
  ctx.fillRect(cx, y + 9, 1, 1);
  ctx.fillStyle = quest ? '#1e1430' : color;
  ctx.fillRect(cx, y + 2, 1, 4);
  ctx.fillRect(cx, y + 7, 1, 1);
  if (quest) {
    ctx.fillStyle = '#fff4c8';
    ctx.fillRect(x + 1, y + 1, 1, 1);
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
    if (
      this.t > 30 &&
      (p.input.pressed('jump') ||
        p.input.pressed('attack') ||
        p.input.pressed('confirm') ||
        p.input.pressed('back'))
    ) {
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
    drawText(
      ctx,
      `Фресок: ${p.save.frescoes.length} из ${Object.keys(FRESCOES).length}`,
      VIEW_W / 2,
      y + h - 16,
      { align: 'center', color: UI.dim },
    );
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
    if (!have && this.t % 10 === 0)
      p.parts.spawn(
        this.x + p.rng.range(0, 40),
        this.y + p.rng.range(0, 30),
        0,
        -0.2,
        50,
        '#ffd46b',
        1,
        0,
        PK.GLOW,
      );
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
    this.lift = 3;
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
    const sd = SHOPS[this.shop] ?? SHOPS.city!;
    const st = stallArt(this.shop, sd.awning, sd.cloth);
    const ax = Math.round(x + this.w / 2);
    const gy = Math.round(y + this.h);
    ctx.drawImage(st.back, ax - STALL_CX, gy - STALL_FY);
    this.drawFigure(ctx, x, y - this.lift);
    ctx.drawImage(st.front, ax - STALL_CX, gy - STALL_FY);
    // товар поблёскивает по очереди
    const k = this.t % 41;
    if (k < 8 && st.glints.length) {
      const g = st.glints[Math.floor(this.t / 41) % st.glints.length]!;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = k < 4 ? 1 : 0.5;
      ctx.fillRect(ax + g.x, gy + g.y, 1, 1);
      if (k > 1 && k < 6) {
        ctx.fillRect(ax + g.x - 1, gy + g.y, 1, 1);
        ctx.fillRect(ax + g.x + 1, gy + g.y, 1, 1);
        ctx.fillRect(ax + g.x, gy + g.y - 1, 1, 1);
        ctx.fillRect(ax + g.x, gy + g.y + 1, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    this.drawMarks(ctx, p, x, y);
  }
  override lights(p: Play): void {
    const st = stallArt(
      this.shop,
      (SHOPS[this.shop] ?? SHOPS.city!).awning,
      (SHOPS[this.shop] ?? SHOPS.city!).cloth,
    );
    p.lightLayer.add(this.cx, this.y, 70, '#ffb05a', 0.4, 0.1);
    p.lightLayer.add(this.cx + st.lamp.x, this.y + this.h + st.lamp.y, 30, '#ffd46b', 0.45, 0.15);
  }
}

/**
 * Витрина фигурок для скриншотов (tools/shots.ts): page 0 — все жители крупно,
 * 1 и 2 — позы по порядку (покой, своё дело, приветствие, вдох, моргание, поворот головы).
 */
export function npcGallery(ctx: CanvasRenderingContext2D, page = 0): void {
  const ids = Object.keys(NPCS).filter((id) => id !== 'khurshed');
  ctx.imageSmoothingEnabled = false;
  if (page === 0) {
    ids.forEach((id, i) => {
      const d = NPCS[id]!;
      const fr = npcSprite(id, d.face).frames[0]!;
      const cx = 34 + (i % 7) * 66;
      const by = 80 + Math.floor(i / 7) * 88;
      ctx.drawImage(fr, 0, 0, NPC_W, NPC_H, cx - NPC_CX * 2, by - NPC_FY * 2, NPC_W * 2, NPC_H * 2);
      drawText(ctx, d.name.split(/[ ,]/).pop() ?? id, cx, by + 4, { align: 'center', color: d.color });
    });
    return;
  }
  const part = page === 1 ? ids.slice(0, 9) : ids.slice(9);
  part.forEach((id, r) => {
    const d = NPCS[id]!;
    const s = npcSprite(id, d.face);
    const seq: [number, number, number, number][] = [];
    for (let a = 0; a <= s.acts + 1; a++) seq.push([a, 0, 0, 0]);
    seq.push([0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]);
    const by = 36 + r * 29;
    drawText(ctx, d.name.split(/[ ,]/).pop() ?? id, 4, by - 14, { color: d.color });
    seq.forEach(([a, b, bl, tn], k) =>
      ctx.drawImage(s.frames[frameIndex(a, b, bl, tn)]!, 64 + k * 46 - NPC_CX + 18, by - NPC_FY),
    );
  });
}
