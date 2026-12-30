/** Stage 101 test helpers. Read runtime state; move only through normal input. */
import { expect, type Page } from '@playwright/test';
import { MOVE, TILE } from '../../src/config';
import { T } from '../../src/engine/tilemap';
import type { Game } from '../../src/game/game';
import type { Play } from '../../src/game/play';
import type { SaveData } from '../../src/game/save';
import type { Lang } from '../../src/game/settings';
import type { DialogModal } from '../../src/ui/dialog';
import type { PauseMenu } from '../../src/ui/pause';
import { HOME } from '../../src/world/flooded-home';
import { caissonNative, type CaissonNative } from './caisson-native';

export const bell='l_guide_bell',kitchen='l_home_kitchen',stairs='l_home_stairs';
export const L='ArrowLeft',R='ArrowRight',U='ArrowUp',D='ArrowDown';
const protectedKeys=['q:flood_record','lake_names_restored','l_guide_done','l_guide_bell','l_guide_line','l_boat_log','l_hold_drained','talk:expedition:safePier',HOME.raised,HOME.rubbing];
type W=Window & {__game:Game};

export function kitchenRead(page:Page){
  return page.evaluate(({tile,keys,quest,seen,stairs,water,stone})=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {
      room:p.def.id,x:p.player.cx/tile,y:p.player.cy/tile,
      wet:p.player.inWater,headWet:p.map.at(p.player.cx,p.player.y+4)===water,
      air:p.player.air,grounded:p.player.onGround,flow:p.current(p.player.cx,p.player.cy),
      hp:p.hp,deaths:p.save.deaths,coins:p.save.coins,swim:p.has('swim'),
      quest:p.save.flags[quest]??0,seen:p.save.flags[seen]??0,
      protectedFlags:Object.fromEntries(keys.map(key=>[key,p.save.flags[key]??0])),
      visitedStairs:p.save.visited.includes(stairs),
      westStone:[6,7,8,9,10].every(y=>p.map.get(0,y)===stone),
      toast:p.toast?.text??null,
    };
  },{tile:TILE,keys:protectedKeys,quest:HOME.quest,seen:HOME.kitchen,stairs,water:T.WATER,stone:T.SOLID});
}

export async function kitchenBoot(page:Page,overrides:Partial<SaveData>={},lang:Lang='ru'){
  // Resume on Bell's own authored dry anchor; neither the fixture nor the
  // normal boot sets a position. No forced quest acceptance or doorway writes.
  const j=await bellSlot(page,overrides,lang);
  expect(await j.boot()).toMatchObject({room:bell,hp:5,deaths:0,wet:false,air:MOVE.airMax});
  return j;
}

export function bellSlot(page:Page,overrides:Partial<SaveData>={},lang:Lang='ru'){
  return caissonNative(page,'none',{
    room:bell,saveId:bell,bosses:[],coins:41,
    visited:['l_pier','l_cave','l_guide_inlet','l_guide_current',bell],
    abilities:['dash','pogo','swim'],
    ...overrides,
    flags:{l_guide_line:1,l_guide_bell:0,l_guide_done:0,l_boat_log:0,l_hold_drained:0,
      'q:flood_record':0,lake_names_restored:0,...overrides.flags},
  },lang);
}

export function kitchenDialog(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const modal=p.modal as DialogModal|null;
    if(!modal?.script)return null;
    return {i:modal.i,size:modal.script.length,shown:modal.shown,
      letters:modal.lines[modal.i]?.join(' ').length??0,
      lines:modal.script.map(line=>line.text),speakers:modal.script.map(line=>line.speakerName??line.who)};
  });
}

export async function kitchenUp(j:CaissonNative){
  await j.drive([],4);
  await j.drive([U],1);
  await j.drive([],3);
}
export async function talkGulchehra(page:Page,j:CaissonNative){
  await j.waterLeg('Walk legal dry Bell deck to Gulchehra',bell,[[51.65,10.375,.25,.18]]);
  expect(await kitchenRead(page)).toMatchObject({wet:false,grounded:true});
  await kitchenUp(j);
  return kitchenDialog(page);
}
export async function kitchenAdvance(page:Page,j:CaissonNative,beforeLast=false){
  for(let i=0;i<40;i++){
    const at=await kitchenDialog(page);
    if(!at){expect(beforeLast,'last line must still be open').toBe(false);return;}
    await j.drive([],12);
    const ready=await kitchenDialog(page);
    if(beforeLast&&ready&&ready.i===ready.size-1&&ready.shown>=ready.letters)return;
    await j.drive(['Enter'],1);
  }
  throw Error('Kitchen conversation failed to advance: '+JSON.stringify(await kitchenDialog(page)));
}

export interface KitchenRoute {
  deckToBellAir(j:CaissonNative):Promise<unknown>;
  bellAirToSeam(j:CaissonNative):Promise<unknown>;
  bellSeamToAir(j:CaissonNative):Promise<unknown>;
  kitchenSeamToAir(j:CaissonNative):Promise<unknown>;
  kitchenAirToSeam(j:CaissonNative):Promise<unknown>;
  entryToUnderStove(j:CaissonNative):Promise<unknown>;
  underStoveToShelf(j:CaissonNative):Promise<unknown>;
  shelfToEntryAir(j:CaissonNative):Promise<unknown>;
}

/** Open the actual Pause pages, rather than asserting a separate quest model. */
export async function kitchenJournal(page:Page,j:CaissonNative,section:'quest'|'guidance'){
  const pick=async (name:string)=>{
    // openPause() imports its chunk asynchronously. The manual simulation
    // ticks below stop time, not network latency; observe the live PauseMenu
    // before reading its rows, without opening it or assigning a selection.
    await page.waitForFunction(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      const m=p.modal as PauseMenu|null;
      return !!m&&m.page==='main'&&typeof m.items==='function'&&typeof m.errands==='function'&&typeof m.sel==='number';
    },undefined,{timeout:5000});
    const at=await page.evaluate(name=>{
      const p=(window as unknown as W).__game.scene as Play;
      const m=p.modal as PauseMenu;
      return {page:m.page,sel:m.sel,row:m.items().indexOf(name)};
    },name);
    expect(at.page).toBe('main');
    expect(at.row).toBeGreaterThanOrEqual(0);
    for(let i=0;i<Math.abs(at.row-at.sel);i++){
      await j.drive([at.row>at.sel?D:U],1);
      await j.drive([],2);
    }
    await j.drive(['Enter'],1);
    await j.drive([],2);
  };
  await j.drive(['Escape'],1);
  await j.drive([],5);
  if(section==='quest'){
    await pick('Журнал');
    await j.drive([R],1);
  }else{
    await pick('Подсказки пути');
    // Preseed Help in this fixture; only the explicit request outputs a clue.
    await j.drive([D],1);
    await j.drive([],2);
    await j.drive(['Enter'],1);
  }
  await j.drive([],10);
  const state=await page.evaluate(section=>{
    const p=(window as unknown as W).__game.scene as Play;
    const m=p.modal as PauseMenu;
    if(section==='guidance')return {page:m.page, hint:(m as unknown as {guidanceText:string|null}).guidanceText,home:[]};
    return {page:m.page,hint:null,home:m.errands(p).filter(q=>q.id==='flooded_home')
      .map(q=>({name:q.name,hint:q.hint(p.save),done:q.done(p.save)}))};
  },section);
  for(let i=0;i<2;i++){
    await j.drive(['Escape'],1);
    await j.drive([],4);
  }
  return state;
}
