import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {LINE,VAULT,WITNESS,YARD,lineAt,lineBoot,lineRead} from './fixtures/line-native';
import {WORKSHOP,vaultRead} from './fixtures/vault-native';

test.use({serviceWorkers:'block',viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
test.setTimeout(140_000);

test('163 Vault: trusted touch performs both actual wall grips, climbs and opens the workshop',async({page},info)=>{
  await auditTouches(page);
  const j=await lineBoot(page,VAULT,{visited:['l_cave',YARD,LINE,VAULT],abilities:['wall','light'],flags:{[WITNESS]:1}});
  await j.boot();await j.walk(99.46,.115);await j.drive([],6);await lineAt(j,VAULT,11);
  const read=()=>vaultRead(page);
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const t=new FannTouch(page,await page.context().newCDPSession(page));
  const before=await audit(),base=await lineRead(page);
  const release=()=>t.release(false,n=>j.drive([],n));
  const pulse=async(keys:{side?:-1|1;down?:boolean;jump?:boolean;light?:boolean},frames:number,
    rightBeforeJump=false,exactRelease=false)=>{
    if(keys.side)await t.stick(keys.side*43,0);
    if(rightBeforeJump)await j.drive([],1);
    if(keys.down)await t.stick(0,43);
    if(keys.jump)await t.button('jump');
    if(keys.light)await t.button('light');
    const mask=(keys.side===-1?BIT.left:keys.side===1?BIT.right:0)|(keys.down?BIT.down:0)|
      (keys.jump?BIT.jump:0)|(keys.light?BIT.light:0);
    await j.drive([],frames);await t.mask(mask);
    const reached=await read();
    if(exactRelease)await t.releaseAtNextFrame();else await release();
    return reached;
  };
  await pulse({down:true,jump:true},1,false,true);
  await t.stick(-43,0);
  let left=await read();
  for(let tick=0;tick<32&&!left.grip;tick++){await j.drive([],1);left=await read();}
  expect(left,JSON.stringify(left)).toMatchObject({grip:1,wallDir:-1,grounded:false});
  await t.releaseAtNextFrame();
  const right=await pulse({side:1,jump:true},45,false,true);
  expect(right,JSON.stringify({left,right})).toMatchObject({grip:3,wallDir:1,grounded:false});
  const rise=await pulse({side:1,jump:true},18,true,true);
  expect(rise,JSON.stringify({right,rise})).toMatchObject({grip:3,wallDir:1,grounded:false});
  const clear=await pulse({side:1,jump:true},27,true,true);
  expect(clear,JSON.stringify(clear)).toMatchObject({grip:3});
  let position=await read();
  for(let attempt=0;attempt<4&&Math.abs(position.x-106.5)>.35;attempt++){
    const side=position.x<106.5?1:-1;
    await t.stick(side*43,0);
    for(let tick=0;tick<25&&Math.abs(position.x-106.5)>.30;tick++){
      await j.drive([],1);position=await read();
    }
    await release();position=await read();
  }
  await j.drive([],10);
  const facing=await pulse({side:-1},2);
  expect(facing,JSON.stringify({left,right,rise,clear,position,facing})).toMatchObject({room:VAULT,feet:11,grounded:true,grip:3,side:-1});
  expect(Math.abs(facing.x-106.5)).toBeLessThan(1.1);
  const light=await pulse({light:true},30);
  expect(light,JSON.stringify(light)).toMatchObject({opened:1,hp:5,deaths:0});
  expect(light.time-right.time).toBeLessThan(300);
  console.log("163 trusted native touch: "+(light.time-right.time)+" ticks from second wall to the observed open shutter");
  await j.drive([],24);
  expect((await read()).gates).toContainEqual({x:93,y:6,w:1,h:5,closed:false});
  expect((await j.save()).flags[WORKSHOP]).toBe(1);
  expect((await lineRead(page)).writes).toBe(base.writes+1);
  const after=await audit();
  expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:2});
  await j.capture(info,'163-trusted-touch-both-Wall-grips-and-steady-Light');
});
