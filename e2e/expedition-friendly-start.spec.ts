import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Play} from '../src/game/play';
import type {MarketLift} from '../src/game/entities/expedition';
import type {Loop} from '../src/engine/loop';
import type {Title} from '../src/ui/title';
import {newSave,type SaveData} from '../src/game/save';
import {copyRoofCheckpoint} from '../src/game/expedition-copy';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';

type Browser=FannWindow&{__loop:Loop};
const R='ArrowRight',L='ArrowLeft',J='Space';
const SAVE='expedition4:pamir_shadow_slot_0',LAST='expedition4:pamir_shadow_last';
const dry={hp:5,deaths:0,ground:true,abilities:[],wet:false};
test.use({serviceWorkers:'block'});
test.setTimeout(180_000);

function roofState(page:Page){
  return page.evaluate(()=>{
    const g=(window as unknown as Browser).__game,p=g.scene as Play|Title,q=(p as Play).player;
    const live=p as Play;
    return {scene:p.id,menu:(p as Title).page,fade:g.fading,difficulty:live.save?.difficulty,
      room:live.def?.id,x:q?q.cx/16:null,feet:q?q.bottom/16:null,ground:q?.onGround,wet:q?.inWater,
      deaths:live.save?.deaths,hp:live.hp,abilities:live.save?.abilities,coins:live.save?.coins,
      picked:live.save?.collected,flags:live.save?.flags,checkpoint:live.save?.saveId,mode:q?.state,
      threats:live.ents?.filter(e=>e.enemy&&!e.dead).length,device:g.input.device,
      toast:live.toast?.text,lift:(live.ents?.find(e=>'solid' in e&&'flag' in e&&e.flag==='market_awning') as MarketLift|undefined)?.solid.active};
  });
}
async function step(page:Page,frames=1,keys:string[]=[],stopBelowHp?:number){
  for(const key of keys)await page.keyboard.down(key);
  try{
    await page.evaluate(({frames,stopBelowHp})=>{
      const g=(window as unknown as Browser).__game;
      for(let i=0;i<frames;i++){
        g.update();
        if(stopBelowHp!==undefined&&(g.scene as Play).hp<stopBelowHp)break;
      }
    },{frames,stopBelowHp});
    return await roofState(page);
  }finally{for(const key of keys)await page.keyboard.up(key);}
}
async function press(page:Page,key:string,settle=5){
  await step(page,1,[key]);return step(page,settle);
}
async function title(page:Page,legacy?:SaveData){
  await page.addInitScript(({legacy,slot,last})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;loop.stop();}});
    if(legacy&&!localStorage.getItem(slot)){
      localStorage.setItem(slot,JSON.stringify(legacy));
      localStorage.setItem(last,'0');
    }
  },{legacy,slot:SAVE,last:LAST});
  await page.goto('/?world=expedition&hd=1');
  await page.waitForFunction(()=>!!(window as unknown as Browser).__loop);
  await step(page,40);
}

async function freshKeyboardToRoof(page:Page){
  await title(page);
  expect(await page.evaluate(k=>localStorage.getItem(k),SAVE)).toBeNull();
  let s=await press(page,'Enter');
  if(s.menu==='news')s=await press(page,'Enter');
  expect(s).toMatchObject({scene:'Title',menu:'main'});
  expect(await press(page,'Enter')).toMatchObject({scene:'Title',menu:'slots'});
  expect(await press(page,'Enter')).toMatchObject({scene:'Title',menu:'slot'});
  expect(await press(page,'Enter')).toMatchObject({scene:'Title',menu:'diff'});
  s=await press(page,'Enter',65);
  if(s.menu==='keys')s=await press(page,'Enter',90);
  else if(s.fade)s=await step(page,30);
  expect(s).toMatchObject({scene:'Prologue',fade:false});
  await press(page,'Escape',45);
  expect(await roofState(page)).toMatchObject({scene:'Play',room:'c_roof',x:35.5,feet:24,
    difficulty:'normal',...dry,coins:0,threats:0});
}

async function actualMarket(page:Page){
  await page.keyboard.down(R);
  try{
    await page.evaluate(()=>{
      const g=(window as unknown as Browser).__game;
      for(let i=0;i<300&&(g.scene as Play).def.id!=='c_market';i++)g.update();
    });
  }finally{await page.keyboard.up(R);}
  await step(page,20);
  const s=await roofState(page);
  expect(s).toMatchObject({room:'c_market',...dry});
  expect(s.feet).toBe(3);
}

async function capture(page:Page,info:TestInfo,name:string){
  await page.evaluate(()=>{
    const g=(window as unknown as Browser).__game;g.render(1);g.render(1);
  });
  await page.screenshot({path:info.outputPath(name+'.png')});
}

