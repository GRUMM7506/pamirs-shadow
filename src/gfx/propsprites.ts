/** Спрайты разбиваемых предметов и травы (ASCII-сетки с палитрой → атлас). */
import { getAtlas } from './atlas';
import { grid, spriteFromAscii, type Palette } from './pixels';

const OUT = '#0d0716';

function add(name: string, art: string, pal: Palette, outline: string | null = OUT): void {
  const p = spriteFromAscii(grid(art), pal, outline ?? undefined);
  getAtlas().add(name, p, Math.floor(p.w / 2), p.h, { flip: false });
}

export function buildPropSprites(): void {
  // глиняный кувшин
  add(
    'prop_jug',
    `
    ..rrrr..
    ..mMMm..
    ...mm...
    .mMMMMm.
    mMLMMMsm
    mMLMMMsm
    mMMMMMsm
    mMMMMssm
    .mMMssm.
    ..mmmm..
    `,
    { m: '#8a4a22', M: '#c8743a', L: '#e8a060', s: '#6a3418', r: '#a85a2a' },
  );
  // амфора с ручками
  add(
    'prop_amphora',
    `
    .rrrr.
    ..mm..
    h.mm.h
    hmMMmh
    .mLMm.
    mMLMMm
    mMLMsm
    mMMMsm
    mMMMsm
    .mMsm.
    .mMsm.
    ..mm..
    .mmmm.
    `,
    { m: '#9a6a3a', M: '#d8a868', L: '#f0d0a0', s: '#7a5028', r: '#b88448', h: '#9a6a3a' },
  );
  // тёмная урна крепости с золотым поясом
  add(
    'prop_urn',
    `
    .gggggg.
    ..dDDd..
    .dDDDDd.
    dDRDDDsd
    dgggggsd
    dDRDDDsd
    dDDDDssd
    .dDDssd.
    ..dssd..
    .dddddd.
    `,
    { d: '#2a0a12', D: '#7a1a24', R: '#c8343a', g: '#d8a84a', s: '#4a0e18' },
  );
  // ящик
  add(
    'prop_crate',
    `
    bbbbbbbbbb
    bLLLLLLLLb
    bLbMMMMbLb
    bLMbMMbMLb
    bLMMbbMMLb
    bLMbMMbMLb
    bLbMMMMbLb
    bLLLLLLLLb
    bbbbbbbbbb
    `,
    { b: '#5a3a1e', L: '#b88a52', M: '#8a5a32' },
  );
  // городской бак
  add(
    'prop_bin',
    `
    ..lll..
    lllllll
    .dDDDd.
    .dLDSd.
    .dLDSd.
    .dLDSd.
    .dLDSd.
    .dLDSd.
    .dDDSd.
    .ddddd.
    `,
    { l: '#8a8aa8', d: '#3a3a52', D: '#5a5a78', L: '#7a7a9a', S: '#46465e' },
  );
  // плетёная корзина
  add(
    'prop_basket',
    `
    .hhhhhhh.
    wWwWwWwWw
    WwWwWwWwW
    wWwWwWwWs
    .wWwWwWs.
    ..wwwww..
    `,
    { w: '#7a6232', W: '#b89a52', h: '#d8c07a', s: '#5a4822' },
  );
  // друза кристаллов
  add(
    'prop_crystal',
    `
    ....c....
    ...cWc.c.
    ...cLc.cc
    .c.cLccLc
    cLccLccLc
    cLccLcLLc
    cLLcLcLvc
    vLLvLvLvv
    .vvvvvvv.
    `,
    { c: '#b8a0ff', W: '#ffffff', L: '#d8c8ff', v: '#5a3a9e' },
  );
  // тур из камней со снежной шапкой
  add(
    'prop_cairn',
    `
    ...ww...
    ..sSSs..
    ...ss...
    ..sSSSs.
    .sSLSSs.
    ..ssss..
    .sSSSSs.
    sSLSSSSs
    sSSSSSds
    .ssssss.
    `,
    { s: '#4a5068', S: '#7a829a', L: '#aab4cc', d: '#5a6078', w: '#e8f0ff' },
  );
  // высокая трава: без обводки, чтобы срасталась с травой на кромке
  const tuft = `
    ..g....g..
    .g.g..g.G.
    .g.G.gG.g.
    G.gG.gG.g.
    G.gGgGG.gG
    GggGgGGgGG
    GGgGGGGgGG
    dGGdGGdGGd
  `;
  const stub = `
    .G.gG.G.g.
    dGGdGGdGGd
  `;
  const green: Palette = { g: '#8ac86a', G: '#5a9a4a', d: '#3a6a32' };
  const dry: Palette = { g: '#e8c88a', G: '#c8a05a', d: '#8a6a32' };
  add('prop_grass', tuft, green, null);
  add('prop_grass_cut', stub, green, null);
  add('prop_drygrass', tuft, dry, null);
  add('prop_drygrass_cut', stub, dry, null);
  // камыш с початками
  const reed: Palette = { b: '#8a5a32', g: '#6aa88a', G: '#4a8a7a', d: '#2a5a52' };
  add(
    'prop_reed',
    `
    ..b.....
    ..b..b..
    ..b..b..
    ..g..b.b
    .gg..g.b
    .g.g.g.b
    .g.g.g.g
    .g.gg.g.
    .G.gG.g.
    .G.GG.G.
    GG.GGGG.
    dGGdGGdG
    `,
    reed,
    null,
  );
  add(
    'prop_reed_cut',
    `
    .G.GG.G.
    dGGdGGdG
    `,
    reed,
    null,
  );
}
