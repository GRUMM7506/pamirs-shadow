/**
 * Пиксельные иконки интерфейса: маркеры карты, вкладки журнала, пункты меню, сводки.
 * Каждая — сетка 9×9 с палитрой и тёмным контуром (итого 11×11), запекается один раз.
 */
import { spriteFromAscii, type Palette } from '../gfx/pixels';

const PAL: Palette = {
  g: '#ffd46b',
  G: '#b07a2a',
  w: '#fff3c4',
  t: '#3fe0d0',
  T: '#1a8a80',
  r: '#ff3d6b',
  R: '#8a1a3a',
  p: '#c8a0ff',
  P: '#6a4aa8',
  o: '#ffb05a',
  O: '#8a4a1a',
  b: '#e0c898',
  B: '#9a7a50',
  c: '#f4ecd8',
  d: '#8a7aa8',
  D: '#4a3e5a',
  l: '#9ae8ff',
  L: '#3a6a9a',
  n: '#7dffb0',
  N: '#2a8a5a',
  k: '#0b0614',
};

const ICONS = {
  // пиала с паром — чайхана
  tea: ['..t...t..', '...t.t...', '..t...t..', '.........', 'ggggggggg', '.gwgggGg.', '..ggggg..', '...GGG...', '..GGGGG..'],
  // рогатая маска — страж
  boss: ['r.......r', 'rr.....rr', '.rrrrrrr.', 'rrrrrrrrr', 'rkkrrrkkr', 'rrrrrrrrr', '.rr.r.rr.', '.rrrrrrr.', '..r.r.r..'],
  // мешочек монет — лавка
  shop: ['...ooo...', '....O....', '...ooo...', '..ooooo..', '.ooogooo.', '.oogwgoo.', '.ooogooo.', '.ooooooo.', '..ooooo..'],
  // свиток с росписью — фреска
  fresco: ['.bbbbbbb.', 'BbbbbbbbB', '.brbbtbb.', '.bbrbtbb.', '.bbbbtbb.', '.btbrbbb.', '.bbbbbbb.', 'BbbbbbbbB', '.bbbbbbb.'],
  // огонь святилища
  shrine: ['....w....', '...www...', '...wgw...', '..wgggw..', '..ggogg..', '.ggooogg.', '.gooroog.', '..goooG..', '...GGG...'],
  // вопрос картографа — тайник
  secret: ['..nnnnn..', '.nn...nn.', '.......nn', '.....nnn.', '....nn...', '....nn...', '.........', '....nn...', '....nn...'],
  // монеты-тень
  coins: ['..ppppp..', '.pPPPPPp.', '..ppppp..', '.pPPPPPp.', '..ppppp..', '.pPPPPPp.', '..ppppp..'],
  // монета
  coin: ['..ggggg..', '.gwwgggG.', 'gwggggggG', 'gwgGGGggG', 'ggggGgggG', 'gggGGGggG', 'ggggggggG', '.gggggGG.', '..GGGGG..'],
  // человек
  npc: ['...ccc...', '..ccccc..', '..cdcdc..', '..ccccc..', '...ccc...', '..ttttt..', '.ttttttt.', '.ttttttt.', '.ttttttt.'],
  people: ['.cc...cc.', 'cccc.cccc', 'cdcd.cdcd', 'cccc.cccc', '.cc...cc.', 'tttt.oooo', 'tttt.oooo', 'tttt.oooo', '.........'],
  heart: ['.rr...rr.', 'rrrr.rrrr', 'rwrrrrrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrR.', '..rrrrR..', '...rrR...', '....R....'],
  // светильник-чароғ
  lamp: ['....w....', '...wgw...', '....g....', '.........', 'GgggggggG', '.GgwgggG.', '..GGGGG..', '...GGG...', '..GGGGG..'],
  time: ['GGGGGGGGG', '.ccccccc.', '..cgggc..', '...cgc...', '....g....', '...cgc...', '..cgggc..', '.cgggggc.', 'GGGGGGGGG'],
  song: ['....ttttt', '....tTTTt', '....t...t', '....t...t', '....t..tt', '.ttt..ttt', 'tttt..ttt', 'tttt.....', '.tt......'],
  star: ['....g....', '....g....', '...ggg...', 'ggggwgggg', '.ggwwwgg.', '..ggggg..', '..gg.gg..', '.gg...gg.', '.g.....g.'],
  starOff: ['....D....', '....D....', '...D.D...', 'DDDD.DDDD', '.D.....D.', '..D...D..', '..D.D.D..', '.D.D.D.D.', '.DD...DD.'],
  amulet: ['...GGG...', '..G...G..', '..G...G..', '...G.G...', '....g....', '...ggg...', '..gtttg..', '..gtwtg..', '..gtttg..', '...ggg...'],
  // письмо — поручение
  quest: ['.........', 'bbbbbbbbb', 'bBbbbbbBb', 'bbBbbbBbb', 'bbbBrBbbb', 'bbbbrbbbb', 'bbbbbbbbb', 'BBBBBBBBB'],
  // щит — стражи в журнале
  guard: ['rrrrrrrrr', 'rggggrrrr', 'rgwgggrrr', 'rggggggRr', 'rggggggRr', '.rggggRr.', '.rrgggRr.', '..rrgRr..', '....r....'],
  // свиток итогов
  summary: ['.GGGGGGG.', 'GbbbbbbbG', '.bcccccb.', '.bbbbbbb.', '.bcccbbb.', '.bbbbbbb.', '.bcccccb.', 'GbbbbbbbG', '.GGGGGGG.'],
  book: ['.rrrrrrr.', 'rrwwwwwrR', 'rrwccccrR', 'rrwwwwwrR', 'rrwccccrR', 'rrwwwwwrR', 'rrrrrrrrR', 'rcccccccR', '.RRRRRRR.'],
  map: ['bbb...bbb', 'bBbbbbbBb', 'bbBbtbbbb', 'bbbBtbbbb', 'bbtbBbtbb', 'bbbbbBbbb', 'bbbrbbBbb', 'bbbbbbbBb', 'bbb...bbb'],
  gear: ['...ddd...', '.d.ddd.d.', '..ddddd..', 'dddDDDddd', 'dddDkDddd', 'dddDDDddd', '..ddddd..', '.d.ddd.d.', '...ddd...'],
  camera: ['.........', '..ddd....', 'ddddddddd', 'ddDDDddrd', 'ddDlLDddd', 'ddDLLDddd', 'ddDDDdddd', 'ddddddddd', '.........'],
  door: ['.GGGGGGG.', 'GOOOOOOOG', 'GOooooOOG', 'GOooooOOG', 'GOoooogOG', 'GOooooOOG', 'GOooooOOG', 'GOooooOOG', 'GGGGGGGGG'],
  play: ['.t.......', '.ttt.....', '.ttttt...', '.tttttt..', '.ttttttt.', '.tttttt..', '.ttttt...', '.ttt.....', '.t.......'],
  swords: ['c.......c', '.c.....c.', '..c...c..', '...c.c...', '....c....', '...c.c...', '.gc...cg.', '.g.....g.', 'g.......g'],
  trophy: ['ggggggggg', 'gwgggggGg', '.gwggggG.', '..gggggG.', '...gggG..', '....gG...', '....gG...', '..GgggG..', '..GGGGG..'],
  transfer: ['......t..', '......tt.', 'ttttttttt', '......tt.', '..p...t..', '.pp......', 'ppppppppp', '.pp......', '..p......'],
  install: ['....t....', '....t....', '....t....', '..ttttt..', '...ttt...', '....t....', '.........', 'd.......d', 'ddddddddd'],
  refresh: ['..ttttt..', '.t.....t.', 't.......t', 't.......t', 't.....ttt', 't......t.', '.t.......', '..ttttt..', '.........'],
  scroll: ['.ccccccc.', 'cdddddddc', '.cccccccd', '.cdddddcd', '.cccccccd', '.cdddddcd', '.cccccccd', 'cdddddddc', '.ccccccc.'],
  back: ['...d.....', '..dd.....', '.ddddddd.', 'dddddddd.', '.ddddddd.', '..dd...d.', '...d...d.', '.......d.', '.....ddd.'],
  // молния — способность
  bolt: ['.....ll..', '....ll...', '...ll....', '..llllll.', '....ll...', '...ll....', '..ll.....', '.ll......', '.l.......'],
  lock: ['..ddddd..', '.dd...dd.', '.d.....d.', '.d.....d.', 'ddddddddd', 'dddDkDddd', 'ddddkdddd', 'ddddkdddd', 'ddddddddd'],
  check: ['.........', '........t', '.......tt', '......tt.', 't....tt..', 'tt..tt...', '.tttt....', '..tt.....', '.........'],
  // ячейка амулета: пустая и занятая
  slotOn: ['..ggggg..', '.gwwgggG.', 'gwgggggGG', 'gggggggGG', 'gggggggGG', 'ggggggGGG', 'gGgggGGGG', '.GGGGGGG.', '..GGGGG..'],
  slotOff: ['..DDDDD..', '.D.....D.', 'D.......D', 'D.......D', 'D.......D', 'D.......D', 'D.......D', '.D.....D.', '..DDDDD..'],
  // овечка Ашта
  lamb: ['.........', '..ccccc..', '.ccccccc.', 'kcccccccc', 'kkcccccc.', '.ccccccc.', '..d...d..', '..d...d..', '.........'],
  // способности
  wave: ['.........', '.ll...ll.', 'l..l.l..l', '....l....', '.........', '.ll...ll.', 'l..l.l..l', '....l....', '.........'],
  wings: ['.........', 'w.......w', 'ww.....ww', 'www...www', 'wwwwcwwww', '.wwwcwww.', '..ww.ww..', '...w.w...', '.........'],
  ring: ['..ggggg..', '.gG...Gg.', 'gG.....Gg', 'g.......g', 'g.......g', 'gG.....Gg', '.gG...Gg.', '..ggggg..', '....l....'],
  blade: ['...ccc...', '....g....', '....c....', '....c....', '....c....', '....c....', '...ccc...', '..c.c.c..', '....c....'],
  hand: ['.c.c.c...', '.c.c.c.c.', '.c.c.c.c.', '.ccccccc.', 'cccccccc.', '.cccccc..', '..cccdc..', '..ccccc..', '.........'],
  flag: ['.r.......', '.rrrr....', '.rrrrrr..', '.rrrrrrrr', '.rrrrr...', '.rr......', '.d.......', '.d.......', 'ddd......'],
} satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof ICONS;

const cache = new Map<string, HTMLCanvasElement>();

/** Иконка 11×11 (9×9 + контур). Палитру можно подменить: так рисуется «погашенный» вариант. */
export function icon(name: IconName, over?: Palette): HTMLCanvasElement {
  const key = over ? name + JSON.stringify(over) : name;
  let c = cache.get(key);
  if (!c) {
    c = spriteFromAscii(ICONS[name], over ? { ...PAL, ...over } : PAL, '#0b0614').toCanvas();
    cache.set(key, c);
  }
  return c;
}

/** Нарисовать иконку центром в (cx, cy). */
export function drawIcon(ctx: CanvasRenderingContext2D, name: IconName, cx: number, cy: number, over?: Palette): void {
  const c = icon(name, over);
  ctx.drawImage(c, Math.round(cx - c.width / 2), Math.round(cy - c.height / 2));
}

/** Серая версия (не найдено / побеждено). */
export const DIM: Palette = (() => {
  const out: Palette = {};
  for (const k of Object.keys(PAL)) if (k !== 'k') out[k] = k === k.toUpperCase() ? '#2e2440' : '#5a4a70';
  return out;
})();
