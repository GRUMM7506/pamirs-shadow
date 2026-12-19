import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { fillKeys } from '../../engine/input';
import { PK } from '../../gfx/particles';
import { drawText } from '../../gfx/font';
import { frameIndex, NPC_CX, NPC_FY, NPC_W, NPC_H, npcDetailFrame, npcSprite } from '../../gfx/npcsprites';
import { registerFace, type FaceDef } from '../../gfx/portraits';
import { DialogModal, registerSpeaker } from '../../ui/dialog';
import { promptLabel } from '../../ui/labels';
import { bronzeAlreadyWon } from '../../world/bronze-route';
import { atlas, expedition } from '../../world/expedition-mode';
import { SOGD_EDICT, isAuthoredEdict } from '../../world/sogd-edict';
import { SOGD_CLOTH, isAuthoredCloth } from '../../world/sogd-cloth';
import { isAuthoredNames, namesMissing, publicNames } from '../../world/sogd-names';
import { namesCopy, namesLines } from '../../story/expedition-names';
import { SOGD_PUBLIC } from '../../world/sogd-evacuation';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const PANELS = {
  edict: { flag: SOGD_EDICT.flag, line: 'Под печатью проступает приказ: «Западные ворота закрыть. Записать: все вышли».' },
  cloth: { flag: SOGD_CLOTH.flag, line: 'На полотне: «Нас заперли с этой стороны». Под строкой — имена, вышитые разными руками.' },
  names: { flag: SOGD_PUBLIC, line: 'В зале проступают имена. Дарья: «Вот имя матери. Ворота открой. А её дверь оставь закрытой».' },
} as const;
const EDICT_COPY = {
  ru: {
    title: 'Официальный приказ', plaque: ['ВСЕ ВЫШЛИ'],
    text: '«Западные ворота закрыть. Записать: все вышли».',
    hold: 'Держи Свет ({light}) у печати', holdTouch: 'Держи кнопку с солнцем',
    read: 'Прочитать приказ', readTouch: 'Стик вверх: прочитать приказ',
    noLight: 'Нужен дар чароға из святилища',
    noVictory: 'Печать ещё под охраной Стража',
    opened: 'Буквы выступили из-под печати. Прочитай приказ.',
  },
  tg: {
    title: 'Фармони расмӣ', plaque: ['ҲАМА', 'БАРОМАДАНД'],
    text: '«Дарвозаи ғарбиро бандед. Сабт кунед: ҳама баромаданд».',
    hold: 'Назди муҳр Нурро ({light}) нигоҳ дор', holdTouch: 'Тугмаи офтобро нигоҳ дор',
    read: 'Фармонро хон', readTouch: 'Ба боло: фармонро хон',
    noLight: 'Нури чароғро аз маъбад бигир',
    noVictory: 'Муҳр ҳанӯз зери посбонист',
    opened: 'Аз зери муҳр ҳарфҳо намоён шуданд. Фармонро хон.',
  },
  en: {
    title: 'Official decree', plaque: ['ALL GOT OUT'],
    text: '“Close the west gate. Record: everyone got out.”',
    hold: 'Hold Light ({light}) by the seal', holdTouch: 'Hold the sun button',
    read: 'Read the decree', readTouch: 'Stick up: read the decree',
    noLight: 'You need the shrine’s gift of Light',
    noVictory: 'The Guardian still watches over the seal',
    opened: 'Letters surfaced beneath the seal. Read the decree.',
  },
} as const;
const CLOTH_COPY = {
  ru: {
    title: 'Изнанка полотна', plaque: ['НАС ЗАПЕРЛИ'],
    text: '«Нас заперли с этой стороны». Под строкой — имена, вышитые разными руками.',
    hold: 'Держи Свет ({light}) у полотна', holdTouch: 'Держи кнопку с солнцем',
    read: 'Прочитать вышивку', readTouch: 'Стик вверх: прочитать вышивку',
    noLight: 'Нужен дар чароға из святилища', noVictory: 'Свидетельство ещё под охраной Стража',
    opened: 'В свете проступили стежки. Можно прочитать запись.',
    wrongSide: 'Обойди раму слева, к изнанке',
  },
  tg: {
    title: 'Пушти матоъ', plaque: ['МОРО МАҲКАМ', 'КАРДАНД'],
    text: '«Моро дар ҳамин тараф маҳкам карданд». Зери сатр номҳо бо дасти чанд кас гулдӯзӣ шудаанд.',
    hold: 'Назди матоъ Нурро ({light}) нигоҳ дор', holdTouch: 'Тугмаи офтобро нигоҳ дор',
    read: 'Гулдӯзиро хон', readTouch: 'Ба боло: гулдӯзиро хон',
    noLight: 'Нури чароғро аз маъбад бигир', noVictory: 'Посбон ҳанӯз шаҳодатро ҳифз мекунад',
    opened: 'Дар нур гулдӯзӣ намоён шуд. Навиштаро бихон.',
    wrongSide: 'Аз чап ба пушти матоъ гузар',
  },
  en: {
    title: 'Reverse of the cloth', plaque: ['THEY LOCKED', 'US IN'],
    text: '"They locked us in on this side." Below the words are names stitched by different hands.',
    hold: 'Hold Light ({light}) by the cloth', holdTouch: 'Hold the sun button',
    read: 'Read the stitching', readTouch: 'Stick up: read the stitching',
    noLight: 'You need the gift of Light from the shrine', noVictory: 'The Guardian still watches over the testimony',
    opened: 'The stitches show in the light. Read the message.',
    wrongSide: 'Go left around the frame to see the reverse',
  },
} as const;

