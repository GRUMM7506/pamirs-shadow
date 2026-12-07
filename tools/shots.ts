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
  run: (page: Page) => Promise<void>;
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
  await wait(p, 1200);
  await p.evaluate(`(() => { const p = __dev.play(); p.banner = null; p.toast = null; })()`);
  await wait(p, 80);
};

const SHOTS: Shot[] = [
  { name: '01_title', query: '', run: async (p) => wait(p, 1500) },
  { name: '02_title_menu', query: '', run: async (p) => (await wait(p, 600), await p.keyboard.press('Enter'), wait(p, 700)) },
  { name: '03_slots', query: '', run: async (p) => (await wait(p, 600), await p.keyboard.press('Enter'), await wait(p, 300), await p.keyboard.press('Enter'), wait(p, 500)) },
  { name: '04_settings', query: '', run: async (p) => (await dev(p, (d) => d.open('title')), await wait(p, 600), await keys(p, ['ArrowDown', 'ArrowDown', 'Enter']), wait(p, 400)) },
  { name: '05_roof', query: 'play=1', run: async (p) => wait(p, 1500) },
  { name: '06_market', query: 'room=c_market', run: async (p) => wait(p, 1200) },
  { name: '07_boss_intro', query: 'room=c_boss&ab=all', run: async (p) => (await dev(p, (d) => d.tp('c_boss', 20, 14)), wait(p, 1400)) },
  { name: '08_boss_fight', query: 'room=c_boss&ab=all', run: async (p) => (await dev(p, (d) => d.tp('c_boss', 20, 14)), wait(p, 5000)) },
  { name: '09_boss_bridge', query: 'room=v_bridge&ab=all', run: async (p) => (await dev(p, (d) => d.tp('v_bridge', 30, 8)), wait(p, 5000)) },
  { name: '10_boss_bronze', query: 'room=r_boss&ab=all', run: async (p) => (await dev(p, (d) => d.tp('r_boss', 30, 14)), wait(p, 5000)) },
  { name: '11_boss_leopard', query: 'room=p_peak&ab=all', run: async (p) => (await dev(p, (d) => d.tp('p_peak', 30, 14)), wait(p, 5000)) },
  { name: '12_boss_shadow', query: 'room=h_throne&ab=all', run: async (p) => (await dev(p, (d) => d.tp('h_throne', 15, 14)), wait(p, 5000)) },
  { name: '13_dialog', query: 'room=c_teahouse', run: async (p) => (await dev(p, (d) => d.open('npc:bobo')), wait(p, 2500)) },
  { name: '14_shop', query: 'room=c_bazaar', run: async (p) => (await dev(p, (d) => d.open('shop')), wait(p, 600)) },
  { name: '15_fresco', query: 'room=r_frescoes', run: async (p) => (await dev(p, (d) => d.open('fresco:ruins_temple')), wait(p, 900)) },
  { name: '16_bazaar', query: 'room=c_bazaar', run: async (p) => wait(p, 1200) },
  { name: '17_pause', query: 'room=v_camp', run: async (p) => (await dev(p, (d) => d.open('pause')), wait(p, 600)) },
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
  { name: '19_ending', query: 'room=h_throne', run: async (p) => (await dev(p, (d) => d.open('ending:plain')), await wait(p, 300), await dev(p, (d) => d.skip(400)), wait(p, 300)) },
  { name: '20_ending_true', query: 'room=h_throne', run: async (p) => (await dev(p, (d) => d.open('ending:true')), await wait(p, 300), await dev(p, (d) => d.skip(1300)), wait(p, 300)) },
  {
    name: '22_touch',
    query: 'room=v_foot',
    run: async (p) => {
      await p.evaluate(() => {
        const w = window as unknown as { __touch: { active: boolean }; __game: { input: { device: string } } };
        w.__touch.active = true;
        w.__game.input.device = 'touch';
      });
      await wait(p, 800);
    },
  },
  { name: '23_minimap_timer', query: 'room=l_village&ab=all', run: async (p) => (await p.evaluate(() => ((window as unknown as { __game: { settings: { speedrunTimer: boolean } } }).__game.settings.speedrunTimer = true)), wait(p, 1500)) },
  { name: '24_journal', query: 'room=v_camp', run: async (p) => (await dev(p, (d) => { d.flag('talk:b1'); d.flag('talk:f1'); }), await dev(p, (d) => d.open('pause')), await wait(p, 300), await keys(p, ['ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowRight', 'ArrowRight']), wait(p, 400)) },
  { name: '25_gear', query: 'room=v_camp&ab=dash,pogo,wall', run: async (p) => (await dev(p, (d) => d.open('pause')), await wait(p, 300), await keys(p, ['ArrowDown', 'ArrowDown', 'Enter']), wait(p, 400)) },
  { name: '26_photo', query: 'room=l_village', run: async (p) => (await wait(p, 900), await dev(p, (d) => d.open('photo:4')), await wait(p, 300), await p.keyboard.down('ArrowRight'), await wait(p, 600), await p.keyboard.up('ArrowRight'), wait(p, 200)) },
  { name: '27_photo_bw', query: 'room=r_frescoes', run: async (p) => (await wait(p, 900), await dev(p, (d) => d.open('photo:3')), wait(p, 300)) },
  { name: '28_ghost', query: 'room=v_camp', run: async (p) => (await wait(p, 900), await dev(p, (d) => d.ghostDemo()), wait(p, 900)) },
  { name: '29_hint_dash', query: 'room=c_shrine&ab=dash', run: async (p) => (await dev(p, (d) => d.tp('c_shrine', 9, 14)), wait(p, 900)) },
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
      await p.evaluate(`(() => { const p = __dev.play(); p.banner = null; p.toast = null; })()`);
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
  { name: '48_shop_lake', query: 'room=l_village', run: async (p) => (await dev(p, (d) => d.open('shop:lake')), wait(p, 600)) },
  { name: '49_shop_pamir', query: 'room=p_kishlak', run: async (p) => (await dev(p, (d) => d.open('shop:pamir')), wait(p, 600)) },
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
      await p.evaluate(`(() => { const p = __dev.play(); p.save.visited = __dev.rooms().filter((id) => /^(c_|v_|l_|r_st|r_h|p_c|p_r|p_k)/.test(id) && !['l_aqueduct'].includes(id)); __dev.open('travel'); })()`);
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
  { name: '63_tugai_edge', query: 'room=t_edge&ab=all', run: async (p) => (await dev(p, (d) => d.tp('t_edge', 4, 14)), wait(p, 1200)) },
  { name: '64_tugai_reeds', query: 'room=t_reeds&ab=all', run: async (p) => (await dev(p, (d) => d.tp('t_reeds', 14, 14)), wait(p, 1200)) },
  { name: '65_tugai_camp', query: 'room=t_camp&ab=all', run: async (p) => (await dev(p, (d) => d.tp('t_camp', 11, 14)), wait(p, 1200)) },
  { name: '66_tugai_grove', query: 'room=t_poplars&ab=all', run: async (p) => (await dev(p, (d) => d.tp('t_poplars', 28, 14)), wait(p, 1200)) },
  { name: '67_tugai_swamp', query: 'room=t_swamp&ab=all', run: async (p) => (await dev(p, (d) => d.tp('t_swamp', 4, 14)), wait(p, 1200)) },
  { name: '68_tugai_oxbow', query: 'room=t_oxbow&ab=all', run: async (p) => (await dev(p, (d) => d.tp('t_oxbow', 40, 10)), wait(p, 1200)) },
  duel('69_boss_boar', 't_den', 54, 14, 'left', 1, 46),
  duel('70_boss_boar_mud', 't_den', 54, 14, 'left', 2, 62),
  duel('71_boss_albasty', 't_heart', 3, 10, 'right', 2, 50),
  duel('72_boss_albasty_swoop', 't_heart', 3, 10, 'right', 1, 50),
  duel('73_boss_albasty_spikes', 't_heart', 3, 10, 'right', 4, 46),
  // Ашт (2.4): тайная зона, барашки и чабан Хуршед
  { name: '74_asht_trail', query: 'room=a_trail&ab=all', run: async (p) => (await p.evaluate("(() => { __dev.tp('a_trail', 23, 10); __dev.play().banner = null; })()"), wait(p, 1200)) },
  { name: '75_asht_pasture', query: 'room=a_pasture&ab=all', run: async (p) => (await p.evaluate("(() => { __dev.tp('a_pasture', 40, 14); __dev.play().banner = null; })()"), wait(p, 1200)) },
  { name: '76_asht_camp', query: 'room=a_camp&ab=all', run: async (p) => (await p.evaluate("(() => { const s = __dev.play().save; for (const l of ['trail', 'pasture', 'orchard']) s.flags['lamb:' + l] = 1; __dev.tp('a_camp', 10, 14); __dev.play().banner = null; })()"), wait(p, 1200)) },
  { name: '77_asht_orchard', query: 'room=a_orchard&ab=all', run: async (p) => (await p.evaluate("(() => { __dev.tp('a_orchard', 34, 14); __dev.play().banner = null; })()"), wait(p, 1200)) },
  { name: '78_asht_salt', query: 'room=a_salt&ab=all', run: async (p) => (await p.evaluate("(() => { __dev.tp('a_salt', 30, 11); __dev.play().banner = null; })()"), wait(p, 1200)) },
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
  duel('81_boss_khurshed_flop', 'a_fold', 54, 14, 'left', 1, 58),
  duel('82_boss_khurshed_flock', 'a_fold', 54, 14, 'left', 3, 150),
  duel('83_boss_khurshed_roll', 'a_fold', 54, 14, 'left', 4, 44),
  duel('84_boss_khurshed_toss', 'a_fold', 54, 14, 'left', 7, 52),
  { name: '85_khurshed_tea', query: 'room=a_fold&ab=all', run: async (p) => (await p.evaluate("(() => { __dev.play().save.flags['boss:khurshed'] = 1; __dev.tp('a_fold', 30, 14); __dev.play().banner = null; })()"), wait(p, 1200)) },
  // подсказки: длинная переносится и не лезет под мини-карту; с длинным рядом сердец — строкой ниже; табличка у стены — поверх стены
  { name: '86_hint_long', query: 'room=c_roof', run: async (p) => (await p.evaluate("(() => { const p = __dev.play(); p.banner = null; p.toastMsg('Пробел — удар. В прыжке Стрелка вниз + Пробел — удар вниз, от врага отскочишь', '#9ae8ff'); })()"), wait(p, 500)) },
  { name: '87_hint_hearts', query: 'room=c_roof&ab=all', run: async (p) => (await p.evaluate("(() => { const p = __dev.play(); p.banner = null; p.save.maxHp = 14; p.hp = 14; p.toastMsg('Пробел — удар. В прыжке Стрелка вниз + Пробел — удар вниз, от врага отскочишь', '#9ae8ff'); })()"), wait(p, 500)) },
  { name: '88_sign_edge', query: 'room=a_orchard&ab=all', run: async (p) => (await p.evaluate("(() => { __dev.tp('a_orchard', 5, 14); __dev.play().banner = null; })()"), wait(p, 1200)) },
  // 2.5: выбор сложности, тяжёлый удар, конец пути в хардкоре
  { name: '89_difficulty', query: '', run: async (p) => (await p.evaluate("(() => { const t = __game.scene; t.page = 'slots'; t.slotSel = 0; t.pickDifficulty({ ...__dev.play?.()?.save, difficulty: 'normal' }, 'normal'); })()"), wait(p, 400)) },
  { name: '90_heavy_tell', query: 'room=a_fold&ab=all', run: async (p) => (await p.evaluate("(() => { __loop.stop(); __dev.tp('a_fold', 54, 14); const p = __dev.play(); p.save.maxHp = 9; p.hp = 9; p.banner = null; const st = (k, n) => __dev.drive([[k, n]]); for (let i = 0; i < 400 && !p.bossActive; i++) st('left', 1); st('', 170); const b = p.bossActive; for (let i = 0; i < 200 && Math.abs(b.cx - p.player.cx) > 170; i++) { b.setState(0); st('left', 1); } b.begin(4); st('', 14); __game.render(1); })()"), wait(p, 100)) },
  { name: '91_gameover', query: 'room=c_roof&diff=hardcore', run: async (p) => (await p.evaluate("(() => { const p = __dev.play(); p.save.time = 60 * 60 * 47; p.save.bosses = ['serpent', 'dev']; p.endRun(); })()"), wait(p, 3500)) },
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
      await p.evaluate("(() => { const m = __dev.play().modal; m.page = 'journal'; m.tab = 1; m.sub = 0; })()");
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
  // враги: галереи по зонам (покой, телеграф, атака, удар), гибель
  ...MOB_SHOTS(),
];

