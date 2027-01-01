import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {verifyBlocked} from './fixtures/flume-native';
import {
  BRONZE,KITCHEN,LINE,RAIL_LIT,SHUTTERS,TRACE,TRUE,VAULT,WITNESS,YARD,
  lineAt,lineBoot,lineEastToYard,lineInventory,lineRead,untilPhysical,
} from './fixtures/line-native';
import {J,L,R,U,V} from './fixtures/well-native';
import {
  LIFTED,REST,WORKSHOP,catchToVaultTread,earnEarlyWitness,enterVault,exhaustLight,leaveVault,lineEastToVaultMouth,
  lineVaultMouthToEast,quenchToWorkingBench,topAfterOpposedGrips,vaultAim,vaultBench,vaultLeftGrip,vaultOpposedGrip,
  vaultRead,vaultToCatch,vaultToRealQuench,yardApproachToLine,
} from './fixtures/vault-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(240_000);
const near={room:VAULT,feet:11,hp:5,deaths:0,air:600,wet:false,grounded:true};
const workshopGate={x:93,y:6,w:1,h:5};
const known=['l_cave',YARD,LINE,VAULT];

test('163 Vault: earn the real Threshold witness before Light, then cross Yard and Line and return without the optional puzzle',async({page},info)=>{
  // Historically legal east receiving checkpoint before the pedal/testimony:
  // previous Nahang completed; Dash, Pogo, Wall and Swim earned, shrine Light not yet.
  const kit=['dash','pogo','wall','swim'] as const;
  const j=await lineBoot(page,YARD,{bosses:['serpent','dev','nahang'],abilities:[...kit],
    flags:{[LIFTED]:0,[WITNESS]:0},visited:['l_cave',YARD]});
  await j.boot();
  const before=await lineAt(j,YARD,28);
  expect(before.abilities).toEqual([...kit]);
  expect(before.visits).not.toContain(LINE);
  expect(before.visits).not.toContain(VAULT);
  const witnessed=await earnEarlyWitness(j);
  expect(witnessed.flags).toEqual({...before.flags,[LIFTED]:1,[WITNESS]:1});
  await j.capture(info,'163-genuine-early-pedal-and-last-witness-line-no-Light');
  await yardApproachToLine(j);
  await lineEastToVaultMouth(j);
  const atDoor=await lineRead(page,[[0,6,1,5]],true);
  expect(atDoor.visits).not.toContain(VAULT);
  expect(atDoor.tiles).toEqual([Array(5).fill(T.EMPTY)]);
  await j.capture(info,'163-pre-Light-native-west-Line-connector-distinct-from-Rail');
  await enterVault(j);
  expect(await vaultRead(page,true)).toMatchObject({...near,opened:0,restFaceAllAir:true,grip:0});
  expect((await lineRead(page)).visits).toContain(VAULT);
  await j.capture(info,'163-real-first-early-workshop-vault-entry');
  await j.walk(95.5,.22);await lineAt(j,VAULT,11);
  await j.drive([L,J],45);await j.drive([],18);
  const locked=await vaultRead(page,true);
  expect(locked).toMatchObject({...near,opened:0});
  expect(locked.x).toBeCloseTo(94+5/16,1);
  expect(locked.gates).toContainEqual({...workshopGate,closed:true});
  await j.capture(info,'163-main-safe-bay-optional-workshop-stays-closed');
  await vaultToCatch(j);await catchToVaultTread(j);
  expect(await vaultRead(page)).toMatchObject({opened:0,grip:0});
  await leaveVault(j);
  await lineVaultMouthToEast(j);await lineEastToYard(j);
  const returned=await lineAt(j,YARD,11);
  expect(returned.visits).toEqual(expect.arrayContaining([YARD,LINE,VAULT]));
  expect(returned.visits).not.toContain(REST);
  expect(returned.flags).toEqual(witnessed.flags);
  expect(lineInventory(returned)).toEqual(lineInventory(before));
  await j.capture(info,'163-full-real-return-before-owning-Light-or-Double');
});