const EVIDENCE = {
  edict: { proof: SOGD_EDICT, copy: EDICT_COPY, aimY: -15, promptY: -40 },
  cloth: { proof: SOGD_CLOTH, copy: CLOTH_COPY, aimY: -7, promptY: -42 },
} as const;
type Evidence = keyof typeof EVIDENCE;

const DARYA: FaceDef = {
  skin: '#cc947b', hair: '#302332', hat: 'scarf', hatColor: '#a4566c',
  hatColor2: '#cd917b', cloth: '#514661', cloth2: '#bd7a72',
};

registerFace('darya', DARYA, '#e8bd95');
registerSpeaker('darya', 'Дарья', '#e8bd95', 1.01);

export type SogdPanel = keyof typeof PANELS | 'witnessGate';
type Px = (color: string, x: number, y: number, w: number, h: number) => void;

/** Свет возвращает изображение на стену; уже открытая память видна после загрузки. */
export class SogdMemory extends Entity {
  private revealed: boolean;
  private heard = false;
  private lastClue = '';
  private readonly evidence: Evidence | null;
  private readonly names: boolean;
  private shade: 'idle' | 'waiting' | 'covered' | 'alone' = 'idle';
  private shadeFrames = 0;
  private shadeArmed = false;
  private talkFinished = false;
  private lightCharge = 0;
  private lastEvidenceLight = -Infinity;

