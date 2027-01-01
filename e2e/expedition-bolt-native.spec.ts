import { quietPassages } from './quiet-passages';
import {expect,test,type Page} from '@playwright/test';
import {BIT} from '../src/engine/input';
import type {Loop} from '../src/engine/loop';
import type {SaveData} from '../src/game/save';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {earnEchoThenReachWell,gallery} from './fixtures/glow-native';
import {
  air,airRoof,answered,attack,backFromRoots,backToAir,besideBolt,bolt,boltBoot,dark,downBolt,dryBolt,dryWestOut,edge,
  fromAir,fromWellToAir,latch,northToRoots,readBolt,roots,rootsMouth,rootsToLower,well,wellToDryBranch,workDeck,
  workFromRoof,workFromWest,
} from './fixtures/bolt-native';
import {D,J,L,R,U,V,type WellNative} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});
const writeFlag=(key:string,value:number)=>({[key]:value});
const positive={[answered]:1,[latch]:0};
const stable={coins:41,collected:[],hiddenVisited:false,hp:5,deaths:0};
const boltGateWest=[0,23,1,5],boltGateRoof=[43,1,4,1],wellGate=[89,23,1,5],rootsGate=[13,49,4,1];

async function strike(j:WellNative){
  await j.drive([attack],1);
  await j.drive([],17);
}
async function expectGates(page:Page,open:boolean,...gates:number[][]){
  const seen=(await readBolt(page)).gates;
  for(const g of gates)if(open)expect(seen).not.toContainEqual(g);else expect(seen).toContainEqual(g);
}
async function touchReleaseAndStop(page:Page,touch:FannTouch){
  await touch.release();
  await page.evaluate(()=>(window as unknown as {__loop:Loop}).__loop.stop());
}

