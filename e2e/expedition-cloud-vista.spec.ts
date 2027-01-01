import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {bodySnapshot,CLOUD,cloudBoot,crossGap,enterCloud,lookout,SHEARS,stepAt,stepRead,walkCloud,backToGap,returnShears} from './fixtures/cloud-native';
import {toStation} from './fixtures/shears-native';
quietPassages();

type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});
test.setTimeout(150_000);

test('170 Cloud: real lookout vista survives both viewports without leaking to the actual lower route',async({page},info)=>{
  const j=await cloudBoot(page,SHEARS,{visited:[SHEARS]});
  await j.boot();const old=await stepAt(j,SHEARS,14);
  await toStation(j);await enterCloud(j);await crossGap(j);await lookout(j);
  const capture=async(name:string)=>{
    await page.evaluate(()=>{(window as unknown as W).__game.render(1);});
    const p=await page.evaluate(()=>{
      const g=(window as unknown as W).__game,p=g.scene as Play,c=p.cam;
      return {room:p.def.id,x:p.player.cx/16,feet:p.player.bottom/16,time:p.time,
        viewport:[c.viewW,c.viewH],cam:[Math.round(c.rx(1)),Math.round(c.ry(1))],width:document.querySelector<HTMLCanvasElement>('#game')?.width};
    });
    console.log('170 marked vista '+JSON.stringify({name,...p}));
    await page.screenshot({path:info.outputPath(name+'.png')});
  };
  for(const height of [540,720]){
    await page.setViewportSize({width:960,height});
    await walkCloud(j,115.85,.22);await j.drive([],8);
    await stepAt(j,CLOUD,11);
    await capture('170-real-Kosh-vista-960x'+height);
  }
  await page.setViewportSize({width:960,height:540});
  await walkCloud(j,106.5,.23);await j.drive([],12);await stepAt(j,CLOUD,11);
  await capture('170-upper-away-no-near-vista');
  await backToGap(j);await capture('170-real-lower-approach-no-false-Kosh');
  await returnShears(j);
  expect(bodySnapshot(await stepRead(page))).toEqual(bodySnapshot(old));
});
