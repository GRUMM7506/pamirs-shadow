/**
 * Облик жителей: всё, чего нет в коротком FaceDef из lore.ts, — сложение, одежда, вещи в руках,
 * фон портрета. Одна запись питает и фигурку в мире (npcsprites.ts), и портрет в диалоге (portraits.ts).
 */

export type Build = 'man' | 'old' | 'woman' | 'oldwoman' | 'kid' | 'stout' | 'thin' | 'spirit' | 'guard';
export type Garment =
  'chapan' | 'jacket' | 'dress' | 'overalls' | 'coat' | 'caftan' | 'armor' | 'puffer' | 'vest';
export type Prop =
  | 'none'
  | 'piala'
  | 'phone'
  | 'rod'
  | 'bread'
  | 'map'
  | 'coins'
  | 'lamp'
  | 'crook'
  | 'binoculars'
  | 'stick'
  | 'axe'
  | 'telescope'
  | 'spear'
  | 'abacus'
  | 'oar'
  | 'brush'
  | 'scale'
  | 'water';
export type Back = 'none' | 'thermobox' | 'tube' | 'rope' | 'pack' | 'bundle';
export type Backdrop =
  | 'tea'
  | 'city'
  | 'river'
  | 'spring'
  | 'lake'
  | 'grid'
  | 'arch'
  | 'cave'
  | 'peaks'
  | 'reeds'
  | 'meadow'
  | 'stars'
  | 'gate'
  | 'bazaar';

export interface Look {
  build: Build;
  garment: Garment;
  /** Полосы чапана, узор платья или светоотражающие ленты. */
  stripe?: string;
  /** Пояс-кушак. */
  sash?: string;
  pants?: string;
  boots?: string;
  prop: Prop;
  stance?: 'brace';
  back?: Back;
  helmet?: 'miner' | 'guard';
  brows?: 'thin' | 'thick' | 'bushy';
  /** Фартук — часть костюма, а не признак возраста. */
  apron?: boolean;
  /** Длинные волосы (видны из-под платка/за спиной). */
  hairLong?: boolean;
  earrings?: string;
  /** 0 — гладкое лицо, 1 — морщинки у глаз, 2 — глубокие морщины. */
  wrinkles?: number;
  blush?: boolean;
  goggles?: boolean;
  /** Капюшон: с меховой оторочкой или откинут на спину. */
  hood?: 'fur' | 'back';
  /** Шейный платок: тёплый акцент, видный на тёмном фоне. */
  scarf?: string;
  pencil?: boolean;
  /** Кепка козырьком назад. */
  capBack?: boolean;
  bg: Backdrop;
  face?: 'round' | 'long' | 'square' | 'soft';
  /** Куда смотрит, пока героя нет рядом. */
  dir?: 1 | -1;
  /** Чем занят между делом (подпись для читателя кода). */
  idle?: string;
}

