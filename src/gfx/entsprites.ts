/** Спрайты сущностей (ASCII-сетки с палитрой → атлас). */
import { getAtlas } from './atlas';
import { grid, Pix, spriteFromAscii, type Palette } from './pixels';
import { buildEnemySprites } from './enemysprites';

const OUT = '#0d0716';

function add(name: string, rows: string[], pal: Palette, ax?: number, ay?: number, outline: string | null = OUT): void {
  const p = spriteFromAscii(rows, pal, outline ?? undefined);
  getAtlas().add(name, p, ax ?? Math.floor(p.w / 2), ay ?? p.h, { white: true });
}

export function buildEntitySprites(): void {
  const at = getAtlas();
  // монета (вращение — 4 кадра)
  // медный обод, золотое поле, чеканная звёздочка и блик; ребро при повороте светлеет
  const coinPal = { d: '#a8701a', y: '#f0c040', Y: '#fff0a0', W: '#ffffff', o: '#c07a18' };
  const coin = (name: string, rows: string): void => add(name, grid(rows.replace(/\|/g, '\n')), coinPal);
  coin('coin0', '.dddd.|dYYyyd|dYyoyd|dyoooy|dyyoyd|.dddd.');
  coin('coin1', '.dd.|dYyd|dYod|dooy|dyod|.dd.');
  coin('coin2', 'dd|Yd|Yd|yo|yd|dd');
  coin('coin3', 'W|Y|Y|y|y|d');
  at.anim('coin', ['coin0', 'coin1', 'coin2', 'coin3', 'coin2', 'coin1'], 5);
  // тилля — крупная монета на 5: шире, с гранатовым камешком в чекане
  const tillaPal = { ...coinPal, r: '#d82a4a', R: '#ff9ab0' };
  const tilla = (name: string, rows: string): void => add(name, grid(rows.replace(/\|/g, '\n')), tillaPal);
  tilla('tilla0', '..dddd..|.dYYyyd.|dYWyyyyd|dYyoRoyd|dyyrryod|dyyoooyd|.dyyyyd.|..dddd..');
  tilla('tilla1', '.dddd.|dYYyyd|dYoRod|dyrryd|dyoood|dyyyyd|dyyyyd|.dddd.');
  tilla('tilla2', '.dd.|dYyd|dYRd|dyrd|dyod|dyyd|dyyd|.dd.');
  tilla('tilla3', 'd|W|Y|Y|y|y|y|d');
  at.anim('tilla', ['tilla0', 'tilla1', 'tilla2', 'tilla3', 'tilla2', 'tilla1'], 5);

  // осколок сердца
  add(
    'heart_shard',
    grid(`
      ..rr.rr..
      .rWrrrrr.
      .rWrrrrr.
      .rrrrrrr.
      ..rrrrr..
      ...rrr...
      ....r....
    `),
    { r: '#ff2a5a', W: '#ffffff' },
  );
  // сосуд света
  add(
    'vessel',
    grid(`
      ...gg...
      ..gyyg..
      .gyWWyg.
      gyWWWWyg
      gyyWWyyg
      .gyyyyg.
      ..gggg..
    `),
    { g: '#a8741f', y: '#ffd46b', W: '#fff3c4' },
  );
  // крюк-точка (светящееся кольцо): двойной обод, светлый сверху-слева
  add(
    'anchor',
    grid(`
      ...cccc...
      ..cWWWWc..
      .cW....Wc.
      cW..dd..Wc
      cW.d..d.Wc
      cW.d..d.wc
      cW..dd..wc
      .cW....wc.
      ..cwwwwc..
      ...cccc...
    `),
    { c: '#1f8f96', W: '#e0fff8', w: '#7af0e8', d: '#3fe0d0' },
    5,
    5,
  );
  // кристалл
  add(
    'crystal',
    grid(`
      ...v....
      ..vWv...
      ..vWv.v.
      .vWvv.Wv
      .vWvv.vv
      vWvvvvvv
      vvvvvvvv
      .dddddd.
    `),
    { v: '#a88cff', W: '#f0e8ff', d: '#3a2a6a' },
  );
  // тень с монетами (призрак героя)
  add(
    'shade',
    grid(`
      ...kkkk...
      ..kkkkkk..
      .kkWkkWkk.
      .kkkkkkkk.
      kkkkkkkkkk
      kkkkkkkkkk
      .kkkkkkkk.
      .k.kk.k.k.
    `),
    { k: '#1a0e2a', W: '#ffd46b' },
    undefined,
    undefined,
    '#7a5aa8',
  );
  // табличка с надписью
  add(
    'sign',
    grid(`
      bbbbbbbbbbbb
      bLLLLLLLLLLb
      bL.l.ll.l.Lb
      bL.ll.l.l.Lb
      bLLLLLLLLLLb
      bbbbbbbbbbbb
      .....dd.....
      .....dd.....
      .....dd.....
    `),
    { b: '#5a3a22', L: '#8a6a3a', l: '#c8a870', d: '#3a2416' },
  );
  // фреска (свиток лора на стене)
  add(
    'fresco',
    grid(`
      oooooooooooooo
      oRRRRRRRRRRRRo
      oRbbbRRRRgggRo
      oRbWbRyyRgWgRo
      oRbbbRyyRgggRo
      oRRRRRyyRRRRRo
      oRttttttttttRo
      oRRRRRRRRRRRRo
      oooooooooooooo
    `),
    { o: '#c8a040', R: '#8a2a2a', b: '#3fa8a0', W: '#ffffff', g: '#e8c060', y: '#ffd46b', t: '#f0e0b0' },
  );
  // святилище способности: золотое кольцо на резном постаменте с поясом
  add(
    'shrine',
    grid(`
      ...oooooo...
      ..oyyWWyyo..
      .oyy....yyo.
      .oW......yo.
      .oy......yo.
      .oyy....yyo.
      ..oyyyyyyo..
      ...oooooo...
      ....sSSs....
      ...sSddSs...
      ..sSSSSSSs..
      .gGgGgGgGgg.
      sSSSSSSSSSds
      ssssssssssss
    `),
    { o: '#a8741f', y: '#ffd46b', W: '#fff3c4', s: '#4a3a5a', S: '#8a7aa0', d: '#2a2038', g: '#a8741f', G: '#ffd46b' },
  );
  // огонёк-сфера способности
  add('orb', grid('..ww..|.wWWw.|wWWWWw|wWWWWw|.wWWw.|..ww..'.replace(/\|/g, '\n')), { w: '#ffd46b', W: '#ffffff' }, 3, 3, null);

  // луч света
  add('bolt0', grid('..yyyy..|.yWWWWyy|yWWWWWWy|.yWWWWyy|..yyyy..'.replace(/\|/g, '\n')), { y: '#ffb02a', W: '#fff3c4' }, 4, 3, null);
  add('bolt1', grid('...yyyy.|.yyWWWWy|yWWWWWWy|.yyWWWWy|...yyyy.'.replace(/\|/g, '\n')), { y: '#ffb02a', W: '#fff3c4' }, 4, 3, null);
  at.anim('bolt', ['bolt0', 'bolt1'], 3);

  // снаряд тени
  add('shot0', grid('.mm.|mMMm|mMMm|.mm.'.replace(/\|/g, '\n')), { m: '#ff3d8b', M: '#ffd0e8' }, 2, 2, '#2a0a1a');
  add('shot1', grid('.mm.|mMWm|mWMm|.mm.'.replace(/\|/g, '\n')), { m: '#ff3d8b', M: '#ffd0e8', W: '#ffffff' }, 2, 2, '#2a0a1a');
  at.anim('shot', ['shot0', 'shot1'], 4);
  add('rock', grid('.rrr.|rRrrr|rrrrd|rrrdd|.ddd.'.replace(/\|/g, '\n')), { r: '#75625c', R: '#a8948a', d: '#3e3438' });

  // механизм: светильник-замок (активируется светом) — бронзовый фонарь на подставке
  add(
    'lamp_off',
    grid(`
      ....hh....
      ...h..h...
      ..cccccc..
      .cCCCCCCc.
      ..gggggg..
      ..gkkkkg..
      ..gkddkg..
      ..gkddkg..
      ..gkkkkg..
      ..gggggg..
      .cCCCCCCc.
      ...cCCc...
      ....cc....
      ..cccccc..
    `),
    { h: '#6a5030', c: '#6a5030', C: '#9a7a4a', g: '#5a4a32', k: '#140e0a', d: '#2a1e14' },
  );
  add(
    'lamp_on',
    grid(`
      ....hh....
      ...h..h...
      ..cccccc..
      .cCCCCCCc.
      ..gggggg..
      ..gyyyyg..
      ..gyWWyg..
      ..gyWWyg..
      ..gyyyyg..
      ..gggggg..
      .cCCCCCCc.
      ...cCCc...
      ....cc....
      ..cccccc..
    `),
    { h: '#c8a040', c: '#a8741f', C: '#ffe08a', g: '#c8a040', y: '#ffb84a', W: '#ffffff' },
  );

  // чайхана: самовар
  add(
    'samovar',
    grid(`
      ....ss....
      ...sSSs...
      ....ss....
      ..gggggg..
      .gGGggggg.
      gGGgggggggb
      gGgggggggg.b
      gggggrggg..b
      .gggggggg.b.
      ..gggggg....
      ...g..g.....
      ..gggggg....
    `),
    { s: '#c8c0b0', S: '#ffffff', g: '#c8a040', G: '#fff0a0', r: '#ff6a2a', b: '#8a6a2a' },
  );
  buildEnemySprites();
  void Pix;
}
