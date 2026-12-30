import { expect, test } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

type W = Window & { __game: Game; __loop: Loop };
test.use({ serviceWorkers: 'block' });
const slot='expedition4:pamir_shadow_slot_0';
const proof={v_road_done:1,v_river_sluice:1,v_cliff_braced:1,'boss:serpent':1};
const loot=['coins:v_cliff:step'];
for(const won of [false,true]){
  test('Дев: безопасное Продолжить со старого адреса моста, победа '+(won?'сохранена':'ещё не получена'),async({page})=>{
    await page.addInitScript(({slot,proof,loot,won})=>{
      let loop:Loop;
      Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
      localStorage.setItem('expedition4:pamir_shadow_last','0');
      if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
        version:3,room:'v_bridge',saveId:'v_bridge',abilities:['dash','pogo'],coins:72,collected:loot,heartShards:1,
        visited:['v_camp','v_ledge','v_bridge'],difficulty:'normal', flags:proof,bosses:won?['serpent','dev']:['serpent'],
      }));
    },{slot,proof,loot,won});
    const tick=(n:number)=>page.evaluate(n=>{
      const g=(window as unknown as W).__game;
      for(let i=0;i<n;i++)g.update();
    },n);
    const read=()=>page.evaluate(()=>{
      const g=(window as unknown as W).__game,p=g.scene as Play;
      return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,ground:p.player.onGround,wet:p.player.inWater,
        hp:p.hp,air:p.player.air,light:p.light,deaths:p.save.deaths,double:p.player.doubleAvail,
        flags:p.save.flags,bosses:p.save.bosses,coins:p.save.coins,collected:p.save.collected,
        abilities:p.save.abilities,heartShards:p.save.heartShards,checkpoint:p.save.saveId,locked:p.lockedDoors,awake:!!p.bossActive,
        toast:p.toast?.raw??p.toast?.text??null};
    });
    const keys=async(held:string[],ticks:number,settle=0)=>{
      for(const key of held)await page.keyboard.down(key);
      try{await tick(ticks);}finally{for(const key of held)await page.keyboard.up(key);}
      if(settle)await tick(settle);
    };
    const boot=async()=>{
      await page.goto('/?world=expedition');
      await page.waitForFunction(()=>!!(window as unknown as W).__loop);
      await tick(15);
      expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
      await keys(['Enter'],3,2);
      if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await keys(['Escape'],2,2);
      await keys(['Enter'],2,70);
      await page.waitForFunction(()=>{
        const g=(window as unknown as W).__game;
        if((g.scene as Play).def)return true;
        g.update();
        return !!(g.scene as Play).def;
      });
      return read();
    };
    const now=await boot();
    expect(now).toMatchObject({room:'v_camp',checkpoint:'v_camp',ground:true,hp:5,awake:false,locked:false,coins:72,collected:loot,heartShards:1,abilities:['dash','pogo'],bosses:won?['serpent','dev']:['serpent']});
    expect(now.flags.v_river_crossing).toBeUndefined();
    if(!won)expect(now.flags['boss:dev']).toBeUndefined();
    const disk=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),slot);
    expect(disk).toMatchObject({room:'v_camp',saveId:'v_camp',coins:72,collected:loot});
  });
}
