import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {
  LINE,TRACE,TRUE,VAULT,WITNESS,YARD,dropLine,lineAt,lineBoot,lineEastToYard,lineInventory,lineRead,riseLine,
} from './fixtures/line-native';
import {verifyBlocked} from './fixtures/flume-native';
import {D,J,L,U,V} from './fixtures/well-native';
import {REST,WORKSHOP,enterVault,leaveVault,lineEastToVaultMouth,lineVaultMouthToEast,yardApproachToLine} from './fixtures/vault-native';
import {
  CLAY_PRINT,DYE_PRINT,REST_ROOF,WEST_MOUTH,eastGrille,emptyMouth,enterRest,finishRestReading,leaveRest,lowGrille,
  lowerWorkshopApproach,restBench,restNativeRead,restServiceEast,restServiceWest,sitAtRest,
} from './fixtures/rest-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(210_000);
const near=['l_cave',YARD,LINE,VAULT];
const first='A ring is worn into the table. "Weigh the empty bowl first. Zarrina."';

test('164 Rest: real pre-Light witnessed Yard approach, Vault service bypass, quiet bench and full dry return',async({page},info)=>{
  // A lawful already-witnessed slot at the first pre-shrine east Yard bank.
  // The older 163 test separately earns the very same receipt through the real pedal and keeper.
  const kit=['dash','pogo','wall','swim'] as const;
  const j=await lineBoot(page,YARD,{visited:['l_cave',YARD],bosses:['serpent','dev','nahang'],
    abilities:[...kit],flags:{[WITNESS]:1,r_threshold_lifted:1}});
  await j.boot();
  const baseline=await lineAt(j,YARD,28);
  expect(baseline.visits).not.toContain(REST);
  expect(baseline.abilities).toEqual([...kit]);
  await yardApproachToLine(j);await lineEastToVaultMouth(j);await enterVault(j);
  await j.walk(95.5,.22);await lineAt(j,VAULT,11);
  await j.drive([L,J],45);await j.drive([],18);
  const east=await lineAt(j,VAULT,11);
  expect(east.x).toBeCloseTo(94.3125,1);
  expect(east.gates).toContainEqual(expect.objectContaining({...eastGrille,closed:true}));
  expect(east.gates).toContainEqual(expect.objectContaining({...lowGrille,closed:true}));
  await restServiceWest(j);
  const approach=await lineRead(page,[WEST_MOUTH],true);
  expect(approach.tiles).toEqual(emptyMouth);
  expect(approach.gates).toContainEqual(expect.objectContaining({x:13,y:33,w:4,h:1,closed:false}));
  expect(approach.visits).not.toContain(REST);
  // Rest is an open ordinary branch, so eligible stone architecture may be visible.
  // The real bench and its earned comparison are never interactable from Vault.
  expect(approach.preview).toBe(REST);
  expect(await restNativeRead(page)).toMatchObject({room:VAULT,bench:0,modal:null});
  await j.drive([U],1);await j.drive([],10);
  expect(await restNativeRead(page)).toMatchObject({room:VAULT,bench:0,modal:null});
  await j.capture(info,'164-real-dry-Vault-service-lip-before-optional-first-visit');
  await enterRest(j);
  await j.capture(info,'164-actual-Rest-arrival-from-Vault-without-Light-or-Double');
  const before=await restNativeRead(page);
  expect(before).toMatchObject({bench:1,service:false,doors:[VAULT],saveId:YARD,hp:5});
  expect(before.travel).not.toContain(REST);
  const receipt=await lineAt(j,REST,11);
  expect(receipt.visits).toContain(REST);
  await j.walk(restBench,.20);await j.drive([J],6);await j.drive([U],1);await j.drive([],40);
  expect(await restNativeRead(page)).toMatchObject({modal:null,state:'normal'});
  const seated=await sitAtRest(j);
  expect(seated.modal?.words).toEqual([first,'Two people pulled the bench up to the table. From this side both could see the balance beam.']);
  await j.drive(['Enter'],1);await j.drive([],12);
  await j.capture(info,'164-seated-no-print-reading-at-rooted-bench');
  await j.drive([D],1);await j.drive([],9);
  expect(await restNativeRead(page)).toMatchObject({state:'normal',modal:null,hp:before.hp,light:before.light,saveId:before.saveId});
  await sitAtRest(j);await finishRestReading(j);
  const after=await lineAt(j,REST,11);
  expect(after.writes).toBe(receipt.writes);
  expect(after.flags).toEqual(baseline.flags);expect(lineInventory(after)).toEqual(lineInventory(baseline));
  await leaveRest(j);
  await j.capture(info,'164-actual-dry-reciprocal-recessed-lip-after-fade');
  await lowerWorkshopApproach(j);
  await j.drive([J],70);await j.drive([],22);
  const low=await lineAt(j,VAULT,17);
  expect(low.gates).toContainEqual(expect.objectContaining({...lowGrille,closed:true}));
  for(const f of [20,23,26,29,31])await dropLine(j,VAULT,f);
  await j.walk(14.5,.20);await lineAt(j,VAULT,31);
  await restServiceEast(j);await leaveVault(j);await lineVaultMouthToEast(j);await lineEastToYard(j);
  const returned=await lineAt(j,YARD,11);
  expect(returned.flags).toEqual(baseline.flags);expect(lineInventory(returned)).toEqual(lineInventory(baseline));
  expect((await j.save()).flags[WORKSHOP]??0).toBe(0);
});

