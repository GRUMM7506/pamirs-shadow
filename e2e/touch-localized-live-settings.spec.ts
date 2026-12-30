import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Play } from '../src/game/play';
import type { SaveData } from '../src/game/save';
import type { Title } from '../src/ui/title';
import type { PauseMenu } from '../src/ui/pause';
import type { Lang } from '../src/game/settings';
import { BIT } from '../src/engine/input';
import { GLYPH_CHARS, GLYPH_H, glyphDef, textWidth } from '../src/gfx/font';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

// Exact older-save checkpoint fixture, like expedition-hisor-seal-native.spec.ts.
// The hero walks to the first ordinary (not hidden/secret) Hall bowl himself.
const slot = 'expedition4:pamir_shadow_slot_0';
const settingsKey = 'expedition4:pamir_shadow_settings';
const room = 'h_hall';
const kit: SaveData['abilities'] = ['dash','pogo','wall','swim','light','double','hook'];
const guardians = ['serpent','dev','nahang','bronze','dark','leopard'];
const expected = {
  en: { light: 'Light', cast: 'Beam', dash: 'Dash', prompt: 'Hold Light' },
  tg: { light: 'Нур', cast: 'Шуоъ', dash: 'Ҷаст', prompt: 'Нур-ро нигоҳ дор' },
  ru: { light: 'Свет', cast: 'Луч', dash: 'Рывок', prompt: 'Держи Свет' },
} as const;
type WindowProbe = Omit<FannWindow,'__view'> & {
  __view(): ReturnType<FannWindow['__view']> & { ox: number; oy: number };
  __localeScene?: Play;
  __castWitness?: {frame:number;mask:number;cur:number;prev:number;fuel:number;lit:boolean;castCd:number};
  __restoreCastProbe?: () => void;
};
const read = (page: Page) => page.evaluate(() => {
  const w = window as unknown as WindowProbe, g = w.__game, p = g.scene as Play;
  const m = p.modal as PauseMenu | null;
  const settings = m?.settings;
  return {
    scene: g.scene?.id, room: p.def?.id, fading: g.fading, device: g.input.device,
    lang: g.settings.lang, rev: g.input.labelRev, guidance: p.save?.routeGuidance,
    abilities: p.save?.abilities, flags: p.save?.flags, coins: p.save?.coins,
    deaths: p.save?.deaths, hp: p.hp, x: p.player?.cx, grounded: p.player?.onGround,
    fuel: p.light, lit: p.lighting, castCd: p.castCd, dashCd:p.player?.dashCd,
    modal: m?.page ?? null, selection: settings?.sel, settingsPage: settings?.page,
    buttons: w.__touch.buttons().map(({ id, bits, x, y, r, color }) => ({ id, bits, x, y, r, color })),
    frame: w.__view(), origin: performance.timeOrigin,
    sameScene: w.__localeScene === p, mask: g.input.touchMask, opacity: g.settings.touchOpacity,
    bounds:g.canvas.getBoundingClientRect().toJSON() as {x:number;y:number;width:number;height:number},
    size: g.settings.touchSize,
  };
});

/** Use actual CSS rotation + centred fixed menu frame, not keyboard or dev actor methods. */
async function tapMenu(page: Page, x: number, y: number) {
  const point = await page.evaluate(({ x, y }) => {
    const v = (window as unknown as WindowProbe).__view();
    const r = document.querySelector('canvas#game')!.getBoundingClientRect();
    const u = (x + v.ox) / v.w, k = (y + v.oy) / v.h;
    return v.rot ? { x: r.right - r.width*k, y: r.top + r.height*u }
      : { x: r.left + r.width*u, y: r.top + r.height*k };
  }, { x, y });
  await page.touchscreen.tap(point.x, point.y);
  await page.waitForFunction(() => {
    const i = (window as unknown as WindowProbe).__game.input;
    return !i.queue.length && !i.touchMask && !i.cur;
  });
  await liveFrames(page, 3);
}

