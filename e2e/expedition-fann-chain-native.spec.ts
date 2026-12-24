import {expect,test,type Page} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {raw} from './fixtures/fann-sump-native';
import {chainRead,chain,bucket,bellows,drain,siphon,oldBucket,kit,dry,original,oldBosses,oldFlags,L,R,D,U,J,fromBucket,toBucket,
 downChain,upChain,bucketLeftBank,bucketRightBank,winch,name,fresh,capture,until,isolateNone,type Stroke} from './fixtures/fann-chain-native';

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(600_000);
const oldComposite='all:boss:dark,ab:swim,ab:double';
const initial={phase:'idle',progress:0,nameVisible:false};
const readText='Собир. Подменил товарища: у того дома болеет мать.';
const legacyGates=[{x:89,y:108,w:1,h:5},{x:13,y:0,w:4,h:1}];
const expectOldGates=async(page:Page,closed=false)=>{
 expect((await chainRead(page)).gates).toEqual(expect.arrayContaining(legacyGates.map(g=>expect.objectContaining({...g,flag:oldComposite,closed,physical:closed}))));
};

test('184: legal Bucket Continue, dry slow reciprocal, real interrupted counterweight then dry name and ordinary stair return',async({page},info)=>{
 const j=await oldBucket(page),start=await chainRead(page),storage=await raw(page);
 expect(start).toMatchObject({room:bucket,f:113,...dry,...original,abilities:[...kit],bosses:oldBosses,saveId:bucket,lighting:false});
 await expectOldGates(page);
 expect(start.buckets.map(b=>b.x)).toEqual(expect.arrayContaining([71,45,38]));
 expect(start.seam).toEqual(Array(5).fill(T.EMPTY));
 await fromBucket(j);const entry=await chainRead(page,true);
 expect(entry).toMatchObject({room:chain,f:11,...dry,...original,shape:'11/10/10/11',actor:initial,stops:0,seam:Array(5).fill(T.EMPTY),future:Array(5).fill(T.SOLID)});
 expect(entry.gates).toEqual([]);await capture(j,info,'184-real-Bucket-to-Chain-inset-minimum-light',16);
 await toBucket(j);await expectOldGates(page);expect(await chainRead(page)).toMatchObject({room:bucket,f:113,...dry,...original,flags:start.flags});
 await fromBucket(j);await downChain(j,f=>capture(j,info,'184-real-hinged-lower-stair-f'+f,10));const reset=await chainRead(page);
 expect(reset).toMatchObject({room:chain,f:62,...dry,actor:initial});
 await capture(j,info,'184-actual-lower-dry-winch-wet-weight-initial',18);
 expect(reset.actor).toMatchObject({x:27.5,y:61.5});
 // Genuine wrong side: the dry mount does not reveal a submerged name.
 await j.walk(27.5,.22);await j.drive([],3);
 const wade=await chainRead(page);expect(wade).toMatchObject({room:chain,hp:5,air:600,deaths:0,clip:false,actor:initial,wet:true,ground:true,swimming:false});
 await capture(j,info,'184-real-shallow-basin-counterweight-before-movement');
 await j.walk(name,.22);await j.drive([],18);await j.stand(chain,62);
 const premature=await fresh(j,[U],1);expect(premature.actor).toMatchObject(initial);expect(premature.toast).not.toBe(readText);
 await capture(j,info,'184-dry-link-premature-name-unreadable');
 await j.walk(winch,.22);await j.drive([],10);await j.stand(chain,62);
 // Wrong airborne use is ignored; a held key is never a new grounded interaction.
 await j.drive([J],6);await j.drive([U],65);await j.drive([],8);
 expect((await chainRead(page)).actor).toMatchObject(initial);
 const mid=await fresh(j,[U],30,0);expect(mid.actor?.phase).toBe('moving');expect(mid.actor!.progress).toBeGreaterThan(0);expect(mid.actor!.progress).toBeLessThan(1);
 expect(mid.actor!.x).not.toBe(reset.actor!.x);await capture(j,info,'184-true-counterweight-midway-over-water');
 await j.drive([],4);const released=await chainRead(page);expect(released.actor?.phase).toBe('returning');expect(released.actor!.progress).toBeLessThan(mid.actor!.progress);
 await capture(j,info,'184-real-interrupted-winch-reverses');
 await j.drive([U],95);await j.drive([],3);expect((await chainRead(page)).actor).toMatchObject(initial);
 // A second moving attempt fails if the hero leaves the mounted dry station.
 const second=await fresh(j,[U],28,0);expect(second.actor?.phase).toBe('moving');
 await j.drive([R,U],5);const leave=await chainRead(page);expect(leave.actor?.phase).toBe('returning');expect(leave.actor!.progress).toBeLessThan(second.actor!.progress);
 await j.drive([],90);await j.walk(winch,.22);await j.stand(chain,62);expect((await chainRead(page)).actor).toMatchObject(initial);
 await j.drive([],3);await page.keyboard.down(U);
 try{
  await j.drive([],74);const almost=await chainRead(page);
  expect(almost.actor?.phase).toBe('moving');expect(almost.actor?.progress).toBeCloseTo(74/75,5);
  await j.drive([],1);expect((await chainRead(page)).actor).toMatchObject({phase:'docked',progress:1,nameVisible:false});
  await j.drive([],5);
 }finally{await page.keyboard.up(U);}
 await j.drive([],2);const completed=await chainRead(page);expect(completed.actor).toMatchObject({phase:'docked',progress:1,nameVisible:false});
 expect(completed.actor!.x).toBe(39.5);expect(completed.actor!.y).toBe(61.5);expect(completed.actor!.x).toBeGreaterThan(mid.actor!.x);expect(completed.actor!.x).not.toBe(reset.actor!.x);
 expect(completed.toast).not.toBe(readText);await capture(j,info,'184-real-counterweight-at-dry-edge',16);
 // The name cannot be collected through a wall at a distance, or by a held key.
 await fresh(j,[U],20);expect((await chainRead(page)).toast).not.toBe(readText);
 await j.walk(name,.22);await j.drive([],18);await j.stand(chain,62);
 expect((await chainRead(page)).actor?.nameVisible).toBe(true);
 const read=await fresh(j,[U],1);expect(read.toast).toBe(readText);
 expect(read).toMatchObject({room:chain,f:62,...dry,...original,flags:start.flags,bosses:start.bosses,abilities:start.abilities,amulets:start.amulets,light:start.light,saveId:bucket});
 await capture(j,info,'184-grounded-read-real-name-on-dry-link',16);
 await fresh(j,[U],20);expect((await chainRead(page)).toast).toBe(readText);
 await j.walk(56.5,.22);await j.drive([R],75);await j.drive([],12);
 const future=await chainRead(page,true);expect(future).toMatchObject({room:chain,f:62,...dry,future:Array(5).fill(T.SOLID),preview:null});
 expect(future.visits).not.toContain('k_waves');await capture(j,info,'184-Waves-unbuilt-physical-stone');
 await upChain(j);await capture(j,info,'184-true-upper-dry-recovery',12);
 await toBucket(j);const back=await chainRead(page);
 expect(back).toMatchObject({room:bucket,f:113,...dry,...original,flags:start.flags,bosses:start.bosses,abilities:start.abilities,amulets:start.amulets,light:start.light,saveId:bucket});
 await expectOldGates(page);expect(await raw(page)).toBe(storage);
 await capture(j,info,'184-real-return-Bucket-dry-collar',15);
 await bucketRightBank(j);await j.walk(85.5,.22);await j.stand(bucket,113);
 await fromBucket(j);expect((await chainRead(page)).actor).toMatchObject(initial);
 await j.boot();await j.drive([],25);expect(await chainRead(page)).toMatchObject({room:bucket,f:113,...dry,...original,flags:start.flags});
});