test('164 Rest: unrelated records and raw witness -1 cannot cross either physical recessed shutter',async({page},info)=>{
  const j=await lineBoot(page,REST,{saveId:'l_cave',visited:[...near],flags:{
    [WITNESS]:-1,[WORKSHOP]:1,[CLAY_PRINT]:1,[DYE_PRINT]:1,[TRACE]:1,r_threshold_lifted:1}});
  await j.boot();expect((await lineRead(page)).room).toBe('l_cave');
  expect((await lineRead(page)).visits).not.toContain(REST);
  // Negative only: there is deliberately no legal way to reach either isolated
  // face without testimony; place bodies at the actual sealed sides, never to prove a route.
  await verifyBlocked(j,{room:VAULT,x:14.5,feet:31,input:[D,J],side:'down',gate:WEST_MOUTH,other:REST,run:75});
  const vault=await lineRead(page,[WEST_MOUTH],true);expect(vault.tiles).toEqual(emptyMouth);
  expect(vault.preview).not.toBe(REST);expect(vault.lookahead).not.toBe(REST);
  await j.capture(info,'164-native-Vault-lower-shutter-denied-with-no-exterior-preview');
  await j.drive([],4); // Release the already-held Jump before a fresh ordinary launch.
  await riseLine(j,VAULT,31);
  await verifyBlocked(j,{room:REST,x:14.5,feet:3,input:[J],side:'up',gate:REST_ROOF,other:VAULT,run:70});
  const rest=await lineRead(page,[REST_ROOF],true);
  expect(rest.tiles).toEqual(emptyMouth);
  expect(rest.preview).not.toBe(VAULT);expect(rest.lookahead).not.toBe(VAULT);
  expect(rest.flags[WITNESS]).toBe(-1);
  await j.capture(info,'164-native-Rest-roof-shutter-physically-blocks-return-without-witness');
});

