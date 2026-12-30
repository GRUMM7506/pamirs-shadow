/**
 * Разбиваемые предметы: кувшины, ящики, корзины, кристаллы, туры, высокая трава.
 * Расставляются по полу комнаты сами (детерминированно по хэшу клетки) — мир отзывается на удар.
 * На бой не влияют: удар по ним не даёт света, отскока и заморозки, только монетку-другую.
 */
import { TILE } from '../../config';
import { hash2, hashStr } from '../../engine/rng';
import { T } from '../../engine/tilemap';
import { drawFrame, getAtlas } from '../../gfx/atlas';
import { PK } from '../../gfx/particles';
import { sound } from '../../audio/sound';
import { mineCounterweightMounted,mineCounterweightRole,mineCounterweightExact } from '../../world/mine-hatch';
import type { ZoneId } from '../../world/zones';
import { Entity } from '../entity';
import type { Play } from '../play';
import { dropCoins } from './items';

interface PropKind {
  sprite: string;
  w: number;
  h: number;
  /** Цвета осколков. */
  shards: string[];
  sfx: string;
  /** Трава: не ломается, а срезается (остаётся пенёк). */
  grass?: boolean;
  glow?: string;
}

const KINDS: Record<string, PropKind> = {
  jug: { sprite: 'prop_jug', w: 10, h: 12, shards: ['#c8743a', '#8a4a22', '#e8a060'], sfx: 'pot' },
  amphora: { sprite: 'prop_amphora', w: 8, h: 15, shards: ['#d8a868', '#9a6a3a', '#f0d0a0'], sfx: 'pot' },
  urn: { sprite: 'prop_urn', w: 10, h: 12, shards: ['#5a1a24', '#2a0a12', '#c8343a'], sfx: 'pot' },
  crate: { sprite: 'prop_crate', w: 12, h: 11, shards: ['#8a5a32', '#5a3a1e', '#b88a52'], sfx: 'break' },
  bin: { sprite: 'prop_bin', w: 9, h: 12, shards: ['#5a5a78', '#3a3a52', '#8a8aa8'], sfx: 'clink' },
  basket: { sprite: 'prop_basket', w: 11, h: 8, shards: ['#b89a52', '#7a6232', '#d8c07a'], sfx: 'cut' },
  crystal: { sprite: 'prop_crystal', w: 11, h: 11, shards: ['#b8a0ff', '#7af0e8', '#ffffff'], sfx: 'crystal', glow: '#9a7aff' },
  cairn: { sprite: 'prop_cairn', w: 10, h: 12, shards: ['#7a829a', '#4a5068', '#e8f0ff'], sfx: 'rock' },
  grass: { sprite: 'prop_grass', w: 12, h: 10, shards: ['#5a9a4a', '#3a6a32', '#8ac86a'], sfx: 'cut', grass: true },
  reed: { sprite: 'prop_reed', w: 10, h: 14, shards: ['#4a8a7a', '#2a5a52', '#c8b07a'], sfx: 'cut', grass: true },
  drygrass: { sprite: 'prop_drygrass', w: 12, h: 10, shards: ['#c8a05a', '#8a6a32', '#e8c88a'], sfx: 'cut', grass: true },
};

/** Что стоит в какой зоне. Трава — чаще остального. */
const ZONE_PROPS: Record<ZoneId, string[]> = {
  city: ['crate', 'bin', 'crate', 'bin'],
  varzob: ['grass', 'grass', 'jug', 'basket', 'grass'],
  lake: ['reed', 'reed', 'amphora', 'basket', 'reed'],
  ruins: ['amphora', 'drygrass', 'jug', 'drygrass'],
  caves: ['crystal', 'jug', 'crystal'],
  pamir: ['cairn', 'crate', 'cairn'],
  hisor: ['urn', 'crate', 'urn'],
  tugai: ['reed', 'drygrass', 'reed', 'basket', 'reed'],
  asht: ['drygrass', 'grass', 'drygrass', 'basket', 'jug', 'drygrass'],
  under: ['urn', 'cairn', 'urn'],
};

