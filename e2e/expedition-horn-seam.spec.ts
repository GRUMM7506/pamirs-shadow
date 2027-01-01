import { quietPassages } from './quiet-passages';
import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {verifyBlocked} from './fixtures/flume-native';
import {R} from './fixtures/well-native';
import {bodySnapshot,CLOUD,HORN,MOUTHS,hornBoot,hornToCloud,stepAt,stepRead,WEST} from './fixtures/horn-native';
import {walkCloud} from './fixtures/cloud-native';
import {untilPhysical} from './fixtures/line-native';
quietPassages();

type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});
test.setTimeout(120_000);

async function picture(page:Page,info:TestInfo,name:string){
  const frame=await page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,c=p.cam;
    g.render(1);
    const canvas=document.querySelector<HTMLCanvasElement>('#game')!,ctx=canvas.getContext('2d')!;
    const x=Math.round(c.rx(1)),y=Math.round(c.ry(1));
    const observe=(l:number,t:number,r:number,b:number)=>{
      const xl=Math.max(0,Math.ceil((l-x)*canvas.width/c.viewW)),yt=Math.max(0,Math.ceil((t-y)*canvas.height/c.viewH));
      const xr=Math.min(canvas.width,Math.floor((r-x)*canvas.width/c.viewW)),yb=Math.min(canvas.height,Math.floor((b-y)*canvas.height/c.viewH));
      if(xr<=xl||yb<=yt)return null;
      const data=ctx.getImageData(xl,yt,xr-xl,yb-yt).data;
      let warm=0,sky=0;
      for(let i=0;i<data.length;i+=4){
        const red=data[i]!,green=data[i+1]!,blue=data[i+2]!;
        if(red>65&&green>55&&blue<green*.8)warm++;
        if(blue>100&&blue>red*1.2&&green>red*1.04)sky++;
      }
      return {box:[xl,yt,xr,yb],warm:warm/(data.length/4),sky:sky/(data.length/4)};
    };
    return {room:p.def.id,x:p.player.cx/16,feet:p.player.bottom/16,hp:p.hp,deaths:p.save.deaths,
      cam:[x,y,c.viewW,c.viewH],time:p.time,canvas:[canvas.width,canvas.height],
      preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
      foot:observe(2404,275,2460,Math.min(320,y+c.viewH-2)),
      throat:observe(2404,105,2460,146),sky:observe(2312,104,2355,140)};
  });
  console.log('171 settled seam '+JSON.stringify({name,...frame}));
  await page.screenshot({path:info.outputPath(name+'.png')});
  return frame;
}
test('171 Horn seam: actual return to Cloud and settled reciprocal views preserve the active opening',async({page},info)=>{
  const j=await hornBoot(page,HORN,{visited:[CLOUD,HORN]});await j.boot();
  const original=await stepAt(j,HORN,11);
  await hornToCloud(j);
  for(const height of [540,720]){
    await page.setViewportSize({width:960,height});await j.drive([],25);await stepAt(j,CLOUD,11);
    const f=await picture(page,info,'171-settled-Cloud-from-Horn-960x'+height);
    expect(f).toMatchObject({room:CLOUD,feet:11,hp:5,deaths:0,preview:HORN});
    expect(f.foot).not.toBeNull();expect(f.throat).not.toBeNull();expect(f.sky).not.toBeNull();
    if(process.env.HORN_SEAM_EXPECT==='baseline')expect(f.foot!.warm).toBeGreaterThan(.1);
    else expect(f.foot!.warm).toBeLessThan(.08);
    expect(f.throat!.sky).toBeGreaterThan(.3);expect(f.sky!.sky).toBeGreaterThan(.3);
  }
  await page.setViewportSize({width:960,height:540});
  await walkCloud(j,131.5,.22);await j.drive([],25);await stepAt(j,CLOUD,11);
  const away=await picture(page,info,'171-away-Cloud-from-Horn');
  expect(away).toMatchObject({room:CLOUD,feet:11,hp:5,deaths:0,preview:null,foot:null});
  await j.through([R],HORN,300);await untilPhysical(j,[],HORN,11);await j.drive([],25);
  const reverse=await picture(page,info,'171-settled-Horn-from-Cloud-reverse');
  expect(reverse).toMatchObject({room:HORN,feet:11,hp:5,deaths:0});
  expect(bodySnapshot(await stepRead(page))).toEqual(bodySnapshot(original));
});
test('171 Horn seam: physically shut right gate never displays a borrowed view',async({page},info)=>{
  const j=await hornBoot(page,HORN,{visited:[CLOUD,HORN],abilities:[],flags:{[WEST]:1}});await j.boot();
  await verifyBlocked(j,{room:CLOUD,x:145.5,feet:11,gate:MOUTHS.cloud,side:'right',input:[R],other:HORN});
  await j.drive([],25);
  expect(await picture(page,info,'171-closed-Cloud-Horn-seam')).toMatchObject({room:CLOUD,feet:11,hp:5,deaths:0,preview:null,foot:null});
});