test('Fresh normal Expedition: the real title leads to a safe roof, one ordinary tap, and the Market',async({page},info)=>{
  await freshKeyboardToRoof(page);
  await capture(page,info,'fresh-roof-before-any-input');
  expect(await step(page,180)).toMatchObject({room:'c_roof',x:35.5,feet:24,...dry,coins:0,threats:0});
  const west=await step(page,25,[L]);
  expect(west.x).toBeLessThan(35.5);
  expect(west).toMatchObject({room:'c_roof',feet:24,...dry,coins:0});
  await step(page,4);
  const short=await step(page,1,[R,J]);
  expect(short.feet).toBeLessThan(24);
  const waited=await step(page,110,[R]);
  expect(waited).toMatchObject({room:'c_roof',feet:24,...dry});
  expect(waited.x).toBeCloseTo(46.6875,2);
  expect(waited.picked).not.toContain('secret:c_roof:moon');
  await capture(page,info,'early-tap-misses-safely-at-low-step');
  await step(page,1,[R,J]);
  await step(page,24,[R]);
  const climbed=await roofState(page);
  expect(climbed).toMatchObject({room:'c_roof',feet:23,...dry});
  expect(climbed.x).toBeGreaterThan(48);
  await capture(page,info,'ordinary-short-tap-on-broad-ridge');
  await actualMarket(page);
  await capture(page,info,'first-native-market-landing-no-upgrades');
  await step(page,40,[J]);
  expect(await step(page,18)).toMatchObject({room:'c_roof',feet:29,...dry});
});

test('A new player reads the real Market lever cue and reaches Bazaar with no upgrades',async({page},info)=>{
  await freshKeyboardToRoof(page);
  await step(page,100,[R]);await step(page,1,[R,J]);
  await actualMarket(page);
  await capture(page,info,'fresh-safe-landing-in-market');
  await page.keyboard.down(R);
  try{
    await page.evaluate(()=>{
      const g=(window as unknown as Browser).__game;
      for(let i=0;i<150&&(g.scene as Play).player.cx<26.875*16;i++)g.update();
    });
  }finally{await page.keyboard.up(R);}
  const before=await step(page,8);
  expect(before).toMatchObject({room:'c_market',feet:12,...dry,lift:false});
  expect(before.x).toBeGreaterThan(26.5);
  expect(before.x).toBeLessThan(28);
  expect(before.flags?.market_awning||0).toBe(0);
  expect(before.toast).toMatch(/по рычагу/);
  await capture(page,info,'real-strike-prompt-and-folded-market-awning');
  await step(page,1,['KeyX']);await step(page,44);
  expect(await roofState(page)).toMatchObject({room:'c_market',feet:12,...dry,lift:true,flags:{market_awning:1}});
  await capture(page,info,'native-strike-raises-market-awning');
  await step(page,12,[R]);await step(page,45,[R,J]);
  expect(await roofState(page)).toMatchObject({room:'c_market',feet:11,...dry});
  await step(page,15,[R]);await step(page,45,[R,J]);
  expect(await roofState(page)).toMatchObject({room:'c_market',feet:10,...dry});
  await step(page,25,[R]);await step(page,47,[R,J]);await step(page,110,[R]);await step(page,12);
  expect(await roofState(page)).toMatchObject({room:'c_bazaar',feet:11,...dry});
  await capture(page,info,'actual-arrival-in-bazaar-no-upgrades');
});

test('A real old Expedition Continue keeps the same roof samovar, progress, and the one-time ridge purse',async({page},info)=>{
  const keys=['coins:c_roof:ridge','secret:c_roof:letter','coins:c_roof:letter'];
  const older={...newSave(),saveId:'c_roof',coins:73,visited:['c_roof','c_market'],collected:keys};
  await title(page,older);
  let s=await press(page,'Enter');
  if(s.menu==='news')s=await press(page,'Enter');
  expect(s).toMatchObject({scene:'Title',menu:'main'});
  await press(page,'Enter',65);
  expect(await roofState(page)).toMatchObject({room:'c_roof',checkpoint:'c_roof',x:39.5,feet:24,...dry,coins:73,picked:keys});
  await capture(page,info,'known-roof-samovar-still-stands');
  await step(page,100,[R]);await step(page,1,[R,J]);await step(page,29,[R]);
  expect(await roofState(page)).toMatchObject({room:'c_roof',feet:23,...dry,coins:73,picked:keys});
  await actualMarket(page);
  expect(await roofState(page)).toMatchObject({coins:73,picked:keys});
});

