import {test,expect,type Page} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import {TUGAI_CITY_RETURN_STORY as story,TUGAI_CITY_RETURN_GATE as gate} from '../src/world/tugai-city-return';
import {tugaiJourney} from './fixtures/tugai-rework-native';

type W=Window&{__game:Game};
const earned:Partial<SaveData>={abilities:[],bosses:['serpent','dev','nahang','bronze','dark','leopard'],
  flags:Object.fromEntries(story.map(k=>[k,1])),coins:73,collected:['coins:c_underpass:fare','secret:c_underpass:fare']};
// Set the initial diagnostic stance on the actual lower dry landing, as in the
// established pockets fixture. No room load, position edit, or save edit after
// real crossing starts. A no-kit old archive intentionally isolates this seam.
async function stand(page:Page,room:string,x:number){
  return page.evaluate(({room,x})=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.loadRoom(room,{x:x*16-p.player.body.w/2,y:15*16-p.player.body.h});
    return {physical:p.player.body.onGround(p.map),has:p.save.abilities.length,coins:p.save.coins};
  },{room,x});
}
async function gateMount(page:Page){
  return page.evaluate(flag=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'flag'in e&&e.flag===flag) as unknown as {solid:{active:boolean}}|undefined;
    return e?e.solid.active:null;
  },gate);
}
for(const mode of ['keys','touch'] as const){
  test.describe(mode,()=>{
    if(mode==='touch')test.use({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});
    test('Tugai City late service route • real free reverse in both directions with no kit',async({page},info)=>{
      const j=await tugaiJourney(page,'c_underpass',mode,earned);await j.boot();
      expect(await stand(page,'c_underpass',54.5)).toMatchObject({physical:true,has:0,coins:73});
      await j.tick(8);expect(await gateMount(page)).toBe(false);
      await j.leave('right','t_edge',110);
      expect(j.s).toMatchObject({room:'t_edge',f:15,hp:5,coins:73,deaths:0,wet:false});
      await j.walk(8);await j.capture(info,'edge-open');
      expect(await gateMount(page)).toBe(false);
      await j.leave('left','c_underpass',100);
      expect(j.s).toMatchObject({room:'c_underpass',f:15,hp:5,coins:73,deaths:0,wet:false});
      await j.walk(54);await j.tick(2);await j.tick(70,'left','jump');await j.tick(12);
      expect(j.s.f,j.say()).toBe(12);expect(j.s.x).toBeLessThan(49);
      await j.capture(info,'city-return');
      // Old fare is neither collected anew nor paid by travel.
      const archived=await j.stored();
      expect(archived.coins).toBe(73);expect(archived.collected.filter(k=>k==='coins:c_underpass:fare')).toHaveLength(1);
      for(const key of ['q:tugai_survey','t_survey_bridge','t_survey_reeds'])expect(j.s.flags[key],key).toBeUndefined();
      expect(await j.errors()).toEqual([]);
      await j.boot();
      expect(j.s.coins).toBe(73);
      for(const key of story)expect(j.s.flags[key],key).toBe(1);
      expect((await j.stored()).collected.filter(k=>k==='coins:c_underpass:fare')).toHaveLength(1);
    });
  });
}
for(const [room,x,side] of [['c_underpass',54.5,'right'],['t_edge',5.5,'left']] as const)
  test('Tugai City service route • no report closes '+room,async({page})=>{
    const j=await tugaiJourney(page,'c_underpass','keys',{...earned,flags:{...earned.flags,p_return_report_sent:0}});
    await j.boot();await stand(page,room,x);await j.tick(8);expect(await gateMount(page)).toBe(true);
    await j.tick(120,side);await j.tick(12);
    expect(j.s.room).toBe(room);expect(j.s.hp).toBe(5);expect(j.s.deaths).toBe(0);expect(j.s.coins).toBe(73);
  });
