import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const day='r_sogd_daylight', market='r_market', court='r_court';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up='ArrowUp', jump = 'Space';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function marketJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], star = false) {
  await page.addInitScript(({ abilities, slot, spawn, flags, bosses, star }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if (star) {
      localStorage.setItem('expedition4:pamir_shadow_ach', JSON.stringify(['allstars']));
      localStorage.setItem('expedition4:pamir_shadow_skin', 'star');
    }
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: spawn, saveId: spawn,
      abilities, coins: 41, visited: ['l_village', 'l_pier', 'l_cave', 'l_tunnel', spawn],
      flags: { l_supply_live: 1, l_lantern_lit: 1, v_float_line: 1, q_old_inlet_note: 1, ...flags },
      bosses,
    }));
  }, { abilities, slot, spawn, flags, bosses, star });

  const updates = (n: number) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
  }, n);
  const keys = async (inputs: string[], frames: number, settle = 0) => {
    for (const k of inputs) await page.keyboard.down(k);
    try { await updates(frames); } finally { for (const k of inputs) await page.keyboard.up(k); }
    if (settle) await updates(settle);
  };
  const stepJump=async(dir:typeof left|typeof right, delay:number, forward:number, settle=24)=>{
    await page.keyboard.down(jump);
    try{
      await updates(delay);
      await page.keyboard.down(dir);
      try{await updates(forward);}finally{await page.keyboard.up(dir);}
    }finally{await page.keyboard.up(jump);}
    await updates(settle);
    return read();
  };
  const read = () => page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16,
      hp: p.hp, deaths: p.save.deaths,
      oxygen: p.player.air, wet: p.player.inWater, grounded: p.player.onGround,
      flags: p.save.flags, coins: p.save.coins, collected: p.save.collected, bosses: p.save.bosses,
      visited: p.save.visited, abilities: p.save.abilities, star: p.perk('starjump'),
      frescoes:p.save.frescoes, heartShards:p.save.heartShards,
      lighting:p.lighting, charge:p.light,
      toast:p.toast?.raw ?? p.toast?.text ?? null,
      modal: !!p.modal, modalLine: (p.modal as unknown as { i?: number } | null)?.i,
      script: (p.modal as unknown as { script?: { who: string; text: string }[] } | null)?.script,
      saveRoom: p.save.room,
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
      (g.scene as Play).banner = null;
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
  const place = async (room: string, x: number, y: number) => {
    await page.evaluate(({ room, x, y }) => {
      const p = (window as unknown as W).__game.scene as Play;
      p.loadRoom(room, { x: x * 16 - p.player.body.w / 2, y: y * 16 - p.player.body.h });
    }, { room, x, y });
    await updates(10);
  };
  const preview = () => page.evaluate(() => {
    const g = (window as unknown as W).__game;
    const p = g.scene as Play;
    g.render(1);
    const a = (p as unknown as { adjacent?: { current?: { room: { id: string } }; image?: HTMLCanvasElement } }).adjacent;
    return { neighbor: a?.current?.room.id, visited: p.save.visited };
  });
  const resumed = await continueSlot();
  return { resumed, updates, keys, read, continueSlot, through, picture, walk, place, preview, stepJump };
}

type Journey = Awaited<ReturnType<typeof marketJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false, deaths: 0 });
  return s;
}

const shaftDown=[
  [14,44.5],[17,44.5],[20,43.14],[23,43.14],[26,43.14],[29,43.14],
  [32,44.47],[35,44.47],[38,44.47],[41,44.47],[44,44.47],
] as const;
async function lowerDay(j:Journey){
  for(const [f,x] of shaftDown){
    await j.walk(x,.21);
    await j.keys([down,jump],2,25);
    await feet(j,day,f);
  }
  // An ordinary deliberate drop from the last board used to skip the
  // landing as well. The solid ritual platform must catch it at f45.
  await j.keys([down,jump],2,25);
  await feet(j,day,45);
  await j.walk(controlX,.28);
  await feet(j,day,controlFloor);
}

