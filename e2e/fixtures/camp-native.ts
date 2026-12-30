/** 122: use a legitimate Expedition Continue slot and observe only live state after boot. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {camp,fromOldIceHighShelf,glacier,glacierBoot,glacierLongAscent,iceToGlacier,intoLedge,ledge,priorBosses} from './glacier-native';
import {stepDown,straightUp} from './measure-native';
import {hopToward} from "./road-native";
import {D,J,L,R,U,type WellNative} from './well-native';

type W=Window&{__game:Game;__dripSaveWrites:number};
type Rect=readonly [number,number,number,number];
export const peak='p_peak',chasm='p_bridge',seal='seal:p_camp:0,40';
export const classicPass='pass:p_camp|v_ledge',ledgeSecret='secret:v_ledge:28,13';
export const campEdge={
  glacier:[13,0,4,1],campGlacier:[13,50,4,1],
  campLedge:[0,40,1,5],ledgeCamp:[89,6,1,5],
  campChasm:[59,23,1,5],chasmCamp:[0,23,1,5],
  campPeak:[13,0,4,1],peakCamp:[43,33,4,1],
} as const;

export function readCamp(page:Page,rects:readonly Rect[]=[]){
  return page.evaluate(({rects,stone,broken,fake,seal,secret,pass})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,z=p.player;
    const adjacent=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    const modal=p.modal as {sp?:{saveId:string};i?:number;script?:{who:string;text:string}[];
      sel?:number;items?:(p:Play)=>string[];stops?:{id:string}[]}|null;
    const wolf=p.ents.find(e=>!e.dead&&'mobLook'in e&&e.mobLook==='wolf');
    const savepoints=p.ents.filter(e=>!e.dead&&'saveId'in e&&'sitting'in e)
      .map(e=>e as unknown as {saveId:string;cx:number;y:number;h:number;sitting:boolean});
    const signs=p.ents.filter(e=>!e.dead&&'show'in e&&'text'in e).map(e=>e as unknown as {show:number;text:string});
    const people=p.ents.filter(e=>!e.dead&&'id'in e&&['alpinist','bolo'].includes(String(e.id)))
      .map(e=>e as unknown as {id:string;cx:number;y:number;h:number});
    const tiles=rects.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))));
    return {room:p.def.id,checkpoint:p.save.saveId,savedRoom:p.save.room,x:z.cx/16,feet:z.bottom/16,grounded:z.onGround,
      hp:p.hp,max:p.save.maxHp,deaths:p.save.deaths,wet:z.inWater,air:z.air,playerState:z.state,double:z.doubleAvail,
      invuln:z.invuln,wolf:wolf?{x:wolf.cx/16,y:wolf.cy/16}:null,
      teaItems:modal?.sp?modal.items?.(p)??[]:[],selection:modal?.sel??null,
      travelStops:modal?.stops?.map(d=>d.id)??[],
      flags:{...p.save.flags},abilities:[...p.save.abilities],bosses:[...p.save.bosses],collected:[...p.save.collected],
      visited:[...p.save.visited],coins:p.save.coins,shards:p.save.heartShards,writes:w.__dripSaveWrites,
      seal:p.save.flags[seal]??0,classicPass:p.save.flags[pass]??0,secret:p.save.collected.filter(k=>k===secret),
      preview:adjacent?.current?.room.id??null,cameraLocked:!!p.cam.lock,fighting:!!p.bossActive,
      people:people.map(e=>({id:e.id,x:e.cx/16,f:(e.y+e.h)/16})),
      savepoints:savepoints.map(e=>({id:e.saveId,x:e.cx/16,f:(e.y+e.h)/16,sitting:e.sitting})),
      teahouse:modal?.sp?.saveId??null,speech:modal?.script??null,line:modal?.i??null,
      toast:p.toast?.raw??p.toast?.text??null,signs:signs.filter(e=>e.show>.60).map(e=>e.text),
      stone:tiles.map(c=>c.every(t=>t===stone)),breakable:tiles.map(c=>c.some(t=>t===broken)),
      falseWall:tiles.map(c=>c.some(t=>t===fake)),
      gates:p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>[s.x/16,s.y/16,s.w/16,s.h/16]),
    };
  },{rects,stone:T.SOLID,broken:T.BREAK,fake:T.FAKE,seal,secret:ledgeSecret,pass:classicPass});
}

export const healthy={hp:5,deaths:0,wet:false,air:600,cameraLocked:false};
export const oldAfterDark=[...priorBosses,'dark'] satisfies SaveData['bosses'];

export async function prepareGlacierTop(page:Page,saved:Partial<SaveData>={},lang:Lang='en',priorIce=false){
  const j=priorIce?await fromOldIceHighShelf(page,saved,lang):await glacierBoot(page,glacier,saved,lang);
  if(priorIce)await iceToGlacier(page,j);
  else await j.boot();
  await glacierLongAscent(j);
  return j;
}

export async function restAtCamp(page:Page,j:WellNative){
  const state=await readCamp(page);
  const sp=state.savepoints.find(e=>e.id===camp);
  expect(sp,'Camp has a reachable native SavePoint, not a decorative stand').toBeDefined();
  await j.walk(sp!.x,.23);
  await j.stand(camp,sp!.f);
  const before=await readCamp(page);
  await j.drive([U],1);
  // Tea menu is lazy-loaded. Confirm it really exists before pressing Escape.
  await page.waitForFunction(id=>{
    const p=(window as unknown as W).__game.scene as Play;
    const m=p.modal as {sp?:{saveId:string}}|null;
    return m?.sp?.saveId===id;
  },camp);
  expect(await readCamp(page)).toMatchObject({room:camp,checkpoint:camp,savedRoom:camp,teahouse:camp,writes:before.writes+1});
  expect(await j.save()).toMatchObject({room:camp,saveId:camp,abilities:before.abilities,coins:before.coins,collected:before.collected});
}

export async function leaveTea(j:WellNative){
  await j.drive([],13);
  await j.drive(['Escape'],1);
  await j.drive([],14);
}

/** Native drops on one-way treads may move farther than clicks in a map viewer. */
export async function riseCampApproach(j:WellNative){
  await j.stand(glacier,11);
  await j.walk(14.5,.18);
  for(const f of [8,5,2])await straightUp(j,glacier,f);
}

