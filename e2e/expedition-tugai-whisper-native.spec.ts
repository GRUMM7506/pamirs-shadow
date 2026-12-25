import {expect,test,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import type {Play} from '../src/game/play';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {captureTrack,netRaw,netWrites,watchNetWrites,safeTrack,rawOpen,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {snowSlot,trackTenRead,untilTen} from './fixtures/pamir-track-ten-native';
import {sixFine,sixHop} from './fixtures/pamir-track-six-native';
import {REEDS,WHISPER,SWAMP,CAMP,DISCOVER,ENTRY,CAMP_GATE,F,flags,visits,D,J,L,R,U,whisperBoot,whisperRead,whisperKeys,untilWhisper,stay,drop,through,down,up,reedsMouth,reedsReturn,root,bottom,fromBottom,roof,fromRoof,allReciprocals,farBank,diveUnder,riseNear} from './fixtures/tugai-whisper-native';

test.use({serviceWorkers:'block'});
test.setTimeout(480_000);
async function puzzle(j:TrackNative,h:Stroke,info:TestInfo,prefix:string,low=false){
 const shot=(name:string)=>captureTrack(j,info,'211-'+prefix+'-'+name);
 await root(j,h);await h([],4);const before=await whisperRead(j.page);expect(before.actor?.quietTicks).toBeLessThan(48);await shot('actual-root-feather');
 await h([R],1);expect((await whisperRead(j.page)).actor).toMatchObject({quietTicks:0,quietWitness:false});
 await root(j,h);await untilWhisper(j,h,[],s=>s.actor?.quietWitness===true,65);expect((await whisperRead(j.page)).actor).toMatchObject({phase:'ready',quietTicks:48});await shot('actual-neutral-feather-ready');
 await farBank(j,h);await shot('actual-supported-overhead');const under=await diveUnder(j,h,low);if(low)expect(under.air).toBeLessThan(70);
 await shot('actual-under-root');const nadir=await riseNear(j,h);if(low){expect(nadir).toBeGreaterThan(0);expect(nadir).toBeLessThan(70);console.log('Actual head-clear low air',nadir);}expect(await whisperRead(j.page)).toMatchObject({room:WHISPER,air:600,hp:5,ground:true,wet:false,actor:{phase:'landed',crossingWitness:true,earned:false}});
 await shot('actual-fence-before-read');await h([],8);const beforeSave=await snowSlot(j.page),n=await netWrites(j.page);expect(beforeSave.save.flags[DISCOVER]).toBeUndefined();await h([U],1);await h([],15);
 const earned=await snowSlot(j.page);expect(earned.json).toEqual({...beforeSave.save,time:beforeSave.save.time+1,flags:{...beforeSave.save.flags,[DISCOVER]:1}});expect(earned.other).toEqual(beforeSave.other);expect(await netWrites(j.page)).toBe(n+1);
 expect((await whisperRead(j.page)).actor).toMatchObject({phase:'earned',earned:true,fenceProgress:1});await shot('actual-earned-fence');
 await h([U],30);await h([],3);await h([U],1);await h([],4);expect(await netRaw(j.page)).toBe(earned.raw);expect(await netWrites(j.page)).toBe(n+1);return earned;
}
test('211: actual old Reed route, interrupted neutral dwell and real far-side low air dive under root, immediate receipt, all six reciprocal paths and reload',async({page},info)=>{
 await watchNetWrites(page);const j=await whisperBoot(page,REEDS,{flags:{...flags,'map:secrets':1}}),h=whisperKeys(j);
 await page.evaluate(()=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=5;Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.saveSettings();g.onQuality?.();});
 expect(await whisperRead(page)).toMatchObject({room:REEDS,mapKnown:null});await reedsMouth(j,h);expect(await whisperRead(page)).toMatchObject({room:REEDS,preview:null,mapKnown:null});await captureTrack(j,info,'211-actual-hidden-old-mouth');
 await through(j,h,R,WHISPER,11);expect(await whisperRead(page)).toMatchObject({room:WHISPER,mapKnown:'visited',secret:true});
 const earned=await puzzle(j,h,info,'keyboard',true);await allReciprocals(j,h);expect(await whisperRead(page)).toMatchObject({room:REEDS,...safeTrack,coins:earned.save.coins,collected:earned.save.collected,saveId:REEDS,flags:earned.save.flags});
 await j.boot();expect(await whisperRead(page)).toMatchObject({room:REEDS,...safeTrack});await reedsMouth(j,h);await through(j,h,R,WHISPER,11);await sixFine(j,31.5,11,h);const raw=await netRaw(page),n=await netWrites(page);await h([U],1);await h([],12);expect(await whisperRead(page)).toMatchObject({actor:{fenceProgress:1},flags:{[DISCOVER]:1}});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await captureTrack(j,info,'211-actual-reload-earned-fence');
});
test('211: trusted rotated touch genuine Double and far dive, real fence receipt and all six physical routes, no keyboard during trial',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await c.newPage();await auditTouches(page);await watchNetWrites(page);const j=await whisperBoot(page),k=whisperKeys(j);await reedsMouth(j,k);await through(j,k,R,WHISPER,11);await k([],3);
 const touch=new FannTouch(page,await c.newCDPSession(page));let held=0;const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit();
 const h:Stroke=async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
 if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);};
 const earned=await puzzle(j,h,info,'touch');await allReciprocals(j,h);await h([],3);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
 expect(await whisperRead(page)).toMatchObject({room:REEDS,...safeTrack,coins:earned.save.coins,collected:earned.save.collected,flags:earned.save.flags});
 }finally{await c.close();}
});
test('211: actual near-only shallow swim cannot cross real wood or earn, safe dry retry and no write',async({page},info)=>{
 await watchNetWrites(page);const j=await whisperBoot(page),h=whisperKeys(j);await reedsMouth(j,h);await through(j,h,R,WHISPER,11);await root(j,h);await untilWhisper(j,h,[],s=>s.actor?.quietWitness===true,65);
 const raw=await netRaw(page),n=await netWrites(page);
 await sixFine(j,31.5,11,h);await untilWhisper(j,h,[R],s=>s.x>=34.5,90);await untilWhisper(j,h,[D],s=>s.wet&&!s.headClear&&s.y>=12.3,90);
 for(let i=0;i<100;i++){const s=await whisperRead(page);await h(s.y>12.2?[R,U]:[R,D],1);}
 expect(await whisperRead(page)).toMatchObject({actor:{quietWitness:false,farWitness:false,crossingWitness:false,earned:false}});expect((await whisperRead(page)).right).toBeLessThanOrEqual(39);
 await captureTrack(j,info,'211-actual-shallow-root-block');await riseNear(j,h);await h([U],1);await h([],8);
 expect(await whisperRead(page)).toMatchObject({room:WHISPER,...safeTrack,actor:{earned:false,fenceProgress:0}});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});
