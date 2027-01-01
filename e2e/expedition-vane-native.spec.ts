import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {FannTouch,type FannWindow} from './fann-input';
import {RIBS,OLD_VISITS} from './fixtures/brake-native';
import {at,BEACON,readFlume,rewardState,verifyBlocked,walkUntil} from './fixtures/flume-native';
import {D,J,L,R,U,acceptedTouch,auditTouches} from './fixtures/well-native';
import {stepDown} from './fixtures/measure-native';
import {hopToward} from './fixtures/road-native';
import {LOW,MARK,SHELTER,VANE,VANE_GATE,bootVane,ribsToVane,vaneProof,vaneToWeight,vaneToRoof,vaneToRibs,seekVanePhase,vaneHeld} from './fixtures/vane-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(330_000);

test('Флюгер: настоящий спуск с Рёбер, сухой возврат без груза и старый ход под Навес',async({page},info)=>{
  const j=await bootVane(page);await j.boot();
  const before=await j.save();
  await ribsToVane(j);
  expect(await readFlume(page,true)).toMatchObject(at(VANE,3));
  expect(await vaneProof(page)).toMatchObject({lowMouth:true,knownLow:false,stamp:0,carrying:false,sheltered:false,knownVane:true});
  await j.capture(info,'150-actual-d528-vane-receiving-tread');
  await vaneToWeight(j);
  const stage=await readFlume(page,true);
  expect(stage).toMatchObject(at(VANE,20));
  expect(stage.preview).not.toBe(LOW);expect(stage.lookahead?.room).not.toBe(LOW);
  await j.capture(info,'150-supported-quiet-weight-deck-before-work');
  const back=await vaneToRibs(j);
  expect(back).toMatchObject(at(RIBS,14));
  await j.capture(info,'150-actual-d529-ribs-receiving-ledge');
  await hopToward(page,j,RIBS,138.5,11);
  await j.through([R],SHELTER,160);await j.drive([],20);await j.stand(SHELTER,28);
  expect(rewardState(await j.save())).toEqual(rewardState(before));
  expect((await j.save()).flags[MARK]??0).toBe(0);
});

for(const missing of ['swim',BEACON] as const){
  test('Флюгер: '+missing+' по-настоящему удерживает оба затвора d528/d529',async({page},info)=>{
    const j=await bootVane(page,RIBS,{abilities:missing==='swim'?['dash','double','wall']:['swim','dash','double','wall'],
      flags:{[BEACON]:missing===BEACON?-1:1,[MARK]:1}});
    await j.boot();
    await verifyBlocked(j,{room:RIBS,x:134.5,feet:14,input:[D,J],side:'down',gate:[133,16,4,1],other:VANE});
    expect((await readFlume(page)).gates).toContainEqual({x:133,y:16,w:4,h:1,flag:VANE_GATE,closed:true});
    await j.capture(info,'150-ribs-actual-closed-hatch-'+missing);
    await verifyBlocked(j,{room:VANE,x:14.5,feet:3,input:[J],side:'up',gate:[13,0,4,1],other:RIBS});
    expect((await readFlume(page)).gates).toContainEqual({x:13,y:0,w:4,h:1,flag:VANE_GATE,closed:true});
    await j.capture(info,'150-vane-actual-closed-roof-'+missing);
  });
}

test('Флюгер: старый адрес и даже честная отметка груза не заменяют посещение',async({page})=>{
  const stale=await bootVane(page,VANE,{visited:[...OLD_VISITS],flags:{[MARK]:1}});
  await stale.boot();
  expect(await readFlume(page,true)).toMatchObject(at(RIBS,28));
  expect(await vaneProof(page)).toMatchObject({knownVane:false,stamp:1});
});

test('Флюгер: известный обратный путь даёт сухой Continue, нижний ход не виден со старого настила',async({page},info)=>{
  const known=await bootVane(page,VANE,{abilities:['swim'],visited:[...OLD_VISITS,VANE]});
  await known.boot();
  const fresh=await readFlume(page,true);
  expect(fresh).toMatchObject({...at(VANE,20),abilities:['swim']});
  expect(fresh.x).toBeCloseTo(19.5,1);
  expect(await vaneProof(page)).toMatchObject({lowMouth:true,knownLow:false,stamp:0,sheltered:false,knownVane:true});
  expect(fresh.preview).not.toBe(LOW);expect(fresh.lookahead?.room).not.toBe(LOW);
  const recorded=await known.save();
  await known.drive([],190);
  expect(await known.save()).toEqual(recorded);
  await known.capture(info,'150-known-continue-on-dry-windward-deck');
});

