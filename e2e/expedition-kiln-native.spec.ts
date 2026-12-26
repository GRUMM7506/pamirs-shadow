import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {dropLine,lineAt,lineInventory,lineRead,riseLine} from './fixtures/line-native';
import {verifyBlocked} from './fixtures/flume-native';
import {J,L,R,V} from './fixtures/well-native';
import {
  CANCEL,FACE_GAUGE,FACE_KILN,GAUGE,GONG,KILN,KILN_STAMP,RIM,STAMP,chamberHistory,depleteOwnedLight,enterKiln,fightKiln,gaugeBellToKilnMouth,
  gaugeOldWetToUpperBell,groundedKilnUp,kilnBattle,kilnBoot,kilnPhysical,leaveKiln,waitKiln,watchKiln,
} from './fixtures/kiln-native';

test.use({serviceWorkers:'block'});
test.setTimeout(180_000);

test('165 Kiln: genuine Gauge submersion and dry upper recovery, owned Light at zero, dormant entry and real return',async({page},info)=>{
  const j=await kilnBoot(page);
  await j.boot();const initial=await lineAt(j,GAUGE,65);
  expect(initial.visits).not.toContain(KILN);
  await gaugeOldWetToUpperBell(j);
  expect(await kilnPhysical(page)).toMatchObject({room:GAUGE,feet:31,air:600,wet:false,oldRope:true});
  await j.capture(info,'165-native-upper-bell-dry-and-refilled-from-low-air');
  await depleteOwnedLight(j);
  await gaugeBellToKilnMouth(j);
  const bank=await kilnPhysical(page,true);
  expect(bank).toMatchObject({room:GAUGE,feet:28,wet:false,light:0,activeLighting:false,ownsLight:true,
    boundary:Array(5).fill(T.EMPTY),preview:KILN});
  expect(bank.gates).toContainEqual(expect.objectContaining({x:0,y:23,w:1,h:5,closed:false}));
  expect(bank.visits).not.toContain(KILN);
  await j.capture(info,'165-gauge-perch-and-authorized-open-lip-without-Charog-charge');
  await enterKiln(j);
  await j.walk(GONG,.22);await j.drive([],100);
  expect(await kilnPhysical(page,true)).toMatchObject({room:KILN,feet:11,wet:false,hp:5,light:0,locked:false,futureRim:Array(4).fill(T.EMPTY),gates:expect.arrayContaining([expect.objectContaining({flag:'all:ab:light,boss:bronze',x:13,y:0,w:4,h:1,closed:false})]),
    fakeRim:false,generic:[],flash:false,sound:0,saveId:GAUGE});
  expect((await lineRead(page)).flags).toEqual(initial.flags);
  expect(await kilnBattle(page)).toMatchObject({phase:'idle',wave:[],bolts:[],stamp:0});
  await j.capture(info,'165-real-safe-Kiln-first-visit-gong-not-started');
  await j.walk(57.5,.20);await lineAt(j,KILN,11);
  for(const floor of [14,17,20,23])await dropLine(j,KILN,floor);
  await j.walk(45.5,.20);await lineAt(j,KILN,23);
  await j.capture(info,'165-lower-dry-refuge-both-piers-no-active-trial');
  await j.walk(37.5,.20);
  for(const floor of [20,17,14,11])await riseLine(j,KILN,floor);
  await leaveKiln(j);
  expect(await kilnPhysical(page,true)).toMatchObject({room:GAUGE,feet:28,light:0,ownsLight:true,wet:false,hp:5,deaths:0,oldRope:true});
  await j.capture(info,'165-real-dry-Kiln-return-settled-after-fade');
  await j.walk(14.5,.20);await lineAt(j,GAUGE,28);
  await dropLine(j,GAUGE,31);
  const done=await lineAt(j,GAUGE,31);
  expect(done.visits).toContain(KILN);expect(done.visits).not.toContain(RIM);
  expect(done.flags).toEqual(initial.flags);
  expect(lineInventory(done)).toEqual(lineInventory(initial));
});

