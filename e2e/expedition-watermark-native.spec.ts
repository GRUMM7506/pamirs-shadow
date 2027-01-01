import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {alignSillLaunch,arch,archDock,archGate,archiveProof,approachArchDock,ascendTreads,crossArchSill,descendTreads,dropAcross,dry,gallery,galleryGate,galleryLanding,
  fromPlateRoom,hearPlate,mirror,plateXs,proof,purse,readWatermark,receipts,resonance,returnFromSillLip,sill,sillBoot,sillEchoes,sillJump,sillStart,toPlateRoom,watchSillEchoes,watermark,westMouth} from './fixtures/watermark-native';
import {D,J,L,R,U} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('144: оба навыка действительно открывают горизонтальный стык; касса и отзвуки не обязательны для возврата',async({page},info)=>{
  test.setTimeout(95000);
  const j=await sillBoot(page,{abilities:['double','dash']});
  await j.boot();
  expect(await readWatermark(page)).toMatchObject({room:arch,checkpoint:arch,...dry,abilities:['double','dash'],mark:0});
  await approachArchDock(j);
  expect((await readWatermark(page)).visited).not.toContain(sill);
  const inside=await crossArchSill(j);
  expect(inside).toMatchObject({room:sill,feet:westMouth.floor,shape:'1/1/1',checkpoint:arch,coins:37,items:receipts,mark:0,
    lamp:false,flashes:false,sfx:0,west:Array(5).fill(T.EMPTY)});
  expect(inside.visited).toContain(sill);
  expect(inside.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:watermark,closed:true})]));
  await j.capture(info,'144-real-Arch-to-Watermark-d404-arrival-minimum-light');
  const back=await crossArchSill(j,true);
  expect(back).toMatchObject({room:arch,feet:archDock.floor,mark:0,coins:37,items:receipts,checkpoint:arch});
  expect((await j.save()).flags[watermark]??0).toBe(0);
  await j.capture(info,'144-real-d407-return-without-touching-the-buried-purse');
});

test('144: один настоящий двойной прыжок и поддельная отметка рывка не откроют нижний стык',async({page},info)=>{
  test.setTimeout(90000);
  const j=await sillBoot(page,{abilities:['double'],flags:{'ab:dash':1}});
  await j.boot();
  await approachArchDock(j);
  await j.drive([R,'KeyC'],130);
  const plate=await readWatermark(page,true);
  expect(plate).toMatchObject({room:arch,feet:archDock.floor,ground:true,...dry,neighbor:null,mark:0,coins:37,items:receipts,
    abilities:['double'],flags:{'ab:dash':1}});
  expect(plate.visited).not.toContain(sill);
  expect(plate.x).toBeGreaterThan(archDock.x-1.5);
  expect(plate.x).toBeLessThan(archDock.x+.2);
  expect(plate.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:archGate,closed:true})]));
  await j.capture(info,'144-physical-Arch-shutter-with-double-but-without-owned-dash');
});

test('144: рывок с сырой записью двойного прыжка не сглаживает прежний каменный уступ Над сапожной',async({page})=>{
  const j=await sillBoot(page,{abilities:['dash'],flags:{'ab:double':1}});
  await j.boot();await j.walk(35.5,.24);await j.drive([R,J],36);await j.drive([],1);await j.drive([R,J,'KeyC'],38);await j.drive([],22);
  const held=await readWatermark(page,true);
  expect(held).toMatchObject({room:arch,feet:15,ground:true,...dry,abilities:['dash'],flags:{'ab:double':1},neighbor:null,mark:0,coins:37});
  expect(held.x).toBeLessThan(38.1);
  expect(held.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:archGate,closed:true})]));
  expect(held.visited).not.toContain(sill);
});