test('Old Bolt • earn Echo in the actual Gallery, travel from Air and open both real returns with one ordinary strike',async({page},info)=>{
  test.setTimeout(180_000);
  const owned=['light','pogo','double'] satisfies SaveData['abilities'];
  const j=await boltBoot(page,gallery,{abilities:owned,flags:{[answered]:0,[latch]:0},routeGuidance:'help'},'en');
  await j.boot();
  expect(await readBolt(page)).toMatchObject({room:gallery,echo:0,latch:0,...stable});
  await earnEchoThenReachWell(page,j);
  expect(await readBolt(page)).toMatchObject({room:well,echo:1,latch:0,...stable});
  await fromWellToAir(j);
  expect(await readBolt(page,[edge.airRoof,edge.airNegative])).toMatchObject({room:air,buffers:[false,false],negativeGate:true,echo:1,latch:0});
  await airRoof(page,j);
  await fromAir(j);
  expect(await readBolt(page,[edge.boltSouth,edge.boltWest,edge.boltRoof])).toMatchObject({...dryBolt,buffers:[false,false,false],
    echo:1,latch:0,prizes:[],hiddenVisited:false,ch:false});
  await j.capture(info,'bolt-real-ungated-dry-arrival-from-the-air-pocket');
  await workDeck(j);
  await rootsMouth(j,false);
  await expectGates(page,false,boltGateWest,boltGateRoof);
  await j.drive([J],60);
  await j.drive([],20);
  expect(await readBolt(page)).toMatchObject({...dryBolt,feet:5,latch:0});
  await j.capture(info,'bolt-root-roof-closed-before-the-deliberate-strike');
  await workFromRoof(j);
  await dryWestOut(j);
  await j.drive([L],390);
  expect(await readBolt(page)).toMatchObject({...dryBolt,feet:28,latch:0});
  expect((await readBolt(page)).x).toBeCloseTo(1.3125,2);
  await j.capture(info,'bolt-west-barrier-stops-native-player-prior-to-latch');
  await workFromWest(j);
  await besideBolt(j,false);
  const before=await readBolt(page);
  expect(before).toMatchObject({...dryBolt,feet:14,echo:1,latch:0,gear:[expect.objectContaining({cx:55.5})]});
  await j.drive([U,V],15);
  await j.drive([],18);
  await j.drive([L],1);
  await j.drive([],9);
  await strike(j); // facing away from the jaw
  expect(await readBolt(page)).toMatchObject({latch:0,echo:1,writes:before.writes});
  await j.walk(55.5,.19);
  await j.drive([J],12);
  let falling=await readBolt(page);
  for(let i=0;i<28&&!(falling.vy>0&&falling.feet>=12.5);i++){await j.drive([],1);falling=await readBolt(page);}
  expect(falling).toMatchObject({grounded:false,latch:0,echo:1});
  expect(falling.vy).toBeGreaterThan(0);
  await j.drive([D,attack],1);
  expect(await readBolt(page)).toMatchObject({latch:0,echo:1,writes:before.writes,strike:{dir:'down',hit:[[55,13]]}});
  await j.drive([],25);
  await besideBolt(j,false);
  // Ordinary short cast/Light action is real, but only a grounded melee can take hold.
  for(let i=0;i<3;i++){await j.drive(['KeyF'],3);await j.drive([],25);}
  // The real old Echo already spent a fractional amount; native held Light
  // uses the remainder that is below the cost of another cast.
  await j.drive([V],440);
  await j.drive([],8);
  const unlatched=await readBolt(page);
  expect(unlatched).toMatchObject({latch:0,echo:1,writes:before.writes,light:0});
  await j.capture(info,'bolt-readable-grounded-iron-at-empty-charog');
  await strike(j);
  const released=await readBolt(page);
  expect(released).toMatchObject({...dryBolt,echo:1,latch:1,light:0,toast:'The bolt slid back. Both dry passages are open.',
    abilities:owned,writes:before.writes+1,...stable});
  expect(released.flags).toEqual({...unlatched.flags,[latch]:1});
  expect(await j.save()).toMatchObject({flags:{[latch]:1,[answered]:1},coins:41,collected:[],abilities:owned});
  await j.capture(info,'bolt-real-empty-charog-strike-retracts-the-iron');
  // The persistent latch records at impact; the physical bars retract over real frames.
  await j.drive([],32);
  await expectGates(page,true,boltGateWest,boltGateRoof);
  await strike(j);
  expect(await readBolt(page)).toMatchObject({latch:1,writes:released.writes,...stable});

  await northToRoots(j);
  expect(await readBolt(page,[edge.rootsBottom,edge.rootsOther])).toMatchObject({room:roots,buffers:[false,false],rootsDropConcealed:true,latch:1,echo:1,...stable});
  await expectGates(page,true,rootsGate);
  await j.capture(info,'bolt-root-genuine-reciprocal-after-release');
  await backFromRoots(j);
  await workFromRoof(j);
  await dryWestOut(j);
  await j.through([L],well,380);
  await j.drive([],27);
  await j.stand(well,28);
  await expectGates(page,true,wellGate);
  await j.capture(info,'bolt-well-genuine-reciprocal-after-release');
  await j.through([R],bolt,130);
  await j.drive([],23);
  await j.stand(bolt,28);
  await workFromWest(j);
  await downBolt(j);
  await backToAir(j);
  expect(await readBolt(page,[edge.airNegative])).toMatchObject({room:air,buffers:[false],negativeGate:false,echo:1,latch:1,...stable});
  await j.boot();
  expect(await j.save()).toMatchObject({flags:{[latch]:1,[answered]:1},coins:41,collected:[]});
});

for(const [name,bosses,f] of [
  ['historic raw Dark flag',['dev','nahang','bronze'],{[dark]:1}],
  ['historic Dark victory list',['dev','nahang','bronze','dark'],{}],
] as const){
  test('Old Bolt • '+name+' keeps the Air return open but never substitutes for Echo at the iron',async({page},info)=>{
    const lng=name.includes('list')?'tg':'en';
    const j=await boltBoot(page,air,{abilities:[],bosses:[...bosses],flags:{...f,[answered]:0,[latch]:0}},lng);
    await j.boot();
    expect(await readBolt(page)).toMatchObject({room:air,echo:0,latch:0,...stable});
    await airRoof(page,j);
    await fromAir(j);
    await workDeck(j);
    await besideBolt(j);
    const b=await readBolt(page);
    await strike(j);
    expect(await readBolt(page)).toMatchObject({...dryBolt,echo:0,latch:0,writes:b.writes,
      toast:lng==='en'?'The bolt did not move. The shaft still waits for the Echo answer.':
        'Ғалақа наҷунбид. Шахта ҳанӯз ҷавоби Акси садоро интизор аст.'});
    await expectGates(page,false,boltGateRoof,boltGateWest);
    await downBolt(j);
    await backToAir(j);
    expect(await readBolt(page)).toMatchObject({room:air,echo:0,latch:0,abilities:[],...stable});
    await j.capture(info,'bolt-historic-win-safe-reciprocal-without-fabricating-echo');
  });
}

