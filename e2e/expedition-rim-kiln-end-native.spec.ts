import {expect,test,type Page} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {amuletCatalog} from '../src/game/amulets';
import {auditTouches,type FannWindow} from './fann-input';
import {safeTrack,captureTrack,watchNetWrites,netRaw,netWrites,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {snowSlot} from './fixtures/pamir-track-ten-native';
import {bootRigger} from './fixtures/rigger-native';
import {ROAD,END,KILN,APPROACH,PAYOFF,V,J,L,R,U,rimKilnBoot,kilnKeys,kilnRead,finishRoad,endRoof,endControl,endReturn,galleryReturn,kilnClaim,sixFine,up,kilnTouch,stay} from './fixtures/rim-kiln-native';
type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});test.setTimeout(480000);
test('220 genuine two drafts and roof, sequential/off-centre and jumping beams denied, true same-ground 18 ticks then physical claim',async({page},info)=>{
 await watchNetWrites(page);const j=await rimKilnBoot(page,ROAD),h=kilnKeys(j);
 await sixFine(j,19.5,27,h);await sixFine(j,30.5,27,h);await finishRoad(j,h);await endRoof(j,h);await up(j,h,END,32);await endControl(j,h);
 expect(await kilnRead(page)).toMatchObject({room:END,mirrors:{opened:false,physical:true,earned:false},...safeTrack});
 const raw=await netRaw(page),writes=await netWrites(page);
 await sixFine(j,43.5,13,h);await h([L],1);await h([],4);await h([V],24);expect((await kilnRead(page)).mirrors).toMatchObject({hold:0,rays:[true,false],opened:false});
 await sixFine(j,47.5,13,h);await h([R],1);await h([],4);await h([V],24);expect((await kilnRead(page)).mirrors).toMatchObject({hold:0,rays:[false,true],opened:false});
 await sixFine(j,45.5,13,h);await h([],3);await h([J],1);expect((await kilnRead(page)).vy).toBeLessThan(0);let airborne=await kilnRead(page);for(let k=0;k<35&&airborne.f>10.3;k++){await h([J],1);airborne=await kilnRead(page);console.log('220 airborne native tick',k,airborne.f,airborne.vy,airborne.ground);}expect(airborne.f).toBeLessThanOrEqual(10.3);expect(airborne.ground).toBe(false);await h([J,V],1);expect((await kilnRead(page)).mirrors).toMatchObject({hold:0,rays:[false,false],opened:false});await h([],3);await stay(j,h,10);
 await h([],2);await h(['ArrowDown',J],1);await stay(j,h,13);await sixFine(j,45.5,13,h);
 await h([V],17);expect((await kilnRead(page)).mirrors).toMatchObject({hold:17,rays:[true,true],opened:false,physical:true});
 await h([],1);expect((await kilnRead(page)).mirrors?.hold).toBe(0);
 await h([V],18);expect((await kilnRead(page)).mirrors).toMatchObject({hold:18,rays:[true,true],opened:true,physical:false,earned:false});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);await captureTrack(j,info,'220-real-two-simultaneous-rays-before-claim');
 const before=await snowSlot(page);await kilnClaim(j,h);const after=await snowSlot(page);
 expect(after.save.flags[PAYOFF]).toBe(1);expect(after.save.amulets.filter(a=>a==='warm_clay')).toHaveLength(1);expect(after.save.equipped).not.toContain('warm_clay');expect(after.save.coins).toBe(before.save.coins);expect(after.other).toEqual(before.other);expect(await netWrites(page)).toBe(writes+1);
 expect(after.json?.flags[PAYOFF]).toBe(1);await endReturn(j,h);await captureTrack(j,info,'220-reciprocal-road-after-actual-claim');
});
test('220 actual receipt-only roof gate cold malformed then true1, no kit free return before claim',async({page})=>{
 const j=await rimKilnBoot(page,ROAD),h=kilnKeys(j);await sixFine(j,30.5,27,h);await finishRoad(j,h);await endRoof(j,h);
 for(const raw of [0,true,2,'1',-1]){
  await page.evaluate(({raw,key})=>{((window as unknown as W).__game.scene as Play).save.flags[key]=raw as number;},{raw,key:APPROACH});
  await h([],40);expect((await kilnRead(page)).gates).toContainEqual(expect.objectContaining({flag:APPROACH,closed:true,physical:true,allowed:false}));await h([J],28);await h([],40);expect(await kilnRead(page)).toMatchObject({room:ROAD,...safeTrack});
 }
 await page.evaluate(key=>{const p=(window as unknown as W).__game.scene as Play;p.save.flags[key]=1;p.save.abilities=[];p.save.bosses=[];},APPROACH);
 await h([],45);await up(j,h,END,32);await endControl(j,h);await h([V],45);expect(await kilnRead(page)).toMatchObject({room:END,abilities:[],mirrors:{hold:0,opened:false,earned:false}});
 await endReturn(j,h);await galleryReturn(j,h);expect(await kilnRead(page)).toMatchObject({room:KILN,...safeTrack,abilities:[]});expect((await kilnRead(page)).flags[PAYOFF]).toBeUndefined();
});
test('220 trusted rotated touch actual simultaneous mirror and supported claim, no keyboard in chamber',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await c.newPage();await auditTouches(page);const j=await rimKilnBoot(page,ROAD),k=kilnKeys(j);await sixFine(j,30.5,27,k);await finishRoad(j,k);await endRoof(j,k);await up(j,k,END,32);await k([],3);
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),before=await audit(),h=await kilnTouch(j,c);await endControl(j,h);await h([V],18);expect((await kilnRead(page)).mirrors).toMatchObject({opened:true,rays:[true,true]});await kilnClaim(j,h);await endReturn(j,h);await h([],3);
  expect(await kilnRead(page)).toMatchObject({room:ROAD,flags:{[PAYOFF]:1},owned:expect.arrayContaining(['warm_clay']),...safeTrack});expect(await audit()).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:2});await captureTrack(j,info,'220-touch-real-claim-return');
 }finally{await c.close();}
});
async function tapUi(page:Page,j:TrackNative,x:number,y:number){
 const v=await page.evaluate(()=>(window as unknown as {__view():{w:number;h:number;ox:number;oy:number;rot:boolean}}).__view());
 const vp=page.viewportSize()!,k=Math.min((v.rot?vp.height:vp.width)/480,(v.rot?vp.width:vp.height)/270),
  u=(x+v.ox-v.w/2)*k,w=(y+v.oy-v.h/2)*k;
 const taps=await page.evaluate(async({x,y,ox,oy})=>{const g=(window as unknown as W).__game;g.render(1);g.render(1);const path='/src/ui/taps.ts',m=await import(/* @vite-ignore */path) as typeof import('../src/ui/taps');const hit=m.hitTap(x+ox,y+oy);return {hitY:hit?.ay,selected:m.tapItems().filter(t=>t.sel).map(t=>t.ay)};},{x,y,ox:v.ox,oy:v.oy});console.log('Actual render tap hit',taps);expect(taps.hitY).toBe((x>240?8:0)+Math.floor((y-35)/22));await page.touchscreen.tap(vp.width/2+(v.rot?-w:u),vp.height/2+(v.rot?u:w));await j.drive([],80);
}
async function gear(j:TrackNative,h:Stroke){
 await sixFine(j,80.5,11,h);await h([],3);await h([U],1);await h([],15);
 console.log('actual old samovar state',JSON.stringify(await kilnRead(j.page)));
 await j.page.waitForFunction(()=>(window as unknown as W).__game.scene instanceof Object&&((window as unknown as W).__game.scene as Play).modal?.constructor.name==='ChaykhanaMenu',null,{timeout:10000});await h([],12);
 await h(['Enter'],1);await h([],3);await j.page.waitForFunction(()=>((window as unknown as W).__game.scene as Play).modal?.constructor.name==='AmuletView',null,{timeout:10000});await h([],3);
}
async function standTea(j:TrackNative,h:Stroke){
 await h([],3);await h(['Escape'],1);await h([],4);await h(['Escape'],1);await h([],4);expect((await kilnRead(j.page)).modalName).toBeNull();
}
async function drain(j:TrackNative,h:Stroke){await h([V],1);const start=await kilnRead(j.page);expect(start.lighting).toBe(true);await h([V],120);const end=await kilnRead(j.page);expect(end.lighting).toBe(true);expect(end.roomTime-start.roomTime).toBe(120);await h([],1);return start.light-end.light;}
test('220 actual old samovar two-column sixteen rows direct trusted adjacent taps, same-input drain and Wick not stacked',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await c.newPage();await auditTouches(page);const all=amuletCatalog(true).filter(a=>a.id!=='copper_glint').map(a=>a.id);expect(all).toHaveLength(16);
  const j=await bootRigger(page,{room:'l_cave',saveId:'l_cave',abilities:['light'],visited:['l_cave'],amulets:all,equipped:[],slotsMax:6,lightMax:3,flags:{[APPROACH]:1,[PAYOFF]:1,'design:rim_mirror_payoff':1}});await j.boot();const h=kilnKeys(j);
  expect(await kilnRead(page)).toMatchObject({room:'l_cave',owned:all,equipped:[]});await gear(j,h);await captureTrack(j,info,'220-actual-old-samovar-sixteen-gear-rows');
  await tapUi(page,j,350,200);expect(await kilnRead(page)).toMatchObject({modalSel:15,equipped:['warm_clay']});
  await tapUi(page,j,350,179);expect(await kilnRead(page)).toMatchObject({modalSel:14,equipped:['warm_clay','quiet_water']});
  await tapUi(page,j,350,179);expect((await kilnRead(page)).equipped).toEqual(['warm_clay']);await standTea(j,h);
  const warm=await drain(j,h);expect(warm).toBeCloseTo(.216,3);
  await gear(j,h);await tapUi(page,j,350,200);expect((await kilnRead(page)).equipped).toEqual([]);await standTea(j,h);const plain=await drain(j,h);expect(plain).toBeCloseTo(.3,3);
  await gear(j,h);await tapUi(page,j,110,155);expect((await kilnRead(page)).equipped).toEqual(['wick']);await tapUi(page,j,350,200);expect((await kilnRead(page)).equipped).toEqual(['wick','warm_clay']);await standTea(j,h);const wick=await drain(j,h);expect(wick).toBeCloseTo(.144,3);
  console.log('220 same 120 native Light ticks',JSON.stringify({warm,plain,wick}));
 }finally{await c.close();}
});