async function continueFromTitle(page: Page, touch: FannTouch) {
  await page.goto('/?world=expedition&hd=1');
  await page.waitForFunction(() => {
    const g = (window as unknown as WindowProbe).__game;
    return g?.scene?.id === 'Title' && (g.scene as Title).t > 25 && !g.fading;
  });
  await tapMenu(page, 240, 60);
  // Real news screen may appear for an imported old save. Close through its Back icon.
  const titlePage = () => page.evaluate(() => ((window as unknown as WindowProbe).__game.scene as Title).page);
  await expect.poll(titlePage).toMatch(/^(main|news)$/);
  await liveFrames(page, 5);
  if (await titlePage() === 'news') {
    await touch.button('back');
    try { await expect.poll(titlePage).toBe('main'); } finally { await touch.release(); }
  }
  await liveFrames(page, 25);
  const y = await page.evaluate(() => {
    const t = (window as unknown as WindowProbe).__game.scene as Title;
    // Reading the real title layout; no selecting state through the test.
    const i = t.mainItems().indexOf('Продолжить');
    if (i < 0) throw new Error('The saved Expedition slot is missing');
    return t.mainPoint(i);
  });
  await tapMenu(page, y.x, y.y);
  const titleState=()=>page.evaluate(()=>{
    const w=window as unknown as WindowProbe,g=w.__game,t=g.scene as Title;
    return {scene:g.scene?.id,page:t.page,sel:t.sel,fading:g.fading,queue:g.input.queue.length,
      view:w.__view(),bounds:g.canvas.getBoundingClientRect().toJSON(),message:t.msg,frame:g.input.frame};
  });
  // A true menu tap must start the existing fade, then enter the actual Play
  // scene; its live render can be slow for the giant Hall room on this runner.
  // No direct resumeSlot/actor-state setter, no synthetic keyboard fallback.
  try{
    await expect.poll(async()=>{const s=await titleState();return s.fading||s.scene==='Play';},{timeout:8000}).toBe(true);
    await expect.poll(async () => (await read(page)).scene,{timeout:30000}).toBe('Play');
    await expect.poll(async () => (await read(page)).fading,{timeout:30000}).toBe(false);
  }catch(e){
    console.log('Live title transition:',JSON.stringify(await titleState()),'menuY',y);
    throw e;
  }
}

async function walkTo(page: Page, touch: FannTouch, target: number) {
  // Actual body on the upper floor, never teleported.
  for (let i=0; i<22; i++) {
    const state = await read(page),delta=target-state.x/16;
    if (Math.abs(delta) < .4) break;
    const dir = delta>0?1:-1;
    await touch.stick(dir*20, 0);
    try {
      await touch.mask(dir > 0 ? BIT.right : BIT.left);
      // The real fixed loop can consume several frames between a positive
      // rAF observation and CDP release. Brake early on a long leg and use
      // short *trusted live* pulses for fine placement, not actor mutation.
      if(Math.abs(delta)>2.4) {
        const stop=target-dir*1.35;
        await page.waitForFunction(({ dir, stop }) => {
          const p = (window as unknown as WindowProbe).__game.scene as Play;
          return dir > 0 ? p.player.cx/16 >= stop : p.player.cx/16 <= stop;
        }, { dir,stop }, { timeout: 8000 });
      }else await liveFrames(page,Math.abs(delta)>1.2?3:1);
    } finally { await touch.releaseAtNextFrame(); }
    await page.waitForFunction(()=>(window as unknown as WindowProbe).__game.input.touchMask===0);
    await liveFrames(page, 8);
  }
  const s = await read(page);
  expect(s.room).toBe(room);
  expect(Math.abs(s.x/16 - target)).toBeLessThan(.65);
  expect(s.grounded).toBe(true);
  expect(s.hp).toBe(5);
}