test('144: северный стык реально проходится с Чарогом и двойным прыжком без рывка, запад остаётся закрыт',async({page},info)=>{
  test.setTimeout(95000);
  const j=await sillBoot(page,{room:gallery,saveId:gallery,visited:[gallery],abilities:['light','double']});
  await j.boot();
  expect(await readWatermark(page)).toMatchObject({room:gallery,feet:28,...dry,abilities:['light','double'],mark:0});
  await galleryLanding(j);
  await descendTreads(j,gallery,[46,49]);
  expect((await readWatermark(page)).visited).not.toContain(sill);
  const arrived=await dropAcross(j,sill);
  expect(arrived).toMatchObject({room:sill,feet:2,ground:true,...dry,shape:'1/1/1',roof:Array(4).fill(T.EMPTY),
    coins:37,items:receipts,mark:0,lamp:false});
  await j.capture(info,'144-real-Gallery-e657-arrival-without-using-the-lamp-or-dash');
  await descendTreads(j,sill,[5,8,11]);
  await j.drive([L],120);
  const left=await readWatermark(page,true);
  expect(left).toMatchObject({room:sill,feet:11,ground:true,...dry,neighbor:null});
  expect(left.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:archGate,closed:true})]));
  expect(left.visited).not.toContain(arch);
  await j.walk(14.5,.22);await ascendTreads(j,sill,[8,5,2]);
  await j.through([J],gallery,90);await j.drive([],17);
  const returned=await readWatermark(page,true);
  expect(returned).toMatchObject({room:gallery,ground:true,...dry,coins:37,items:receipts,mark:0});
  expect([43,46,49]).toContain(returned.feet);
  await ascendTreads(j,gallery,[46,43].filter(f=>f<returned.feet));await j.walk(23.5,.25);
  await j.stand(gallery,43);
  await j.capture(info,'144-real-e658-return-reaches-original-Gallery-floor');
});

for(const [have,missing] of [['double','light'],['light','double']] as const){
  test('144: реальный нижний затвор Галереи требует оба навыка, одного '+have+' недостаточно',async({page},info)=>{
    test.setTimeout(75000);
    const j=await sillBoot(page,{room:gallery,saveId:gallery,visited:[gallery],abilities:[have],flags:{['ab:'+missing]:1}});
    await j.boot();await galleryLanding(j);
    await descendTreads(j,gallery,[46,49]);
    await j.drive([D,J],70);await j.drive([],14);
    const blocked=await readWatermark(page,true);
    expect(blocked).toMatchObject({room:gallery,ground:true,...dry,neighbor:null,mark:0,sillRoof:Array(4).fill(T.EMPTY),
      coins:37,items:receipts,abilities:[have],flags:{['ab:'+missing]:1}});
    expect(blocked.feet).toBeGreaterThanOrEqual(49);
    expect(blocked.feet).toBeLessThanOrEqual(50);
    expect(blocked.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:galleryGate,closed:true})]));
    expect(blocked.visited).not.toContain(sill);
    await j.capture(info,'144-closed-Gallery-roof-with-only-'+have);
  });
}

test('144: действительная старая отметка решётки и кошель сохраняют уже оплаченную находку',async({page})=>{
  const known={...archiveProof,[watermark]:1,'old:unrelated':17};
  const j=await sillBoot(page,{room:sill,saveId:sill,visited:[arch,sill],abilities:['double','dash'],coins:91,
    collected:[...receipts,purse],flags:known});
  await j.boot();await j.drive([],38);
  const s=await readWatermark(page,true);
  expect(s).toMatchObject({room:sill,x:sillStart.x,feet:sillStart.floor,ground:true,...dry,coins:91,items:[...receipts,purse],
    checkpoint:sill,mark:1,flags:known,prizes:[]});
  expect(s.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:watermark,closed:false})]));
  await crossArchSill(j,true);await crossArchSill(j);
  expect(await j.save()).toMatchObject({room:sill,saveId:sill,coins:91,collected:[...receipts,purse],flags:known});
});

test('144: неподготовленный архивный адрес не оставляет игрока между двумя запертыми выходами',async({page})=>{
  const old={...proof,...archiveProof,[watermark]:-1,'ab:double':1,'old:unrelated':17};
  const j=await sillBoot(page,{room:sill,saveId:arch,visited:[mirror,resonance,arch,sill],abilities:['dash'],coins:58,
    flags:old});
  await j.boot();await j.drive([],38);
  expect(await readWatermark(page,true)).toMatchObject({room:arch,feet:15,ground:true,...dry,checkpoint:arch,coins:58,
    abilities:['dash'],items:receipts,mark:-1,flags:old});
  expect(await j.save()).toMatchObject({room:arch,saveId:arch,coins:58,collected:receipts,flags:old});
});