/** У каких спрайтов есть второй вариант (`имя_b`): выбирается по хэшу места, только для глаза. */
const VARIANTS = new Set(['prop_jug', 'prop_amphora', 'prop_crate', 'prop_basket', 'prop_urn', 'prop_grass']);

export class Prop extends Entity {
  cut = false;
  /** Имя спрайта с учётом варианта. */
  private readonly look: string;
  /** Качание от удара или прошедшего героя. */
  private sway = 0;
  private swayV = 0;
  constructor(
    readonly kind: PropKind,
    cx: number,
    bottom: number,
    readonly loot: number,
    readonly key: string,
  ) {
    super();
    this.w = kind.w;
    this.h = kind.h;
    this.x = Math.round(cx - kind.w / 2);
    this.y = bottom - kind.h;
    this.hittable = true;
    this.z = -1;
    this.look = VARIANTS.has(kind.sprite) && hashStr(key) % 3 === 0 ? kind.sprite + '_b' : kind.sprite;
  }

  override update(p: Play): void {
    if (!this.kind.grass) return;
    // трава качается, когда сквозь неё бегут
    const pl = p.player;
    if (!this.cut && Math.abs(pl.cx - this.cx) < 9 && pl.bottom > this.y && pl.y < this.y + this.h && Math.abs(pl.body.vx) > 0.5) this.swayV += Math.sign(pl.body.vx) * 0.05;
    this.swayV += -this.sway * 0.12 + p.wind() * 0.01;
    this.swayV *= 0.86;
    this.sway += this.swayV;
  }

  override onHit(p: Play, _dmg: number, dir: number): boolean {
    const k = this.kind;
    const v = p.vrng;
    if (k.grass) {
      if (this.cut) return false;
      this.cut = true;
      this.hittable = false;
      for (let i = 0; i < 7; i++) p.parts.spawn(this.cx + v.range(-5, 5), this.y + v.range(0, 6), dir * v.range(0.3, 1.6) + v.range(-0.4, 0.4), v.range(-1.6, -0.4), 46, k.shards[i % 3]!, 2, 0.04, PK.LEAF, 0.96);
      sound.sfx(k.sfx, 1 + v.range(-0.15, 0.15), 0.7);
      return false;
    }
    this.dead = true;
    for (let i = 0; i < 9; i++) p.parts.spawn(this.cx + v.range(-4, 4), this.cy + v.range(-4, 4), dir * v.range(0.4, 2.2) + v.range(-1, 1), v.range(-2.6, -0.6), 30, k.shards[i % 3]!, i % 3 === 0 ? 1 : 2, 0.16);
    if (k.glow) for (let i = 0; i < 5; i++) p.parts.spawn(this.cx, this.cy, v.range(-1.2, 1.2), v.range(-1.6, -0.2), 26, k.glow, 1, 0, PK.GLOW, 0.95);
    p.impact(this.cx, this.cy, dir);
    sound.sfx(k.sfx, 1 + v.range(-0.12, 0.12), 0.8);
    // добыча — только при первом разбитии за сеанс: вход-выход из комнаты её не возвращает
    if (this.loot > 0 && !p.propLoot.has(this.key)) dropCoins(p, this.cx, this.cy, this.loot);
    p.propLoot.add(this.key);
    return false;
  }

  override lights(p: Play): void {
    if (this.kind.glow) p.lightLayer.add(this.cx, this.cy, 30, this.kind.glow, 0.4, 0.15, false, true);
  }

  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const at = getAtlas();
    if (this.kind.grass) {
      if (this.cut) {
        drawFrame(ctx, at.get(this.kind.sprite + '_cut'), x + this.w / 2, y + this.h);
        return;
      }
      // наклон: сдвигаем верх относительно низа
      ctx.save();
      ctx.translate(x + this.w / 2, y + this.h);
      ctx.transform(1, 0, -this.sway * 0.5, 1, 0, 0);
      drawFrame(ctx, at.get(this.look), 0, 0);
      ctx.restore();
      return;
    }
    drawFrame(ctx, at.get(this.look), x + this.w / 2, y + this.h);
  }
}

