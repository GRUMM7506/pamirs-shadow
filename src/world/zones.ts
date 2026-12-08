/** Зоны мира: палитры, материалы, фоны, музыка, фишки. */

export type ZoneId = 'city' | 'varzob' | 'lake' | 'ruins' | 'caves' | 'pamir' | 'hisor' | 'tugai' | 'asht' | 'under';

export interface ZoneDef {
  id: ZoneId;
  name: string;
  /** Короткая подпись при входе. */
  sub: string;
  /** Палитра тайлов: тени → свет. */
  rock: [string, string, string, string, string];
  /** Цвет верхней кромки (трава/снег/неон) и её тень. */
  top: [string, string, string];
  material: 'brick' | 'rock' | 'sandstone' | 'crystal' | 'granite' | 'adobe' | 'pebble';
  /** Цвета неба сверху вниз. */
  sky: [string, string, string];
  /** Цвета слоёв гор (дальний → ближний). */
  hills: string[];
  fog: string;
  /** Темнота по умолчанию 0..1. */
  dark: number;
  darkTint: string;
  accent: string;
  accent2: string;
  water: string;
  music: string;
  weather: 'rain' | 'mist' | 'none' | 'embers' | 'snow' | 'dust' | 'fireflies' | 'petals';
  /** Цвет карты. */
  mapColor: string;
}