  constructor(p: Play, tx: number, ty: number, readonly panel: SogdPanel) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    const authored = expedition && !atlas && !p.rush;
    this.evidence = authored && panel === 'edict' && isAuthoredEdict(p.def) ? 'edict'
      : authored && panel === 'cloth' && isAuthoredCloth(p.def) ? 'cloth' : null;
    this.names = authored && (panel === 'names' || panel === 'witnessGate') && isAuthoredNames(p.def);
    this.revealed = this.isRevealed(p);
    if (this.names && this.revealed) this.shade = 'alone';
  }

  private isRevealed(p: Play): boolean {
    if (this.names && this.panel === 'names') return publicNames(p.save.flags);
    return this.panel !== 'witnessGate' && !!p.save.flags[PANELS[this.panel].flag];
  }

  private seesEvidence(p: Play, kind: Evidence): boolean {
    // Trace from the carried flame to the mounted record, not its halo.
    // The map tests static masonry and active dynamic solids alike.
    const x = p.player.cx + p.player.facing * 3, y = p.player.cy + 2;
    const dx = this.cx - x, dy = this.y + EVIDENCE[kind].aimY - y;
    const steps = Math.ceil(Math.hypot(dx, dy));
    for (let i = 1; i < steps; i++)
      if (p.map.solidRect(x + dx * i / steps, y + dy * i / steps, 1, 1)) return false;
    return true;
  }

  private clothInterior(p: Play): boolean {
    const c = SOGD_CLOTH, x = p.player.cx / TILE;
    return p.player.onGround && Math.abs(p.player.bottom - c.floor * TILE) < 8 &&
      x >= c.insideLeft && x <= c.insideRight;
  }

  private nearEvidence(p: Play, kind: Evidence): boolean {
    const floor = kind === 'cloth' ? SOGD_CLOTH.floor * TILE : this.y + TILE;
    return p.player.onGround && Math.abs(p.player.cx - this.cx) <= 56 &&
      Math.abs(p.player.bottom - floor) < 8 && this.seesEvidence(p, kind);
  }

  override onLit(p: Play): void {
    const kind = this.evidence;
    if (!kind || this.isRevealed(p) || p.modal || !p.lighting ||
        !p.has('light') || !p.input.down('light') || this.lastEvidenceLight === p.time ||
        !bronzeAlreadyWon(p.save.flags, p.save.bosses) || (kind === 'cloth' && !this.clothInterior(p)) ||
        !this.seesEvidence(p, kind)) return;
    if (p.time !== this.lastEvidenceLight + 1) this.lightCharge = 0;
    this.lastEvidenceLight = p.time;
    const { proof, copy, aimY } = EVIDENCE[kind];
    if (++this.lightCharge < proof.holdTicks) return;
    p.save.flags[proof.flag] = 1;
    this.revealed = true;
    p.autosave();
    p.toastMsg(copy[p.game.settings.lang].opened, '#f3d19c');
    p.parts.burst(this.cx, this.y + aimY - 1, 12, '#e4b37a', 1, p.rng, 22, 0, 1, PK.GLOW);
    sound.sfx('lamp');
  }

  private updateNames(p: Play): void {
    if (p.modal) return;
    const lang = p.game.settings.lang, c = namesCopy[lang], pl = p.player;
    if (this.panel === 'witnessGate') {
      if (publicNames(p.save.flags) || !pl.onGround || Math.abs(pl.bottom - (this.y + TILE)) >= 8 ||
          Math.abs(pl.cx - this.cx) > 60) return;
      const need = namesMissing(p.save.flags);
      const clue = need === 'edict' ? c.orderMissing : need === 'cloth' ? c.clothMissing : need === 'both' ? c.bothMissing : '';
      if (clue && (clue !== this.lastClue || p.input.pressed('up'))) {
        if (p.input.pressed('up')) p.input.consume();
        p.toastMsg(clue, '#f3d19c');
      }
      this.lastClue = clue;
      return;
    }
    const lit = this.isRevealed(p);
    if (lit && !this.revealed) {
      // The lamp already committed the result; this optional scene adds no
      // prereq or second save. Loading an old opened Hall skips the reveal.
      this.revealed = true;
      this.shade = 'waiting';
      this.shadeArmed = Math.abs(pl.cx - (this.cx - 46)) > 16;
      p.input.consume();
      p.modal = new DialogModal(namesLines(lang, 'memory', 'behindDoor', 'herMother', 'again', 'shade'));
      return;
    }
    const level = pl.onGround && Math.abs(pl.bottom - (this.y + TILE)) < 8;
    if (this.shade === 'waiting') {
      const atLine = level && Math.abs(pl.cx - (this.cx - 46)) <= 16;
      if (level && !atLine) this.shadeArmed = true;
      if (atLine && this.shadeArmed) {
        this.shade = 'covered';
        p.modal = new DialogModal(namesLines(lang, 'covered'));
        return;
      }
      if (++this.shadeFrames >= 180 || pl.cx > this.cx + 112) {
        this.shade = 'alone';
        if (level && Math.abs(pl.cx - this.cx) <= 92) p.toastMsg(c.alone, '#e9c59d');
      }
    }
    if (!level || !this.nearDarya(p) || !p.input.pressed('up') || (!lit && p.lighting)) return;
    if (!lit) {
      p.input.consume();
      p.modal = new DialogModal(namesLines(lang, 'cleanAsk', 'cleanReply', 'cleanClose'));
      return;
    }
    p.input.consume();
    const historical = this.shade === 'alone' && this.shadeFrames === 0;
    if (historical || this.talkFinished) {
      p.modal = new DialogModal(namesLines(lang, 'return', 'end'));
      return;
    }
    if (this.shade === 'waiting') this.shade = 'alone';
    p.modal = new DialogModal(namesLines(lang, 'wheels', 'kitchen', 'shoes', 'machine', 'canTell', 'willTell', 'end'),
      () => { this.talkFinished = true; });
  }

  override update(p: Play): void {
    if (this.names) { this.updateNames(p); return; }
    const kind = this.evidence;
    if (kind) {
      if (p.time > this.lastEvidenceLight + 1) this.lightCharge = 0;
      if (this.isRevealed(p) && !p.modal && p.input.pressed('up') &&
          (kind !== 'cloth' || this.clothInterior(p)) && this.nearEvidence(p, kind)) {
        p.input.consume();
        const copy = EVIDENCE[kind].copy[p.game.settings.lang];
        p.modal = new DialogModal([{ who: kind, speakerName: copy.title, text: copy.text, silent: true }]);
      }
      return;
    }
    if (this.panel === 'witnessGate') {
      const edict = !!p.save.flags[PANELS.edict.flag], cloth = !!p.save.flags[PANELS.cloth.flag];
      if (edict && cloth || p.modal || Math.abs(p.player.cx - this.cx) > 85) return;
      const clue = edict ? 'Полотно осталось в Красильных сводах. Иди налево: двор, ход водоносов, подъём к воротам.'
        : cloth ? 'Не хватает приказа. Он в Палате печатей, справа от Красильных сводов.'
          : 'Нужны приказ из Палаты печатей и полотно из Красильных сводов.';
      if (this.lastClue !== clue) {
        this.lastClue = clue;
        p.toastMsg(clue, '#f3d19c');
      }
      return;
    }
    if (!this.isRevealed(p)) return;
    if (!this.revealed) {
      this.revealed = true;
      p.autosave();
    }
    if (this.panel === 'names' && !p.modal && this.nearDarya(p) && p.input.pressed('up')) {
      p.input.consume();
      p.modal = new DialogModal([
        { who: 'hero', text: 'В приказе было «все вышли». А за воротами остались люди.' },
        { who: 'darya', text: 'Ворота должны быть открыты для всех. А это дверь матери. Если она захочет выйти, то откроет сама.' },
      ]);
      return;
    }
    if (this.heard || p.modal || Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) > 112) return;
    this.heard = true;
    p.toastMsg(PANELS[this.panel].line, '#f3d19c');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const lit = this.isRevealed(p);
    const px: Px = (col, a, b, w, h) => {
      ctx.fillStyle = col;
      ctx.fillRect(a, b, w, h);
    };
    if (this.panel === 'edict') {
      const copy = this.evidence === 'edict' ? EDICT_COPY[p.game.settings.lang] : undefined;
      renderEdict(ctx, px, lit, x + 8, y - 15, copy?.plaque);
      if (copy && !lit && this.lightCharge > 0)
        px('#d1a97a', x - 18, y - 10, Math.round(52 * this.lightCharge / SOGD_EDICT.holdTicks), 1);
    } else if (this.panel === 'cloth') {
      const copy = this.evidence === 'cloth' ? CLOTH_COPY[p.game.settings.lang] : undefined;
      const clothY = y + (copy ? 8 : 22);
      renderCloth(ctx, px, lit, x + 8, clothY, copy?.plaque,
        copy && !lit ? this.lightCharge / SOGD_CLOTH.holdTicks : 0);
    } else if (this.panel === 'witnessGate') {
      renderWitnessGate(p, px, x + 8, y - 23);
      if (this.names && !p.modal && p.player.onGround && Math.abs(p.player.bottom - (this.y + TILE)) < 8 &&
          Math.abs(p.player.cx - this.cx) <= 60 && !publicNames(p.save.flags) && namesMissing(p.save.flags)) {
        const c = namesCopy[p.game.settings.lang];
        prompt(p, x + 8, y - 44, p.input.device === 'touch' ? c.proofTouch : c.readProof);
      }
    } else {
      this.renderNames(ctx, p, px, lit, x + 8, y + 16);
    }
    if (this.evidence && !p.modal && this.nearEvidence(p, this.evidence))
      this.renderEvidencePrompt(p, x + 8, y + EVIDENCE[this.evidence].promptY, lit, this.evidence);
  }

  private renderEvidencePrompt(p: Play, x: number, y: number, lit: boolean, kind: Evidence): void {
    const lang = p.game.settings.lang;
    if (kind === 'cloth' && !this.clothInterior(p)) {
      promptLabel(p, x, y, CLOTH_COPY[lang].wrongSide, null);
      return;
    }
    const copy = EVIDENCE[kind].copy[lang], touch = p.input.device === 'touch';
    if (lit) prompt(p, x, y, touch ? copy.readTouch : copy.read);
    else {
      const words = !bronzeAlreadyWon(p.save.flags, p.save.bosses) ? copy.noVictory
        : !p.has('light') ? copy.noLight : touch ? copy.holdTouch : fillKeys(copy.hold, p.input);
      promptLabel(p, x, y, words, null);
    }
  }

  private nearDarya(p: Play): boolean {
    const offset = this.names && !this.isRevealed(p) ? 113 : 70;
    return p.player.onGround && Math.abs(p.player.cx - (this.cx - offset)) < 26 && Math.abs(p.player.bottom - (this.y + TILE)) < 8;
  }

  private renderNames(ctx: CanvasRenderingContext2D, p: Play, px: Px, lit: boolean, cx: number, floor: number): void {
    const left = cx - 42;
    for (let i = 0; i < 3; i++) {
      const bx = left + i * 28;
      const top = floor - (i === 1 ? 58 : 53);
      px('#3a2a38', bx, top + 3, 27, 47);
      px('#7e5d59', bx + 3, top, 21, 2);
      px('#644850', bx + 2, top + 2, 23, 40);
      px('#4a3443', bx + 4, top + 9, 19, 30);
      for (let j = 0; j < 5; j++) {
        const ink = lit ? (j === 1 && i === 1 ? '#ffe4ab' : '#c79172') : '#73545c';
        px(ink, bx + 7, top + 14 + j * 4, 4 + ((i + j) % 4), 1);
        px(ink, bx + 14, top + 14 + j * 4, 6, 1);
      }
    }
    px('#855e55', left - 3, floor - 10, 90, 2);
    const copy = this.names ? namesCopy[p.game.settings.lang] : undefined;
    if (lit) {
      drawText(ctx, copy?.title ?? 'ИМЕНА', cx, floor - 73, { align: 'center', color: '#f1cc97' });
      if (copy) {
        px('#4b3946', cx - 36, floor - 44, 72, 18);
        for (const [i, name] of [copy.zaynab, copy.robiya].entries())
          drawText(ctx, name, cx, floor - 43 + i * 8, { align: 'center', color: '#f7dca5' });
      }
    }
    // Не выход, а дверь дома, мимо которой можно пройти. Дарья не отходит от неё после оглашения.
    const door = cx - 90;
    for (let row = 0; row < 40; row++) {
      const cut = Math.max(0, 9 - row);
      px('#7d554f', door - 14 + cut, floor - 40 + row, 28 - 2 * cut, 1);
      px('#2c202d', door - 10 + cut, floor - 40 + row, 20 - 2 * cut, 1);
    }
    px('#69434a', door - 9, floor - 20, 18, 1);
    px('#755048', door + 7, floor - 24, 2, 19);
    px('#c2a073', door + 3, floor - 15, 2, 2);
    if (copy && lit) {
      if (this.shade === 'waiting') {
        // A narrow reflected line ends on this closed private door. Unlike
        // the public hatch, it is never an interactable exit.
        px('#b99463', cx - 62, floor - 2, 32, 2);
        px('#c5a171', door + 6, floor - 27, 1, 17);
      } else {
        for (let j = 0; j < 23; j++) {
          const sag = Math.floor((j - 11) ** 2 / 56);
          px(j % 6 === 0 ? '#684454' : '#7c4e58', door + j - 11, floor - 33 + sag, 1, 25);
          px('#a57969', door + j - 11, floor - 9 + sag, 1, 1);
        }
        px('#a49381', door - 11, floor - 35, 1, 3);
        px('#a49381', door + 11, floor - 35, 1, 3);
      }
    }
    const npcX = door + (lit ? 20 : -23);
    const sprite = npcSprite('darya', DARYA);
    const frame = frameIndex(0, Math.floor(p.time / 30) % 2, +(p.time % 137 >= 131), 0);
    ctx.save();
    ctx.translate(npcX, floor);
    if (p.player.cx < this.x + npcX - cx + 8) ctx.scale(-1, 1);
    ctx.drawImage(npcDetailFrame('darya', DARYA, sprite, frame), -NPC_CX, -NPC_FY, NPC_W, NPC_H);
    ctx.restore();
    if ((lit || copy) && !p.modal && this.nearDarya(p) && !p.lighting)
      prompt(p, npcX, floor - 35, copy ? p.input.device === 'touch' ? copy.readTouch : copy.read : 'Дарья');
  }

  override lights(p: Play): void {
    if (!this.isRevealed(p)) return;
    const y = this.y + (this.panel === 'cloth' ? (this.evidence === 'cloth' ? EVIDENCE.cloth.aimY : 30) : -22);
    p.lightLayer.add(this.cx, y, this.panel === 'names' ? 74 : 51, '#efb278', 0.56, 0.04);
  }
}

