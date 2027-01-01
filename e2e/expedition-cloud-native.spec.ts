import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {CLOUD_PASTURE_WORDS} from '../src/story/expedition-cloud-pasture';
import {verifyBlocked} from './fixtures/flume-native';
import {advanceTo,isApparentCollision} from './fixtures/salt-step-native';
import {hopToward} from './fixtures/road-native';
import {J,L,R,U} from './fixtures/well-native';
import {
  backToGap,bodySnapshot,CLOUD,CLOUD_MOUTHS,cloudBoot,crossGap,enterCloud,GAUGE,HISTORIC_KIT,HORN,
  lookout,returnShears,RIM,ROCK,SATCHEL,SHEARS,STEP,stepAt,stepRead,walkCloud,WEST,windRead,
} from './fixtures/cloud-native';
import {TRUE} from './fixtures/line-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(180_000);

test('170 Cloud: actual previous Shears → first Cloud visit → entire lookout → Shears without rhythm, boss or another skill',async({page},info)=>{
  const j=await cloudBoot(page,SHEARS,{flags:{[WEST]:TRUE},visited:[GAUGE,ROCK,STEP,SATCHEL,SHEARS]});
  await j.boot();const initial=await stepAt(j,SHEARS,14);
  const {toStation}=await import('./fixtures/shears-native');
  await toStation(j);await j.walk(114.5,.23);
  const before=await stepRead(page,[],true);
  expect(before.visits).not.toContain(CLOUD);expect(before.preview).not.toBe(CLOUD);
  await j.capture(info,'170-real-Shears-east-before-new-discovery');
  await enterCloud(j);
  expect((await stepRead(page)).visits).toContain(CLOUD);
  await j.capture(info,'170-settled-real-first-Cloud-entry');
  await crossGap(j);await lookout(j);
  await j.capture(info,'170-actual-high-Kosh-lookout');
  await backToGap(j);await returnShears(j);
  expect(bodySnapshot(await stepAt(j,SHEARS,11))).toEqual(bodySnapshot(initial));
});

for(const missing of ['west','wall'] as const)test('170 Cloud: native both faces remain shut with missing '+missing+' proof',async({page},info)=>{
  const j=await cloudBoot(page,SHEARS,{visited:[ROCK,STEP,SATCHEL,SHEARS,CLOUD],
    abilities:missing==='wall'?['double','swim']:HISTORIC_KIT,flags:{[WEST]:missing==='west'?'1' as unknown as number:1,'ab:wall':1,a_shears_settled:1,'boss:khurshed':1}});
  await j.boot();
  await verifyBlocked(j,{room:SHEARS,x:114.5,feet:11,gate:CLOUD_MOUTHS.shears,side:'right',input:[R],other:CLOUD});
  await verifyBlocked(j,{room:CLOUD,x:4.5,feet:28,gate:CLOUD_MOUTHS.cloud,side:'left',input:[L],other:SHEARS});
  await j.capture(info,'170-real-closed-Cloud-without-'+missing);
});

test('170 Cloud: unknown address falls back to known dry Shears without creating discovery',async({page},info)=>{
  const j=await cloudBoot(page,CLOUD,{visited:[STEP,SATCHEL,SHEARS],saveId:SHEARS});
  await j.boot();const s=await stepAt(j,SHEARS,14);expect(s.visits).not.toContain(CLOUD);
  await j.capture(info,'170-stale-archive-recovered-at-existing-Shears');
});

// The roof mouth is an authored opening now, not raw stone. Its dynamic
// gate physically retains the original closed route unless both new proofs exist.
for(const missing of ['double','khurshed','none'] as const)test('170 Cloud: real archive roof gate '+missing+' and no preview of undiscovered Horn or Rim',async({page})=>{
  const fullKit=['wall','double','dash','swim','pogo','hook','light'] as const;
  const closed=missing!=='none';
  const j=await cloudBoot(page,CLOUD,{visited:[STEP,SATCHEL,SHEARS,CLOUD],
    abilities:fullKit.filter(a=>missing!=='double'||a!=='double'),
    bosses:missing==='khurshed'?[]:['khurshed'],
    flags:{[WEST]:1,'boss:khurshed':missing==='khurshed'?0:1}});
  await j.boot();await j.drive([],45);await stepAt(j,CLOUD,28);
  const s=await stepRead(page,[CLOUD_MOUTHS.horn,CLOUD_MOUTHS.rim],true);
  expect(s.tiles).toEqual([Array(5).fill(T.EMPTY),Array(4).fill(T.EMPTY)]);
  expect(s.gates).toContainEqual({flag:'all:ab:double,boss:khurshed',x:103,y:0,w:4,h:1,closed});
  for(let x=103;x<=106;x++)expect(await isApparentCollision(page,[x,0,1,1])).toBe(closed);
  expect(s.visits).not.toContain(HORN);expect(s.visits).not.toContain(RIM);
  expect([HORN,RIM]).not.toContain(s.preview);
  await returnShears(j);
});

