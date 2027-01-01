import { quietPassages } from './quiet-passages';
import {expect,test,type Page} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {beach,spy,net,album,inventory,safe,f,spyBoot,readSpy,beachUpper,beachLower,beachApron,throughSpy,throughBeach,spyModal,backToOldBrace} from './fixtures/spy-native';
import {D,L,R,U} from './fixtures/well-native';
import {hopToward} from './fixtures/road-native';
import {stepDown,straightUp} from './fixtures/measure-native';
quietPassages();

test.use({serviceWorkers:'block'});
// The full Beach approach includes existing platforming; allow headroom for a shared VM.
test.setTimeout(350000);

test('Глазок: настоящее d502/d503 с опущенной сетью, сухая стыковка и прежние квитанции',async({page},info)=>{
  const j=await spyBoot(page);await j.boot();
  const old=await j.save(),oldFlags=(await readSpy(page)).flags;
  await beachUpper(j);await beachLower(j);await beachApron(j);
  const shore=await readSpy(page,true);
  expect(shore.visits).not.toContain(spy);
  expect(shore.gates).toHaveLength(1);
  expect(shore.gates[0].closed).toBe(false);
  expect(shore.mouth).toEqual(Array(5).fill(T.EMPTY));
  await j.capture(info,'147-beach-apron-before-entering-spy');

  await throughSpy(j);
  const shutter=await readSpy(page);
  expect(shutter.gates).toHaveLength(1);
  expect(shutter.gates[0].closed).toBe(false);
  expect(shutter.visits).toContain(spy);
  expect(shutter).toMatchObject({rearStone:true,rimStone:true,mouth:Array(5).fill(T.EMPTY)});
  await j.walk(52.5,.26);
  expect(await readSpy(page,true)).toMatchObject(f(spy,11));
  await j.capture(info,'147-spy-arrival-dry-landing-and-traverse');
  await throughBeach(j);
  const back=await readSpy(page,true);
  expect(back).toMatchObject({...inventory,album:0,net:1,flags:oldFlags,checkpoint:old.saveId});
  await j.capture(info,'147-native-d503-back-to-beach');
  await backToOldBrace(j);
  await j.capture(info,'147-old-safety-brace-after-return');
});

const blockedCases=[
  [beach,155.5,79,L,151.3125],
  [spy,54.5,11,R,58.6875],
] as const;

async function incompatibleSide(page:Page,room:string,x:number,feet:number){
  // A closed face is ordinarily unreachable on a valid Continue from the other side.
  // This negative-only fixture places a stopped player on the near landing. No
  // gates, conditions, velocity or exit handling are changed after Continue.
  await page.evaluate(({room,x,feet})=>{
    const p=(window as unknown as Window&{__game:Game}).__game.scene as Play;
    p.loadRoom(room,{x:x*16-p.player.body.w/2,y:feet*16-p.player.body.h});
  },{room,x,feet});
}

test('Глазок: без сети обе настоящие решётки блокируют тело и соседний вид',async({page},info)=>{
  const j=await spyBoot(page,{room:spy,saveId:spy,visited:['l_cave','r_sogd_names','l_crown',beach,spy],flags:{[net]:-1,[album]:1}});
  await j.boot();
  const recovered=await readSpy(page);
  expect(recovered.room).not.toBe(spy);
  const raw=await j.save();
  for(const [room,x,feet,direction,boundary] of blockedCases){
    await incompatibleSide(page,room,x,feet);
    await j.drive([],19);
    const before=await readSpy(page,true);
    expect(before).toMatchObject({room,...safe,net:-1,album:1});
    expect(before.gates).toHaveLength(1);
    expect(before.gates[0].closed).toBe(true);
    await j.drive([direction],90);
    await j.drive([],11);
    const at=await readSpy(page,true);
    expect(at).toMatchObject({room,...safe,net:-1,album:1});
    expect(at.gates[0].closed).toBe(true);
    if(direction===L){
      expect(at.x).toBeLessThan(before.x);
      expect(at.x).toBeCloseTo(boundary,3);
      expect(at.preview).not.toBe(spy);
    }else{
      expect(at.x).toBeGreaterThan(before.x);
      expect(at.x).toBeCloseTo(boundary,3);
      expect(at.preview).not.toBe(beach);
    }
    await j.capture(info,'147-net-absent-actually-blocked-'+room);
  }
  expect(await j.save()).toEqual(raw);
});

async function approachLens(j:Awaited<ReturnType<typeof spyBoot>>,miss=false){
  await j.walk(43.4,.24);await j.stand(spy,13);
  await hopToward(j.page,j,spy,39.6,12);
  await j.walk(38.5,.23);await j.stand(spy,12);
  if(miss){
    // Intentionally leave the one-way bridge; this is the low recovery
    // equivalent of a mistimed jump, not a teleport or a post-load fixture.
    await stepDown(j,spy,15);
    await straightUp(j,spy,12);
  }
  await j.walk(17.5,.23);await j.stand(spy,13);
}
async function fromLens(j:Awaited<ReturnType<typeof spyBoot>>){
  await j.walk(28.4,.24);
  await hopToward(j.page,j,spy,31.5,12);
  await j.walk(46.8,.23);await j.stand(spy,13);
  await hopToward(j.page,j,spy,50.2,11);
}

