import { quietPassages } from './quiet-passages';
import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {LINE,WITNESS,YARD,lineAt,lineBoot,lineEastToYard,lineRead,untilPhysical,yardWestToLine} from './fixtures/line-native';
import {hopToward} from './fixtures/road-native';
import {verifyBlocked} from './fixtures/flume-native';
import {L} from './fixtures/well-native';
quietPassages();

type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});

async function pixels(page:Page){
  return page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    g.render(1);
    const canvas=document.querySelector<HTMLCanvasElement>('#game')!;
    const context=canvas.getContext('2d')!;
    const a=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    const {viewW,viewH}=p.cam;
    const cx=Math.round(p.cam.rx(1)),cy=Math.round(p.cam.ry(1));
    const measure=(left:number,top:number,right:number,bottom:number)=>{
      const x=Math.max(0,Math.ceil((left-cx)*canvas.width/viewW)),y=Math.max(0,Math.ceil((top-cy)*canvas.height/viewH));
      const r=Math.min(canvas.width,Math.floor((right-cx)*canvas.width/viewW));
      const b=Math.min(canvas.height,Math.floor((bottom-cy)*canvas.height/viewH));
      if(r<=x||b<=y)return null;
      const data=context.getImageData(x,y,r-x,b-y).data;
      let warm=0;const channels=[0,0,0,0];
      for(let i=0;i<data.length;i+=4){
        const [red,green,blue]=[data[i]!,data[i+1]!,data[i+2]!];
        if(red>76&&red>green*1.22&&blue<green*.94)warm++;
        for(let j=0;j<4;j++)channels[j]=(channels[j]??0)+data[i+j]!;
      }
      return {box:[x,y,r,b],warm:warm/(data.length/4),channels:channels.map(n=>n/(data.length/4))};
    };
    const player=p.player;
    return {room:p.def.id,feet:player.bottom/16,x:player.cx/16,cam:[cx,cy,viewW,viewH],canvas:[canvas.width,canvas.height],
      preview:a?.current?.room.id??null,hp:p.hp,air:player.air,deaths:p.save.deaths,
      below:measure(-60,276,-4,Math.min(315,cy+viewH-2)),above:measure(-60,113,-4,150),
      legitimateSky:measure(8,115,40,145)};
  });
}
const archive={abilities:[] as [],flags:{[WITNESS]:1},visited:['l_cave',LINE,YARD]};
const probe=async(page:Page,info:TestInfo,name:string)=>{
  const p=await pixels(page);
  console.log('163 preview-pixels '+JSON.stringify({name,...p}));
  await page.screenshot({path:info.outputPath(name+'.png')});
  return p;
};

test('Yard settled seam paints only the borrowed lower strip while keeping the real opening and return',async({page},info)=>{
  const j=await lineBoot(page,LINE,archive);await j.boot();
  await lineAt(j,LINE,28);
  await j.walk(123.4,.22);await hopToward(page,j,LINE,125.5,26);
  await j.walk(145.5,.24);await untilPhysical(j,[],LINE,28);
  await lineEastToYard(j);
  await j.drive([],24);await lineAt(j,YARD,11);
  for(const height of [540,720]){
    await page.setViewportSize({width:960,height});
    await j.drive([],24);await lineAt(j,YARD,11);
    const p=await probe(page,info,'yard-settled-'+height);
    expect(p).toMatchObject({room:YARD,feet:11,preview:LINE,hp:5,deaths:0,air:600});
    expect(p.cam[0]).toBeLessThan(-40);
    expect(p.below).not.toBeNull();
    expect(p.above).not.toBeNull();
    expect(p.legitimateSky).not.toBeNull();
    expect(p.legitimateSky!.warm).toBeGreaterThan(.58);
    expect(p.above!.warm).toBeGreaterThan(.14);
    if(process.env.SEAM_EXPECT==='leak')expect(p.below!.warm).toBeGreaterThan(.12);
    else expect(p.below!.warm).toBeLessThan(.09);
  }
  await page.setViewportSize({width:960,height:540});
  await j.drive([],18);
  await yardWestToLine(j);
  await j.drive([],24);await lineAt(j,LINE,28);
  const reverse=await probe(page,info,'line-inverse-settled');
  expect(reverse).toMatchObject({room:LINE,feet:28,preview:YARD,hp:5,deaths:0,air:600});
  await lineEastToYard(j);await j.drive([],24);
  await j.walk(5.5,.22);await lineAt(j,YARD,11);
  await j.drive(['Space'],33);await j.drive([],17);await lineAt(j,YARD,8);
  await j.walk(18,.25);await untilPhysical(j,[],YARD,14);
  const away=await probe(page,info,'yard-away-no-preview');
  expect(away).toMatchObject({room:YARD,preview:null,hp:5,deaths:0,air:600});
  expect(away.cam[0]).toBeGreaterThanOrEqual(0);
});

test('Yard closed west shutter never borrows the Line lower skirt',async({page},info)=>{
  const j=await lineBoot(page,YARD,{...archive,flags:{[WITNESS]:-1}});await j.boot();
  // Deliberately arranged negative before an unreachable closed direction;
  // the positive scenario never places a body.
  await verifyBlocked(j,{room:YARD,x:4.5,feet:11,input:[L],side:'left',gate:[0,6,1,5],other:LINE});
  await j.drive([],24);
  const shut=await probe(page,info,'yard-closed-no-preview');
  expect(shut).toMatchObject({room:YARD,feet:11,preview:null,hp:5,deaths:0,air:600,below:null});
  expect(shut.cam[0]).toBeGreaterThanOrEqual(0);
  expect((await lineRead(page)).flags[WITNESS]).toBe(-1);
});
