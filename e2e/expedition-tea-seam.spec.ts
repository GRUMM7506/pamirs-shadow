import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {HORN,TEA,hornBoot,stepAt,stepRead} from './fixtures/horn-native';
import {walkCloud} from './fixtures/cloud-native';
import {hornRoof,hornToTea,teaToHorn} from './fixtures/tea-native';
quietPassages();

test.use({serviceWorkers:'block',viewport:{width:960,height:540}});
test.setTimeout(240_000);

test('172 Tea visual: known reciprocal roof previews after genuine entry and return, two viewport heights',async({page},info)=>{
  const j=await hornBoot(page,HORN,{visited:[HORN]});await j.boot();await hornRoof(j);
  await hornToTea(j);await j.drive([],18);await stepAt(j,TEA,31);
  // No task or teleport. Use the native return opening from its first landing.
  // The dry receiving platform sits immediately above the genuine lower seam.
  const first=await stepRead(page,[],true);expect(first.visits).toContain(TEA);
  await walkCloud(j,14.5,.25);await teaToHorn(j);await j.drive([],24);await stepAt(j,HORN,3);
  expect((await stepRead(page,[],true)).visits).toEqual(expect.arrayContaining([HORN,TEA]));
  await j.capture(info,'172-known-Horn-roof-looking-up-at-Tea-960x540');
  await page.setViewportSize({width:960,height:720});await j.drive([],10);
  await j.capture(info,'172-known-Horn-roof-looking-up-at-Tea-960x720');
  await page.setViewportSize({width:960,height:540});await j.drive([],10);
  await hornToTea(j);await j.drive([],24);await stepAt(j,TEA,31);
  await j.capture(info,'172-known-Tea-bottom-looking-down-at-Horn-960x540');
  await page.setViewportSize({width:960,height:720});await j.drive([],10);await stepAt(j,TEA,31);
  await j.capture(info,'172-known-Tea-bottom-looking-down-at-Horn-960x720');
  // Reconfirm the actual return after neutral settled viewing; no invented exit.
  await walkCloud(j,14.5,.25);await teaToHorn(j);await j.drive([],24);await stepAt(j,HORN,3);
});