const shutters='r_sogd_shutters', q='q:market_measure';
const win={ [lifted]:1, [witness]:1 };
const beforeMarket={ ...win, 'temple:open':1, r_sogd_rail:1 };
const controlX=51.5, controlFloor=45;
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  flags:Record<string,number>; abilities:string[]; room:string; saveId:string; coins:number;
},slot);

async function acceptDialogue(j:Journey, check: (seen:number)=>Promise<void>) {
  const lines=new Set<number>();
  for(let i=0;i<28;i++){
    const state=await j.read();
    if(!state.modal)break;
    expect(state.modalLine).toBeDefined();
    const line=state.modalLine!;
    lines.add(line);
    await check(line);
    await j.keys(['Enter'],2,12);
  }
  expect((await j.read()).modal).toBe(false);
  return [...lines];
}

async function dayFloor(j:Journey){
  await feet(j,day,11);
  await lowerDay(j);
  await feet(j,day,45);
}

async function previewOpen(j:Journey,room:string){
  const already=(await j.read()).visited.includes(room);
  const p=await j.preview();
  expect(p.neighbor).toBe(room);
  expect(p.visited.includes(room)).toBe(already);
}
async function useWheel(j:Journey,page:Page){
  expect((await raw(page)).flags[shutters]).toBeFalsy();
  await j.walk(controlX,.25);
  await feet(j,day,45);
  await j.keys([up],2,51);
  expect((await raw(page)).flags[shutters]).toBe(1);
}
const zarinaX=125.38;
async function seekZarina(j:Journey){
  await feet(j,market,28);
  const start=await j.read();
  if(start.x<65){
    for(const x of [30.25,66.25]){
      await j.walk(x,.31);
      expect((await j.stepJump(right,10,23)).y).toBe(26);
    }
  }
  await j.walk(125.5,.22);
  await feet(j,market,28);
  for(const f of [31,34,37]){
    await j.keys([down,jump],2,25);
    await feet(j,market,f);
  }
  await j.walk(zarinaX,.22);
  await feet(j,market,37);
}
async function marketViaDay(j:Journey,page:Page,info?:TestInfo){
  await dayFloor(j);
  await useWheel(j,page);
  await j.walk(55.4,.25);
  await previewOpen(j,market);
  if(info)await j.picture(info,'market-first-preview-earned-shutters');
  expect(await j.through(right,market,82)).toMatchObject({room:market,y:28,hp:5,deaths:0,wet:false,grounded:true});
  if(info)await j.picture(info,'market-real-daylight-arrival');
}

test('Рынок: эталон или старая победа не заменяют ставни с обеих сторон',async({page},info)=>{
  const j=await marketJourney(page,[...kit,'light'],day,{...beforeMarket,[q]:1},['nahang','bronze']);
  await dayFloor(j);
  await j.walk(55.6,.25);
  const blocked=await j.through(right,market,110);
  expect(blocked).toMatchObject({room:day,y:45,hp:5,deaths:0,wet:false,grounded:true});
  expect(blocked.x).toBeCloseTo(57.69,1);
  expect(blocked.flags[shutters]).toBeFalsy();
  expect(blocked.visited).not.toContain(market);
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.picture(info,'market-gate-closed-from-daylight');
  // The Court alternate is proved separately without altering the normal route.
  // This isolated dry position proves the independent reverse physical lock.
  await j.place(market,5.5,28);
  const reverse=await j.through(left,day,120);
  expect(reverse).toMatchObject({room:market,y:28,hp:5,deaths:0,wet:false,grounded:true});
  expect(reverse.x).toBeCloseTo(2.31,1);
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(reverse.flags[q]).toBe(1);
  await j.picture(info,'market-gate-closed-from-market');
});

