import { test, expect } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Loop } from '../src/engine/loop';

type W = Window & { __game: Game; __loop: Loop };
test('Atlas opens every region, filters the catalogue and returns to story mode', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/?world=atlas');
  const button = page.locator('#atlas-picker');
  await button.click();
  await expect(page.locator('.atlas-room')).toHaveCount(292);
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(176);
  await expect(page.locator('.atlas-room[data-playable=false]')).toHaveCount(116);
  await expect(page.locator('dialog h3')).toHaveCount(10);
  await page.getByRole('searchbox').fill('v_mill_bag_chute');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('v_eagle');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('l_pier_caissons');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('l_pier_spillway');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('l_pier_settling_basin');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('l_home_kitchen');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('l_home_stairs');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('l_door');
  await expect(page.locator('.atlas-room[data-playable=false]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('r_well');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('r_measure_workshop');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('r_measure_pivot');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('r_frescoes');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('r_palm');
  await expect(page.locator('.atlas-room[data-playable=false]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_drip');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_pool');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_exit');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_bats');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_trail_marks');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_trail_fault');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_trail_mirror');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_resonance_01');
  await expect(page.locator('.atlas-room[data-playable=false]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_trail_rope');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_glow');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_chasm');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_fann_air');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_fann_bolt');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('p_road');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('p_ice');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  // Independently playable Wind keeps its old route while its Ice-side face is closed.
  await page.getByRole('searchbox').fill('p_wind');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('p_glacier');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('p_camp');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('p_star_shutter');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('p_star_beacon');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('p_watch_saddle');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('t_poplars');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  for (const future of ['t_den','t_swamp','t_oxbow']) {
    await page.getByRole('searchbox').fill(future);
    await expect(page.locator('.atlas-room[data-playable=false]')).toHaveCount(1);
  }
  await page.getByRole('searchbox').fill('x_negative');
  await expect(page.locator('.atlas-room[data-playable=false]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_glass');
  await expect(page.locator('.atlas-room[data-playable=false]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('rim_neon_road');
  await expect(page.locator('.atlas-room')).toHaveCount(1);
  await page.locator('.atlas-room').click();
  await page.waitForURL(url => url.searchParams.get('room') === 'rim_neon_road');
  await page.waitForFunction(() => ((window as unknown as W).__game?.scene as Play | undefined)?.def?.id === 'rim_neon_road');
  await expect(button).toBeVisible();
  await button.click();
  await page.locator('dialog footer a').click();
  await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await expect(button).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Atlas • cross into the neon tea house and back on foot', async ({page}) => {
  await page.goto('/?world=atlas&room=rim_neon_road&tx=54&ty=44');
  await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await page.evaluate(()=>(window as unknown as W).__loop.stop());
  const tick = (n:number)=>page.evaluate(n=>{
    const g=(window as unknown as W).__game;
    while(n-->0) g.update();
    g.render(1);
    return (g.scene as Play).def.id;
  },n);
  for (const [key, dest] of [['ArrowRight','rim_neon_end'],['ArrowLeft','rim_neon_road']]) {
    await page.keyboard.down(key);
    await tick(57);
    await page.keyboard.up(key);
    expect(await tick(42)).toBe(dest);
  }
});

test('Lamplighter workshops frame the shaft in the playable world',async({page},info)=>{
  await page.goto('/?world=expedition&room=c_lantern_stair&hd=2');
  await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await page.evaluate(()=>{
    const w=window as unknown as W;
    w.__loop.stop();
    const p=w.__game.scene as Play;
    p.banner=null;
    w.__game.render(1);
  });
  await page.screenshot({path:info.outputPath('workshops.png')});
});
