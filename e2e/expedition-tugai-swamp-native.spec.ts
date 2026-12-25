import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {healthy} from './fixtures/camp-native';
import {camp,poplars,postal,survey} from './fixtures/poplars-native';
import {
  bridge,campFromDrop127,campIntoSwamp127,campToDrop127,earnArzuMap127,fork,groveIntoSwamp127,
  heart,reachWet127,readSwamp,reeds,swamp,swampBackToCamp127,swampBackToGrove127,swampBoot,swampDryUnder127,swampFromDryUnder127,swampRoofDrop127,trail,trailPaint127,wetFishAppears127,wetSwampEscape127,whisper,
} from './fixtures/swamp-native';
import {D,J,L,R,U,V} from './fixtures/well-native';
import {hopToward} from './fixtures/road-native';

test.use({serviceWorkers:'block'});

test('Swamp • old ranger camp descent, safe dry reach and full ordinary return without a movement ability',async({page},info)=>{
  test.setTimeout(105_000);
  const j=await swampBoot(page,camp,{abilities:[],flags:{[survey]:1,[postal]:0}});
  await j.boot();
  const before=await readSwamp(page);
  expect(before).toMatchObject({room:camp,abilities:[],flags:{[survey]:1,[postal]:0},solid:{camp:false,campWhisper:false},whisperGate:[{flag:'all:design:discover_t_whisper,ab:swim',closed:true}]});
  await campIntoSwamp127(page,j);
  expect(await readSwamp(page)).toMatchObject({room:swamp,solid:{swampCamp:false,swampGrove:false,swampFork:false,swampWhisper:false},whisperGate:[{flag:'design:discover_t_whisper',closed:true}],
    abilities:[],coins:before.coins,shards:before.shards,...healthy});
  await j.capture(info,'127-real-camp-roof-to-swamp-arrival-with-no-kit');
  await swampRoofDrop127(j);
  await j.walk(34.5,.23);
  await j.stand(swamp,11);
  await j.capture(info,'127-dry-ordinary-swamp-lane-no-health-or-breath-cost');
  const dry=await readSwamp(page);
  expect(dry).toMatchObject({collected:before.collected,shards:before.shards,heart:{hidden:true},...healthy});
  await swampBackToCamp127(j);
  await j.capture(info,'127-ordinary-swamp-to-camp-receiving-shelf');
  await campFromDrop127(page,j,()=>j.capture(info,'127-actual-f43-Camp-brace-on-ordinary-climb-back'));
  expect(await readSwamp(page)).toMatchObject({room:camp,abilities:[],flags:before.flags,coins:before.coins,collected:before.collected,
    ...healthy});
});

test('Swamp • real Grove east detour across the dry bank and never discloses or grants the heart on the main route',async({page},info)=>{
  const j=await swampBoot(page,poplars,{abilities:[]});
  await j.boot();
  await groveIntoSwamp127(j);
  expect(await readSwamp(page)).toMatchObject({room:swamp,heart:{hidden:true},abilities:[],...healthy});
  await j.capture(info,'127-true-grove-to-swamp-dry-entrance');
  await j.walk(22.5,.22);
  await j.stand(swamp,11);
  await swampBackToGrove127(j);
  expect(await readSwamp(page)).toMatchObject({room:poplars,abilities:[],coins:41,shards:0,...healthy});
  expect((await readSwamp(page)).collected).not.toContain(heart);
  await j.capture(info,'127-dry-swamp-to-grove-reciprocal');
});