test('163 Vault: both native witness colliders deny all unrelated proof and do not preview the chamber',async({page},info)=>{
  const j=await lineBoot(page,LINE,{visited:['l_cave',YARD,LINE],abilities:['wall','dash','double','light'],bosses:['bronze','nahang'],
    flags:{[WITNESS]:-1,[SHUTTERS]:1,[RAIL_LIT]:1,[BRONZE]:1,[KITCHEN]:1,[TRACE]:1,[WORKSHOP]:1,[LIFTED]:1}});
  await j.boot();await lineAt(j,LINE,28);
  // Deliberate direct body fixtures are confined to these closed faces.
  // The positive scenarios use all physically connected normal inputs.
  await verifyBlocked(j,{room:LINE,x:4.6,feet:11,input:[L],side:'left',gate:[0,6,1,5],other:VAULT});
  expect((await lineRead(page)).visits).not.toContain(VAULT);
  await j.capture(info,'163-Line-west-native-shutter-ignores-unrelated-proof');
  await verifyBlocked(j,{room:VAULT,x:114.5,feet:11,input:[R],side:'right',gate:[119,6,1,5],other:LINE});
  const wall=await lineRead(page,[[13,33,4,1]],true);
  expect(wall.tiles).toEqual([Array(4).fill(T.EMPTY)]);
  expect(wall.gates).toContainEqual(expect.objectContaining({x:13,y:33,w:4,h:1,closed:true}));
  expect(wall.preview).not.toBe(REST);
  expect(wall.visits).not.toContain(REST);
  expect((await j.save()).flags[WITNESS]).toBe(-1);
});

test('163 Vault: known historical witness and already-open workshop restore safe room, no new writing or abilities',async({page},info)=>{
  const j=await lineBoot(page,VAULT,{visited:known,flags:{[WITNESS]:TRUE,[WORKSHOP]:TRUE}});
  await j.boot();await lineAt(j,VAULT,11);
  const before=await lineRead(page);
  expect(before.flags).toMatchObject({[WITNESS]:TRUE,[WORKSHOP]:TRUE});
  expect((await vaultRead(page)).gates).toContainEqual({...workshopGate,closed:false});
  await j.walk(vaultBench,.21);await lineAt(j,VAULT,11);
  await j.drive([U],1);await j.drive([],10);
  expect(await vaultRead(page)).toMatchObject({modal:true,words:expect.any(String)});
  await j.capture(info,'163-historical-local-result-read-only-supported-upper-bench');
  expect((await j.save()).flags).toMatchObject({[WITNESS]:TRUE,[WORKSHOP]:TRUE});
  expect((await lineRead(page)).writes).toBe(before.writes);
  await j.boot();await lineAt(j,VAULT,11);
  await leaveVault(j);
  await enterVault(j);
  await vaultToCatch(j);await catchToVaultTread(j);
  await leaveVault(j);
  expect((await lineRead(page)).abilities).toEqual([]);
});

test('163 Vault: stale archive address and local workshop flag never fabricate a visit or a witness',async({page})=>{
  const j=await lineBoot(page,VAULT,{saveId:'l_cave',visited:['l_cave'],flags:{[WITNESS]:0,[WORKSHOP]:1,[TRACE]:1}});
  await j.boot();
  const s=await lineRead(page);
  expect(s).toMatchObject({room:'l_cave',coins:63,hp:5,deaths:0,flags:{[WITNESS]:0,[WORKSHOP]:1}});
  expect(s.visits).not.toContain(VAULT);expect(s.visits).not.toContain(REST);
});

