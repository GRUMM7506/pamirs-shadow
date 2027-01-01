import { quietPassages } from './quiet-passages';
import {expect,test,type Page} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {acceptedTouch,D,J,L,R,U} from './fixtures/well-native';
import {verifyBlocked} from './fixtures/flume-native';
import {CLAY,DARK,DYE,IMPRINT,PUBLIC,clayBoot,clayInventory,known} from './fixtures/clay-native';
import {MARK,ashExit,ashFallToWorkbench,clayFloorToAshRoof,enterAsh} from './fixtures/ash-native';
import {
  COPY,INSIDE,clayHatchToOldEast,clayToLowerHatch,dryDye,dyeBasin,dyeFront,dyeIntoGateCourt,dyeRack,dyeRead,dyeRear,
  dyeRoofToWorkroom,dyeToClay,enterDyeFromClay,gateCourtIntoDye,nearDye,tapDye,
} from './fixtures/dye-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(245_000);
const clayKnown=[...known,CLAY],dyeKnown=[...clayKnown,DYE];
const oldBool=true as unknown as number,cloth='sogd_cloth:open',edict='sogd_edict:open';
const words={dry:'Dry cloth will not take the stitching. No impression.',
  front:'This side of the frame is smooth. It left no impression.',
  success:'The scrap took the double seam. The copy hangs by the frame.'};

async function watchSlot(page:Page){
  await page.addInitScript(()=>{
    const w=window as unknown as Window&{__dyeWrites:number};w.__dyeWrites=0;
    const native=Storage.prototype.setItem;
    Storage.prototype.setItem=function (key:string,value:string){
      if(key==='expedition4:pamir_shadow_slot_0')w.__dyeWrites++;
      return native.call(this,key,value);
    };
  });
  return ()=>page.evaluate(()=>(window as unknown as Window&{__dyeWrites:number}).__dyeWrites);
}

test('161 Dye: genuine old Public opens four faces without skills; Ash never drops straight through Clay',async({page},info)=>{
  const j=await clayBoot(page,CLAY,{visited:clayKnown,abilities:[],flags:{[PUBLIC]:oldBool}});await j.boot();
  const initial=await j.save();expect(initial.flags[PUBLIC]).toBe(true);
  await clayFloorToAshRoof(j);await enterAsh(j);
  await j.walk(14.5,.22);await ashExit(j);await ashFallToWorkbench(j);
  await j.walk(44.5,.22);await j.stand(CLAY,11);
  await j.drive([D],120);await j.drive([],12);
  expect(await dyeRead(page,true)).toMatchObject({room:CLAY,feet:11,claySpine:true,...dryDye,abilities:[]});
  expect((await dyeRead(page)).visited).not.toContain(DYE);
  await j.capture(info,'161-Ash-return-held-down-stops-at-true-Clay-workfloor');
  await clayToLowerHatch(j);
  await j.drive([],64);
  const lip=await dyeRead(page,true);
  expect(lip).toMatchObject({room:CLAY,feet:47,clayFace:Array(4).fill(T.EMPTY),...dryDye});
  expect(lip.visited).not.toContain(DYE);
  await j.capture(info,'161-Clay-separated-deliberate-drop-actual-lip');
  await enterDyeFromClay(j);
  expect(await dyeRead(page,true)).toMatchObject({room:DYE,feet:3,...dryDye,shape:'11/00',roof:Array(4).fill(T.EMPTY),copy:0});
  await j.capture(info,'161-Dye-first-real-roof-landing');
  await dyeRoofToWorkroom(j);await dyeIntoGateCourt(j);
  await j.walk(5.5,.22);await j.drive([],25);
  const court=await dyeRead(page,true);
  expect(court).toMatchObject({room:INSIDE,feet:11,...dryDye,abilities:[],insideWest:Array(5).fill(T.EMPTY)});
  expect(court.visited).toContain(DYE);
  expect(court.westText).toBe("The west passage leads to the dyer's table.");
  expect(court.westVisible).toBeGreaterThan(.6);
  await j.capture(info,'161-Dye-to-existing-inside-court-without-crafting');
  await gateCourtIntoDye(j);
  expect(await dyeRead(page,true)).toMatchObject({room:DYE,feet:11,...dryDye,copy:0,east:Array(5).fill(T.EMPTY)});
  await j.capture(info,'161-inside-court-to-Dye-return-current-mouth');
  await dyeToClay(j);
  expect(await dyeRead(page,true)).toMatchObject({room:CLAY,feet:47,...dryDye,abilities:[],copy:0});
  expect(clayInventory(await j.save())).toEqual(clayInventory(initial));
  expect((await j.save()).flags[COPY]).toBeUndefined();
  await j.capture(info,'161-ordinary-no-kit-Dye-to-Clay-dry-return');
  await clayHatchToOldEast(j);
  expect(await dyeRead(page)).toMatchObject({room:CLAY,feet:28,...dryDye});
});