test('A copied old save can walk safely, then retry after deliberately entering the old western spikes',async({page},info)=>{
  await title(page,copyRoofCheckpoint({...newSave(),saveId:'c_roof',visited:['c_roof'],coins:73}));
  let s=await press(page,'Enter');
  if(s.menu==='news')s=await press(page,'Enter');
  expect(s).toMatchObject({scene:'Title',menu:'main'});
  await press(page,'Enter',65);
  expect(await roofState(page)).toMatchObject({room:'c_roof',x:39.5,feet:24,checkpoint:'c_roof',coins:73,...dry});
  await step(page,110,[R]);expect(await step(page,60)).toMatchObject({x:46.6875,feet:24,...dry});
  await step(page,1,[R,J]);await step(page,24,[R]);expect(await step(page,20)).toMatchObject({feet:23,...dry});
  await step(page,180,[L]);expect(await step(page,10)).toMatchObject({x:34.3125,feet:24,...dry});
  await step(page,8,[L,J]);await step(page,20,[L]);
  const moon=await step(page,10);
  expect(moon).toMatchObject({room:'c_roof',feet:23,...dry});
  expect(moon.picked).toContain('secret:c_roof:moon');
  for(let hp=5;hp>0;hp--){
    const hurt=await step(page,100,[L],hp);
    expect(hurt).toMatchObject({room:'c_roof',hp:hp-1,mode:hp>1?'frozen':'dead'});
    expect(hurt.feet).toBeGreaterThan(28);
    if(hp>1)expect(await step(page,90)).toMatchObject({room:'c_roof',hp:hp-1,feet:23,mode:'normal',deaths:0});
  }
  await step(page,150);
  expect(await roofState(page)).toMatchObject({...dry,deaths:1,room:'c_roof',x:39.5,feet:24,checkpoint:'c_roof'});
  await capture(page,info,'copied-save-retries-at-the-old-samovar');
});

// Canvas hit zones from Title/Prologue's actual 480×270 menu layout.
async function menuTouch(page:Page,item?:number){
  const xy=await page.evaluate((item)=>{
    const w=window as unknown as Browser,g=w.__game;
    g.render(1);g.render(1);
    const box=document.getElementById('game')!.getBoundingClientRect(),v=w.__view();
    let x=264,y=162;
    if(item!==null){
      if(g.scene?.id==='Prologue'){x=422;y=250;}
      else {
        const scene=g.scene as Title;
        if(scene.page==='main'){x=240;y=scene.mainY(0)+6;}
        else if(scene.page==='slots'){x=100;y=120;}
        else if(scene.page==='slot'){x=85;y=201;}
        else if(scene.page==='diff'){x=106;y=55+42*item;}
        else throw Error('Unexpected title screen: '+scene.page);
      }
    }
    const u=(x+(v.w-480)/2)/v.w,a=(y+(v.h-270)/2)/v.h;
    return v.rot?[box.right-a*box.width,box.top+u*box.height]:[box.left+u*box.width,box.top+a*box.height];
  },item??null);
  await page.touchscreen.tap(xy[0]!,xy[1]!);
  return step(page,20);
}

test.describe('fresh landscape touchscreen',()=>{
  test.use({hasTouch:true,isMobile:true,viewport:{width:667,height:375},deviceScaleFactor:1});
  test('Actual title taps, Intro Skip and two-thumb ordinary first jump in a genuinely empty slot',async({page},info)=>{
    await auditTouches(page);await title(page);
    let s=await menuTouch(page);
    if(s.menu==='news')s=await menuTouch(page);
    expect(s).toMatchObject({scene:'Title',menu:'main'});
    expect(await menuTouch(page,0)).toMatchObject({scene:'Title',menu:'slots'});
    expect(await menuTouch(page,0)).toMatchObject({scene:'Title',menu:'slot'});
    expect(await menuTouch(page,0)).toMatchObject({scene:'Title',menu:'diff'});
    await menuTouch(page,1);await step(page,75);
    expect(await roofState(page)).toMatchObject({scene:'Prologue',fade:false});
    await menuTouch(page,0);await step(page,48);
    expect(await roofState(page)).toMatchObject({scene:'Play',room:'c_roof',feet:24,x:35.5,...dry,device:'touch'});
    await capture(page,info,'fresh-touch-roof-and-controls');
    expect(await page.evaluate(()=>{
      const touch=(window as unknown as Browser).__touch;
      return {menu:touch.menuMode(),advance:touch.advanceMode()};
    })).toEqual({menu:false,advance:false});
    const t=new FannTouch(page,await page.context().newCDPSession(page));
    const liveTouchBits=()=>page.evaluate(()=>(window as unknown as Browser).__game.input.touchMask);
    await t.stick(43,0);expect((await liveTouchBits())&BIT.right).toBe(BIT.right);
    await step(page,100);
    expect(await roofState(page)).toMatchObject({feet:24,...dry});
    await t.button('jump');expect((await liveTouchBits())&(BIT.right|BIT.jump)).toBe(BIT.right|BIT.jump);
    await step(page,1);
    await t.release(false,n=>step(page,n));
    await t.stick(43,0);expect((await liveTouchBits())&BIT.right).toBe(BIT.right);
    await step(page,21);
    const bank=await roofState(page);
    expect(bank).toMatchObject({room:'c_roof',feet:23,...dry});
    expect(bank.x).toBeGreaterThan(48);
    await t.release(false,n=>step(page,n));
    await capture(page,info,'trusted-two-thumb-short-hop-no-dash');
    const event=await page.evaluate(()=>(window as unknown as Browser).__fannTouchAudit);
    expect(event).toMatchObject({keyboard:0,synthetic:0,maxActive:2});
    expect(event.trusted.pointerdown).toBeGreaterThan(5);
  });
});