test('Swamp • negative historical route and true Dash cannot force the locked Fork, Whisper or Arzu’s map',async({page},info)=>{
  const j=await swampBoot(page,camp,{abilities:['dash','double','light','pogo','swim','wall','hook'],
    flags:{[survey]:0,[bridge]:1,[reeds]:1,[trail]:-1,'design:discover_t_whisper':true as unknown as number}});
  await j.boot();
  await campIntoSwamp127(page,j);
  await swampRoofDrop127(j);
  await j.walk(99.5,.25);
  expect(await trailPaint127(page)).toBe(false);
  await j.capture(info,'127-unproven-route-has-no-published-map-board');
  await j.drive([R],85);
  const held=await readSwamp(page);
  expect(held).toMatchObject({room:swamp,solid:{swampFork:false,swampWhisper:false},whisperGate:[{flag:'design:discover_t_whisper',closed:true}],flags:{[survey]:0},forkGate:true,...healthy});
  await j.drive([],10);
  await j.drive([R,'KeyC'],1);
  expect((await readSwamp(page)).dashCd).toBeGreaterThan(held.dashCd);
  await j.drive([R],40);
  const dash=await readSwamp(page);
  expect(dash).toMatchObject({room:swamp,solid:{swampFork:false,swampWhisper:false},whisperGate:[{flag:'design:discover_t_whisper',closed:true}],flags:held.flags,coins:held.coins,writes:held.writes,...healthy});
  for(const future of [fork,whisper]){
    expect(dash.visits).not.toContain(future);
    expect(dash.preview).not.toBe(future);
  }
  await j.capture(info,'127-stale-survey-keeps-the-new-real-grille-closed-even-with-dash');
});

test('Swamp • real last-line Arzu map, legitimate historic trail unlocks the new dry Fork but not Whisper',async({page},info)=>{
  const j=await swampBoot(page,camp,{abilities:['dash','double','light','pogo','swim','wall','hook'],flags:{[survey]:0,[bridge]:1,[reeds]:1,[trail]:1}});
  await j.boot();
  const old=await readSwamp(page);
  await earnArzuMap127(page,j);
  const accepted=await readSwamp(page);
  expect(accepted).toMatchObject({flags:{[survey]:1,[bridge]:1,[reeds]:1,[trail]:1},coins:old.coins,writes:old.writes+1});
  await campIntoSwamp127(page,j);
  await swampRoofDrop127(j);
  await j.walk(99.5,.23);
  await j.stand(swamp,11);
  const before=await readSwamp(page);
  expect(before).toMatchObject({room:swamp,solid:{swampFork:false,swampWhisper:false},whisperGate:[{flag:'design:discover_t_whisper',closed:true}],coins:old.coins,
    flags:accepted.flags,...healthy});
  expect(await trailPaint127(page)).toBe(true);
  await j.capture(info,'127-legitimate-old-route-note-without-a-future-door');
  await j.drive([U],1);
  const after=await readSwamp(page);
  expect(after).toMatchObject({modal:null,flags:before.flags,writes:before.writes,coins:before.coins});
  await j.through([R],fork,160);
  await j.drive([],20);
  expect(await readSwamp(page)).toMatchObject({room:fork,flags:accepted.flags,...healthy});
  await j.through([L],swamp,160);
  await j.drive([],20);
  expect(await readSwamp(page)).toMatchObject({room:swamp,solid:{swampFork:false,swampWhisper:false},whisperGate:[{flag:'design:discover_t_whisper',closed:true}],forkGate:false,...healthy});
});

test('Swamp • trusted one-thumb movement descends the actual Camp aperture in Tajik slot emulation',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await swampBoot(page,camp,{abilities:[]},'tg');
    await j.boot();
    await campToDrop127(page,j);
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const old=await audit();
    const t=new FannTouch(page,await ctx.newCDPSession(page));
    const advance=(n:number)=>j.drive([],n);
    await t.stick(0,48);
    await t.mask(BIT.down);
    for(let i=0;i<18&&(await readSwamp(page)).room!==swamp;i++)await advance(6);
    await t.release(false,advance);
    await j.drive([],22);
    expect(await readSwamp(page)).toMatchObject({room:swamp,abilities:[],...healthy});
    const after=await audit();
    expect(after).toMatchObject({synthetic:0,keyboard:old.keyboard,maxActive:1});
    expect(after.trusted.pointerdown??0).toBeGreaterThan(old.trusted.pointerdown??0);
    await j.capture(info,'127-trusted-one-thumb-from-ranger-camp-to-swamp');
  }finally{await ctx.close();}
});