for(const [variant,clay,dye,copy] of [
  ['malformed',-1,'1','Two people pulled the bench up to the table. From this side both could see the balance beam.'],
  ['old Clay only',TRUE,0,'I remember the two palms in the clay. It took two people to set the full bowl on the scales.'],
  ['old Dye only',0,TRUE,"The lining copy shows a double seam. The edge would not chafe the water carrier's shoulder."],
  ['both',1,1,'Two palms on the bowl, a double seam on the lining. The potter and Zarrina weighed the empty bowl here. They counted the water separately so the carrier would not pay for the clay.'],
] as const){
  test('164 Rest: lawful archived no-kit Continue, strict '+variant+' impressions and no bench save or quest',async({page},info)=>{
    const j=await lineBoot(page,REST,{saveId:'l_cave',visited:[...near,REST],flags:{
      [WITNESS]:TRUE,[CLAY_PRINT]:clay,[DYE_PRINT]:dye as number}});
    await j.boot();
    const boot=await lineAt(j,REST,11);
    expect(boot.x).toBeCloseTo(18.5,1);expect(boot.abilities).toEqual([]);
    expect(boot.tiles).toEqual([]);
    const outside=await lineRead(page,[[30,6,1,5]],true);
    expect(outside.preview).toBeNull();expect(outside.lookahead).toBeNull();
    expect(outside.tiles[0]).toEqual(Array(5).fill(T.SOLID));
    const original=await restNativeRead(page);
    expect(original.saveId).toBe('l_cave');
    const seated=await sitAtRest(j);
    expect(seated.modal?.words).toEqual([first,copy]);
    await j.drive(['Enter'],1);await j.drive([],13);await j.drive(['Enter'],1);await j.drive([],13);
    expect(await restNativeRead(page)).toMatchObject({modal:{page:1,words:[first,copy]}});
    if(variant==='both')await j.capture(info,'164-seated-both-exact-prior-impressions-with-Zarrina-note');
    await finishRestReading(j);
    const done=await lineAt(j,REST,11);
    expect(done.flags).toEqual(boot.flags);expect(lineInventory(done)).toEqual(lineInventory(boot));
    expect(done.writes).toBe(boot.writes);
    expect(await restNativeRead(page)).toMatchObject({saveId:original.saveId,light:original.light,hp:original.hp});
    if(variant==='both'){
      await j.boot();await lineAt(j,REST,11);
      expect((await sitAtRest(j)).modal?.words).toEqual([first,copy]);
      await j.drive(['Escape'],1);await j.drive([],8);
      expect(await restNativeRead(page)).toMatchObject({state:'normal',modal:null});
      await leaveRest(j);
      expect((await lineRead(page)).abilities).toEqual([]);
    }
  });
}

test('164 Rest: raw unvisited archive address falls back to known real Vault even with both optional prints',async({page})=>{
  const j=await lineBoot(page,REST,{saveId:'l_cave',visited:near,flags:{[WITNESS]:TRUE,[CLAY_PRINT]:1,[DYE_PRINT]:1}});
  await j.boot();
  const arrived=await lineAt(j,VAULT,11);
  expect(arrived.visits).not.toContain(REST);expect(arrived.flags[WITNESS]).toBe(TRUE);
  expect(arrived.x).toBeCloseTo(114.5,1);
  expect(arrived.flags[WORKSHOP]??0).toBe(0);
});

test('164 Rest: historical workshop proof leaves both real grilles open and the old quench reaches the old upper shelf',async({page},info)=>{
  const j=await lineBoot(page,VAULT,{visited:near,flags:{[WITNESS]:TRUE,[WORKSHOP]:TRUE}});
  await j.boot();const original=await lineAt(j,VAULT,11);
  expect(original.gates).toEqual(expect.arrayContaining([
    expect.objectContaining({...eastGrille,closed:false}),expect.objectContaining({...lowGrille,closed:false}),
  ]));
  await restServiceWest(j);await lowerWorkshopApproach(j);
  for(const f of [14,11])await riseLine(j,VAULT,f);
  expect((await lineAt(j,VAULT,11)).visits).not.toContain(REST);
  expect((await j.save()).flags[WORKSHOP]).toBe(TRUE);
  await j.capture(info,'164-earlier-local-proof-still-opens-lower-grille-from-quench');
});

test('164 Rest: the bench restores neither old spent Charog nor inventory',async({page})=>{
  const j=await lineBoot(page,REST,{saveId:'l_cave',visited:[...near,REST],abilities:['light'],lightMax:3,flags:{[WITNESS]:1}});
  await j.boot();await j.walk(18.5,.21);
  await j.drive([V],1900);await j.drive([],18);
  const spent=await lineAt(j,REST,11);expect(spent.light).toBeLessThan(.5);
  await sitAtRest(j);await j.drive([],80);await finishRestReading(j);
  const after=await lineAt(j,REST,11);
  expect(after.light).toBeCloseTo(spent.light,5);
  expect(after.writes).toBe(spent.writes);expect(lineInventory(after)).toEqual(lineInventory(spent));
});
