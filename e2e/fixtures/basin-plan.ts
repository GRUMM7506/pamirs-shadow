/** Stage 100 native checks, sharing real Wreck→Gallery input from 098/099. */
import { expect, type Page,type TestInfo } from '@playwright/test';
import { MOVE,TILE } from '../../src/config';
import { BIT } from '../../src/engine/input';
import { T } from '../../src/engine/tilemap';
import type { Game } from '../../src/game/game';
import type { Play } from '../../src/game/play';
import type { SaveData } from '../../src/game/save';
import { caissonNative,latch,type CaissonNative } from './caisson-native';
import { enterGallery,spillway,spillwayLatch,spillwayRoute,startCaissons } from './spillway-plan';
import { auditTouches,FannTouch,liveFrames,type FannWindow } from '../fann-input';
export const basin='l_pier_settling_basin';
export const book='qi:flood_record',delivered='q:flood_record',restored='lake_names_restored';
export const five=['serpent','dev','nahang','bronze','dark'];
export const six=[...five,'leopard'];
const D='ArrowDown',U='ArrowUp';
type W=Window & {__game:Game};
type Leg=(j:CaissonNative)=>Promise<unknown>;
type Point=readonly [x:number,y:number];

export interface BasinProofPlan {
  galleryAirToMouth:Leg;
  basinEntryToAir:Leg;
  basinAirToMouth:Leg;
  galleryMouthToServiceAir:Leg;
  galleryServiceToEastAir:Leg;
  entryAirToBookGrille:Leg;
  /** Must move toward the real shelf, rather than invoke FloodRecord. */
  crossBookLane:Leg;
  bookShelfToEntryAir:Leg;
  deepestAirToTowerFace:Leg;
  towerFaceToAir:Leg;
  /** A real runtime collision query at the intended future face. */
  towerMouth:Point;
  bookGrilleX:number;
}

export function basinRead(page:Page){
  return page.evaluate(({tile,book,caisson,spillway})=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {room:p.def.id,x:p.player.cx/tile,y:p.player.cy/tile,air:p.player.air,wet:p.player.inWater,hp:p.hp,deaths:p.save.deaths,
      book:p.save.flags[book]??0,caisson:p.save.flags[caisson]??0,spillway:p.save.flags[spillway]??0,
      coins:p.save.coins,bosses:[...p.save.bosses],visited:[...p.save.visited]};
  },{tile:TILE,book,caisson:latch,spillway:spillwayLatch});
}

async function begin(page:Page,p:BasinProofPlan,save:Partial<SaveData>={}){
  const j=await caissonNative(page,'history',save);
  await startCaissons(j);
  expect(await enterGallery(j,spillwayRoute)).toMatchObject({room:spillway,air:MOVE.airMax,wet:false,hp:5,deaths:0});
  await p.galleryAirToMouth(j);
  return j;
}

async function enterBasin(j:CaissonNative,p:BasinProofPlan){
  const before=await j.state();
  expect(before).toMatchObject({room:spillway,wet:true,hp:5,deaths:0});
  expect(before.air).toBeGreaterThan(0);
  const entered=await j.through([D],basin);
  expect(entered).toMatchObject({hp:5,deaths:0});
  expect(entered.air).toBeLessThan(MOVE.airMax);
  await p.basinEntryToAir(j);
  expect(await j.pocket('Dry air in the Basin before any grille')).toMatchObject({room:basin,air:MOVE.airMax,wet:false,hp:5});
}

export async function basinUngated(page:Page,p:BasinProofPlan,info:TestInfo){
  const j=await begin(page,p);
  await enterBasin(j,p);
  const clear={book:0,caisson:0,spillway:0,hp:5,deaths:0};
  expect(await basinRead(page)).toMatchObject({...clear,room:basin});
  await j.capture(info,'basin-first-safety-air-without-latches');
  await p.basinAirToMouth(j);
  expect(await j.through([U],spillway)).toMatchObject({hp:5,deaths:0});
  await p.galleryMouthToServiceAir(j);
  expect(await j.pocket('Dry Gallery service air after returning through d153')).toMatchObject({room:spillway,air:MOVE.airMax,hp:5});
  await j.capture(info,'gallery-return-service-bell');
  await p.galleryServiceToEastAir(j);
  expect(await j.pocket('New service bell still returns to the old Gallery entrance')).toMatchObject({room:spillway,air:MOVE.airMax,hp:5});
  expect(await basinRead(page)).toMatchObject({...clear,room:spillway});
  await j.capture(info,'gallery-safety-air-after-basin-return');
}