test('Рынок: настоящий поворот колеса открывает живой двусторонний проход',async({page},info)=>{
  const j=await marketJourney(page,kit,day,beforeMarket,['nahang']);
  await marketViaDay(j,page,info);
  expect((await j.read()).abilities.slice().sort()).toEqual([...kit].sort());
  expect((await j.read()).collected).toEqual([]);
  await previewOpen(j,day);
  const returned=await j.through(left,day,90);
  expect(returned).toMatchObject({room:day,y:45,hp:5,deaths:0,wet:false,grounded:true,flags:{[shutters]:1}});
  expect((await raw(page)).flags[q]).toBeFalsy();
  await j.picture(info,'market-real-return-to-daylight');
});

async function crossSpitter(j:Journey,page:Page){
  const enemy=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>e.enemy&&!e.dead&&'mobLook' in e&&e.mobLook==='spitter');
    return e ? {x:e.cx/16, t:'windup' in e?Number(e.windup):0} : null;
  });
  await page.keyboard.down(left);
  try{
    await page.evaluate(()=>{
      const g=(window as unknown as W).__game;
      for(let i=0;i<165;i++){
        g.update();
        if((g.scene as Play).ents.some(e=>'mobLook' in e&&e.mobLook==='spitter'&&'windup' in e&&Number(e.windup)>0))break;
      }
    });
  }finally{await page.keyboard.up(left);}
  const cue=(await enemy())!;
  expect(cue.t).toBeGreaterThan(0);
  expect(await j.read()).toMatchObject({room:court,y:28,hp:5,deaths:0,wet:false});
  // The projectile follows a visible horizontal line. Reflect it with the
  // same ordinary melee action available at this story checkpoint.
  for(let repeat=0;repeat<2;repeat++){
    const nearShot=await page.evaluate(()=>{
      const g=(window as unknown as W).__game;
      for(let i=0;i<270;i++){
        g.update();
        const p=g.scene as Play;
        const shot=p.ents.find(e=>!e.dead&&'friendly' in e&&!e.friendly
          && p.player.cx-e.cx>10 && p.player.cx-e.cx<=29 && Math.abs(p.player.cy-e.cy)<12);
        if(shot)return true;
      }
      return false;
    });
    expect(nearShot,JSON.stringify({enemy:await enemy(),player:await j.read()})).toBe(true);
    await j.keys(['KeyX'],4,8);
    expect(await page.evaluate(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return p.ents.some(e=>!e.dead&&'friendly' in e&&e.friendly);
    })).toBe(true);
    await j.updates(70);
    expect((await j.read()).hp).toBe(5);
  }
  expect(await enemy()).toBeNull();
  await j.walk(46.04,.13);
  expect(await feet(j,court,28)).toMatchObject({hp:5});
}

async function courtMouth(j:Journey,page:Page){
  // Start at the ordinary Court save address (near the Hall) and play its
  // real hostile approach before descending the original lower stairs.
  await crossSpitter(j,page);
  for(const f of [31,34,37,40,43,46,49,52,55]){
    await j.keys([down,jump],2,26);
    await feet(j,court,f);
  }
  await j.walk(54.4,.22);
  await feet(j,court,58);
  await j.walk(44.5,.22);
  await feet(j,court,58);
  for(const f of [61,64]){
    await j.keys([down,jump],2,25);
    await feet(j,court,f);
  }
}

test('Рынок: нижний ход Двора независим от фонаря, дара, жилки и ставней',async({page},info)=>{
  const j=await marketJourney(page,kit,court,win,['nahang']);
  expect(j.resumed).toMatchObject({room:court,wet:false,hp:5});
  await courtMouth(j,page);
  await previewOpen(j,market);
  const arrived=await j.through(down,market,90,[jump]);
  expect(arrived).toMatchObject({room:market,y:19,hp:5,deaths:0,wet:false,grounded:true});
  expect(arrived.flags[shutters]).toBeFalsy();
  expect(arrived.abilities.slice().sort()).toEqual([...kit].sort());
  await j.picture(info,'market-court-independent-arrival');
  for(const f of [22,25,28]){
    await j.keys([down,jump],2,25);
    await feet(j,market,f);
  }
  for(const f of [25,22,19]){
    await j.keys([jump],32,17);
    await feet(j,market,f);
  }
  await previewOpen(j,court);
  expect(await j.through(up,court,88,[jump])).toMatchObject({room:court,hp:5,deaths:0,wet:false});
  expect((await j.read()).flags[q]).toBeFalsy();
  await j.picture(info,'market-court-independent-return');
});