test('Swamp • a no-kit slip into the actual shallows can be recovered on either dry bank',async({page},info)=>{
  const j=await swampBoot(page,poplars,{abilities:[]});
  await j.boot();
  await groveIntoSwamp127(j);
  for(const [from,to] of [[32.5,29.5],[35.5,38.5]] as const){
    await j.walk(from,.2);
    // stepDown's dry assertion is for planks, not a flooded bottom.
    await j.drive([D,J],1);
    await j.drive([],33);
    expect(await readSwamp(page)).toMatchObject({room:swamp,feet:14,grounded:true,wet:true,air:600,
      abilities:[],hp:5,deaths:0});
    await j.capture(info,'127-real-shallow-miss-'+from);
    await hopToward(page,j,swamp,to,11);
    expect(await readSwamp(page)).toMatchObject({feet:11,...healthy});
  }
  await swampBackToGrove127(j);
});

test('Swamp • ordinary dry detour then deliberate side pickup preserves the exact heart key and no-repeat old save',async({page},info)=>{
  test.setTimeout(300_000);
  const j=await swampBoot(page,camp,{abilities:['light'],amulets:['sense'],equipped:['sense']});
  await j.boot();
  const old=await readSwamp(page);
  await campIntoSwamp127(page,j);
  await swampRoofDrop127(j);
  await swampDryUnder127(j);
  await j.walk(83.5,.23);
  await j.drive([V],52);
  const sealed=await readSwamp(page);
  expect(sealed).toMatchObject({room:swamp,lighting:true,sense:true,heart:{hidden:true}});
  expect(sealed.fakeAlpha).toBeGreaterThan(.999);
  await j.capture(info,'127-true-orange-lamp-exterior-no-open-fake-wall');
  await j.walk(82,.23);
  await j.drive([V],52);
  const concealed=await readSwamp(page);
  expect(concealed).toMatchObject({room:swamp,lighting:true,sense:true,heart:{hidden:true},coins:old.coins,shards:old.shards,...healthy});
  expect(concealed.collected).not.toContain(heart);
  await j.capture(info,'127-lit-early-fade-before-valid-body-entry-hides-the-old-shard');
  await j.walk(79.75,.20);
  const inside=await readSwamp(page);
  expect(inside).toMatchObject({heart:{hidden:false},shards:old.shards,...healthy});
  await j.capture(info,'127-deliberate-body-entry-reveals-the-old-shard');
  await j.walk(76.5,.20);
  const found=await readSwamp(page);
  expect(found).toMatchObject({heart:null,shards:old.shards+1,coins:old.coins,writes:concealed.writes+1});
  expect(found.collected.filter(k=>k===heart)).toHaveLength(1);
  await j.capture(info,'127-actual-contact-grants-original-shard-once');
  await swampFromDryUnder127(page,j);
  await swampBackToCamp127(j);
  expect(await readSwamp(page)).toMatchObject({room:camp,heart:null,shards:found.shards,...healthy});
  await j.boot();
  await campIntoSwamp127(page,j);
  await swampRoofDrop127(j);
  await swampDryUnder127(j);
  await j.walk(76.5,.2);
  const recovered=await readSwamp(page);
  expect(recovered).toMatchObject({heart:null,shards:found.shards,coins:old.coins,abilities:['light']});
  expect(recovered.collected.filter(k=>k===heart)).toHaveLength(1);
});

test('Swamp • imported original heart and completed ranger receipt stay without spawning or payout',async({page},info)=>{
  const j=await swampBoot(page,swamp,{flags:{[survey]:2,[bridge]:0,[reeds]:0,[trail]:0},heartShards:1,collected:[heart],coins:117});
  await j.boot();
  const old=await readSwamp(page);
  expect(old).toMatchObject({room:swamp,saveId:swamp,flags:{[survey]:2,[bridge]:0,[reeds]:0,[trail]:0},
    heart:null,shards:1,coins:117,...healthy});
  expect(await trailPaint127(page)).toBe(true);
  await swampBackToCamp127(j);
  const back=await readSwamp(page);
  expect(back).toMatchObject({room:camp,coins:117,flags:old.flags,collected:[heart],shards:1,...healthy});
  await j.capture(info,'127-old-shard-and-completed-receipt-survive-a-real-return');
});

