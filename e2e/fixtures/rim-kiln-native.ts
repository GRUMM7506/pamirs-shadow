import {readLiveTeaModal} from './live-tea-gear';
/** Recovered 219/220 browser preflight. Positive routes use only real native key/touch input. */
import {expect,type Page,type BrowserContext} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {RimKilnRoadTrial} from '../../src/game/entities/rim-kiln-road-trial';
import type {Solid} from '../../src/engine/tilemap';
import {BIT} from '../../src/engine/input';
import {FannTouch,type FannWindow} from '../fann-input';
import {kilnBoot,GAUGE,KILN,chamberHistory} from './kiln-native';
import {continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {trackTenRead,untilTen,D,J,L,R,U,A} from './pamir-track-ten-native';
import {sixFine,sixHop} from './pamir-track-six-native';
import {stay,drop,up,down,pressUp} from './fann-paper-native';
import {RIM_KILN_ROAD_GATE as ENTRY,RIM_KILN_ROAD_RECEIPT as APPROACH,RIM_KILN_ROAD_ROOM as ROAD} from '../../src/world/kiln-rim-road-route';
const PAYOFF='design:rim_kiln_payoff',END='rim_kiln_end';
type EndObserver={holdTicks:number;nicheOpen:boolean;rays:readonly [boolean,boolean];earned:boolean;cover:Solid};
export {GAUGE,KILN,ROAD,END,ENTRY,APPROACH,PAYOFF,D,J,L,R,U,A,stay,drop,up,down,pressUp,sixFine,sixHop};
export const V='KeyV',kilnKeys=continuousTrackKeys;
type W=Window&{__game:Game};
export async function rimKilnBoot(page:Page,room=KILN,extra:Partial<SaveData>={}){
 const visited=[...chamberHistory,KILN,...(room===ROAD||room===END?[ROAD]:[]),...(room===END?[END]:[])];
 const j=await kilnBoot(page,room,{saveId:GAUGE,visited,abilities:['swim','double','light'],bosses:['nahang','bronze','dark'],...extra});
 await j.boot();expect((await kilnRead(page)).room).toBe(room);return j;
}
export async function kilnRead(page:Page){
 const base=await trackTenRead(page);
 const state=await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;
  const a=p.ents.find(e=>'vent1Lit'in e&&'activeDraft'in e) as RimKilnRoadTrial|undefined;
  const b=p.ents.find(e=>'holdTicks'in e&&'nicheOpen'in e&&'cover'in e) as unknown as EndObserver|undefined;
  const q=p.player;
  return {draft:a?{vent1:a.vent1Lit,vent2:a.vent2Lit,stage:a.stage,liftDistance:a.liftDistance,liftTicks:a.liftTicks,activeDraft:a.activeDraft,earned:a.earned,ventProgress:a.ventProgress}:null,
   mirrors:b?{hold:b.holdTicks,opened:b.nicheOpen,rays:[...b.rays],earned:b.earned,physical:p.map.solidRect(b.cover.x+1,b.cover.y+1,b.cover.w-2,b.cover.h-2)}:null,
   facing:q.facing,owned:[...p.save.amulets],equipped:[...p.save.equipped],light:p.light,lighting:p.lighting,modalName:p.modal?.constructor.name??null,modalSel:(p.modal as {sel?:number}|null)?.sel??null};
 });
 if(state.modalName!==null){const tea=await readLiveTeaModal(page);state.modalName=tea.name;state.modalSel=tea.sel??null;}
 return {...base,...state};
}
export type KilnState=Awaited<ReturnType<typeof kilnRead>>;
export async function untilKiln(j:TrackNative,h:Stroke,keys:string[],want:(s:KilnState)=>boolean,max=160){
 let s=await kilnRead(j.page);for(let i=0;i<max&&!want(s);i++){await h(keys,1);s=await kilnRead(j.page);}expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export async function kilnTouch(j:TrackNative,c:BrowserContext){
 const touch=new FannTouch(j.page,await c.newCDPSession(j.page));let held=0;
 const h:Stroke=async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
 const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(A)?BIT.attack:0)|(keys.includes(V)?BIT.light:0);
 if(bits!==held){if(held)await touch.releaseAtNextFrame();await j.page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
 if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes(A))await touch.button('attack');if(keys.includes(V))await touch.button('light');if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);
 };return h;
}
export async function kilnMouth(j:TrackNative,h:Stroke){
 await untilTen(j,[L],s=>s.x<=15,650,h,1);await sixFine(j,14.5,11,h);
 for(const f of [8,6,3])await sixHop(j,14.5,f,h);
}
export async function roadControl(j:TrackNative,h:Stroke){
 await sixFine(j,14.5,32,h);for(const f of [29,26])await sixHop(j,14.5,f,h);await sixFine(j,30.5,27,h);
}
export async function roadReturn(j:TrackNative,h:Stroke){
 await untilTen(j,[L],s=>s.x<=14.5,200,h,1);await stay(j,h,29);await sixFine(j,14.5,29,h);await drop(j,h,32);
 await down(j,h,KILN,3);for(const f of [6,8,11])await drop(j,h,f);await sixFine(j,18.5,11,h);
}
export async function crystal(j:TrackNative,h:Stroke){
 await sixFine(j,21.5,27,h);await h([R],1);await h([],4);const before=(await kilnRead(j.page)).light;
 await h([A],1);await h([],28);expect((await kilnRead(j.page)).light).toBeGreaterThan(before);
}
export async function lightVent(j:TrackNative,h:Stroke,which:1|2){
 await sixFine(j,which===1?30.5:42.5,which===1?27:21,h);
 await h([which===1?R:L],1);await h([],4);await h([V],22);await h([],1);
 expect((await kilnRead(j.page)).draft?.[which===1?'vent1':'vent2']).toBe(true);
}
export async function draftRise(j:TrackNative,h:Stroke,which:1|2,paid=false){
 const departure=which===1?32.5:43.5,shaft=which===1?34.5:45.5,top=which===1?20.4:14.4,landing=which===1?39.5:50.5,floor=which===1?21:15;
 await untilTen(j,[R],s=>s.x>=departure,100,h,1);await h([R,J],1);await untilTen(j,[R,J],s=>s.x>=shaft,90,h,1);
 let s=await kilnRead(j.page),actualLiftSamples=0;for(let i=0;i<90&&s.f>top;i++){await h(s.x>shaft+.6?[L,J]:s.x<shaft-.3?[R,J]:[J],1);s=await kilnRead(j.page);if(s.draft?.activeDraft===which)actualLiftSamples++;}expect(s.f,JSON.stringify(s)).toBeLessThanOrEqual(top);expect(actualLiftSamples).toBeGreaterThanOrEqual(12);
 await untilTen(j,[R,J],s=>s.x>=landing,100,h,1);await stay(j,h,floor);if(paid)expect((await kilnRead(j.page)).draft?.stage).toBe(0);else expect((await kilnRead(j.page)).draft?.stage).toBeGreaterThanOrEqual(which);
}
export async function draftMiss(j:TrackNative,h:Stroke,which:1|2,lit:boolean){
 const departure=which===1?32.5:43.5,catchFloor=which===1?29:23,retryX=which===1?33.5:44.5,backX=which===1?31.5:42.5,backFloor=which===1?27:21;
 await untilTen(j,[R],s=>s.x>=departure,100,h,1);if(!lit)await h([R,J],1);
 await untilKiln(j,h,[R],s=>s.ground&&s.f===catchFloor,110);const caught=await kilnRead(j.page);
 expect(caught).toMatchObject({room:ROAD,hp:5,deaths:0,wet:false,flags:expect.not.objectContaining({[APPROACH]:1})});
 await sixFine(j,retryX,catchFloor,h);await sixHop(j,backX,backFloor,h);await sixFine(j,which===1?30.5:42.5,backFloor,h);
 expect((await kilnRead(j.page)).roomTime-caught.roomTime).toBeLessThan(240);
}
export async function finishRoad(j:TrackNative,h:Stroke){
 await lightVent(j,h,1);await draftRise(j,h,1);await lightVent(j,h,2);await draftRise(j,h,2);
 await sixFine(j,51.5,15,h);await pressUp(j,h);expect(await kilnRead(j.page)).toMatchObject({flags:{[APPROACH]:1},draft:{earned:true}});
}
export async function endRoof(j:TrackNative,h:Stroke){
 // From actual finish, climb side service shaft to upper gallery by ordinary physical recovery.
 await sixFine(j,55.5,15,h);for(const f of [18,21,24,27,30])await drop(j,h,f);
 await untilTen(j,[L],s=>s.x<=14.5,400,h,1);await stay(j,h,32);await sixFine(j,14.5,32,h);
 for(const f of [29,26,23,20,17,14,11])await sixHop(j,14.5,f,h);
 await sixFine(j,41.5,11,h);await sixHop(j,43.5,8,h);await sixFine(j,44.5,8,h);for(const f of [6,3])await sixHop(j,44.5,f,h);
}
export async function endControl(j:TrackNative,h:Stroke){
 await sixFine(j,74.5,32,h);for(const f of [29,26,23,20,17,14])await sixHop(j,74.5,f,h);await sixHop(j,70.5,13,h);await sixFine(j,45.5,13,h);
}
export async function endReturn(j:TrackNative,h:Stroke){
 await untilTen(j,[R],s=>s.x>=74.5,300,h,1);await stay(j,h,14);await sixFine(j,74.5,14,h);
 for(const f of [17,20,23,26,29,32])await drop(j,h,f);await down(j,h,ROAD,3);for(const f of [6,8])await drop(j,h,f);
 await untilTen(j,[L],s=>s.x<=41.5,90,h,1);await stay(j,h,11);await sixFine(j,41.5,11,h);
}
export async function kilnClaim(j:TrackNative,h:Stroke){
 await sixHop(j,45.5,10,h);await sixHop(j,45.5,8,h);await sixFine(j,51.5,8,h);await pressUp(j,h);
 expect(await kilnRead(j.page)).toMatchObject({flags:{[PAYOFF]:1},mirrors:{earned:true,opened:true},owned:expect.arrayContaining(['warm_clay'])});
 // Escape the physical niche before returning to the hatch.
 await sixFine(j,52.5,8,h);await drop(j,h,13);
}
export async function galleryReturn(j:TrackNative,h:Stroke){
 await sixFine(j,14.5,11,h);for(const f of [14,17,20,23,26,29,32])await drop(j,h,f);
 await down(j,h,KILN,3);for(const f of [6,8,11])await drop(j,h,f);await sixFine(j,18.5,11,h);
}
