import {expect,test} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {dripBoot} from './fixtures/drip-native';
import {D,J,L,R} from './fixtures/well-native';

test.use({serviceWorkers:'block'});

// A real old Village checkpoint, not a room swap after boot. The route
// never spends a power; the only writes must be the actual collected items.
test('Rafik’s missing Nanai letter • old Village checkpoint, cellar, original purse and ordinary return',async({page},info)=>{
  const j=await dripBoot(page,{
    room:'l_village',saveId:'l_village',abilities:['dash','pogo'],bosses:['serpent','dev'],
    visited:['v_pass','l_shore','l_cliffs','l_village'],flags:{
      'boss:serpent':1,'boss:dev':1,v_road_done:1,v_river_sluice:1,v_river_crossing:1,l_lantern_lit:1,
      // The shared fixture defaults to a later chapter; explicitly clear them.
      'sogd_public:open':0,r_threshold_witnessed:0,r_threshold_lifted:0,'crypt:open':0,r_sogd_shutters:0,
      l_supply_live:0,l_guide_done:0,l_hold_drained:0,l_boat_log:0,
    },collected:[],coins:41,
  },'en');
  await j.boot();
  const read=()=>page.evaluate(()=>{
    const p=(window as unknown as {__game:Game}).__game.scene as Play;
    return {room:p.def.id,coins:p.save.coins,receipt:p.save.flags['qi:let_sogdian']??0,
      collected:[...p.save.collected],hp:p.hp,deaths:p.save.deaths,water:p.player.inWater,
      letter:p.ents.some(e=>!e.dead&&'id'in e&&e.id==='let_sogdian')};
  });
  expect(await read()).toMatchObject({room:'l_village',coins:41,receipt:0,letter:true,deaths:0});
  await j.stand('l_village',11);await j.walk(12.5,.42);
  await j.drive([D,J],2);await j.drive([],25);
  await j.stand('l_village',14);
  for(const [x,f] of [[17.5,17],[12.5,20],[17.5,23],[12.5,26],[17.5,29]]){
    await j.walk(x!,.42);await j.drive([],25);await j.stand('l_village',f!);
  }
  await j.drive([L,J],100);await j.drive([],8);
  const picked=await read();
  expect(picked).toMatchObject({receipt:1,coins:81,hp:5,deaths:0,water:false,letter:false});
  expect(picked.collected).toContain('secret:l_village:cellar');
  expect(picked.collected).toContain('coins:l_village:cellar');
  await j.capture(info,'rafik-nanai-letter-and-original-purse');
  await j.walk(11.5,.42);await j.drive([],30);
  await j.stand('l_village',32);
  for(const [x,f] of [[17.5,29],[12.5,26],[17.5,23],[12.5,20],[17.5,17],[12.5,14],[15.5,11]]){
    const d=x!-(await j.state()).x;
    await page.keyboard.down(J);
    try{await j.drive([],7);await j.drive([d>0?R:L],Math.round(Math.abs(d)*6));}
    finally{await page.keyboard.up(J);}
    await j.drive([],36);await j.stand('l_village',f!);
  }
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('expedition4:pamir_shadow_slot_0')!));
  expect(stored.flags['qi:let_sogdian']).toBe(1);
  expect(stored.coins).toBe(81);
  await page.reload();await j.boot();
  expect(await read()).toMatchObject({receipt:1,coins:81,letter:false,deaths:0});
});
