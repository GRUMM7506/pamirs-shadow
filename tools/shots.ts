/** Скриншоты ключевых сцен в shots/: npm run shots [фильтр] */
import { mkdirSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { launch, newPage, startServer } from './browser';

type Dev = {
  tp(id: string, tx?: number, ty?: number): void;
  open(w: string): void;
  newGame(slot?: number): void;
  ghostDemo(): void;
  give(...a: string[]): void;
  skip(n: number): void;
  flag(k: string, v?: number): void;
};
const dev = (page: Page, fn: (d: Dev) => void): Promise<void> =>
  page.evaluate(`(${fn.toString()})(window.__dev)`) as Promise<void>;

interface Shot {
  name: string;
  query?: string;
  /** Телефон в ландшафте (844×390, тач) вместо окна 960×540. */
  phone?: boolean;
  /** Тач-экран своего размера (ширина, высота): кадр под пропорции экрана — телефон 20:9, планшет, портрет. */
  view?: [number, number];
  run: (page: Page) => Promise<void>;
  /** Крупный план стража: кадр в HD×4 и вырезка вокруг него (логические px по ширине). */
  zoom?: number;
  /** Крупный план: область кадра в логических пикселях (480×270), снимается в 4× (окно 1920×1080). */
  clip?: [number, number, number, number];
}

const wait = (page: Page, ms: number): Promise<void> => page.waitForTimeout(ms);
/** Нажимать по одной клавише за несколько кадров (иначе нажатия сливаются в одно). */
async function keys(page: Page, list: string[]): Promise<void> {
  for (const k of list) {
    await page.keyboard.press(k);
    await page.waitForTimeout(90);
  }
}

/** Пейзаж без надписей: дать комнате ожить и убрать баннер зоны и тосты. */
const scenic = async (p: Page): Promise<void> => {
  // Дважды: при телепорте герой может приземлиться на осколок сердца — вспышка и тост приходят не сразу
  const calm = `(() => { const p = __dev.play(); p.banner = null; p.toast = null; p.parts.clear(); })()`;
  await wait(p, 1200);
  await p.evaluate(calm);
  await wait(p, 900);
  await p.evaluate(calm);
  await wait(p, 80);
};

/** Кадр погоды на заданном времени: шаги симуляции без цикла, затем один рисунок. */
const weatherShot = async (p: Page, t: number): Promise<void> => {
  await wait(p, 900);
  await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.time = ${t} - 150; __dev.drive([['', 150]]); p.banner = null; p.toast = null; __game.render(1); })()`);
  await wait(p, 50);
};

/** Герой в заданной клетке комнаты, без баннера. */
const heroAt = async (p: Page, room: string, x: number, y: number): Promise<void> => {
  await wait(p, 600);
  await p.evaluate(`(() => { __dev.tp('${room}', ${x}, ${y}); const p = __dev.play(); p.banner = null; p.toast = null; })()`);
  await wait(p, 700);
};

/** Перевести стража во вторую / третью фазу или убить. */
const P2 = 'b.hp = Math.floor(b.maxHp * 0.5);';
const P3 = 'b.hp = Math.floor(b.maxHp * 0.2);';
const DIE = 'b.die(p);';

const SHOTS: Shot[] = [
  { name: 'fann_40_marks', query: 'room=k_trail_marks&ab=all&hd=1&assets=procedural&atmos=procedural', run: async (p) => heroAt(p, 'k_trail_marks', 19, 14) },
  { name: 'fann_40_fault', query: 'room=k_trail_fault&ab=all&hd=1&assets=procedural&atmos=procedural', run: async (p) => heroAt(p, 'k_trail_fault', 12, 14) },
  { name: 'fann_40_mirror', query: 'room=k_trail_mirror&ab=all&hd=1&assets=procedural&atmos=procedural', run: async (p) => heroAt(p, 'k_trail_mirror', 20, 14) },
  { name: 'fann_40_rope', query: 'room=k_trail_rope&ab=all&hd=1&assets=procedural&atmos=procedural', run: async (p) => heroAt(p, 'k_trail_rope', 4, 14) },
  { name: 'fann_40_ascent', query: 'room=k_fann_ascent&ab=all&hd=1&assets=procedural&atmos=procedural', run: async (p) => heroAt(p, 'k_fann_ascent', 26, 14) },
  { name: 'fann_40_gallery', query: 'room=k_fann_gallery&ab=all&hd=1&assets=procedural&atmos=procedural', run: async (p) => heroAt(p, 'k_fann_gallery', 28, 7) },
  { name: 'fann_40_echo', query: 'room=k_fann_echo&ab=all&hd=1&assets=procedural&atmos=procedural', run: async (p) => heroAt(p, 'k_fann_echo', 15, 14) },
  { name: 'fann_40_return', query: 'room=k_fann_return&ab=all&hd=1&assets=procedural&atmos=procedural', run: async (p) => heroAt(p, 'k_fann_return', 12, 14) },
  { name: 'price_mill_drive', query: 'room=v_mill_drive&ab=dash,pogo,wall&hd=1', run: async (p) => heroAt(p, 'v_mill_drive', 18, 14) },
  { name: 'price_mill_drying', query: 'room=v_mill_drying&ab=dash,pogo,wall&hd=1', run: async (p) => heroAt(p, 'v_mill_drying', 17, 10) },
  { name: 'price_mill_phone', query: 'room=v_mill_drying&ab=dash,pogo,wall&hd=1', phone: true, run: async (p) => { await touchOn(p); await heroAt(p, 'v_mill_drying', 17, 10); } },
  { name: 'price_mill_chute', query: 'room=v_mill_bag_chute&ab=dash,pogo,wall&hd=1', run: async (p) => heroAt(p, 'v_mill_bag_chute', 16, 6) },
  { name: 'price_mill_bread', query: 'room=v_mill_store&ab=dash,pogo,wall&hd=1', run: async (p) => { await dev(p, (d) => d.flag('q:mill_flour', 2)); await heroAt(p, 'v_mill_store', 5, 14); } },
  { name: 'price_song_echo', query: 'room=k_root&ab=light,double&hd=1', run: async (p) => { await dev(p, (d) => d.flag('boss:dark')); await heroAt(p, 'k_root', 48, 14); } },
  { name: '01_title', query: '', run: async (p) => wait(p, 1500) },
  {
    name: '02_title_menu',
    query: '',
    run: async (p) => (await wait(p, 600), await p.keyboard.press('Enter'), wait(p, 700)),
  },
  {
    name: '03_slots',
    query: '',
    run: async (p) => (
      await wait(p, 600),
      await p.keyboard.press('Enter'),
      await wait(p, 300),
      await p.keyboard.press('Enter'),
      wait(p, 500)
    ),
  },
  {
    name: '04_settings',
    query: '',
    run: async (p) => (
      await dev(p, (d) => d.open('title')),
      await wait(p, 600),
      await keys(p, ['ArrowDown', 'ArrowDown', 'Enter']),
      wait(p, 400)
    ),
  },
  { name: '05_roof', query: 'play=1', run: async (p) => wait(p, 1500) },
  { name: '06_market', query: 'room=c_market', run: async (p) => wait(p, 1200) },
  {
    name: '07_boss_intro',
    query: 'room=c_boss&ab=all',
    run: async (p) => (await dev(p, (d) => d.tp('c_boss', 20, 14)), wait(p, 1400)),
  },
  {
    name: '08_boss_fight',
    query: 'room=c_boss&ab=all',
    run: async (p) => (await dev(p, (d) => d.tp('c_boss', 20, 14)), wait(p, 5000)),
  },
  {
    name: '09_boss_bridge',
    query: 'room=v_bridge&ab=all',
    run: async (p) => (await dev(p, (d) => d.tp('v_bridge', 30, 8)), wait(p, 5000)),
  },
  {
    name: '10_boss_bronze',
    query: 'room=r_boss&ab=all',
    run: async (p) => (await dev(p, (d) => d.tp('r_boss', 30, 14)), wait(p, 5000)),
  },
  {
    name: '11_boss_leopard',
    query: 'room=p_peak&ab=all',
    run: async (p) => (await dev(p, (d) => d.tp('p_peak', 30, 14)), wait(p, 5000)),
  },
  {
    name: '12_boss_shadow',
    query: 'room=h_throne&ab=all',
    run: async (p) => (await dev(p, (d) => d.tp('h_throne', 15, 14)), wait(p, 5000)),
  },
  {
    name: '13_dialog',
    query: 'room=c_teahouse',
    run: async (p) => (await dev(p, (d) => d.open('npc:bobo')), wait(p, 2500)),
  },
  {
    name: '14_shop',
    query: 'room=c_bazaar',
    run: async (p) => (await dev(p, (d) => d.open('shop')), wait(p, 600)),
  },
  {
    name: '15_fresco',
    query: 'room=r_frescoes',
    run: async (p) => (await dev(p, (d) => d.open('fresco:ruins_temple')), wait(p, 900)),
  },
  { name: '16_bazaar', query: 'room=c_bazaar', run: async (p) => wait(p, 1200) },
  {
    name: '17_pause',
    query: 'room=v_camp',
    run: async (p) => (await dev(p, (d) => d.open('pause')), wait(p, 600)),
  },
  {
    // карта наполовину разведанного мира: видны проходы, неразведанные выходы и нарисованные Зухрой зоны
    name: '18_map',
    query: 'room=v_camp&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { const p = __dev.play(); p.save.visited = __dev.rooms().filter((id) => /^(c_|v_|l_s|l_c|l_v|r_st|r_h)/.test(id) && !['c_sewer', 'v_eagle', 'c_tower'].includes(id));
        p.save.flags['map:lake'] = 1; p.save.flags['map:secrets'] = 1; __dev.open('map'); })()`);
      await wait(p, 600);
    },
  },
  {
    name: '19_ending',
    query: 'room=h_throne',
    run: async (p) => (
      await dev(p, (d) => d.open('ending:plain')),
      await wait(p, 300),
      await dev(p, (d) => d.skip(400)),
      wait(p, 300)
    ),
  },
  {
    name: '20_ending_true',
    query: 'room=h_throne',
    run: async (p) => (
      await dev(p, (d) => d.open('ending:true')),
      await wait(p, 300),
      await dev(p, (d) => d.skip(1300)),
      wait(p, 300)
    ),
  },
  {
    name: '22_touch',
    query: 'room=v_foot',
    run: async (p) => {
      await p.evaluate(() => {
        const w = window as unknown as {
          __touch: { active: boolean };
          __game: { input: { device: string } };
        };
        w.__touch.active = true;
        w.__game.input.device = 'touch';
      });
      await wait(p, 800);
    },
  },
  {
    name: '23_minimap_timer',
    query: 'room=l_village&ab=all',
    run: async (p) => (
      await p.evaluate(
        () =>
          ((
            window as unknown as { __game: { settings: { speedrunTimer: boolean } } }
          ).__game.settings.speedrunTimer = true),
      ),
      wait(p, 1500)
    ),
  },
  {
    name: '24_journal',
    query: 'room=v_camp',
    run: async (p) => (
      await dev(p, (d) => {
        d.flag('talk:b1');
        d.flag('talk:f1');
      }),
      await dev(p, (d) => d.open('pause')),
      await wait(p, 300),
      await keys(p, ['ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowRight', 'ArrowRight']),
      wait(p, 400)
    ),
  },
  {
    name: '25_gear',
    query: 'room=v_camp&ab=dash,pogo,wall',
    run: async (p) => (
      await dev(p, (d) => d.open('pause')),
      await wait(p, 300),
      await keys(p, ['ArrowDown', 'ArrowDown', 'Enter']),
      wait(p, 400)
    ),
  },
  {
    name: '26_photo',
    query: 'room=l_village',
    run: async (p) => (
      await wait(p, 900),
      await dev(p, (d) => d.open('photo:4')),
      await wait(p, 300),
      await p.keyboard.down('ArrowRight'),
      await wait(p, 600),
      await p.keyboard.up('ArrowRight'),
      wait(p, 200)
    ),
  },
  {
    name: '27_photo_bw',
    query: 'room=r_frescoes',
    run: async (p) => (await wait(p, 900), await dev(p, (d) => d.open('photo:3')), wait(p, 300)),
  },
  {
    name: '28_ghost',
    query: 'room=v_camp',
    run: async (p) => (await wait(p, 900), await dev(p, (d) => d.ghostDemo()), wait(p, 900)),
  },
  {
    name: '29_hint_dash',
    query: 'room=c_shrine&ab=dash',
    run: async (p) => (await dev(p, (d) => d.tp('c_shrine', 9, 14)), wait(p, 900)),
  },
  {
    name: '30_boss_giant',
    query: 'room=h_throne&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); __dev.tp('h_throne', 15, 14); const p = __dev.play(); p.banner = null; p.save.maxHp = 13; p.hp = 9;
        const st = (n) => __dev.drive([['', n]]); st(200); const b = p.bossActive; b.hp = Math.floor(b.maxHp * 0.3); st(200); b.rise = 1; b.handT = 0; st(48); __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    name: '31_victory',
    query: 'room=p_peak&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); __dev.tp('p_peak', 30, 14); const p = __dev.play(); p.banner = null;
        __dev.drive([['', 250]]); p.bossActive.die(p); __dev.drive([['', 380]]); __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    name: '32_focus',
    query: 'room=v_camp',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.hp = 2; p.light = 3; p.save.flags['hint:heal'] = 1;
        __dev.tp('v_camp', 20, 14); __dev.drive([['', 30], ['heal', 40]]); __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  // 2.0: ландшафты и приёмы
  { name: '33_varzob', query: 'room=v_falls&ab=all', run: scenic },
  { name: '34_ruins', query: 'room=r_hall1&ab=all', run: scenic },
  { name: '35_caves', query: 'room=k_chasm&ab=all', run: scenic },
  { name: '36_pamir', query: 'room=p_road&ab=all', run: scenic },
  { name: '37_lake', query: 'room=l_village&ab=all', run: scenic },
  {
    name: '38_charge',
    query: 'room=v_camp&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.toast = null;
        __dev.tp('v_camp', 20, 14); __dev.drive([['', 30], ['attack', 52]]); p.toast = null; __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    name: '39_heavy',
    query: 'room=v_camp&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.toast = null;
        __dev.tp('v_camp', 20, 14); __dev.drive([['', 30], ['attack', 52], ['', 3]]); p.toast = null; __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    name: '40_thrust',
    query: 'room=v_camp&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.toast = null;
        __dev.tp('v_camp', 18, 14); __dev.drive([['', 30], ['right+dash', 2], ['right+attack', 4]]); p.toast = null; __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    name: '41_signpost',
    query: 'room=c_market&tx=9&ty=14',
    run: scenic,
  },
  {
    name: '42_secret',
    query: 'room=c_tower&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null;
        __dev.tp('c_tower', 14, 14); __dev.drive([['right', 12], ['attack', 3], ['', 12], ['right', 26]]); __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    name: '43_wallclimb',
    query: 'room=r_deep&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.toast = null;
        p.save.collected.push('wall:r_deep:7,13'); __dev.tp('r_deep', 4, 14);
        __dev.drive([['left', 6], ['left+jump', 12], ['left', 6], ['left+jump', 10], ['left', 8]]); p.toast = null; __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    // у ворот Хисора: Сафар дошёл, Рафик принёс чай, страж ждал триста лет
    name: '44_gate',
    query: 'room=c_roof&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { const p = __dev.play(); for (const b of ['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard']) { p.save.flags['boss:' + b] = 1; p.save.bosses.push(b); }
        __dev.tp('h_gate', 13, 14); p.banner = null; p.toast = null; })()`);
      await wait(p, 900);
      await p.evaluate(`(() => { const p = __dev.play(); p.banner = null; p.toast = null; p.parts.clear(); })()`);
      await wait(p, 80);
    },
  },
  {
    // брод: река лежит в русле, герой идёт по дну, течение несёт штрихи
    name: '45_ford',
    query: 'room=v_river&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.toast = null;
        __dev.tp('v_river', 17, 14); __dev.drive([['right', 60]]); p.toast = null; __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    // горячий ключ лечит
    name: '46_spring',
    query: 'room=v_spring&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.toast = null; p.hp = 2;
        __dev.tp('v_spring', 5, 14); __dev.drive([['right', 20], ['right+jump', 16], ['right', 30], ['', 70]]); __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    // три кольца над пропастью: цепочка проходится одной кнопкой, следующая точка подсвечена
    name: '47_hooks',
    query: 'room=p_bridge&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.toast = null;
        __dev.tp('p_bridge', 2, 14); __dev.drive([['', 30], ['right', 8], ['right+dash', 2], ['right', 26], ['right+dash', 2], ['right', 9]]); p.toast = null; __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    name: '48_shop_lake',
    query: 'room=l_village',
    run: async (p) => (await dev(p, (d) => d.open('shop:lake')), wait(p, 600)),
  },
  {
    name: '49_shop_pamir',
    query: 'room=p_kishlak',
    run: async (p) => (await dev(p, (d) => d.open('shop:pamir')), wait(p, 600)),
  },
  {
    // амулет «Восходящий поток»: вверх + рывок
    name: '50_updash',
    query: 'room=v_camp&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.toast = null; p.save.equipped.push('updash');
        __dev.tp('v_camp', 18, 14); __dev.drive([['', 30], ['up+dash', 2], ['up', 4]]); p.toast = null; __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    // печать: снаружи стена глуха — ход открывают с той стороны
    name: '51_seal',
    query: 'room=v_ledge&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.toast = null;
        __dev.tp('v_ledge', 25, 14); __dev.drive([['', 20], ['right', 20], ['right+attack', 2], ['', 8]]); __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    // тайный ход Памир → Варзоб пробит изнутри; на мини-карте — розовая перемычка
    name: '52_passage',
    query: 'room=p_camp&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.toast = null;
        __dev.tp('p_camp', 3, 14); __dev.drive([['', 30], ['left', 38], ['left+attack', 2], ['', 16], ['left', 22]]); p.banner = null; __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    // старый водовод под озером: тайная комната между озером и рекой
    name: '53_aqueduct',
    query: 'room=l_aqueduct&ab=all&tx=12&ty=7',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.toast = null;
        __dev.drive([['left+up', 50], ['left+jump', 14], ['left', 20], ['', 30]]); p.banner = null; __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    // тропа чайханщиков: быстрый путь между чайханами, где герой уже был
    name: '54_travel',
    query: 'room=v_camp&ab=all',
    run: async (p) => {
      await p.evaluate(
        `(() => { const p = __dev.play(); p.save.visited = __dev.rooms().filter((id) => /^(c_|v_|l_|r_st|r_h|p_c|p_r|p_k)/.test(id) && !['l_aqueduct'].includes(id)); __dev.open('travel'); })()`,
      );
      await wait(p, 600);
    },
  },
  // новые приёмы стражей (2.3): решётка, валуны, водоворот, взор, мотыльки, ледяной след, двойники и отпор
  attack('55_atk_grid', 'c_boss', 5, 74, 'b.phase = 2;'),
  attack('56_atk_boulders', 'v_bridge', 5, 74),
  attack('57_atk_swirl', 'l_deep', 4, 110),
  attack('58_atk_gaze', 'r_boss', 4, 72, 'b.phase = 2;'),
  attack('59_atk_moths', 'k_boss', 4, 90),
  attack('60_atk_ice', 'p_peak', 5, 58),
  attack('61_atk_twins', 'h_throne', 7, 84, 'b.phase = 2;'),
  attack('62_retort', 'v_bridge', 0, 20, 'b.retortT = 30;', 40),
  // Тигровая балка (2.3): новая зона и два стража вне песни
  {
    name: '63_tugai_edge',
    query: 'room=t_edge&ab=all',
    run: async (p) => (await dev(p, (d) => d.tp('t_edge', 4, 14)), wait(p, 1200)),
  },
  {
    name: '64_tugai_reeds',
    query: 'room=t_reeds&ab=all',
    run: async (p) => (await dev(p, (d) => d.tp('t_reeds', 14, 14)), wait(p, 1200)),
  },
  {
    name: '65_tugai_camp',
    query: 'room=t_camp&ab=all',
    run: async (p) => (await dev(p, (d) => d.tp('t_camp', 11, 14)), wait(p, 1200)),
  },
  {
    name: '66_tugai_grove',
    query: 'room=t_poplars&ab=all',
    run: async (p) => (await dev(p, (d) => d.tp('t_poplars', 28, 14)), wait(p, 1200)),
  },
  {
    name: '67_tugai_swamp',
    query: 'room=t_swamp&ab=all',
    run: async (p) => (await dev(p, (d) => d.tp('t_swamp', 4, 14)), wait(p, 1200)),
  },
  {
    name: '68_tugai_oxbow',
    query: 'room=t_oxbow&ab=all',
    run: async (p) => (await dev(p, (d) => d.tp('t_oxbow', 40, 10)), wait(p, 1200)),
  },
  duel('69_boss_boar', 't_den', 54, 14, 'left', 1, 46),
  duel('70_boss_boar_mud', 't_den', 54, 14, 'left', 2, 62),
  duel('71_boss_albasty', 't_heart', 3, 10, 'right', 2, 50),
  duel('72_boss_albasty_swoop', 't_heart', 3, 10, 'right', 1, 50),
  duel('73_boss_albasty_spikes', 't_heart', 3, 10, 'right', 4, 46),
  // Ашт (2.4): тайная зона, барашки и чабан Хуршед
  {
    name: '74_asht_trail',
    query: 'room=a_trail&ab=all',
    run: async (p) => (
      await p.evaluate("(() => { __dev.tp('a_trail', 23, 10); __dev.play().banner = null; })()"),
      wait(p, 1200)
    ),
  },
  {
    name: '75_asht_pasture',
    query: 'room=a_pasture&ab=all',
    run: async (p) => (
      await p.evaluate("(() => { __dev.tp('a_pasture', 40, 14); __dev.play().banner = null; })()"),
      wait(p, 1200)
    ),
  },
  {
    name: '76_asht_camp',
    query: 'room=a_camp&ab=all',
    run: async (p) => (
      await p.evaluate(
        "(() => { const s = __dev.play().save; for (const l of ['trail', 'pasture', 'orchard']) s.flags['lamb:' + l] = 1; __dev.tp('a_camp', 10, 14); __dev.play().banner = null; })()",
      ),
      wait(p, 1200)
    ),
  },
  {
    name: '77_asht_orchard',
    query: 'room=a_orchard&ab=all',
    run: async (p) => (
      await p.evaluate("(() => { __dev.tp('a_orchard', 34, 14); __dev.play().banner = null; })()"),
      wait(p, 1200)
    ),
  },
  {
    name: '78_asht_salt',
    query: 'room=a_salt&ab=all',
    run: async (p) => (
      await p.evaluate("(() => { __dev.tp('a_salt', 30, 11); __dev.play().banner = null; })()"),
      wait(p, 1200)
    ),
  },
  {
    name: '79_sheep_bounce',
    query: 'room=a_pasture&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); __dev.tp('a_pasture', 43, 14); const p = __dev.play(); p.banner = null;
        const sh = p.ents.filter((e) => e.sprung !== undefined).sort((a, b) => Math.abs(a.cx - p.player.cx) - Math.abs(b.cx - p.player.cx))[0];
        p.player.body.x = sh.cx - 5; p.player.body.y = sh.y - 60; p.player.body.vy = 2;
        __dev.drive([['', 34]]); __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  duel('80_boss_khurshed', 'a_fold', 54, 14, 'left', 2, 40),
  duel('boss_tigran_intro', 'x_stage', 4, 14, 'right', 0, 2),
  duel('boss_tigran_line', 'x_stage', 4, 14, 'right', 1, 96),
  duel('boss_tigran_rhyme', 'x_stage', 4, 14, 'right', 2, 60),
  duel('boss_tigran_dash', 'x_stage', 4, 14, 'right', 3, 24),
  duel('boss_tigran_dash_go', 'x_stage', 4, 14, 'right', 3, 40),
  duel('boss_tigran_slam', 'x_stage', 4, 14, 'right', 4, 22),
  duel('boss_tigran_slam_land', 'x_stage', 4, 14, 'right', 4, 40),
  duel('boss_tigran_rain', 'x_stage', 4, 14, 'right', 5, 58),
  duel('boss_tigran_ring', 'x_stage', 4, 14, 'right', 6, 60),
  duel('boss_tigran_spiral', 'x_stage', 4, 14, 'right', 7, 120),
  duel('boss_tigran_echo', 'x_stage', 4, 14, 'right', 8, 44),
  duel('boss_tigran_silence', 'x_stage', 4, 14, 'right', 9, 66),
  duel('boss_tigran_lag', 'x_stage', 4, 14, 'right', 10, 30),
  duel('boss_tigran_mines', 'x_stage', 4, 14, 'right', 11, 84),
  duel('boss_tigran_under', 'x_stage', 4, 14, 'right', 12, 58),
  duel('boss_tigran_pull', 'x_stage', 4, 14, 'right', 13, 60),
  duel('boss_tigran_fake', 'x_stage', 4, 14, 'right', 14, 100),
  duel('boss_tigran_fake_glitch', 'x_stage', 4, 14, 'right', 14, 160),
  duel('boss_tigran_rise', 'x_stage', 4, 14, 'right', 14, 190),
  ((d) => ({ ...d, name: 'boss_tigran_talk', run: async (p: Page) => (await d.run(p), await wait(p, 300), await p.evaluate("(() => { __dev.drive([['', 70]]); __game.render(1); })()"), wait(p, 50)) }))(duel('', 'x_stage', 4, 14, 'right', 14, 204)),
  ((d) => ({ ...d, name: 'boss_tigran_talk_hero', run: async (p: Page) => (await d.run(p), await wait(p, 300), await p.evaluate("(() => { __dev.drive([['', 90], ['jump', 1], ['', 2], ['jump', 1], ['', 90], ['jump', 1], ['', 2], ['jump', 1], ['', 60]]); __game.render(1); })()"), wait(p, 50)) }))(duel('', 'x_stage', 4, 14, 'right', 14, 204)),
  ((d) => ({ ...d, name: 'boss_tigran_overtime', run: async (p: Page) => (await d.run(p), await wait(p, 300), await p.evaluate("(() => { for (let i = 0; i < 400 && __dev.play().bossActive.state === 14; i++) __dev.drive([['jump', 1], ['', 1]]); __dev.play().bossActive.restT = 999; __dev.drive([['', 30]]); __game.render(1); })()"), wait(p, 50)) }))(duel('', 'x_stage', 4, 14, 'right', 14, 204)),
  duel('boss_tigran_dribble', 'x_stage', 4, 14, 'right', 15, 96),
  duel('boss_tigran_three', 'x_stage', 4, 14, 'right', 16, 84),
  duel('boss_tigran_three_land', 'x_stage', 4, 14, 'right', 16, 104),
  duel('boss_tigran_dunk', 'x_stage', 4, 14, 'right', 17, 20),
  duel('boss_tigran_dunk_land', 'x_stage', 4, 14, 'right', 17, 44),
  duel('boss_tigran_spin', 'x_stage', 4, 14, 'right', 18, 26),
  duel('boss_tigran_spin_go', 'x_stage', 4, 14, 'right', 18, 72),
  duel('boss_tigran_pass', 'x_stage', 4, 14, 'right', 19, 32),
  duel('boss_tigran_pass2', 'x_stage', 4, 14, 'right', 19, 70),
  duel('boss_tigran_halo', 'x_stage', 4, 14, 'right', 20, 60),
  { name: 'under_drop', query: 'room=x_drop&ab=all', run: async (p) => wait(p, 900) },
  { name: 'under_hall', query: 'room=x_hall&ab=all', run: async (p) => wait(p, 900) },
  { name: 'under_hall_tea', query: 'room=x_hall&ab=all', run: async (p) => (await dev(p, (d) => d.tp('x_hall', 50, 14)), wait(p, 900)) },
  { name: 'under_stage', query: 'room=x_stage&ab=all', run: async (p) => wait(p, 900) },
  duel('81_boss_khurshed_flop', 'a_fold', 54, 14, 'left', 1, 58),
  duel('82_boss_khurshed_flock', 'a_fold', 54, 14, 'left', 3, 150),
  duel('83_boss_khurshed_roll', 'a_fold', 54, 14, 'left', 4, 44),
  duel('84_boss_khurshed_toss', 'a_fold', 54, 14, 'left', 7, 52),
  {
    name: '85_khurshed_tea',
    query: 'room=a_fold&ab=all',
    run: async (p) => (
      await p.evaluate(
        "(() => { __dev.play().save.flags['boss:khurshed'] = 1; __dev.tp('a_fold', 30, 14); __dev.play().banner = null; })()",
      ),
      wait(p, 1200)
    ),
  },
  // подсказки: длинная переносится и не лезет под мини-карту; с длинным рядом сердец — строкой ниже; табличка у стены — поверх стены
  {
    name: '86_hint_long',
    query: 'room=c_roof',
    run: async (p) => (
      await p.evaluate(
        "(() => { const p = __dev.play(); p.banner = null; p.toastMsg('Пробел — удар. В прыжке Стрелка вниз + Пробел — удар вниз, от врага отскочишь', '#9ae8ff'); })()",
      ),
      wait(p, 500)
    ),
  },
  {
    name: '87_hint_hearts',
    query: 'room=c_roof&ab=all',
    run: async (p) => (
      await p.evaluate(
        "(() => { const p = __dev.play(); p.banner = null; p.save.maxHp = 14; p.hp = 14; p.toastMsg('Пробел — удар. В прыжке Стрелка вниз + Пробел — удар вниз, от врага отскочишь', '#9ae8ff'); })()",
      ),
      wait(p, 500)
    ),
  },
  {
    name: '88_sign_edge',
    query: 'room=a_orchard&ab=all',
    run: async (p) => (
      await p.evaluate("(() => { __dev.tp('a_orchard', 5, 14); __dev.play().banner = null; })()"),
      wait(p, 1200)
    ),
  },
  // 2.5: выбор сложности, тяжёлый удар, конец пути в хардкоре
  {
    name: '89_difficulty',
    query: '',
    run: async (p) => (
      await p.evaluate(
        "(() => { const t = __game.scene; t.page = 'slots'; t.slotSel = 0; t.pickDifficulty({ ...__dev.play?.()?.save, difficulty: 'normal' }, 'normal'); })()",
      ),
      wait(p, 400)
    ),
  },
  // 3.3: выбор набора клавиш, управление с мышью, подсказки под WASD + мышь
  {
    name: 'ctl_01_keys',
    query: '',
    run: async (p) => (
      await p.evaluate(
        "(() => { const t = __game.scene; t.page = 'slots'; t.slotSel = 0; t.pickDifficulty({ ...__dev.play?.()?.save, difficulty: 'normal' }, 'normal'); t.keysSel = 1; t.page = 'keys'; })()",
      ),
      wait(p, 400)
    ),
  },
  {
    name: 'ctl_02_controls',
    query: '',
    run: async (p) => (await dev(p, (d) => d.open('title')), await wait(p, 300), await p.evaluate("(() => { __game.scene.mainPick('Настройки'); __game.scene.settings.go('controls'); __game.scene.settings.sel = 8; })()"), wait(p, 500)),
  },
  {
    name: 'ctl_03_rebind',
    query: '',
    run: async (p) => (
      await dev(p, (d) => d.open('title')),
      await wait(p, 300),
      await p.evaluate("(() => { __game.scene.mainPick('Настройки'); const s = __game.scene.settings; s.go('controls'); s.sel = 8; s.waiting = 'dash'; })()"),
      wait(p, 500)
    ),
  },
  {
    name: 'ctl_04_hint_mouse',
    query: 'room=c_roof',
    run: async (p) => (
      await p.evaluate(
        "(() => { const p = __dev.play(); p.banner = null; __game.input.setKeyStyle(1, false); p.toastMsg('{attack} — удар. В прыжке {down} + {attack} — удар вниз, от врага отскочишь', '#9ae8ff'); })()",
      ),
      wait(p, 500)
    ),
  },
  {
    name: 'ctl_05_pause_mouse',
    query: 'room=c_market&ab=dash',
    run: async (p) => (await p.evaluate("(() => { __game.input.setKeyStyle(1, false); __dev.open('pause'); })()"), wait(p, 700)),
  },
  {
    name: '90_heavy_tell',
    query: 'room=a_fold&ab=all',
    run: async (p) => (
      await p.evaluate(
        "(() => { __loop.stop(); __dev.tp('a_fold', 54, 14); const p = __dev.play(); p.save.maxHp = 9; p.hp = 9; p.banner = null; const st = (k, n) => __dev.drive([[k, n]]); for (let i = 0; i < 400 && !p.bossActive; i++) st('left', 1); st('', 170); const b = p.bossActive; for (let i = 0; i < 200 && Math.abs(b.cx - p.player.cx) > 170; i++) { b.setState(0); st('left', 1); } b.begin(4); st('', 14); __game.render(1); })()",
      ),
      wait(p, 100)
    ),
  },
  {
    name: '91_gameover',
    query: 'room=c_roof&diff=hardcore',
    run: async (p) => (
      await p.evaluate(
        "(() => { const p = __dev.play(); p.save.time = 60 * 60 * 47; p.save.bosses = ['serpent', 'dev']; p.endRun(); })()",
      ),
      wait(p, 3500)
    ),
  },
  // 2.6: поручения и новые тайники
  {
    name: '92_journal_quests',
    query: 'room=c_bazaar&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { const p = __dev.play(); const f = p.save.flags; p.banner = null;
        for (const k of ['talk:r1', 'talk:k2', 'talk:f1', 'talk:sf1', 'talk:a2', 'talk:b1', 'talk:z1', 'talk:u1', 'song:water', 'song:bread']) f[k] = 1;
        for (const q of ['letters', 'bread', 'hunt', 'flags', 'chain', 'edge']) f['q:' + q] = 1;
        f['q:float'] = 2; f['qk:hunt'] = 7; f['qi:flag_antenna'] = 1; f['qi:thermos'] = 1; f['talk:q_chain_1'] = 1;
        for (const l of ['kampir', 'bobo', 'bolo']) f['qi:let_' + l] = 1; f['talk:q_let_kampir'] = 1; f['talk:q_let_bobo'] = 1;
        p.save.frescoes = ['varzob_river', 'ruins_watch']; __dev.open('pause'); })()`);
      await wait(p, 400);
      await p.evaluate(
        "(() => { const m = __dev.play().modal; m.page = 'journal'; m.tab = 1; m.sub = 0; })()",
      );
      await wait(p, 300);
    },
  },
  { name: '93_journal_quest_done', query: 'room=c_bazaar&ab=all', run: async (p) => (await p.evaluate("(() => { const p = __dev.play(); const f = p.save.flags; p.banner = null; f['talk:r1'] = 1; f['q:letters'] = 1; f['q:float'] = 2; f['q:edge'] = 2; f['talk:z1'] = 1; __dev.open('pause'); })()"), await wait(p, 400), await p.evaluate("(() => { const m = __dev.play().modal; m.page = 'journal'; m.tab = 1; m.sub = 1; })()"), wait(p, 300)) },
  { name: '94_letter_nook', query: 'room=c_depot&ab=all', run: async (p) => (await p.evaluate("(() => { __dev.tp('c_depot', 21, 5); __dev.play().banner = null; })()"), wait(p, 900)) },
  { name: '95_quest_note_timer', query: 'room=l_village&ab=all', run: async (p) => (await p.evaluate("(() => { __dev.tp('l_village', 9, 10); const p = __dev.play(); p.banner = null; p.save.flags['q:bread'] = 1; p.save.flags['qt:bread'] = p.save.time + 60 * 134; p.questNote = { head: 'Новое поручение', name: 'Пока горячие', t: 0, color: '#9ae8ff' }; p.toastMsg('Лепёшки горячие! Бегом в руины, на согдийский рынок.', '#ffb05a'); })()"), wait(p, 900)) },
  { name: '96_flag_planted', query: 'room=v_eagle&ab=all', run: async (p) => (await p.evaluate("(() => { __dev.tp('v_eagle', 24, 9); const p = __dev.play(); p.banner = null; p.save.flags['q:flags'] = 1; })()"), await wait(p, 300), await p.evaluate("__dev.drive([['right', 30], ['left', 14]])"), wait(p, 900)) },
  { name: '97_edge_of_world', query: 'room=p_wind&ab=all', run: async (p) => (await p.evaluate("(() => { __dev.tp('p_wind', 25, 7); __dev.play().banner = null; })()"), wait(p, 1200)) },
  { name: '98_float_nook', query: 'room=l_reeds&ab=all', run: async (p) => (await p.evaluate("(() => { __dev.tp('l_reeds', 13, 14); __dev.play().banner = null; })()"), wait(p, 700)) },
  { name: '99_cairn', query: 'room=h_wall&ab=all', run: async (p) => (await p.evaluate("(() => { __dev.tp('h_wall', 9, 3); __dev.play().banner = null; })()"), wait(p, 900)) },
  { name: '100_transfer', query: '', run: async (p) => (await p.evaluate("(() => { const mk = (o) => JSON.stringify({ version: 3, ...o }); const rooms = (n) => ['c_start','c_alley','c_market','c_roof','c_sewer','c_depot','c_antenna','v_pass','v_gorge','v_eagle','v_camp','l_shore','l_reeds','l_village','l_ruinsub','r_court','r_market'].slice(0, n); localStorage.setItem('pamir_shadow_slot_0', mk({ room: 'l_shore', time: 60 * 60 * 95, visited: rooms(17), abilities: ['dash', 'wall'], bosses: ['serpent'], maxHp: 6 })); localStorage.setItem('pamir_shadow_slot_2', mk({ room: 'c_market', time: 60 * 60 * 12, visited: rooms(4) })); localStorage.setItem('pamir_shadow_last', '0'); __dev.open('title'); })()"), await wait(p, 300), await p.evaluate("__game.scene.mainPick('Перенос прогресса')"), wait(p, 500)) },
  { name: '101_transfer_paste', query: '', run: async (p) => (await dev(p, (d) => d.open('title')), await wait(p, 300), await p.evaluate("(() => { const t = __game.scene; t.mainPick('Перенос прогресса'); t.transfer.choose('Вставить код'); })()"), wait(p, 500)) },
  { name: '102_transfer_accept', query: '', run: async (p) => (await p.evaluate("(async () => { const mk = (o) => JSON.stringify({ version: 3, ...o }); const rooms = (n) => ['c_start','c_alley','c_market','c_roof','c_sewer','c_depot','c_antenna','v_pass','v_gorge','v_eagle','v_camp','l_shore','l_reeds','l_village','l_ruinsub','r_court','r_market'].slice(0, n); const tr = await import('/src/game/transfer.ts'); localStorage.setItem('pamir_shadow_slot_0', mk({ room: 'r_court', time: 60 * 60 * 171, visited: rooms(17), abilities: ['dash', 'wall', 'hook'], bosses: ['serpent', 'dev'], maxHp: 7 })); localStorage.setItem('pamir_shadow_slot_1', mk({ room: 'v_camp', time: 60 * 60 * 44, visited: rooms(11), abilities: ['dash'] })); localStorage.setItem('pamir_shadow_ach', JSON.stringify(['a', 'b', 'c', 'd', 'e'])); localStorage.setItem('pamir_shadow_rush_best', String(60 * 311)); const b = tr.collectBundle(); localStorage.clear(); localStorage.setItem('pamir_shadow_slot_1', mk({ room: 'c_market', time: 60 * 60 * 9, visited: rooms(3) })); window.__b = b; __dev.open('title'); })()"), await wait(p, 300), await p.evaluate("(() => { const t = __game.scene; t.mainPick('Перенос прогресса'); t.transfer.offer(window.__b); })()"), wait(p, 500)) },
  { name: '103_transfer_warn', query: '', run: async (p) => (await p.evaluate("(async () => { const mk = (o) => JSON.stringify({ version: 3, ...o }); const rooms = (n) => ['c_start','c_alley','c_market','c_roof','c_sewer','c_depot','c_antenna','v_pass','v_gorge','v_eagle','v_camp','l_shore','l_reeds','l_village','l_ruinsub','r_court','r_market'].slice(0, n); const tr = await import('/src/game/transfer.ts'); localStorage.setItem('pamir_shadow_slot_0', mk({ room: 'c_market', time: 60 * 60 * 9, visited: rooms(3) })); const b = tr.collectBundle(); localStorage.setItem('pamir_shadow_slot_0', mk({ room: 'r_court', time: 60 * 60 * 171, visited: rooms(17), abilities: ['dash', 'wall', 'hook'], bosses: ['serpent', 'dev'], maxHp: 7 })); window.__b = b; __dev.open('title'); })()"), await wait(p, 300), await p.evaluate("(() => { const t = __game.scene; t.mainPick('Перенос прогресса'); t.transfer.offer(window.__b); })()"), wait(p, 500)) },
  { name: '104_transfer_copy_fallback', query: '', run: async (p) => (await p.evaluate("(() => { const mk = (o) => JSON.stringify({ version: 3, ...o }); const rooms = (n) => ['c_start','c_alley','c_market','c_roof','c_sewer','c_depot','c_antenna','v_pass','v_gorge','v_eagle','v_camp','l_shore','l_reeds','l_village','l_ruinsub','r_court','r_market'].slice(0, n); localStorage.setItem('pamir_shadow_slot_0', mk({ room: 'l_shore', time: 60 * 60 * 95, visited: rooms(17), abilities: ['dash', 'wall'] })); __dev.open('title'); })()"), await wait(p, 300), await p.evaluate("__game.scene.mainPick('Перенос прогресса')"), await wait(p, 300), await p.evaluate("(() => { const tr = __game.scene.transfer; tr.openField('show', tr.link); })()"), wait(p, 500)) },
  { name: '21_achievements', query: '', run: async (p) => (await dev(p, (d) => d.open('achievements')), wait(p, 500)) },
  // ── HUD, подсказки и подписи: обычные и худшие случаи, ПК и телефон ──
  { name: 'hud_01_status', query: 'room=c_roof&ab=all&diff=hardcore', run: hudStatus },
  { name: 'hud_02_worst_pc', query: 'room=c_boss&ab=all', run: worstCase },
  { name: 'hud_03_worst_phone', query: 'room=c_boss&ab=all', phone: true, run: worstCase },
  // ── кадр под экран: без чёрных полос на телефоне 20:9, планшете 4:3 и в портрете ──
  { name: 'fit_01_phone_20x9_wide_room', query: 'room=c_roof', view: [900, 405], run: fitRoom },
  { name: 'fit_02_phone_20x9_one_screen', query: 'room=c_antenna', view: [900, 405], run: fitRoom },
  { name: 'fit_03_phone_21x9_lake', query: 'room=l_pier', view: [945, 405], run: fitRoom },
  { name: 'fit_04_phone_notch', query: 'room=l_pier&safe=47,0,47,21', view: [900, 405], run: fitRoom },
  { name: 'fit_05_tablet_4x3', query: 'room=l_pier', view: [1024, 768], run: fitRoom },
  { name: 'fit_06_tablet_4x3_cave', query: 'room=k_drip', view: [1024, 768], run: fitRoom },
  { name: 'fit_07_portrait_rotated', query: 'room=c_roof', view: [405, 900], run: fitRoom },
  { name: 'fit_08_phone_title', view: [945, 405], run: async (p) => (await p.touchscreen.tap(470, 200), wait(p, 1200)) },
  { name: 'fit_09_phone_pause', query: 'room=c_roof', view: [945, 405], run: async (p) => (await fitRoom(p), await dev(p, (d) => d.open('pause')), wait(p, 900)) },
  { name: 'fit_10_phone_map', query: 'room=c_bazaar', view: [945, 405], run: async (p) => (await fitRoom(p), await dev(p, (d) => d.open('map')), wait(p, 900)) },
  { name: 'fit_11_phone_ending', query: 'room=c_roof', view: [945, 405], run: async (p) => (await dev(p, (d) => d.open('ending:true')), wait(p, 2500)) },
  { name: 'fit_12_tablet_dialog', query: 'room=c_teahouse', view: [1024, 768], run: async (p) => (await fitRoom(p), await dev(p, (d) => d.open('npc:bobo')), wait(p, 2500)) },
  { name: 'fit_13_tablet_boss_intro', query: 'room=c_boss&ab=all', view: [1024, 768], run: async (p) => (await touchOn(p), wait(p, 1500)) },
  { name: 'hud_04_phone_roam', query: 'room=l_village&ab=all', phone: true, run: async (p) => (await touchOn(p), await p.evaluate(`(async () => { const { Sign } = await import('/src/game/entities/items.ts'); __dev.tp('l_village', 9, 10); const p = __dev.play(); p.ents.push(new Sign(10, 9, 'Чайхана за мостом. Чай горячий, лепёшки ещё горячее.', false)); p.save.flags['q:bread'] = 1; p.save.flags['qt:bread'] = p.save.time + 60 * 74; p.questNote = { head: 'Новое поручение', name: 'Пока горячие', t: 0, color: '#9ae8ff' }; p.toastMsg('Лепёшки горячие! Бегом в руины, на согдийский рынок.', '#ffb05a'); })()`), wait(p, 1100)) },
  { name: 'hud_05_phone_dialog', query: 'room=c_teahouse', phone: true, run: async (p) => (await touchOn(p), await dev(p, (d) => d.open('npc:bobo')), wait(p, 2500)) },
  { name: 'hud_06_phone_bigui', query: 'room=c_roof&ab=all', phone: true, run: async (p) => (await touchOn(p), await p.evaluate("(() => { const p = __dev.play(); p.banner = null; __game.settings.uiScale = 1.5; __game.settings.speedrunTimer = true; p.save.maxHp = 12; p.hp = 9; p.save.coins = 377; p.toastMsg('Пробел — удар. В прыжке Стрелка вниз + Пробел — удар вниз, от врага отскочишь', '#9ae8ff'); })()"), wait(p, 600)) },
  { name: 'hud_07_phone_boss', query: 'room=c_boss&ab=all', phone: true, run: async (p) => (await touchOn(p), await dev(p, (d) => d.tp('c_boss', 20, 14)), wait(p, 5000)) },
  { name: 'hud_08_phone_sign_edge', query: 'room=a_orchard&ab=all', phone: true, run: async (p) => (await touchOn(p), await p.evaluate("(() => { __dev.tp('a_orchard', 5, 14); __dev.play().banner = null; })()"), wait(p, 1200)) },
  { name: 'hud_09_banner_hint_ach', query: 'room=l_village&ab=all', run: async (p) => (await p.evaluate("(() => { const p = __dev.play(); p.toastMsg('★ Достижение: Богач с базара', '#ffd46b'); })()"), await wait(p, 120), await p.evaluate("(() => { const p = __dev.play(); p.toastMsg('Держи Вниз на настиле — спрыгнешь. Держи Пробел дольше — прыгнешь выше.', '#9ae8ff'); })()"), wait(p, 500)) },
  { name: 'hud_10_dialog_pc', query: 'room=v_camp', run: async (p) => (await dev(p, (d) => d.open('npc:bobo')), wait(p, 2500)) },
  { name: 'hud_11_ability', query: 'room=c_shrine&ab=dash', run: async (p) => (await p.evaluate("(async () => { const m = await import('/src/ui/dialog.ts'); const p = __dev.play(); p.banner = null; p.modal = m.abilityModal(p, 'dash'); })()"), wait(p, 1500)) },
  { name: 'hud_12_dialog_hero', query: 'room=l_village&ab=all', run: async (p) => (await p.evaluate("(async () => { const m = await import('/src/ui/dialog.ts'); const p = __dev.play(); p.banner = null; __dev.tp('l_village', 20, 8); const d = new m.DialogModal([{ who: 'bobo', text: 'Ну что, курьер?' }, { who: 'hero', text: 'Посылка доставлена. Чай остыл, но я не жалуюсь — дорога была длинная, а Варзоб шумел громче мыслей.' }]); d.i = 1; d.shown = 999; p.modal = d; })()"), wait(p, 900)) },
  { name: 'hud_13_phone_ability', query: 'room=c_shrine&ab=dash', phone: true, run: async (p) => (await touchOn(p), await p.evaluate("(async () => { const m = await import('/src/ui/dialog.ts'); const p = __dev.play(); p.banner = null; p.modal = m.abilityModal(p, 'dash'); })()"), wait(p, 1500)) },
  { name: 'hud_14_phone_intro', query: 'room=c_boss&ab=all', phone: true, run: async (p) => (await touchOn(p), await dev(p, (d) => d.tp('c_boss', 20, 14)), wait(p, 1400)) },
  { name: 'hud_15_low_hp_timer', query: 'room=v_foot&ab=all', phone: true, run: async (p) => (await touchOn(p), await p.evaluate("(() => { const p = __dev.play(); p.banner = null; __game.settings.minimap = false; __game.settings.speedrunTimer = true; p.hp = 1; p.light = 0.4; p.save.coins = 48; })()"), wait(p, 700)) },
  {
    // победа над стражем, а сверху в это время подсказка и достижение
    name: 'hud_16_victory_stack',
    query: 'room=c_roof&ab=all',
    run: async (p) => {
      await p.evaluate("(() => { const p = __dev.play(); p.banner = null; p.toastMsg('★ Достижение: Вывеска погасла', '#ffd46b'); })()");
      await wait(p, 120);
      await p.evaluate("(() => { const p = __dev.play(); p.toastMsg('Печать снята. Ворота на мосту открыты.', '#ffd46b'); p.victory = { title: 'Аждаҳо из вывесок', t: 40, color: '#ff4a8a' }; })()");
      await wait(p, 700);
    },
  },
  // интерфейс: меню и полноэкранные экраны (ПК и телефон)
  { name: 'ui_title_slots', query: '', run: async (p) => (await p.evaluate(UI_SLOTS), await wait(p, 300), await p.evaluate("(() => { const t = __game.scene; t.page = 'slots'; t.slotSel = 1; })()"), wait(p, 700)) },
  { name: 'ui_title_slot_menu', query: '', run: async (p) => (await p.evaluate(UI_SLOTS), await wait(p, 300), await p.evaluate("(() => { const t = __game.scene; t.page = 'slot'; t.slotSel = 0; t.slotMenuSel = 1; })()"), wait(p, 700)) },
  { name: 'ui_title_credits', query: '', run: async (p) => (await dev(p, (d) => d.open('title')), await wait(p, 300), await p.evaluate("__game.scene.mainPick('Титры')"), wait(p, 600)) },
  { name: 'ui_title_news', query: '', run: async (p) => (await dev(p, (d) => d.open('title')), await wait(p, 300), await p.evaluate("__game.scene.mainPick('Что нового')"), wait(p, 600)) },
  { name: 'ui_title_news_menu', query: '', run: async (p) => (await dev(p, (d) => d.open('title')), await wait(p, 300), await keys(p, ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown']), wait(p, 600)) },
  { name: 'ui_title_settings', query: '', run: async (p) => (await dev(p, (d) => d.open('title')), await wait(p, 300), await p.evaluate("__game.scene.mainPick('Настройки')"), await keys(p, ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown']), wait(p, 500)) },
  { name: 'ui_pause_quit', query: 'room=l_village&ab=dash,wall', run: async (p) => (await dev(p, (d) => d.open('pause')), await wait(p, 300), await p.evaluate("(() => { const m = __dev.play().modal; m.page = 'quit'; m.sub = 1; })()"), wait(p, 400)) },
  { name: 'ui_map_zoom', query: 'room=v_camp&ab=all', run: async (p) => (await p.evaluate(UI_MAP), await wait(p, 500), await p.keyboard.press('Enter'), wait(p, 900)) },
  { name: 'ui_map_late', query: 'room=p_kishlak&ab=all', run: async (p) => (await p.evaluate(UI_LATE), await wait(p, 300), await dev(p, (d) => d.open('map')), wait(p, 700)) },
  { name: 'ui_journal_frescoes', query: 'room=v_camp', run: async (p) => (await p.evaluate("(() => { const p = __dev.play(); p.save.frescoes = ['varzob_river', 'ruins_watch', 'varzob_spring']; __dev.open('pause'); })()"), await wait(p, 300), await p.evaluate("(() => { const m = __dev.play().modal; m.page = 'journal'; m.tab = 0; m.sub = 1; })()"), wait(p, 400)) },
  { name: 'ui_journal_bosses', query: 'room=v_camp', run: async (p) => (await p.evaluate(UI_LATE), await wait(p, 200), await dev(p, (d) => d.open('pause')), await wait(p, 300), await p.evaluate("(() => { const m = __dev.play().modal; m.page = 'journal'; m.tab = 3; })()"), wait(p, 400)) },
  { name: 'ui_journal_bosses_under', query: 'room=v_camp', run: async (p) => (await p.evaluate(UI_LATE), await p.evaluate("(() => { __dev.play().save.flags['boss:tigran'] = 1; })()"), await wait(p, 200), await dev(p, (d) => d.open('pause')), await wait(p, 300), await p.evaluate("(() => { const m = __dev.play().modal; m.page = 'journal'; m.tab = 3; })()"), wait(p, 400)) },
  { name: 'ui_journal_stats', query: 'room=v_camp', run: async (p) => (await p.evaluate(UI_LATE), await wait(p, 200), await dev(p, (d) => d.open('pause')), await wait(p, 300), await p.evaluate("(() => { const m = __dev.play().modal; m.page = 'journal'; m.tab = 4; })()"), wait(p, 400)) },
  { name: 'ui_gear_late', query: 'room=v_camp&ab=all', run: async (p) => (await p.evaluate(UI_LATE), await wait(p, 200), await dev(p, (d) => d.open('pause')), await wait(p, 300), await p.evaluate("(() => { const m = __dev.play().modal; m.page = 'gear'; })()"), wait(p, 400)) },
  { name: 'ui_amulets', query: 'room=v_camp&ab=all', run: async (p) => (await p.evaluate(UI_LATE), await wait(p, 200), await p.evaluate("(async () => { const m = await import('/src/ui/amuletsview.ts'); const p = __dev.play(); p.modal = new m.AmuletView(() => (p.modal = null)); p.modal.sel = 2; })()"), wait(p, 500)) },
  { name: 'ui_chaykhana', query: 'room=v_camp&ab=all', run: async (p) => (await p.evaluate(UI_LATE), await wait(p, 200), await p.evaluate("(async () => { const m = await import('/src/ui/chaykhana.ts'); const p = __dev.play(); p.modal = new m.ChaykhanaMenu({ standUp() {} }); })()"), wait(p, 500)) },
  { name: 'ui_shop_sold', query: 'room=c_bazaar', run: async (p) => (await p.evaluate("(() => { const p = __dev.play(); p.save.coins = 135; p.save.amulets.push('moth', 'long'); __dev.open('shop'); })()"), await wait(p, 300), await keys(p, ['ArrowDown']), wait(p, 500)) },
  { name: 'ui_ending_credits', query: 'room=h_throne', run: async (p) => (await dev(p, (d) => d.open('ending:true')), await wait(p, 300), await dev(p, (d) => d.skip(2610)), wait(p, 300)) },
  { name: 'ui_ending_summary', query: 'room=h_throne', run: async (p) => (await dev(p, (d) => d.open('ending:plain')), await wait(p, 300), await dev(p, (d) => d.skip(3200)), wait(p, 300)) },
  { name: 'ui_ending_dawn', query: 'room=h_throne', run: async (p) => (await dev(p, (d) => d.open('ending:true')), await wait(p, 300), await dev(p, (d) => d.skip(2050)), wait(p, 300)) },
  { name: 'ui_rush_result', query: '', run: async (p) => (await p.evaluate("import('/src/ui/bossrush.ts').then((m) => m.startBossRush(__game, m.defaultRush()))"), await wait(p, 2600), await p.evaluate("(async () => { const m = await import('/src/ui/bossrush.ts'); const p = __dev.play(); p.rush.i = 3; p.save.time = 60 * 60 * 7 + 1234; localStorage.setItem('pamir_shadow_rush_best', String(60 * 60 * 9)); m.rushFail(p); })()"), wait(p, 900)) },
  { name: 'ui_rush_setup', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', JSON.stringify(['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow', 'boar', 'khurshed'])); localStorage.removeItem('pamir_shadow_rush_cfg'); __dev.open('rush'); })()"), await wait(p, 500), wait(p, 300)) },
  { name: 'ui_rush_setup_one', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', JSON.stringify(['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow', 'boar', 'khurshed'])); localStorage.setItem('pamir_shadow_rush_cfg', JSON.stringify({ foe: 'bronze', diff: 'hard', hp: 4, amulets: ['shell', 'long', 'quick'] })); __dev.open('rush'); })()"), await wait(p, 500), await keys(p, ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp']), await p.evaluate("localStorage.removeItem('pamir_shadow_rush_cfg')"), wait(p, 300)) },
  { name: 'ui_rush_amulets', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', JSON.stringify(['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow', 'boar', 'khurshed'])); localStorage.removeItem('pamir_shadow_rush_cfg'); __dev.open('rush'); })()"), await wait(p, 500), await keys(p, ['ArrowUp', 'Enter', 'ArrowDown', 'ArrowDown']), wait(p, 300)) },
  { name: 'ui_rush_setup_all', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', JSON.stringify(['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow', 'boar', 'khurshed'])); localStorage.setItem('pamir_shadow_rush_cfg', JSON.stringify({ foe: 'all', diff: 'normal', hp: 7, amulets: ['blade', 'quick', 'long', 'moth', 'lens', 'wick', 'shell', 'anchor', 'pomegranate', 'updash', 'bowl'] })); __dev.open('rush'); })()"), await wait(p, 500), await keys(p, ['ArrowUp']), await p.evaluate("localStorage.removeItem('pamir_shadow_rush_cfg')"), wait(p, 300)) },
  { name: 'ui_rush_setup_six', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', JSON.stringify(['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow', 'boar', 'khurshed'])); localStorage.setItem('pamir_shadow_rush_cfg', JSON.stringify({ foe: 'all', diff: 'hard', hp: 5, amulets: ['quick', 'long', 'moth', 'lens', 'anchor', 'blade'] })); __dev.open('rush'); })()"), await wait(p, 500), await p.evaluate("localStorage.removeItem('pamir_shadow_rush_cfg')"), wait(p, 300)) },
  { name: 'ui_rush_amulets_all', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', JSON.stringify(['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow', 'boar', 'khurshed'])); localStorage.setItem('pamir_shadow_rush_cfg', JSON.stringify({ foe: 'all', diff: 'normal', hp: 7, amulets: ['blade', 'quick', 'long', 'moth', 'lens', 'wick', 'shell', 'anchor', 'pomegranate', 'updash', 'bowl'] })); __dev.open('rush'); })()"), await wait(p, 500), await keys(p, ['ArrowUp', 'Enter', 'ArrowUp', 'ArrowUp']), await p.evaluate("localStorage.removeItem('pamir_shadow_rush_cfg')"), wait(p, 300)) },
  { name: 'ui_rush_pause_all', query: '', run: async (p) => (await p.evaluate("import('/src/ui/bossrush.ts').then((m) => m.startBossRush(__game, { foe: 'all', diff: 'normal', hp: 7, amulets: ['blade', 'quick', 'long', 'moth', 'lens', 'wick', 'shell', 'anchor', 'pomegranate', 'updash', 'bowl'] }))"), await wait(p, 2600), await p.evaluate("__dev.open('pause')"), await wait(p, 500), await p.evaluate("localStorage.removeItem('pamir_shadow_rush_cfg')"), wait(p, 300)) },
  { name: 'ui_rush_start', query: '', run: async (p) => (await p.evaluate("import('/src/ui/bossrush.ts').then((m) => m.startBossRush(__game, m.defaultRush()))"), wait(p, 2200)) },
  { name: 'ui_rush_pause', query: '', run: async (p) => (await p.evaluate("import('/src/ui/bossrush.ts').then((m) => m.startBossRush(__game, m.defaultRush()))"), await wait(p, 2600), await p.evaluate("__dev.open('pause')"), wait(p, 500)) },
  { name: 'ui_rush_pause_ask', query: '', run: async (p) => (await p.evaluate("import('/src/ui/bossrush.ts').then((m) => m.startBossRush(__game, { foe: 'khurshed', diff: 'hard', hp: 5, amulets: ['shell'] }))"), await wait(p, 2600), await p.evaluate("__dev.open('pause')"), await wait(p, 400), await keys(p, ['ArrowDown', 'Enter']), wait(p, 300)) },
  { name: 'ui_rush_lost', query: '', run: async (p) => (await p.evaluate("import('/src/ui/bossrush.ts').then((m) => m.startBossRush(__game, m.defaultRush()))"), await wait(p, 2600), await p.evaluate("import('/src/ui/bossrush.ts').then((m) => m.rushFail(__dev.play()))"), wait(p, 1400)) },
  { name: 'ui_rush_won_one', query: '', run: async (p) => (await p.evaluate("import('/src/ui/bossrush.ts').then((m) => m.startBossRush(__game, { foe: 'bronze', diff: 'hard', hp: 5, amulets: ['shell'] }))"), await wait(p, 2600), await p.evaluate("(() => { const p = __dev.play(); p.save.time = 60 * 83; p.rush.i = 0; p.rushNext(); })()"), wait(p, 2600)) },
  { name: 'ui_tape_empty', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.removeItem('pamir_shadow_ach'); localStorage.removeItem('pamir_shadow_heard'); localStorage.removeItem('pamir_shadow_tape'); __dev.open('tape'); })()"), await wait(p, 500), wait(p, 300)) },
  { name: 'ui_tape_play', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', JSON.stringify(['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow'])); localStorage.setItem('pamir_shadow_heard', JSON.stringify(['city', 'varzob', 'lake', 'ruins', 'caves', 'pamir', 'hisor', 'ending'])); localStorage.removeItem('pamir_shadow_tape'); __dev.open('tape'); })()"), await wait(p, 500), await keys(p, ['ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter']), await p.evaluate("(() => { localStorage.removeItem('pamir_shadow_ach'); localStorage.removeItem('pamir_shadow_heard'); })()"), wait(p, 900)) },
  { name: 'ui_tape_own_none', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_heard', JSON.stringify(['city', 'varzob', 'lake', 'ruins', 'caves', 'pamir', 'hisor', 'ending'])); localStorage.removeItem('pamir_shadow_tape'); __dev.open('tape'); })()"), await wait(p, 500), await keys(p, ['ArrowUp', 'ArrowUp', 'Enter']), await p.evaluate("localStorage.removeItem('pamir_shadow_heard')"), wait(p, 400)) },
  { name: 'ui_tape_own', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_heard', JSON.stringify(['city', 'varzob', 'lake', 'ruins', 'caves', 'pamir', 'hisor', 'ending'])); localStorage.setItem('pamir_shadow_tape', JSON.stringify({ name: 'моя запись', as: 'caves', novoice: true })); __dev.open('tape'); })()"), await wait(p, 500), await keys(p, ['ArrowUp', 'ArrowUp', 'Enter', 'ArrowDown']), await wait(p, 400), p.evaluate("(() => { localStorage.removeItem('pamir_shadow_heard'); })()")) },
  { name: 'ui_skins_none', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', '[]'); localStorage.removeItem('pamir_shadow_skin'); __dev.open('skins'); })()"), await wait(p, 300), await keys(p, ['ArrowDown']), wait(p, 400)) },
  { name: 'ui_skins_all', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', JSON.stringify(['postman', 'khurshed', 'hundred', 'tigran'])); __dev.open('skins'); })()"), await wait(p, 300), await keys(p, ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown']), wait(p, 400)) },
  { name: 'ui_skins_postman_locked', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', '[]'); localStorage.removeItem('pamir_shadow_skin'); __dev.open('skins'); })()"), await wait(p, 300), await keys(p, ['ArrowDown', 'ArrowDown', 'ArrowDown']), wait(p, 400)) },
  { name: 'ui_skins_postman', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', JSON.stringify(['postman', 'khurshed', 'hundred'])); __dev.open('skins'); })()"), await wait(p, 300), await keys(p, ['ArrowDown']), wait(p, 400)) },
  { name: 'ui_skins_star', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', JSON.stringify(['postman', 'khurshed', 'hundred', 'allstars', 'tigran'])); localStorage.setItem('pamir_shadow_skin', 'star'); __dev.open('skins'); })()"), await p.waitForFunction("window.__game?.scene?.id === 'SkinsScene' && __game.scene.t > 20"), wait(p, 100)) },
  {
    name: 'star_courier',
    query: 'room=c_market&tx=34&ty=14&skin=star&hd=4',
    zoom: 96,
    run: async (p) => {
      await heroAt(p, 'c_market', 34, 14);
      await p.evaluate("(() => { __loop.stop(); const p = __dev.play(); p.player.facing = 1; __dev.drive([['', 60]]); p.banner = null; p.toast = null; p.parts.clear(); __game.render(1); })()");
      await wait(p, 50);
    },
  },
  { name: 'ui_skins_lamb', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', JSON.stringify(['postman', 'khurshed', 'hundred'])); __dev.open('skins'); })()"), await wait(p, 300), await keys(p, ['ArrowDown', 'ArrowDown', 'Enter']), await p.evaluate("localStorage.removeItem('pamir_shadow_skin')"), wait(p, 400)) },
  { name: 'ui_achievements_some', query: '', run: async (p) => (await p.evaluate("(() => { localStorage.setItem('pamir_shadow_ach', JSON.stringify(['tea', 'dash', 'serpent', 'dev', 'rich', 'khurshed', 'flawless'])); __dev.open('achievements'); })()"), await wait(p, 300), await keys(p, ['ArrowDown', 'ArrowRight']), wait(p, 400)) },
  { name: 'ui_phone_title', query: '', phone: true, run: async (p) => (await wait(p, 600), await p.keyboard.press('Enter'), wait(p, 900)) },
  { name: 'ui_phone_slots', query: '', phone: true, run: async (p) => (await p.evaluate(UI_SLOTS), await wait(p, 300), await p.evaluate("(() => { const t = __game.scene; t.page = 'slots'; t.slotSel = 0; })()"), wait(p, 700)) },
  { name: 'ui_phone_pause', query: 'room=v_camp&ab=dash', phone: true, run: async (p) => (await p.evaluate(UI_TOUCH), await dev(p, (d) => d.open('pause')), wait(p, 600)) },
  { name: 'ui_phone_map', query: 'room=v_camp&ab=all', phone: true, run: async (p) => (await p.evaluate(UI_TOUCH), await p.evaluate(UI_MAP), await wait(p, 500), await p.evaluate('__dev.play().modal.goal.z = 2.2'), wait(p, 900)) },
  { name: 'ui_phone_shop', query: 'room=c_bazaar', phone: true, run: async (p) => (await p.evaluate(UI_TOUCH), await dev(p, (d) => d.open('shop')), wait(p, 600)) },
  { name: 'ui_phone_journal', query: 'room=c_bazaar&ab=all', phone: true, run: async (p) => (await p.evaluate(UI_TOUCH), await p.evaluate("(() => { const f = __dev.play().save.flags; for (const k of ['talk:r1', 'talk:b1', 'talk:z1']) f[k] = 1; f['q:letters'] = 1; __dev.open('pause'); })()"), await wait(p, 300), await p.evaluate("(() => { const m = __dev.play().modal; m.page = 'journal'; m.tab = 1; })()"), wait(p, 400)) },
  {
    name: '93_journal_quest_done',
    query: 'room=c_bazaar&ab=all',
    run: async (p) => (
      await p.evaluate(
        "(() => { const p = __dev.play(); const f = p.save.flags; p.banner = null; f['talk:r1'] = 1; f['q:letters'] = 1; f['q:float'] = 2; f['q:edge'] = 2; f['talk:z1'] = 1; __dev.open('pause'); })()",
      ),
      await wait(p, 400),
      await p.evaluate(
        "(() => { const m = __dev.play().modal; m.page = 'journal'; m.tab = 1; m.sub = 1; })()",
      ),
      wait(p, 300)
    ),
  },
  {
    name: '94_letter_nook',
    query: 'room=c_depot&ab=all',
    run: async (p) => (
      await p.evaluate("(() => { __dev.tp('c_depot', 21, 5); __dev.play().banner = null; })()"),
      wait(p, 900)
    ),
  },
  {
    name: '95_quest_note_timer',
    query: 'room=l_village&ab=all',
    run: async (p) => (
      await p.evaluate(
        "(() => { __dev.tp('l_village', 9, 10); const p = __dev.play(); p.banner = null; p.save.flags['q:bread'] = 1; p.save.flags['qt:bread'] = p.save.time + 60 * 134; p.questNote = { head: 'Новое поручение', name: 'Пока горячие', t: 0, color: '#9ae8ff' }; p.toastMsg('Лепёшки горячие! Бегом в руины, на согдийский рынок.', '#ffb05a'); })()",
      ),
      wait(p, 900)
    ),
  },
  {
    name: '96_flag_planted',
    query: 'room=v_eagle&ab=all',
    run: async (p) => (
      await p.evaluate(
        "(() => { __dev.tp('v_eagle', 24, 9); const p = __dev.play(); p.banner = null; p.save.flags['q:flags'] = 1; })()",
      ),
      await wait(p, 300),
      await p.evaluate("__dev.drive([['right', 30], ['left', 14]])"),
      wait(p, 900)
    ),
  },
  {
    name: '97_edge_of_world',
    query: 'room=p_wind&ab=all',
    run: async (p) => (
      await p.evaluate("(() => { __dev.tp('p_wind', 25, 7); __dev.play().banner = null; })()"),
      wait(p, 1200)
    ),
  },
  {
    name: '98_float_nook',
    query: 'room=l_reeds&ab=all',
    run: async (p) => (
      await p.evaluate("(() => { __dev.tp('l_reeds', 13, 14); __dev.play().banner = null; })()"),
      wait(p, 700)
    ),
  },
  {
    name: '99_cairn',
    query: 'room=h_wall&ab=all',
    run: async (p) => (
      await p.evaluate("(() => { __dev.tp('h_wall', 9, 3); __dev.play().banner = null; })()"),
      wait(p, 900)
    ),
  },
  {
    name: '100_transfer',
    query: '',
    run: async (p) => (
      await p.evaluate(
        "(() => { const mk = (o) => JSON.stringify({ version: 3, ...o }); const rooms = (n) => ['c_start','c_alley','c_market','c_roof','c_sewer','c_depot','c_antenna','v_pass','v_gorge','v_eagle','v_camp','l_shore','l_reeds','l_village','l_ruinsub','r_court','r_market'].slice(0, n); localStorage.setItem('pamir_shadow_slot_0', mk({ room: 'l_shore', time: 60 * 60 * 95, visited: rooms(17), abilities: ['dash', 'wall'], bosses: ['serpent'], maxHp: 6 })); localStorage.setItem('pamir_shadow_slot_2', mk({ room: 'c_market', time: 60 * 60 * 12, visited: rooms(4) })); localStorage.setItem('pamir_shadow_last', '0'); __dev.open('title'); })()",
      ),
      await wait(p, 300),
      await p.evaluate("__game.scene.mainPick('Перенос прогресса')"),
      wait(p, 500)
    ),
  },
  {
    name: '101_transfer_paste',
    query: '',
    run: async (p) => (
      await dev(p, (d) => d.open('title')),
      await wait(p, 300),
      await p.evaluate(
        "(() => { const t = __game.scene; t.mainPick('Перенос прогресса'); t.transfer.choose('Вставить код'); })()",
      ),
      wait(p, 500)
    ),
  },
  {
    name: '102_transfer_accept',
    query: '',
    run: async (p) => (
      await p.evaluate(
        "(async () => { const mk = (o) => JSON.stringify({ version: 3, ...o }); const rooms = (n) => ['c_start','c_alley','c_market','c_roof','c_sewer','c_depot','c_antenna','v_pass','v_gorge','v_eagle','v_camp','l_shore','l_reeds','l_village','l_ruinsub','r_court','r_market'].slice(0, n); const tr = await import('/src/game/transfer.ts'); localStorage.setItem('pamir_shadow_slot_0', mk({ room: 'r_court', time: 60 * 60 * 171, visited: rooms(17), abilities: ['dash', 'wall', 'hook'], bosses: ['serpent', 'dev'], maxHp: 7 })); localStorage.setItem('pamir_shadow_slot_1', mk({ room: 'v_camp', time: 60 * 60 * 44, visited: rooms(11), abilities: ['dash'] })); localStorage.setItem('pamir_shadow_ach', JSON.stringify(['a', 'b', 'c', 'd', 'e'])); localStorage.setItem('pamir_shadow_rush_best', String(60 * 311)); const b = tr.collectBundle(); localStorage.clear(); localStorage.setItem('pamir_shadow_slot_1', mk({ room: 'c_market', time: 60 * 60 * 9, visited: rooms(3) })); window.__b = b; __dev.open('title'); })()",
      ),
      await wait(p, 300),
      await p.evaluate(
        "(() => { const t = __game.scene; t.mainPick('Перенос прогресса'); t.transfer.offer(window.__b); })()",
      ),
      wait(p, 500)
    ),
  },
  {
    name: '103_transfer_warn',
    query: '',
    run: async (p) => (
      await p.evaluate(
        "(async () => { const mk = (o) => JSON.stringify({ version: 3, ...o }); const rooms = (n) => ['c_start','c_alley','c_market','c_roof','c_sewer','c_depot','c_antenna','v_pass','v_gorge','v_eagle','v_camp','l_shore','l_reeds','l_village','l_ruinsub','r_court','r_market'].slice(0, n); const tr = await import('/src/game/transfer.ts'); localStorage.setItem('pamir_shadow_slot_0', mk({ room: 'c_market', time: 60 * 60 * 9, visited: rooms(3) })); const b = tr.collectBundle(); localStorage.setItem('pamir_shadow_slot_0', mk({ room: 'r_court', time: 60 * 60 * 171, visited: rooms(17), abilities: ['dash', 'wall', 'hook'], bosses: ['serpent', 'dev'], maxHp: 7 })); window.__b = b; __dev.open('title'); })()",
      ),
      await wait(p, 300),
      await p.evaluate(
        "(() => { const t = __game.scene; t.mainPick('Перенос прогресса'); t.transfer.offer(window.__b); })()",
      ),
      wait(p, 500)
    ),
  },
  {
    name: '104_transfer_copy_fallback',
    query: '',
    run: async (p) => (
      await p.evaluate(
        "(() => { const mk = (o) => JSON.stringify({ version: 3, ...o }); const rooms = (n) => ['c_start','c_alley','c_market','c_roof','c_sewer','c_depot','c_antenna','v_pass','v_gorge','v_eagle','v_camp','l_shore','l_reeds','l_village','l_ruinsub','r_court','r_market'].slice(0, n); localStorage.setItem('pamir_shadow_slot_0', mk({ room: 'l_shore', time: 60 * 60 * 95, visited: rooms(17), abilities: ['dash', 'wall'] })); __dev.open('title'); })()",
      ),
      await wait(p, 300),
      await p.evaluate("__game.scene.mainPick('Перенос прогресса')"),
      await wait(p, 300),
      await p.evaluate("(() => { const tr = __game.scene.transfer; tr.openField('show', tr.link); })()"),
      wait(p, 500)
    ),
  },
  {
    name: '21_achievements',
    query: '',
    run: async (p) => (await dev(p, (d) => d.open('achievements')), wait(p, 500)),
  },
  // жители: галерея портретов, настроения, фигурки крупно, фрески
  {
    name: 'npc_portraits',
    query: 'room=c_teahouse',
    run: async (p) => (await gallery(p, 'faces'), wait(p, 300)),
  },
  {
    name: 'npc_moods',
    query: 'room=c_teahouse',
    run: async (p) => (await gallery(p, 'moods'), wait(p, 300)),
  },
  {
    name: 'npc_figures',
    query: 'room=c_teahouse',
    run: async (p) => (await gallery(p, 'figures'), wait(p, 300)),
  },
  {
    name: 'npc_poses1',
    query: 'room=c_teahouse',
    run: async (p) => (await gallery(p, 'poses1'), wait(p, 300)),
  },
  {
    name: 'npc_poses2',
    query: 'room=c_teahouse',
    run: async (p) => (await gallery(p, 'poses2'), wait(p, 300)),
  },
  {
    name: 'npc_frescoes',
    query: 'room=r_frescoes',
    run: async (p) => (await gallery(p, 'frescoes'), wait(p, 300)),
  },
  {
    name: 'npc_frescoes2',
    query: 'room=r_frescoes',
    run: async (p) => (await gallery(p, 'frescoes2'), wait(p, 300)),
  },
  {
    name: 'npc_frescoes3',
    query: 'room=r_frescoes',
    run: async (p) => (await gallery(p, 'frescoes3'), wait(p, 300)),
  },
  npcRoom('npc_w_bazaar', 'c_bazaar', 14, 14),
  npcRoom('npc_w_teahouse', 'c_teahouse', 17, 14),
  npcRoom('npc_w_village', 'l_village', 11, 10),
  npcRoom('npc_w_market', 'r_market', 11, 14),
  npcRoom('npc_w_finds', 'r_market', 35, 14),
  npcRoom('npc_w_kishlak', 'p_kishlak', 9, 14),
  npcRoom('npc_w_camp', 'p_camp', 16, 14),
  npcRoom('npc_w_star', 'p_star', 17, 8),
  npcRoom('npc_w_fisher', 'v_camp', 17, 14),
  npcRoom('npc_w_spring', 'v_spring', 9, 14),
  npcRoom('npc_w_caves', 'k_bats', 9, 14),
  npcRoom('npc_w_gate', 'h_gate', 11, 14),
  npcRoom('npc_w_ranger', 't_camp', 10, 14),
  npcRoom('npc_w_umed', 'a_camp', 8, 14),
  {
    name: 'npc_w_fresco',
    query: 'room=r_frescoes&ab=all',
    run: async (p) => (
      await p.evaluate(
        "(() => { __dev.tp('r_frescoes', 8, 14); const p = __dev.play(); p.banner = null; p.save.frescoes.push('ruins_hall_a'); })()",
      ),
      wait(p, 1200)
    ),
  },
  {
    name: 'npc_fresco_modal',
    query: 'room=r_frescoes',
    run: async (p) => (await wait(p, 600), await dev(p, (d) => d.open('fresco:ruins_temple')), wait(p, 1200)),
  },
  {
    name: 'npc_dialog_talk',
    query: 'room=c_teahouse',
    run: async (p) => (await wait(p, 600), await dev(p, (d) => d.open('npc:bobo')), wait(p, 900)),
  },
  { name: 'hud_17_pc_ui125', query: 'room=c_roof&ab=all', run: async (p) => (await p.evaluate("(() => { const p = __dev.play(); p.banner = null; __game.settings.uiScale = 1.25; p.save.maxHp = 8; p.hp = 6; p.light = 2.5; p.save.coins = 214; })()"), await wait(p, 900), await p.evaluate("(() => __dev.play().toastMsg('Держи R на земле — свет затянет рану.', '#ffb0c8'))()"), wait(p, 400)) },
  { name: 'hud_18_phone_fps_lamp', query: 'room=r_well', phone: true, run: async (p) => (await touchOn(p), await p.evaluate("(() => { __dev.tp('r_well', 22, 13); __dev.play().banner = null; __game.settings.showFps = true; })()"), wait(p, 900)) },
  // ── стражи вне песни крупным планом (xboss_*)
  xduel('xboss_boar_idle', 't_den', 'left', '', 0, 40),
  xduel('xboss_boar_paw', 't_den', 'left', '', 1, 16),
  xduel('xboss_boar_run', 't_den', 'left', '', 1, 44),
  xduel('xboss_boar_dig', 't_den', 'left', '', 2, 33),
  xduel('xboss_boar_tusk', 't_den', 'left', '', 3, 23),
  xduel('xboss_boar_squeal', 't_den', 'left', 'b.phase = 2;', 4, 40),
  xduel('xboss_boar_dazed', 't_den', 'left', '', 5, 30),
  xduel('xboss_boar_p3', 't_den', 'left', "b.hp = Math.round(b.maxHp * 0.2); st('', 60);", 0, 30),
  xduel('xboss_boar_death', 't_den', 'left', 'b.die(p);', -1, 200),
  xduel('xboss_albasty_idle', 't_heart', 'right', '', 0, 62, 3, 10),
  xduel('xboss_albasty_swoop', 't_heart', 'right', '', 1, 52, 3, 10),
  xduel('xboss_albasty_wisps', 't_heart', 'right', '', 2, 50, 3, 10),
  xduel('xboss_albasty_sink', 't_heart', 'right', '', 3, 16, 3, 10),
  xduel('xboss_albasty_spikes', 't_heart', 'right', '', 4, 40, 3, 10),
  xduel('xboss_albasty_tired', 't_heart', 'right', '', 6, 30, 3, 10),
  xduel('xboss_albasty_p3', 't_heart', 'right', "b.hp = Math.round(b.maxHp * 0.2); st('', 60);", 0, 30, 3, 10),
  xduel('xboss_albasty_death', 't_heart', 'right', 'b.die(p);', -1, 120, 3, 10),
  xduel('xboss_khurshed_idle', 'a_fold', 'left', '', 0, 30, 54, 14, 160),
  xduel('xboss_khurshed_squat', 'a_fold', 'left', '', 1, 20, 54, 14, 160),
  xduel('xboss_khurshed_air', 'a_fold', 'left', '', 1, 48, 54, 14, 160),
  xduel('xboss_khurshed_flat', 'a_fold', 'left', '', 1, 120, 54, 14, 160),
  xduel('xboss_khurshed_crook', 'a_fold', 'left', 'b.phase = 2;', 2, 40, 54, 14, 160),
  xduel('xboss_khurshed_whistle', 'a_fold', 'left', '', 3, 30, 54, 14, 160),
  xduel('xboss_khurshed_flock', 'a_fold', 'left', '', 3, 100, 54, 14, 400),
  xduel('xboss_khurshed_roll', 'a_fold', 'left', '', 4, 50, 54, 14, 160),
  xduel('xboss_khurshed_dazed', 'a_fold', 'left', '', 5, 30, 54, 14, 160),
  xduel('xboss_khurshed_toss', 'a_fold', 'left', 'b.phase = 2;', 7, 30, 54, 14, 160),
  xduel('xboss_khurshed_toss2', 'a_fold', 'left', 'b.phase = 2;', 7, 17, 54, 14, 160),
  xduel('xboss_khurshed_bump', 'a_fold', 'left', '', 8, 20, 54, 14, 160),
  xduel('xboss_khurshed_tea', 'a_fold', 'left', 'b.hp = Math.round(b.maxHp * 0.5);', 9, 52, 54, 14, 160),
  xduel('xboss_khurshed_p3', 'a_fold', 'left', "b.hp = Math.round(b.maxHp * 0.2); st('', 60);", 0, 30, 54, 14, 160),
  xduel('xboss_khurshed_giveup', 'a_fold', 'left', 'b.die(p);', -1, 300, 54, 14, 160),
  xduel('xboss_sheep_run', 'a_fold', 'left', '', 3, 110, 54, 14, 70, "window.__focus = p.ents.filter((e) => e.horned !== undefined && !e.dead).sort((a, c) => Math.abs(a.cx - p.player.cx) - Math.abs(c.cx - p.player.cx))[0];"),
  xduel('xboss_sheep_toss', 'a_fold', 'left', 'b.phase = 3;', 7, 40, 54, 14, 90, "window.__focus = p.ents.find((e) => e.floor !== undefined && !e.dead);"),
  { name: 'xboss_khurshed_tea', zoom: 200, query: 'room=a_fold&ab=all&hd=4', run: async (p) => (await p.evaluate("(() => { __dev.play().save.flags['boss:khurshed'] = 1; __dev.tp('a_fold', 30, 14); __dev.play().banner = null; })()"), wait(p, 1400)) },
  // ── герой крупно: лист кадров на трёх фонах и раскадровки движений в разных зонах ──
  { name: 'hero_sheet1', query: 'room=c_roof', run: (p) => heroSheet(p, 0) },
  { name: 'hero_sheet2', query: 'room=c_roof', run: (p) => heroSheet(p, 50) },
  { name: 'hero_sheet3', query: 'room=c_roof', run: (p) => heroSheet(p, 100) },
  heroZones('hero_zones_idle', "[['', 40]]"),
  heroZones('hero_zones_run', "[['right', 26]]"),
  heroStrip('hero_wall_varzob', 'v_wall', 14, 14, "[['', 10], ['left', 8]]", "[" + "['left+jump', 3], ".repeat(5) + "['left', 3], ".repeat(2) + "['left+jump', 3], ".repeat(4) + "['left', 4], ".repeat(5) + "['right+jump', 2], ['right+jump', 2], ['right+jump', 3], ['right', 3], ['right', 3], ['right', 3], ['', 3], ['', 3]]", 60),
  heroStrip('hero_flip_camp', 'v_camp', 18, 14, "[['', 20]]", "[['jump', 2], ['jump', 4], ['jump', 4], ['jump', 4], ['', 2], ['jump', 1], ['jump', 2], ['jump', 2], ['jump', 2], ['jump', 2], ['jump', 2], ['jump', 2], ['jump', 2], ['', 3], ['', 3], ['', 3], ['', 3], ['', 3], ['', 3], ['', 3], ['', 3], ['', 3], ['', 3], ['', 3]]", 60),
  heroStrip('hero_hook_bridge', 'p_bridge', 2, 14, "[['', 30], ['right', 8]]", "[['right+dash', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right+dash', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2], ['right', 2]]", 70),
  heroStrip('hero_die_sit', 'c_teahouse', 0, 0, "[['', 30]]", "[['', 1, \"p.player.state = 'sit'; p.player.anim = 'hero_sit'; p.player.animT = 0;\"], ['', 30], ['', 30], ['', 30], ['', 30], ['', 30], ['', 40], ['', 40], ['', 40], ['', 40], ['', 40], ['', 40], ['', 1, \"p.player.state = 'normal'; p.hp = 1; p.damage(1, p.player.cx + 10);\"], ['', 6], ['', 6], ['', 6], ['', 6], ['', 6], ['', 6], ['', 8], ['', 8], ['', 8], ['', 10], ['', 10]]", 60),
  heroStrip('hero_swim_lake', 'l_tunnel', 10, 9, "[['', 20]]", "[" + "['right', 3], ".repeat(8) + "['right+jump', 3], ".repeat(4) + "['', 4], ".repeat(6) + "['left', 3], ".repeat(6) + "]", 60),
  heroStrip('hero_heavy_camp', 'v_camp', 20, 14, "[['', 30]]", "[['attack', 20], ['attack', 20], ['attack', 12], ['', 1], ['', 1], ['', 1], ['', 2], ['', 2], ['', 3], ['', 4], ['', 14], ['right', 6], ['right+dash', 1], ['attack', 1], ['', 1], ['', 2], ['', 2], ['', 3], ['', 4], ['', 16], ['cast', 1], ['', 2], ['', 4], ['', 8]]", 90, "__dev.play().light = 5;"),
  heroStrip('hero_idle_lake', 'l_village', 0, 0, "[['', 20]]", "[['', 300], " + "['', 10], ".repeat(7) + "['', 349], " + "['', 10], ".repeat(4) + "['', 371], " + "['', 12], ".repeat(8) + "]", 50),
  heroStrip('hero_run_roof', 'c_roof', 0, 0, "[['', 20]]", "[['right', 4], ['right', 3], ['right', 3], ['right', 3], ['right', 3], ['right', 3], ['right', 3], ['right', 3], ['right', 3], ['right', 3], ['right', 3], ['right', 3], ['', 2], ['', 2], ['', 2], ['', 2], ['left', 2], ['left', 2], ['left', 2], ['left', 2], ['left', 3], ['left', 3], ['left', 3], ['left', 3]]"),
  heroStrip('hero_jump_caves', 'k_chasm', 0, 0, "[['', 20]]", "[['jump', 1], ['jump+right', 3], ['jump+right', 3], ['jump+right', 3], ['jump+right', 3], ['jump+right', 3], ['right', 3], ['right', 3], ['right', 3], ['right', 3], ['right', 3], ['right', 3], ['right', 3], ['', 3], ['', 3], ['', 3], ['', 3], ['', 3], ['', 3], ['', 4], ['', 6], ['', 6], ['', 6], ['', 6]]"),
  heroStrip('hero_combo_snow', 'p_road', 0, 0, "[['', 20]]", "[['attack', 1], ['', 2], ['', 2], ['', 2], ['', 2], ['attack', 1], ['', 2], ['', 2], ['', 2], ['', 2], ['attack', 1], ['', 2], ['', 2], ['', 2], ['', 2], ['', 4], ['up+attack', 1], ['up', 2], ['up', 2], ['up', 3], ['', 10], ['jump', 6], ['down+attack', 2], ['down', 3]]", 80),
  heroStrip('hero_dash_market', 'c_market', 0, 0, "[['', 20]]", "[['dash', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 2], ['', 2], ['', 2], ['', 2], ['attack', 50], ['attack', 4], ['', 2], ['', 2], ['', 2], ['', 2], ['', 2], ['', 2], ['', 30], ['', 40], ['', 40], ['', 40]]"),
  // стены, земля, средний план и предметы по зонам
  ...(
    [
      ['env_city_facade', 'c_roof', 20, 9],
      ['env_city_market', 'c_market', 30, 14],
      ['env_varzob_strata', 'v_wall', 16, 14],
      ['env_lake_cliffs', 'l_cliffs', 15, 10],
      ['env_ruins_frieze', 'r_court', 15, 9],
      ['env_caves_veins', 'k_glow', 15, 11],
      ['env_pamir_ice', 'p_kishlak', 15, 14],
      ['env_hisor_tower', 'h_tower', 15, 9],
      ['env_tugai_edge', 't_edge', 4, 14],
      ['env_asht_salt', 'a_salt', 30, 11],
      ['env_spikes', 'v_gorge', 9, 12],
    ] as const
  ).map(([name, room, tx, ty]): Shot => ({
    name,
    query: `room=${room}&ab=all`,
    run: async (p) => (await p.evaluate(`(() => { __dev.tp('${room}', ${tx}, ${ty}); const p = __dev.play(); p.banner = null; p.toast = null; })()`), await wait(p, 1200), p.evaluate(`(() => { const p = __dev.play(); p.banner = null; p.toast = null; })()`)),
  })),
  // враги: галереи по зонам (покой, телеграф, атака, удар), гибель
  ...MOB_SHOTS(),
  // переходы и баннер: цикл остановлен, кадр рисуется в нужный момент анимации
  { name: 'hud_19_wipe', query: 'room=v_foot&ab=all', run: async (p) => (await wait(p, 600), await p.evaluate("(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.roomFade = 5; p.fadeDir = 'r'; __game.render(1); })()"), wait(p, 50)) },
  { name: 'hud_20_iris', query: 'room=l_village&ab=all', run: async (p) => (await wait(p, 600), await p.evaluate("(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.roomFade = 15; p.fadeDir = ''; __game.render(1); })()"), wait(p, 50)) },
  { name: 'hud_21_banner_reveal', query: 'room=v_foot&ab=all', run: async (p) => (await wait(p, 600), await p.evaluate("(() => { __loop.stop(); const p = __dev.play(); p.banner.t = 22; __game.render(1); })()"), wait(p, 50)) },
  { name: 'hud_22_banner_gleam', query: 'room=p_road&ab=all', run: async (p) => (await wait(p, 600), await p.evaluate("(() => { __loop.stop(); const p = __dev.play(); p.banner.t = 64; __game.render(1); })()"), wait(p, 50)) },
  { name: 'hud_23_phone_wipe_up', query: 'room=c_roof&ab=all', phone: true, run: async (p) => (await touchOn(p), await wait(p, 600), await p.evaluate("(() => { __loop.stop(); const p = __dev.play(); p.banner = null; p.roomFade = 4; p.fadeDir = 'u'; __game.render(1); })()"), wait(p, 50)) },
  // пейзажи зон: фон, атмосфера, свет и вода
  { name: 'bg_city', query: 'room=c_roof&ab=all', run: scenic },
  { name: 'bg_city_antenna', query: 'room=c_antenna&ab=all', run: scenic },
  { name: 'bg_varzob', query: 'room=v_river&ab=all', run: scenic },
  { name: 'bg_varzob_falls', query: 'room=v_falls&ab=all', run: scenic },
  { name: 'bg_lake', query: 'room=l_shore&ab=all', run: scenic },
  { name: 'bg_lake_cave', query: 'room=l_cave&ab=all', run: scenic },
  { name: 'bg_ruins', query: 'room=r_court&ab=all', run: scenic },
  { name: 'bg_caves', query: 'room=k_chasm&ab=all', run: scenic },
  { name: 'bg_caves_glow', query: 'room=k_glow&ab=all', run: scenic },
  { name: 'bg_pamir', query: 'room=p_road&ab=all', run: scenic },
  { name: 'bg_hisor', query: 'room=h_wall&ab=all', run: scenic },
  { name: 'bg_tugai', query: 'room=t_edge&ab=all', run: scenic },
  { name: 'bg_asht', query: 'room=a_trail&ab=all', run: scenic },
  { name: 'ui_install_ios', query: '', run: async (p) => (await dev(p, (d) => d.open('title')), await wait(p, 300), await p.evaluate("(() => { const t = __game.scene; t.page = 'install'; t.installKind = 'ios'; t.t = 60; })()"), wait(p, 300)) },
  { name: 'ui_install_menu', query: '', run: async (p) => (await dev(p, (d) => d.open('title')), await wait(p, 300), await p.evaluate("(() => { const t = __game.scene; t.page = 'install'; t.installKind = 'menu'; t.t = 230; })()"), wait(p, 300)) },
  { name: 'ui_journal_stats_early', query: 'room=c_bazaar', run: async (p) => (await dev(p, (d) => d.open('pause')), await wait(p, 300), await p.evaluate("(() => { const m = __dev.play().modal; m.page = 'journal'; m.tab = 4; })()"), wait(p, 400)) },
  { name: 'ui_journal_flip', query: 'room=c_bazaar&ab=all', run: async (p) => (await p.evaluate("(() => { const f = __dev.play().save.flags; for (const k of ['talk:r1', 'talk:b1', 'talk:z1']) f[k] = 1; __dev.open('pause'); })()"), await wait(p, 300), await p.evaluate("(() => { const m = __dev.play().modal; m.page = 'journal'; m.tab = 1; })()"), await wait(p, 400), await p.evaluate("(() => { __dev.play().modal.tab = 2; })()"), wait(p, 70)) },
  { name: 'ui_shop_talk', query: 'room=c_bazaar', run: async (p) => (await p.evaluate("(() => { const p = __dev.play(); p.save.coins = 40; __dev.open('shop'); })()"), await wait(p, 300), await p.keyboard.press('Enter'), wait(p, 250)) },
  { name: 'ui_phone_install', query: '', phone: true, run: async (p) => (await wait(p, 600), await p.keyboard.press('Enter'), await wait(p, 300), await p.evaluate("(() => { const t = __game.scene; t.page = 'install'; t.installKind = 'menu'; t.t = 80; })()"), wait(p, 300)) },
  // стражи песни крупно: каждая фаза, телеграфы, удары, гибель, интро и победа
  ...bossSet('serpent', 'c_boss', [
    ['p1', 0, 70],
    ['aim', 1, 30],
    ['ram', 1, 46],
    ['stun', 4, 12],
    ['grid', 5, 62, 'b.phase = 2;'],
    ['p2', 0, 90, P2],
    ['p3', 0, 90, P3],
    ['death', 0, 60, DIE],
    ['death_late', 0, 260, DIE],
  ]),
  ...bossSet('dev', 'v_bridge', [
    ['p1', 0, 50],
    ['slam_tell', 1, 22],
    ['slam_air', 1, 44],
    ['throw', 2, 34],
    ['charge_tell', 3, 22],
    ['charge', 3, 40],
    ['roll', 5, 44],
    ['p2', 0, 90, P2],
    ['p3', 0, 90, P3],
    ['death', 0, 120, DIE],
  ]),
  ...bossSet('nahang', 'l_deep', [
    ['p1', 0, 60],
    ['ram_tell', 1, 26],
    ['ram', 1, 48],
    ['bubbles', 2, 34],
    ['swirl', 4, 110],
    ['p2', 0, 90, P2],
    ['p3', 0, 90, P3],
    ['death', 0, 120, DIE],
  ]),
  ...bossSet('bronze', 'r_boss', [
    ['p1', 0, 60],
    ['lit', 0, 30, 'b.litT = 90;'],
    ['slash_tell', 1, 26],
    ['slash', 1, 42],
    ['bolts', 2, 44],
    ['slam', 3, 34],
    ['gaze', 4, 72, 'b.phase = 2;'],
    ['ram_tell', 5, 24],
    ['ram', 5, 44],
    ['stuck', 5, 110],
    ['leap', 7, 44, 'b.phase = 2;'],
    ['leap_land', 7, 62, 'b.phase = 2;'],
    ['p2', 0, 90, P2],
    ['p3', 0, 90, P3 + ' b.litT = 90;'],
    ['death', 0, 120, DIE],
  ]),
  ...bossSet('dark', 'k_boss', [
    ['p1', 0, 60],
    ['tentacles', 1, 76],
    ['orbs', 2, 40],
    ['blink', 3, 30],
    ['moths', 4, 70],
    ['p2', 0, 90, P2],
    ['p3', 0, 90, P3],
    ['death', 0, 120, DIE],
  ]),
  ...bossSet('leopard', 'p_peak', [
    ['p1', 0, 40],
    ['pounce_tell', 1, 20],
    ['pounce', 1, 38],
    ['pounce_apex', 1, 47],
    ['pounce_fall', 1, 58],
    ['pounce_land', 1, 70],
    ['icicles_tell', 2, 18],
    ['icicles', 2, 50],
    ['dash_tell', 3, 18],
    ['dash', 3, 40],
    ['dash2', 3, 45],
    ['ice_tell', 5, 18],
    ['ice', 5, 58],
    ['tired', 4, 42],
    ['p2', 0, 90, P2],
    ['p3', 0, 90, P3],
    ['death', 0, 120, DIE],
  ]),
  ...bossSet('shadow', 'h_throne', [
    ['p1', 0, 40],
    ['dash', 1, 28],
    ['dive', 2, 36],
    ['cast', 3, 32],
    ['twins', 7, 64],
    ['p2', 0, 260, P2 + ' b.rise = 0.5;'],
    ['p3', 0, 120, P3 + ' b.rise = 1;'],
    ['rain', 6, 80, P3 + ' b.rise = 1; b.phase = 3;'],
    ['hand', 0, 40, P2 + ' b.rise = 1; b.handT = 0; b.phase = 2;'],
    ['death', 0, 120, DIE + ' b.rise = 1;'],
  ]),
  intro('boss_intro_serpent', 'c_boss', 70),
  intro('boss_intro_shadow', 'h_throne', 110),
  {
    name: 'boss_victory_early',
    query: 'room=c_boss&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); __dev.tp('c_boss', 20, 14); const p = __dev.play(); p.banner = null;
        __dev.drive([['', 250]]); p.bossActive.die(p); __dev.drive([['', 300]]); p.toast = null; __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  // шторки смены сцены (fadeTo): на середине и почти сомкнутые
  { name: 'hud_24_scene_curtain', query: 'room=l_village&ab=all', run: async (p) => (await wait(p, 600), await p.evaluate("(() => { __loop.stop(); const p = __dev.play(); p.banner = null; __game.fadeTo(20, () => {}); __game.fadeT = 10; __game.render(1); })()"), wait(p, 50)) },
  { name: 'hud_25_phone_curtain', query: 'room=c_roof&ab=all', phone: true, run: async (p) => (await touchOn(p), await wait(p, 600), await p.evaluate("(() => { __loop.stop(); const p = __dev.play(); p.banner = null; __game.fadeTo(20, () => {}); __game.fadeT = 18; __game.render(1); })()"), wait(p, 50)) },
  // жители на телефоне: «!» и подписи из слоя меток рядом с кнопками
  { ...npcRoom('hud_26_phone_village', 'l_village', 11, 10), phone: true, run: async (p) => (await touchOn(p), npcRoom('', 'l_village', 11, 10).run(p)) },
  { ...npcRoom('hud_27_phone_bazaar', 'c_bazaar', 14, 14), phone: true, run: async (p) => (await touchOn(p), npcRoom('', 'c_bazaar', 14, 14).run(p)) },
  // ── жители, что переезжают по ходу сюжета (npc_m_*): Рафик по чайханам и пятеро «переселенцев»
  npcMoved('npc_m_rafik_varzob', 'v_camp', 6, 14, []),
  npcMoved('npc_m_rafik_lake', 'l_shore', 20, 14, ['dev']),
  npcMoved('npc_m_rafik_caves', 'k_entry', 6, 14, ['dev', 'nahang']),
  npcMoved('npc_m_rafik_pamir', 'p_kishlak', 7, 14, ['dev', 'nahang', 'dark']),
  npcMoved('npc_m_rafik_gate', 'h_gate', 15, 14, ['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard']),
  npcMoved('npc_m_spelunker_teahouse', 'c_teahouse', 17, 14, ['dark']),
  npcMoved('npc_m_baliqchi_pier', 'l_pier', 18, 10, ['nahang']),
  npcMoved('npc_m_alpinist_star', 'p_star', 7, 14, ['leopard']),
  npcMoved('npc_m_bolo_camp', 'p_camp', 22, 14, ['dark']),
  barFill('boss_bar_fill', false, 14),
  barFill('boss_bar_fill_phone', true, 14),
  barFill('boss_bar_full_phone', true, 60),
  { ...intro('boss_intro_phone', 'h_throne', 110), phone: true, run: async (p) => (await touchOn(p), await intro('', 'h_throne', 110).run(p)) },
  { name: 'ui_map_goal', query: 'room=c_bazaar', run: async (p) => (await p.evaluate("(() => { const p = __dev.play(); p.banner = null; p.save.visited = __dev.rooms().filter((id) => id.startsWith('c_')).slice(0, 9); __dev.open('map'); })()"), wait(p, 900)) },
  { name: 'ui_map_goal_edge', query: 'room=v_camp&ab=all', run: async (p) => (await p.evaluate("(() => { const s = __dev.play().save; s.abilities = ['dash', 'pogo', 'wall', 'swim']; s.flags['boss:serpent'] = 1; s.flags['boss:dev'] = 1; })()"), await p.evaluate(UI_MAP), await wait(p, 500), await p.keyboard.press('Enter'), wait(p, 900)) },
  { name: 'ui_phone_map_early', query: 'room=c_bazaar', phone: true, run: async (p) => (await p.evaluate(UI_TOUCH), await p.evaluate("(() => { const p = __dev.play(); p.banner = null; p.save.visited = __dev.rooms().filter((id) => id.startsWith('c_')).slice(0, 6); __dev.open('map'); })()"), wait(p, 900)) },
  { name: 'ui_ending_cast', query: 'room=h_throne', run: async (p) => (await dev(p, (d) => d.open('ending:true')), await wait(p, 300), await dev(p, (d) => d.skip(2760)), wait(p, 300)) },
  { name: 'ui_ending_cast2', query: 'room=h_throne', run: async (p) => (await dev(p, (d) => d.open('ending:true')), await wait(p, 300), await dev(p, (d) => d.skip(2920)), wait(p, 300)) },
  { name: 'ui_ending_cast3', query: 'room=h_throne', run: async (p) => (await dev(p, (d) => d.open('ending:true')), await wait(p, 300), await dev(p, (d) => d.skip(3080)), wait(p, 300)) },
  { name: 'ui_ending_guards', query: 'room=h_throne', run: async (p) => (await dev(p, (d) => d.open('ending:true')), await wait(p, 300), await dev(p, (d) => d.skip(3240)), wait(p, 300)) },
  { name: 'ui_ending_summary_late', query: 'room=h_throne', run: async (p) => (await dev(p, (d) => d.open('ending:plain')), await wait(p, 300), await dev(p, (d) => d.skip(4000)), wait(p, 300)) },
  // второй круг стражей вне песни
  xduel('xboss2_albasty_hurt', 't_heart', 'right', '', 0, 40, 3, 10, 80, 'b.hurtT = 14;'),
  xduel('xboss2_albasty_spikes', 't_heart', 'right', '', 4, 44, 3, 10, 80),
  xduel('xboss2_albasty_grin', 't_heart', 'right', '', 2, 40, 3, 10, 80),
  xduel('xboss2_albasty_rage', 't_heart', 'right', '', 4, 14, 3, 10, 80),
  xduel('xboss2_boar_fall1', 't_den', 'left', 'b.die(p);', -1, 75),
  xduel('xboss2_boar_fall2', 't_den', 'left', 'b.die(p);', -1, 88),
  xduel('xboss2_boar_fall3', 't_den', 'left', 'b.die(p);', -1, 100),
  xduel('xboss2_boar_fall4', 't_den', 'left', 'b.die(p);', -1, 125),
  // рисунок финала без вспышек базового стража: dyingT вручную
  xduel('xboss2_boar_roll', 't_den', 'left', '', -1, 2, 54, 14, 70, 'b.dyingT = 26; b.renderFx = () => {}; b.flashT = 0;'),
  xduel('xboss2_boar_down', 't_den', 'left', '', -1, 2, 54, 14, 70, 'b.dyingT = 53; b.renderFx = () => {}; b.flashT = 0;'),
  // подброшенная овца после приземления: та же пушистая, что в руках у чабана
  xduel('xboss2_sheep_landed', 'a_fold', 'left', 'b.phase = 3;', 7, 120, 54, 14, 90, "window.__focus = p.ents.find((e) => e.fluffy && !e.dead);"),
  // стражи на телефоне: полоса HP стража, тач-кнопки, новые фоны
  xphone('xboss2_phone_boar', 't_den', 54, 14, 'left', 4, 50),
  xphone('xboss2_phone_albasty', 't_heart', 3, 10, 'right', 2, 50),
  xphone('xboss2_phone_khurshed', 'a_fold', 54, 14, 'left', 3, 120),
  // ── герой, второй круг: листы новых кадров, отбитие, удары в воде, подъём из чайханы, призрак, туман ──
  {
    name: 'hero_parry_camp',
    query: 'room=v_camp&ab=all',
    run: async (p) => {
      await p.evaluate(`(async () => { const I = await import('/src/game/entities/items.ts'); window.__ShotE = I.Shot; })()`);
      const fire = "const S = window.__ShotE; const s = new S(p.player.cx + 46, p.player.cy - 2, -2.6, 0, 0, '#ff3d8b'); s.px = s.x; s.py = s.y; p.ents.push(s);";
      await heroStrip('hero_parry_camp', 'v_camp', 20, 14, "[['right', 2], ['', 30]]", `[['', 1, "${fire}"], ['', 2], ['', 2], ['attack', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['', 2], ['', 2], ['', 2], ['', 2], ['', 3], ['', 3], ['', 4], ['', 4, "${fire}"], ['', 3], ['', 2], ['attack', 1], ['', 1], ['', 2], ['', 2]]`, 56).run(p);
    },
  },
  heroStrip('hero_swim_atk_lake', 'l_tunnel', 10, 9, "[['', 20], ['right', 10]]", "[['right', 2], ['attack', 1], ['', 1], ['', 1], ['', 2], ['', 2], ['', 3], ['attack', 1], ['', 1], ['', 1], ['', 2], ['', 2], ['', 3], ['attack', 1], ['', 1], ['', 1], ['', 2], ['', 2], ['', 3], ['up+attack', 1], ['up', 3], ['', 6], ['down+attack', 1], ['down', 3]]", 60),
  heroStrip('hero_standup_tea', 'c_teahouse', 0, 0, "[['', 30]]", "[['', 1, \"p.player.state = 'sit'; p.player.anim = 'hero_sit'; p.player.animT = 0;\"], ['', 20], ['', 20], ['', 1, \"p.player.state = 'normal';\"], ['', 2], ['', 2], ['', 2], ['', 2], ['', 2], ['', 2], ['', 2], ['', 2], ['', 2], ['', 2], ['', 2], ['', 2], ['', 2], ['', 3], ['', 3], ['', 10], ['right', 3], ['right', 3], ['right', 3], ['', 10]]", 50),
  {
    name: 'hero_ghost_roof',
    query: 'room=c_roof&ab=all',
    run: async (p) => {
      // записать свой забег, вернуть героя назад и смотреть, как его повторяет призрак
      await p.evaluate(`(async () => { const G = await import('/src/game/ghost.ts'); __loop.stop(); __dev.tp('c_roof'); const p = __dev.play(); p.banner = null; p.toast = null;
        __dev.drive([['', 20]]); const g = new G.GhostTrail(); const t0 = p.save.time;
        const rec = (k, n) => { for (let i = 0; i < n; i++) { __dev.drive([[k, 1]]); const pl = p.player; g.record(p.save.time, p.def.id, pl.x + pl.body.w / 2, pl.y + pl.body.h, pl.anim, pl.facing); } };
        rec('right', 18); rec('right+jump', 14); rec('right', 16); rec('', 8); rec('left', 20); rec('left+jump', 12); rec('left', 10); rec('', 60);
        __dev.tp('c_roof'); __dev.drive([['', 4]]); p.save.time = t0 + 4; p.ghost = g; __game.settings.ghost = true; })()`);
      await heroStrip('hero_ghost_roof', 'c_roof', 0, 0, "[['', 1]]", "[" + "['', 4], ".repeat(24) + "]", 120).run(p);
    },
  },
  heroRead('hero_read_fog', "[['', 30]]"),
  heroRead('hero_read_fog_run', "[['', 20], ['right', 16]]"),
  mobGallery('hero_scale_city', 'c_market', 14, 14, [['knight', -6, 0, 'i'], ['crawler', -3, 0, 'i'], ['drone', 3, 2, 'i'], ['shield', 5, 0, 'i']], 0, [110, 122, 260, 146]),
  mobGallery('hero_scale_hisor', 'h_hall', 14, 14, [['golem', -6, 0, 'i'], ['wolf', -3, 0, 'i'], ['guardian', 3, 0, 'i'], ['wisp', 6, 2, 'i']], 0, [110, 95, 260, 146]),
  // телефон: достижение во время боя — с зазором под полосой стража
  {
    name: 'hud_28_phone_boss_ach',
    query: 'room=c_boss&ab=all',
    phone: true,
    run: async (p) => {
      await touchOn(p);
      await barFill('', true, 30).run(p);
      await p.evaluate(`(() => { const p = __dev.play(); p.toastMsg('★ Достижение: Без единой царапины');
        for (let i = 0; i < 24; i++) { __dev.drive([['', 1]]); __game.render(1); } })()`);
      await wait(p, 50);
    },
  },
  // телефон: кабан у левого края под стиком, торговец под кнопками — элементы управления бледнеют
  {
    ...xphone('hud_29_phone_boar_veil', 't_den', 54, 14, 'left', 4, 50),
    run: async (p) => {
      await xphone('', 't_den', 54, 14, 'left', 4, 50).run(p);
      await p.evaluate(`(() => { const p = __dev.play(); const b = p.bossActive; b.x = Math.round(p.cam.x) + 30; b.px = b.x;
        for (let i = 0; i < 40; i++) __game.render(1); })()`);
      await wait(p, 50);
    },
  },
  {
    name: 'hud_30_phone_bazaar_veil',
    query: 'room=c_bazaar&ab=all',
    phone: true,
    run: async (p) => {
      await touchOn(p);
      await p.evaluate(`(() => { __dev.tp('c_bazaar', 19, 14); const p = __dev.play(); p.banner = null; p.toast = null; })()`);
      await wait(p, 1500);
      await p.evaluate(`(() => { const p = __dev.play(); p.banner = null; p.toast = null; })()`);
      await wait(p, 60);
    },
  },
  // третий круг: космы после удара и после кольев, кабан в тёмном логове, финал без лучей поверх переворота
  xduel('xboss3_albasty_afterhit', 't_heart', 'right', "b.onHit(p, 1, 1, 'melee'); st('', 10); b.onHit(p, 1, -1, 'melee');", -1, 6, 3, 10, 80),
  xduel('xboss3_albasty_afterspikes', 't_heart', 'right', '', 4, 66, 3, 10, 80),
  xduel('xboss3_boar_den', 't_den', 'left', '', 0, 40, 54, 14, 160),
  xduel('xboss3_boar_roll', 't_den', 'left', 'b.die(p);', -1, 92),
  xduel('xboss3_boar_landed', 't_den', 'left', 'b.die(p);', -1, 116),
  xduel('xboss3_boar_glow', 't_den', 'left', 'b.die(p);', -1, 150),
  // фоны на слабой машине (1×): подделка отражений, без свечения
  { name: 'bg_lake_1x', query: 'room=l_shore&ab=all&hd=1', run: scenic },
  { name: 'bg_swamp_1x', query: 'room=t_swamp&ab=all&hd=1', run: scenic },
  { name: 'bg_city_1x', query: 'room=c_roof&ab=all&hd=1', run: scenic },
  // погода-события: кадр в разгар грозы (вспышка молнии) и метели
  { name: 'bg_city_storm', query: 'room=c_roof&ab=all', run: (p) => weatherShot(p, 6010) },
  { name: 'bg_city_storm_rain', query: 'room=c_market&ab=all', run: (p) => weatherShot(p, 6040) },
  { name: 'bg_pamir_blizzard', query: 'room=p_road&ab=all', run: (p) => weatherShot(p, 4400) },
  // житель под лучом света: лучи идут за фигурами
  { name: 'bg_ruins_npc', query: 'room=r_market&ab=all', run: scenic },
  // чайхана, зубцы Хисора под небом, рассыпанные монеты и тилля
  ...(
    [
      ['env_chaykhana', 'p_camp', 11, 14, ''],
      ['env_hisor_gate', 'h_gate', 6, 14, ''],
      ['env_coins', 'k_root', -1, -1, 'CoinCache'],
    ] as const
  ).map(([name, room, tx, ty, open]): Shot => ({
    name,
    query: `room=${room}&ab=all`,
    run: async (p) => {
      await p.evaluate(`(() => { __dev.tp('${room}'); let p = __dev.play(); const e = p.ents.find((e) => e.constructor.name === '${open}');
        if (e) __dev.tp('${room}', Math.floor((e.x + e.w / 2) / 16) + 5, Math.floor((e.y + e.h - 1) / 16)); else __dev.tp('${room}', ${tx}, ${ty});
        p = __dev.play(); p.ents.find((e) => e.constructor.name === '${open}')?.open(p); p.banner = null; p.toast = null; })()`);
      await wait(p, 1200);
      await p.evaluate(`(() => { const p = __dev.play(); p.banner = null; p.toast = null; })()`);
    },
  })),
  // гибель по шагам: начало, середина, перед вспышкой, карточка победы поверх следов
  ...(
    [
      ['serpent', 'c_boss'],
      ['dev', 'v_bridge'],
      ['nahang', 'l_deep'],
      ['bronze', 'r_boss'],
      ['dark', 'k_boss'],
      ['leopard', 'p_peak'],
      ['shadow', 'h_throne'],
    ] as const
  ).flatMap(([b, room]) => [30, 70, 104, 150].map((n) => attack(`boss_${b}_die${String(n).padStart(3, '0')}`, room, 0, n, DIE + (b === 'shadow' ? ' b.rise = 1; b.phase = 3;' : '')))),
  // первые кадры карточки «Победа»: не спорит ли она с хвостом эффектов гибели
  ...([['serpent', 'c_boss'], ['dev', 'v_bridge'], ['nahang', 'l_deep'], ['bronze', 'r_boss'], ['dark', 'k_boss'], ['leopard', 'p_peak']] as const).map(([b, room]) =>
    attack(`boss_${b}_won`, room, 0, 34, DIE + " for (let i = 0; i < 900 && !p.victory; i++) st('', 1);")),
  // последние кадры замаха (windup ≈ 2): виден ли «вот сейчас» до удара
  ...([
    ['serpent', 'c_boss', [1, 5]],
    ['dev', 'v_bridge', [1, 2, 3, 5]],
    ['nahang', 'l_deep', [1, 2, 4]],
    ['bronze', 'r_boss', [1, 2, 3, 4]],
    ['dark', 'k_boss', [1, 2, 3, 4]],
    ['leopard', 'p_peak', [1, 2, 3, 5]],
    ['shadow', 'h_throne', [1, 2, 3, 6, 7]],
  ] as const).flatMap(([b, room, states]) =>
    states.map((s) => attack(`boss_${b}_cue${s}`, room, 0, 0, (b === 'shadow' ? 'b.rise = 1;' + (s === 6 ? ' ' + P3 + ' b.phase = 3;' : '') : '') +
      ` b.setState(${s}); b.tell(30); for (let i = 0; i < 40 && b.windup > 2; i++) st('', 1);`))),
  // четвёртый круг: блик «вот сейчас» за кадры до удара (cue базового стража)
  xduel('xboss4_boar_cue', 't_den', 'left', '', 1, 26, 54, 14, 120),
  xduel('xboss4_albasty_cue', 't_heart', 'right', '', 4, 26, 3, 10, 120),
  xduel('xboss4_khurshed_cue', 'a_fold', 'left', '', 2, 12, 54, 14, 160, 'b.windup = 3;'),
  xduel('xboss4_khurshed_cue_flop', 'a_fold', 'left', '', 1, 12, 54, 14, 160, 'b.windup = 2;'),
  // герой за силуэтами переднего плана: вокруг него они полупрозрачны; пещерные натёки вместо «шипов»
  { name: 'fg_hole_varzob', query: 'room=v_wall&ab=all', run: (p) => heroAt(p, 'v_wall', 16, 14) },
  { name: 'fg_caves_bats', query: 'room=k_bats&ab=all', run: (p) => heroAt(p, 'k_bats', 9, 14) },
  { name: 'fg_caves_glow', query: 'room=k_glow&ab=all', run: scenic },
];

/** Полоса стража наливается после интро: кадры гоняются с отрисовкой каждого, как в игре. */
function barFill(name: string, phone: boolean, after: number): Shot {
  return {
    name,
    query: 'room=c_boss&ab=all',
    phone,
    run: async (p) => {
      if (phone) await touchOn(p);
      await p.evaluate(`(() => { __loop.stop(); __dev.tp('c_boss', 20, 14); const p = __dev.play(); p.banner = null;
        let seen = false, n = 0;
        for (let i = 0; i < 600; i++) { __dev.drive([['', 1]]); __game.render(1); if (p.bossIntro) seen = true; else if (seen && ++n >= ${after}) break; }
        p.toast = null; __game.render(1); })()`);
      await wait(p, 50);
    },
  };
}


/** Герой в комнатах с низовым туманом, неоном и тёмным тоном: читается ли он поверх них. */
function heroRead(name: string, steps: string): Shot {
  return {
    name,
    query: 'room=c_roof&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const crop = ${CROP}; const c = document.querySelector('#game'); const sheet = document.createElement('canvas'); sheet.width = c.width; sheet.height = c.height;
        const rooms = [['c_roof', 0, 0], ['c_boss', 20, 14], ['c_antenna', 0, 0], ['k_glow', 0, 0], ['h_wall', 0, 0], ['h_hall', 14, 14]];
        const cw = c.width / 3, ch = c.height / 2;
        rooms.forEach(([id, tx, ty], i) => { if (tx) __dev.tp(id, tx, ty); else __dev.tp(id); const p = __dev.play(); p.banner = null; p.toast = null; p.save.maxHp = 14; p.hp = 14;
          __dev.drive(${steps}); p.banner = null; p.toast = null; __game.render(1); crop(sheet, (i % 3) * cw, Math.floor(i / 3) * ch, cw - 2, ch - 2, 80, 67.5); });
        const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sheet, 0, 0); })()`);
      await wait(p, 50);
    },
  };
}

/** Набор сцен одного стража: [суффикс, состояние, кадров, подготовка]. */
function bossSet(boss: string, room: string, list: [string, number, number, string?][]): Shot[] {
  return list.map(([s, state, frames, pre]) => attack(`boss_${boss}_${s}`, room, state, frames, pre ?? ''));
}

/** Крупный план стража (shots/zoom/): кадр 320×200 вокруг него — смотреть детали рисунка. */
async function zoomBoss(page: Page, name: string): Promise<void> {
  const at = (await page.evaluate(`(() => { const p = __dev.play(); const b = p.bossActive; if (!b) return null;
    return { x: (b.cx - p.cam.x) / 480, y: (b.cy - p.cam.y) / 270 }; })()`)) as { x: number; y: number } | null;
  const r = await page.locator('#game').boundingBox();
  if (!at || !r) return;
  const w = Math.min(320, r.width);
  const h = Math.min(200, r.height);
  const x = Math.max(r.x, Math.min(r.x + r.width - w, r.x + at.x * r.width - w / 2));
  const y = Math.max(r.y, Math.min(r.y + r.height - h, r.y + at.y * r.height - h / 2));
  mkdirSync('shots/zoom', { recursive: true });
  await page.screenshot({ path: `shots/zoom/${name}.png`, clip: { x, y, width: w, height: h } });
}

/** Интро стража: через сколько кадров после пробуждения снять кадр. */
function intro(name: string, room: string, frames: number): Shot {
  return {
    name,
    query: `room=${room}&ab=all`,
    run: async (p) => {
      await p.evaluate(`(async () => { const { arenaEntry } = await import('/src/ui/bossrush.ts'); __loop.stop();
        let p = __dev.play(); p.loadRoom('${room}', arenaEntry('${room}')); p.banner = null;
        const st = (k, n) => __dev.drive([[k, n]]);
        for (let i = 0; i < 400 && !p.bossActive; i++) st(p.player.cx < p.map.pw / 2 ? 'right' : 'left', 1);
        st('', ${frames}); p.toast = null; __game.render(1); })()`);
      await wait(p, 50);
    },
  };
}


/**
 * Галерея врагов: в комнату ставятся враги по списку [вид, dx, dy над полом, поза].
 * Поза: i — покой, w — телеграф, a — атака, h — получил удар, d — гибель (несколько кадров спустя).
 */
function mobGallery(name: string, room: string, tx: number, ty: number, list: [string, number, number, string][], after = 0, clip?: [number, number, number, number]): Shot {
  return {
    name,
    clip,
    query: `room=${room}&ab=all`,
    run: async (p) => {
      await p.evaluate(`(async () => { const E = await import('/src/game/entities/enemies.ts'); await import('/src/game/entities/flock.ts'); const I = await import('/src/game/entities/items.ts');
        __loop.stop(); __dev.tp('${room}', ${tx}, ${ty}); const p = __dev.play(); p.banner = null; p.toast = null; p.save.maxHp = 14; p.hp = 14;
        __dev.drive([['', 10]]);
        p.ents = p.ents.filter((e) => !(e instanceof E.Enemy) || e.constructor.name === 'Sheep');
        const solid = (c, r) => p.map.solidRect(c * 16, r * 16, 16, 16);
        const ground = (c) => { for (let r = ${ty} - 4; r < ${ty} + 8; r++) if (!solid(c, r) && solid(c, r + 1)) return r; return ${ty}; };
        const list = ${JSON.stringify(list)}; const made = [];
        for (const [k, dx, dy, pose] of list) {
          const c = ${tx} + dx; const e = new E.ENEMY_TYPES[k](p, c, ground(c) - dy);
          e.px = e.x; e.py = e.y; e.animT = (c * 7) % 30; e.t = e.animT; p.ents.push(e); made.push([e, pose]);
        }
        for (const [e, pose] of made) {
          e.facing = e.cx < p.player.cx ? 1 : -1;
          if (pose === 'w') { e.setState(1); e.windup = 12; e.stateT = 20; if (e.anim === 'bat_hang') e.anim = 'bat'; if (e.anim === 'spitter0') e.anim = 'spitter1'; }
          if (pose === 'a') { e.setState(2); e.stateT = 4; if (e.anim === 'bat_hang') e.anim = 'bat'; if (e.anim === 'knight') e.anim = 'knight_atk'; if (e.anim === 'wolf') e.anim = 'wolf_leap'; if (e.anim === 'hopper0') e.anim = 'hopper1'; if (e.anim === 'shield') e.anim = 'shield1'; }
          if (pose === 'h') { e.flashT = 4; e.squash = 0.7; }
          if (pose === 'd') e.die(p);
          if (pose === 'p') { const cols = ['#ff3d8b', '#7ff0e0', '#9ad8ff', '#ff6a2a', '#fff3c4']; cols.forEach((col, i) => { const s = new I.Shot(e.cx - 3 + e.facing * (14 + i * 14), e.y - 4 - (i % 2) * 8, e.facing * 2.5, i === 2 ? 1 : 0, 0, col); s.life = i * 3; s.friendly = i === 4; s.px = s.x; s.py = s.y; p.ents.push(s); }); }
        }
        for (let i = 0; i < ${after}; i++) { p.parts.update(); for (const c of p.corpses) { c.t++; c.x += c.vx; c.vx *= 0.86; } p.time++; }
        __game.render(1); })()`);
      await wait(p, 50);
    },
  };
}

/** Две половины галереи крупным планом (снизу кадра, где стоят враги). */
function zoomed(g: Shot): Shot[] {
  return [
    { ...g, name: g.name.replace('mob_', 'mobz_') + '_l', clip: [0, 115, 240, 135] },
    { ...g, name: g.name.replace('mob_', 'mobz_') + '_r', clip: [240, 115, 240, 135] },
  ];
}

/** Лист кадров врагов крупно: каждый кадр на тёмном и на светлом фоне. */
function mobSheet(name: string, zone: string, types: string[], sc = 3): Shot {
  return {
    name,
    query: 'room=c_market',
    run: async (p) => {
      await p.evaluate(`(async () => { const M = await import('/src/gfx/enemysprites.ts'); __loop.stop();
        const c = document.querySelector('#game'); const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
        g.fillStyle = '#2a2833'; g.fillRect(0, 0, c.width, c.height);
        const sc = ${sc}; let y = 4;
        for (const t of ${JSON.stringify(types)}) {
          const k = M.mobKit(t, '${zone}'); const fr = Object.values(k.f).flat();
          const rh = Math.max(...fr.map((f) => f.h)) * sc + 4;
          let x = 4;
          for (const f of fr) {
            g.fillStyle = '#0a0712'; g.fillRect(x - 2, y - 2, f.w * sc + 4, rh);
            g.drawImage(f.src, f.x, f.y, f.w, f.h, x, y, f.w * sc, f.h * sc);
            g.fillStyle = '#b8b4c0'; g.fillRect(x - 2, y + rh, f.w * sc + 4, rh);
            g.drawImage(f.src, f.x, f.y, f.w, f.h, x, y + rh + 2, f.w * sc, f.h * sc);
            x += f.w * sc + 6;
          }
          y += rh * 2 + 6;
        } })()`);
      await wait(p, 50);
    },
  };
}

function MOB_SHOTS(): Shot[] {
  const G: Shot[] = [
    mobGallery('mob_city', 'c_market', 14, 14, [['crawler', -9, 0, 'i'], ['crawler', -6, 0, 'h'], ['drone', -3, 2, 'i'], ['drone', 3, 2, 'w'], ['bat', 6, 2, 'a'], ['hopper', 9, 0, 'w'], ['crawler', 12, 0, 'd']], 8),
    mobGallery('mob_varzob', 'v_river', 17, 14, [['hopper', -9, 0, 'i'], ['hopper', -6, 0, 'w'], ['spitter', -3, 0, 'i'], ['spitter', 3, 0, 'w'], ['eagle', 6, 2, 'i'], ['eagle', 10, 3, 'w'], ['bat', 12, 2, 'a']]),
    mobGallery('mob_ruins', 'r_hall1', 14, 14, [['crawler', -9, 0, 'i'], ['guardian', -6, 0, 'i'], ['guardian', -2, 0, 'w'], ['shield', 3, 0, 'i'], ['shield', 6, 0, 'a'], ['wisp', 9, 2, 'i'], ['turret', 12, 0, 'w']]),
    mobGallery('mob_caves', 'k_crystal', 14, 14, [['cbug', -9, 0, 'i'], ['cbug', -6, 0, 'w'], ['lurker', -3, 0, 'i'], ['lurker', 3, 0, 'w'], ['wisp', 6, 2, 'i'], ['bat', 9, 3, 'i'], ['bat', 12, 2, 'a']]),
    mobGallery('mob_pamir', 'p_road', 14, 14, [['wolf', -9, 0, 'i'], ['wolf', -5, 0, 'w'], ['wolf', 4, 1, 'a'], ['eagle', 8, 2, 'i'], ['eagle', 11, 3, 'w']]),
    mobGallery('mob_hisor', 'h_hall', 14, 14, [['knight', -8, 0, 'i'], ['knight', -4, 0, 'a'], ['golem', 5, 0, 'i'], ['golem', 10, 0, 'w']]),
    mobGallery('mob_tugai', 't_reeds', 14, 14, [['crawler', -9, 0, 'i'], ['hopper', -6, 0, 'i'], ['spitter', -3, 0, 'w'], ['swarm', 4, 2, 'i'], ['wolf', 8, 0, 'i'], ['bat', 11, 2, 'i']]),
    mobGallery('mob_under', 'x_hall', 8, 14, [['static', -4, 0, 'i'], ['static', -1, 0, 'w'], ['echo', 3, 3, 'i'], ['echo', 6, 3, 'w'], ['pixel', 9, 2, 'i'], ['pixel', 12, 2, 'w']]),
    mobGallery('mob_asht', 'a_orchard', 34, 14, [['ram', -8, 0, 'i'], ['ram', -3, 0, 'w'], ['wolf', 4, 0, 'i'], ['hopper', 7, 0, 'w'], ['eagle', 10, 2, 'i']]),
    mobGallery('mob_lake', 'l_reeds', 13, 14, [['crab', -8, 0, 'i'], ['crab', -4, 0, 'w'], ['jelly', 4, 2, 'i'], ['jelly', 8, 2, 'a'], ['fish', 11, 1, 'i']]),
    mobGallery('mob_shots', 'k_crystal', 14, 14, [['spitter', -9, 0, 'p'], ['turret', 3, 0, 'p']]),
    mobGallery('mob_death', 'c_market', 14, 14, [['crawler', -8, 0, 'd'], ['drone', -4, 2, 'd'], ['guardian', 3, 0, 'd'], ['cbug', 7, 0, 'd'], ['wolf', 10, 0, 'd']], 6),
  ];
  return [
    mobSheet('mob_sheet_a', 'city', ['crawler', 'drone', 'spitter', 'hopper', 'bat']),
    mobSheet('mob_sheet_b', 'ruins', ['shield', 'guardian', 'turret', 'wisp', 'gnat']),
    mobSheet('mob_sheet_c', 'lake', ['fish', 'jelly', 'crab']),
    mobSheet('mob_sheet_d', 'caves', ['lurker', 'cbug', 'bat', 'wisp']),
    mobSheet('mob_sheet_e', 'pamir', ['wolf', 'eagle']),
    mobSheet('mob_sheet_f', 'hisor', ['golem', 'knight'], 2),
    mobSheet('mob_sheet_g', 'pamir', ['eagle', 'wolf', 'lurker', 'knight'], 2),
    ...G,
    ...G.flatMap(zoomed),
    swarmScene('mob_swarm_tugai', 't_reeds', 14, 14),
    swarmScene('mob_swarm_caves', 'k_crystal', 14, 14),
  ];
}

/** Стая мошкары в движении: несколько секунд её собственного полёта, крупно. */
function swarmScene(name: string, room: string, tx: number, ty: number): Shot {
  return {
    name,
    clip: [120, 125, 240, 135],
    query: `room=${room}&ab=all`,
    run: async (p) => {
      await p.evaluate(`(async () => { const E = await import('/src/game/entities/enemies.ts');
        __loop.stop(); __dev.tp('${room}', ${tx}, ${ty}); const p = __dev.play(); p.banner = null; p.toast = null;
        __dev.drive([['', 10]]);
        p.ents = p.ents.filter((e) => !(e instanceof E.Enemy));
        const a = new E.ENEMY_TYPES.swarm(p, ${tx} - 4, ${ty} - 3); const b = new E.ENEMY_TYPES.swarm(p, ${tx} + 5, ${ty} - 4); p.ents.push(a, b);
        for (let i = 0; i < 80; i++) { p.time++; for (const e of p.ents) if (e instanceof E.Enemy) { e.update(p); e.px = e.x; e.py = e.y; } }
        __game.render(1); })()`);
      await wait(p, 50);
    },
  };
}


/** Как сцена «крупный план» видит героя: участок вокруг него, растянутый без сглаживания. */
const CROP = `(sheet, cx0, cy0, cw, ch, zw, zh) => { const c = document.querySelector('#game'); const p = __dev.play(); const s = c.width / 480;
  const x = (p.player.cx - p.cam.rx(1)) * s; const y = (p.player.cy - 3 - p.cam.ry(1)) * s; const w = zw * s, h = zh * s;
  const g = sheet.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(x - w / 2), Math.round(y - h / 2), w, h, cx0, cy0, cw, ch); }`;

/** Раскадровка: прогнать кадры шагами и сложить вид героя крупно в сетку 6×4. */
function heroStrip(name: string, room: string, tx: number, ty: number, pre: string, seq: string, zw = 44, setup = ''): Shot {
  const tp = setup + (tx || ty ? `__dev.tp('${room}', ${tx}, ${ty});` : '');
  return {
    name,
    query: `room=${room}&ab=all`,
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); ${tp} const p = __dev.play(); p.save.maxHp = 14; p.hp = 14; p.banner = null; p.toast = null;
        const crop = ${CROP}; const c = document.querySelector('#game'); const sheet = document.createElement('canvas'); sheet.width = c.width; sheet.height = c.height;
        const sg = sheet.getContext('2d'); sg.fillStyle = '#000'; sg.fillRect(0, 0, c.width, c.height);
        __dev.drive(${pre}); const seq = ${seq}; const cw = c.width / 6, ch = c.height / 4;
        seq.forEach((st, i) => { if (st[2]) new Function('p', st[2])(p); __dev.drive([[st[0], st[1]]]); p.banner = null; p.toast = null; __game.render(1); crop(sheet, (i % 6) * cw, Math.floor(i / 6) * ch, cw - 2, ch - 2, ${zw}, ${zw * 0.818}); });
        const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sheet, 0, 0); })()`);
      await wait(p, 50);
    },
  };
}

/** Герой крупно в шести зонах: читается ли он на любом фоне. */
function heroZones(name: string, steps: string): Shot {
  return {
    name,
    query: 'room=c_roof&ab=all',
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); const crop = ${CROP}; const c = document.querySelector('#game'); const sheet = document.createElement('canvas'); sheet.width = c.width; sheet.height = c.height;
        const rooms = [['c_market', 0, 0], ['k_chasm', 0, 0], ['p_road', 0, 0], ['r_hall1', 0, 0], ['l_village', 0, 0], ['t_reeds', 14, 14]];
        const cw = c.width / 3, ch = c.height / 2;
        rooms.forEach(([id, tx, ty], i) => { if (tx) __dev.tp(id, tx, ty); else __dev.tp(id); const p = __dev.play(); p.banner = null; p.toast = null; p.save.maxHp = 14; p.hp = 14;
          __dev.drive(${steps}); p.banner = null; p.toast = null; __game.render(1); crop(sheet, (i % 3) * cw, Math.floor(i / 3) * ch, cw - 2, ch - 2, 80, 67.5); });
        const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sheet, 0, 0); })()`);
      await wait(p, 50);
    },
  };
}

/** Все кадры героя на тёмном, снежном и неоновом фоне. */
async function heroSheet(p: Page, from: number): Promise<void> {
  await p.evaluate(`(async () => { __loop.stop(); const { getAtlas } = await import('/src/gfx/atlas.ts'); const at = getAtlas();
    const c = document.querySelector('#game'); const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    const names = [...at.frames.keys()].filter((n) => n.startsWith('hero_')).slice(${from}, ${from} + 50);
    const k = 3, cols = 10, cw = c.width / cols, chh = c.height / 5; const bgs = ['#0a0612', '#dfe7ef', '#3b0f4f', '#12304a'];
    for (let r = 0; r * chh < c.height; r++) { g.fillStyle = bgs[r % bgs.length]; g.fillRect(0, r * chh, c.width, chh); }
    g.font = '9px monospace'; g.textBaseline = 'top';
    names.forEach((n, i) => { const f = at.get(n); const cx = (i % cols) * cw, cy = Math.floor(i / cols) * chh; const row = Math.floor(i / cols);
      g.drawImage(at.canvas, f.x, f.y, f.w, f.h, cx + (cw - f.w * k) / 2, cy + 2, f.w * k, f.h * k);
      g.fillStyle = row % 4 === 1 ? '#333' : '#aaa'; g.fillText(n.replace('hero_', ''), cx + 2, cy + chh - 11); }); })()`);
  await wait(p, 50);
}


/** Включить тач-кнопки, как будто игрок коснулся экрана. */
/** Комната на тач-экране: кнопки видны, баннер зоны убран. */
async function fitRoom(p: Page): Promise<void> {
  await touchOn(p);
  await p.evaluate('(() => { __dev.play().banner = null; })()');
  await wait(p, 900);
}

async function touchOn(p: Page): Promise<void> {
  await p.evaluate(() => {
    const w = window as unknown as { __touch: { active: boolean }; __game: { input: { device: string } } };
    w.__touch.active = true;
    w.__game.input.device = 'touch';
  });
}

/** Блок здоровья: хардкор, часть света, монеты прибывают, лепёшки остывают, одно сердце только что разбилось. */
async function hudStatus(p: Page): Promise<void> {
  await p.evaluate("(() => { const p = __dev.play(); p.banner = null; p.save.maxHp = 7; p.hp = 4; p.light = 1.5; p.save.coins = 120; p.save.flags['q:bread'] = 1; p.save.flags['qt:bread'] = p.save.time + 60 * 15; })()");
  await wait(p, 200);
  await p.evaluate('(() => { const p = __dev.play(); p.save.coins += 37; p.hp = 3; })()');
  await wait(p, 150);
}

/** Худший случай: бой со стражем, подсказка, достижение, табличка, «↑ Действие», таймер поручения. */
async function worstCase(p: Page): Promise<void> {
  if (p.viewportSize()!.width < 900) await touchOn(p);
  await dev(p, (d) => d.tp('c_boss', 20, 14));
  await wait(p, 4200);
  await p.evaluate(`(async () => { const { Sign } = await import('/src/game/entities/items.ts'); const p = __dev.play(); const tx = Math.floor(p.player.cx / 16);
    p.ents.push(new Sign(tx + 1, Math.floor(p.player.bottom / 16) - 1, 'Вывески не кормить. Особенно с зубами.', false));
    p.save.flags['q:bread'] = 1; p.save.flags['qt:bread'] = p.save.time + 60 * 15; p.hp = 2;
    p.toastMsg('★ Достижение: Быстрее такси', '#ffd46b'); })()`);
  await wait(p, 120);
  await p.evaluate("(() => { const p = __dev.play(); p.toastMsg('Пробел — удар. В прыжке Стрелка вниз + Пробел — удар вниз, от врага отскочишь', '#9ae8ff'); })()");
  await wait(p, 500);
}

/** Три слота: город в начале, крепость в середине, пройденная игра в NG+. */
const UI_SLOTS = `(() => { const mk = (o) => JSON.stringify({ version: 3, ...o });
  const rooms = (pre, n) => __dev.rooms().filter((id) => pre.some((p) => id.startsWith(p))).slice(0, n);
  localStorage.setItem('pamir_shadow_slot_0', mk({ room: 'v_camp', time: 60 * 60 * 52 + 1800, visited: rooms(['c_', 'v_'], 20), abilities: ['dash', 'pogo'], maxHp: 6, difficulty: 'normal' }));
  localStorage.setItem('pamir_shadow_slot_1', mk({ room: 'h_gate', time: 60 * 60 * 260, visited: rooms(['c_', 'v_', 'l_', 'r_', 'k_', 'p_', 'h_'], 70), abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double'], maxHp: 11, bosses: ['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard'], difficulty: 'hard' }));
  localStorage.setItem('pamir_shadow_slot_2', mk({ room: 'a_camp', time: 60 * 60 * 431, visited: __dev.rooms(), abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double', 'hook'], maxHp: 14, ngPlus: 1, flags: { cleared: 1 }, difficulty: 'easy' }));
  localStorage.setItem('pamir_shadow_last', '1'); __dev.open('title'); })()`;
/** Разведанная половина мира, карта открыта. */
const UI_MAP = `(() => { const p = __dev.play(); p.save.visited = __dev.rooms().filter((id) => ['c_', 'v_', 'l_s', 'l_c', 'l_v', 'r_st', 'r_h'].some((k) => id.startsWith(k)) && !['c_sewer', 'v_eagle', 'c_tower'].includes(id));
  p.save.flags['map:lake'] = 1; p.save.flags['map:secrets'] = 1; p.save.dropped = { room: 'v_gorge', x: 100, y: 100, amount: 40 }; p.banner = null; __dev.open('map'); })()`;
/** Поздняя игра: почти всё разведано, стражи, амулеты, сплиты. */
const UI_LATE = `(() => { const p = __dev.play(); const s = p.save; p.banner = null;
  s.visited = __dev.rooms().filter((id) => !['a_', 't_d', 't_h', 'k_b'].some((k) => id.startsWith(k)));
  for (const b of ['serpent', 'dev', 'nahang', 'bronze', 'leopard', 'boar']) { s.flags['boss:' + b] = 1; s.bosses.push(b); }
  for (const z of ['varzob', 'lake', 'ruins', 'caves', 'pamir', 'hisor', 'tugai']) s.flags['map:' + z] = 1;
  s.splits = { varzob: 60 * 60 * 11, lake: 60 * 60 * 38, ruins: 60 * 60 * 74, caves: 60 * 60 * 102, pamir: 60 * 60 * 140, hisor: 60 * 60 * 171, tugai: 60 * 60 * 190 };
  s.time = 60 * 60 * 205; s.deaths = 17; s.coins = 342; s.maxHp = 11; s.heartShards = 2; s.lightMax = 5;
  s.amulets = ['blade', 'quick', 'long', 'moth', 'lens', 'wick', 'magnet']; s.equipped = ['blade', 'moth']; s.slotsMax = 4;
  s.frescoes = ['varzob_river', 'ruins_watch', 'varzob_spring', 'ruins_temple']; })()`;
/** Телефон: тач-управление включено. */
const UI_TOUCH = `(() => { window.__touch.active = true; __game.input.device = 'touch'; })()`;


/** Житель в своей комнате: герой стоит рядом, баннер зоны убран. */
function npcRoom(name: string, room: string, tx: number, ty: number): Shot {
  return {
    name,
    query: `room=${room}&ab=all`,
    run: async (p) => {
      await p.evaluate(
        `(() => { __dev.tp('${room}', ${tx}, ${ty}); const p = __dev.play(); p.banner = null; p.toast = null; })()`,
      );
      await wait(p, 1500);
      await p.evaluate(`(() => { const p = __dev.play(); p.banner = null; p.toast = null; p.parts.clear(); })()`);
      await wait(p, 60);
    },
  };
}

/** Комната с жителями после побед над стражами: кто куда перебрался (флаги ставятся до входа в комнату). */
function npcMoved(name: string, room: string, tx: number, ty: number, beats: string[]): Shot {
  const flags = JSON.stringify(beats);
  return {
    name,
    query: `room=${room}&ab=all`,
    run: async (p) => {
      await p.evaluate(
        `(() => { const s = __dev.play().save; for (const b of ${flags}) s.flags['boss:' + b] = true; __dev.tp('${room}', ${tx}, ${ty}); const p = __dev.play(); p.banner = null; p.toast = null; })()`,
      );
      await wait(p, 1500);
      await p.evaluate(`(() => { const p = __dev.play(); p.banner = null; p.toast = null; })()`);
      await wait(p, 60);
    },
  };
}

/**
 * Витрина жителей поверх игры: портреты пиксель в пиксель, настроения и рты, фигурки во всех позах, фрески.
 * Окно — обычная модалка, поэтому всё рисуется тем же кодом, что и в игре.
 */
async function gallery(
  page: Page,
  kind: 'faces' | 'moods' | 'figures' | 'poses1' | 'poses2' | 'frescoes' | 'frescoes2' | 'frescoes3',
): Promise<void> {
  await page.waitForTimeout(600);
  await page.evaluate(`(async () => {
    const P = await import('/src/gfx/portraits.ts');
    const L = await import('/src/game/lore.ts');
    const N = await import('/src/game/entities/npcs.ts');
    const F = await import('/src/gfx/font.ts');
    await N.registerCast();
    const p = __dev.play(); p.banner = null; p.toast = null;
    const ids = ['hero', ...Object.keys(L.NPCS)];
    const kind = '${kind}';
    let t = 0;
    p.modal = { done: false, update() { t++; }, render(ctx) {
      ctx.fillStyle = '#0b0714'; ctx.fillRect(0, 0, 480, 270);
      ctx.imageSmoothingEnabled = false;
      if (kind === 'faces') {
        ids.forEach((id, i) => {
          const x = 8 + (i % 8) * 59, y = 6 + Math.floor(i / 8) * 88;
          const c = P.getPortrait(id, 40, false, 'calm');
          if (c) ctx.drawImage(c, x, y, 48, 48);
          const c2 = P.getPortrait(id, 40, true, L.NPCS[id] ? 'wow' : 'happy');
          if (c2) ctx.drawImage(c2, x + 12, y + 50, 24, 24);
          F.drawText(ctx, id === 'bobo' ? 'Бобо' : (L.NPCS[id]?.name ?? 'Курьер').split(/[ ,]/).pop(), x + 24, y + 76, { align: 'center', color: L.NPCS[id]?.color ?? '#3fe0d0' });
        });
      } else if (kind === 'moods') {
        const who = ['bobo', 'bolo', 'umed', 'guard'];
        const moods = ['calm', 'happy', 'wow', 'sad', 'ask'];
        who.forEach((id, r) => {
          moods.forEach((m, k) => {
            const c = P.getPortrait(id, 40, false, m);
            if (c) ctx.drawImage(c, 6 + k * 50, 6 + r * 66, 48, 48);
          });
          [0, 1, 2].forEach((mo, k) => {
            const c = P.getPortrait(id, mo === 0 ? 3 : 40 + [0, 4, 8][mo], mo > 0, 'calm');
            if (c) ctx.drawImage(c, 262 + k * 50, 6 + r * 66, 48, 48);
          });
          F.drawText(ctx, L.NPCS[id].name.split(' ').pop(), 446, 26 + r * 66, { align: 'center', color: L.NPCS[id].color });
        });
        F.drawText(ctx, 'спокойно · рад · удивлён · грустит · спрашивает      моргнул · говорит', 240, 258, { align: 'center', color: '#8a7aa8' });
      } else if (kind === 'figures' || kind === 'poses1' || kind === 'poses2') {
        N.npcGallery(ctx, kind === 'figures' ? 0 : kind === 'poses1' ? 1 : 2);
      } else {
        // фрески: четыре крупно (как в окне), справа все девять в размере стены
        const fs = Object.keys(L.FRESCOES);
        const off = kind === 'frescoes' ? 0 : kind === 'frescoes2' ? 4 : 8;
        fs.slice(off, off + 4).forEach((id, i) => ctx.drawImage(N.frescoArt(id), 4 + (i % 2) * 164, 4 + Math.floor(i / 2) * 124));
        fs.forEach((id, i) => ctx.drawImage(N.frescoArt(id, 40, 30), 336 + (i % 3) * 46, 8 + Math.floor(i / 3) * 36));
        F.drawText(ctx, '160×120 в окне,', 404, 130, { align: 'center', color: '#8a7aa8' });
        F.drawText(ctx, '40×30 на стене', 404, 142, { align: 'center', color: '#8a7aa8' });
      }
    } };
  })()`);
}


/**
 * Крупный план стража вне песни: войти, разбудить, подойти, выполнить pre (там доступны p, b, st),
 * включить приём state (-1 — не трогать) и прогнать кадры. Кадр в HD×4, вырезка вокруг стража.
 */
function xduel(name: string, room: string, walk: string, pre: string, state: number, frames: number, tx = 54, ty = 14, zoom = 100, post = ''): Shot {
  return {
    name,
    zoom,
    query: `room=${room}&ab=all&hd=4`,
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); __dev.tp('${room}', ${tx}, ${ty}); const p = __dev.play(); p.save.maxHp = 14; p.hp = 14; p.banner = null;
        const st = (k, n) => __dev.drive([[k, n]]);
        for (let i = 0; i < 400 && !p.bossActive; i++) st('${walk}', 1);
        st('', 170); const b = p.bossActive;
        for (let i = 0; i < 200 && Math.abs(b.cx - p.player.cx) > 110; i++) { b.setState(0); st('${walk}', 1); }
        ${pre}
        if (${state} >= 0) { if (b.begin) b.begin(${state}); else { b.setState(${state}); b.tell(30); } if (b.aim) b.aim(p.player.cx); }
        st('', ${frames}); p.hp = 14; p.toast = null; ${post} __game.render(1); })()`);
      await wait(p, 50);
    },
  };
}

/** То же, что duel, но на телефоне с тач-управлением. */
function xphone(name: string, room: string, tx: number, ty: number, walk: string, state: number, frames: number): Shot {
  const d = duel(name, room, tx, ty, walk, state, frames);
  return { ...d, phone: true, run: async (p) => (await touchOn(p), await d.run(p)) };
}

/** Сцена «бой со стражем вне песни»: войти с нужной стороны, разбудить, включить приём. */
function duel(
  name: string,
  room: string,
  tx: number,
  ty: number,
  walk: string,
  state: number,
  frames: number,
): Shot {
  return {
    name,
    query: `room=${room}&ab=all`,
    run: async (p) => {
      await p.evaluate(`(() => { __loop.stop(); __dev.tp('${room}', ${tx}, ${ty}); const p = __dev.play(); p.save.maxHp = 14; p.hp = 14; p.banner = null;
        const st = (k, n) => __dev.drive([[k, n]]);
        for (let i = 0; i < 400 && !p.bossActive; i++) st('${walk}', 1);
        st('', 170); const b = p.bossActive;
        for (let i = 0; i < 200 && Math.abs(b.cx - p.player.cx) > 150; i++) { b.setState(0); st('${walk}', 1); }
        if (b.begin) b.begin(${state}); else { b.setState(${state}); b.tell(30); } if (b.aim) b.aim(p.player.cx); st('', ${frames}); p.hp = 14; __game.render(1); })()`);
      await wait(p, 50);
    },
  };
}

/** Сцена «страж проводит приём»: войти на арену, дождаться пробуждения, включить состояние и прогнать кадры. */
function attack(name: string, room: string, state: number, frames: number, pre = '', near = 130): Shot {
  return {
    name,
    query: `room=${room}&ab=all`,
    run: async (p) => {
      await p.evaluate(`(async () => { const { arenaEntry } = await import('/src/ui/bossrush.ts'); __loop.stop();
        let p = __dev.play(); p.save.maxHp = 14; p.loadRoom('${room}', arenaEntry('${room}')); p.hp = 14; p.banner = null;
        const st = (k, n) => __dev.drive([[k, n]]);
        for (let i = 0; i < 400 && !p.bossActive; i++) st(p.player.cx < p.map.pw / 2 ? 'right' : 'left', 1);
        st('', 170); const b = p.bossActive;
        for (let i = 0; i < 260 && Math.abs(b.cx - p.player.cx) > ${near}; i++) st(b.cx > p.player.cx ? 'right' : 'left', 1);
        ${pre} if (${state}) { b.setState(${state}); b.tell(30); } st('', ${frames}); p.hp = 14; __game.render(1); })()`);
      await wait(p, 50);
    },
  };
}

/** Фильтр: подстрока имени или несколько через запятую («01_,02_,ui_»). */
const filters = (process.argv[2] ?? '').split(',').filter(Boolean);
mkdirSync('shots', { recursive: true });
const { server, url } = await startServer();
const browser = await launch();
try {
  const desk = await newPage(browser);
  let big: Page | null = null;
  let phone: Page | null = null;
  const views = new Map<string, Page>();
  for (const s of SHOTS) {
    if (filters.length && !filters.some((f) => s.name.includes(f))) continue;
    if (s.view && !views.has(s.view.join('x'))) {
      const ctx = await browser.newContext({ viewport: { width: s.view[0], height: s.view[1] }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
      const vp = await ctx.newPage();
      vp.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
      views.set(s.view.join('x'), vp);
    }
    if (s.phone && !phone) {
      const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
      phone = await ctx.newPage();
      phone.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
    }
    // крупный план: zoom (вырезка вокруг стража) и clip (вырезка прямоугольника) снимаются в окне 1920×1080
    const page = s.view ? views.get(s.view.join('x'))! : s.phone ? phone! : s.zoom || s.clip ? (big ??= await newPage(browser, 1920, 1080)) : desk;
    await page.goto(url + (s.query ? '?' + s.query : ''));
    // «Быстрее такси» иначе всплывает в каждой сцене с ab=all (рывок выдан телепортом); сцены про достижения — без этого
    await page.evaluate((keep) => {
      localStorage.clear();
      if (!keep) localStorage.setItem('pamir_shadow_ach', JSON.stringify(['dash']));
    }, s.name.includes('achiev') || s.name.includes('ach_'));
    await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev, null, { timeout: 30000 });
    await s.run(page);
    if (s.zoom) {
      // вырезка вокруг стража (или чабана с пиалой): s.zoom логических px по ширине
      const box = (await page.evaluate(`(() => { const p = __dev.play(); const c = document.querySelector('#game').getBoundingClientRect();
        const e = window.__focus ?? p.bossActive ?? p.ents.find((e) => e.label === 'Чаю?') ?? p.player; const k = c.width / 480;
        return { x: c.left + (e.cx - p.cam.x) * k, y: c.top + (e.cy - p.cam.y) * k, k, w: c.width, h: c.height, l: c.left, t: c.top }; })()`)) as { x: number; y: number; k: number; w: number; h: number; l: number; t: number };
      const w = s.zoom * box.k;
      const h = w * 0.62;
      const x = Math.max(box.l, Math.min(box.l + box.w - w, box.x - w / 2));
      const y = Math.max(box.t, Math.min(box.t + box.h - h, box.y - h * 0.55));
      await page.screenshot({ path: `shots/${s.name}.png`, clip: { x, y, width: w, height: h } });
    } else if (s.clip) {
      const b = (await page.locator('#game').boundingBox())!;
      const k = b.width / 480;
      const [x, y, w, h] = s.clip;
      await page.screenshot({ path: `shots/${s.name}.png`, clip: { x: b.x + x * k, y: b.y + y * k, width: w * k, height: h * k } });
    } else await page.locator('#game').screenshot({ path: `shots/${s.name}.png` });
    if (s.name.startsWith('boss_')) await zoomBoss(page, s.name);
    console.log('saved', s.name);
  }
} finally {
  await browser.close();
  await server.close();
}
