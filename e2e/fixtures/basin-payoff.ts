import {expect,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {DialogModal} from '../../src/ui/dialog';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {caissonNative,type CaissonNative} from './caisson-native';
import {book,delivered,restored} from './basin-plan';

const pier='l_pier',marker='talk:q_flood_return',main='talk:expedition:safePier';
type W=Window & {__game:Game};
const shape={
  ru:{start:/Ты нашёл журнал/u,end:/прикрепить страницу к стенду/iu,board:/Спасены девять человек.*Меҳринисо/u,again:/Саодат/u},
  tg:{start:/Дафтарро ёфтӣ/u,end:/Саҳифаро ба лавҳа часпон/u,board:/Нӯҳ касро наҷот доданд.*Меҳринисо/u,again:/Саодат/u},
  en:{start:/You found the logbook/u,end:/pin the page to the memorial/u,board:/Nine people rescued.*Mehriniso/u,again:/Saodat/u},
} as const;
const live=(page:Page)=>page.evaluate((keys)=>{
  const p=(window as unknown as W).__game.scene as Play;
  return {room:p.def.id,coins:p.save.coins,lang:p.game.settings.lang,hp:p.hp,
    flags:Object.fromEntries(keys.map(k=>[k,p.save.flags[k]??0]))};
},[book,delivered,restored,marker,main]);
async function dialog(page:Page) {
  return page.evaluate(()=>{
    const m=(window as unknown as W).__game.scene as Play;
    const d=m.modal as DialogModal|null;
    if(!d||!d.script)return null;
    return {index:d.i,size:d.script.length,shown:d.shown,full:d.lines[d.i]?.join(' ').length??0,
      lines:d.script.map(l=>l.text)};
  });
}
async function open(page:Page,j:CaissonNative,x:number,hasDialog=true) {
  await j.waterLeg('Walk the legal Pier platform',pier,[[x,10.375,.19,.15]]);
  await j.drive([],5);
  await j.drive(['ArrowUp'],1);
  await j.drive([],5);
  if(hasDialog) {
    await expect.poll(()=>dialog(page),{timeout:4000}).not.toBeNull();
    return (await dialog(page))!;
  }
  return dialog(page);
}
async function advance(page:Page,j:CaissonNative,leaveBeforeConfirmation=false){
  for(let i=0;i<40;i++){
    const at=await dialog(page);
    if(!at){
      expect(leaveBeforeConfirmation,'do not accidentally confirm the last line').toBe(false);
      return;
    }
    await j.drive([],12);
    const ready=await dialog(page);
    if(leaveBeforeConfirmation&&ready&&ready.index===ready.size-1&&ready.shown>=ready.full) return;
    await j.drive(['Enter'],1);
  }
  throw Error('NPC dialogue did not reach its next expected state: '+JSON.stringify(await dialog(page)));
}

/** Account artifact / regression scope: carry actual book metadata to a
 * legal initial Pier checkpoint; no teleported actor or runtime flag writes. */
export async function sitoraPayoff(page:Page,lang:Lang,found:Partial<SaveData>,info:TestInfo,options:{interrupt?:boolean;importedMarker?:boolean}={}){
  const balance=found.coins??41;
  expect(found.flags?.[book]).toBe(1);
  const imported:Record<string,number>=options.importedMarker?{[marker]:1}:{};
  const checkpoint:Partial<SaveData>={...found,room:pier,saveId:pier,flags:{
    ...found.flags,[delivered]:0,[restored]:0,...imported,
  }};
  const j=await caissonNative(page,'history',checkpoint,lang);
  expect(await j.boot()).toMatchObject({room:pier,hp:5,coins:balance});
  expect(await live(page)).toMatchObject({lang,flags:{[book]:1,[delivered]:0,[restored]:0,[marker]:Number(!!options.importedMarker)}});
  if(options.interrupt){
    expect(await open(page,j,99.3,false)).toBeNull();
    await j.capture(info,'sitora-unrestored-board-on-pier');
  }
  const first=await open(page,j,89.55);
  expect(first).not.toBeNull();
  expect(first!.size).toBe(8);
  expect(first!.lines[0]).toMatch(shape[lang].start);
  expect(first!.lines[7]).toMatch(shape[lang].end);
  if(options.interrupt){
    await advance(page,j,true);
    expect(await live(page)).toMatchObject({coins:balance,flags:{[marker]:1,[book]:1,[delivered]:0,[restored]:0}});
    expect((await j.save()).coins).toBe(balance);
    await j.capture(info,'sitora-interrupted-on-last-line');
    await j.boot();
    expect(await live(page)).toMatchObject({coins:balance,flags:{[book]:1,[delivered]:0,[restored]:0}});
    expect((await open(page,j,89.55))?.lines[0]).toMatch(shape[lang].start);
  }
  await advance(page,j);
  expect(await live(page)).toMatchObject({coins:balance+60,flags:{[delivered]:2,[restored]:1}});
  const saved=await j.save();
  expect(saved).toMatchObject({coins:balance+60,flags:{[delivered]:2,[restored]:1}});
  await j.boot();
  expect(await live(page)).toMatchObject({coins:balance+60,flags:{[delivered]:2,[restored]:1}});

  await j.waterLeg('Walk up to the restored stand before reading',pier,[[99.3,10.375,.19,.15]]);
  await j.capture(info,'sitora-restored-board-on-pier-'+lang);
  const memorial=await open(page,j,99.3);
  expect(memorial?.size).toBe(2);
  expect(memorial?.lines[0]).toMatch(shape[lang].board);
  await j.drive([],13);
  await j.drive(['Enter'],1); // reveal the localized board line for visual evidence
  await j.capture(info,'sitora-restored-physical-memorial-'+lang);
  await advance(page,j);

  const follow=await open(page,j,89.55);
  expect(follow?.lines.some(line=>shape[lang].again.test(line))).toBe(true);
  await advance(page,j);
  expect(await live(page)).toMatchObject({coins:balance+60,flags:{[delivered]:2,[restored]:1,[main]:1}});
  // Deliberately request another conversation after the normal route line.
  // Any optional epilogue must carry no second payment.
  await open(page,j,89.55);
  await advance(page,j);
  expect((await j.save()).coins).toBe(balance+60);
}