export const ZONES: Record<ZoneId, ZoneDef> = {
  city: {
    id: 'city',
    name: 'Неоновый Душанбе',
    sub: 'Крыши спят. Вывески — нет.',
    rock: ['#120c22', '#1d1433', '#2a1e48', '#3a2a5e', '#4d3a78'],
    top: ['#3fe0d0', '#1f8f96', '#ff3d8b'],
    material: 'brick',
    sky: ['#07041a', '#1a0b3a', '#4a1450'],
    hills: ['#1a0f36', '#221344', '#2b1650'],
    fog: '#ff3d8b',
    dark: 0.25,
    darkTint: '#08031a',
    accent: '#3fe0d0',
    accent2: '#ff3d8b',
    water: '#2a6aa8',
    music: 'city',
    weather: 'rain',
    mapColor: '#ff3d8b',
  },
  varzob: {
    id: 'varzob',
    name: 'Ущелье Варзоб',
    sub: 'Река шумит громче мыслей.',
    rock: ['#17141a', '#2a2428', '#3e3438', '#58494a', '#75625c'],
    top: ['#6fae4a', '#3f7034', '#a8d56a'],
    material: 'rock',
    sky: ['#0d1626', '#1d3346', '#5a6e78'],
    hills: ['#1f2a36', '#2a3742', '#36444c'],
    fog: '#c8d8e0',
    dark: 0.15,
    darkTint: '#060a12',
    accent: '#a8d56a',
    accent2: '#f0e0b0',
    water: '#4aa0c8',
    music: 'varzob',
    weather: 'mist',
    mapColor: '#a8d56a',
  },
  lake: {
    id: 'lake',
    name: 'Озеро Искандеркуль',
    sub: 'Вода помнит всё. Даже тебя.',
    rock: ['#0c1a22', '#15303a', '#1f4652', '#2c6070', '#4a8a96'],
    top: ['#e8d9a8', '#b8a470', '#7fd8c8'],
    material: 'pebble',
    sky: ['#081626', '#123a52', '#3a8a9a'],
    hills: ['#16384a', '#1c4858', '#245866'],
    fog: '#9ae8e0',
    dark: 0.2,
    darkTint: '#03101a',
    accent: '#5ef0e0',
    accent2: '#ffe9a8',
    water: '#1fb5b0',
    music: 'lake',
    weather: 'fireflies',
    mapColor: '#5ef0e0',
  },
  ruins: {
    id: 'ruins',
    name: 'Руины Панджакента',
    sub: 'Здесь спорили боги и торговцы.',
    rock: ['#1e130c', '#3a2416', '#5a3a22', '#7e5632', '#a8784a'],
    top: ['#d8a85a', '#9a6a30', '#ffd27a'],
    material: 'sandstone',
    sky: ['#120a10', '#3a1a1a', '#8a4a2a'],
    hills: ['#2a1612', '#3a1e16', '#4a281a'],
    fog: '#ffb070',
    dark: 0.3,
    darkTint: '#0a0503',
    accent: '#ffcf5a',
    accent2: '#3fa8a0',
    water: '#3a7a8a',
    music: 'ruins',
    weather: 'dust',
    mapColor: '#ffcf5a',
  },
  caves: {
    id: 'caves',
    name: 'Пещеры Фанских гор',
    sub: 'Свет здесь дороже золота.',
    rock: ['#0a0816', '#17132e', '#28204c', '#3d3272', '#5a4a9e'],
    top: ['#7a5cff', '#4a36b0', '#c0a8ff'],
    material: 'crystal',
    sky: ['#020106', '#06040e', '#0e0a1a'],
    hills: ['#0a0816', '#0e0b1e', '#140f28'],
    fog: '#4a2aa0',
    dark: 0.8,
    darkTint: '#06041a',
    accent: '#a88cff',
    accent2: '#ff7a2a',
    water: '#2a3a8a',
    music: 'caves',
    weather: 'embers',
    mapColor: '#a88cff',
  },
  pamir: {
    id: 'pamir',
    name: 'Памирский тракт',
    sub: 'Воздух тонкий. Звёзды — рядом.',
    rock: ['#141a26', '#232c3e', '#364258', '#4e5c76', '#6e7e98'],
    top: ['#f0f6ff', '#b8c8e0', '#ffffff'],
    material: 'granite',
    sky: ['#04061a', '#101a40', '#3a4a80'],
    hills: ['#1a2448', '#24305a', '#30406e'],
    fog: '#d8e8ff',
    dark: 0.2,
    darkTint: '#02040e',
    accent: '#9ad8ff',
    accent2: '#ffd8a8',
    water: '#6ab0e0',
    music: 'pamir',
    weather: 'snow',
    mapColor: '#9ad8ff',
  },
  hisor: {
    id: 'hisor',
    name: 'Хисорская крепость',
    sub: 'Ворота открыты. Это плохой знак.',
    rock: ['#1a0a0c', '#2e1416', '#48201e', '#663028', '#8a4632'],
    top: ['#ff6a3a', '#a83a1e', '#ffb05a'],
    material: 'adobe',
    sky: ['#0a0208', '#2a0614', '#6a1420'],
    hills: ['#200610', '#2c0a14', '#380e18'],
    fog: '#ff4a3a',
    dark: 0.35,
    darkTint: '#080104',
    accent: '#ff8a4a',
    accent2: '#ffd06a',
    water: '#6a2a3a',
    music: 'hisor',
    weather: 'embers',
    mapColor: '#ff8a4a',
  },
  // необязательная зона: тугайный лес на юге, в низовьях Вахша
  tugai: {
    id: 'tugai',
    name: 'Тигровая балка',
    sub: 'Камыш шепчет. Не всё — ветер.',
    rock: ['#14110a', '#2a2414', '#40361e', '#5a4c2a', '#78663a'],
    top: ['#b8c85a', '#6a7a30', '#e8e08a'],
    material: 'rock',
    sky: ['#141a26', '#3a4a4a', '#c8a45a'],
    hills: ['#26301e', '#303a22', '#3a4426'],
    fog: '#e8d890',
    dark: 0.18,
    darkTint: '#0a0c06',
    accent: '#e8c85a',
    accent2: '#b8f060',
    water: '#5a9a6a',
    music: 'tugai',
    weather: 'fireflies',
    mapColor: '#c8d85a',
  },
  // тайная зона: предгорья Ашта на севере — урюк цветёт, соль блестит, отары пасутся
  asht: {
    id: 'asht',
    name: 'Ашт',
    sub: 'Соль, урюк и барашки. Чужих не ждали.',
    rock: ['#1c100c', '#3a2218', '#5c3826', '#805436', '#a8754c'],
    top: ['#d8d890', '#8a9448', '#fff6d8'],
    material: 'rock',
    sky: ['#2a4a7a', '#7aa8d0', '#f4d8b0'],
    hills: ['#6a4a3a', '#7a5a40', '#8a6a48'],
    fog: '#ffe8d0',
    dark: 0.06,
    darkTint: '#140a08',
    accent: '#ffb8cc',
    accent2: '#fff0d0',
    water: '#e89ab4',
    music: 'asht',
    weather: 'petals',
    mapColor: '#f4e8c8',
  },
  // Изнанка: то, что под картой. Мир без красок — пепел, тишина и один красный огонь. В песне её нет.
  under: {
    id: 'under',
    name: 'Изнанка',
    sub: 'Сюда не ведут дороги. Сюда проваливаются.',
    rock: ['#050506', '#0d0d11', '#17181e', '#24262e', '#363944'],
    top: ['#c9c9d4', '#63646f', '#e23a4b'],
    material: 'granite',
    sky: ['#020203', '#09090d', '#1a1216'],
    hills: ['#0c0c10', '#121217', '#18181e'],
    fog: '#8d8d9a',
    dark: 0.38,
    darkTint: '#020204',
    accent: '#e23a4b',
    accent2: '#e9e9f2',
    water: '#23232d',
    music: 'under',
    weather: 'snow',
    mapColor: '#8d8d9a',
  },
};

/** Зоны по порядку пути. Тайного Ашта здесь нет: его не показывают ни титульный экран, ни карты картографа. */
export const ZONE_ORDER: ZoneId[] = ['city', 'varzob', 'lake', 'ruins', 'caves', 'pamir', 'hisor', 'tugai'];
