import {expect,test} from '@playwright/test';
import {J,U,D,L,R,auditTouches,acceptedTouch} from './fixtures/well-native';
import {at,readFlume,verifyBlocked,impossibleFaceFixture} from './fixtures/flume-native';
import {oldAfterDark} from './fixtures/camp-native';
import {SHAFT,STAR,WHISTLE,PEAK,LENS,LEOPARD,opticsBoot,readOptics,opticInventory,auditOpticsWrites,overPeakToStar,LENS_MASK,whistleMouth,highToWhistle,backToOldWhistle,outerFrameDown,lowToStar,starToShaft,ascendOpticsCradle,onlyRealOpticsFaces} from './fixtures/lens-native';

test.use({serviceWorkers:'block'});
test.setTimeout(330_000);

for(const missing of ['latch','leopard'] as const){
  test('Оптика: '+missing+' отдельно оставляет все четыре настоящих ставня закрытыми',async({page},info)=>{
    const j=await opticsBoot(page,WHISTLE,{
      bosses:missing==='leopard'?[...oldAfterDark]:[...oldAfterDark,'leopard'],
      flags:{[LENS]:missing==='latch'?-1:1,[LEOPARD]:-1}});
    await j.boot();
    // A missing prerequisite makes entry impossible; only negative stopper probes may stage the approach.
    for(const edge of [
      {room:WHISTLE,x:4.5,feet:28,input:[L],side:'left',gate:[0,23,1,5],other:SHAFT},
      {room:SHAFT,x:54.5,feet:11,input:[R],side:'right',gate:[59,6,1,5],other:WHISTLE},
      {room:SHAFT,x:44.5,feet:99,input:[D,J],side:'down',gate:[43,101,4,1],other:STAR},
      {room:STAR,x:44.5,feet:20,input:[J],side:'up',gate:[43,17,4,1],other:SHAFT},
    ] as const)await verifyBlocked(j,{...edge,input:[...edge.input]});
    await j.capture(info,'152-closed-observatory-roof-without-'+missing);
  });
}

test('Оптика: старый адрес с отметкой, но без посещения возвращает в настоящую Обсерваторию',async({page})=>{
  const j=await opticsBoot(page,SHAFT,{visited:[STAR,'l_cave'],flags:{[LENS]:1}});
  await j.boot();
  const s=await readFlume(page,true);
  expect(s).toMatchObject(at(STAR,45));
  expect(s.visits).not.toContain(SHAFT);
  expect(await readOptics(page)).toMatchObject({receipt:1,signal:{pulses:0,active:false,visible:false}});
});

test('Оптика: подтверждённый старый ход возвращает на сухую верхнюю полку без квеста или Света',async({page},info)=>{
  const j=await opticsBoot(page,SHAFT,{abilities:[],visited:[SHAFT,WHISTLE,'l_cave'],flags:{[LENS]:1}});
  await j.boot();const before=await j.save();
  expect(await readOptics(page)).toMatchObject({room:SHAFT,x:53.5,feet:11,ground:true,hp:5,receipt:1,signal:null});
  await j.drive([],90);
  expect(await j.save()).toEqual(before);
  await j.capture(info,'152-authentic-archived-dry-service-landing');
});

for(const flashes of [true,false] as const){
  test('Оптика: после Пика реальный рычаг один раз поднимает раму, вспышки '+(flashes?'включены':'выключены'),async({page},info)=>{
    await auditOpticsWrites(page);
    const j=await opticsBoot(page,PEAK,{}, {flashes});await j.boot();
    const before=await j.save(),initial=await readOptics(page);
    // This genuine old slot predates a stored fresco array. Continue supplies
    // the empty default in memory; only the fresh lever writes it to storage.
    expect(before.frescoes).toBeUndefined();
    expect(initial).toMatchObject({frescoes:[],deaths:0,hp:5});
    expect(before.flags[LENS]??0).toBe(0);
    await overPeakToStar(j);
    const beforeLive=await readOptics(page);
    expect(beforeLive).toMatchObject({receipt:0,opt:flashes,signal:{pulses:0,active:false,visible:false}});
    await j.walk(44.5,.22);await j.stand(STAR,45);
    // Normal Observatory ascent continues to serve Farhod and the eaves.
    await j.drive([J],36);await j.drive([],12);await j.stand(STAR,43);
    await j.walk(47.6,.22);await j.hop(R,6,21,35);await j.stand(STAR,42);
    await j.walk(49.5,.2);
    await j.drive([U,'KeyX'],1);await j.drive([],20);
    await j.drive([J,U],1);await j.drive([],60);
    expect(await readOptics(page)).toMatchObject({receipt:0,signal:{pulses:0,active:false,visible:false}});
    await j.capture(info,'152-grounded-lower-optical-frame-before-release');
    const baseline=await readOptics(page);
    expect(baseline).toMatchObject({frescoes:[],deaths:0,hp:5,writes:initial.writes});
    expect(await j.save()).toEqual(before);
    await j.drive([U],1);
    const fired=await readOptics(page);
    expect(fired).toMatchObject({receipt:1,signal:{pulses:1,active:true,visible:flashes},flash:0,toast:'The shaft shutter is up.'});
    expect(fired.writes).toBe(baseline.writes+1);
    await j.capture(info,'152-first-local-indicator-'+Number(flashes));
    await j.drive([],16);
    expect(await readOptics(page)).toMatchObject({signal:{pulses:1,active:false,visible:false},flash:0});
    await j.drive([],12);
    expect(await readOptics(page)).toMatchObject({signal:{pulses:2,active:true,visible:flashes},flash:0});
    await j.capture(info,'152-second-local-indicator-'+Number(flashes));
    await j.drive([],24);await j.drive([U],1);
    expect(await readOptics(page)).toMatchObject({signal:{pulses:2,active:false,visible:false},flash:0,writes:fired.writes});
    const opened=await j.save();
    expect(opened.frescoes).toEqual([]);
    expect(opened.deaths).toBe(0);
    expect(opticInventory(opened)).toEqual(opticInventory({...before,frescoes:[]}));
    expect(opened.flags).toEqual({...baseline.flags,[LENS]:1});
    if(flashes){
      // This slot just earned the mark. Do not reuse an already-open archived body for the decisive crossing.
      await starToShaft(j);await ascendOpticsCradle(j);await highToWhistle(j);
      expect((await readFlume(page)).visits).toEqual(expect.arrayContaining([STAR,SHAFT,WHISTLE]));
      await j.capture(info,'152-fresh-lever-opens-actual-route-to-whistle');
    }
    await j.boot();await overPeakToStar(j);
    expect(await readOptics(page)).toMatchObject({receipt:1,frescoes:[],deaths:0,signal:{pulses:0,active:false,visible:false}});
    expect(await j.save()).toEqual(opened);
  });
}