test('165 Kiln: raw Light and real Star Aura never replace the owned skill across either live shutter',async({page},info)=>{
  const j=await kilnBoot(page,KILN,{saveId:GAUGE,abilities:['swim','double'],visited:[...chamberHistory,KILN],
    flags:{'ab:light':1,'design:west':1,'boss:bronze':1}},true);
  await j.boot();expect((await kilnPhysical(page)).room).not.toBe(KILN);
  expect(await kilnPhysical(page)).toMatchObject({ownsLight:false,star:true});
  // Scoped direct poses solely for otherwise unreachable negative faces.
  await verifyBlocked(j,{room:GAUGE,x:4.5,feet:28,input:[L],side:'left',gate:FACE_GAUGE,other:KILN});
  const gauge=await kilnPhysical(page,true);
  expect(gauge).toMatchObject({boundary:Array(5).fill(T.EMPTY),ownsLight:false,star:true,flags:{'ab:light':1}});
  expect(gauge.preview).not.toBe(KILN);
  await j.drive([V],24);await j.capture(info,'165-gauge-shutter-still-closed-with-Star-Aura');
  await verifyBlocked(j,{room:KILN,x:84.5,feet:11,input:[R],side:'right',gate:FACE_KILN,other:GAUGE});
  const kiln=await kilnPhysical(page,true);
  expect(kiln.boundary).toEqual(Array(5).fill(T.EMPTY));
  expect(kiln.preview).not.toBe(GAUGE);
  await j.capture(info,'165-kiln-shutter-still-closed-with-Star-Aura');
});

test('165 Kiln: genuine known old return is dry; an address alone and Bronze do not invent a visit',async({page,browser,baseURL})=>{
  const j=await kilnBoot(page,KILN,{saveId:GAUGE,visited:[...chamberHistory,KILN]});
  await j.boot();const safe=await lineAt(j,KILN,11);
  expect(safe.x).toBeCloseTo(84.5,1);
  await j.drive([J],35);await j.drive([],110);
  expect(await kilnPhysical(page)).toMatchObject({room:KILN,feet:11,hp:5,locked:false,futureRim:Array(4).fill(T.EMPTY),gates:expect.arrayContaining([expect.objectContaining({flag:'all:ab:light,boss:bronze',x:13,y:0,w:4,h:1,closed:false})]),fakeRim:false});
  await leaveKiln(j);
  const other=await browser.newContext({baseURL,serviceWorkers:'block'});
  try{
    const p=await other.newPage(),stale=await kilnBoot(p,KILN,{saveId:GAUGE,visited:chamberHistory});
    await stale.boot();
    const s=await kilnPhysical(p);
    expect(s).toMatchObject({room:GAUGE,feet:65,hp:5,wet:false});
    expect(s.visits).not.toContain(KILN);
    expect(s.visits).not.toContain(RIM);
  }finally{await other.close();}
});

test('165 Kiln: fresh lever cancels real crawlers; leaving east or entering lower refuge aborts the clean retry',async({page},info)=>{
  const j=await kilnBoot(page,KILN,{saveId:GAUGE,visited:[...chamberHistory,KILN]});
  await j.boot();const original=await lineAt(j,KILN,11);
  await groundedKilnUp(j,STAMP); // Before a win, actual Up on the empty mount yields nothing.
  expect(await kilnBattle(page)).toMatchObject({phase:'idle',stamp:0,bolts:[]});
  await groundedKilnUp(j,GONG);
  const active=await kilnBattle(page);
  expect(active).toMatchObject({phase:'shadow',stamp:0,locked:false});
  expect(active.wave).toHaveLength(2);expect(active.wave.every(e=>e.hp>0&&!e.dead)).toBe(true);
  await groundedKilnUp(j,CANCEL);
  expect(await kilnBattle(page)).toMatchObject({phase:'idle',wave:[],bolts:[],stamp:0,locked:false,toast:expect.stringMatching(/trial stopped/i)});
  await groundedKilnUp(j,GONG);
  await j.walk(57.5,.20);await j.drive([],4);
  await j.drive(['ArrowDown',J],2);await j.drive([],34);
  expect(await kilnPhysical(page)).toMatchObject({room:KILN,feet:14,grounded:true,wet:false,deaths:0});
  expect(await kilnBattle(page)).toMatchObject({phase:'idle',wave:[],bolts:[],stamp:0,locked:false});
  await riseLine(j,KILN,11);
  expect((await lineRead(page)).writes).toBe(original.writes);
  await groundedKilnUp(j,GONG);
  await leaveKiln(j);await enterKiln(j);
  expect(await kilnBattle(page)).toMatchObject({phase:'idle',wave:[],bolts:[],stamp:0,locked:false});
  const returned=await lineRead(page);
  expect(returned.flags).toEqual(original.flags);
  expect(lineInventory(returned)).toEqual(lineInventory(original));
  expect((await j.save()).flags[KILN_STAMP]).toBeUndefined();
  await j.capture(info,'165-clean-reenter-after-actual-east-retreat');
});