test('161 Dye: all four active colliders deny false Public despite independent old proofs',async({page},info)=>{
  const j=await clayBoot(page,INSIDE,{visited:[...dyeKnown,INSIDE],abilities:['swim','double','light','dash'],bosses:['nahang','bronze','dark'],
    flags:{[PUBLIC]:-1,[DARK]:1,[IMPRINT]:1,[MARK]:2,[COPY]:1,[cloth]:1,[edict]:1}});await j.boot();
  // Deliberately staged positions below isolate unreachable negative faces;
  // the positive scenarios above and below never place the body directly.
  await verifyBlocked(j,{room:CLAY,x:44.5,feet:47,input:[D,J],side:'down',gate:[43,50,4,1],other:DYE});
  await verifyBlocked(j,{room:DYE,x:14.5,feet:3,input:[J],side:'up',gate:[13,0,4,1],other:CLAY});
  await verifyBlocked(j,{room:DYE,x:55.5,feet:11,input:[R],side:'right',gate:[59,6,1,5],other:INSIDE});
  await verifyBlocked(j,{room:INSIDE,x:4.5,feet:11,input:[L],side:'left',gate:[0,6,1,5],other:DYE});
  await j.walk(5.5,.22);await j.drive([],25);
  const closed=await dyeRead(page,true);
  expect(closed.westText).toBe('The west passage is closed.');
  expect(closed.westVisible).toBeGreaterThan(.6);
  expect(closed.preview).not.toBe(DYE);
  expect((await j.save()).flags[PUBLIC]).toBe(-1);
  await j.capture(info,'161-false-public-never-neighbor-preview-through-real-shutter');
});