test('Оптика: из Свистка до живого закрытого ставня без открытия и обратно по старым скобам',async({page},info)=>{
  const j=await opticsBoot(page,WHISTLE);await j.boot();
  const before=await j.save();
  await whistleMouth(j);
  await j.drive([L],76);await j.drive([],10);
  const stop=await readFlume(page,true);
  expect(stop).toMatchObject(at(WHISTLE,28));
  expect(stop.x).toBeCloseTo(1.3125,2);
  expect(stop.gates).toContainEqual({flag:LENS,x:0,y:23,w:1,h:5,closed:true});
  expect(stop.preview).not.toBe(SHAFT);expect(stop.lookahead?.room).not.toBe(SHAFT);
  await j.capture(info,'152-natural-closed-whistle-no-false-peek');
  await backToOldWhistle(j);
  expect(await j.save()).toEqual(before);
});

test('Оптика: чужие отметки и полная экипировка не заменяют победу при настоящем нажатии на рычаг',async({page})=>{
  const j=await opticsBoot(page,WHISTLE,{bosses:[...oldAfterDark],
    flags:{[LENS]:0,[LEOPARD]:-1,'q:observatory':2,p_observatory_shutter:1,p_observatory_beacon:1}});
  await j.boot();
  const before=await j.save();
  await impossibleFaceFixture(page,STAR,49.5,42);
  await j.drive([],18);await j.stand(STAR,42);
  await j.drive([U],50);
  expect(await readOptics(page)).toMatchObject({receipt:0,signal:{pulses:0,active:false,visible:false}});
  expect(await j.save()).toEqual(before);
});

test('Оптика: реальные Свисток → три наружных пролёта → Обсерватория и обычный возврат через клеть',async({page},info)=>{
  const j=await opticsBoot(page,WHISTLE,{flags:{[LENS]:1}});await j.boot();
  const before=await j.save();
  await whistleMouth(j);
  await j.through([L],SHAFT,100);await j.drive([],14);await j.stand(SHAFT,11);
  expect(await onlyRealOpticsFaces(page)).toEqual({room:SHAFT,mask:LENS_MASK,
    holes:[...[6,7,8,9,10].map(y=>[59,y]),...[43,44,45,46].map(x=>[x,101])]});
  await j.capture(info,'152-valid-d546-from-whistle-to-outer-frame');
  await outerFrameDown(j);
  await j.capture(info,'152-real-f95-landing-and-lower-frame-marker');
  await lowToStar(j);
  expect(await readOptics(page)).toMatchObject({receipt:1,signal:{pulses:0,active:false,visible:false}});
  await j.capture(info,'152-d548-actual-lower-observatory-without-arena');
  await starToShaft(j);
  await j.capture(info,'152-real-d549-lands-on-dry-f96-service-dock');
  await ascendOpticsCradle(j,()=>j.capture(info,'152-authentic-midshaft-rider-with-rooted-rails'));
  await highToWhistle(j);await backToOldWhistle(j);
  await j.capture(info,'152-both-real-reciprocal-faces-and-old-whistle-deck');
  expect(opticInventory(await j.save())).toEqual(opticInventory(before));
});

test.describe('Сенсорная рама',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('реальный палец удерживает вниз, не проваливаясь через следующую страховку после отпускания',async({page},info)=>{
    await auditTouches(page);
    const j=await opticsBoot(page,SHAFT,{abilities:[],visited:[SHAFT],flags:{[LENS]:1}});await j.boot();
    await j.walk(47.1,.23);await j.stand(SHAFT,11);
    // Releasing in the first genuinely airborne stretch prevents holding down from skipping later decks.
    await acceptedTouch(page,j,info,'152-trusted-down-enters-open-exterior-shaft','down',async()=>{
      const s=await readOptics(page);return s.room===SHAFT&&s.feet>25&&s.feet<32;
    });
    await j.drive([],150);
    await j.stand(SHAFT,32);
    expect(await readOptics(page)).toMatchObject({receipt:1,hp:5,deaths:0,wet:false});
  });
});
