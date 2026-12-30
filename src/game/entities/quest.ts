import {MADINA_LETTER_WORDS} from '../../story/expedition-pamir-road';
import {MADINA_LETTER,isAuthoredPamirRoad,madinaLetterResolved,pamirRoadCacheEntered} from '../../world/pamir-road-letter';
import { isAuthoredMine,mineCacheEntered,MINE_CACHE } from '../../world/mine-hatch';
import { MINE_HATCH_COPY } from '../../story/expedition-old-mine';
/** Предметы поручений: письма из сумки Рафика, поплавок рыбака и каменные туры под флажки Мадины. */
import { TILE } from '../../config';
import { local } from '../../story/lost-address';
import { courtLetterToast, ZUHRA_LETTER } from '../../story/expedition-court';
import { atlas, expedition } from '../../world/expedition-mode';
import { sound } from '../../audio/sound';
import { Pix } from '../../gfx/pixels';
import { PK } from '../../gfx/particles';
import { Entity } from '../entity';
import type { Play } from '../play';
import { FLAG_SPOTS, flagsPlanted, LETTERS, lettersFound } from '../quests';

const art = new Map<string, HTMLCanvasElement>();
/** Вид предметов поручений; у флажка три кадра — полощется на ветру. */
function sprite(kind: 'letter' | 'float' | 'cairn' | 'flag', frame = 0): HTMLCanvasElement {
  const key = kind + frame;
  const hit = art.get(key);
  if (hit) return hit;
  let p: Pix;
  if (kind === 'letter') {
    // конверт: бечёвка крест-накрест, марка с горой, сургуч с оттиском
    p = new Pix(14, 11);
    p.rect(1, 1, 12, 9, '#f4ecd8');
    p.rect(1, 9, 12, 1, '#c8b89a');
    p.rect(12, 1, 1, 9, '#d8ccb0');
    for (let i = 0; i < 5; i++) {
      p.set(2 + i, 2 + i, '#d0c0a0');
      p.set(11 - i, 2 + i, '#d0c0a0');
    }
    for (let x = 1; x < 13; x++) p.set(x, 6, x % 2 ? '#a8784a' : '#8a5a2a');
    for (let y = 1; y < 10; y++) p.set(4, y, y % 2 ? '#a8784a' : '#8a5a2a');
    p.rect(9, 2, 3, 3, '#3a7ac8');
    p.set(10, 2, '#f4ecd8');
    p.set(9, 4, '#5a8a3a');
    p.set(11, 4, '#5a8a3a');
    p.rect(6, 5, 3, 3, '#c8321a');
    p.set(5, 6, '#c8321a');
    p.set(9, 6, '#c8321a');
    p.set(6, 5, '#ff8a6a');
    p.set(7, 6, '#8a1a0a');
    p.outline('#2a1a14');
  } else if (kind === 'float') {
    // поплавок: красный верх с бликом, белый низ, зазубрина, гусиное перо антенной
    p = new Pix(9, 15);
    p.rect(4, 0, 1, 3, '#2a1a14');
    p.set(4, 0, '#f4ecd8');
    p.rect(3, 3, 3, 1, '#e8452a');
    p.rect(2, 4, 5, 3, '#e8452a');
    p.set(3, 4, '#ff9a7a');
    p.set(3, 5, '#ff9a7a');
    p.rect(2, 7, 5, 1, '#1a1a2a');
    p.rect(2, 8, 5, 2, '#f4ecd8');
    p.rect(3, 10, 3, 1, '#d8d0c0');
    p.set(6, 5, '#7a1a14');
    p.set(5, 6, '#b8321a');
    p.set(4, 11, '#d8d0c0');
    p.rect(4, 12, 1, 2, '#2a1a14');
    p.outline('#0d0716');
  } else if (kind === 'cairn') {
    // тур: плоские камни стопкой, лишайник, верхний — светлый
    p = new Pix(15, 12);
    const rows: [number, number, number, string][] = [
      [1, 8, 13, '#6a6478'],
      [2, 6, 11, '#7a7488'],
      [4, 4, 8, '#8a8498'],
      [3, 3, 4, '#9a94a8'],
      [5, 1, 5, '#b0aabc'],
    ];
    for (const [x, y, w, c] of rows) {
      p.rect(x, y, w, 2, c);
      p.rect(x, y, w, 1, '#c8c2d4');
      p.set(x + w - 1, y + 1, '#4a4458');
    }
    p.rect(1, 10, 13, 1, '#4a4458');
    p.set(3, 8, '#8aa84a');
    p.set(4, 9, '#6a8a3a');
    p.set(9, 6, '#8aa84a');
    p.set(11, 9, '#c8a85a');
    p.outline('#14101e');
  } else {
    // флажок на древке: волна бежит по полотнищу
    p = new Pix(12, 17);
    p.rect(1, 1, 1, 15, '#c8b89a');
    p.set(1, 0, '#ffd46b');
    for (let x = 0; x < 8; x++) {
      const dy = Math.round(Math.sin((x + frame * 2.6) * 0.8) * (x / 8) * 1.4);
      for (let y = 0; y < 5; y++) {
        const edge = y === 0 || y === 4;
        p.set(2 + x, 1 + y + dy, edge ? '#ff6a8a' : (x + frame) % 3 === 0 ? '#ff7aa0' : '#ff9ab8');
      }
    }
    p.set(4, 3 + Math.round(Math.sin((2 + frame * 2.6) * 0.8) * 0.35), '#ffffff');
    p.outline('#14101e');
  }
  const c = p.toCanvas();
  art.set(key, c);
  return c;
}