export async function basinGate(page:Page,p:BasinProofPlan,mode:'none'|'caisson'|'spillway'|'both',info:TestInfo){
  if(mode==='none')await auditTouches(page);
  const c=Number(mode==='caisson'||mode==='both'),s=Number(mode==='spillway'||mode==='both');
  const j=await begin(page,p,{bosses:five,flags:{[latch]:c,[spillwayLatch]:s}});
  await enterBasin(j,p);
  await p.entryAirToBookGrille(j);
  expect(await basinRead(page)).toMatchObject({room:basin,book:0,caisson:c,spillway:s,hp:5,deaths:0});
  await p.crossBookLane(j); // same keys in all four conditions; no assertion of successful movement in blocked variants.
  const seen=await basinRead(page);
  expect(seen).toMatchObject({room:basin,book:Number(mode==='both'),caisson:c,spillway:s,hp:5,deaths:0,coins:41});
  if(mode!=='both')expect(seen.x,'closed grille physically stops the swimmer').toBeLessThan(p.bookGrilleX);
  else expect(seen.x,'body crossed the open book grille').toBeGreaterThan(p.bookGrilleX+1);
  expect(seen.bosses).toEqual(five);
  const saved=await j.save();
  expect(saved.flags[book]??0).toBe(Number(mode==='both'));
  // The gate is not a new quest prerequisite or a shortcut to the fortress.
  expect(saved.flags[delivered]??0).toBe(0);
  expect(saved.flags[restored]??0).toBe(0);
  expect(seen.visited).not.toContain('h_tower');
  if(mode==='none'){
    const touch=new FannTouch(page,await page.context().newCDPSession(page));
    const from=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await touch.stick(40,0);
    await touch.mask(BIT.right);
    await j.runLive();
    await liveFrames(page,10);
    await touch.release();
    expect(await basinRead(page)).toMatchObject({room:basin,book:0,hp:5,deaths:0});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({keyboard:from,synthetic:0,maxActive:1});
  }
  await j.capture(info,'basin-book-'+mode);
  if(mode==='both'){
    await p.bookShelfToEntryAir(j);
    expect(await j.pocket('Return from the book shelf to original amber air')).toMatchObject({room:basin,hp:5,air:MOVE.airMax});
    await p.basinAirToMouth(j);
    expect(await j.through([U],spillway)).toMatchObject({hp:5,deaths:0});
    await p.galleryMouthToServiceAir(j);
    expect(await j.pocket('Return from book to Gallery service air')).toMatchObject({room:spillway,hp:5,air:MOVE.airMax});
    expect(await basinRead(page)).toMatchObject({book:1,hp:5,deaths:0});
    await j.capture(info,'basin-physical-book-return-to-gallery');
    expect(j.minAir()).toBeGreaterThan(0);
    console.log(`Basin physical book and reverse route: minimum air ${j.minAir()}/600, no lost HP.`);
  }
  return saved;
}

export async function basinTowerClosed(page:Page,p:BasinProofPlan,info:TestInfo){
  const j=await begin(page,p,{bosses:six,flags:{[latch]:1,[spillwayLatch]:1}});
  await enterBasin(j,p);
  await p.deepestAirToTowerFace(j);
  const face=await page.evaluate(([x,y])=>((window as unknown as W).__game.scene as Play).map.get(x,y),p.towerMouth);
  expect(face).toBe(T.SOLID);
  await j.drive([D],16);
  await j.drive([D,'KeyC'],1);
  await j.drive([D],8);
  expect(await basinRead(page)).toMatchObject({room:basin,hp:5,deaths:0});
  expect((await basinRead(page)).visited).not.toContain('h_tower');
  await j.capture(info,'basin-tower-face-stone-with-all-six');
  await p.towerFaceToAir(j);
  expect(await j.pocket('Return to air without entering the Tower')).toMatchObject({room:basin,air:MOVE.airMax,hp:5,deaths:0});
}

export async function basinTouch(page:Page,p:BasinProofPlan,info:TestInfo){
  await auditTouches(page);
  const j=await begin(page,p);
  const lastKeyboard=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
  const touch=new FannTouch(page,await page.context().newCDPSession(page));
  await touch.stick(0,40);
  await touch.mask(BIT.down);
  await j.runLive();
  await expect.poll(async()=>(await j.state()).room,{timeout:15000}).toBe(basin);
  await touch.release();
  expect(await basinRead(page)).toMatchObject({room:basin,hp:5,deaths:0,caisson:0,spillway:0});
  await j.capture(info,'basin-one-thumb-arrival');
  await touch.stick(0,-40);
  await touch.mask(BIT.up);
  await expect.poll(async()=>(await j.state()).room,{timeout:15000}).toBe(spillway);
  await touch.release();
  expect(await basinRead(page)).toMatchObject({room:spillway,hp:5,deaths:0,caisson:0,spillway:0});
  const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  expect(audit).toMatchObject({keyboard:lastKeyboard,synthetic:0,maxActive:1});
  expect(audit.trusted.pointermove).toBeGreaterThanOrEqual(2);
}
