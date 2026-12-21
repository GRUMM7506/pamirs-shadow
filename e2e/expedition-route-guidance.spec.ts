import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Loop} from '../src/engine/loop';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {Title} from '../src/ui/title';
import type {PauseMenu} from '../src/ui/pause';
import type {SaveData} from '../src/game/save';
import type {CliffBrace} from '../src/game/entities/cliff-brace';
import type {Boss} from '../src/game/entities/bosses';
import type {Lang} from '../src/game/settings';

test.use({serviceWorkers:'block',viewport:{width:960,height:540}});
type W=Window & {__game:Game;__loop:Loop;__view():{w:number;h:number;ox:number;oy:number;rot:boolean}};
type World='expedition'|'classic'|'atlas';
const L='ArrowLeft',R='ArrowRight',U='ArrowUp',D='ArrowDown',J='KeyZ',X='KeyX',A='Enter',E='Escape';
const menu='Подсказки пути';
const identity='pamir_shadow_slot_';
const oldKey='expedition4:'+identity+'0',otherKey='expedition4:'+identity+'1';
const classicKey=identity+'0',atlasKey='atlas4:'+identity+'0';
const cliff='v_cliff',falls='v_falls',camp='v_camp',ledge='v_ledge',bridge='v_bridge',gorge='v_gorge';
const wet='v_river_sluice',braced='v_cliff_braced',crossing='v_river_crossing';
const cache='secret:v_cliff:dry-seam';
const oldSave={version:3,room:camp,saveId:camp,abilities:['dash','pogo'],coins:57,difficulty:'normal',
  flags:{v_road_brief:1,v_road_signal:1,v_road_done:1,'boss:serpent':1,c_depot_gate:1,'fixture:unrelated':1},visited:['v_foot',camp,falls,cliff],collected:[],ending:null};