test('Флюгер: предупреждение и порыв возвращают груз, верная попытка поднимает мост один раз',async({page},info)=>{
  const j=await bootVane(page,VANE,{abilities:['swim'],visited:[...OLD_VISITS,VANE]});await j.boot();
  const before=await j.save(),liveFlags=(await readFlume(page)).flags;
  await j.walk(22.5,.25);await j.stand(VANE,20);
  // An airborne Up is not a pickup, even directly over the real mount.
  await j.drive([J,U],1);await j.drive([],49);
  expect(await vaneProof(page)).toMatchObject({carrying:false,stamp:0});
  await seekVanePhase(j,94);
  await j.capture(info,'150-native-pennant-warning-before-the-gust');
  await seekVanePhase(j,91);
  await j.drive([U],1);
  expect(await vaneProof(page)).toMatchObject({carrying:true,stamp:0,sheltered:false,hp:5});
  const lip=await vaneHeld(j,[R],26.15,48);
  expect(lip.phase).toBeGreaterThanOrEqual(94);expect(lip.phase).toBeLessThan(126);
  expect(lip.x).toBeGreaterThanOrEqual(26.15);
  const late=await vaneHeld(j,[R,J],0,36,true);
  expect(late).toMatchObject({carrying:false,hp:5});
  expect(late.phase).toBeGreaterThanOrEqual(126);expect(late.phase).toBeLessThan(152);
  expect(late.pull).toBeLessThan(-2);
  await j.capture(info,'150-crosswind-actually-fires-and-retracts-tether');
  await j.drive([],50);
  expect(await vaneProof(page)).toMatchObject({carrying:false,stamp:0,sheltered:false,hp:5});
  await j.capture(info,'150-late-side-wave-has-returned-the-carried-weight');
  expect(await j.save()).toEqual(before);
  // The catch or the near lip remains part of the native replay; no position reset.
  const missed=await vaneProof(page);
  if(missed.feet===23&&missed.x>=29)await stepDown(j,VANE,26);
  if((await vaneProof(page)).feet===26)await hopToward(page,j,VANE,27.5,23);
  if((await vaneProof(page)).feet===23)await hopToward(page,j,VANE,24.5,20);
  await j.walk(22.5,.25);await j.stand(VANE,20);
  await seekVanePhase(j,152);
  await j.drive([U],1);
  expect(await vaneProof(page)).toMatchObject({carrying:true,stamp:0,sheltered:false});
  expect((await vaneHeld(j,[R],26.15,48)).x).toBeGreaterThanOrEqual(26.15);
  const timely=await vaneHeld(j,[R,J],35,85);
  expect(timely.x,JSON.stringify(timely)).toBeGreaterThanOrEqual(35);
  await j.drive([],9);
  expect(await vaneProof(page)).toMatchObject({carrying:true,stamp:0,sheltered:false,hp:5,ground:true,feet:22});
  await j.drive([U],1);
  expect(await vaneProof(page)).toMatchObject({carrying:false,stamp:1,sheltered:true,hp:5});
  const saved=await j.save();
  // Continue normalizes archived boss history in memory; only this receipt may change the live flags.
  expect((await readFlume(page)).flags).toEqual({...liveFlags,[MARK]:1});
  expect(saved.flags).toEqual({...liveFlags,[MARK]:1});
  expect(rewardState(saved)).toEqual(rewardState(before));
  await j.capture(info,'150-real-receiver-after-confirmed-weight-and-supported-bridge');
  await j.drive([],3);await j.drive([U],1);
  expect(await j.save()).toEqual(saved);
  await walkUntil(j,L,29.6,65);await j.drive([],9);
  const aboard=await vaneProof(page);
  expect(aboard).toMatchObject({hp:5,feet:22,ground:true,sheltered:true});
  expect(aboard.x).toBeGreaterThan(27);expect(aboard.x).toBeLessThan(30);
  await j.capture(info,'150-hero-foot-on-rooted-live-grate-after-shelter');
  await j.boot();
  expect(await vaneProof(page)).toMatchObject({stamp:1,sheltered:true,carrying:false,hp:5,lowMouth:true});
  expect(await j.save()).toEqual(saved);
});