test('165 Kiln: genuine two-wave Normal sword fight, fixed muted cues, one deliberate local stamp and dry exit',async({page},info)=>{
  test.setTimeout(235_000);
  const j=await kilnBoot(page,KILN,{saveId:GAUGE,visited:[...chamberHistory,KILN]});
  await j.boot();const old=await lineAt(j,KILN,11);
  const saved=await j.save();
  await groundedKilnUp(j,GONG);
  await j.walk(59.5,.20);
  const tell=await waitKiln(j,s=>s.wave.some(e=>e.state===1&&e.windup>0),480,1);
  expect(tell.phase).toBe('shadow');
  expect(tell.wave.every(e=>e.touch===0)).toBe(true);
  await j.capture(info,'165-wave-one-quiet-fixed-low-warning');
  const first=await fightKiln(j,'shadow');
  expect(first.kills).toHaveLength(2);
  expect(await kilnBattle(page)).toMatchObject({phase:'intermission',stamp:0,bolts:[]});
  expect((await j.save()).flags[KILN_STAMP]).toBeUndefined();
  await j.capture(info,'165-true-intermission-no-stamp');
  // Use the actual intermission to get inside the short visible bolt lane.
  // The earlier outer approach got knocked to x62, outside its real 173px range.
  await j.walk(56.25,.43);
  await j.drive([],5);
  const lit=await waitKiln(j,s=>s.phase==='lit'&&s.mode==='normal'&&s.ground&&s.feet===11,160,1);
  expect(lit.x).toBeLessThan(61.2);
  const beetle=await waitKiln(j,s=>s.wave.some(e=>e.state===1&&e.windup>0),360,1);
  expect(beetle).toMatchObject({phase:'lit',wave:[{touch:0}],stamp:0});
  await j.capture(info,'165-wave-two-steady-lamplight-and-real-beetle-tell');
  await waitKiln(j,s=>s.bolts.some(b=>!b.dead),120,1);
  const near=await waitKiln(j,s=>s.bolts.some(b=>!b.dead&&(b.x-s.x)*b.vx<0&&Math.abs(b.x-s.x)<2.3),140,1);
  const airborne=await watchKiln(j,[J],26);
  expect(airborne.hp).toBe(near.hp);
  expect(airborne.jumpCleared,JSON.stringify({near,airborne})).toBe(true);
  await watchKiln(j,[],5);
  const second=await fightKiln(j,'lit');
  expect(second.kills).toHaveLength(1);
  expect(await kilnBattle(page)).toMatchObject({phase:'earned',stamp:0,bolts:[],wave:[],locked:false});
  const earned=(await kilnPhysical(page)).writes;
  expect(earned).toBe(old.writes);
  await j.walk(STAMP,.20);await j.drive([],25);
  expect((await j.save()).flags[KILN_STAMP]).toBeUndefined();
  await groundedKilnUp(j,STAMP);
  const toast=await kilnBattle(page);
  expect(toast).toMatchObject({phase:'idle',stamp:1,wave:[],bolts:[]});
  expect(toast.toast).toBe('The bag stamp reads: "For those who brought the clay home whole."');
  const won=await kilnPhysical(page);
  expect(won.writes).toBe(earned+1);
  expect(won.visits).not.toContain(RIM);
  // The historical bosses list is normalized by Continue before the gong;
  // it must remain unchanged in the actual live state on both sides of the trial.
  const withoutGenericHints=(flags:Record<string,number>)=>Object.fromEntries(Object.entries(flags).filter(([key])=>!key.startsWith('hint:')));
  expect(withoutGenericHints(won.flags)).toEqual(withoutGenericHints({...old.flags,[KILN_STAMP]:1}));
  const result=await j.save();
  expect(result).toMatchObject({coins:saved.coins,collected:saved.collected,abilities:saved.abilities,room:saved.room,saveId:GAUGE});
  // Step out of the prompt radius: capture the actual readable message and
  // its stamp with neither the small Up prompt nor initial toast fade over it.
  await j.walk(67.15,.30);await j.drive([],10);
  await j.capture(info,'165-one-earned-local-stamp-no-inventory-or-story-prize');
  await groundedKilnUp(j,STAMP);expect((await kilnPhysical(page)).writes).toBe(won.writes);
  await j.walk(85.5,.22);await j.through([R],GAUGE,105);await j.drive([],24);
  expect(await kilnPhysical(page)).toMatchObject({room:GAUGE,feet:28,wet:false,deaths:0});
  await j.boot();await lineAt(j,KILN,11);
  const prior=(await kilnPhysical(page)).writes;
  expect(await kilnBattle(page)).toMatchObject({phase:'idle',stamp:1,wave:[],bolts:[]});
  await groundedKilnUp(j,STAMP);
  expect((await kilnPhysical(page)).writes).toBe(prior);
  expect((await j.save()).flags[KILN_STAMP]).toBe(1);
  console.log('165 actual two waves',JSON.stringify({first,second,victoryHp:won.hp,hpAtDodge:near.hp}));
});