test('163 Vault: real opposite airborne contacts, grounded left beam, one durable gate and a working upper shelf',async({page},info)=>{
  const j=await lineBoot(page,VAULT,{visited:known,abilities:['wall','light'],flags:{[WITNESS]:1}});
  await j.boot();await lineAt(j,VAULT,11);
  const start=await lineRead(page);
  await vaultAim(j,-1);await j.drive([V],39);await j.drive([],4);
  expect(await vaultRead(page)).toMatchObject({grip:0,exposure:0,opened:0});
  await vaultToCatch(j);
  await j.walk(97.6,.23);await j.drive([L],34);
  expect(await vaultRead(page)).toMatchObject({room:VAULT,grounded:true,wallDir:0,grip:0});
  await catchToVaultTread(j);
  await vaultLeftGrip(j);
  await j.drive([L],4);
  expect(await vaultRead(page,true)).toMatchObject({grounded:false,wallDir:-1,grip:1,armed:false});
  await j.capture(info,'163-native-first-airborne-wall-grip-no-duplicate-while-held');
  await untilPhysical(j,[],VAULT,22);
  expect(await vaultRead(page)).toMatchObject({grip:0,armed:false,opened:0});
  await catchToVaultTread(j);
  await vaultLeftGrip(j);await vaultOpposedGrip(j);
  await j.capture(info,'163-second-distinct-wall-grip-native-target');
  await topAfterOpposedGrips(j);
  await vaultAim(j,1);await j.drive([V],41);await j.drive([],3);
  expect(await vaultRead(page)).toMatchObject({grip:3,exposure:0,opened:0,wrongNiche:true});
  await j.capture(info,'163-wrong-opaque-niche-never-opens-the-workshop');
  await vaultAim(j,-1);
  await j.drive([J,V],11);
  expect(await vaultRead(page)).toMatchObject({grounded:false,grip:3,opened:0,exposure:0});
  await untilPhysical(j,[],VAULT,11);
  await j.drive([V],12);
  const mid=await vaultRead(page);
  expect(mid).toMatchObject({lighting:true,grip:3,opened:0});
  expect(mid.exposure).toBeGreaterThan(0);expect(mid.exposure).toBeLessThan(24);
  await j.drive([],4);
  expect(await vaultRead(page)).toMatchObject({exposure:0,opened:0});
  await j.drive([V],29);await j.drive([],25);
  const result=await vaultRead(page,true);
  expect(result).toMatchObject({...near,opened:1});
  expect(result.gates).toContainEqual({...workshopGate,closed:false});
  const learned=await lineRead(page);
  expect(learned.writes).toBe(start.writes+1);
  expect(learned.flags).toEqual({...start.flags,[WORKSHOP]:1});
  expect(lineInventory(learned)).toEqual(lineInventory(start));
  await j.capture(info,'163-left-beam-opens-the-actual-local-upper-collider-once');
  await j.walk(vaultBench,.23);await lineAt(j,VAULT,11);
  await j.drive([U],1);await j.drive([],14);
  expect(await vaultRead(page)).toMatchObject({modal:true,words:expect.any(String)});
  await j.capture(info,'163-earned-workbench-native-optional-reading-no-payout');
  expect((await vaultRead(page)).words).toMatch(/wedge.*shim under the foot of the arch/iu);
  for(let i=0;i<8&&(await vaultRead(page)).modal;i++){
    await j.drive(['Enter'],1);await j.drive([],14);
  }
  expect(await vaultRead(page)).toMatchObject({modal:false});
  expect((await vaultRead(page)).note?.show).toBe(0);
  await vaultToRealQuench(j);
  const quench=await vaultRead(page,true);
  expect(quench).toMatchObject({room:VAULT,feet:31,opened:1,restFaceAllAir:true,hp:5,deaths:0,note:{
    text:'The tongs nicked the rim. After quenching, the water drained into a groove away from the walkway.',
  }});
  expect(quench.note!.show).toBeGreaterThan(.85);
  await j.capture(info,'163-grounded-quench-bed-actual-visible-local-note');
  await quenchToWorkingBench(j);
  await leaveVault(j);
  expect((await lineRead(page)).writes).toBe(learned.writes);
  expect((await lineRead(page)).visits).not.toContain(REST);
  await j.boot();await lineAt(j,VAULT,11);
  expect(await vaultRead(page)).toMatchObject({opened:1});
  expect((await vaultRead(page)).gates).toContainEqual({...workshopGate,closed:false});
  await leaveVault(j);
  expect((await j.save()).flags[WORKSHOP]).toBe(1);
});

test('163 Vault: native grip memory is temporary, and spent Charog cannot open the left niche',async({page},info)=>{
  const j=await lineBoot(page,VAULT,{visited:known,abilities:['wall','light'],flags:{[WITNESS]:1}});
  await j.boot();
  await vaultLeftGrip(j);
  expect(await vaultRead(page)).toMatchObject({grip:1,opened:0});
  await j.boot();await lineAt(j,VAULT,11);
  expect(await vaultRead(page)).toMatchObject({grip:0,exposure:0,opened:0});
  await exhaustLight(j);
  await vaultLeftGrip(j);await vaultOpposedGrip(j);await topAfterOpposedGrips(j);
  await vaultAim(j,-1);await j.drive([V],45);await j.drive([],5);
  expect(await vaultRead(page)).toMatchObject({opened:0,grip:3,light:0,lighting:false,exposure:0});
  expect((await j.save()).flags[WORKSHOP]).toBeUndefined();
  await j.capture(info,'163-spent-Charog-no-workshop-proof');
  await leaveVault(j);
});

test.describe('163 trusted touch',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('163 Vault: after the real grips, one trusted thumb supplies the sustained Light',async({page},info)=>{
    await auditTouches(page);
    const j=await lineBoot(page,VAULT,{visited:known,abilities:['wall','light'],flags:{[WITNESS]:1}});
    await j.boot();await vaultLeftGrip(j);await vaultOpposedGrip(j);await topAfterOpposedGrips(j);
    await vaultAim(j,-1);
    expect(await vaultRead(page)).toMatchObject({grip:3,armed:true,opened:0});
    const t=new FannTouch(page,await page.context().newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    await t.button('light');await j.drive([],30);await t.mask(BIT.light);
    await t.release(false,n=>j.drive([],n));await j.drive([],24);
    expect(await vaultRead(page)).toMatchObject({opened:1});
    const after=await audit();
    expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
    expect(after.trusted.pointerdown).toBeGreaterThan(before.trusted.pointerdown??0);
    await j.capture(info,'163-trusted-touch-native-charged-Light-no-physical-phone-claim');
  });
});
