import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import {TUGAI_CITY_RETURN_GATE} from '../src/world/tugai-city-return';
import {tugaiJourney,type TugaiJourney} from './fixtures/tugai-rework-native';

test.use({serviceWorkers:'block',viewport:{width:960,height:540}});
test.setTimeout(180_000);
type W=Window&{__game:Game};
type Room='t_camp'|'t_reeds'|'t_edge';
const prior=['c_roof','c_underpass','p_return_vane','p_scree','t_basket','t_survey_lookout'];
const survey=['q:tugai_survey','t_survey_bridge','t_survey_reeds','t_survey_route'] as const;
const flagNames={c_dispatch_done:1,c_caller_met:1,p_return_report_sent:1,'design:post':1,
  'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,
  fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1,'design:rear':1,
  p_watch_route_clear:1,p_watch_route_call:1,'boss:leopard':1,p_watch_route_ready:1,
  pamir_rope_set:1,pamir_relief_done:1,p_return_vane_raised:1};
const rooms=['t_camp','t_reeds','t_edge'] as const;
const floor={t_camp:11,t_reeds:28,t_edge:11} as const;
const cues:Record<Room,readonly[string,string]>={
  t_camp:[
    'На сухой кромке слева открыта тропа в камыши. Карта Арзу для неё не нужна.',
    'По сухому настилу налево в Камышовое море. Карта Арзу не нужна.',
  ],
  t_reeds:[
    'Сухие берега тянутся влево, к калитке Края тугаёв.',
    'Иди налево по сухим берегам к Краю тугаёв. Для калитки нужны Крылья.',
  ],
  t_edge:[
    'На левом сухом берегу открыта служебная калитка с отметками смены и горной почты.',
    'Иди влево под жердями по сухому берегу. Служебная калитка ведёт в Подземный переход Душанбе.',
  ],
};
const fallback='Область маршрута: Неоновый Душанбе.';
const otherSlot='expedition4:pamir_shadow_slot_1';

async function copied(page:Page,room:Room,missingReport=false){
  // Legal old postal-route checkpoint, same milestone matrix as the
  // accepted no-Arzu Edge test. The missing-report archive is deliberate:
  // current checkpoint resolvers still accept it, but the city shutter must not.
  const flags:Record<string,number>={...flagNames};
  if(missingReport)delete flags.p_return_report_sent;
  const seed:Partial<SaveData>={room,saveId:room,routeGuidance:'hints',
    abilities:['dash','pogo','wall','swim','double','hook','light'],
    bosses:['serpent','dev','nahang','bronze','dark','leopard'],
    visited:[...prior,...rooms.slice(0,rooms.indexOf(room)+1)],
    flags,coins:73,collected:['coins:t_reeds:42,9']};
  await page.addInitScript(key=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:3,room:'c_roof',coins:19,flags:{'fixture:other':1}}));
  },otherSlot);
  const j=await tugaiJourney(page,room,'keys',seed);await j.boot();
  expect(j.s).toMatchObject({room,f:floor[room],ground:true,hp:5,deaths:0,wet:false});
  expect(j.s.flags.p_return_report_sent).toBe(missingReport?undefined:1);
  for(const key of survey)expect(j.s.flags[key],key).toBeUndefined();
  return j;
}

