import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const outside='r_sogd_gate_top', inside='r_sogd_gate_inside';
const dye='r_dye', cistern='r_sogd_cistern', fault='k_trail_fault';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up='ArrowUp', jump='Space',dash='KeyC';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim', 'light'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function insideJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], options:{collected?:string[];hearts?:number;lang?:'ru'|'tg'|'en'}={}) {
  await page.addInitScript(({ abilities, slot, spawn, flags, bosses, options }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if(options.lang) localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:options.lang}));
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: spawn, saveId: spawn,
      abilities, coins:41, collected:options.collected??[],heartShards:options.hearts??0, visited:['l_village','l_cave','r_crypt',spawn],
      flags: { l_supply_live: 1, l_lantern_lit: 1, v_float_line: 1, q_old_inlet_note: 1, ...flags },
      bosses, difficulty:'normal', amulets:[], equipped:[],
    }));
  }, { abilities, slot, spawn, flags, bosses, options });

  const updates = (n: number) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
  }, n);
  const keys = async (inputs: string[], frames: number, settle = 0) => {
    for (const k of inputs) await page.keyboard.down(k);
    try { await updates(frames); } finally { for (const k of inputs) await page.keyboard.up(k); }
    if (settle) await updates(settle);
  };
  const read = () => page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16,
      hp: p.hp, deaths: p.save.deaths,
      oxygen: p.player.air, wet: p.player.inWater, grounded: p.player.onGround,
      flags: p.save.flags, coins: p.save.coins, collected: p.save.collected, bosses: p.save.bosses,
      visited: p.save.visited, abilities: p.save.abilities,
      heartShards:p.save.heartShards,
      toast:p.toast?.raw ?? p.toast?.text ?? null,
      saveRoom:p.save.room, locale:p.game.settings.lang,
      modal:!!p.modal,
      words:(p.modal as null|{script?:{who:string;text:string}[]})?.script?.map(l=>l.text).join(' '),
      readerTitle:(p.modal as null|{script?:{speakerName:string}[]})?.script?.[0]?.speakerName,

    };
  });
  const continueSlot = async () => {
    await page.goto('/?world=expedition');
    await page.waitForFunction(() => !!(window as unknown as W).__loop);
    await updates(15);
    expect(await page.evaluate(() => ((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
    await keys(['Enter'], 3, 2);
    const mode = await page.evaluate(() => ((window as unknown as W).__game.scene as Title).page);
    if (mode === 'news') await keys(['Escape'], 2, 2);
    await keys(['Enter'], 2, 70);
    await page.waitForFunction(() => {
      const g = (window as unknown as W).__game;
      if((g.scene as Play).def)return true;
      g.update();
      return !!(g.scene as Play).def;
    });
    return read();
  };
  const through = async (dir: Direction, target: string, limit = 140, extra: string[] = []) => {
    for (const k of [dir, ...extra]) await page.keyboard.down(k);
    try {
      await page.evaluate(({ target, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < limit && (g.scene as Play).def.id !== target; i++) g.update();
      }, { target, limit });
    } finally { for (const k of [dir, ...extra]) await page.keyboard.up(k); }
    await updates(8);
    return read();
  };
  const picture = async (info: TestInfo, name: string) => {
    await page.evaluate(() => {
      const g = (window as unknown as W).__game;
      g.render(1);
    });
    await page.screenshot({ path: info.outputPath(name + '.png') });
  };
  const walk = async (x: number, tolerance = .16) => {
    for (let i = 0; i < 38; i++) {
      const s = await read();
      if (Math.abs(x - s.x) < tolerance) return s;
      await keys([s.x < x ? right : left], Math.max(1, Math.min(75, Math.floor((Math.abs(s.x - x) - tolerance) * 6))), 7);
    }
    throw new Error('Could not reach x=' + x + ': ' + JSON.stringify(await read()));
  };
  const preview = () => page.evaluate(() => {
    const g = (window as unknown as W).__game;
    const p = g.scene as Play;
    g.render(1);
    const a = (p as unknown as { adjacent?: { current?: { room: { id: string } }; image?: HTMLCanvasElement } }).adjacent;
    return { neighbor: a?.current?.room.id, visited: p.save.visited };
  });
  const resumed = await continueSlot();
  return { resumed, updates, keys, read, continueSlot, through, picture, walk, preview };
}

type Journey = Awaited<ReturnType<typeof insideJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false });
  return s;
}





