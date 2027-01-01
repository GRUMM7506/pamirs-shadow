import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {MovingPlatform} from '../src/game/entities/mech';
import {bootFlume,FLUME,STORE,MILL,RETURN,BEACON,readFlume,at,cageAt,walkUntil,toStoreFromLower,flumeLowerFromMiddle,rewardState,type FlumeNative} from './fixtures/flume-native';
import {D,J,L} from './fixtures/well-native';
import {hopToward} from './fixtures/road-native';
import {straightUp} from './fixtures/measure-native';
quietPassages();

type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});
test.setTimeout(315000);

async function nativeFromStore(j:FlumeNative){
  await j.boot();
  await j.stand(STORE,32);
  await j.walk(14.5,.22);
  for(const f of [29,26,23])await straightUp(j,STORE,f);
  await straightUp(j,STORE,20);
  await j.page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const e=p.ents.find(e=>'period'in e&&e.period===240) as MovingPlatform|undefined;
    if(!e)throw Error('The old Store hoist was absent');
    for(let i=0;i<520&&(p.player.bottom!==e.y||e.y>105);i++)g.update();
    if(p.player.bottom!==e.y||e.y>105)throw Error('Native Store lift unreachable in 2 cycles');
  });
  await j.drive([L],35);await j.drive([],18);await j.stand(STORE,11);
  await j.through([L],FLUME,125);await j.drive([],15);
  expect(await readFlume(j.page,true)).toMatchObject({...at(FLUME,113),abilities:['swim'],mill:0});
}
async function lowerFromEast(j:FlumeNative){
  await j.walk(96.25,.23);await j.stand(FLUME,113);
  await j.walk(84.8,.23);await j.stand(FLUME,115);
  await hopToward(j.page,j,FLUME,80.2,113);
  await j.walk(74.65,.23);await j.stand(FLUME,113);
  await cageAt(j,113,false,520,.375);
  await walkUntil(j,L,72.8,45);await j.drive([],8);
  if((await readFlume(j.page)).feet===114){
    await cageAt(j,113,false,520,.75);await j.drive([J],25);await j.drive([],15);
  }
}
async function movingAt(j:FlumeNative,period:number,feet:number){
  const frame=await j.page.evaluate(({period,feet})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const cage=p.ents.find(e=>'period'in e&&e.period===period) as MovingPlatform|undefined;
    if(!cage)throw Error('The real cage is absent');
    const on=()=>p.player.bottom===cage.y&&p.player.cx>cage.x&&p.player.cx<cage.x+cage.w;
    const ready=()=>on()&&Math.abs(p.player.bottom/16-feet)<.6&&cage.solid.dy<0;
    for(let i=0;i<period+20&&!ready();i++)g.update();
    return {on:on(),ascending:cage.solid.dy<0,ready:ready(),x:p.player.cx/16,feet:p.player.bottom/16,platform:cage.y/16};
  },{period,feet});
  expect(frame,JSON.stringify(frame)).toMatchObject({on:true,ascending:true,ready:true});
  console.log('native validator-height pose '+JSON.stringify(frame));
}
async function fallAndReboard(j:FlumeNative,period:number,catchFloor:number,low:number,high:number){
  await j.drive([D,J],1);await j.drive([],18);
  const upon=await readFlume(j.page);
  expect(upon.feet).toBeGreaterThan(low-11);
  await j.drive([],120);await j.stand(FLUME,catchFloor);
  await cageAt(j,low,false,period,.75);
  await j.drive([J],24);await j.drive([],18);
  await cageAt(j,high,true,period);
}

test('148 off-route: leave lower moving cage at graph sample (70,104), recover without Double and return to Store',async({page},info)=>{
  const j=await bootFlume(page,STORE,{abilities:['swim'],visited:[STORE],flags:{[MILL]:0,[RETURN]:0,[BEACON]:0}});
  await nativeFromStore(j);
  const old=rewardState(await j.save());
  await lowerFromEast(j);await j.walk(70.5,.21);
  await movingAt(j,520,104);
  await j.capture(info,'148-graph-low-70-104-real-cab-player');
  await fallAndReboard(j,520,114,113,62);
  await hopToward(page,j,FLUME,76,62);
  await flumeLowerFromMiddle(j);await toStoreFromLower(j);
  expect(await readFlume(page,true)).toMatchObject({...at(STORE,11),abilities:['swim'],mill:0});
  expect(rewardState(await j.save())).toEqual(old);
  await j.capture(info,'148-graph-low-returned-to-real-store');
});

test('148 off-route: leave upper moving cage at graph sample (14,49), recover without Double and return to Store',async({page},info)=>{
  const j=await bootFlume(page,STORE,{abilities:['swim'],visited:[STORE],flags:{[MILL]:0,[RETURN]:0,[BEACON]:0}});
  await nativeFromStore(j);
  const old=rewardState(await j.save());
  await lowerFromEast(j);await cageAt(j,62,true,520);
  await hopToward(page,j,FLUME,76,62);
  await j.walk(74.8,.23);await hopToward(page,j,FLUME,71.1,61);
  await j.walk(56.5,.23);await j.stand(FLUME,62);
  await hopToward(page,j,FLUME,53.5,61);await j.walk(43.5,.23);
  await hopToward(page,j,FLUME,40.5,59);await j.walk(28.5,.23);
  await hopToward(page,j,FLUME,25.5,57);await j.walk(17.45,.22);
  await cageAt(j,57,false,510,.375);
  await j.drive([L,J],16);await j.drive([],30);
  const catching=await readFlume(page);
  if(catching.feet===58){await cageAt(j,57,false,510,.75);await j.drive([J],28);await j.drive([],15);}
  await j.walk(14.5,.24);
  await movingAt(j,510,49);
  await j.capture(info,'148-graph-high-14-49-real-cab-player');
  await fallAndReboard(j,510,58,57,5);
  // Return physically down the same upper cage to the middle dock.
  await cageAt(j,57,true,510);
  await hopToward(page,j,FLUME,19,57);
  await flumeLowerFromMiddle(j);await toStoreFromLower(j);
  expect(await readFlume(page,true)).toMatchObject({...at(STORE,11),abilities:['swim'],mill:0});
  expect(rewardState(await j.save())).toEqual(old);
  await j.capture(info,'148-graph-high-returned-to-real-store');
});
