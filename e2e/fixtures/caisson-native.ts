/** Native Expedition QA fixture for 098. No dev route or mutation after boot. */
import { expect, type Page, type TestInfo } from '@playwright/test';
import { MOVE, TILE } from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type { Loop } from '../../src/engine/loop';
import type { Game } from '../../src/game/game';
import type { Play } from '../../src/game/play';
import type { SaveData } from '../../src/game/save';
import type { Lang,Settings } from '../../src/game/settings';
import type { Title } from '../../src/ui/title';

type W = Window & { __game: Game; __loop: Loop };
export const caisson = 'l_pier_caissons';
export const wreck = 'l_wreck';
export const latch = 'lake_caisson_latch';
const slotKey = 'expedition4:pamir_shadow_slot_0';
const L = 'ArrowLeft', R = 'ArrowRight', U = 'ArrowUp', D = 'ArrowDown';
// Waypoints use player's center in local tiles, not the bottom or atlas coordinates.
export type WetPoint = readonly [x: number, y: number, toleranceX?: number, toleranceY?: number, frameBudget?: number];
export type SwimAxis = readonly [key: string|readonly string[], axis: 'x'|'y', direction: 'less'|'more', limit: number, frames: number, dry?: true];

export async function caissonNative(page: Page, victory: 'flag'|'history'|'none' = 'history', savedOverrides:Partial<SaveData>={},lang:Lang='ru',settings:Partial<Settings>={}) {
  await page.addInitScript(({ slotKey, victory, savedOverrides, lang,settings }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true, get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    const prefix = 'expedition4:';
    localStorage.setItem(prefix+'pamir_shadow_last', '0');
    localStorage.setItem(prefix+'pamir_shadow_settings',
      JSON.stringify({lang,music:0,sfx:0,shake:false,keysAsked:true,...settings}));
    if (!localStorage.getItem(slotKey)) localStorage.setItem(slotKey, JSON.stringify({
      version:3, room:'l_wreck', saveId:'l_wreck', difficulty:'normal', coins:41,
      abilities:['dash','pogo','swim'], visited:['l_cave','l_tunnel','l_wreck','l_deep'],
      bosses:victory === 'history' ? ['nahang'] : [],
      ...savedOverrides,
      flags:{l_supply_live:1,l_guide_done:1,l_lantern_lit:1,l_hold_drained:1,l_boat_log:1,
        ...(victory === 'flag' ? {'boss:nahang':1} : {}),...savedOverrides.flags},
    }));
  }, { slotKey, victory, savedOverrides, lang,settings });

  const state = () => page.evaluate(({ tile, latch }) => {
    const p = (window as unknown as W).__game.scene as Play;
    return {
      room:p.def.id, checkpoint:p.save.saveId, x:p.player.cx/tile,y:p.player.cy/tile,bottom:p.player.bottom/tile,
      wet:p.player.inWater, grounded:p.player.onGround, flow:p.current(p.player.cx,p.player.cy),
      air:p.player.air, hp:p.hp, deaths:p.save.deaths, coins:p.save.coins,
      collected:[...p.save.collected], latch:p.save.flags[latch] ?? 0, won:p.save.flags['boss:nahang'] ?? 0,
      boss:!!p.bossActive, locked:p.lockedDoors, toast:p.toast?.text ?? null,
    };
  }, {tile:TILE,latch});
  let minimumObservedAir=Infinity;
  const safeAdvance = async (frames:number, destination?:string) => page.evaluate(({frames,destination}) => {
    const g = (window as unknown as W).__game;
    let minimumAir = Infinity;
    let damage:null|object=null;
    for (let f=0;f<frames;f++) {
      const before=g.scene as Play;
      const heart=before.hp, oxygen=before.player?.air;
      g.update();
      const p = g.scene as Play;
      if (!p.player) continue;
      minimumAir = Math.min(minimumAir,p.player.air);
      if(!damage&&p.hp<heart)damage={room:p.def.id,x:p.player.cx/16,y:p.player.cy/16,oxygen,air:p.player.air,hp:p.hp,nearest:p.ents.filter(e=>e.enemy).map(e=>[e.cx/16,e.cy/16]).sort((a,b)=>Math.hypot(a[0]-p.player.cx/16,a[1]-p.player.cy/16)-Math.hypot(b[0]-p.player.cx/16,b[1]-p.player.cy/16)).slice(0,2)};
      if (p.def.id === destination) break;
    }
    return {air:Number.isFinite(minimumAir) ? minimumAir : null, damage};
  }, {frames,destination});
  const drive = async (keys: string[], frames: number, destination?: string) => {
    for(const key of keys) await page.keyboard.down(key);
    let record;
    try { record=await safeAdvance(frames,destination); }
    finally { for(const key of keys) await page.keyboard.up(key); }
    if(record.damage)console.log('caisson native damage during '+keys.join('+')+': '+JSON.stringify(record.damage));
    if(record.air!==null)minimumObservedAir=Math.min(minimumObservedAir,record.air);
    return record.air;
  };
  const through = async (keys: string[], to: string, frames=180) => {
    const air = await drive(keys,frames,to);
    const s = await state();
    expect(s, JSON.stringify(s)).toMatchObject({room:to,deaths:0});
    expect(air).toBeGreaterThan(0);
    return s;
  };
  const boot = async () => {
    await page.goto('/?world=expedition&hd=1');
    await page.waitForFunction(() => !!(window as unknown as W).__loop);
    await safeAdvance(16);
    expect(await page.evaluate(() => ((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
    await drive(['Enter'],3);
    await safeAdvance(3);
    if(await page.evaluate(() => ((window as unknown as W).__game.scene as Title).page === 'news')){
      await drive(['Escape'],2);
      await safeAdvance(3);
    }
    await drive(['Enter'],2);
    await page.waitForFunction(() => {
      const g=(window as unknown as W).__game;
      if(!(g.scene as Play).def)g.update();
      return !!(g.scene as Play).def;
    });
    await safeAdvance(12);
    return state();
  };
  const waterLeg = async (label:string, expectedRoom:string, points:readonly WetPoint[], precise=false) => {
    let minimumAir:number = MOVE.airMax;
    for(const [x,y,tx=.24,ty=.22,frameBudget] of points){
      let succeeded=false;
      for(let step=0;step<(frameBudget??(precise?175:125));step++){
        const s=await state();
        if(s.room!==expectedRoom||s.hp<=0||s.deaths!==0)
          throw Error(label+' lost its route: '+JSON.stringify(s));
        const dx=x-s.x,dy=y-s.y,dist=Math.abs(dx)+Math.abs(dy);
        const keys:string[]=[];
        if(Math.abs(dx)>tx)keys.push(dx<0?L:R);
        if(Math.abs(dy)>ty)keys.push(dy<0?U:D);
        if(!keys.length){succeeded=true;break;}
        const air=await drive(keys,precise?1:dist>4?12:dist>1.15?7:2);
        if(air!==null)minimumAir=Math.min(minimumAir,air);
      }
      expect(succeeded,label+' point '+JSON.stringify([x,y])+' near '+JSON.stringify(await state())).toBe(true);
    }
    return {minimumAir,end:await state()};
  };
  const axes = async (label:string, room:string, steps:readonly SwimAxis[]) => {
    for(const [key,axis,direction,limit,frames,dry] of steps){
      const keys=typeof key==='string'?[key]:key;
      for(const k of keys)await page.keyboard.down(k);
      let result;
      try {
        result=await page.evaluate(({tile,room,axis,direction,limit,frames,dry})=>{
          const g=(window as unknown as W).__game;
          const read=()=>{
            const p=g.scene as Play;
            return {room:p.def.id,x:p.player.cx/tile,y:p.player.cy/tile,air:p.player.air,wet:p.player.inWater,hp:p.hp,deaths:p.save.deaths};
          };
          let s=read(),minimumAir=s.air;const initialHp=s.hp;let damage:null|typeof s=null;
          let ok=false;
          for(let i=0;i<=frames;i++){
            if(s.room!==room||s.hp<1||s.deaths)break;
            if((!dry||!s.wet)&&(direction==='less'?s[axis]<limit:s[axis]>limit)){ok=true;break;}
            g.update();s=read();minimumAir=Math.min(minimumAir,s.air);if(!damage&&s.hp<initialHp)damage=s;
          }
          return {ok,s,minimumAir,damage};
        },{tile:TILE,room,axis,direction,limit,frames,dry});
      }finally{for(const k of keys)await page.keyboard.up(k);}
      if(result.damage)console.log(label+' damage '+JSON.stringify(result));
      expect(result.ok,`${label}: ${key} until ${axis} ${direction} ${limit}, ${JSON.stringify(result)}`).toBe(true);
      minimumObservedAir=Math.min(minimumObservedAir,result.minimumAir);
      expect(result.minimumAir,`${label}: no oxygen loss to drowning`).toBeGreaterThan(0);
    }
    return state();
  };
  const pocket = async (label:string) => {
    const before = await state();
    expect(before, label+' must spend some air before refill').toMatchObject({deaths:0});
    minimumObservedAir=Math.min(minimumObservedAir,before.air);
    await page.keyboard.down(U);
    try {
      await page.evaluate(max=>{
        const g=(window as unknown as W).__game;
        for(let frame=0;frame<155;frame++){
          const p=(g.scene as Play).player;
          if(p.air===max&&!p.inWater)break;
          g.update();
        }
      },MOVE.airMax);
    } finally {await page.keyboard.up(U);}
    const s=await state();
    expect(s,label+': '+JSON.stringify(s)).toMatchObject({hp:before.hp,air:MOVE.airMax,wet:false,flow:0,deaths:0});
    return s;
  };
  const save = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)!) as SaveData,slotKey);
  const capture = async (info:TestInfo,label:string) => {
    await page.evaluate(() => (window as unknown as W).__game.render(1));
    await page.screenshot({path:info.outputPath(label+'.png')});
  };
  const flowLanes=()=>page.evaluate(({tile,water})=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [[19.6,11.65],[20.4,15.32]].map(([x,y])=>({
      wet:p.map.at(x*tile,y*tile)===water,flow:p.current(x*tile,y*tile),
    }));
  },{tile:TILE,water:T.WATER});
  const runLive=() => page.evaluate(() => (window as unknown as W).__loop.start());
  const minAir=()=>minimumObservedAir;
  return {boot,state,drive,through,waterLeg,axes,pocket,save,capture,flowLanes,runLive,minAir};
}
export type CaissonNative = Awaited<ReturnType<typeof caissonNative>>;