async function changeLocale(page: Page, touch: FannTouch, from: Lang, to: Lang) {
  await touch.button('pause');
  try { await expect.poll(async () => (await read(page)).modal).toBe('main'); } finally { await touch.release(); }
  await liveFrames(page, 4);
  const menuY = await page.evaluate(() => {
    const m = ((window as unknown as WindowProbe).__game.scene as Play).modal as PauseMenu;
    const items = m.items();
    const i = items.indexOf('Настройки');
    if (i < 0) throw new Error('No real Pause Settings item');
    return m.mainRowY(i) + 5;
  });
  await tapMenu(page, 80, menuY);
  await expect.poll(async () => (await read(page)).modal).toBe('settings');
  expect((await read(page)).lang).toBe(from);
  const row = await page.evaluate(() => {
    const m = ((window as unknown as WindowProbe).__game.scene as Play).modal as PauseMenu;
    const rows = m.settings!.rows();
    const i = rows.findIndex(r => ['Language','Забон','Язык'].includes(r.label));
    if(i<0) throw new Error('Language option is not present');
    return i;
  });
  // Read the physical bounds of the named option; both touches go through the canvas.
  expect(row).toBe(5);
  const box = await page.evaluate(i=>(((window as unknown as WindowProbe).__game.scene as Play).modal as PauseMenu).settings!.optionBox(i),row);
  const y = box.y + box.h/2;
  // Tapping a new row also confirms it, as tapPlan specifies. Both transitions
  // therefore take two real forward steps in the menu (EN→RU→TG, TG→EN→RU).
  const middle = from === 'en' ? 'ru' : 'en';
  expect(['en:tg','tg:ru']).toContain(from+':'+to);
  await tapMenu(page, box.x+18, y);
  await expect.poll(async () => (await read(page)).lang).toBe(middle);
  expect((await read(page)).selection).toBe(row);
  await tapMenu(page, box.x+box.w-12, y);
  await expect.poll(async () => (await read(page)).lang).toBe(to);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).lang, settingsKey)).toBe(to);
  await touch.button('back');
  try { await expect.poll(async () => (await read(page)).modal).toBe('main'); } finally { await touch.release(); }
  await liveFrames(page, 4);
  await touch.button('back');
  try { await expect.poll(async () => (await read(page)).modal).toBe(null); } finally { await touch.release(); }
  await liveFrames(page, 6);
}

/** Build the independent literal expected glyph mask, never from runtime button labels. */
function bitmap(text: string) {
  const w = textWidth(text), dots: [number, number][] = [];
  let x=0;
  for (const c of text) {
    if (c===' ') { x+=3; continue; }
    const def = glyphDef(c);
    if (!def) throw new Error('Unsupported explicit glyph: '+c);
    def.rows.forEach((line,y) => [...line].forEach((pixel,dx) => {
      if(pixel==='#') dots.push([x+dx,def.top+y]);
    }));
    x+=def.w+1;
  }
  return { w, dots };
}
const atlas: Record<string,{x:number;w:number}> = {};
let atlasWidth=8;
for(const c of new Set(GLYPH_CHARS())) {
  const d=glyphDef(c)!;
  atlas[c]={x:atlasWidth-8,w:d.w};
  atlasWidth+=d.w+1;
}

/** Trace a real Game.render call (all calls forwarded unchanged). Observe source
 * pixels of already blitted cached text/sprite, and exact direct font glyph blits.
 * An assertion on buttons().label alone would miss both stale sprite caches and
 * localized word-vs-key mismatch. No replacement scene, hint, font or game input.
 */
