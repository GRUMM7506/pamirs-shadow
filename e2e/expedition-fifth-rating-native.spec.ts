import {expect,test} from '@playwright/test';
import {J,L,R} from './fixtures/well-native';
import {BRIDGE,DASH,LAMPS,LAUNDRY,SCAN,YARD,clearAhead,lampsToYard,leap,press,ratingBoot,readOut,readQuest,scanToYard,yardToScan} from './fixtures/side-quests-native';

test.use({serviceWorkers:'block'});
test.setTimeout(260_000);
const Q='q:rafik_rating',TAPE='c_fifth_tape',WHEEL='c_fifth_wheel';

test('Rating • from the lamplighters through the laundry: call, interrupted call, tape, walked wheel, one payment and the bridge exit',async({page},info)=>{
  const j=await ratingBoot(page);
  await j.boot();await j.stand(LAMPS,11);
  await lampsToYard(j);
  await j.walk(2.6,.3);
  await press(page,j);
  const offer=await readOut(page,j,2);
  expect(offer).toHaveLength(4);
  await j.capture(info,'rating-call');
  // Закрыть игру посреди разговора: поручение ещё не взято.
  expect((await j.save()).flags[Q]).toBeUndefined();
  await j.boot();await j.stand(LAMPS,11);
  expect((await j.save()).flags[Q]).toBeUndefined();
  await lampsToYard(j);await j.walk(2.6,.3);await press(page,j);await readOut(page,j);
  expect((await j.save()).flags[Q]).toBe(1);
  expect((await press(page,j)).modal).toBe(false);

  await yardToScan(page,j);
  await j.capture(info,'rating-scan');
  await clearAhead(page,j,12);
  await j.walk(25.6,.2);
  // Прыжок и рывок обгоняют колесо и не записывают замер.
  const start=(await readQuest(page)).wheel!;
  await j.drive([R,J],14);await j.drive([R,DASH],10);await j.drive([],40);
  expect((await readQuest(page)).x).toBeGreaterThan(start+2);
  expect((await readQuest(page)).wheel!-start).toBeLessThan(1);
  await leap(j,SCAN,L,25.2);
  await j.walk(12.5,.25);
  const tape=await press(page,j);
  expect(tape.toast).toMatch(/Преград нет/u);
  expect((await j.save()).flags).toMatchObject({[Q]:1,[TAPE]:1});
  await j.capture(info,'rating-tape');
  await leap(j,SCAN,R,15.35);
  await j.walk(25.6,.2);
  await j.drive([R],60);await j.capture(info,'rating-wheel-half');
  expect((await j.save()).flags[WHEEL]).toBeUndefined();
  await j.drive([R],220);
  const rolled=await readQuest(page);
  expect(rolled).toMatchObject({room:SCAN,wheel:55.5,hp:5});
  expect((await j.save()).flags[WHEEL]).toBe(1);
  await j.capture(info,'rating-lift');
  await scanToYard(page,j);
  await leap(j,YARD,L,19.1);
  await j.walk(2.6,.3);await press(page,j);
  const purse=(await readQuest(page)).coins; // победы по дороге тоже приносят монеты
  const end=await readOut(page,j);
  expect(end.join(' ')).toMatch(/Нилу/u);
  expect(await readQuest(page)).toMatchObject({coins:purse+60});
  const paid=await j.save();expect(paid).toMatchObject({coins:purse+60,flags:{[Q]:2}});
  for(let i=0;i<2;i++){await press(page,j);await readOut(page,j);}
  expect((await j.save()).coins).toBe(purse+60);
  await j.walk(8.4,.2);
  expect((await press(page,j)).toast).toMatch(/Ошибся я, а не адрес/u);
  await j.capture(info,'rating-board');
  // Обе стороны двора остаются прежними выходами.
  await leap(j,YARD,R,8.9);
  await j.through([R],BRIDGE,160);
  await j.through([L],YARD,120);await j.drive([],8);
  await leap(j,YARD,L,19.1);
  await j.through([L],LAUNDRY,120);
  await j.boot();
  expect((await j.save())).toMatchObject({coins:purse+60,flags:{[Q]:2,[TAPE]:1,[WHEEL]:1}});
});