const earlier={ [lifted]:1,[witness]:1,'crypt:open':1,r_sogd_shutters:1 };
const withoutLight=kit.filter(a=>a!=='light');
const oldHeart='heart:r_deep:5,3';
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  flags:Record<string,number>; abilities:string[]; room:string; saveId:string; coins:number; bosses:string[];
  collected:string[];heartShards:number;
},slot);
async function previewOpen(j:Journey,room:string){
  const known=(await j.read()).visited.includes(room);
  const p=await j.preview();
  expect(p.neighbor).toBe(room);
  expect(p.visited.includes(room)).toBe(known);
}

const publicProof='sogd_public:open', clothProof='sogd_cloth:open', edictProof='sogd_edict:open';
const won='boss:bronze', readX=42.5, mouthX=14.55;

async function downTo(j:Journey,room:string,floor:number){
  await j.keys([down,jump],2,29);
  return feet(j,room,floor);
}
async function upTo(j:Journey,room:string,floor:number){
  await j.keys([jump],34,16);
  return feet(j,room,floor);
}
async function enterInside(j:Journey,info?:TestInfo){
  await feet(j,outside,28);
  await j.walk(19.66,.18);
  for(const floor of [31,34,37,40])await downTo(j,outside,floor);
  await j.walk(16.25,.18);
  for(const floor of [43,46,48])await downTo(j,outside,floor);
  await j.walk(mouthX,.19);
  await previewOpen(j,inside);
  if(info)await j.picture(info,'inside-preview-only-from-lower-hatch');
  const s=await j.through(down,inside,100);
  expect(s,JSON.stringify(s)).toMatchObject({room:inside,y:2,grounded:true,hp:5,wet:false,oxygen:600,deaths:0});
  if(info)await j.picture(info,'inside-real-arrival-from-exterior');
  return s;
}
async function gallery(j:Journey){
  await j.walk(mouthX,.19);
  for(const floor of [5,8,11])await downTo(j,inside,floor);
  return feet(j,inside,11);
}
async function inspectInside(j:Journey){
  await j.walk(readX,.18);
  return feet(j,inside,11);
}
async function backAbove(j:Journey,info?:TestInfo){
  await j.walk(mouthX,.19);
  await feet(j,inside,11);
  for(const floor of [8,5,2])await upTo(j,inside,floor);
  await previewOpen(j,outside);
  if(info)await j.picture(info,'inside-real-reciprocal-roof');
  await j.keys([jump],38,18);
  const got=await j.read();
  expect(got,JSON.stringify(got)).toMatchObject({room:outside,hp:5,grounded:true,wet:false,oxygen:600,deaths:0});
  expect([46,48]).toContain(got.y);
  return got;
}
async function leaveSurvey(j:Journey,info?:TestInfo){
  await j.walk(16.25,.18);
  const initial=await j.read();
  for(const floor of [46,43,40,37].filter(f=>f<initial.y))await upTo(j,outside,floor);
  await j.walk(19.66,.18);
  for(const floor of [34,31,28])await upTo(j,outside,floor);
  if(info)await j.picture(info,'inside-returned-to-open-plaza');
  return feet(j,outside,28);
}
async function readNotice(j:Journey){
  await j.keys([up],2,17);
  return j.read();
}
async function finishTyping(j:Journey,page:Page){
  await j.keys(['Enter'],2,8);
  expect(await page.evaluate(()=>{
    const m=((window as unknown as W).__game.scene as Play).modal as null|{shown:number;lines:string[][]};
    return !!m&&m.shown>=m.lines[0]!.join(' ').length;
  })).toBe(true);
}
async function closeNotice(j:Journey){
  for(let n=0;n<12&&(await j.read()).modal;n++)await j.keys(['Enter'],2,16);
  expect((await j.read()).modal).toBe(false);
}
type Locale='ru'|'tg'|'en';
const titles={ru:'Ворота изнутри',tg:'Дарвоза аз дарун',en:'See inside'};
const texts:Record<Locale,{trace:RegExp;shut:RegExp;open:RegExp;external:RegExp}>={
  ru:{trace:/след[аы]/iu,shut:/Здесь нет засова/iu,open:/Створки разошлись/iu,external:/Все вышли/iu},
  tg:{trace:/изи каф/iu,shut:/Дар ин тараф ғалақ нест/iu,open:/Табақаҳои дарвоза аз ҳам ҷудо шудаанд/iu,external:/Ҳама баромаданд/iu},
  en:{trace:/handprints/iu,shut:/There is no bolt on this side/iu,open:/The leaves have drawn apart/iu,external:/Everyone got out/iu},
};
function witnessText(s:Awaited<ReturnType<Journey['read']>>,opened:boolean,lang:Locale){
  expect(s).toMatchObject({modal:true,readerTitle:titles[lang]});
  expect(s.words).toMatch(texts[lang].trace);
  expect(s.words).toMatch(texts[lang][opened?'open':'shut']);
  expect(s.words).not.toMatch(texts[lang][opened?'shut':'open']);
  expect(s.words).not.toMatch(texts[lang].external);
}
async function faces(page:Page){
  return page.evaluate(()=>((window as unknown as W).__game.scene as Play).ents
    .filter(e=>'inside' in e&&typeof e.inside==='boolean')
    .map(e=>(e as unknown as {inside:boolean}).inside));
}

