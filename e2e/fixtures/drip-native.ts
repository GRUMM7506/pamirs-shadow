/** 107: ordinary Continue, native movement, observational mechanic/slot probes. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {T} from '../../src/engine/tilemap';
import {CAVE_BRACE as brace} from '../../src/world/cave-brace';
import {core,J,L,R,wellBoot,type WellNative} from './well-native';
import {stepDown,straightUp} from './measure-native';

export const crystal='k_crystal',drip='k_drip',pool='k_pool';
export const cache='coins:k_drip:15,8';
const flagSet=['sogd_public:open','r_threshold_witnessed','r_sogd_shutters','boss:nahang','boss:bronze','fann_echo_addressed','h_hatch'];
const slot='expedition4:pamir_shadow_slot_0';
type W=Window&{__game:Game;__dripSaveWrites:number};

export async function dripBoot(page:Page,options:Partial<SaveData>={},lang:Lang='ru'){
  await page.addInitScript(key=>{
    const w=window as unknown as W;
    w.__dripSaveWrites=0;
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      set.call(this,k,v);
      if(this===localStorage&&k===key)w.__dripSaveWrites++;
    };
  },slot);
  return wellBoot(page,{room:crystal,saveId:crystal,abilities:[...core],bosses:['nahang','bronze'],...options,
    flags:{'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,...options.flags}},lang);
}
export function observeDrip(page:Page){
  return page.evaluate(({drip,cache,brace,flagSet,pool,solid})=>{
    const w=window as unknown as W;
    const p=w.__game.scene as Play;
    const r=p.ents.filter(e=>'warn' in e&&!e.dead);
    const rock=r.map(e=>({x:e.cx/16,y:e.cy/16,warn:Number((e as unknown as {warn:number}).warn),age:e.t}));
    const hazard=p.ents.filter(e=>'stopFlag' in e&&e.stopFlag===brace&&'every' in e)
      .map(e=>({x:e.x/16,w:e.w/16,age:e.t,every:Number((e as unknown as {every:number}).every)}));
    const mob=p.ents.filter(e=>'mobLook' in e&&e.mobLook==='cbug').map(e=>e as unknown as
      {cx:number;cy:number;state:number;windup:number;dead:boolean;facing:number});
    const d=p.def.id===drip?p.map.solids.find(s=>s.x===57*16&&s.y===12*16&&s.w===3*16&&s.oneWay):undefined;
    const preview=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    return {
      room:p.def.id,saveRoom:p.save.room,saveId:p.save.saveId,lang:p.game.settings.lang,
      x:p.player.cx/16,y:p.player.bottom/16,grounded:p.player.onGround,air:p.player.air,wet:p.player.inWater,
      hp:p.hp,deaths:p.save.deaths,coins:p.save.coins,modal:!!p.modal,flag:Number(p.save.flags[brace]??0),
      flags:Object.fromEntries(flagSet.map(k=>[k,Number(p.save.flags[k]??0)])),
      light:p.light,lighting:p.lighting,abilities:[...p.save.abilities],playerMode:p.player.state,
      writes:w.__dripSaveWrites,collected:[...p.save.collected],
      cachePersisted:p.save.collected.includes(cache),
      hiddenSense:p.ents.some(e=>'key' in e&&e.key===cache&&'concealSense' in e&&e.concealSense===true),
      deck:d?{active:d.active,oneWay:d.oneWay}:null,rock,hazard,
      beetleShots:p.ents.filter(e=>'color' in e&&e.color==='#7ff0e0'&&!e.dead).map(e=>[e.cx/16,e.cy/16]),
      bugs:mob.map(e=>({x:e.cx/16,y:e.cy/16,tell:e.windup,state:e.state,alive:!e.dead,facing:e.facing})),
      east:p.def.id===drip&&Array.from({length:5},(_,i)=>p.map.get(p.map.w-1,6+i)).every(t=>t===solid),
      visitedPool:p.save.visited.includes(pool),preview:preview?.current?.room.id??null,
      toast:p.toast?.raw??p.toast?.text??null,
    };
  },{drip,cache,brace,flagSet,pool,solid:T.SOLID});
}

export async function crossCrystalUpper(j:WellNative){
  await j.walk(36.1,.22);
  await j.stand(crystal,28);
  for(const f of [25,22,19,16,13])await straightUp(j,crystal,f);
  await j.walk(57.37,.20);
  await j.stand(crystal,13);
  await j.hop(R,9,15,24);
  await j.stand(crystal,12);
  await j.walk(106.5,.22);
  await j.stand(crystal,17);
  await j.walk(105.45,.21);
  for(const f of [20,23,26,28])await stepDown(j,crystal,f);
  await j.walk(146.5,.22);
  return j.stand(crystal,28);
}

export async function enterDrip(j:WellNative,mode:'walk'|'dash'='walk'){
  await crossCrystalUpper(j);
  await j.through(mode==='dash'?[R,'KeyC']:[R],drip,100);
  await j.drive([],52);
  return j.stand(drip,11);
}
export async function leaveDrip(j:WellNative,mode:'walk'|'dash'='walk'){
  await j.walk(3.8,.19);
  await j.stand(drip,11);
  await j.through(mode==='dash'?[L,'KeyC']:[L],crystal,115);
  await j.drive([],52);
  return j.stand(crystal,28);
}

export async function toDripChock(j:WellNative){
  await j.walk(28.4,.21);
  await j.stand(drip,11);
  await j.drive([],10);
  await j.drive([R,J],20);
  await j.drive([],25);
  await j.stand(drip,9);
  await j.walk(43.5,.19);
  await j.drive([R],9);
  await j.stand(drip,12);
  await j.drive([R,J],16);
  await j.drive([],25);
  await j.stand(drip,11);
  await j.walk(53.8,.18);
  await j.drive([],12);
  return j.stand(drip,12);
}
export async function fromDripChock(j:WellNative){
  await j.walk(50.55,.15);
  await j.drive([L],9);
  await j.drive([L,J],20);
  await j.drive([],25);
  await j.stand(drip,11);
  // Keep moving on the exposed ledge and immediately jump onto the rack; stopping
  // at this lip gives the lower beetle a free shot up from its patrol.
  await j.axes('brisk return across the beetle lane',drip,[[L,'x','less',40.95,75,true]]);
  await j.stand(drip,12);
  await j.drive([L,J],20);
  await j.drive([],25);
  await j.stand(drip,9);
  // Do not run through the beetle's upward fan along the one-way beams.
  await j.drive([L,J],27);
  await j.drive([],22);
  await j.walk(25.8,.22);
  return j.stand(drip,11);
}
export async function pulseExit(j:WellNative,dir:typeof L|typeof R,to:string){
  for(let i=0;i<85&&(await j.state()).room!==to;i++){
    await j.drive([dir],3);
    await j.drive([],4);
  }
  await j.drive([],48);
  return j.stand(to,to===drip?11:28);
}
export async function whileWarned(j:WellNative,page:Page){
  for(let i=0;i<105;i++){
    const s=await observeDrip(page);
    expect(s,JSON.stringify(s)).toMatchObject({room:drip,hp:5,deaths:0});
    if(s.rock.some(r=>r.warn>=46))return s;
    await j.drive([],2);
  }
  throw Error('No fresh rocks while standing outside the actual pit: '+JSON.stringify(await observeDrip(page)));
}

export async function jumpOpenGap(j:WellNative,page:Page,dir:typeof L|typeof R){
  await j.walk(dir===R?56.2:60.65,.15);
  await j.drive([],10);
  await j.stand(drip,12);
  await whileWarned(j,page);
  await j.drive([dir,J],28);
  await j.drive([],24);
  const s=await j.stand(drip,12);
  if(dir===R)expect(s.x).toBeGreaterThan(60);
  else expect(s.x).toBeLessThan(57);
  return s;
}
export async function enterHiddenCoin(j:WellNative){
  await j.walk(93.3,.20);
  await j.stand(drip,12);
  for(const f of [15,18,21,24,27])await stepDown(j,drip,f);
  await j.walk(100,.24);
  await j.stand(drip,27);
  await j.walk(107.5,.24);
  await j.drive([],9);
  return j.stand(drip,27);
}
export async function outOfHiddenCoin(j:WellNative){
  await j.walk(93.3,.23);
  await j.stand(drip,27);
  for(const f of [24,21,18,15,12])await straightUp(j,drip,f);
}
export {brace};