async function boot(page:Page,mode:{fresh?:boolean;world?:World;lang?:Lang;save?:Partial<SaveData>}={}){
  const world=mode.world??'expedition';
  await page.addInitScript(({oldSave,oldKey,otherKey,classicKey,atlasKey,fresh,lang,fixture})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    const settings=JSON.stringify({lang,sfx:0,music:0,shake:false,keysAsked:true});
    for(const prefix of ['','expedition4:','atlas4:']){
      localStorage.setItem(prefix+'pamir_shadow_last','0');
      localStorage.setItem(prefix+'pamir_shadow_settings',settings);
    }
    const seed=(key:string,x:unknown)=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(x));};
    if(!fresh)seed(oldKey,{...oldSave,...fixture});
    seed(otherKey,{...oldSave,coins:19,routeGuidance:'explore',flags:{'other:slot':1}});
    seed(classicKey,{...oldSave,coins:25});
    seed(atlasKey,{...oldSave,coins:28});
  },{oldSave,oldKey,otherKey,classicKey,atlasKey,fresh:!!mode.fresh,lang:mode.lang??'ru',fixture:mode.save});
  const tick=(n:number)=>page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();},n);
  const key=async(keys:string[],n=1,settle=1)=>{
    for(const k of keys)await page.keyboard.down(k);
    try{await tick(n);}finally{for(const k of keys)await page.keyboard.up(k);}
    if(settle)await tick(settle);
  };
  const press=(k:string)=>key([k]);
  const state=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const a=p.ents.find(e=>'part' in e&&e.part==='anchor'&&'isTaut' in e) as CliffBrace|undefined;
    const c=p.ents.find(e=>'part' in e&&e.part==='catch'&&'isTaut' in e);
    const b=p.bossActive as Boss|null;
    return {room:p.def.id,x:p.player.cx/16,f:p.player.bottom/16,ground:p.player.onGround,hp:p.hp,time:p.time,
      saveTime:p.save.time,coins:p.save.coins,flags:{...p.save.flags},abilities:[...p.save.abilities],collected:[...p.save.collected],
      mode:p.save.routeGuidance,difficulty:p.save.difficulty,lang:g.settings.lang,toast:p.toast?.text??null,
      taut:a?.isTaut(p)??false,catchX:c?c.cx/16:null,locked:p.lockedDoors,
      dev:b?.bossId==='dev'?{hp:b.hp,windup:b.windup}:null,
      automaticCliffAnswer:!!p.def.ents?.some(e=>e.type==='hint'&&e.x===35&&e.y===40),
    };
  });
  const storage=()=>page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),[oldKey,otherKey,classicKey,atlasKey]);
  const save=async()=>JSON.parse((await storage())[oldKey]!) as SaveData;
  const modal=()=>page.evaluate(()=>{
    const m=((window as unknown as W).__game.scene as Play).modal;
    if(!m)return null;
    if('items' in m&&'page' in m&&'sub' in m){
      const p=m as PauseMenu;
      return {page:p.page,sub:p.sub,sel:p.sel,items:p.items(),text:(p as unknown as {guidanceText:string|null}).guidanceText??null,tab:p.tab};
    }
    return null;
  });
  const title=()=>page.evaluate(()=>{
    const s=(window as unknown as W).__game.scene as Title;
    if(!('mainItems' in s))return null;
    return {page:s.page,idx:s.sel,items:s.mainItems(),diff:s.diffSel,slot:s.slotSel,
      guidance:(s as unknown as {guidanceSel:number}).guidanceSel};
  });
  const bootTitle=async()=>{
    await page.goto(world==='atlas'?'/?world=atlas&room=v_cliff&hd=1':`/?world=${world}&hd=1`);
    await page.waitForFunction(()=>!!(window as unknown as W).__loop);
    await tick(16);
    if(world==='atlas'){
      await page.waitForFunction(()=>!!((window as unknown as W).__game.scene as Play).def);
      return;
    }
    await press(A);
    if((await title())?.page==='news')await press(E);
    expect((await title())?.page).toBe('main');
  };
  const continueSlot=async()=>{
    await bootTitle();
    expect((await title())?.items[0]).toBe('Продолжить');
    await key([A],2,70);
    await page.waitForFunction(()=>{
      const g=(window as unknown as W).__game;
      if(!(g.scene as Play).def)g.update();
      return !!(g.scene as Play).def;
    });
    await tick(12);
  };
  const pause=async()=>{
    await press(E);await expect.poll(async()=> (await modal())?.page).toBe('main');
  };
  const go=async(from:number,to:number)=>{
    for(let i=0;i<Math.abs(from-to);i++)await press(from<to?D:U);
  };
  const main=async(name:string)=>{
    const m=(await modal())!;
    expect(m.page).toBe('main');expect(m.items).toContain(name);
    await go(m.sel,m.items.indexOf(name));await press(A);
  };
  const guidance=async()=>{
    await pause();await main(menu);
    expect(await modal()).toMatchObject({page:'guidance',text:null});
  };
  const row=async(i:number)=>{
    const m=(await modal())!;expect(m.page).toBe('guidance');
    await go(m.sub,i);await press(A);
    return (await modal())?.text??null;
  };
  const resume=async()=>{
    await press(E);expect((await modal())?.page).toBe('main');
    await press(E);expect(await modal()).toBeNull();
  };
  const park=async(room:string,x:number,f:number)=>{
    // Segment fixture only: use actual movement and persisted progress
    // for each puzzle and seam, not a teleported success or injected state.
    await page.evaluate(({room,x,f})=>{
      const p=(window as unknown as W).__game.scene as Play;
      p.loadRoom(room,{x:x*16-p.player.body.w/2,y:f*16-p.player.body.h});
    },{room,x,f});
    await tick(10);
  };
  const pogo=async()=>{
    await key([J],4,0);await key([D,X],14,0);
  };
  const walk=async(x:number,tol=.2)=>{
    for(let n=0;n<50;n++){
      const p=await state(),d=x-p.x;if(Math.abs(d)<tol)return p;
      await key([d>0?R:L],Math.max(1,Math.min(75,Math.floor((Math.abs(d)-tol)*6))),5);
    }
    throw Error('Cannot reach '+x+' from '+JSON.stringify(await state()));
  };
  const through=async(direction:string,room:string,limit=300)=>{
    await page.keyboard.down(direction);
    try{
      await page.evaluate(({room,limit})=>{
        const g=(window as unknown as W).__game;
        for(let i=0;i<limit&&(g.scene as Play).def.id!==room;i++)g.update();
      },{room,limit});
    }finally{await page.keyboard.up(direction);}
    await tick(8);expect((await state()).room).toBe(room);
  };
  const picture=async(info:TestInfo,name:string)=>{
    await page.evaluate(()=> (window as unknown as W).__game.render(1));
    await page.screenshot({path:info.outputPath(name+'.png')});
  };
  return {tick,key,press,state,storage,save,modal,title,bootTitle,continueSlot,pause,go,main,guidance,row,resume,park,pogo,walk,through,picture};
}
type Harness=Awaited<ReturnType<typeof boot>>;