/** Расставить предметы по полу комнаты. Детерминированно: одна и та же комната — одни и те же места. */
export function placeProps(p: Play): Prop[] {
  const out: Prop[] = [];
  const m = p.map;
  const def = p.def;
  // The shaft car travels above the existing lower railbed jug; its editor
  // origin marks no permanent floor reservation. Preserve old deterministic
  // prop selection only for this authenticated mounted authored car.
  const ents = mineCounterweightMounted(def)
    ? p.room.ents.filter(e=>!(mineCounterweightRole(def,e)==='cage'&&mineCounterweightExact(e,'cage')))
    : p.room.ents;
  // на аренах стражей и в бою со стражами пол чистый
  if (p.rush || ents.some((e) => e.type.startsWith('boss'))) return out;
  const list = ZONE_PROPS[def.zone];
  const seed = hashStr(def.id) & 0xffff;
  // в зонах с травой предметов больше: трава — дешёвое и живое украшение
  const density = def.zone === 'varzob' || def.zone === 'lake' || def.zone === 'ruins' || def.zone === 'tugai' || def.zone === 'asht' ? 0.3 : 0.2;
  const free = (tx: number, ty: number): boolean => {
    const t = m.get(tx, ty);
    return t === T.EMPTY || t === T.BACKWALL;
  };
  // все подходящие клетки пола; потом берём долю с наименьшим хэшем — в каждой комнате что-то да стоит
  const cand: { tx: number; ty: number; h: number }[] = [];
  for (let ty = 2; ty < m.h - 1; ty++) {
    for (let tx = 3; tx < m.w - 3; tx++) {
      if (m.get(tx, ty) !== T.SOLID || !free(tx, ty - 1) || !free(tx, ty - 2)) continue;
      // соседние клетки пола — тоже пол: предмет не висит на краю
      if (m.get(tx - 1, ty) !== T.SOLID || m.get(tx + 1, ty) !== T.SOLID) continue;
      if (!free(tx - 1, ty - 1) || !free(tx + 1, ty - 1)) continue;
      // не загораживать чайхану, святилища, таблички, жителей, сундуки, механизмы
      let busy = false;
      for (const e of ents) {
        const dx = tx - e.x;
        const near = e.type === 'save' ? dx >= -6 && dx <= 4 : Math.abs(dx) <= (e.type === 'start' ? 3 : 2);
        if (near && Math.abs(e.y - (ty - 1)) <= 2) {
          busy = true;
          break;
        }
      }
      if (!busy) cand.push({ tx, ty, h: hash2(tx, ty, seed + 77) });
    }
  }
  cand.sort((a, b) => a.h - b.h);
  const want = Math.min(14, Math.round(cand.length * density));
  const taken: { tx: number; ty: number }[] = [];
  for (const c of cand) {
    if (taken.length >= want) break;
    if (taken.some((t) => t.ty === c.ty && Math.abs(t.tx - c.tx) < 2)) continue;
    taken.push(c);
    const { tx, ty } = c;
    const name = list[Math.floor(hash2(tx, ty, seed + 78) * list.length) % list.length]!;
    const kind = KINDS[name]!;
    const loot = kind.grass ? 0 : hash2(tx, ty, seed + 79) < 0.4 ? 1 + Math.floor(hash2(tx, ty, seed + 80) * 3) : 0;
    const off = Math.round((hash2(tx, ty, seed + 81) - 0.5) * 5);
    out.push(new Prop(kind, tx * TILE + TILE / 2 + off, ty * TILE, loot, `${def.id}:${tx},${ty}`));
  }
  return out;
}