test('Old Bolt • Echo alone cannot enter from either old exterior; the original Well and Roots still have safe approaches',async({browser,baseURL},info)=>{
  const fromRoots=await browser.newContext({baseURL,serviceWorkers:'block'});
  const fromWell=await browser.newContext({baseURL,serviceWorkers:'block'});
  try{
    const rp=await fromRoots.newPage(),wp=await fromWell.newPage();
    const r=await boltBoot(rp,roots,{flags:positive},'en');
    await r.boot();
    await rootsToLower(rp,r);
    await r.drive([D,J],2);
    await r.drive([],42);
    expect(await readBolt(rp,[edge.rootsBottom,edge.rootsOther])).toMatchObject({room:roots,feet:49,buffers:[false,false],rootsDropConcealed:true,echo:1,latch:0,...stable});
    expect((await readBolt(rp)).visited).not.toContain(bolt);
    await expectGates(rp,false,rootsGate);
    await r.capture(info,'bolt-roots-closed-plate-catches-real-drop');
    const w=await boltBoot(wp,well,{flags:positive},'en');
    await w.boot();
    await wellToDryBranch(w);
    await w.drive([R],165);
    expect(await readBolt(wp,[edge.wellEast])).toMatchObject({room:well,feet:28,buffers:[false],echo:1,latch:0,...stable});
    expect((await readBolt(wp)).visited).not.toContain(bolt);
    await expectGates(wp,false,wellGate);
    await w.capture(info,'bolt-well-closed-bars-stop-real-entry');
  }finally{await fromRoots.close();await fromWell.close();}
});

test('Old Bolt • archived positive latch alone opens its proper reciprocals without replay or granting Echo',async({page},info)=>{
  const previous={...writeFlag(answered,0),[latch]:9,[dark]:1,archive_bolt_marks:11};
  const j=await boltBoot(page,roots,{flags:previous,abilities:[],collected:['old-shaft-proof'],coins:98});
  await j.boot();
  await rootsToLower(page,j);
  await backFromRoots(j);
  expect(await readBolt(page)).toMatchObject({...dryBolt,latch:9,echo:0,coins:98,collected:['old-shaft-proof']});
  await workFromRoof(j);
  await besideBolt(j,false);
  const i=await readBolt(page);
  await strike(j);
  expect(await readBolt(page)).toMatchObject({latch:9,echo:0,writes:i.writes});
  await dryWestOut(j);
  await j.through([L],well,390);await j.drive([],25);
  await j.stand(well,28);
  await j.through([R],bolt,115);await j.drive([],25);
  expect(await readBolt(page)).toMatchObject({...dryBolt,latch:9,echo:0,coins:98,flags:previous,collected:['old-shaft-proof']});
  await j.capture(info,'bolt-historic-latch-opens-well-without-echo-or-award');
});

test('Old Bolt • trusted one thumb crosses the actual dry roof and a trusted Attack releases the iron',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,
    serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    await auditTouches(page);
    const j=await boltBoot(page,air,{abilities:[],flags:positive,routeGuidance:'help'},'tg');
    await j.boot();
    await airRoof(page,j);
    const touch=new FannTouch(page,await c.newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const initial=await audit();
    await j.runLive();
    try{
      await touch.button('jump');
      await touch.mask(BIT.jump);
      await expect.poll(async()=>(await j.state()).room,{timeout:8500}).toBe(bolt);
    }finally{await touchReleaseAndStop(page,touch);}
    await j.drive([],34);
    expect(await readBolt(page)).toMatchObject({...dryBolt,latch:0,echo:1});
    expect(await audit()).toMatchObject({keyboard:initial.keyboard,synthetic:0,maxActive:1});
    await workDeck(j);
    await besideBolt(j);
    const before=await audit();
    await j.runLive();
    try{
      // A neutral trusted thumb makes the native Help prompt use touch, not
      // the retained keyboard hint from navigating the upper dry treads.
      await touch.stick(0,0);
      await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.device==='touch');
      await touch.release();
      await j.capture(info,'bolt-tajik-touch-local-help-before-side-strike');
      await touch.button('attack');
      await touch.mask(BIT.attack);
      await expect.poll(async()=>(await readBolt(page)).latch,{timeout:6500}).toBe(1);
    }finally{await touchReleaseAndStop(page,touch);}
    const end=await audit();
    expect(end).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
    expect(end.trusted.pointerdown??0).toBeGreaterThan(before.trusted.pointerdown??0);
    expect(await readBolt(page)).toMatchObject({...dryBolt,latch:1,echo:1});
    await j.capture(info,'bolt-trusted-thumb-native-side-attack-without-keyboard');
  }finally{await c.close();}
});
