import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import type {SaveData} from '../src/game/save';
import {SHEARS_TALLY as A} from '../src/world/expedition-shears';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import type {LineJourney} from './fixtures/line-native';
import {D,J,L,R,U,SHEARS,SETTLED,oldShears,shearsWheelDescent,shearsWheelAscent,netRaw,wheelRead,untilWheel,type Stroke} from './fixtures/asht-wheel-native';
quietPassages();

const X='KeyX';
const wall=[A.wall,A.top,1,3] as const;
const opened=[T.EMPTY,T.EMPTY,T.EMPTY],closed=[T.BREAK,T.BREAK,T.BREAK];
test.use({serviceWorkers:'block'});
test.setTimeout(330_000);

async function course(j:LineJourney,stroke:Stroke,shot:(name:string)=>Promise<unknown>){
 const state=()=>wheelRead(j.page,[wall]);
 const old=await state(),afterTake=old.collected.includes(A.key);
 expect(old).toMatchObject({room:SHEARS,f:44,ground:true,hp:5,wet:false});
 expect(old.tiles[0]).toEqual(afterTake?opened:closed);
 const travel=async(x:number)=>{
   const s=await state();await untilWheel(j,s.x>x?[L]:[R],q=>s.x>x?q.x<=x:q.x>=x,180,stroke);await stroke([],8);
 };
 await travel(82.4);
 if(!afterTake){
   // The old dry approach doesn't hand out the prize or break the high joint.
   await stroke([L,X],2);await stroke([],25);expect((await state()).tiles[0]).toEqual(closed);
   await stroke([U,X],1);await stroke([],25);expect((await state()).tiles[0]).toEqual(closed);
   expect((await state()).coins).toBe(old.coins);await shot('closed-high-frayed-pole');
 }
 // The required action: jump up by the genuine high seam, then swing left
 // while airborne. The low rack is always a safe landing after a miss.
 await stroke([J,L],8);
 await untilWheel(j,[J,L],q=>q.f<42.2,45,stroke);
 if(!afterTake){
   await stroke([J,L,X],1);
   for(let i=0;i<20;++i){
     if((await state()).tiles[0]!.every(t=>t===T.EMPTY))break;
     await stroke([J,L],1);
   }
 }
 expect((await state()).tiles[0]).toEqual(opened);
 await untilWheel(j,[L],q=>q.x<80.4,90,stroke);
 await untilWheel(j,[],q=>q.ground&&q.f===A.floor,80,stroke);
 await stroke([],16);await shot('revealed-real-shelf');
 await travel(76.3);
 const paid=await state();
 expect(paid.coins).toBe(old.coins+(afterTake?0:A.amount));
 expect(paid.collected.filter(k=>k===A.key)).toHaveLength(1);
 expect(paid.flags[SETTLED]).toBe(old.flags[SETTLED]);
 expect(paid.flags['design:west']).toBe(old.flags['design:west']);
 expect(paid.collected).toContain('coins:a_salt:53,7');
 const stored=JSON.parse((await netRaw(j.page))!) as SaveData;
 expect(stored.coins).toBe(paid.coins);
 expect(stored.collected.filter(k=>k===A.key)).toHaveLength(1);
 await shot('old-tally-and-purse');
 await travel(88.5);await untilWheel(j,[],q=>q.ground&&q.f===44,80,stroke);
 expect(await state()).toMatchObject({hp:5,deaths:0,room:SHEARS});
 await shot('ordinary-retreat');
}

test('Shears tally • old archive, physical rack, misses, airborne cut, +30 one time, original shaft and Continue',async({page},info)=>{
 const j=await oldShears(page,{flags:{'design:west':1,[SETTLED]:1},collected:['coins:a_salt:53,7'],coins:73});
 const before=await wheelRead(page);
 expect(before.room).toBe(SHEARS);
 const trip=async(label:string)=>{await shearsWheelDescent(j);await shearsWheelAscent(j,async name=>{
   if(name==='190-actual-Shears-lower-rack-dry-support')await course(j,j.drive,tag=>j.capture(info,label+'-'+tag));
 });};
 await trip('first');expect((await wheelRead(page)).f).toBe(11);
 expect((await wheelRead(page)).coins).toBe(before.coins+30);
 await j.boot();expect((await wheelRead(page)).room).toBe(SHEARS);
 await trip('reload');expect((await wheelRead(page)).coins).toBe(before.coins+30);
});

test('Shears tally • real rotated touch jump/side slash and ordinary retreat from the physical rack',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
   const page=await ctx.newPage();await auditTouches(page);
   const j=await oldShears(page,{flags:{'design:west':1,[SETTLED]:1},collected:['coins:a_salt:53,7'],coins:73});
   const touch=new FannTouch(page,await ctx.newCDPSession(page));
   const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
   let held=0;
   const stroke:Stroke=async(keys,n)=>{
     const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
     const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(X)?BIT.attack:0);
     if(bits!==held){
       if(held)await touch.releaseAtNextFrame();
       await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
       if(x||y)await touch.stick(x,y,2);
       if(keys.includes(J))await touch.button('jump',1);
       if(keys.includes(X))await touch.button('attack',3);
       if(bits)await touch.mask(bits);
       held=bits;
     }
     await j.drive([],n);
   };
   // Use the established actual keyboard shaft approach; the complete NEW
   // challenge from the old rack and back must use only real touch.
   await shearsWheelDescent(j);await shearsWheelAscent(j,async name=>{
     if(name!=='190-actual-Shears-lower-rack-dry-support')return;
     const base=await audit();
     await course(j,stroke,tag=>j.capture(info,'touch-'+tag));
     await stroke([],2);
     expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:3});
     expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
   });
   expect((await wheelRead(page)).coins).toBe(103);
 }finally{await ctx.close();}
});