/** Предмет поручения. `id` — имя флага `qi:<id>`: `let_<кому>` — письмо, `float` — поплавок. */
export class QuestItem extends Entity {
  private readonly kind: 'letter' | 'float';
  constructor(
    tx: number,
    ty: number,
    readonly id: string,
    private readonly concealed = false,
  ) {
    super();
    this.kind = id.startsWith('let_') ? 'letter' : 'float';
    this.w = 12;
    this.h = 12;
    this.x = tx * TILE + 2;
    this.y = ty * TILE + 3;
  }
  override update(p: Play): void {
    if (!this.concealed && this.t % 26 === 0)
      p.parts.spawn(
        this.cx + p.vrng.range(-6, 6),
        this.cy + p.vrng.range(-5, 5),
        0,
        -0.25,
        34,
        this.kind === 'letter' ? '#fff4d8' : '#ff9a7a',
        1,
        0,
        PK.GLOW,
        0.98,
      );
  }
  private isMineLetter(p:Play):boolean {
    return expedition&&!atlas&&!p.rush&&this.id===MINE_CACHE.letter.id&&isAuthoredMine(p.def);
  }
  private isMadinaLetter(p:Play):boolean {
    return expedition&&!atlas&&!p.rush&&this.id===MADINA_LETTER&&isAuthoredPamirRoad(p.def);
  }
  override onTouch(p: Play): void {
    const mine=this.isMineLetter(p),road=this.isMadinaLetter(p);
    if(this.dead||(mine&&!mineCacheEntered(p.player))||
      (road&&(!pamirRoadCacheEntered(p.player)||madinaLetterResolved(p.save.flags))))return;
    this.dead = true;
    p.save.flags['qi:' + this.id] = 1;
    sound.sfx('chest');
    p.ring(this.cx, this.cy, 26, this.kind === 'letter' ? '#fff4d8' : '#ff9a7a', 20);
    p.parts.burst(
      this.cx,
      this.cy,
      14,
      this.kind === 'letter' ? '#fff4d8' : '#ff9a7a',
      1.8,
      p.rng,
      34,
      0,
      1,
      PK.GLOW,
    );
    if(road)p.toastMsg(MADINA_LETTER_WORDS[p.game.settings.lang].found,'#fff4d8');
    else if(mine)p.toastMsg(MINE_HATCH_COPY[p.game.settings.lang].letter,'#fff4d8');
    else if (expedition && !atlas && p.def.id === 'v_pass' && this.id === 'let_baliqchi') {
      p.toastMsg(local('Письмо для рыбака Ҳамида.', 'Мактуб барои моҳигир Ҳамид.', 'A letter for Hamid the fisherman.'), '#fff4d8');
    } else if (expedition && !atlas && p.def.id === 'l_village' && this.id === 'let_sogdian') {
      p.toastMsg(local('Старое письмо для Нанай-вандака.','Мактуби кӯҳна барои Нанай-вандак.','An old letter for Nanai-Vandak.'),'#fff4d8');
    } else if (expedition && !atlas && p.def.id === 'r_court' && this.id === ZUHRA_LETTER) {
      p.toastMsg(courtLetterToast(), '#fff4d8');
    } else if (expedition&&!atlas&&!p.rush&&this.id==='let_kampir') {
      p.toastMsg(local('Открытка из Варзоба для Бибигул.','Открытка аз Варзоб барои Бибигул.','A postcard from Varzob for Bibigul.'),'#fff4d8');
    } else if (expedition&&!atlas&&!p.rush&&this.id==='let_astronom') {
      p.toastMsg(local('Письмо из академии для Фархода.','Мактуб аз академия барои Фарҳод.','A letter from the academy for Farhod.'),'#fff4d8');
    } else if (this.kind === 'letter') {
      const l = LETTERS.find((x) => 'let_' + x.to === this.id);
      p.toastMsg(
        `Письмо (${lettersFound(p.save)} из ${LETTERS.length}): ${l?.who ?? '?'} — ${l?.from ?? ''}. Отнеси адресату.`,
        '#fff4d8',
      );
    } else p.toastMsg('Счастливый поплавок! Красный, с зазубриной. Отнеси рыбаку Ҳамиду.', '#ff9a7a');
    p.autosave();
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if((this.isMineLetter(p)&&!mineCacheEntered(p.player))||
      (this.isMadinaLetter(p)&&!pamirRoadCacheEntered(p.player)))return;
    const bob = Math.round(Math.sin(this.t * 0.07) * 2);
    const s = sprite(this.kind);
    ctx.drawImage(
      s,
      Math.round(x + this.w / 2 - s.width / 2),
      Math.round(y + this.h / 2 - s.height / 2) + bob,
    );
  }
  override lights(p: Play): void {
    if (this.concealed) return;
    p.lightLayer.add(this.cx, this.cy, 34, this.kind === 'letter' ? '#fff4d8' : '#ff7a5a', 0.45, 0.2);
  }
}