test('Глазок: промах сухой, отмена закрывает линзу, неподходящий ракурс не пишет альбом',async({page},info)=>{
  const j=await spyBoot(page);await j.boot();
  await beachUpper(j);await beachLower(j);await beachApron(j);await throughSpy(j);
  const old=await j.save();
  await approachLens(j,true);
  await j.drive([],7);await j.drive([U],1);
  const modal=await spyModal(page);
  expect(modal).not.toBeNull();
  expect(await readSpy(page)).toMatchObject({...f(spy,13),modal:true,album:0});
  await j.capture(info,'147-lens-fresh-offset-white-boat-and-central-scratch');
  await j.drive([],13);
  await j.drive([U],1);
  expect(await readSpy(page)).toMatchObject({modal:true,album:0});
  await j.drive([L],12);await j.drive([],13);await j.drive([U],1);
  expect(await readSpy(page)).toMatchObject({modal:true,album:0});
  await j.drive([D],4);await j.drive([],5);
  expect(await readSpy(page)).toMatchObject({...f(spy,13),modal:false,album:0});
  await fromLens(j);await throughBeach(j);
  expect(await j.save()).toEqual(old);
});

test('Глазок: прежний отметившийся слот стоит на сухой опоре, голый адрес не открывает комнату',async({page})=>{
  const j=await spyBoot(page,{room:spy,saveId:spy});
  await j.boot();
  expect(await readSpy(page)).toMatchObject({...f(beach,45),album:0,net:1});
  const before=await j.save();
  await j.drive([],90);
  expect(await j.save()).toEqual(before);
});

test('Глазок: подтверждённый старый визит загружается сухим, не собранный альбом не выдаётся',async({page})=>{
  const j=await spyBoot(page,{room:spy,saveId:spy,visited:['l_crown',beach,spy]});
  await j.boot();
  const resumed=await readSpy(page,true);
  expect(resumed).toMatchObject({...f(spy,11),album:0,net:1});
  expect(resumed.x).toBeCloseTo(54.5,1);
  expect(resumed).toMatchObject(inventory);
  await j.walk(52.5,.24);
  await throughBeach(j);
  expect(await readSpy(page)).toMatchObject({album:0,net:1});
});

test('Глазок: живой поворот, раннее подтверждение не срабатывает, новый Up пишет два вида один раз',async({page},info)=>{
  const j=await spyBoot(page,{room:spy,saveId:spy,visited:['l_crown',beach,spy]});
  await j.boot();
  await approachLens(j);
  // Continue projects canonical legacy boss IDs into live flags before any save.
  const old=await j.save(),oldFlags=(await readSpy(page)).flags;
  await j.drive([U],1);await j.drive([],6);
  const offset=Number((await spyModal(page))?.offset);
  expect(offset).toBeGreaterThan(20);
  await j.drive([R],Math.round(offset/1.15));
  const aimed=await spyModal(page);
  expect(Math.abs(Number(aimed?.offset))).toBeLessThanOrEqual(3);
  expect(aimed?.settled).toBe(0);
  await j.drive([U],1);
  expect(await readSpy(page)).toMatchObject({modal:true,album:0});
  expect(Number((await spyModal(page))?.miss)).toBeGreaterThan(0);
  await j.drive([],14);
  expect(await spyModal(page)).toMatchObject({settled:10});
  expect((await j.save()).flags[album]??0).toBe(0);
  await j.capture(info,'147-matched-scratch-and-white-boat-before-commit');
  await j.drive([U],1);await j.drive([],6);
  expect(await readSpy(page)).toMatchObject({...f(spy,13),modal:true,album:1,...inventory});
  const awarded=await j.save();
  expect(awarded.flags).toEqual({...oldFlags,[album]:1});
  expect(awarded).toMatchObject({room:old.room,saveId:old.saveId,coins:old.coins,collected:old.collected,
    abilities:old.abilities,heartShards:old.heartShards});
  await j.capture(info,'147-native-two-views-from-one-house');
  await j.drive([D],1);await j.drive([],9);
  expect(await readSpy(page)).toMatchObject({modal:false,album:1});
  await fromLens(j);await throughBeach(j);
  await j.boot();await approachLens(j);
  await j.drive([U],1);await j.drive([],9);
  expect(await readSpy(page)).toMatchObject({...f(spy,13),modal:true,album:1,...inventory});
  expect((await spyModal(page))?.offset).toBeUndefined();
  expect(await j.save()).toEqual(awarded);
  await j.capture(info,'147-revisited-existing-album-without-second-write');
});

test.describe('Глазок на сенсорном экране',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('реальный джойстик: Up, поворот, пауза, новый Up без клавиатуры',async({page,context},info)=>{
    await auditTouches(page);
    const j=await spyBoot(page,{room:spy,saveId:spy,visited:['l_crown',beach,spy]});
    await j.boot();await approachLens(j);
    const touch=new FannTouch(page,await context.newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    await touch.stick(0,-43);await touch.mask(BIT.up);
    await j.drive([],1);await touch.release(false,n=>j.drive([],n));await j.drive([],6);
    expect(await readSpy(page)).toMatchObject({modal:true,album:0});
    const offset=Number((await spyModal(page))?.offset);
    expect(offset).toBeGreaterThan(20);
    await touch.stick(43,0);await touch.mask(BIT.right);
    await j.drive([],Math.round(offset/1.15));
    expect(Math.abs(Number((await spyModal(page))?.offset))).toBeLessThanOrEqual(3);
    await touch.release(false,n=>j.drive([],n));
    await j.drive([],14);
    expect(await spyModal(page)).toMatchObject({settled:10});
    await touch.stick(0,-43);await touch.mask(BIT.up);
    await j.drive([],1);await touch.release(false,n=>j.drive([],n));
    expect(await readSpy(page)).toMatchObject({...f(spy,13),modal:true,album:1,...inventory});
    const after=await audit();
    expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
    expect((after.trusted.pointerdown??0)-(before.trusted.pointerdown??0)).toBeGreaterThan(1);
    await j.capture(info,'147-trusted-touch-album-by-released-aim');
  });
});