async function painted(page: Page, lang: Lang) {
  const e=expected[lang];
  return page.evaluate(({ words, bitmaps, glyphs, atlasWidth, height }) => {
    const w=window as unknown as WindowProbe, g=w.__game, ctx=g.ctx;
    const controls=w.__touch.buttons(), original=ctx.drawImage;
    type Blit={args:unknown[];alpha:number;scale:number;inside:boolean};
    const blits:Blit[]=[];
    ctx.drawImage=new Proxy(original,{apply(fn,that,args:unknown[]){
      const [source,...n]=args as [HTMLCanvasElement,...number[]];
      const tr=ctx.getTransform();
      const x=n.length===8?n[4]!:n[0]!,y=n.length===8?n[5]!:n[1]!;
      const dw=n.length===8?n[6]!:n.length===4?n[2]!:source.width;
      const dh=n.length===8?n[7]!:n.length===4?n[3]!:source.height;
      const inside=tr.e+tr.a*x>=0&&tr.f+tr.d*y>=0&&tr.e+tr.a*(x+dw)<=ctx.canvas.width+.01&&tr.f+tr.d*(y+dh)<=ctx.canvas.height+.01;
      blits.push({args,alpha:ctx.globalAlpha,scale:tr.a,inside});
      return Reflect.apply(fn,that,args);
    }});
    try { g.render(1); } finally { ctx.drawImage=original; }
    const rgb=(pixels:Uint8ClampedArray,width:number,x:number,y:number,color:readonly number[])=>{
      const i=(y*width+x)*4;
      return color.every((c,j)=>pixels[i+j]===c);
    };
    const inner=(id:'light'|'dash')=>{
      const b=controls.find(b=>b.id===id)!,r=b.r+3;
      const hit=blits.find(({args,alpha})=>args.length===5&&alpha>0&&args[1]===b.x-r&&args[2]===b.y-r&&args[3]===2*r&&args[4]===2*r);
      if (!hit) throw new Error('No actual overlay blit at '+id);
      const image=hit.args[0] as HTMLCanvasElement,s=hit.scale;
      const data=image.getContext('2d')!.getImageData(0,0,image.width,image.height).data;
      const bm=bitmaps[id],startX=Math.round(r-bm.w/2),startY=Math.round(r+b.r*.3);
      // Verify exact white caption pixels, including absence outside the expected
      // literal mask on the whole caption strip. Small Light intentionally has no label.
      const wanted=new Set(b.r>=15?bm.dots.map(([x,y])=>(startY+y)+','+(startX+x)):[]);
      let missing=0,extra=0;
      for(let y=startY;y<startY+height;y++)for(let x=0;x<Math.floor(image.width/s);x++){
        // At 1× this samples the actual pixels; also valid on integer HD backing stores.
        const xi=Math.floor((x+.5)*s),yi=Math.floor((y+.5)*s);
        if(yi>=image.height)continue;
        const actual=rgb(data,image.width,xi,yi,[244,236,216,255]),want=wanted.has(y+','+x);
        if(want&&!actual)missing++;if(actual&&!want)extra++;
      }
      return { missing,extra,omitted:b.r<15,inside:hit.inside,alpha:hit.alpha };
    };
    const cast=controls.find(b=>b.id==='cast')!, bm=bitmaps.cast;
    const x0=Math.round(cast.x-cast.r-3-bm.w),y0=Math.round(cast.y-5);
    let x=x0;
    const castGlyphs=[...words.cast].map(c=>{
      const ch=glyphs[c]!;
      const ok=blits.some(({args,alpha,inside})=>{
        const src=args[0] as HTMLCanvasElement;
        return alpha>0&&inside&&args.length===9&&src.width===atlasWidth&&src.height===height&&
          args[1]===ch.x&&args[2]===0&&args[3]===ch.w&&args[4]===height&&args[5]===x&&args[6]===y0&&args[7]===ch.w&&args[8]===height;
      });
      x+=ch.w+1; return ok;
    });
    // promptLabel uses the cached authored text with 2px transparent padding.
    // Compare the full actual source bitmap (not only its width or a substring).
    const p=bitmaps.prompt,pw=p.w+4,ph=height+4;
    const points=new Set(p.dots.map(([x,y])=>(y+2)+','+(x+2)));
    const prompt=blits.some(({args,alpha,inside})=>{
      if(args.length!==3||alpha<=0||!inside)return false;
      const src=args[0] as HTMLCanvasElement;
      if (!(src instanceof HTMLCanvasElement)||src.width!==pw||src.height!==ph)return false;
      const sourceContext=src.getContext('2d');if(!sourceContext)return false;
      const data=sourceContext.getImageData(0,0,pw,ph).data;
      for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){
        if(points.has(y+','+x)){if(!rgb(data,pw,x,y,[255,233,168,255]))return false;}
        else if(data[(y*pw+x)*4+3]!==0)return false;
      }
      return true;
    });
    return { light:inner('light'),dash:inner('dash'),castGlyphs,prompt };
  }, { words:e, bitmaps:{light:bitmap(e.light),cast:bitmap(e.cast),dash:bitmap(e.dash),prompt:bitmap(e.prompt)},
    glyphs:atlas,atlasWidth,height:GLYPH_H });
}