for(const [name,star] of [['без дара',false],['с пассивным звёздным сиянием',true]] as const){
  test('Рынок: Заррина '+name+' объясняет отказ, не начиная поручение',async({page},info)=>{
    const j=await marketJourney(page,kit,market,win,['nahang'],star);
    await seekZarina(j);
    expect((await j.read()).star).toBe(star);
    await j.keys([up],2,12);
    const explanation=await j.read();
    expect(explanation.flags[q]).toBeFalsy();
    expect((await raw(page)).flags[q]).toBeFalsy();
    expect(explanation.script?.[0]?.text ?? explanation.toast).toMatch(/свет|чаро/iu);
    if(explanation.modal)await acceptDialogue(j,async()=>expect((await raw(page)).flags[q]).toBeFalsy());
    expect(await j.read()).toMatchObject({coins:41,hp:5,deaths:0});
    expect((await raw(page)).abilities).not.toContain('light');
    if(!star)await j.picture(info,'market-explains-light-without-false-quest');
  });
}

test('Рынок: полный разговор выдаёт эталон, прерванный не выдаёт; Continue и повтор не дублируют',async({page},info)=>{
  const j=await marketJourney(page,[...kit,'light'],day,beforeMarket,['nahang']);
  await marketViaDay(j,page);
  await seekZarina(j);
  await j.keys([up],2,16);
  expect(await j.read()).toMatchObject({modal:true,modalLine:0});
  expect((await raw(page)).flags[q]).toBeFalsy();
  // Reload while the real dialogue is unfinished: the exact saved checkpoint
  // is retained, no callback has fired and the market approach is still open.
  expect((await j.continueSlot()).flags[q]).toBeFalsy();
  await dayFloor(j);
  expect(await j.through(right,market,70)).toMatchObject({room:market,y:28});
  await seekZarina(j);
  await j.keys([up],2,14);
  expect((await j.read()).script?.map(l=>l.text).join(' ')).toMatch(/эталон|гир/iu);
  await j.picture(info,'market-zarina-native-first-talk');
  const seen=await acceptDialogue(j,async()=>{
    expect((await j.read()).flags[q]).toBeFalsy();
    expect((await raw(page)).flags[q]).toBeFalsy();
  });
  expect(seen).toEqual([0,1,2]);
  expect((await raw(page)).flags[q]).toBe(1);
  const current=await j.read();
  expect(current).toMatchObject({coins:41,flags:{[q]:1,[shutters]:1},collected:[],hp:5,deaths:0});
  await j.keys([up],2,15);
  expect((await j.read()).toast).toMatch(/Мастерская слева от дневного окна/iu);
  expect((await raw(page)).flags[q]).toBe(1);
  expect((await j.read()).coins).toBe(41);

  // Leave via the actual roof hatch and reenter before the saved-state check.
  await ascendMarketStall(j);
  await j.walk(104.55,.2);
  for(const f of [25,22,19]){
    await j.keys([jump],32,17);
    await feet(j,market,f);
  }
  expect(await j.through(up,court,88,[jump])).toMatchObject({room:court,hp:5,deaths:0});
  await j.updates(38);
  // The open hatch's auto-ledge may catch one of the three dry boards.
  for(let i=0;i<4 && (await j.read()).room===court;i++)await j.through(down,market,80,[jump]);
  expect(await feet(j,market,19)).toMatchObject({flags:{[q]:1},coins:41,hp:5});
  expect((await j.continueSlot()).flags[q]).toBe(1);
  expect((await raw(page)).coins).toBe(41);
});