test('161 Dye: dry, front and air fail; real damp rear presses once and leaves old cloth proof alone',async({page},info)=>{
  const writes=await watchSlot(page);
  const j=await clayBoot(page,DYE,{visited:dyeKnown,abilities:[],flags:{[cloth]:1}});await j.boot();
  expect(await dyeRead(page)).toMatchObject({room:DYE,x:18.5,feet:11,...dryDye,damp:false,copy:0,heartShards:0});
  const initial=await j.save();
  // The historical slot omitted the shard counter. Continue restores its
  // zero default in memory, and only the genuine damp press persists it.
  expect(initial.heartShards).toBeUndefined();
  const dry=await tapDye(j,dyeRear,-1);
  expect(dry).toMatchObject({room:DYE,...dryDye,copy:0,damp:false,hud:words.dry});
  await tapDye(j,dyeBasin);
  expect(await dyeRead(page)).toMatchObject({room:DYE,...dryDye,copy:0,damp:true});
  await j.capture(info,'161-live-basin-damps-a-scrap-no-currency-receipt');
  const front=await tapDye(j,dyeFront,1);
  expect(front).toMatchObject({room:DYE,...dryDye,copy:0,damp:true,hud:words.front});
  await nearDye(j,dyeRear,-1);
  await j.drive([J],5);await j.drive([U],1);
  expect(await dyeRead(page)).toMatchObject({copy:0,damp:true,ground:false});
  expect(await j.save()).toEqual(initial);
  await j.boot();
  expect(await dyeRead(page)).toMatchObject({room:DYE,x:18.5,feet:11,...dryDye,damp:false,copy:0,heartShards:0});
  expect(await j.save()).toEqual(initial);
  const canonical=(await dyeRead(page)).flags;
  await tapDye(j,dyeBasin);
  expect(await tapDye(j,40.5)).toMatchObject({copy:0,damp:true,modal:false});
  expect(await tapDye(j,dyeFront,1)).toMatchObject({copy:0,damp:true,hud:words.front});
  const before=await writes();
  expect((await j.save()).flags[COPY]).toBeUndefined();
  expect(await j.save()).toEqual(initial);
  const made=await tapDye(j,dyeRear,-1);
  expect(made).toMatchObject({room:DYE,...dryDye,copy:1,hud:words.success,heartShards:0});
  expect(await writes()).toBe(before+1);
  const saved=await j.save();
  expect(saved.flags).toEqual({...canonical,[COPY]:1});
  expect(saved.heartShards).toBe(0);
  expect(clayInventory(saved)).toEqual(clayInventory({...initial,heartShards:0}));
  await j.capture(info,'161-rear-grounded-impression-and-true-duplicate-on-rack');
  expect(await tapDye(j,dyeFront,1)).toMatchObject({copy:1,modal:false});
  expect(await writes()).toBe(before+1);
  const read=await tapDye(j,dyeRack,1);
  expect(read).toMatchObject({room:DYE,copy:1,modal:true});
  expect(read.words).toMatch(/double seam.*not chafe the shoulder.*original is still on the frame/iu);
  expect(await writes()).toBe(before+1);
  await j.capture(info,'161-copy-optional-native-reading-not-old-cloth-witness');
  await j.boot();
  expect(await dyeRead(page)).toMatchObject({room:DYE,x:18.5,feet:11,...dryDye,damp:false,copy:1,heartShards:0});
  expect((await tapDye(j,dyeRack,1)).modal).toBe(true);
  expect(await j.save()).toEqual(saved);
});

test('161 Dye: stale address plus copy does not bootstrap an unvisited room',async({page})=>{
  const j=await clayBoot(page,DYE,{visited:clayKnown,abilities:[],flags:{[COPY]:oldBool,[cloth]:1}});await j.boot();
  const result=await dyeRead(page);
  expect(result).toMatchObject({room:CLAY,feet:28,...dryDye,copy:true});
  expect(result.visited).not.toContain(DYE);
  expect((await j.save()).flags).toMatchObject({[COPY]:true,[cloth]:1,[PUBLIC]:1});
});

test.describe('161 trusted touch',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('161 Dye: one real held Down and two separate trusted Up gestures, with no ownership or currency',async({page},info)=>{
    await auditTouches(page);
    const j=await clayBoot(page,CLAY,{visited:clayKnown,abilities:[]});await j.boot();
    await clayToLowerHatch(j);
    await acceptedTouch(page,j,info,'161-trusted-Down-authentic-Clay-Dye-seam','down',async()=>{
      const s=await dyeRead(page);return s.room===DYE&&s.ground&&s.feet===3;
    });
    await dyeRoofToWorkroom(j);
    const t=new FannTouch(page,await page.context().newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const up=async(x:number,face?:-1|1)=>{
      await nearDye(j,x,face);
      const before=await audit();
      await t.stick(0,-43);await j.drive([],4);await t.mask(BIT.up);
      await t.release(false,n=>j.drive([],n));
      const after=await audit();
      expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
      expect(after.trusted.pointerdown).toBeGreaterThan(before.trusted.pointerdown??0);
    };
    await up(dyeBasin);expect(await dyeRead(page)).toMatchObject({damp:true,copy:0});
    await up(dyeRear,-1);
    expect(await dyeRead(page)).toMatchObject({room:DYE,...dryDye,copy:1,coins:63,abilities:[]});
    expect((await j.save()).flags[cloth]).toBeUndefined();
    await j.capture(info,'161-trusted-rear-Up-earns-only-copy');
  });
});
