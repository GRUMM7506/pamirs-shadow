/** Exact Hall cache wall pilot. Positive paths always use real keyboard input and Continue. */
import {expect,type Page} from '@playwright/test';
import {T,isSolid} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {stepDown,straightUp} from './measure-native';
import {L} from './well-native';
import {hall,hallRead,nativeUntil,type HallNative} from './under-hall-native';

export const HALL_WALL_KEYS=[20,21,22].map(y=>'wall:x_hall:10,'+y);
type WindowWithGame=Window&{__game:Game};
export async function hallSkin(page:Page){
  return page.evaluate(({closed})=>{
    const p=(window as unknown as WindowWithGame).__game.scene as Play;
    const tiles=[20,21,22].map(y=>p.map.get(10,y));
    return {tiles,closed:tiles.every(n=>n===closed),room:p.def.id,facing:p.player.facing,dashCd:p.player.dashCd};
  },{closed:T.BREAK});
}
export async function descendToHallSkin(j:HallNative){
  await j.walk(14.5,.22);
  for(const f of [14,17,20,23])await stepDown(j,hall,f);
  await j.walk(11.45,.17);
  await j.drive([],8);
  return hallRead(j.page,true);
}
export async function climbFromHallSkin(j:HallNative){
  await j.walk(14.5,.23);
  for(const f of [20,17,14,11])await straightUp(j,hall,f);
}
export async function expectClearHallSkin(j:HallNative){
  const after=await hallSkin(j.page);
  expect(after.room).toBe(hall);
  expect(after.tiles.some(isSolid)).toBe(false);
  return after;
}
export async function swingAtHallSkin(j:HallNative){
  await j.drive([L],12);await j.drive([],4);
  const before=await hallSkin(j.page);
  expect(before).toMatchObject({room:hall,closed:true,facing:-1});
  await j.drive(['KeyX'],1);
  await nativeUntil(j,[],s=>s.ground&&s.state==='normal',45);
  // Wait for the ordinary attack's active frames, without touching the pickup.
  await j.drive([],25);
  return expectClearHallSkin(j);
}