function renderEdict(c: CanvasRenderingContext2D, px: Px, lit: boolean, cx: number, y: number,
  plaque: readonly string[] = ['ВСЕ ВЫШЛИ']): void {
  px('#342634', cx - 37, y - 16, 74, 25);
  px('#7a5045', cx - 35, y - 18, 70, 25);
  px('#c38d62', cx - 33, y - 16, 66, 1);
  for (let row = 0; row < 16; row++) {
    const taper = row < 4 ? 4 - row : row > 11 ? row - 11 : 0;
    px(lit ? '#bd986a' : '#806653', cx - 29 + taper, y - 12 + row, 58 - 2 * taper, 1);
  }
  px('#d1a97a', cx - 15, y - 12, 35, 1);
  px('#653841', cx + 25, y - 3, 9, 7);
  px('#b0675b', cx + 26, y - 4, 7, 4);
  px('#dda17b', cx + 29, y - 3, 2, 2);
  if (lit) {
    for (const [i, line] of plaque.entries())
      drawText(c, line, cx - 3, y - 9 + (plaque.length > 1 ? i * 7 - 2 : 0), { align: 'center', color: '#4b2938', shadow: null });
  } else for (let i = 0; i < 2; i++) px('#73584d', cx - 21 + i * 6, y - 7 + i * 5, 30 - i * 6, 1);
}