test('184: actual old Bucket Dash owned, genuine fast reciprocal transition and original independent gates',async({page},info)=>{
 const j=await oldBucket(page),before=await chainRead(page),storage=await raw(page);
 await fromBucket(j,true);const entered=await chainRead(page);
 expect(entered).toMatchObject({room:chain,f:11,...dry,...original,actor:initial});
 expect(entered.visits).toContain(chain);await capture(j,info,'184-actual-fast-Bucket-to-Chain');
 await toBucket(j,true);await expectOldGates(page);
 expect(await chainRead(page)).toMatchObject({room:bucket,f:113,...dry,...original,abilities:before.abilities,flags:before.flags});
 expect(await raw(page)).toBe(storage);await capture(j,info,'184-actual-fast-return-Bucket');
 await bucketRightBank(j);await j.walk(85.5,.22);await j.stand(bucket,113);
});

test('184: actual ungated no-kit path, lower ordinary platform recovery and both old composite gates remain closed',async({page},info)=>{
 const j=await oldBucket(page),storage=await raw(page);await isolateNone(page);await j.drive([],3);
 const before=await chainRead(page);expect(before).toMatchObject({room:bucket,abilities:[],bosses:['nahang','bronze']});await expectOldGates(page,true);
 await fromBucket(j);await downChain(j);expect(await chainRead(page)).toMatchObject({room:chain,f:62,...dry,actor:initial,abilities:[]});
 await capture(j,info,'184-no-kit-real-lower-shaft-dry-control');
 await j.walk(name,.22);await j.drive([],18);await j.stand(chain,62);
 expect(await chainRead(page)).toMatchObject({room:chain,f:62,...dry,actor:initial,abilities:[]});
 await j.walk(winch,.22);await j.drive([],10);await j.stand(chain,62);
 await upChain(j);await toBucket(j);await expectOldGates(page,true);
 expect(await chainRead(page)).toMatchObject({room:bucket,f:113,...dry,...original,flags:before.flags,abilities:[],bosses:before.bosses});
 expect(await raw(page)).toBe(storage);
});

