import { quietPassages } from './quiet-passages';
import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {verifyBlocked} from './fixtures/flume-native';
import {R} from './fixtures/well-native';
import {
  HISTORIC_KIT,oldSpurCatchToSeam,PATH,returnSpurCatch,SPUR,STEP,stepAt,stepBoot,stepRead,WEST,
} from './fixtures/salt-step-native';
import {untilPhysical} from './fixtures/line-native';
quietPassages();

type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});
test.setTimeout(120_000);

/** Read the native composited image, not an offscreen or synthetic scene. */
function scan(page:Page){
  return page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    g.render(1);
    const canvas=document.querySelector<HTMLCanvasElement>('#game')!,ctx=canvas.getContext('2d')!;
    const a=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    const {viewW,viewH}=p.cam,x=Math.round(p.cam.rx(1)),y=Math.round(p.cam.ry(1));
    const observe=(l:number,t:number,r:number,b:number)=>{
      const xl=Math.max(0,Math.ceil((l-x)*canvas.width/viewW)),yt=Math.max(0,Math.ceil((t-y)*canvas.height/viewH));
      const xr=Math.min(canvas.width,Math.floor((r-x)*canvas.width/viewW));
      const yb=Math.min(canvas.height,Math.floor((b-y)*canvas.height/viewH));
      if(xr<=xl||yb<=yt)return null;
      const data=ctx.getImageData(xl,yt,xr-xl,yb-yt).data;
      let warm=0,sky=0; const rgb=[0,0,0];
      for(let i=0;i<data.length;i+=4){
        const red=data[i]!,green=data[i+1]!,blue=data[i+2]!;
        if(red>65&&green>55&&blue<green*.8)warm++;
        if(blue>100&&blue>red*1.2&&green>red*1.04)sky++;
        rgb[0]!+=red;rgb[1]!+=green;rgb[2]!+=blue;
      }
      return {box:[xl,yt,xr,yb],warm:warm/(data.length/4),sky:sky/(data.length/4),rgb:rgb.map(n=>n/(data.length/4))};
    };
    return {room:p.def.id,feet:p.player.bottom/16,x:p.player.cx/16,hp:p.hp,deaths:p.save.deaths,air:p.player.air,
      preview:a?.current?.room.id??null,cam:[x,y,viewW,viewH],canvas:[canvas.width,canvas.height],
      foot:observe(1444,820,1500,Math.min(868,y+viewH-2)),
      throat:observe(1444,694,1484,715),
      sky:observe(1356,673,1400,701)};
  });
}

async function picture(page:Page,info:TestInfo,name:string){
  const p=await scan(page);
  console.log('167 seam pixels '+JSON.stringify({name,...p}));
  await page.screenshot({path:info.outputPath(name+'.png')});
  return p;
}

test('167 Step east seam settles the borrowed lower masonry without losing the active opening',async({page},info)=>{
  const j=await stepBoot(page,SPUR,{abilities:['swim','double'],visited:[SPUR,STEP]});
  await j.boot();await oldSpurCatchToSeam(j);
  for(const height of [540,720]){
    await page.setViewportSize({width:960,height});
    await j.drive([],28);await stepAt(j,STEP,45);
    const p=await picture(page,info,'167-settled-Step-from-Spur-960x'+height);
    expect(p).toMatchObject({room:STEP,feet:45,preview:SPUR,hp:5,deaths:0,air:600});
    expect(p.foot).not.toBeNull();expect(p.throat).not.toBeNull();expect(p.sky).not.toBeNull();
    expect(p.sky!.sky).toBeGreaterThan(.80);
    expect(p.throat!.sky).toBeGreaterThan(.55);
    if(process.env.STEP_SEAM_EXPECT==='baseline')expect(p.foot!.warm).toBeGreaterThan(.10);
    else expect(p.foot!.warm).toBeLessThan(.08);
  }
  await page.setViewportSize({width:960,height:540});await j.drive([],20);
  await j.through([R],SPUR,155);await untilPhysical(j,[],SPUR,62);await j.drive([],28);
  const reverse=await picture(page,info,'167-reverse-Spur-from-Step-settled');
  expect(reverse).toMatchObject({room:SPUR,feet:62,hp:5,deaths:0,air:600});
  expect(reverse.preview).not.toBe(STEP);
  await j.through(['ArrowLeft'],STEP,155);await untilPhysical(j,[],STEP,45);
  await j.walk(79.5,.24);await j.drive([],28);
  const away=await picture(page,info,'167-away-from-Spur-seam');
  expect(away).toMatchObject({room:STEP,feet:45,preview:null,foot:null,hp:5,deaths:0});
  await returnSpurCatch(j);
});

test('167 unopened east gate has no borrowed pixels before any real passage',async({page},info)=>{
  const j=await stepBoot(page,STEP,{abilities:HISTORIC_KIT,flags:{[WEST]:'1' as unknown as number}});
  await j.boot();
  await verifyBlocked(j,{room:STEP,x:84.5,feet:45,gate:PATH.stepSpur,side:'right',input:[R],other:SPUR});
  await j.drive([],28);
  const closed=await picture(page,info,'167-closed-Spur-gate-from-Step');
  expect(closed).toMatchObject({room:STEP,feet:45,preview:null,foot:null,hp:5,deaths:0,air:600});
  expect((await stepRead(page)).flags[WEST]).toBe('1');
});