test('Рынок: честный старый проверенный эталон сдаётся за 48 монет только один раз',async({page},info)=>{
  // The unreleased Workshop is not part of this card. A legacy fixture
  // represents its genuinely completed checks, never a fabricated live solve.
  const prior={r_measure_left:1,r_measure_right:1,r_measure_pin:1,r_measure_verified:1,r_measure_sample:2};
  const j=await marketJourney(page,kit,market,{...win,[q]:1,...prior},['nahang']);
  expect(j.resumed).toMatchObject({room:market,coins:41,flags:{[q]:1,...prior}});
  await seekZarina(j);
  await j.keys([up],3,15);
  expect((await j.read()).modal).toBe(true);
  await acceptDialogue(j,async()=>{
    expect((await raw(page)).flags[q]).toBe(1);
    expect((await raw(page)).coins).toBe(41);
  });
  expect(await raw(page)).toMatchObject({flags:{[q]:2,...prior},coins:89});
  await j.picture(info,'market-verified-native-turn-in');
  await j.keys([up],2,12);
  if((await j.read()).modal)await acceptDialogue(j,async()=>expect((await raw(page)).coins).toBe(89));
  expect(await raw(page)).toMatchObject({flags:{[q]:2,...prior},coins:89});
  expect(await j.continueSlot()).toMatchObject({room:market,coins:89,flags:{[q]:2,...prior}});
  expect((await raw(page)).abilities).not.toContain('light');
});

for(const [title,flags,bosses,target] of [
  ['старый активный', {...win,[q]:1}, ['nahang'],market],
  ['старый сданный', {...win,[q]:2}, ['nahang'],market],
  ['без свидетельства', {[lifted]:1,[q]:1}, ['nahang'],'r_threshold_yard'],
  ['без победы', {...win,[q]:2}, [],'l_cave'],
] as const){
  test('Рынок: Continue '+title+' сохраняет этап в сухой безопасной комнате',async({page})=>{
    const j=await marketJourney(page,kit,market,{...flags},[...bosses]);
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,wet:false,grounded:true,hp:5,coins:41,flags:{[q]:flags[q]}});
    expect((await raw(page)).flags[shutters]).toBeFalsy();
    expect((await raw(page)).abilities.slice().sort()).toEqual([...kit].sort());
    expect(await j.continueSlot()).toMatchObject({room:target,coins:41,flags:{[q]:flags[q]}});
  });
}