test('144: три отзвука имеют разные игровые задержки; неверный порядок и удержание не открывают кассу',async({page},info)=>{
  test.setTimeout(105000);
  const j=await sillBoot(page,{abilities:['double','dash']});
  await j.boot();await approachArchDock(j);await crossArchSill(j);await toPlateRoom(j);
  await watchSillEchoes(page);
  const first=await hearPlate(j,plateXs[0]);
  expect(first).toMatchObject({room:sill,feet:37,ground:true,...dry,mark:0,coins:37,toast:'Oak',
    gates:expect.arrayContaining([expect.objectContaining({flag:watermark,closed:true})]),
    prizes:[{dead:false,light:false}]});
  await j.drive([],2);await j.drive([U],52);
  expect((await sillEchoes(page)).filter(e=>e.volume===.7)).toHaveLength(2); // two presses, not a stream on hold
  expect((await readWatermark(page)).mark).toBe(0);
  const wrong=await hearPlate(j,plateXs[1]);await j.drive([],50);
  expect(wrong).toMatchObject({mark:0,coins:37,items:receipts,toast:'The knocks overlapped. It is quiet again.'});
  expect((await j.save()).flags[watermark]??0).toBe(0);
  for(const [i,name] of [[2,'Copper'],[0,'Oak'],[1,'The bolt answered behind the bars.']] as const){
    const from=(await sillEchoes(page)).length;
    const after=await hearPlate(j,plateXs[i]);
    expect(after).toMatchObject({toast:name,mark:i===1?1:0,coins:37,items:receipts,prizes:[{dead:false,light:false}]});
    await j.drive([],10);
    if(i===2)await j.capture(info,'144-low-flashes-copper-pulse-before-its-later-echo');
    await j.drive([],45);
    const [knock,echo]=await sillEchoes(page).then(events=>events.slice(from));
    expect(knock?.volume).toBe(.7);
    expect(echo?.volume).toBe(.32);
    expect(echo?.pitch).toBe(knock?.pitch);
    expect(echo!.t-knock!.t).toBe([28,42,14][i]);
  }
  const after=await readWatermark(page,true);
  expect(after.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:watermark,closed:false})]));
  expect(after.prizes).toMatchObject([{dead:false,light:false}]);
  expect(await j.save()).toMatchObject({room:arch,saveId:arch,flags:{[watermark]:1},coins:37,collected:receipts});
  await fromPlateRoom(j);await crossArchSill(j,true);
  await j.boot();
  expect(await readWatermark(page)).toMatchObject({room:arch,mark:1,coins:37,items:receipts});
});

test('144: двойной прыжок и рывок дают честный доступ к запертой нише и +32 только за намеренный заход',async({page},info)=>{
  test.setTimeout(140000);
  const j=await sillBoot(page,{abilities:['double','dash','light']});
  await j.boot();await approachArchDock(j);await crossArchSill(j);await toPlateRoom(j);
  for(const i of [2,0,1] as const){await hearPlate(j,plateXs[i]);await j.drive([],50);}
  expect(await readWatermark(page,true)).toMatchObject({mark:1,coins:37,items:receipts});
  expect(await j.save()).toMatchObject({flags:{[watermark]:1},coins:37,collected:receipts});
  await alignSillLaunch(j);
  await j.capture(info,'144-spike-bed-and-walled-gauge-ledge-before-moving');
  const jump=await sillJump(j,51);
  expect(jump.pose).toMatchObject({room:sill,feet:32,ground:true,...dry,coins:37,items:receipts,mark:1});
  expect(jump.pose.x).toBeGreaterThanOrEqual(21);
  expect(jump.pose.x).toBeLessThan(24.65);
  await j.drive([],9);
  const overlook=await readWatermark(page,true);
  expect(overlook).toMatchObject({coins:37,items:receipts,prizes:[{dead:false,light:false}]});
  await j.capture(info,'144-native-combo-high-ledge-before-body-enters-hidden-niche');
  await j.walk(27.5,.24);await j.drive([],16);
  expect(await readWatermark(page,true)).toMatchObject({room:sill,feet:32,ground:true,...dry,coins:69,items:[...receipts,purse],mark:1});
  expect(await j.save()).toMatchObject({room:arch,saveId:arch,flags:{[watermark]:1},coins:69,collected:[...receipts,purse]});
  await j.capture(info,'144-intentional-legacy-purse-physical-pickup');
  await returnFromSillLip(j);await fromPlateRoom(j);await crossArchSill(j,true);
  await j.capture(info,'144-return-from-the-spikes-and-reward-back-at-Arch');
  await j.boot();
  expect(await readWatermark(page)).toMatchObject({room:arch,coins:69,items:[...receipts,purse],mark:1});
  await approachArchDock(j);await crossArchSill(j);
  expect(await readWatermark(page,true)).toMatchObject({room:sill,coins:69,items:[...receipts,purse],mark:1,prizes:[]});
  await crossArchSill(j,true);
});

