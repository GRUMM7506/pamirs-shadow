/** 123: natural old Observatory arrival and actual browser input. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {healthy,oldAfterDark} from './camp-native';
import {oldParcel} from './glacier-native';
import {dome,laterMadina,roadBoot,hopToward,doubleToward} from './road-native';
import {D,J,L,R,U,type WellNative} from './well-native';
import {stepDown,straightUp} from './measure-native';
import type {PauseMenu} from '../../src/ui/pause';

export const eaves='p_star_eaves',gallery='p_star_shutter',beacon='p_star_beacon',copper='p_copper';
export const quest='q:observatory',shutter='p_observatory_shutter',lit='p_observatory_beacon',lens='design:lens';
export const hook='KeyC',calmLimit=.63;
export const realKit=['dash','pogo','wall','swim','light','double','hook'] satisfies SaveData['abilities'];
type W=Window&{__game:Game;__dripSaveWrites:number};
type Rect=readonly [number,number,number,number];
export const shutterEdge={
  eaves:[59,6,1,5],gallery:[0,23,1,5],
  beacon:[89,6,1,5],copper:[13,33,4,1],lowerRoot:[43,50,4,1],eavesVane:[43,50,4,1],
} as const;

/** Read the same source time and gust curve that moves the native vane. Never set phase or progression. */
export function readShutter(page:Page,boxes:readonly Rect[]=[]){
  return page.evaluate(({boxes,solid,keys})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,z=p.player;
    const modal=p.modal as {i?:number;script?:{who:string;text:string}[]}|null;
    const adjacent=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    const shutters=p.ents.filter(e=>!e.dead&&'part'in e&&e.part==='shutter');
    const copperGate=p.ents.find(e=>'flag'in e&&e.flag==='all:boss:leopard,p_observatory_shutter'&&e.x===13*16&&e.y===33*16) as unknown as {solid:{active:boolean};isOpen(p:Play):boolean}|undefined;
    return {room:p.def.id,checkpoint:p.save.saveId,x:z.cx/16,feet:z.bottom/16,grounded:z.onGround,
      hp:p.hp,deaths:p.save.deaths,wet:z.inWater,air:z.air,minLight:p.light,lit:p.lighting,time:p.time,
      wind:p.wind(),gust:.75+.25*Math.sin(p.time*.02),cameraLocked:!!p.cam.lock,hits:p.hitsTaken,
      target:z.hookTarget?[z.hookTarget.x/16,z.hookTarget.y/16]:null,mode:z.state,
      abilities:[...p.save.abilities],bosses:[...p.save.bosses],flags:{...p.save.flags},visited:[...p.save.visited],
      record:Object.fromEntries(keys.map(k=>[k,p.save.flags[k]??0])),
      coins:p.save.coins,collected:[...p.save.collected],shards:p.save.heartShards,writes:w.__dripSaveWrites,
      toast:p.toast?.raw??p.toast?.text??null,story:modal?.script??null,line:modal?.i??null,
      preview:adjacent?.current?.room.id??null,copperGate:copperGate?{closed:copperGate.solid.active,physical:p.map.solidRect(13*16+1,33*16+1,4*16-2,14),allowed:copperGate.isOpen(p)}:null,shutters:shutters.map(e=>[e.cx/16,e.cy/16]),
      stone:boxes.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(t=>t===solid)),
      gates:p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>[s.x/16,s.y/16,s.w/16,s.h/16]),
    };
  },{boxes,solid:T.SOLID,keys:[quest,shutter,lit,lens]});
}
export const untouchedShutter={[quest]:0,[shutter]:0,[lit]:0,[lens]:0};

export async function shutterBoot(page:Page,room:string=dome,options:Partial<SaveData>={},lang:Lang='en'){
  return roadBoot(page,room,{...oldParcel,abilities:[...realKit],bosses:[...oldAfterDark,'leopard'],...options,
    flags:{...laterMadina,'boss:leopard':0,...options.flags}},lang);
}

export async function toFarhod(j:WellNative){
  await j.walk(44.5,.23);
  await j.stand(dome,45);
  await straightUp(j,dome,43);
  await j.walk(47.6,.23);
  await j.hop(R,6,21,35);
  await j.stand(dome,42);
  await j.walk(56.5,.23);
}