/** Каменный тур на высоте: с поручением Мадины на нём можно поставить флажок — и он останется насовсем. */
export class FlagSpot extends Entity {
  private raise = 0;
  private told = false;
  constructor(
    tx: number,
    ty: number,
    readonly id: string,
    readonly silentWithoutQuest=false,
  ) {
    super();
    this.w = 16;
    this.h = 16;
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.z = -1;
  }
  planted(p: Play): boolean {
    return !!p.save.flags['qi:flag_' + this.id];
  }
  override update(p: Play): void {
    if (this.planted(p) && this.raise < 16) this.raise++;
  }
  override onTouch(p: Play): void {
    if (this.planted(p)) return;
    if (p.save.flags['q:flags'] !== 1) {
      if (!this.told&&!this.silentWithoutQuest)p.toastMsg('Каменный тур. Кто-то отметил высоту — а флажка нет.','#bff8ff');
      this.told = true;
      return;
    }
    p.save.flags['qi:flag_' + this.id] = 1;
    const n = flagsPlanted(p.save);
    sound.sfx('secret');
    p.ring(this.cx, this.cy, 34, '#ff9ab8', 24);
    p.parts.burst(this.cx, this.y, 16, '#ff9ab8', 2, p.rng, 40, 0, 1, PK.GLOW);
    p.toastMsg(
      this.silentWithoutQuest
        ? n>=FLAG_SPOTS.length
          ? local('Третий флажок! Мадина видит все три в бинокль.',
            'Парчами сеюм! Мадина ҳар серо бо дурбин мебинад.','Third flag! Madina can see all three through the binoculars.')
          : local(`Флажок поставлен: ${n} из ${FLAG_SPOTS.length}`,
            `Парчам гузошта шуд: ${n} аз ${FLAG_SPOTS.length}`,`Flag planted: ${n} of ${FLAG_SPOTS.length}`)
        : n >= FLAG_SPOTS.length
          ? 'Третий флажок! Мадина видит все три в бинокль.'
          : `Флажок поставлен: ${n} из ${FLAG_SPOTS.length}`,
      '#ff9ab8',
    );
    p.autosave();
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const c = sprite('cairn');
    const bx = Math.round(x + 8 - c.width / 2);
    const by = Math.round(y + 16 - c.height);
    if (this.planted(p)) {
      const f = sprite('flag', Math.floor(this.t / 9) % 3);
      // флажок вырастает из тура и полощется
      const h = Math.round((f.height * this.raise) / 16);
      ctx.drawImage(f, 0, 0, f.width, h, bx + 6, by - h + 3, f.width, h);
    } else if (p.save.flags['q:flags'] === 1) {
      // «сюда»
      const b = Math.round(Math.sin(this.t * 0.1));
      ctx.fillStyle = '#ff9ab8';
      ctx.fillRect(bx + 7, by - 10 + b, 2, 4);
      ctx.fillRect(bx + 7, by - 5 + b, 2, 1);
    }
    ctx.drawImage(c, bx, by);
  }
}