test('Изнутри: настоящий спуск с наружной площади, следы ладоней и обратный подъём без ключей и Света',async({page},info)=>{
  const j=await insideJourney(page,withoutLight,outside,earlier,['nahang','bronze']);
  expect(j.resumed).toMatchObject({room:outside,y:28,hp:5,flags:{[won]:1},abilities:withoutLight});
  expect(await faces(page)).toEqual([false]);
  await j.walk(readX,.18);
  const external=await readNotice(j);
  expect(external).toMatchObject({modal:true,readerTitle:'Надпись над воротами'});
  expect(external.words).toMatch(/все вышли/iu);
  await closeNotice(j);
  await enterInside(j,info);
  expect(await faces(page)).toEqual([true]);
  expect((await readNotice(j)).modal).toBe(false);
  await gallery(j);
  await inspectInside(j);
  await j.picture(info,'inside-grounded-handprints-before-reading');
  const before=await raw(page);
  const flagsBefore=(await j.read()).flags;
  witnessText(await readNotice(j),false,'ru');
  await finishTyping(j,page);
  await j.picture(info,'inside-handprints-on-roof-side-ru');
  await closeNotice(j);
  expect((await j.read()).flags).toEqual(flagsBefore);
  expect(await raw(page)).toEqual(before);
  await backAbove(j,info);
  expect(await faces(page)).toEqual([false]);
  const end=await leaveSurvey(j,info);
  expect(end).toMatchObject({hp:5,coins:41,collected:[],abilities:withoutLight});
  expect(end.flags[clothProof]).toBeFalsy();
  expect(end.flags[edictProof]).toBeFalsy();
  expect(end.flags[publicProof]).toBeFalsy();
});

for(const lang of ['ru','tg','en'] as const)for(const opened of [false,true]){
  test('Изнутри: '+(opened?'открытые':'закрытые')+' створки перечитываются после Continue на '+lang,async({page},info)=>{
    const proofs={[clothProof]:1,[edictProof]:1,...(opened?{[publicProof]:1}:{}),q_old_inside_note:4};
    const j=await insideJourney(page,withoutLight,inside,{...earlier,...proofs},['nahang','bronze'],{lang,collected:[oldHeart],hearts:1});
    expect(j.resumed).toMatchObject({room:inside,saveRoom:inside,y:11,hp:5,grounded:true,locale:lang,
      abilities:withoutLight,collected:[oldHeart],heartShards:1});
    expect(!!j.resumed.flags[publicProof]).toBe(opened);
    const before=await raw(page);
    await inspectInside(j);
    await j.picture(info,'inside-'+(opened?'open-':'shut-')+lang+'-scene');
    witnessText(await readNotice(j),opened,lang);
    await finishTyping(j,page);
    await j.picture(info,'inside-'+(opened?'open-':'shut-')+lang+'-native-dialog');
    await closeNotice(j);
    expect(await raw(page)).toEqual(before);
    expect((await j.continueSlot()).room).toBe(inside);
    await inspectInside(j);
    witnessText(await readNotice(j),opened,lang);
    await closeNotice(j);
    expect(await raw(page)).toEqual(before);
  });
}

