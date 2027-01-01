/** Амулеты: пассивные эффекты, ограниченные слоты, продаются торговцем. */
import type { Play } from './play';
import {expedition,atlas} from '../world/expedition-mode';
import type {SaveData} from './save';

export interface AmuletDef {
  id: string;
  name: string;
  desc: string;
  cost: number;
  slots: number;
  color: string;
}

export const AMULETS: AmuletDef[] = [
  { id: 'blade', name: 'Клинок Зарафшана', desc: 'Удар сильнее на 1.', cost: 120, slots: 2, color: '#ff7a5a' },
  { id: 'quick', name: 'Перо удода', desc: 'Бьёшь чаще.', cost: 90, slots: 1, color: '#ffd46b' },
  { id: 'long', name: 'Длинный рукав', desc: 'Удар достаёт дальше.', cost: 70, slots: 1, color: '#c8a0ff' },
  { id: 'moth', name: 'Мотылёк', desc: 'Удары дают больше света.', cost: 60, slots: 1, color: '#fff3c4' },
  { id: 'lens', name: 'Хрустальная линза', desc: 'Луч стоит дешевле.', cost: 80, slots: 1, color: '#9ae8ff' },
  { id: 'wick', name: 'Вечный фитиль', desc: 'Свет ярче и дольше.', cost: 100, slots: 2, color: '#ffb05a' },
  { id: 'shell', name: 'Раковина озера', desc: 'Иногда урон проходит мимо.', cost: 110, slots: 2, color: '#5ef0e0' },
  { id: 'magnet', name: 'Магнит курьера', desc: 'Монеты летят к тебе сами, даже с шипов.', cost: 50, slots: 1, color: '#ff3d8b' },
  { id: 'anchor', name: 'Тяжёлые ботинки', desc: 'Ветер почти не сносит.', cost: 70, slots: 1, color: '#8aa0c8' },
  { id: 'pomegranate', name: 'Зерно граната', desc: '+1 сердце, пока надето.', cost: 150, slots: 2, color: '#ff2a4a' },
  { id: 'updash', name: 'Восходящий поток', desc: 'Вверх + рывок — рывок вверх. Один до приземления.', cost: 170, slots: 2, color: '#bff8ff' },
  { id: 'purse', name: 'Кошель чабана', desc: 'Враги роняют в полтора раза больше монет.', cost: 90, slots: 1, color: '#e8c060' },
  { id: 'bowl', name: 'Пиала Чашмы', desc: 'Вдох света лечит три сердца, но пить дольше.', cost: 220, slots: 3, color: '#8ae8d8' },
  { id: 'sense', name: 'Чуткий фитиль', desc: 'Рядом с тайником лампа искрит и звенит.', cost: 80, slots: 1, color: '#7dffb0' },
];

export const QUIET_WATER_ID='quiet_water';
export const QUIET_WATER:AmuletDef={id:QUIET_WATER_ID,name:'Тихая вода',desc:'Под водой воздух расходуется медленнее.',cost:0,slots:1,color:'#8edee6'};
export const WARM_CLAY_ID='warm_clay';
export const WARM_CLAY:AmuletDef={id:WARM_CLAY_ID,name:'Тёплая глина',desc:'Дольше свет. Не складывается с фитилём.',cost:0,slots:1,color:'#d9a577'};
export const COPPER_GLINT_ID='copper_glint';
export const COPPER_GLINT:AmuletDef={id:COPPER_GLINT_ID,name:'Медный отблеск',desc:'Видимые тайники рядом мерцают.',cost:0,slots:1,color:'#d49863'};
export const isExpeditionAmuletId=(id:string)=>id===QUIET_WATER_ID||id===WARM_CLAY_ID||id===COPPER_GLINT_ID;
const EXPEDITION_AMULETS=[...AMULETS,QUIET_WATER,WARM_CLAY,COPPER_GLINT];
export const expeditionAmuletMode=(p:Pick<Play,'rush'>)=>expedition&&!atlas&&!p.rush;
export const amuletCatalog=(extra=false):readonly AmuletDef[]=>extra?EXPEDITION_AMULETS:AMULETS;
export const ownedAmuletCount=(s:Pick<SaveData,'amulets'>,extra=false)=>amuletCatalog(extra).filter(a=>s.amulets.includes(a.id)).length;
export function amuletOn(p: Play, id: string): boolean {
  if(isExpeditionAmuletId(id))return expeditionAmuletMode(p)&&Array.isArray(p.save.amulets)&&p.save.amulets.includes(id)&&Array.isArray(p.save.equipped)&&p.save.equipped.includes(id);
  return p.save.equipped.includes(id);
}