test('144: у реальной закрытой решётки Чарог и удары не показывают и не выдают монеты',async({page},info)=>{
  test.setTimeout(110000);
  const j=await sillBoot(page);
  await j.boot();await approachArchDock(j);await crossArchSill(j);await toPlateRoom(j);await alignSillLaunch(j);
  const attempt=await sillJump(j,51);
  expect(attempt.pose).toMatchObject({room:sill,feet:32,ground:true,...dry});
  await j.drive([R],24);
  const closed=await readWatermark(page,true);
  expect(closed.x).toBeCloseTo(23.6875,2);
  expect(closed).toMatchObject({room:sill,feet:32,ground:true,...dry,mark:0,coins:37,items:receipts,
    prizes:[{dead:false,light:false}],gates:expect.arrayContaining([expect.objectContaining({flag:watermark,closed:true})])});
  await j.capture(info,'144-closed-gauge-no-glow-from-the-coin-pocket');
  for(let i=0;i<3;i++){await j.drive([R,'KeyX','KeyV'],2);await j.drive([],30);}
  const attacked=await readWatermark(page,true);
  expect(attacked).toMatchObject({room:sill,x:closed.x,feet:32,...dry,coins:37,items:receipts,mark:0,prizes:[{dead:false,light:false}]});
  await returnFromSillLip(j);await fromPlateRoom(j);await crossArchSill(j,true);
  expect(await j.save()).toMatchObject({room:arch,saveId:arch,coins:37,collected:receipts});
});

test('144: без Чарога выход из Порога в Галерею остаётся физически закрыт, обратный ход работает',async({page})=>{
  test.setTimeout(90000);
  const j=await sillBoot(page,{abilities:['double','dash'],flags:{'ab:light':1}});
  await j.boot();await approachArchDock(j);await crossArchSill(j);
  await j.walk(14.5,.22);await ascendTreads(j,sill,[8,5]);
  // The horizontal shutter leaves only 16px above f2 when shut. Verify an
  // actual jump meets its underside, then settles on the next dry f5 board.
  let head=60;
  await page.keyboard.down(J);
  try{
    for(let i=0;i<35;i++){await j.drive([],1);head=Math.min(head,(await readWatermark(page)).top);}
  }finally{await page.keyboard.up(J);}
  await j.drive([],19);
  const roof=await readWatermark(page,true);
  expect(roof).toMatchObject({room:sill,feet:5,ground:true,...dry,neighbor:null,mark:0,flags:{'ab:light':1}});
  expect(head).toBeCloseTo(1,2);
  expect(roof.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:galleryGate,closed:true})]));
  expect(roof.visited).not.toContain(gallery);
  await descendTreads(j,sill,[8,11]);await crossArchSill(j,true);
});

for(const [label,dashAt] of [['ранний',24],['поздний',58]] as const){
  test('144: '+label+' рывок над реальными шипами не заменяет рабочий момент',async({page},info)=>{
    test.setTimeout(95000);
    const j=await sillBoot(page,{abilities:['double','dash']});
    await j.boot();await approachArchDock(j);await crossArchSill(j);await toPlateRoom(j);await alignSillLaunch(j);
    const attempt=await sillJump(j,dashAt);
    expect(attempt.pose.ground&&attempt.pose.feet===32&&attempt.pose.x>=21).toBe(false);
    await j.drive([],80);
    const safe=await readWatermark(page,true);
    expect(safe).toMatchObject({room:sill,feet:37,ground:true,clip:false,wet:false,deaths:0,mark:0,coins:37,items:receipts});
    expect(safe.x).toBeLessThan(12);
    expect(safe.hp).toBeGreaterThanOrEqual(4);
    await j.capture(info,'144-native-keyboard-'+String(dashAt)+'-miss-recovery');
  });
}