async function assertVisual(page: Page, info: TestInfo, lang: Lang) {
  const result=await painted(page,lang);
  expect(result.light,JSON.stringify(result)).toMatchObject({missing:0,extra:0,inside:true});
  expect(result.dash,JSON.stringify(result)).toMatchObject({missing:0,extra:0,inside:true});
  expect(result.light.alpha).toBeGreaterThan(0);
  expect(result.dash.alpha).toBeGreaterThan(0);
  expect(result.castGlyphs).toEqual([...expected[lang].cast].map(()=>true));
  expect(result.prompt,JSON.stringify(result)).toBe(true);
  // At min scale r<15 is the existing icon-only Light policy, not a lost caption.
  const light=(await read(page)).buttons.find(b=>b.id==='light')!;
  expect(result.light.omitted).toBe(light.r<15);
  await info.attach('live-'+lang,{body:await page.screenshot(),contentType:'image/png'});
}

for(const fixture of [
  {name:'landscape-min',viewport:{width:844,height:390},size:.7,rot:false,guidance:'explore'},
  {name:'rotated-mid',viewport:{width:390,height:844},size:1,rot:true,guidance:'hints'},
  {name:'landscape-max',viewport:{width:844,height:390},size:1.5,rot:false,guidance:'help'},
] as const){
  test('live Settings touch labels, actual Hall hint and controls • '+fixture.name,async({browser,baseURL},info)=>{
    const context=await browser.newContext({baseURL,viewport:fixture.viewport,isMobile:true,hasTouch:true,
      deviceScaleFactor:1,serviceWorkers:'block'});
    try{
      const page=await context.newPage();
      const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
      await auditTouches(page);
      await page.addInitScript(({slot,settingsKey,kit,guardians,room,size,guidance})=>{
        localStorage.setItem('expedition4:pamir_shadow_last','0');
        localStorage.setItem(settingsKey,JSON.stringify({lang:'en',sfx:0,music:0,touchSize:size,
          touchOpacity:.75,quality:1,shake:false,flashes:false}));
        if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
          version:3,room,saveId:room,abilities:kit,coins:117,maxHp:5,lightMax:3,
          bosses:guardians,flags:{p_return_report_sent:1,'q:observatory':1},
          visited:['c_alley','h_gate',room],amulets:[],equipped:[],frescoes:[],collected:[],
          ending:null,difficulty:'normal',routeGuidance:guidance,deaths:0,
        }));
      },{slot,settingsKey,kit,guardians,room,size:fixture.size,guidance:fixture.guidance});
      const touch=new FannTouch(page,await context.newCDPSession(page));
      await continueFromTitle(page,touch);
      await walkTo(page,touch,24.9);
      await page.evaluate(()=>{const w=window as unknown as WindowProbe;w.__localeScene=w.__game.scene as Play;});
      const baseline=await read(page);
      expect(baseline).toMatchObject({room,lang:'en',device:'touch',guidance:fixture.guidance,abilities:kit,
        sameScene:true,mask:0,size:fixture.size,opacity:.75,frame:{rot:fixture.rot},coins:117,deaths:0});
      expect(baseline.buttons.map(b=>[b.id,b.bits])).toEqual([
        ['jump',BIT.jump|BIT.confirm],['attack',BIT.attack],['dash',BIT.dash],['light',BIT.light],
        ['cast',BIT.cast],['heal',BIT.heal],['pause',BIT.pause|BIT.back],['map',BIT.map],
      ]);
      expect(baseline.flags?.['lamp:h_hall:3,13']??0).toBe(0);
      await assertVisual(page,info,'en');
      let priorRevision=baseline.rev;
      for(const [from,to] of [['en','tg'],['tg','ru']] as const){
        await changeLocale(page,touch,from,to);
        const current=await read(page);
        expect(current).toMatchObject({room,lang:to,device:'touch',guidance:fixture.guidance,
          abilities:baseline.abilities,sameScene:true,origin:baseline.origin,frame:baseline.frame,
          buttons:baseline.buttons,bounds:baseline.bounds,size:baseline.size,opacity:baseline.opacity,coins:baseline.coins,
          deaths:baseline.deaths,mask:0});
        expect(Math.abs(current.x-baseline.x)).toBeLessThan(8);
        expect(current.rev).toBe(priorRevision+2);
        priorRevision=current.rev;
        await liveFrames(page,5);
        expect((await read(page)).rev).toBe(priorRevision);
        expect(current.flags?.['lamp:h_hall:3,13']??0).toBe(0);
        await assertVisual(page,info,to);
      }

      // Real held Light must light the world, never Cast; real Cast must spend
      // one unit and emit a cooldown, never hold the light button. Keep the
      // ordinary Hall puzzle uncompleted: only short input and no solution.
      await walkTo(page,touch,19.5); // outside the bowl's 1.45-tile interaction range
      const before=await read(page);
      await touch.button('light');
      try{
        await expect.poll(async()=>(await read(page)).mask).toBe(BIT.light);
        await expect.poll(async()=>(await read(page)).lit).toBe(true);
        expect((await read(page)).castCd).toBe(0);
      }finally{await touch.release();}
      await expect.poll(async()=>(await read(page)).lit).toBe(false);
      expect((await read(page)).fuel).toBeLessThan(before.fuel);
      expect((await read(page)).flags?.['lamp:h_hall:3,13']??0).toBe(0);
      const afterLight=await read(page);
      // Cast is edge-triggered; its cooldown is only 22 ticks. Latch the actual
      // first physical Cast edge after the forwarded update, before CDP or a
      // delayed rAF observer can miss that transient. No input or actor mutation.
      await page.evaluate(cast=>{
        const w=window as unknown as WindowProbe,g=w.__game,p=g.scene as Play;
        const original=g.update;
        const update=()=>{
          original.call(g);
          const i=g.input;
          if(g.scene===p&&!w.__castWitness&&i.touchMask===cast&&i.cur===cast&&!(i.prev&cast)){
            w.__castWitness={frame:i.frame,mask:i.touchMask,cur:i.cur,prev:i.prev,
              fuel:p.light,lit:p.lighting,castCd:p.castCd};
          }
        };
        delete w.__castWitness;
        g.update=update;
        w.__restoreCastProbe=()=>{g.update=original;delete w.__restoreCastProbe;delete w.__castWitness;};
      },BIT.cast);
      try{
        await touch.button('cast');
        await expect.poll(async()=>(await read(page)).mask).toBe(BIT.cast);
        const witness=await page.waitForFunction(()=>(window as unknown as WindowProbe).__castWitness,
          undefined,{timeout:15000}).then(h=>h.jsonValue());
        if(!witness)throw new Error('Physical Cast edge witness missing');
        expect(witness).toMatchObject({mask:BIT.cast,cur:BIT.cast,lit:false});
        expect(witness.prev&BIT.cast).toBe(0);
        expect(witness.castCd).toBeGreaterThan(0);
        expect(witness.fuel).toBeLessThanOrEqual(afterLight.fuel-.99);
        expect(witness.fuel).toBeCloseTo(afterLight.fuel-1,2);
      }finally{
        await page.evaluate(()=>(window as unknown as WindowProbe).__restoreCastProbe?.());
        await touch.releaseAtNextFrame();
        const after=await page.evaluate(()=>(window as unknown as WindowProbe).__game.input.frame);
        await page.waitForFunction(after=>{
          const i=(window as unknown as WindowProbe).__game.input;
          return i.frame>=after+2&&i.touchMask===0&&i.cur===0&&i.queue.length===0;
        },after,{timeout:15000});
      }
      // Dash is the same physical input for the owned hook as for dash. The
      // Hall has no grappling ring: here this input must perform a real dash.
      await liveFrames(page,24);
      const preDash=await read(page);
      await touch.button('dash');
      try{
        await expect.poll(async()=>(await read(page)).mask).toBe(BIT.dash);
        await page.waitForFunction(({x})=>{
          const p=(window as unknown as WindowProbe).__game.scene as Play;
          return p.player.dashCd>0&&Math.abs(p.player.cx-x)>20;
        },{x:preDash.x});
      }finally{await touch.release();}
      const final=await read(page);
      expect(final).toMatchObject({room,guidance:fixture.guidance,abilities:kit,sameScene:true,mask:0,
        lang:'ru',origin:baseline.origin,frame:baseline.frame,device:'touch',deaths:0});
      const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
      expect(audit).toMatchObject({keyboard:0,synthetic:0});
      expect(audit.trusted.pointerdown).toBeGreaterThan(10);
      expect(errors).toEqual([]);
    }finally{await context.close();}
  });
}