const secret='secret:r_market:folded-canopy', purse='coins:r_market:folded-canopy';
async function ascendMarketStall(j:Journey){
  await j.walk(125.5,.23);
  for(const f of [34,31,28]){
    await j.keys([jump],33,17);
    await feet(j,market,f);
  }
}
test('Рынок: тихий ряд не выдаёт скрытые 32 монеты, сознательный спуск не ловушка',async({page},info)=>{
  const j=await marketJourney(page,[...kit,'light'],market,{...win,[q]:1},['nahang']);
  const services=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>'id' in e && (e.id==='zarrina'||e.id==='sogdian')||'saveId' in e&&e.saveId==='r_market').map(e=>[e.cx/16,e.cy/16]);
  });
  expect(services).toHaveLength(3);
  await seekZarina(j);
  expect((await j.read()).collected).not.toContain(secret);
  expect((await j.read()).coins).toBe(41);
  await j.picture(info,'market-normal-quiet-zarina-lower-stand');
  await j.walk(134.5,.23);
  for(const f of [40,43,45]){
    await j.keys([down,jump],2,25);
    await feet(j,market,f);
  }
  expect((await j.read()).collected).not.toContain(secret);
  await j.keys(['KeyV'],25,3);
  expect((await j.read()).collected).not.toContain(secret);
  await j.picture(info,'market-unrevealed-folded-canopy');
  await j.walk(140.4,.27);
  expect(await j.read()).toMatchObject({coins:73,hp:5,deaths:0});
  expect((await j.read()).collected).toEqual(expect.arrayContaining([secret,purse]));
  await j.picture(info,'market-intentional-purse-under-storage');
  await j.walk(134.5,.23);
  for(const f of [43,40,37]){
    await j.keys([jump],33,17);
    await feet(j,market,f);
  }
  await ascendMarketStall(j);
  await j.walk(145.5,.3);
  const fresco=await j.through(right,'r_frescoes',105);
  expect(fresco).toMatchObject({room:'r_frescoes',y:11,hp:5,deaths:0,wet:false,grounded:true});
  expect(await j.through(left,market,105)).toMatchObject({room:market,y:28,hp:5,deaths:0,wet:false,grounded:true});
  expect((await j.read()).collected).toEqual(expect.arrayContaining([secret,purse]));
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return Array.from({length:6},(_,i)=>p.map.get(12+i,p.map.h-1));
  })).toEqual([1,0,0,0,0,1]);
  expect((await j.read()).visited).not.toContain('r_crypt');
  expect((await j.read()).coins).toBe(73);

  // A real rest persists ordinary pickups; our fixture does not populate
  // collection keys or pretend that an unsaved coin is already durable.
  await j.walk(95.5,.23);
  await j.keys([up],2,9);
  expect(await raw(page)).toMatchObject({room:market,saveId:market,coins:73});
  expect(await j.continueSlot()).toMatchObject({room:market,coins:73,collected:expect.arrayContaining([secret,purse])});
  await seekZarina(j);
  await j.walk(134.5,.23);
  for(const f of [40,43,45]){
    await j.keys([down,jump],2,25);
    await feet(j,market,f);
  }
  await j.walk(140.4,.27);
  expect(await j.read()).toMatchObject({coins:73,hp:5,deaths:0});
});

test('Рынок: доверенные касания проходят весь таджикский разговор с Зарриной',async({browser,baseURL},info)=>{
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    await page.addInitScript(()=>localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'tg'})));
    await page.goto(new URL('/?world=expedition&room=r_market&ab=dash,pogo,swim,light&hd=1',baseURL).href);
    await page.waitForFunction(id=>(window as unknown as FannWindow).__dev?.play()?.def.id===id,market);
    // Isolate the mobile interaction at the same stall reached by the normal
    // keyboard journey; CDP drives native, trusted pointer events.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.save.flags.r_threshold_witnessed=1;
      p.save.flags['boss:nahang']=1;
      p.loadRoom('r_market',{x:125.38*16-p.player.body.w/2,y:37*16-p.player.body.h});
    });
    const pose=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      const modal=p.modal as null|{i:number; script:{speakerName?:string;text:string}[]};
      return {room:p.def.id,y:p.player.bottom/16,hp:p.hp,done:Number(p.save.flags['q:market_measure']??0),
        modal:!!modal,lang:p.game.settings.lang,speaker:modal?.script[modal.i]?.speakerName,text:modal?.script[modal.i]?.text};
    });
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    await liveFrames(page,12);
    await t.stick(0,-30);
    await t.mask(BIT.up);
    await expect.poll(pose,{timeout:6500}).toMatchObject({room:market,y:37,hp:5,done:0,modal:true,lang:'tg',speaker:'Заррина'});
    expect((await pose()).text).toMatch(/Дирӯз/);
    await t.release();
    await liveFrames(page,90);
    await page.screenshot({path:info.outputPath('market-trusted-up-zarina-dialogue.png')});
    for(let i=0;i<14 && (await pose()).modal;i++){
      await liveFrames(page,11);
      await page.touchscreen.tap(400,95);
    }
    await expect.poll(pose,{timeout:6500}).toMatchObject({room:market,y:37,hp:5,done:1,modal:false});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:0,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(3);
  }finally{
    await mobile.close();
  }
});