async function read(page:Page){
  return page.evaluate(flag=>{
    const p=(window as unknown as W).__game.scene as Play,q=p.player;
    const m=p.modal as unknown as {page:string;sel:number;sub:number;guidanceText?:string|null;items():string[]}|null;
    const gate=p.ents.find(e=>'flag'in e&&e.flag===flag&&'solid'in e) as unknown as {solid:{active:boolean}}|undefined;
    return {room:p.def.id,mode:p.save.routeGuidance,x:q.cx/16,f:q.bottom/16,
      ground:q.body.onGround(p.map)&&q.body.vy>=0,hp:p.hp,deaths:p.save.deaths,
      coins:p.save.coins,collected:[...p.save.collected],flags:{...p.save.flags},abilities:[...p.save.abilities],
      bosses:[...p.save.bosses],difficulty:p.save.difficulty,maxHp:p.save.maxHp,
      cityGate:gate?.solid.active??null,
      menu:m&&'page'in m?{page:m.page,sel:m.sel,sub:m.sub,text:m.guidanceText??null,
        items:m.page==='main'?m.items():[]}:null};
  },TUGAI_CITY_RETURN_GATE);
}
async function inspect(page:Page,j:TugaiJourney,info:TestInfo,room:Room,missingReport=false){
  // Read the actual Pause menu only; do not call the resolver or mutate
  // modal selection, guide mode, progress, or player state from page.evaluate.
  const tick=(n:number)=>page.evaluate(n=>{
    const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();
  },n);
  const press=async(key:string)=>{
    await page.keyboard.down(key);
    try{await tick(2);}finally{await page.keyboard.up(key);}
    await tick(5);
  };
  const go=async(from:number,to:number)=>{
    for(let n=0;n<Math.abs(to-from);n++)await press(from<to?'ArrowDown':'ArrowUp');
  };
  const main=async()=>{
    const m=(await read(page)).menu!;expect(m.page).toBe('main');
    expect(m.items).toContain('Подсказки пути');
    await go(m.sel,m.items.indexOf('Подсказки пути'));await press('Enter');
    expect((await read(page)).menu).toMatchObject({page:'guidance',text:null});
  };
  const select=async(row:number,before:string|null)=>{
    const m=(await read(page)).menu!;expect(m.page).toBe('guidance');
    await go(m.sub,row);expect((await read(page)).menu).toMatchObject({sub:row,text:before});
    // Scroll alone never issues a route request.
    await press('Enter');
  };
  await j.tick(1);const before=await read(page);
  expect(before).toMatchObject({room,f:floor[room],ground:true,hp:5,deaths:0,mode:'hints'});
  for(const key of survey)expect(before.flags[key],key).toBeUndefined();
  const otherBefore=await page.evaluate(k=>localStorage.getItem(k),otherSlot);
  const [hint,help]=missingReport?[fallback,fallback]:cues[room];
  const compare=(q:Awaited<ReturnType<typeof read>>)=>{
    expect(q).toMatchObject({room,coins:before.coins,collected:before.collected,flags:before.flags,
      abilities:before.abilities,bosses:before.bosses,maxHp:before.maxHp,difficulty:before.difficulty,hp:before.hp,deaths:before.deaths});
    for(const key of survey)expect(q.flags[key],key).toBeUndefined();
  };
  await press('Escape');
  // Pause is a lazy import; wait for the actual menu on slower cold starts.
  await expect.poll(async()=>{await tick(2);return (await read(page)).menu?.page;},{timeout:15_000}).toBe('main');
  await main();
  await select(3,null);expect((await read(page)).menu?.text).toBe(hint);
  await j.capture(info,room+(missingReport?'-missing-report':'')+'-hints');
  await select(2,hint);
  expect(await read(page)).toMatchObject({mode:'help',menu:{page:'guidance',text:null}});
  await select(3,null);expect((await read(page)).menu?.text).toBe(help);
  if(!missingReport)expect(hint).not.toBe(help);
  await j.capture(info,room+(missingReport?'-missing-report':'')+'-help');
  await select(0,help);expect(await read(page)).toMatchObject({mode:'explore',menu:{page:'guidance',sub:0,text:null}});
  await j.capture(info,room+(missingReport?'-missing-report':'')+'-explore');
  // Row 3 is Back in Explore, not a hidden "ask" action. Its real Confirm
  // returns to main with no cached/local route answer.
  await select(3,null);expect((await read(page)).menu).toMatchObject({page:'main',text:null});
  await main();await select(1,null);
  expect(await read(page)).toMatchObject({mode:'hints',menu:{page:'guidance',text:null}});
  await select(3,null);expect((await read(page)).menu?.text).toBe(hint);
  compare(await read(page));
  const archived=await j.stored();
  expect(archived).toMatchObject({routeGuidance:'hints',coins:before.coins,flags:before.flags,
    abilities:before.abilities,collected:before.collected,bosses:before.bosses});
  expect(await page.evaluate(k=>localStorage.getItem(k),otherSlot)).toBe(otherBefore);
  await press('Escape');expect((await read(page)).menu?.page).toBe('main');
  await press('Escape');expect((await read(page)).menu).toBeNull();
  compare(await read(page));await j.tick(1);expect(await j.errors()).toEqual([]);
}

test('late return guidance • lawful Camp Continue and genuine dry passage into Reed Sea, no Arzu',async({page},info)=>{
  const j=await copied(page,'t_camp');await inspect(page,j,info,'t_camp');
  // The nearest Help step is physically useful, not merely a correct label.
  // Old camp's continuous dry west route needs no survey receipt or teleport.
  await j.walk(2.5);await j.leave('left','t_reeds',100);
  expect(j.s).toMatchObject({room:'t_reeds',f:28,hp:5,deaths:0,wet:false});
  await inspect(page,j,info,'t_reeds');
});
for(const room of ['t_reeds','t_edge'] as const){
  test('late return guidance • legal copied '+room+' Continue with independent Hints/Help/Explore',async({page},info)=>{
    const j=await copied(page,room);
    if(room==='t_edge')expect((await read(page)).cityGate).toBe(false);
    await inspect(page,j,info,room);
  });
}
test('late return guidance • copied Edge with missing report has closed shutter and old region fallback',async({page},info)=>{
  const j=await copied(page,'t_edge',true);
  expect((await read(page)).cityGate).toBe(true);
  await inspect(page,j,info,'t_edge',true);
  expect((await read(page)).cityGate).toBe(true);
  expect((await j.stored()).flags.p_return_report_sent).toBeUndefined();
});