export async function enterCamp(j:WellNative){
  await riseCampApproach(j);
  await j.through([J],camp,55);
  await j.drive([],34);
}

export async function leaveCampForGlacier(j:WellNative){
  await j.walk(15.5,.20);
  await j.drive([D,J],1);
  await j.through([],glacier,65);
  await j.drive([],26);
}

export async function dropCampGlacierShaft(j:WellNative,floors:readonly number[]){
  await j.walk(15.5,.20);
  for(const f of floors)await stepDown(j,camp,f);
}

export async function speakAtCamp(page:Page,j:WellNative,id:'alpinist'|'bolo'){
  const s=await readCamp(page);
  const npc=s.people.find(e=>e.id===id);
  expect(npc,`No live ${id} on the Camp rest deck`).toBeDefined();
  await j.walk(npc!.x,.22);
  await j.stand(camp,npc!.f);
  expect(await readCamp(page)).toMatchObject({room:camp,grounded:true,playerState:'normal',speech:null,teahouse:null});
  await j.drive([U],1);
  await j.drive([],17);
  // NPC.openLazy imports DialogModal and the cast asynchronously, especially
  // after Continue in a new document. Simulation ticks are not a network wait.
  // Observe the one real Up interaction; no retry or synthetic modal.
  await page.waitForFunction(speaker=>{
    const p=(window as unknown as W).__game.scene as Play;
    return (p.modal as null|{script?:{who:string}[]})?.script?.[0]?.who===speaker;
  },id,{timeout:10_000});
  const opened=await readCamp(page);
  expect(opened.speech?.[0]?.who).toBe(id);
  return opened;
}

export async function finishCampConversation(page:Page,j:WellNative){
  for(let i=0;i<10;i++){
    const s=await readCamp(page);
    if(!s.speech)return s;
    await j.drive(['Enter'],1);
    await j.drive([],17);
  }
  throw new Error('Camp conversation did not close after its real final line');
}

/** Floor sequence calibrated against the authored Camp, not the archived Classic room. */
export async function toCampRestDeck(j:WellNative){
  await j.walk(15.5,.22);
  for(const f of [45,42,40,38])await straightUp(j,camp,f);
  await j.walk(18.5,.22);
  return j.stand(camp,38);
}

export async function toCampSeal(j:WellNative){
  await j.stand(camp,48);
  await j.walk(15.5,.21);
  await straightUp(j,camp,45);
  await j.walk(1.5,.18);
  return j.stand(camp,45);
}

export async function strikeCampSeal(j:WellNative){
  await j.drive(['KeyX'],1);
  await j.drive([],32);
}