export async function finishFarhodTalk(page:Page,j:WellNative,interrupt=false){
  await j.drive([U],1);
  await j.drive([],18);
  const first=await readShutter(page);
  expect(first.story?.[0]?.who).toBe('astronom');
  expect(first.record).toMatchObject(untouchedShutter);
  for(let i=0;i<16;i++){
    const s=await readShutter(page);
    if(!s.story)return s;
    expect(s.record).toMatchObject(untouchedShutter);
    if(interrupt&&s.line===s.story.length-1)return s;
    await j.drive(['Enter'],1);
    await j.drive([],17);
  }
  throw new Error('Farhod did not reach the final native line');
}

export async function domeToEaves(j:WellNative){
  await j.walk(83.1,.26);
  await j.stand(dome,45);
  await j.through([R],eaves,110);
  await j.drive([],16);
  return j.stand(eaves,11);
}

/** Both distinct hook targets must actually attach. Imported Hook alone is not crossing proof. */
export async function throughBothRings(page:Page,j:WellNative){
  await j.axes('stable first Eaves rung',eaves,[[R,'x','more',11.05,135,true]]);
  await j.drive([],5);
  await j.stand(eaves,11);
  await j.drive([R,U,hook],1);
  expect((await readShutter(page)).target).toEqual([15.5,5.5]);
  await j.drive([R,U],6);
  await j.drive([R,U,hook],1);
  for(let i=0;i<45&&(await readShutter(page)).target?.[0]!==21.5;i++)await j.drive([R,U],1);
  expect((await readShutter(page)).target).toEqual([21.5,3.5]);
  await j.axes('actual receiving high shelf',eaves,[[R,'x','more',44.55,250,true]]);
  await j.drive([],8);
  return j.stand(eaves,11);
}

export async function enterShutterGallery(j:WellNative){
  await j.through([R],gallery,150);
  await j.drive([],26);
  return j.stand(gallery,28);
}

export async function galleryToControl(page:Page,j:WellNative){
  // On the exposed deck, repeated tiny movement pulses are cancelled by real
  // wind. Use the native sustained approach, then settle behind the abutment.
  await j.axes('walk against the exposed wind to the abutment',gallery,[[R,'x','more',25.5,325,true]]);
  expect((await readShutter(page)).wind).toBeLessThan(-.15);
  await j.drive([],10);
  await hopToward(page,j,gallery,28.5,27);
  await j.axes('reach the sheltered stone foot',gallery,[[R,'x','more',31.5,110,true]]);
  await j.drive([],10);
  await hopToward(page,j,gallery,32.5,26);
  await hopToward(page,j,gallery,34.5,25);
  await j.walk(40.5,.22);
  await j.drive([],12);
  return j.stand(gallery,25);
}

export async function returnToEaves(j:WellNative){
  await j.through([L],eaves,390);
  await j.drive([],30);
  return j.stand(eaves,11);
}

export async function eavesCatchToDome(page:Page,j:WellNative){
  await holdAlongWindyShelf(j,eaves,30.6);
  await j.drive([L],33);
  await j.drive([],15);
  await j.stand(eaves,16);
  await holdAlongWindyShelf(j,eaves,12);
  await hopToward(page,j,eaves,11.5,14);
  await hopToward(page,j,eaves,11.5,11);
  await j.through([L],dome,130);
  await j.drive([],30);
  return j.stand(dome,45);
}
export async function waitGalleryGust(page:Page,j:WellNative,which:'high'|'calm',max=340){
  for(let i=0;i<max;i+=3){
    const s=await readShutter(page);
    expect(s,JSON.stringify(s)).toMatchObject({room:gallery,feet:25,grounded:true,...healthy});
    if(which==='high'?s.gust>.93:s.gust<.60)return s;
    await j.drive([],3);
  }
  throw new Error('Actual vane missed expected '+which+' wind window');
}

export async function prepareGallery(page:Page,options:Partial<SaveData>={},lang:Lang='en'){
  const j=await shutterBoot(page,dome,options,lang);
  await j.boot();
  await toFarhod(j);
  await domeToEaves(j);
  await throughBothRings(page,j);
  await enterShutterGallery(j);
  return j;
}

/** Negative-only: test an imported forged old q with a bounded floor fixture after legitimate loader recovery. */
export async function placeOnGalleryNegativeStand(page:Page){
  await page.evaluate(({x,floor})=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.loadRoom('p_star_shutter',{x:x*16-p.player.body.w/2,y:floor*16-p.player.body.h});
  },{x:40.5,floor:25});
}

