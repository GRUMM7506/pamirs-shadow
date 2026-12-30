import { test, expect, type Page } from '@playwright/test';
import { EXPEDITION } from '../src/world/expedition';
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
  const authored = EXPEDITION.map(room=>room.id).sort();
  expect(authored).toHaveLength(292);
  expect(new Set(authored).size).toBe(292);
  const entries = page.locator('.atlas-room');
  await expect(entries).toHaveCount(292);
  const published = await entries.evaluateAll(rows=>rows.map(row=>({
    id:new URL((row as HTMLAnchorElement).href).searchParams.get('room'),
    playable:row.getAttribute('data-playable'),
  })));
  expect(published.filter(row=>row.playable==='true').map(row=>row.id).sort()).toEqual(authored);
  await expect(page.locator('.atlas-room[data-playable=false]')).toHaveCount(0);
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
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('r_well');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('r_measure_workshop');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('r_measure_pivot');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('r_frescoes');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('r_palm');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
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
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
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
  await page.getByRole('searchbox').fill('t_swamp');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('t_survey_fork');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  for (const formerlyPlanned of ['t_den','t_whisper','t_oxbow']) {
    await page.getByRole('searchbox').fill(formerlyPlanned);
    await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  }
  await page.getByRole('searchbox').fill('x_negative');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('k_glass');
  await expect(page.locator('.atlas-room[data-playable=true]')).toHaveCount(1);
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

const storageSeeds = Object.fromEntries(['','expedition4:','atlas4:'].map((prefix,i)=>[
  prefix+'pamir_shadow_slot_0',JSON.stringify({version:3,room:'c_teahouse',coins:41+i,flags:{qa_sentinel:i+1}}),
]));
async function seedCampaigns(page:Page) {
  await page.addInitScript(seeds=>{for(const [k,v] of Object.entries(seeds))localStorage.setItem(k,v);},storageSeeds);
}
const campaignSlots=(page:Page)=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage)
  .filter(k=>/(?:^|:)pamir_shadow_(?:slot_\d+|trail_\d+|last)$/.test(k)).sort().map(k=>[k,localStorage.getItem(k)])));
const coldRoad=(page:Page)=>page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  return {room:p.def.id,slot:p.slot,receipt:p.save.flags['design:rim_neon_approach']??null,
    hard:p.map.solidRect(59*16+8,42*16+8,1,1)};
});
test('Atlas • cross into the neon tea house and back on foot', async ({page}) => {
  await seedCampaigns(page);
  await page.goto('/?world=atlas&room=rim_neon_road&tx=54&ty=44');
  await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await page.evaluate(()=>(window as unknown as W).__loop.stop());
  const tick = (n:number)=>page.evaluate(n=>{
    const g=(window as unknown as W).__game;
    while(n-->0) g.update();
    g.render(1);
    return (g.scene as Play).def.id;
  },n);
  expect(await coldRoad(page)).toEqual({room:'rim_neon_road',slot:-1,receipt:null,hard:false});
  for (const [key, dest] of [['ArrowRight','rim_neon_end'],['ArrowLeft','rim_neon_road']]) {
    await page.keyboard.down(key);
    await tick(57);
    await page.keyboard.up(key);
    expect(await tick(42)).toBe(dest);
  }
  expect(await coldRoad(page)).toEqual({room:'rim_neon_road',slot:-1,receipt:null,hard:false});
  expect(await campaignSlots(page)).toEqual(storageSeeds);
});

test('Expedition • preview without the bridge receipt stays outside the neon tea house', async({page})=>{
  await seedCampaigns(page);
  await page.goto('/?world=expedition&room=rim_neon_road&tx=54&ty=44');
  await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await page.evaluate(()=>{const w=window as unknown as W;w.__loop.stop();for(let i=0;i<5;i++)w.__game.update();});
  expect(await coldRoad(page)).toEqual({room:'rim_neon_road',slot:-1,receipt:null,hard:true});
  await page.keyboard.down('ArrowRight');
  try {await page.evaluate(()=>{const g=(window as unknown as W).__game;for(let i=0;i<99;i++)g.update();});}
  finally {await page.keyboard.up('ArrowRight');}
  expect(await coldRoad(page)).toEqual({room:'rim_neon_road',slot:-1,receipt:null,hard:true});
  expect(await campaignSlots(page)).toEqual(storageSeeds);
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