function renderCloth(c: CanvasRenderingContext2D, px: Px, lit: boolean, cx: number, y: number,
  plaque?: readonly string[], partial = 0): void {
  if (plaque) {
    // The authored rack’s beam is at y20.5. Tie the real, lower cloth rod
    // to that beam instead of suspending it in front of the backdrop.
    for (const dx of [-20, 20]) {
      px('#332a32', cx + dx - 1, y - 64, 3, 31);
      px('#95765a', cx + dx, y - 61, 1, 26);
      px('#bd956c', cx + dx - 2, y - 63, 5, 3);
      px('#9c7156', cx + dx - 2, y - 35, 5, 3);
    }
  }
  px('#45323b', cx - 37, y - 34, 75, 6);
  px('#a57859', cx - 39, y - 33, 79, 2);
  for (let i = -33; i <= 32; i++) {
    const sag = Math.round((1 - (i / 34) ** 2) * 6);
    const crease = Math.abs(i % 11);
    px(crease < 2 ? '#623848' : '#794557', cx + i, y - 29, 1, 32 + sag);
    px('#a97168', cx + i, y + sag - 1, 1, 1);
    if (i % 3 === 0) px('#c99070', cx + i, y + sag + 3, 1, 3);
  }
  for (let i = -29; i < 29; i += 8) {
    px('#a86e68', cx + i, y - 23, 3, 1);
    px('#a86e68', cx + i + 1, y - 24, 1, 3);
  }
  if (plaque && lit) {
    for (const [i, text] of plaque.entries())
      drawText(c, text, cx, y - (plaque.length > 1 ? 23 : 18) + i * 8,
        { align: 'center', color: '#ffe1a2', shadow: null });
    // Tiny stitched names with different hands, not invented identities.
    for (let i = 0; i < 8; i++) {
      const x = cx - 24 + i * 7, top = y - 5 + i % 3;
      px(i % 2 ? '#d5a384' : '#e9ba92', x, top, 2 + (i * 3) % 4, 1);
      px('#bb887c', x + 1, top + 2, 2 + (i * 5) % 3, 1);
    }
  } else if (lit) drawText(c, 'МЫ ОСТАЛИСЬ', cx, y - 13, { align: 'center', color: '#ffe1a2', shadow: null });
  else {
    px('#9c6471', cx - 11, y - 8, 23, 1);
    if (plaque && partial > 0) {
      const width = Math.round(54 * partial);
      px('#b17b71', cx - 27, y - 9, width, 1);
      px('#dcb095', cx - 28 + width, y - 10, 2, 3);
    }
  }
}

function renderWitnessGate(p: Play, px: Px, cx: number, y: number): void {
  for (const [dx, key] of [[-11, 'edict'], [11, 'cloth']] as const) {
    const lit = !!p.save.flags[PANELS[key].flag], x = cx + dx;
    px('#3b2c36', x - 9, y - 8, 18, 14);
    px(lit ? '#ce9a61' : '#75615d', x - 7, y - 6, 14, 10);
    px('#624854', x - 5, y - 5, 10, 7);
    const ink = lit ? '#fddd99' : '#a17e71';
    if (key === 'edict') {
      px(ink, x - 4, y - 4, 8, 1);
      px(ink, x - 4, y - 2, 8, 1);
      px(ink, x + 1, y, 3, 2);
    } else {
      px(ink, x - 4, y - 4, 8, 1);
      for (let j = -3; j <= 3; j += 2) px(ink, x + j, y - 2, 1, 4);
    }
  }
}