for(const [name,abilities,flags,bosses,target] of [
  ['без пловца',kit.filter(a=>a!=='swim'),earlier,['nahang','bronze'],'l_cave'],
  ['без Наҳанга',kit,earlier,['bronze'],'l_cave'],
  ['без свидетельства',kit,{[lifted]:1},['nahang','bronze'],'r_threshold_yard'],
  ['без ламп',kit,{[lifted]:1,[witness]:1,r_sogd_shutters:1},['nahang','bronze'],'r_crypt'],
  ['без ставней',kit,{[lifted]:1,[witness]:1,'crypt:open':1},['nahang','bronze'],'r_crypt'],
  ['без Бронзового',kit,earlier,['nahang'],'r_boss'],
] as const){
  test('Изнутри: Continue '+name+' сохраняет факты и возвращает на безопасную опору',async({page})=>{
    const proofs={[publicProof]:1,[clothProof]:1,[edictProof]:1,q_old_inside_note:4,k_trail_rope:1};
    const j=await insideJourney(page,[...abilities],inside,{...flags,...proofs},[...bosses],{collected:[oldHeart],hearts:1});
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,hp:5,grounded:true,wet:false,coins:41,heartShards:1,collected:[oldHeart]});
    expect(await raw(page)).toMatchObject({room:target,saveId:target,coins:41,heartShards:1,collected:[oldHeart],
      flags:{...proofs,q_old_inlet_note:1},abilities:[...abilities],bosses:[...bosses]});
    expect((await j.continueSlot()).room).toBe(target);
  });
}

for(const opened of [false,true]){
  test('Изнутри: Двор и нижняя Щель прежние, Стол красильщика '+(opened?'реально открыт старым публичным флагом':'закрыт без публичного флага'),async({page},info)=>{
    const flags={...earlier,...(opened?{[publicProof]:1,k_trail_rope:1}:{}),[clothProof]:1,[edictProof]:1};
    const abilities=opened?[...kit,'double']:withoutLight;
    const j=await insideJourney(page,abilities,outside,flags,['nahang','bronze']);
    await enterInside(j);
    await gallery(j);
    await j.walk(4.4,.20);
    await j.keys([left,dash],3);
    const lowWest=await j.through(left,dye,117);
    if(opened){
      expect(lowWest).toMatchObject({room:dye,y:11,hp:5,grounded:true,wet:false,deaths:0});
      expect(lowWest.visited).toContain(dye);
      await j.picture(info,'inside-dye-actual-west-crossing');
      expect(await j.through(right,inside,100)).toMatchObject({room:inside,y:11,hp:5,grounded:true,wet:false,deaths:0});
    }else{
      expect(lowWest).toMatchObject({room:inside,y:11,hp:5,grounded:true,wet:false,deaths:0});
      expect(lowWest.x).toBeCloseTo(1.31,1);
      expect((await j.preview()).neighbor).toBeUndefined();
      expect(await page.evaluate(()=>{
        const p=(window as unknown as W).__game.scene as Play;
        return p.map.solids.some(q=>q.active&&!q.oneWay&&q.x===0&&q.y===6*16&&q.h===5*16);
      })).toBe(true);
      await j.picture(info,'inside-dye-physical-closed-shutter');
    }
    await j.walk(84.5,.23);
    await previewOpen(j,cistern);
    const lowEast=await j.through(right,cistern,106);
    expect(lowEast).toMatchObject({room:cistern,y:11,hp:5,grounded:true});
    expect(lowEast.visited).toContain(cistern);
    await previewOpen(j,inside);
    expect(await j.through(left,inside,100)).toMatchObject({room:inside,y:11,hp:5,grounded:true});
    await j.picture(info,'inside-cistern-real-reciprocal');
    await j.walk(74.45,.20);
    for(const floor of [14,17,20,23,26,29])await downTo(j,inside,floor);
    const lower=await j.through(down,fault,115);
    expect(lower).toMatchObject({room:inside,y:29,hp:5,grounded:true});
    expect((await j.preview()).neighbor).toBeUndefined();
    await j.picture(info,'inside-fault-sealed');
    expect(await page.evaluate(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return {dye:Array.from({length:5},(_,i)=>p.map.get(0,6+i)),
        cistern:Array.from({length:5},(_,i)=>p.map.get(89,6+i)),
        fault:Array.from({length:4},(_,i)=>p.map.get(73+i,33)),
        secrets:p.ents.filter(e=>'key' in e&&/^(secret|coins):r_sogd_gate_inside:/.test(String(e.key))).length};
    })).toEqual({dye:[0,0,0,0,0],cistern:[0,0,0,0,0],fault:[1,1,1,1],secrets:0});
    expect(lower.visited.includes(dye)).toBe(opened);
    expect(lower.visited).not.toContain(fault);
    for(const floor of [26,23,20,17,14,11])await upTo(j,inside,floor);
    await backAbove(j);
    await leaveSurvey(j);
    expect(!!(await raw(page)).flags[publicProof]).toBe(opened);
  });
}