function readShutterJournal(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const m=p.modal as PauseMenu|null;
    if(!m||!('page'in m)||!('items'in m))return null;
    const errands=m.errands(p);
    const current=errands[m.sub];
    return {screen:m.page,tab:m.tab,selection:m.sel,sub:m.sub,menu:m.items(),
      questIndex:errands.findIndex(q=>q.id==='observatory'),id:current?.id??null,title:current?.name??null,
      done:current?.done(p.save)??null,progress:current?.progress?.(p.save)??null,text:current?.hint(p.save)??null};
  });
}
export async function openActualShutterJournal(page:Page,j:WellNative){
  await j.drive(['Escape'],1);
  await page.waitForFunction(()=>(window as unknown as W).__game.scene&&
    !!((window as unknown as W).__game.scene as Play).modal);
  await j.drive([],12);
  const main=await readShutterJournal(page);
  expect(main?.screen).toBe('main');
  const index=main!.menu.indexOf('Журнал');
  for(let i=main!.selection;i<index;i++){await j.drive([D],1);await j.drive([],2);}
  await j.drive(['Enter'],1);
  await j.drive([],13);
  expect((await readShutterJournal(page))?.screen).toBe('journal');
  await j.drive([R],1);
  await j.drive([],10);
  const tab=await readShutterJournal(page);
  expect(tab?.tab).toBe(1);
  expect(tab?.questIndex).toBeGreaterThanOrEqual(0);
  for(let i=0;i<tab!.questIndex;i++){await j.drive([D],1);await j.drive([],2);}
  const open=await readShutterJournal(page);
  expect(open?.id).toBe('observatory');
  return open!;
}
export async function closeShutterJournal(page:Page,j:WellNative){
  await j.drive(['Escape'],1);
  await j.drive([],9);
  expect((await readShutterJournal(page))?.screen).toBe('main');
  await j.drive(['Escape'],1);
  await j.drive([],9);
  expect(await readShutterJournal(page)).toBeNull();
}

async function holdAlongWindyShelf(j:WellNative,room:string,x:number){
  const from=(await j.state()).x;
  if(Math.abs(from-x)<.14)return;
  await j.axes('sustained real movement against shelf wind',room,[[from<x?R:L,'x',from<x?'more':'less',x,170,true]]);
}

export async function galleryToLookout(page:Page,j:WellNative,upper?:()=>Promise<unknown>){
  await j.walk(44.3,.21);
  await hopToward(page,j,gallery,45.3,22);
  await holdAlongWindyShelf(j,gallery,46.45);
  await j.drive([],10);
  await hopToward(page,j,gallery,48.2,21);
  const realRungs=[];
  for(const [x,f] of [[51.5,18],[55.5,15],[58.5,12]] as const){
    const jump=await doubleToward(page,j,gallery,x,f,13);
    // Directional assist may land on the next tread with the ordinary jump
    // before the optional second press. The authentic floor, not mandatory
    // consumption at each rung, is the invariant.
    expect(jump.landed).toMatchObject({room:gallery,bottom:f,grounded:true,hp:5});
    realRungs.push({feet:f,usedDouble:jump.spent});
  }
  // A continuous eastward jump clears the shared x60 tread boundary.
  // A safe f13 stone buttress catches an early drop in a stronger beat;
  // take a fresh ordinary jump back onto the broad f11 one-way from it.
  await j.drive([R,J],19);
  await j.axes('carry through the open upper wind lane',gallery,[[R,'x','more',63.35,180]]);
  await j.drive([],20);
  const landing=await j.state();
  expect(landing).toMatchObject({room:gallery,hp:5,deaths:0});
  expect([11,13]).toContain(landing.bottom);
  if(landing.bottom===13)await doubleToward(page,j,gallery,63.5,11,17);
  await j.stand(gallery,11);
  console.log('Actual lookout rungs '+JSON.stringify(realRungs)+'; upper feet '+landing.bottom);
  if(upper)await upper();
  await doubleToward(page,j,gallery,67.2,11,17);
  return j.stand(gallery,11);
}

export async function lookoutBackToWorkingShelf(page:Page,j:WellNative){
  await holdAlongWindyShelf(j,gallery,67.0);
  await hopToward(page,j,gallery,63.5,11);
  await hopToward(page,j,gallery,58.5,12);
  await holdAlongWindyShelf(j,gallery,57.3);
  await stepDown(j,gallery,15);
  await holdAlongWindyShelf(j,gallery,52.5);
  await j.drive([],30);
  await j.stand(gallery,18);
  await holdAlongWindyShelf(j,gallery,47.5);
  await j.drive([],25);
  return j.stand(gallery,22);
}
