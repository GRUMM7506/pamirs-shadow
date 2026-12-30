import {expect,test} from '@playwright/test';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {actualTalk,advanceTalk,approachActor,batsBoot,done,readBats,somon,song,U,v3} from './fixtures/bats-native';

test.use({serviceWorkers:'block'});

test('Rope • an old Dark slot sings first; interrupted genuine rope thanks resumes and pays only once',async({page},info)=>{
  // Isolate an archived post-Dark Somon checkpoint; genuine route and earned
  // pre-Dark poem/report are covered end to end in expedition-rope-native.
  const original={[v3]:1,[song]:0,[done]:1,[F.quest]:1,[F.chalk]:1,[F.rim]:1,
    [F.aligned]:1,[F.rope]:1,'qi:let_spelunker':1,'talk:q_let_spelunker':1};
  const j=await batsBoot(page,somon,{abilities:[],bosses:['dark'],flags:original},'en');
  await j.boot();
  const oldSong=await approachActor(page,j,somon);
  expect(oldSong?.size).toBe(4);
  expect(oldSong?.lines.join(' ')).toMatch(/shadows|shadow/u);
  await advanceTalk(page,j,true);
  expect(await readBats(page)).toMatchObject({coins:41,flags:{[v3]:1,[song]:0,[F.quest]:1,[F.rope]:1}});
  await j.capture(info,'rope-vadim-song-final-line-precedes-the-optional-thanks');
  await advanceTalk(page,j);
  expect(await readBats(page)).toMatchObject({coins:41,flags:{[song]:1,[F.quest]:1,[F.rope]:1}});

  const firstReport=await approachActor(page,j,somon);
  expect(firstReport?.size).toBe(3);
  expect(firstReport?.lines.join(' ')).toMatch(/rope holds.*Mavluda/u);
  await advanceTalk(page,j,true);
  expect(await j.save()).toMatchObject({coins:41,flags:{[song]:1,[F.quest]:1,[F.rope]:1,[done]:1}});
  await j.boot();
  const resumed=await approachActor(page,j,somon);
  expect(resumed?.lines).toEqual(firstReport?.lines);
  await advanceTalk(page,j);
  expect(await j.save()).toMatchObject({coins:106,bosses:['dark'],flags:{[song]:1,[F.quest]:2,[F.rope]:1,[done]:1}});
  await j.capture(info,'rope-vadim-resumed-thanks-at-somon-is-recorded-after-song');

  await j.boot();
  await j.walk(22.45,.20);
  await j.drive([U],1);
  await j.drive([],18);
  const again=await actualTalk(page);
  if(again){
    expect(again.lines).not.toEqual(resumed?.lines);
    expect(again.lines).not.toEqual(oldSong?.lines);
    await advanceTalk(page,j);
  }
  expect(await j.save()).toMatchObject({coins:106,flags:{[song]:1,[F.quest]:2,[F.rope]:1,[done]:1}});
  expect(await readBats(page)).toMatchObject({room:somon,flags:{[song]:1,[F.quest]:2}});
});