test('guidance pilot: new Expedition guidance selection and real difficulty are independent of all other slots',async({page},info)=>{
  const j=await boot(page,{fresh:true});await j.bootTitle();
  const before=await j.storage();
  expect(before[oldKey]).toBeNull();
  const t=(await j.title())!;
  await j.go(t.idx,t.items.indexOf('Играть'));await j.press(A);
  expect((await j.title())?.page).toBe('slots');
  await j.press(A);await j.press(A);expect((await j.title())?.page).toBe('diff');
  await j.go((await j.title())!.diff,4);await j.press(A);
  expect(await j.title()).toMatchObject({page:'guidance',guidance:1});
  await j.picture(info,'guidance-title-default-hints');
  await j.press(D);await j.press(A);
  // Scrolling through the locked Hardcore entry did not replace
  // the last available difficulty (Hard) on return from guidance.
  expect(await j.title()).toMatchObject({page:'diff',diff:2});
  expect((await j.storage())[oldKey]).toBeNull();
  await j.press(A);
  expect(await j.save()).toMatchObject({routeGuidance:'help',difficulty:'hard',room:'c_roof',coins:0,abilities:[]});
  const after=await j.storage();
  for(const k of [otherKey,classicKey,atlasKey])expect(after[k]).toBe(before[k]);
});

async function enterCliff(j:Harness){
  await j.park(falls,56,45);await j.key([R],42,9);
  expect(await j.state()).toMatchObject({room:cliff,hp:5,automaticCliffAnswer:false,collected:[]});
  await j.walk(39.7);await j.tick(5);
}

test('guidance pilot: legacy Hints and deliberate local requests preserve slot, timer and discovery state',async({page},info)=>{
  const j=await boot(page);await j.continueSlot();
  const before=await j.storage();
  expect(await j.state()).toMatchObject({room:camp,coins:57,mode:undefined,difficulty:'normal'});
  await enterCliff(j);
  const onEntry=await j.state();
  expect(onEntry.toast??'').not.toMatch(/ударь сверху по устою|потом по скобе/i);
  expect(onEntry.collected).not.toContain(cache);
  await j.guidance();expect(await j.modal()).toMatchObject({sub:1,text:null});
  const frozen=await j.state();
  expect(await j.row(3)).toMatch(/трос уходит под воду/i);
  expect((await j.modal())?.text).not.toMatch(/опусти|вернись|тайник/i);
  expect(await j.row(2)).toBeNull();
  expect(await j.save()).toMatchObject({routeGuidance:'help',difficulty:'normal',coins:57,flags:{'fixture:unrelated':1}});
  expect(await j.row(3)).toMatch(/вернись в Камнепад и ударь сверху по заслонке/i);
  await j.picture(info,'guidance-explicit-step-only-after-request');
  expect(await j.row(0)).toBeNull();
  expect(await j.row(3)).toBeNull(); // Explore has only Back after the three modes, not a Request row.
  expect(await j.modal()).toMatchObject({page:'main',text:null});
  expect(await j.state()).toMatchObject({time:frozen.time,saveTime:frozen.saveTime,flags:frozen.flags,toast:frozen.toast,collected:[]});
  await j.main('Журнал');expect((await j.modal())?.page).toBe('journal');
  await j.press(L);expect((await j.modal())?.tab).toBe(4);
  await page.evaluate(()=> (window as unknown as W).__game.render(1));
  await j.tick(16); // Let the journal tab's paint-only transition settle.
  await j.picture(info,'guidance-explore-journal-no-undiscovered-cache');
  await j.press(E);await j.press(E);
  await j.continueSlot();
  expect(await j.state()).toMatchObject({room:camp,mode:'explore',difficulty:'normal',coins:57,collected:[]});
  const after=await j.storage();
  for(const k of [otherKey,classicKey,atlasKey])expect(after[k]).toBe(before[k]);
});