export function usedSlots(equipped: readonly string[], extra=false): number {
  let n = 0;
  for (const id of equipped) n += amuletCatalog(extra).find((a) => a.id === id)?.slots ?? 0;
  return n;
}

/** Лавка: кто торгует и чем. У каждой свой товар — есть зачем дойти. */
export interface ShopDef {
  /** id персонажа-продавца в lore.NPCS (портрет и имя). */
  keeper: string;
  title: string;
  /** id амулетов и 'slot0' … 'slot3' (шнурки — ячейки). */
  stock: string[];
  greet: string[];
  sold: string;
  poor: string;
  thanks: string;
  /** Цвета прилавка: навес и ковёр. */
  awning: string;
  cloth: string;
}

export const SHOPS: Record<string, ShopDef> = {
  city: {
    keeper: 'merchant',
    title: 'Лавка Мирзо',
    stock: ['magnet', 'moth', 'long', 'quick', 'slot0'],
    greet: ['Заходи! Всё настоящее. Почти.', 'Скидок нет. Есть улыбка.', 'Это амулет. Он работает. Проверено на мне.', 'Чего нет у меня — ищи у озера, в руинах и на Памире. Родня.'],
    sold: 'Это уже твоё. Второе не продам — жадность.',
    poor: 'Монет маловато. Приходи, когда разбогатеешь.',
    thanks: 'Отличный выбор! Носи с гордостью. Надеть можно в чайхане.',
    awning: '#2a3d8a',
    cloth: '#a82a3a',
  },
  lake: {
    keeper: 'm_lake',
    title: 'Лодка Саодат',
    stock: ['shell', 'lens', 'purse', 'bowl', 'slot2'],
    greet: ['Товар сухой. Лодка — не очень.', 'Мирзо — мой брат. Цены у нас семейные: высокие.', 'Бери раковину. Озеро своих не бьёт.', 'Пиала из родника Чашмы. Пьёшь долго — зато до дна.'],
    sold: 'Уже твоё. Я считаю хорошо.',
    poor: 'Не хватает. Рыба в долг не клюёт.',
    thanks: 'Носи. Надеть — у любого самовара.',
    awning: '#1e7f8e',
    cloth: '#2a6a5a',
  },
  ruins: {
    keeper: 'm_ruins',
    title: 'Находки Вагиза',
    stock: ['blade', 'wick', 'sense', 'slot1'],
    greet: ['Тсс. Это не раскопки. Это уборка.', 'Всему по тысяче лет. Гарантии нет.', 'Фитиль чует пустоту за стеной. Я с ним полгорода обошёл.'],
    sold: 'Второго такого нет. Я копал.',
    poor: 'За столько я даже лопату не подниму.',
    thanks: 'Никому не говори, где взял. Надеть — у самовара.',
    awning: '#6a5a40',
    cloth: '#8a6a3a',
  },
  pamir: {
    keeper: 'm_pamir',
    title: 'Караван Гулбек',
    stock: ['updash', 'pomegranate', 'anchor', 'slot3'],
    greet: ['Яки дошли. Значит, и товар дошёл.', 'Наверху ветер сам поднимает. Я его в амулет зашила.', 'Гранат с того берега Пянджа. Одно зерно — одно сердце.'],
    sold: 'У тебя уже есть. Як запомнил.',
    poor: 'Мало. На Памире всё дорого, даже воздух.',
    thanks: 'Лети. Надеть — у самовара.',
    awning: '#a82a3a',
    cloth: '#3a4a8a',
  },
};