test('Флюгер: недолёт на сухую страховку возвращает груз и оставляет обычный выход',async({page},info)=>{
  const j=await bootVane(page,VANE,{abilities:['swim'],visited:[...OLD_VISITS,VANE]});await j.boot();
  const before=await j.save();
  await j.walk(22.5,.25);await seekVanePhase(j,152);await j.drive([U],1);
  expect(await vaneProof(page)).toMatchObject({carrying:true,stamp:0});
  await j.drive([R,J],4); // release too soon, deliberately undershooting the far deck
  await walkUntil(j,R,27.35,60);await j.drive([],24);
  if((await vaneProof(page)).feet===23)await stepDown(j,VANE,26);
  await j.stand(VANE,26);
  expect(await vaneProof(page)).toMatchObject({carrying:false,stamp:0,hp:5,feet:26});
  expect((await readFlume(page)).toast).toBe('The weight slid back to the lower stop along its line.');
  await j.capture(info,'150-undershot-weight-returns-over-real-dry-catch');
  await hopToward(page,j,VANE,27.5,23);
  await hopToward(page,j,VANE,24.5,20);
  const back=await vaneToRibs(j);
  expect(back).toMatchObject(at(RIBS,14));
  expect(rewardState(await j.save())).toEqual(rewardState(before));
  expect((await j.save()).flags[MARK]??0).toBe(0);
});

test.describe('Сенсорный флюгер',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('один настоящий палец прыгает через крышу обратно к Рёбрам без груза',async({page},info)=>{
    await auditTouches(page);
    const j=await bootVane(page,VANE,{abilities:['swim'],visited:[...OLD_VISITS,VANE]});
    await j.boot();await vaneToRoof(j);
    await acceptedTouch(page,j,info,'150-trusted-thumb-real-d529-return','jump',async()=>{
      const s=await readFlume(page);return s.room===RIBS&&s.ground;
    });
    expect(await vaneProof(page)).toMatchObject({room:RIBS,stamp:0,hp:5,wet:false,kit:['swim']});
  });
  test('два настоящих касания переносят груз после порыва и подтверждают его на сухой полке',async({page},info)=>{
    await auditTouches(page);
    const j=await bootVane(page,VANE,{abilities:['swim'],visited:[...OLD_VISITS,VANE]});
    await j.boot();await j.walk(22.5,.25);
    const recorded=await j.save();
    const touch=new FannTouch(page,await page.context().newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const initial=await audit();
    const tick=(n:number)=>j.drive([],n);
    await seekVanePhase(j,152);
    await touch.stick(0,-43);await touch.mask(BIT.up);await tick(1);
    expect(await vaneProof(page)).toMatchObject({carrying:true,stamp:0});
    await touch.release(false,tick);
    await touch.stick(43,0);await touch.mask(BIT.right);
    expect((await vaneHeld(j,[],26.15,48)).x).toBeGreaterThanOrEqual(26.15);
    await touch.button('jump');await touch.mask(BIT.right|BIT.jump);
    const across=await vaneHeld(j,[],35,85);
    expect(across.x,JSON.stringify(across)).toBeGreaterThanOrEqual(35);
    await touch.release(false,tick);await tick(7);
    expect(await vaneProof(page)).toMatchObject({carrying:true,stamp:0,sheltered:false,hp:5,feet:22,ground:true});
    await touch.stick(0,-43);await touch.mask(BIT.up);await tick(1);
    await touch.release(false,tick);
    expect(await vaneProof(page)).toMatchObject({carrying:false,stamp:1,sheltered:true,hp:5,kit:['swim']});
    expect(rewardState(await j.save())).toEqual(rewardState(recorded));
    const end=await audit();
    expect(end.synthetic).toBe(0);expect(end.keyboard).toBe(initial.keyboard);expect(end.maxActive).toBe(2);
    expect(end.trusted.pointerdown).toBeGreaterThanOrEqual(4);
    await j.capture(info,'150-trusted-two-thumb-pulley-delivery');
  });
});