test('guidance pilot: real flood, timer, catch, stopper, dry return and warned Dev stay intact',async({page},info)=>{
  const j=await boot(page);await j.continueSlot();await enterCliff(j);
  await j.pogo();
  expect(await j.state()).toMatchObject({taut:false,toast:'Трос под водой. Механизм не движется.'});
  expect((await j.state()).flags[wet]).toBeUndefined();

  await j.park(gorge,23.5,45);
  await j.key([J],3,0);await j.key([D,X],12,20);
  expect((await j.state()).flags[wet]).toBe(1);
  await enterCliff(j);await j.pogo();
  const active=await j.state();expect(active).toMatchObject({taut:true,toast:'Трос натянут. Скоба движется.'});
  await j.guidance();
  const hold=await j.state();
  expect(await j.row(3)).toMatch(/скоба уже движется/i);
  expect(await j.row(2)).toBeNull();
  expect(await j.row(3)).toMatch(/пока трос натянут.{0,4} ударь сверху по движущейся скобе/i);
  expect(await j.state()).toMatchObject({taut:true,catchX:hold.catchX,time:hold.time,saveTime:hold.saveTime,flags:hold.flags,toast:hold.toast});
  await j.resume();await j.tick(166);
  expect(await j.state()).toMatchObject({taut:false,toast:'Трос ослаб.'});
  expect((await j.state()).flags[braced]).toBeUndefined();
  await j.walk(39.7);await j.pogo();await j.key([R],31,0);await j.pogo();await j.tick(24);
  expect((await j.state()).flags[braced]).toBe(1);
  expect((await j.state()).flags[crossing]).toBeUndefined();
  await j.walk(46.5);await j.press(U);
  expect((await j.state()).flags[crossing]).toBeUndefined();
  await j.walk(50.7);await j.tick(6);await j.press(U);
  expect((await j.save()).flags[crossing]).toBe(1);
  await j.key([L],160,10);
  expect(await j.state()).toMatchObject({room:falls,hp:5,flags:{[wet]:1,[braced]:1,[crossing]:1},collected:[]});
  await j.guidance();
  expect(await j.row(3)).toMatch(/^Область маршрута: Ущелье Варзоб\.$/u);
  expect((await j.modal())?.text).not.toMatch(/ударь|тайник|заслонку/i);
  await j.resume();

  // This starts the separately checked upper segment, not a completed bridge.
  // The earned crossing stays in the same slot. Three real faces follow.
  await j.park(cliff,76.5,9);
  for(let n=0;n<4&&(await j.state()).room===cliff;n++)await j.key(['Space'],36,12);
  expect((await j.state()).room).toBe(ledge);
  await j.walk(13.5);
  for(const f of [43,40,37,34,31]){
    await j.key(['Space'],38,10);expect(await j.state()).toMatchObject({f,ground:true,hp:5});
  }
  await j.walk(10.6);
  await page.keyboard.down('Space');
  try{await j.tick(10);await j.key([L],32,0);}finally{await page.keyboard.up('Space');}
  await j.tick(12);expect(await j.state()).toMatchObject({room:ledge,f:28,hp:5});
  await j.through(L,bridge);
  expect(await j.state()).toMatchObject({room:bridge,hp:5,locked:false,dev:null,collected:[]});
  await j.through(R,ledge);
  await j.through(L,bridge);
  await j.walk(109.5);
  expect(await j.state()).toMatchObject({room:bridge,hp:5,locked:true});
  const warning=await page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    for(let n=0;n<320;n++){const b=p.bossActive as Boss|null;if(b?.bossId==='dev'&&b.windup>0)return {hp:p.hp,windup:b.windup};g.update();}
    return null;
  });
  expect(warning?.windup).toBeGreaterThanOrEqual(25);expect(warning?.hp).toBe(5);
  await j.picture(info,'guidance-dev-native-warning');
});

test('guidance pilot: Classic and Atlas have no Expedition guidance controls',async({browser})=>{
  for(const world of ['classic','atlas'] as const){
    const ctx=await browser.newContext({serviceWorkers:'block'});
    try{
      const j=await boot(await ctx.newPage(),{world});
      if(world==='classic')await j.continueSlot();
      else await j.bootTitle();
      await j.pause();expect((await j.modal())?.items).not.toContain(menu);
      expect((await j.storage())[oldKey]).not.toContain('routeGuidance');
    }finally{await ctx.close();}
  }
});

