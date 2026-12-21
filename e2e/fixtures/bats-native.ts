/** 110 lives on the normal Continue entry and real keyboard/touch input. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Lang} from '../../src/game/settings';
import type {SaveData} from '../../src/game/save';
import {D,J,L,R,U,type WellNative} from './well-native';
import {dripBoot} from './drip-native';
import {stepDown,straightUp} from './measure-native';
import {kitchenAdvance as advanceTalk,kitchenDialog as actualTalk,kitchenUp as ask} from './kitchen-native';
import {FANN_TRAIL as F} from '../../src/world/fann-trail';

export const bats='k_bats',entry='k_entry',maze='k_maze',crystal='k_crystal',somon='c_teahouse',marks='k_trail_marks';
export const q=F.quest,scheme='talk:q_fann_trail_start',done='talk:q_fann_trail_done',letter='qi:let_spelunker',
  reply='talk:q_let_spelunker',dark='boss:dark',song='song:dark',v3='talk:v3',echo='fann_echo_addressed';
const flags=[q,scheme,done,letter,reply,dark,song,v3,echo,F.chalk,F.rim,F.aligned,F.rope];
type W=Window&{__game:Game;__dripSaveWrites:number};
type Rect=readonly [number,number,number,number];

export const batsBoot=(page:Page,room=entry,fixture:Partial<SaveData>={},lang:Lang='ru')=>
  dripBoot(page,{room,saveId:room,abilities:[],...fixture},lang);
export const readBats=(page:Page,rects:readonly Rect[]=[])=>page.evaluate(({tile,solid,flags,marks,rects})=>{
  const w=window as unknown as W,p=w.__game.scene as Play,hero=p.player;
  const npc=p.ents.filter(e=>!e.dead&&'id' in e&&e.id==='spelunker').map(e=>[e.cx/tile,(e.y+e.h)/tile]);
  const threats=p.ents.filter(e=>!e.dead&&'mobLook' in e&&e.mobLook==='bat').map(e=>e as unknown as {
    cx:number;cy:number;state:number;windup:number;
  });
  const bolts=p.ents.flatMap(e=>{
    if(e.dead||!('friendly' in e)||!('vx' in e)||!('life' in e)||!('color' in e)||e.color!=='#7ff0e0')return [];
    return [{x:e.cx/tile,y:e.cy/tile,vx:Number(e.vx),life:Number(e.life)}];
  });
  const ship=p.ents.filter(e=>!e.dead&&'key' in e&&typeof e.key==='string'&&e.key.startsWith('coins:k_bats:'))
    .map(e=>({key:String((e as unknown as {key:string}).key),x:e.cx/tile,y:e.cy/tile}));
  return {room:p.def.id,x:hero.cx/tile,y:hero.cy/tile,feet:hero.bottom/tile,onGround:hero.onGround,
    deathT:p.deathT,respawnT:p.respawnT,playerMode:hero.state,
    hp:p.hp,deaths:p.save.deaths,wet:hero.inWater,air:hero.air,charge:p.light,lit:p.lighting,
    flags:Object.fromEntries(flags.map(k=>[k,Number(p.save.flags[k]??0)])),coins:p.save.coins,abilities:[...p.save.abilities],
    collected:[...p.save.collected],writes:w.__dripSaveWrites,npc,npcRoomHasMarks:p.save.visited.includes(marks),
    threats:threats.map(t=>({x:t.cx/tile,y:t.cy/tile,mode:t.state,tell:t.windup??0})),ship,
    stone:rects.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(n=>n===solid)),
    activeGates:p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>({x:s.x/tile,y:s.y/tile,w:s.w/tile,h:s.h/tile})),
    bolts,modal:!!p.modal,toast:p.toast?.raw??p.toast?.text??null,locked:!!p.cam.lock,
  };
},{tile:TILE,solid:T.SOLID,flags,marks,rects});

export async function entryBottom(j:WellNative){
  await j.walk(62.45,.21);
  await j.stand(entry,11);
  await j.hop(R,9,21,25);
  await j.stand(entry,9);
  await j.walk(95.55,.22);
  await j.stand(entry,11);
  for(const f of [14,17,20,23,26,28])await stepDown(j,entry,f);
  await j.walk(104.5,.20);
  return j.stand(entry,28);
}
export async function joinBats(j:WellNative){
  await entryBottom(j);
  await j.drive([D],16);
  if((await j.state()).room!==bats)await j.through([],bats,65);
  await j.drive([],21);
  return j.stand(bats,3);
}
export async function toEntryDeck(j:WellNative){
  await j.walk(164.5,.20);
  for(const floor of [6,9,11])await stepDown(j,bats,floor);
  return j.stand(bats,11);
}
export async function returnEntry(j:WellNative){
  await j.walk(164.6,.23);
  await j.stand(bats,11);
  for(const f of [9,6,3])await straightUp(j,bats,f);
  await j.through([J],entry,80);
  await j.drive([],25);
  return j.stand(entry,28);
}
export async function approachActor(page:Page,j:WellNative,room=bats){
  await j.walk(room===somon?22.45:31.4,.19);
  await j.stand(room,room===somon?13:28);
  const observed=await readBats(page);
  expect(observed.npc).toHaveLength(1);
  await ask(j);
  await expect.poll(async()=>{await j.drive([],2);return !!(await actualTalk(page));}).toBe(true);
  return actualTalk(page);
}
export async function useAllFuel(page:Page,j:WellNative){
  const s=await readBats(page);
  await j.drive(['KeyV'],Math.ceil(s.charge/.0025)+22);
  expect(await readBats(page)).toMatchObject({charge:0,lit:false});
}
export {advanceTalk,actualTalk,D,J,L,R,U};

export async function toMazeShelf(j:WellNative){
  await j.walk(156.8,.22);
  await j.stand(bats,11);
  for(const f of [14,17,20,23,26,28])await stepDown(j,bats,f);
  await j.walk(173.5,.22);
  return j.stand(bats,28);
}
export async function toCrystalShoulder(j:WellNative){
  await j.walk(175.6,.22);
  return j.stand(bats,11);
}

export async function toRefuge(j:WellNative){
  // The eastern lookout is physically above the western refuge. Use
  // ordinary momentum, then take the distinct lower plank ladder.
  await j.axes('Bats upper takeoff before the returning roost exceeds its range',bats,[[L,'x','less',129.55,380,true]]);
  await j.stand(bats,11);
  await j.drive([L,J],11);
  await j.drive([L],31);
  await j.axes('Bat Hall dry lower-stair approach',bats,[[L,'x','less',76.65,390,true]]);
  await j.drive([],3);
  await j.stand(bats,11);
  for(const f of [14,17,20,23,26,28])await stepDown(j,bats,f);
  await j.walk(31.4,.19);
  return j.stand(bats,28);
}

export async function refugeToUpper(j:WellNative){
  await j.walk(76.45,.22);
  for(const f of [26,23,20,17,14,11])await straightUp(j,bats,f);
  return j.stand(bats,11);
}

export async function fromCrystalShoulder(j:WellNative){
  await j.walk(16.5,.19);
  await j.stand(crystal,28);
  for(const f of [31,34,37,40,43,46])await stepDown(j,crystal,f);
  await j.walk(13.55,.21);
  await j.stand(crystal,46);
  await j.drive([L,J],10);
  await j.drive([L],7);
  await j.drive([],40);
  await j.walk(11.8,.24);
  return j.stand(crystal,45);
}
