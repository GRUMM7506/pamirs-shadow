import { expect,test,type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Title } from '../src/ui/title';
import { WORLD_SWITCH_ITEM, worldSwitchRow } from '../src/ui/world-mode-switch';

type Probe = Window & { __game: Game; __loop: Loop; __view(): { w: number; h: number; ox: number; oy: number; rot: boolean } };
const slot=(prefix:string,i=0)=>prefix+'pamir_shadow_slot_'+i;
const trail=(prefix:string,i=0)=>prefix+'pamir_shadow_trail_'+i;
const snapshotKeys=['','expedition4:','atlas4:'].flatMap(prefix=>[slot(prefix),slot(prefix,1),trail(prefix),trail(prefix,1)]);
const modes=[
  { lang:'ru', touch:false, viewport:{width:960,height:540} },
  { lang:'tg', touch:true, viewport:{width:390,height:844} },
  { lang:'en', touch:true, viewport:{width:844,height:390} },
] as const;

async function harness(page:Page, touch:boolean) {
  const tick=(n:number)=>page.evaluate(n=>{
    const g=(window as unknown as Probe).__game;
    for(let i=0;i<n;i++)g.update();
  },n);
  const key=async(k:string,n=1)=>{
    await page.keyboard.down(k);
    try{await tick(n);}finally{await page.keyboard.up(k);}
    await tick(1);
  };
  const pt=async(x:number,y:number)=>page.evaluate(({x,y})=>{
    const w=window as unknown as Probe;
    w.__game.render(1);w.__game.render(1);
    const v=w.__view(),r=document.querySelector('#game')!.getBoundingClientRect();
    const u=(x+v.ox)/v.w,k=(y+v.oy)/v.h;
    return v.rot?[r.right-r.width*k,r.top+r.height*u]:[r.left+r.width*u,r.top+r.height*k];
  },{x,y});
  const tap=async(x:number,y:number)=>{
    const p=await pt(x,y);
    await page.touchscreen.tap(p[0]!,p[1]!);
    await tick(80);
  };
  const title=()=>page.evaluate(()=>{
    const w=window as unknown as Probe, g=w.__game, t=g.scene as Title;
    return {id:t.id,page:t.page,sel:t.sel,items:t.mainItems(),coins:t.slots[0]?.coins,lang:g.settings.lang,
      rot:w.__view().rot};
  });
  const main=async()=>{
    await page.waitForFunction(()=>!!(window as unknown as Probe).__loop);
    await tick(75);
    if(touch)await tap(240,187);else await key('Enter');
    if((await title()).page==='news'){
      if(touch)await tap(240,228);else await key('Escape');
    }
    expect((await title()).page).toBe('main');
    await tick(80);
  };
  const point=()=>page.evaluate(item=>{
    const t=(window as unknown as Probe).__game.scene as Title;
    const i=t.mainItems().indexOf(item);
    if(i<0)throw Error('switch not available');
    return t.mainPoint(i);
  },WORLD_SWITCH_ITEM);
  const open=async()=>{
    if(touch){const p=await point();await tap(p.x,p.y);}
    else{
      const s=await title(),dest=s.items.indexOf(WORLD_SWITCH_ITEM);
      expect(dest).toBe(s.items.length-1);
      if(s.sel===0)await key('ArrowUp');
      else if(s.sel!==dest)for(let i=s.sel;i<dest;i++)await key('ArrowDown');
      await key('Enter');
    }
    expect((await title()).page).toBe('edition');
    await tick(20);
  };
  const cancel=async()=>{
    if(touch){const p=worldSwitchRow(1);await tap(p.x+p.w/2,p.y+p.h/2);}
    else await key('Enter');
    expect((await title()).page).toBe('main');
  };
  const select=async(expected:RegExp)=>{
    if(!touch)await key('ArrowUp');
    const navigation=page.waitForURL(expected,{timeout:45_000});
    try {
      if(touch){
        const row=worldSwitchRow(0),p=await pt(row.x+row.w/2,row.y+row.h/2);
        await page.touchscreen.tap(p[0]!,p[1]!);
        await tick(20);
      }else{
        await page.keyboard.down('Enter');
        try{await tick(2);}finally{await page.keyboard.up('Enter');}
      }
    }catch(e) {
      // The old context is intentionally destroyed by a full document navigation.
      if(!String(e).includes('Execution context was destroyed'))throw e;
    }
    await navigation;
    await main();
  };
  const snapshot=()=>page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),snapshotKeys);
  const shot=()=>page.evaluate(()=>{
    const g=(window as unknown as Probe).__game;
    for(let i=0;i<10;i++)g.render(1);
  });
  return {title,main,open,cancel,select,snapshot,shot};
}

for(const mode of modes){
  test.describe('Edition navigation '+mode.lang,()=>{
    test.use({viewport:mode.viewport,hasTouch:mode.touch,isMobile:mode.touch,deviceScaleFactor:1,serviceWorkers:'block'});
    test('real title controls, safe cancellation, both explicit URLs, unchanged saves and trails',async({page},info)=>{
      await page.addInitScript(({mode,snapshotKeys})=>{
        let loop:Loop;
        Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
        if(localStorage.getItem('qa:world-switch'))return;
        for(const [prefix,coins] of [['',47],['expedition4:',113],['atlas4:',17]] as const){
          for(const i of [0,1]) {
            localStorage.setItem(prefix+'pamir_shadow_slot_'+i,JSON.stringify({
              version:3,room:'c_roof',saveId:'c_roof',coins:coins+i,visited:['c_roof'],flags:{},ending:null,
            }));
            localStorage.setItem(prefix+'pamir_shadow_trail_'+i,'disposable QA trail '+prefix+i);
          }
          localStorage.setItem(prefix+'pamir_shadow_last','0');
          localStorage.setItem(prefix+'pamir_shadow_settings',JSON.stringify({lang:mode.lang,sfx:0,music:0,fullscreen:false,keysAsked:true,shake:false}));
        }
        localStorage.setItem('qa:world-switch',String(snapshotKeys.length));
      },{mode,snapshotKeys});
      const h=await harness(page,mode.touch);
      await page.goto('/?world=expedition&hd=1&safe=0,0,0,0&unknown=remove');
      await h.main();
      expect(await h.title()).toMatchObject({coins:113,lang:mode.lang,rot:mode.lang==='tg'});
      const before=await h.snapshot();
      expect(Object.values(before).every(v=>typeof v==='string')).toBe(true);
      await h.shot();
      await page.screenshot({path:info.outputPath('expedition-'+mode.lang+'.png')});
      await h.open();
      await h.shot();
      await page.screenshot({path:info.outputPath('confirm-'+mode.lang+'.png')});
      await h.cancel();
      expect(new URL(page.url()).searchParams.get('world')).toBe('expedition');
      expect(await h.snapshot()).toEqual(before);
      await h.open();
      await h.select(/\?world=classic&hd=1&safe=0,0,0,0$/);
      expect(await h.title()).toMatchObject({coins:47,lang:mode.lang});
      expect(await h.snapshot()).toEqual(before);
      await h.shot();
      await page.screenshot({path:info.outputPath('classic-'+mode.lang+'.png')});
      await h.open();
      await h.select(/\?world=expedition&hd=1&safe=0,0,0,0$/);
      expect(await h.title()).toMatchObject({coins:113,lang:mode.lang});
      expect(await h.snapshot()).toEqual(before);
    });
  });
}