export async function campToChasmGate(page:Page,j:WellNative){
  await toCampRestDeck(j);
  for(const [x,f] of [[25.5,35],[28.5,32],[31.5,29],[37.5,28]] as const)await hopToward(page,j,camp,x,f);
  await j.walk(48.5,.22);
  await hopToward(page,j,camp,53.5,28);
}

export async function campToPeakGate(j:WellNative){
  await toCampRestDeck(j);
  await j.walk(14.5,.19);
  for(const f of [35,32,29,26,23,20,17,14,11,8,5])await straightUp(j,camp,f);
}

/** Measured existing lower Chasm connection, no Hook input just to navigate the safe return. */
export async function turnBackThroughChasm(page:Page,j:WellNative){
  await j.walk(52.5,.22);
  await j.stand(chasm,28);
  await j.walk(62.5,.22);
  await j.stand(chasm,31);
  await j.walk(57.5,.22);
  // The actual westward return has a little two-tile catch at f29,
  // not a requirement to clear both steps in one jump.
  await hopToward(page,j,chasm,53.5,29);
  await hopToward(page,j,chasm,51.5,28);
  await j.through([L],camp,370);
  await j.drive([],30);
  return j.stand(camp,28);
}

/** Negative-only reachable-side aperture plinth samples, outside the gated passage and anchored on actual floor.
 * Positive routes and rewards must never use this bounded setup.
 */
export async function campExteriorDenial(page:Page,room:typeof chasm|typeof peak){
  await page.evaluate(({room,x,f})=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.loadRoom(room,{x:x*16-p.player.body.w/2,y:f*16-p.player.body.h});
  },{room,x:room===chasm?4.5:44.5,f:room===chasm?28:31});
}

export async function descendGlacierToActualWolf(j:WellNative){
  await j.walk(14.5,.19);
  for(const f of [5,8,11])await stepDown(j,glacier,f);
  const legs=[
    [18.5,[14,17,19,22,25]],[20.5,[28]],[22.5,[31]],[23.5,[34]],[24.5,[37]],[33.5,[39,43,46]],
  ] as const;
  for(const [x,floors] of legs){
    await j.walk(x,.21);
    for(const f of floors)await stepDown(j,glacier,f);
  }
  return j.stand(glacier,46);
}

export async function waitForNormalWolfDeath(page:Page,j:WellNative){
  // Intentionally stop dodging this already verified optional threat. Do not set
  // hp, call die/damage, or manufacture invulnerability windows between bites.
  for(let round=0;round<120;round++){
    const s=await readCamp(page);
    if(s.room===camp&&s.deaths===1)return s;
    if(s.deaths>0){await j.drive([],30);continue;}
    if(!s.wolf)throw new Error('No real wolf on the reachable dry Glacier bank');
    if(s.invuln>14){await j.drive([],22);continue;}
    const dx=s.wolf.x-s.x;
    if(Math.abs(dx)>.52)await j.drive([dx>0?R:L],Math.min(22,Math.floor(Math.abs(dx)*5)+4));
    await j.drive([],34);
  }
  throw new Error('Native optional wolf did not naturally respawn at Camp: '+JSON.stringify(await readCamp(page)));
}

/** Entire external attack approach from the old independent Glacier ↔ Ledge lower face. */
export async function fromGlacierToExteriorSeal(page:Page,j:WellNative){
  await intoLedge(j);
  await j.walk(76.5,.24);
  for(const [x,f] of [[71.5,27],[68.5,24],[72.5,21],[75.5,18],[80.5,15],[80.5,13],[81.5,11]] as const)
    await hopToward(page,j,ledge,x,f);
}

export async function chooseCampTravel(page:Page,j:WellNative,destination:string){
  const tea=await readCamp(page);
  const index=tea.teaItems.indexOf('В путь');
  expect(index).toBeGreaterThanOrEqual(0);
  await j.drive([],13);
  for(let i=0;i<index;i++){await j.drive([D],1);await j.drive([],2);}
  await j.drive(['Enter'],1);
  await j.drive([],13);
  const route=await readCamp(page);
  expect(route.travelStops).toContain(camp);
  expect(route.travelStops).toContain(destination);
  expect(route.travelStops[route.selection!]).toBe(camp);
  const delta=route.travelStops.indexOf(destination)-route.selection!;
  for(let i=0;i<Math.abs(delta);i++){
    await j.drive([delta<0?U:D],1);
    await j.drive([],2);
  }
  expect((await readCamp(page)).selection).toBe(route.travelStops.indexOf(destination));
}