for(const [shore,dir] of [['west',L],['east',R]] as const){
  test('Swamp • an actual Fish warns in water and a timely real stroke escapes '+shore+' without damage',async({page},info)=>{
    test.setTimeout(90_000);
    const j=await swampBoot(page,camp,{abilities:['swim']});
    await j.boot();
    await campIntoSwamp127(page,j);
    await swampRoofDrop127(j);
    const told=await wetFishAppears127(page,j,dir);
    expect(told.now).toMatchObject({fish:[{state:1,tell:22}],wet:true,hp:5,deaths:0});
    await j.capture(info,'127-underwater-fish-warning-before-the-'+shore+'-escape');
    const escaped=await wetSwampEscape127(page,j,dir);
    expect(escaped.shore).toMatchObject({wet:false,grounded:true,abilities:['swim'],hp:5,deaths:0});
    expect(escaped.minimum).toBeGreaterThan(0);

    if(dir===L){
      expect(escaped.shore.x).toBeLessThan(100.4);
      expect(Math.min(told.minimum,escaped.minimum)).toBe(600);
    }else{
      expect(escaped.shore.x).toBeGreaterThan(107.3);
      expect(Math.min(told.minimum,escaped.minimum)).toBeLessThan(600);
    }
    await j.drive([],66);
    const air=await readSwamp(page);
    expect(air).toMatchObject({wet:false,headWet:false,air:600,hp:5,deaths:0});
    expect(air.fish).toHaveLength(1);
    await j.capture(info,'127-real-dry-air-after-the-'+shore+'-escape');
  });
}

test('Swamp • sustained actual dive spends most of the meter, then ordinary air fully restores it',async({page},info)=>{
  test.setTimeout(125_000);
  const j=await swampBoot(page,camp,{abilities:['swim']});
  await j.boot();
  await campIntoSwamp127(page,j);
  await swampRoofDrop127(j);
  await wetFishAppears127(page,j);
  // The warning tests above retain the live Fish. Here normal attacks first
  // clear the optional pond so actual low-air can be isolated from combat.
  for(let i=0;i<17;i++){
    const state=await readSwamp(page),fish=state.fish[0];
    if(!fish)break;
    const dir=fish.x<state.x?L:R;
    if(Math.abs(fish.y-state.y)>.4)await j.drive([fish.y<state.y?U:D],4);
    await j.drive([dir],Math.min(8,Math.max(1,Math.floor((Math.abs(fish.x-state.x)-.4)*5))));
    await j.drive([dir,'KeyX'],1);
    await j.drive([],20);
  }
  const cleared=await readSwamp(page);
  expect(cleared.fish).toEqual([]);
  expect(cleared).toMatchObject({room:swamp,alive:true,deaths:0,abilities:['swim']});
  const low=await reachWet127(page,j,[D],s=>s.headWet&&s.air<=210,565,24);
  expect(low.now).toMatchObject({wet:true,headWet:true,alive:true,deaths:0});
  expect(low.minimum).toBeGreaterThan(150);
  console.log('127 natural oxygen before ascent',low.minimum,'/600');
  await j.capture(info,'127-paid-actual-low-oxygen-after-clearing-the-pond');
  const exposed=await wetSwampEscape127(page,j,R);
  expect(exposed.minimum).toBeGreaterThan(40);
  console.log('127 natural minimum oxygen through surfacing',exposed.minimum,'/600');
  await j.drive([],75);
  expect(await readSwamp(page)).toMatchObject({room:swamp,wet:false,headWet:false,air:600,alive:true,deaths:0});
  await j.capture(info,'127-native-dry-bank-refills-actual-depleted-oxygen');
});