test('184: strict independent Chain archive uses lawful Bucket and actual visited pair; malformed address cannot substitute proof',async({browser,baseURL},info)=>{
 const oldRoot=['l_cave','r_sogd_names',drain,siphon,bellows,bucket];
 for(const spec of [
  {label:'lawful',abilities:[...kit],bosses:oldBosses,visited:[...oldRoot,chain],saveId:chain,wanted:chain},
  {label:'no-Bucket-visit',abilities:[...kit],bosses:oldBosses,visited:['l_cave',chain],saveId:'l_cave',wanted:'l_cave'},
  {label:'no-Double',abilities:['swim','dash'] as const,bosses:oldBosses,visited:[...oldRoot,chain],saveId:'l_cave',wanted:'l_cave'},
  {label:'no-Dark',abilities:[...kit],bosses:['nahang','bronze'],visited:[...oldRoot,chain],saveId:'l_cave',wanted:'l_cave'},
 ]){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await oldBucket(page,{room:chain,saveId:spec.saveId,abilities:[...spec.abilities],bosses:spec.bosses,visited:spec.visited,flags:{...oldFlags}});
   await j.drive([],25);const s=await chainRead(page);
   expect(s).toMatchObject({room:spec.wanted,...dry,...original,abilities:[...spec.abilities],bosses:spec.bosses});
   expect(await j.save()).toMatchObject({room:spec.wanted,saveId:spec.wanted,...original});
   if(spec.wanted===chain)expect(s).toMatchObject({f:11,actor:initial,stops:0});
   await capture(j,info,'184-archive-'+spec.label);
  }finally{await ctx.close();}
 }
});

test('184: trusted rotated touch crossing, two-thumb intentional descent and true held counterweight retry/read',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);const j=await oldBucket(page);
  const touch=new FannTouch(page,await ctx.newCDPSession(page)),audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  // Keyboard approaches old threshold; genuine one-finger movement crosses.
  await bucketLeftBank(j);await j.walk(63.5,.22);await j.stand(bucket,113);let base=await audit();
  await until(j,[L],s=>s.room===chain,100,stroke);await stroke([],25);await j.stand(chain,11);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:1});
  // Complete real vertical route; use both trusted fingers at the first drop.
  await j.walk(14.5,.22);await j.stand(chain,11);base=await audit();
  await stroke([D,J],2);await stroke([],45);await j.stand(chain,14);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  // Keyboard finishes the ordinary stairs to the winch, then all trial actions are genuine touch.
  // The route helper starts at the upper landing, so finish from the actual first drop explicitly.
  for(const [x,f] of [[16.5,17],[14.5,20],[16.5,23],[14.5,26]] as const){await j.walk(x,.22);await j.drive([],18);await j.stand(chain,f);}
  await j.walk(10.5,.22);await j.drive([D,J],2);await j.drive([],40);await j.stand(chain,29);
  for(const [x,f] of [[16.5,32],[14.5,35],[16.5,38],[14.5,41],[16.5,44]] as const){await j.walk(x,.22);await j.drive([],18);await j.stand(chain,f);}
  await j.walk(22.5,.22);await j.drive([D,J],2);await j.drive([],40);await j.stand(chain,47);
  for(const [x,f] of [[16.5,50],[18.5,53],[16.5,56],[18.5,59],[16.5,62]] as const){await j.walk(x,.22);await j.drive([],18);await j.stand(chain,f);}
  await j.walk(winch,.22);await j.drive([],10);await j.stand(chain,62);base=await audit();
  await stroke([U],25);expect((await chainRead(page)).actor?.phase).toBe('moving');
  await stroke([],95);expect((await chainRead(page)).actor).toMatchObject(initial);
  await stroke([U],80);await stroke([],3);expect((await chainRead(page)).actor).toMatchObject({phase:'docked',progress:1});
  await capture(j,info,'184-portrait-native-weight-docked');
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await j.walk(name,.22);await j.stand(chain,62);base=await audit();
  await stroke([U],1);await stroke([],3);expect((await chainRead(page)).toast).toBe(readText);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  await capture(j,info,'184-portrait-real-name-no-HUD-overlap',16);
  await upChain(j);await j.walk(56.5,.22);await j.stand(chain,11);base=await audit();
  await until(j,[R],s=>s.room===bucket,100,stroke);await stroke([],25);
  expect(await chainRead(page)).toMatchObject({room:bucket,f:113,...dry,...original});expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
 }finally{await ctx.close();}
});