for(const heavy of [false,true])test('170 Cloud: '+(heavy?'owned heavy boots':'natural wind')+' real missed takeoffs return dry and ordinary leaps reach the lookout',async({page},info)=>{
  const j=await cloudBoot(page,CLOUD,{visited:[STEP,SATCHEL,SHEARS,CLOUD],
    ...(heavy?{amulets:['anchor'],equipped:['anchor']}:{}),flags:{[WEST]:1}});
  await j.boot();const original=await stepAt(j,CLOUD,28);
  await walkCloud(j,30.5,.23);
  await j.drive([R,J],2);await j.drive([],60);await stepAt(j,CLOUD,28);
  expect((await windRead(page)).x).toBeLessThan(35);
  await j.capture(info,'170-early-miss-dry-'+heavy);
  await walkCloud(j,33.5,.22);await advanceTo(j,[R],s=>s.x>=36,'deliberate late walk misses the rock lip',90,1);
  await j.drive([],25);await stepAt(j,CLOUD,33);
  await j.capture(info,'170-late-catch-f33-'+heavy);
  await walkCloud(j,33.5,.22);await hopToward(page,j,CLOUD,33.5,31);await hopToward(page,j,CLOUD,33.5,28);
  await crossGap(j);await lookout(j);
  const before=await stepRead(page),key=await windRead(page,false,true);
  expect(key).toMatchObject({marker:true,authored:1,actorCount:1,lookReady:true,promptLabels:1});
  expect(key.words??'').not.toMatch(/Smoke from the sheep camp/);
  await j.capture(info,'170-actual-grounded-Kosh-prompt-'+heavy);
  await j.drive([U],1);await j.drive([],8);
  expect((await windRead(page)).words).toBe(CLOUD_PASTURE_WORDS.en.view);
  expect((await stepRead(page)).writes).toBe(before.writes);
  expect(bodySnapshot(await stepRead(page))).toEqual(bodySnapshot(before));
  await j.capture(info,'170-actual-grounded-Kosh-account-'+heavy);
  await backToGap(j);await returnShears(j);
  expect(bodySnapshot(await stepAt(j,SHEARS,11))).toEqual(bodySnapshot(original));
});

test('170 Cloud: visible ribbons follow the real naturally varying wind, and no interaction or item is forged',async({page},info)=>{
  const j=await cloudBoot(page,CLOUD,{visited:[SHEARS,CLOUD]});await j.boot();
  await walkCloud(j,29.5,.24);
  const observations=[];let low=false,high=false;
  for(let i=0;i<340;i+=12){
    const s=await windRead(page,true);observations.push(s);
    if(!low&&Math.abs(s.wind)<.18){low=true;await j.capture(info,'170-native-lull-ribbon');}
    if(!high&&Math.abs(s.wind)>.32){high=true;await j.capture(info,'170-native-peak-ribbon');}
    await j.drive([],12);
  }
  const min=observations.reduce((a,b)=>Math.abs(a.wind)<Math.abs(b.wind)?a:b);
  const max=observations.reduce((a,b)=>Math.abs(a.wind)>Math.abs(b.wind)?a:b);
  expect(Math.abs(min.wind)).toBeLessThan(.18);expect(Math.abs(max.wind)).toBeGreaterThan(.32);
  expect(max.ink).toBeGreaterThan(min.ink);
  expect(observations.every(x=>x.marker&&x.authored===1&&x.actorCount===1&&!x.lookReady&&x.hp===5&&x.deaths===0&&x.room===CLOUD)).toBe(true);
  await j.capture(info,'170-authored-native-wind-ribbon-pixels');
});