test('144: доверенные два пальца различают ранний, точный и поздний рывки на настоящем уступе',async({browser,baseURL},info)=>{
  test.setTimeout(190000);
  const ctx=await browser.newContext({baseURL,isMobile:true,hasTouch:true,viewport:{width:667,height:375},deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await sillBoot(page,{abilities:['double','dash']},'tg');
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const t=new FannTouch(page,await ctx.newCDPSession(page));
    for(const [tag,dashAt,success] of [['early',24,false],['on-time',51,true],['late',58,false]] as const){
      await j.boot();await approachArchDock(j);await crossArchSill(j);await toPlateRoom(j);await alignSillLaunch(j);
      const before=await audit();
      // Touch contacts remain real throughout; deterministic frame ticks simply
      // keep host renderer scheduling from becoming part of the timing puzzle.
      await t.stick(43,0);await t.button('jump');await t.mask(BIT.right|BIT.jump);
      const first=tag==='early'?19:20;
      await j.drive([],first);
      await t.release(false,n=>j.drive([],n));
      await t.stick(43,0);await t.button('jump');await t.mask(BIT.right|BIT.jump);
      await j.drive([],1);expect((await readWatermark(page)).doubled).toBe(false);
      await j.drive([],dashAt-first-5);
      await t.release(false,n=>j.drive([],n));
      await t.stick(43,0);await t.button('dash');await t.mask(BIT.right|BIT.dash);
      await j.drive([],1);
      let live=await readWatermark(page);
      for(let n=0;n<42&&live.hp===5&&!(live.ground&&live.feet===32);n++){
        await j.drive([],1);live=await readWatermark(page);
      }
      await t.release(false,n=>j.drive([],n));await j.drive([],59);
      const pose=await readWatermark(page,true);
      expect(pose).toMatchObject({room:sill,ground:true,clip:false,wet:false,deaths:0,lang:'tg',coins:37,mark:0});
      if(success){
        expect(pose).toMatchObject({feet:32,hp:5});
        expect(pose.x).toBeGreaterThan(21);
      }else{
        expect(pose.feet).toBe(37);
        expect(pose.x).toBeLessThan(12);
        expect(pose.hp).toBeGreaterThanOrEqual(4);
      }
      const after=await audit();
      expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:2});
      expect(after.trusted.pointerdown-(before.trusted.pointerdown??0)).toBeGreaterThanOrEqual(6);
      await j.capture(info,'144-trusted-touch-'+tag+'-on-real-sill');
      if(success){await returnFromSillLip(j);await fromPlateRoom(j);await crossArchSill(j,true);}
    }
  }finally{await ctx.close();}
});

test('144: пять настоящих падений на шипы возвращают к ранее выбранному самовару, в том числе после Continue',async({page},info)=>{
  test.setTimeout(100000);
  const j=await sillBoot(page,{abilities:['double','dash']});
  await j.boot();await approachArchDock(j);await crossArchSill(j);await toPlateRoom(j);
  for(let life=5;life>0;life--){
    const ready=await alignSillLaunch(j);
    expect(ready).toMatchObject({hp:life,deaths:0,mark:0});
    // Ordinary deliberate walk-off, entirely real spike invulnerability/recovery.
    await page.keyboard.down(R);
    let hit=ready;
    try{
      for(let i=0;i<65&&hit.hp===life&&hit.deaths===0;i++){
        await j.drive([],1);hit=await readWatermark(page);
      }
    }finally{await page.keyboard.up(R);}
    expect(hit.hp).toBeLessThan(life);
    if(life>1){
      expect(hit).toMatchObject({room:sill,hp:life-1,deaths:0});
      await j.drive([],95);
    }
  }
  for(let i=0;i<14&&(await readWatermark(page)).room!==arch;i++)await j.drive([],25);
  await j.drive([],35);
  const home=await readWatermark(page,true);
  expect(home).toMatchObject({room:arch,feet:15,x:31.5,ground:true,wet:false,clip:false,hp:5,deaths:1,checkpoint:arch,mark:0,items:receipts});
  await j.capture(info,'144-real-spike-death-restores-previous-Arch-samovar');
  const afterDeath=await j.save();
  expect(afterDeath).toMatchObject({room:arch,saveId:arch,deaths:1,collected:receipts});
  expect(afterDeath.flags[watermark]??0).toBe(0);
  await j.boot();await j.drive([],38);
  expect(await readWatermark(page)).toMatchObject({room:arch,feet:15,x:31.5,ground:true,wet:false,hp:5,deaths:1,mark:0,items:receipts});
  expect(await j.save()).toEqual(afterDeath);
});