function gate(face:readonly[number,number,number,number],flag:string,cold:boolean){return {x:face[0],y:face[1],w:face[2],h:face[3],flag,closed:cold,physical:cold,allowed:!cold,overlaps:false};}
test('211: actual both Reed sides independently require owned Swim and Double; raw flags do not open physical gate',async({page},info)=>{
 const j=await whisperBoot(page),h=whisperKeys(j);await reedsMouth(j,h);
 const set=(kit:string[])=>page.evaluate(({kit})=>{const p=(window as unknown as FannWindow).__game.scene as Play;p.save.abilities=kit as typeof p.save.abilities;p.save.flags['ab:double']=1;p.save.flags['ab:swim']=1;},{kit});
 const cold=async(room:string,face:readonly[number,number,number,number],dir:string,f:number)=>{for(const kit of [['double'],['swim'],[]]){await untilWhisper(j,h,[dir===R?L:R],s=>s.room===room&&s.ground&&s.f===f&&(dir===R?s.right<148.75:s.left>1.25),80);await h([],8);await set(kit);await untilTen(j,[],s=>s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&!g.allowed&&g.closed&&g.physical&&!g.overlaps),45,h,1);await h([dir],65);await h([],5);const s=await trackTenRead(page,[face],true);expect(s).toMatchObject({room,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(face,ENTRY,true));expect(s.tiles).toEqual([rawOpen(face)]);await captureTrack(j,info,'211-actual-cold-'+room+'-'+kit.join('_'));await untilWhisper(j,h,[dir===R?L:R],s=>s.room===room&&s.ground&&s.f===f&&(dir===R?s.right<148.75:s.left>1.25),80);await h([],8);await set(['double','swim']);await untilTen(j,[],s=>s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.allowed&&!g.closed&&!g.physical),45,h,1);}};
 await cold(REEDS,F.reeds,R,45);await through(j,h,R,WHISPER,11);await sixFine(j,3.5,11,h);await cold(WHISPER,F.west,L,11);await through(j,h,L,REEDS,45);await reedsReturn(j,h);
});
test('211: actual receipt-only Swamp both dry directions, strict malformed raw discovery denied on both physical faces',async({page},info)=>{
 const j=await whisperBoot(page,SWAMP,{visited:[...visits,SWAMP],flags:{...flags,[DISCOVER]:1}}),h=whisperKeys(j);
 await stay(j,h,5);for(const f of [8,11])await drop(j,h,f);await sixFine(j,14.5,11,h);await roof(j,h);await page.evaluate(()=>{((window as unknown as FannWindow).__game.scene as Play).save.abilities=[];});
 const set=(v:number|string|boolean)=>page.evaluate(({DISCOVER,v})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags[DISCOVER]=v as number;},{DISCOVER,v});
 const cold=async(room:string,face:readonly[number,number,number,number],isDown:boolean)=>{for(const v of [true,2,'1',-1,0]){await set(v);await h([],30);if(isDown){await h([D,J],1);await stay(j,h,33);}else{await h([J],22);await stay(j,h,3);}await h([],8);const s=await trackTenRead(page,[face],true);expect(s).toMatchObject({room,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(face,DISCOVER,true));expect(s.tiles).toEqual([rawOpen(face)]);await captureTrack(j,info,'211-actual-cold-receipt-'+room+'-'+String(v));if(isDown)await sixHop(j,14.5,32,h);}await set(1);await untilTen(j,[],s=>s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.allowed&&!g.closed&&!g.physical),45,h,1);};
 await cold(SWAMP,F.swamp,false);await up(j,h,WHISPER,32);await fromBottom(j,h);await root(j,h);await bottom(j,h);await cold(WHISPER,F.bottom,true);await down(j,h,SWAMP,3);await fromRoof(j,h);await sixFine(j,20.5,11,h);expect(await whisperRead(page)).toMatchObject({room:SWAMP,...safeTrack,abilities:[],flags:{[DISCOVER]:1}});
});
test('211: actual Swim-only Camp both reciprocal dry, missing Swim and malformed receipt separately physically deny',async({page},info)=>{
 const j=await whisperBoot(page,CAMP,{visited:[...visits,CAMP],flags:{...flags,[DISCOVER]:1}}),h=whisperKeys(j);
 await sixFine(j,14.5,11,h);for(const f of [13,15])await drop(j,h,f);
 const set=(kit:string[],v:number|string|boolean)=>page.evaluate(({kit,v,DISCOVER})=>{const p=(window as unknown as FannWindow).__game.scene as Play;p.save.abilities=kit as typeof p.save.abilities;p.save.flags[DISCOVER]=v as number;},{kit,v,DISCOVER});
 const cold=async(room:string,face:readonly[number,number,number,number],isDown:boolean)=>{for(const [kit,v] of [[[],1],[['swim'],true],[['swim'],'1'],[['swim'],0]] as [string[],number|string|boolean][]){await set(kit,v);await h([],30);if(isDown){await h([D,J],1);await stay(j,h,16);}else{await h([J],22);await stay(j,h,3);}await h([],8);const s=await trackTenRead(page,[face],true);expect(s).toMatchObject({room,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(face,CAMP_GATE,true));await captureTrack(j,info,'211-actual-cold-camp-'+room+'-'+String(v));if(isDown){await sixHop(j,14.5,13,h);await drop(j,h,15);}}await set(['swim'],1);await untilTen(j,[],s=>s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.allowed&&!g.closed&&!g.physical),45,h,1);};
 await cold(CAMP,F.camp,true);await down(j,h,WHISPER,3);await fromRoof(j,h);await root(j,h);await roof(j,h);await cold(WHISPER,F.roof,false);await up(j,h,CAMP,11);await sixFine(j,24.5,11,h);expect(await whisperRead(page)).toMatchObject({room:CAMP,...safeTrack,abilities:['swim'],flags:{[DISCOVER]:1}});
});
test('211: actual historic rooted archives remain dry, independent Reed and Camp/Swamp and strict numeric receipt, missing visits fallback',async({browser,baseURL})=>{
 for(const v of [
 {visited:[...visits,WHISPER],kit:['double','swim'],flags,want:WHISPER},
 {visited:visits,kit:['double','swim'],flags,want:REEDS},
 {visited:[CAMP,WHISPER],kit:['swim'],flags:{...flags,[DISCOVER]:1},want:WHISPER},
 {visited:[CAMP,WHISPER],kit:['swim'],flags:{...flags,[DISCOVER]:true as unknown as number},want:CAMP},
 {visited:[CAMP,SWAMP,WHISPER],kit:[],flags:{...flags,[DISCOVER]:1},want:WHISPER},
 {visited:[CAMP,SWAMP,WHISPER],kit:[],flags:{...flags,[DISCOVER]:'1' as unknown as number},want:SWAMP},
 {visited:[WHISPER],kit:['double','swim'],flags:{...flags,[DISCOVER]:1},want:null},
 ]){const c=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await c.newPage();await watchNetWrites(page);const j=await whisperBoot(page,WHISPER,{visited:v.visited,abilities:v.kit as ('double'|'swim')[],flags:v.flags});const s=await whisperRead(page);if(v.want)expect(s).toMatchObject({room:v.want,...safeTrack});else expect(s.room).not.toBe(WHISPER);const raw=await netRaw(page);await j.boot();expect(await whisperRead(page)).toMatchObject({room:s.room,...safeTrack});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);}finally{await c.close();}}
});
test('211: all six real AABB overlaps revoke safely, clear physical closure and genuine re-open reciprocal',async({page},info)=>{
 const j=await whisperBoot(page,REEDS,{flags:{...flags,[DISCOVER]:1}}),h=whisperKeys(j);
 const alter=(flag:string,warm:boolean)=>page.evaluate(({flag,warm,ENTRY,DISCOVER})=>{const p=(window as unknown as FannWindow).__game.scene as Play;if(flag===ENTRY)p.save.abilities=warm?['double','swim']:['swim'];else p.save.flags[DISCOVER]=warm?1:'1' as unknown as number;},{flag,warm,ENTRY,DISCOVER});
 const closeThenOpen=async(face:readonly[number,number,number,number],flag:string)=>{await h([],8);expect((await trackTenRead(page)).gates).toContainEqual(gate(face,flag,true));await alter(flag,true);await untilTen(j,[],s=>s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.allowed&&!g.closed&&!g.physical),45,h,1);};
 const overlap=async(room:string,face:readonly[number,number,number,number],flag:string,keys:string[],retreat?:[number,number])=>{
 await h([],2);let s=await trackTenRead(page);for(let i=0;i<70&&!s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.overlaps);i++){await h(keys,1);s=await trackTenRead(page);}
 expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:true}));await alter(flag,false);await h(keys,1);s=await trackTenRead(page);expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:false}));await captureTrack(j,info,'211-actual-overlap-'+room+'-'+face[1]);
 if(retreat){await sixFine(j,...retreat,h);await closeThenOpen(face,flag);}else if(keys[0]===J){await stay(j,h,3);await closeThenOpen(face,flag);}else await alter(flag,true);
 };
 await reedsMouth(j,h);await overlap(REEDS,F.reeds,ENTRY,[R],[147.5,45]);await through(j,h,R,WHISPER,11);await sixFine(j,3.5,11,h);await overlap(WHISPER,F.west,ENTRY,[L],[3.5,11]);await through(j,h,L,REEDS,45);await sixFine(j,147.5,45,h);await through(j,h,R,WHISPER,11);
 await bottom(j,h);await overlap(WHISPER,F.bottom,DISCOVER,[D,J]);await untilTen(j,[D,J],s=>s.room===SWAMP,100,h,1);await stay(j,h,3);await overlap(SWAMP,F.swamp,DISCOVER,[J]);await up(j,h,WHISPER,32);await fromBottom(j,h);await roof(j,h);await overlap(WHISPER,F.roof,CAMP_GATE,[J]);await up(j,h,CAMP,11);await sixFine(j,14.5,11,h);for(const f of [13,15])await drop(j,h,f);await overlap(CAMP,F.camp,CAMP_GATE,[D,J]);await untilTen(j,[D,J],s=>s.room===WHISPER,100,h,1);await stay(j,h,3);await fromRoof(j,h);await through(j,h,L,REEDS,45);await reedsReturn(j,h);
});