test('165 Kiln: a live lamplight bolt is disabled immediately by a real lower retreat; no stale stamp',async({page},info)=>{
  const j=await kilnBoot(page,KILN,{saveId:GAUGE,visited:[...chamberHistory,KILN]});
  await j.boot();
  const original=await lineAt(j,KILN,11);
  await groundedKilnUp(j,GONG);
  await fightKiln(j,'shadow');
  await j.walk(57.05,.56);await j.drive([],6);
  await waitKiln(j,s=>s.phase==='lit'&&s.mode==='normal'&&s.ground&&s.feet===11,160,1);
  const lower=await kilnPhysical(page);
  expect(lower).toMatchObject({room:KILN,feet:11,grounded:true,wet:false});
  expect(lower.x).toBeGreaterThan(56.3);expect(lower.x).toBeLessThan(58.67);
  const armed=await waitKiln(j,s=>s.phase==='lit'&&s.mode==='normal'&&s.ground&&s.feet===11&&s.bolts.some(e=>!e.dead&&e.touch>0),360,1);
  expect(armed).toMatchObject({ground:true,feet:11,stamp:0});
  expect(armed.hp).toBeGreaterThan(0);
  expect(armed.bolts).toHaveLength(1);
  await j.capture(info,'165-actual-live-lamplight-bolt-before-deliberate-lower-retreat');
  const done=await watchKiln(j,['ArrowDown',J],23);
  expect(done).toMatchObject({phase:'idle',stamp:0,bolts:[],wave:[],hp:armed.hp,retired:[{dead:true,touch:0}]});
  await j.drive([],12);
  expect(await kilnPhysical(page)).toMatchObject({room:KILN,feet:14,grounded:true,wet:false,deaths:0,writes:original.writes});
  expect((await j.save()).flags[KILN_STAMP]).toBeUndefined();
  await j.capture(info,'165-lower-refuge-after-native-active-projectile-cancel');
});