/**
 * Галерея врагов: в комнату ставятся враги по списку [вид, dx, dy над полом, поза].
 * Поза: i — покой, w — телеграф, a — атака, h — получил удар, d — гибель (несколько кадров спустя).
 */
function gallery(name: string, room: string, tx: number, ty: number, list: [string, number, number, string][], after = 0, clip?: [number, number, number, number]): Shot {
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
          if (pose === 'p') { const cols = ['#ff3d8b', '#c0a8ff', '#9ad8ff', '#ff6a2a', '#fff3c4']; cols.forEach((col, i) => { const s = new I.Shot(e.cx - 3 + e.facing * (14 + i * 14), e.y - 4 - (i % 2) * 8, e.facing * 2.5, i === 2 ? 1 : 0, 0, col); s.life = i * 3; s.friendly = i === 4; s.px = s.x; s.py = s.y; p.ents.push(s); }); }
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
    gallery('mob_city', 'c_market', 14, 14, [['crawler', -9, 0, 'i'], ['crawler', -6, 0, 'h'], ['drone', -3, 2, 'i'], ['drone', 3, 2, 'w'], ['bat', 6, 2, 'a'], ['hopper', 9, 0, 'w'], ['crawler', 12, 0, 'd']], 8),
    gallery('mob_varzob', 'v_river', 17, 14, [['hopper', -9, 0, 'i'], ['hopper', -6, 0, 'w'], ['spitter', -3, 0, 'i'], ['spitter', 3, 0, 'w'], ['eagle', 6, 2, 'i'], ['eagle', 10, 3, 'w'], ['bat', 12, 2, 'a']]),
    gallery('mob_ruins', 'r_hall1', 14, 14, [['crawler', -9, 0, 'i'], ['guardian', -6, 0, 'i'], ['guardian', -2, 0, 'w'], ['shield', 3, 0, 'i'], ['shield', 6, 0, 'a'], ['wisp', 9, 2, 'i'], ['turret', 12, 0, 'w']]),
    gallery('mob_caves', 'k_crystal', 14, 14, [['cbug', -9, 0, 'i'], ['cbug', -6, 0, 'w'], ['lurker', -3, 0, 'i'], ['lurker', 3, 0, 'w'], ['wisp', 6, 2, 'i'], ['bat', 9, 3, 'i'], ['bat', 12, 2, 'a']]),
    gallery('mob_pamir', 'p_road', 14, 14, [['wolf', -9, 0, 'i'], ['wolf', -5, 0, 'w'], ['wolf', 4, 1, 'a'], ['eagle', 8, 2, 'i'], ['eagle', 11, 3, 'w']]),
    gallery('mob_hisor', 'h_hall', 14, 14, [['knight', -8, 0, 'i'], ['knight', -4, 0, 'a'], ['golem', 5, 0, 'i'], ['golem', 10, 0, 'w']]),
    gallery('mob_tugai', 't_reeds', 14, 14, [['crawler', -9, 0, 'i'], ['hopper', -6, 0, 'i'], ['spitter', -3, 0, 'w'], ['swarm', 4, 2, 'i'], ['wolf', 8, 0, 'i'], ['bat', 11, 2, 'i']]),
    gallery('mob_asht', 'a_orchard', 34, 14, [['ram', -8, 0, 'i'], ['ram', -3, 0, 'w'], ['wolf', 4, 0, 'i'], ['hopper', 7, 0, 'w'], ['eagle', 10, 2, 'i']]),
    gallery('mob_lake', 'l_reeds', 13, 14, [['crab', -8, 0, 'i'], ['crab', -4, 0, 'w'], ['jelly', 4, 2, 'i'], ['jelly', 8, 2, 'a'], ['fish', 11, 1, 'i']]),
    gallery('mob_shots', 'k_crystal', 14, 14, [['spitter', -9, 0, 'p'], ['turret', 3, 0, 'p']]),
    gallery('mob_death', 'c_market', 14, 14, [['crawler', -8, 0, 'd'], ['drone', -4, 2, 'd'], ['guardian', 3, 0, 'd'], ['cbug', 7, 0, 'd'], ['wolf', 10, 0, 'd']], 6),
  ];
  return [
    mobSheet('mob_sheet_a', 'city', ['crawler', 'drone', 'spitter', 'hopper', 'bat']),
    mobSheet('mob_sheet_b', 'ruins', ['shield', 'guardian', 'turret', 'wisp', 'gnat']),
    mobSheet('mob_sheet_c', 'lake', ['fish', 'jelly', 'crab']),
    mobSheet('mob_sheet_d', 'caves', ['lurker', 'cbug', 'bat', 'wisp']),
    mobSheet('mob_sheet_e', 'pamir', ['wolf', 'eagle']),
    mobSheet('mob_sheet_f', 'hisor', ['golem', 'knight'], 2),
    ...G,
    ...G.flatMap(zoomed),
  ];
}

/** Сцена «бой со стражем вне песни»: войти с нужной стороны, разбудить, включить приём. */
function duel(name: string, room: string, tx: number, ty: number, walk: string, state: number, frames: number): Shot {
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

const filter = process.argv[2];
mkdirSync('shots', { recursive: true });
const { server, url } = await startServer();
const browser = await launch();
try {
  const small = await newPage(browser);
  let big: Page | null = null;
  for (const s of SHOTS) {
    if (filter && !s.name.includes(filter)) continue;
    const page = s.clip ? (big ??= await newPage(browser, 1920, 1080)) : small;
    await page.goto(url + (s.query ? '?' + s.query : ''));
    await page.evaluate(() => localStorage.clear());
    await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev, null, { timeout: 30000 });
    await s.run(page);
    if (s.clip) {
      const b = (await page.locator('#game').boundingBox())!;
      const k = b.width / 480;
      const [x, y, w, h] = s.clip;
      await page.screenshot({ path: `shots/${s.name}.png`, clip: { x: b.x + x * k, y: b.y + y * k, width: w * k, height: h * k } });
    } else await page.locator('#game').screenshot({ path: `shots/${s.name}.png` });
    console.log('saved', s.name);
  }
} finally {
  await browser.close();
  await server.close();
}