test.describe('narrow mobile route guidance',()=>{
  test.use({viewport:{width:667,height:375},isMobile:true,hasTouch:true});
  for(const [lang,word] of [['ru','под воду'],['tg','зери об'],['en','under water']] as const){
    test(`guidance pilot: actual touch requests a local observation in ${lang}`,async({page},info)=>{
      const j=await boot(page,{lang});await j.continueSlot();await enterCliff(j);await j.guidance();
      await touchAsk(page,j);
      expect(await j.modal()).toMatchObject({page:'guidance',sub:3,text:expect.stringContaining(word)});
      expect((await j.state()).lang).toBe(lang);
      await j.picture(info,`guidance-touch-observation-${lang}`);
    });
  }
});


async function touchAsk(page:Page,j:Harness){
  const point=await page.evaluate(()=>{
    const w=window as unknown as W;
    // The renderer swaps tap lists at the start of a frame.
    w.__game.render(1);w.__game.render(1);
    const frame=w.__view(),rect=document.querySelector('canvas#game')!.getBoundingClientRect();
    const x=(frame.ox+100)/frame.w,y=(frame.oy+163)/frame.h;
    return frame.rot?[rect.right-rect.width*y,rect.top+rect.height*x]:[rect.left+rect.width*x,rect.top+rect.height*y];
  });
  await page.touchscreen.tap(point[0],point[1]);
  await j.tick(20);
}

const lakeSave:Partial<SaveData>={
  room:'l_wreck',saveId:'l_wreck',abilities:['dash','pogo','swim'],
  visited:['l_cave','l_tunnel','l_wreck'],flags:{l_guide_done:1,l_hold_drained:1,l_boat_log:1},
  bosses:[],
};

test('lake guidance: pre-victory Tunnel shows a localized region, not the closed grille',async({page})=>{
  const j=await boot(page,{lang:'en',save:{...lakeSave,routeGuidance:'help'}});
  await j.continueSlot();
  await j.park('l_tunnel',75.5,10);
  await j.guidance();
  expect(await j.row(3)).toBe('Route region: Lake Iskanderkul.');
  expect((await j.state()).flags['boss:nahang']).toBeUndefined();
});

test.describe('narrow mobile lake guidance',()=>{
  test.use({viewport:{width:667,height:375},isMobile:true,hasTouch:true});
  for(const [lang,hint,cabin,under,tunnel,grille] of [
    ['ru','разрыв в настиле','люк в полу рубки','влево под верхней рубкой','вдоль воздушных карманов','нижнюю решётку слева'],
    ['tg','шикоф дида мешавад','даричаи фарши кабина','Зери кабинаи боло','ба дигараш шино кун','панҷараи поёнии чап'],
    ['en','gap in the cabin floor','hatch in the cabin floor','left under the upper cabin','following the air pockets','lower-left grille'],
  ] as const){
    test(`lake guidance: explicit local steps and no automatic answer in ${lang}`,async({page},info)=>{
      // Numeric victory on two slots, historical bosses[] only on another.
      const victory=lang==='en'?{bosses:['nahang']}:{flags:{...lakeSave.flags,'boss:nahang':1}};
      const j=await boot(page,{lang,save:{...lakeSave,...victory}});
      await j.continueSlot();expect((await j.state()).room).toBe('l_wreck');
      const before=await j.storage();
      await j.guidance();expect((await j.modal())?.text).toBeNull();
      await touchAsk(page,j);expect((await j.modal())?.text).toContain(hint);
      await j.row(0);expect((await j.modal())?.text).toBeNull();
      await j.row(3);expect((await j.modal())?.page).toBe('main'); // no request row in Exploration
      await j.main(menu);await j.row(2);expect((await j.modal())?.text).toBeNull();
      await touchAsk(page,j);expect((await j.modal())?.text).toContain(cabin);
      await j.picture(info,`guidance-lake-cabin-${lang}`);
      await j.resume();
      await j.park('l_wreck',17.5,19.5);
      await j.guidance();expect(await j.row(3)).toContain(under);
      await j.resume();
      await j.park('l_tunnel',75.5,10);
      await j.guidance();expect(await j.row(3)).toContain(tunnel);
      await j.resume();
      await j.park('l_tunnel',8.5,43.5);
      await j.guidance();
      expect(await j.row(3)).toContain(grille);
      await j.picture(info,`guidance-lake-grille-${lang}`);
      const after=await j.storage();
      for(const key of [otherKey,classicKey,atlasKey])expect(after[key]).toBe(before[key]);
      expect(await j.save()).toMatchObject({coins:57,collected:[],routeGuidance:'help'});
    });
  }
});