for(const opened of [false,true]){
  test('Изнутри: доверенный тач 667×375 '+(opened?'читает открытые створки на старом слоте':'проходит настоящий нижний ход, читает и возвращается'),async({browser,baseURL},info)=>{
    test.setTimeout(95000);
    const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
    try{
      const page=await mobile.newPage();
      await auditTouches(page);
      // Closed state starts in the actual plaza; already-open state is a
      // valid archived inside checkpoint, not claimed as another live route.
      const start=opened?inside:outside;
      const j=await insideJourney(page,withoutLight,start,{...earlier,...(opened?{[publicProof]:1}:{})},['nahang','bronze'],{lang:'tg'});
      expect(j.resumed).toMatchObject({room:start,y:opened?11:28,hp:5,locale:'tg',abilities:withoutLight});
      const menuKeys=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
      await page.evaluate(()=>(window as unknown as W).__loop.start());
      const touch=await mobile.newCDPSession(page);
      const t=new FannTouch(page,touch);
      const pose=()=>page.evaluate(()=>{
        const p=(window as unknown as FannWindow).__game.scene as Play;
        const m=p.modal as null|{script?:{text:string;speakerName:string}[];lines?:string[][];shown:number};
        return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,hp:p.hp,ground:p.player.onGround,
          public:!!p.save.flags['sogd_public:open'],title:m?.script?.[0]?.speakerName,
          words:m?.script?.[0]?.text,complete:m?.lines&&m.shown>=m.lines[0]!.join(' ').length};
      });
      const move=async(room:string,x:number,west:boolean)=>{
        await t.stick(west?-32:32,0);
        await t.mask(west?BIT.left:BIT.right);
        await page.waitForFunction(({room,x,west})=>{
          const p=(window as unknown as FannWindow).__game.scene as Play;
          return p.def.id===room&&p.player.onGround&&(west?p.player.cx/16<x:p.player.cx/16>x);
        },{room,x,west},{timeout:22000});
        await t.release();
      };
      const dropTouch=async(room:string,y:number)=>{
        await t.stick(0,32);await t.mask(BIT.down);
        await page.waitForFunction(({room,y})=>{
          const p=(window as unknown as FannWindow).__game.scene as Play;
          return p.def.id===room&&p.player.onGround&&p.player.bottom/16===y;
        },{room,y},{timeout:9000});
        await t.release();
      };
      const jumpTouch=async(room:string,y:number)=>{
        await t.button('jump');await t.mask(BIT.jump);
        await page.waitForFunction(({room,y})=>{
          const p=(window as unknown as FannWindow).__game.scene as Play;
          return p.def.id===room&&p.player.onGround&&(y<0||p.player.bottom/16===y);
        },{room,y},{timeout:8500});
        await t.release();
      };
      const tapDialogue=async()=>{
        await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:3,x:333,y:188}]});
        await t.mask(BIT.confirm);
        await liveFrames(page,3);
        await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await liveFrames(page,3);
      };
      if(!opened){
        // First four drops share only x19..20 of one-way boards. The
        // solid lip ends at x19; a center-only x>18.9 can still leave the
        // player's left body overlapping the lip, and a delayed real touch
        // release can overshoot even that. Steer/nudge to real support.
        await move(outside,21.1,true);
        const contact=()=>page.evaluate(()=>{
          const p=(window as unknown as FannWindow).__game.scene as Play,q=p.player,b=q.body;
          return {room:p.def.id,center:q.cx/16,left:b.x/16,right:(b.x+b.w)/16,y:q.bottom/16,ground:q.onGround,hp:p.hp,
            vx:b.vx,solidBelow:p.map.solidRect(b.x,b.y+1,b.w,b.h),oneWay:p.map.oneWayBelow(b.x,b.y+b.h,b.w)};
        });
        const ready=(s:Awaited<ReturnType<typeof contact>>)=>s.left>=19&&s.right<=21&&!s.solidBelow&&s.oneWay&&Math.abs(s.vx)<.25;
        await liveFrames(page,8);
        let stance=await contact();
        for(let n=0;n<10&&!ready(stance);n++){
          expect(stance).toMatchObject({room:outside,y:28,ground:true,hp:5});
          const west=stance.center>20;
          await t.stick(west?-32:32,0);await t.mask(west?BIT.left:BIT.right);
          await liveFrames(page,1);await t.release();await liveFrames(page,8);
          stance=await contact();
        }
        expect(stance,JSON.stringify(stance)).toMatchObject({room:outside,y:28,ground:true,hp:5,solidBelow:false,oneWay:true});
        expect(ready(stance),JSON.stringify(stance)).toBe(true);
        console.log('GATE_INSIDE_SETTLED_REAL_TOUCH '+JSON.stringify(stance));
        for(const f of [31,34,37,40])await dropTouch(outside,f);
        await move(outside,16.65,true);
        for(const f of [43,46,48])await dropTouch(outside,f);
        await move(outside,14.95,true);
        await dropTouch(inside,2);
        for(const f of [5,8,11])await dropTouch(inside,f);
      }
      await move(inside,41.9,false);
      expect(await pose()).toMatchObject({room:inside,y:11,hp:5,ground:true,public:opened});
      await page.screenshot({path:info.outputPath('inside-tajik-touch-native-handprint-cue.png')});
      await t.stick(0,-32);await t.mask(BIT.up);
      await expect.poll(pose,{timeout:8500}).toMatchObject({title:titles.tg,words:texts.tg.trace});
      await t.release();
      expect((await pose()).words).toMatch(texts.tg[opened?'open':'shut']);
      await liveFrames(page,15);
      await tapDialogue();
      await expect.poll(async()=>(await pose()).complete).toBe(true);
      await page.screenshot({path:info.outputPath('inside-tajik-fully-visible-touch-reader.png')});
      await tapDialogue();
      await expect.poll(async()=>(await pose()).title).toBeUndefined();
      if(!opened){
        await move(inside,15.0,true);
        for(const f of [8,5,2])await jumpTouch(inside,f);
        await jumpTouch(outside,-1);
        expect(await pose()).toMatchObject({room:outside,hp:5,ground:true,public:false});
      }
      expect(!!(await raw(page)).flags[publicProof]).toBe(opened);
      expect((await raw(page)).flags[clothProof]).toBeFalsy();
      const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
      expect(audit).toMatchObject({maxActive:1,keyboard:menuKeys,synthetic:0});
      expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(opened?4:19);
    }finally{
      await mobile.close();
    }
  });
}