export const LOOKS: Record<string, Look> = {
  river_end_ferryman:{build:'old',garment:'chapan',stripe:'#a7ab78',sash:'#b46c42',pants:'#4c4d46',boots:'#39312c',prop:'oar',brows:'bushy',wrinkles:2,face:'long',bg:'river',dir:1},
  // Nasiba is a city driver, not the generic male/chapan fallback.
  nasiba: {
    build: 'woman',
    garment: 'jacket',
    stripe: '#d8b385',
    scarf: '#b6c49a',
    pants: '#343746',
    boots: '#342b34',
    prop: 'none',
    hairLong: true,
    brows: 'thin',
    face: 'soft',
    earrings: '#e6b982',
    bg: 'city',
    dir: 1,
  },
  // Each story resident needs an explicit costume; never inherit the male fallback.
  gulchehra: {
    build: 'oldwoman', garment: 'dress', stripe: '#93a394', sash: '#7f505e',
    pants: '#49404a', boots: '#453631', prop: 'none', brows: 'thin',
    wrinkles: 2, face: 'round', bg: 'river', dir: 1,
  },
  arzu: {
    build: 'woman', garment: 'jacket', stripe: '#cfaa72', scarf: '#9d875c',
    pants: '#3e4b46', boots: '#48392f', prop: 'none', brows: 'thin',
    face: 'long', bg: 'reeds', dir: 1,
  },
  zarrina: {
    build: 'woman', garment: 'dress', stripe: '#4da795', sash: '#c6a779',
    pants: '#293544', boots: '#332b38', prop: 'none',
    brows: 'thin', face: 'soft', bg: 'bazaar', dir: -1,
  },
  halim: {
    build: 'old', garment: 'overalls', stripe: '#c4ab82',
    pants: '#4d4940', boots: '#41382e', prop: 'none',
    brows: 'bushy', wrinkles: 2, face: 'square', bg: 'river', dir: 1,
  },
  sitora: {
    build: 'oldwoman', garment: 'coat', stripe: '#b9a0af', sash: '#71627e',
    pants: '#34374d', boots: '#332f3d', prop: 'none',
    brows: 'thin', wrinkles: 2, face: 'long', bg: 'lake', dir: -1,
  },
  sharif: { build: 'old', garment: 'vest', stripe: '#e7b879', sash: '#95613f', scarf: '#713e3b', prop: 'phone', wrinkles: 2, brows: 'bushy', bg: 'cave', face: 'square' },
  hisor_final_keeper: {
    build: 'guard', garment: 'coat', stripe: '#bf9e78', sash: '#805144', scarf: '#765168',
    pants: '#383044', boots: '#30242b', prop: 'none', stance: 'brace',
    brows: 'thick', wrinkles: 2, bg: 'gate', face: 'square',
  },
  darya: { build: 'woman', garment: 'dress', prop: 'none', sash: '#db9979', stripe: '#a36371', bg: 'arch', face: 'soft' },
  panjakent_keeper: { build: 'old', garment: 'chapan', prop: 'stick', sash: '#b77b51', stripe: '#896641', bg: 'arch', wrinkles: 2 },
  hero: { build: 'man', garment: 'jacket', prop: 'none', bg: 'city', face: 'soft', blush: false },
  rafik: {
    build: 'man',
    garment: 'jacket',
    stripe: '#ffd46b',
    pants: '#2a2a40',
    boots: '#e8e3f0',
    prop: 'phone',
    back: 'thermobox',
    scarf: '#ffc84a',
    capBack: true,
    brows: 'thick',
    bg: 'city',
    face: 'soft',
    dir: 1,
    idle: 'трясёт телефон: навигатор опять врёт',
  },
  bobo: {
    build: 'old',
    garment: 'chapan',
    stripe: '#4a8a5a',
    sash: '#e8d8b0',
    pants: '#2a2234',
    boots: '#3a2418',
    prop: 'piala',
    brows: 'bushy',
    wrinkles: 2,
    bg: 'tea',
    face: 'long',
    dir: -1,
    idle: 'потягивает чай из пиалы',
  },
  baliqchi: {
    build: 'man',
    garment: 'vest',
    stripe: '#c8a05a',
    pants: '#3a3a2a',
    boots: '#2a3a30',
    prop: 'rod',
    brows: 'thick',
    wrinkles: 1,
    bg: 'river',
    face: 'square',
    dir: -1,
    idle: 'подёргивает удочку',
  },
  seda: {
    build: 'woman', garment: 'jacket', stripe: '#c0a5ca', pants: '#443956',
    boots: '#2f283d', prop: 'none', pencil: true, bg: 'grid', face: 'square', dir: 1,
  },
  signmaker: {
    build: 'man', garment: 'vest', stripe: '#b89466', pants: '#423848',
    boots: '#312831', prop: 'none', pencil: true, bg: 'city', face: 'square', dir: 1,
  },
  zebo: {
    build: 'woman', garment: 'vest', stripe: '#b98267', sash: '#caa077',
    pants: '#39454e', boots: '#292d39', prop: 'none', back: 'rope',
    earrings: '#d5ab73', hairLong: true, bg: 'lake', face: 'long', dir: 1,
  },
  chashma: {
    build: 'spirit',
    garment: 'dress',
    stripe: '#c8f0ff',
    prop: 'water',
    hairLong: true,
    brows: 'thin',
    blush: true,
    bg: 'spring',
    face: 'soft',
    dir: 1,
    idle: 'пересыпает воду из ладони в ладонь',
  },
  kampir: {
    build: 'oldwoman',
    garment: 'dress',
    apron: true,
    stripe: '#ffd46b',
    pants: '#3a1a3a',
    boots: '#2a1a14',
    prop: 'bread',
    brows: 'thin',
    wrinkles: 2,
    blush: true,
    earrings: '#ffd46b',
    bg: 'lake',
    face: 'round',
    dir: 1,
    idle: 'держит горячую лепёшку и дует на пальцы',
  },
  bolo: {
    build: 'woman',
    garment: 'coat',
    stripe: '#c8a0ff',
    pants: '#2a2440',
    boots: '#3a2418',
    prop: 'map',
    back: 'tube',
    brows: 'thin',
    pencil: true,
    earrings: '#ffd46b',
    bg: 'grid',
    face: 'long',
    dir: -1,
    idle: 'сверяет карту и что-то дописывает',
  },
  sogdian: {
    build: 'man',
    garment: 'caftan',
    stripe: '#ffd46b',
    sash: '#3a2a1a',
    pants: '#5a2a14',
    boots: '#3a1a0a',
    prop: 'coins',
    brows: 'thick',
    earrings: '#ffd46b',
    bg: 'arch',
    face: 'long',
    dir: 1,
    idle: 'пересчитывает древние монеты',
  },
  spelunker: {
    build: 'man',
    garment: 'overalls',
    stripe: '#e8e8d0',
    pants: '#c8602a',
    boots: '#3a2a20',
    prop: 'lamp',
    back: 'rope',
    helmet: 'miner',
    brows: 'thick',
    bg: 'cave',
    face: 'square',
    dir: 1,
    idle: 'стучит по фонарю: тот мигает',
  },
  chopon: {
    build: 'thin',
    garment: 'coat',
    stripe: '#c8a070',
    sash: '#8a3a2a',
    pants: '#3a3020',
    boots: '#2a1a10',
    prop: 'crook',
    hood: 'fur',
    brows: 'thick',
    wrinkles: 1,
    bg: 'peaks',
    face: 'long',
    dir: -1,
    idle: 'опирается на посох и смотрит вдаль',
  },
  safar: {
    build: 'man',
    garment: 'jacket',
    stripe: '#c8a05a',
    pants: '#3a4024',
    boots: '#2a2014',
    prop: 'binoculars',
    scarf: '#e8743a',
    brows: 'thick',
    wrinkles: 1,
    bg: 'reeds',
    face: 'square',
    dir: 1,
    idle: 'смотрит в бинокль на тугай',
  },
  umed: {
    build: 'kid',
    garment: 'vest',
    stripe: '#e8c85a',
    pants: '#3a3a5a',
    boots: '#5a3a24',
    prop: 'stick',
    brows: 'thin',
    blush: true,
    bg: 'meadow',
    face: 'round',
    dir: 1,
    idle: 'подбрасывает палку и ловит',
  },
  asht_wheel_shearer: {
    build: 'man', garment: 'vest', stripe: '#c2a17d', sash: '#8c6651',
    pants: '#4e4940', boots: '#5b4030', prop: 'none', apron: true,
    brows: 'thick', wrinkles: 1, face: 'square', bg: 'meadow', dir: -1,
  },
  khurshed: {
    build: 'stout',
    garment: 'chapan',
    stripe: '#e8c85a',
    prop: 'piala',
    brows: 'bushy',
    wrinkles: 1,
    blush: true,
    bg: 'meadow',
    face: 'round',
  },
  alpinist: {
    build: 'woman',
    garment: 'puffer',
    stripe: '#ffd0d8',
    pants: '#2a2a3a',
    boots: '#4a3a3a',
    prop: 'axe',
    back: 'pack',
    goggles: true,
    brows: 'thin',
    blush: true,
    bg: 'peaks',
    face: 'soft',
    dir: -1,
    idle: 'проверяет ледоруб и узлы',
  },
  astronom: {
    build: 'old',
    garment: 'coat',
    stripe: '#9a9aff',
    pants: '#1a1a3a',
    boots: '#2a1a14',
    prop: 'telescope',
    brows: 'bushy',
    wrinkles: 2,
    bg: 'stars',
    face: 'long',
    dir: 1,
    idle: 'наводит подзорную трубу на небо',
  },
  guard: {
    build: 'guard',
    garment: 'armor',
    stripe: '#c8a040',
    sash: '#8a2a2a',
    pants: '#2a2a3a',
    boots: '#3a2a1a',
    prop: 'spear',
    helmet: 'guard',
    brows: 'thick',
    wrinkles: 2,
    bg: 'gate',
    face: 'square',
    dir: 1,
    idle: 'стоит навытяжку; иногда зевает',
  },
  merchant: {
    build: 'stout',
    garment: 'chapan',
    stripe: '#ffd46b',
    sash: '#2a3d8a',
    pants: '#2a2234',
    boots: '#3a2418',
    prop: 'abacus',
    brows: 'thick',
    wrinkles: 1,
    blush: true,
    bg: 'bazaar',
    face: 'round',
    dir: 1,
    idle: 'щёлкает счётами и протирает товар',
  },
  m_lake: {
    build: 'woman',
    garment: 'vest',
    stripe: '#ffd46b',
    pants: '#1a3a4a',
    boots: '#2a1a14',
    prop: 'oar',
    brows: 'thin',
    blush: true,
    earrings: '#ffd46b',
    bg: 'lake',
    face: 'soft',
    dir: 1,
    idle: 'опирается на весло',
  },
  m_ruins: {
    build: 'man',
    garment: 'coat',
    stripe: '#e0c898',
    pants: '#4a3a2a',
    boots: '#2a1a10',
    prop: 'brush',
    hood: 'back',
    brows: 'bushy',
    wrinkles: 1,
    bg: 'arch',
    face: 'square',
    dir: 1,
    idle: 'смахивает кисточкой пыль с черепка',
  },
  m_pamir: {
    build: 'woman',
    garment: 'coat',
    stripe: '#ff7a5a',
    sash: '#ffd46b',
    pants: '#2a1a3a',
    boots: '#4a2a1a',
    prop: 'scale',
    brows: 'thick',
    blush: true,
    earrings: '#ffd46b',
    bg: 'peaks',
    face: 'soft',
    dir: 1,
    idle: 'взвешивает гранаты на ручных весах',
  },
};

export function lookOf(id: string): Look {
  if (id === 'hisor_bobo') return { ...LOOKS.bobo!, prop: 'none', stance: 'brace', bg: 'gate' };
  return LOOKS[id] ?? { build: 'man', garment: 'chapan', prop: 'none', bg: 'city' };
}
