import {installPureObservers} from './preview-source-observers';
/** Card209: lawful old starts, real native input and read-only local trial witnesses. */
import {expect,type Page} from '@playwright/test';
import type {Play} from '../../src/game/play';
import type {Game} from '../../src/game/game';
import type {SaveData} from '../../src/game/save';
import type {PamirCopperTrial} from '../../src/game/entities/pamir-copper-trial';
import {bootRigger} from './rigger-native';
import {oldBosses,oldFlags,historic,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {sixFine,sixHop} from './pamir-track-six-native';
import {trackTenRead,untilTen,D,J,L,R,U,C} from './pamir-track-ten-native';
export {D,J,L,R,U,C};
export const SHUTTER='p_star_shutter',COPPER='p_copper',VANE='p_return_vane',BEACON='p_star_beacon';
export const LATCH='p_observatory_shutter',BOSS='boss:leopard',ENTRY='all:boss:leopard,p_observatory_shutter',DISCOVER='design:discover_p_copper';
export const flags={...oldFlags,p_watch_route_clear:1,p_watch_route_call:1,p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_vane_raised:1,p_return_report_sent:1,[LATCH]:1};
export const shutterVisits=['l_cave','r_sogd_names','p_shrine','p_bridge','p_peak','p_star','p_star_eaves',SHUTTER],vaneVisits=['l_cave','r_sogd_names','p_shrine','p_relief_ledge','p_relief_winch',VANE];
export const F={shutter:[13,33,4,1],roof:[13,0,4,1],bottom:[13,33,4,1],vane:[43,0,4,1]} as const;
type W=Window&{__game:Game};
export async function copperBoot(page:Page,room=SHUTTER,extra:Partial<SaveData>={},star=false){
 if(star)await page.addInitScript(()=>{localStorage.setItem('expedition4:pamir_shadow_ach',JSON.stringify(['allstars']));localStorage.setItem('expedition4:pamir_shadow_skin','star');});
 const j=await bootRigger(page,{room,saveId:room,abilities:historic,bosses:oldBosses,visited:room===SHUTTER?shutterVisits:room===VANE?vaneVisits:[...shutterVisits,COPPER],flags:room===VANE?{...flags,[DISCOVER]:1}:flags,...extra});await j.boot();return j;
}
export async function copperState(page:Page){
 const s=await trackTenRead(page);
 await installPureObservers(page);const e=await page.evaluate(async()=>{const p=(window as unknown as W).__game.scene as Play,q=p.player;
  const wp='/__pamir_e2e_pure_observers.js',mp='/__pamir_e2e_pure_observers.js';const [w,m]=await Promise.all([import(/* @vite-ignore */ wp),import(/* @vite-ignore */ mp)]) as [typeof import('../../src/world/world'),typeof import('../../src/ui/worldmap')];
  const room=w.getRoom('p_copper'),a=p.ents.find(e=>'hookWind'in e&&'launchWitness'in e) as PamirCopperTrial|undefined;
  return {actor:a?{phase:a.phase,launchWitness:a.launchWitness,hookWitness:a.hookWitness,popWitness:a.popWitness,landingWitness:a.landingWitness,hookWind:a.hookWind,earned:a.earned,reverse:a.getReverse(p)}:null,phaseTick:(p.time*.02)%(2*Math.PI)/.02,secret:p.def.secret===true,mapKnown:room?m.known(p,room):null,mapRoomSecret:room?.secret===true,star:p.perk('starjump'),frescoes:[...p.save.frescoes],hasHook:p.has('hook'),nativeGround:q.onGround&&q.body.vy>=0};});return {...s,...e};
}
export const stay=(j:TrackNative,h:Stroke,f:number,n=160)=>untilTen(j,[],s=>s.ground&&!s.wet&&s.f===f&&s.vy>=0,n,h,1);
export async function dropCopper(j:TrackNative,h:Stroke,f:number){await h([],2);await h([D,J],1);await stay(j,h,f);}
export async function shutterMouth(j:TrackNative,h:Stroke=continuousTrackKeys(j)){await sixFine(j,14.5,28,h);await dropCopper(j,h,31);}
export async function downCopper(j:TrackNative,h:Stroke,room:string,f:number){await h([],3);await h([D,J],1);await untilTen(j,[],s=>s.room===room,120,h,1);await stay(j,h,f);}
export async function upCopper(j:TrackNative,h:Stroke,room:string){await h([],3);await untilTen(j,[J],s=>s.room===room,120,h,1);return untilTen(j,[],s=>s.room===room&&s.ground&&s.vy>=0,110,h,1);}
export async function copperControl(j:TrackNative,h:Stroke){for(const f of [6,8,11,14,17,20,23,26,28])await dropCopper(j,h,f);await sixFine(j,24.5,28,h);}
export async function copperLower(j:TrackNative,h:Stroke){await sixFine(j,14.5,28,h);await dropCopper(j,h,31);}
export async function vaneBank(j:TrackNative,h:Stroke){for(const f of [6,8,11])await dropCopper(j,h,f);await sixFine(j,49.5,11,h);}
export async function vaneMouth(j:TrackNative,h:Stroke){await sixFine(j,44.5,11,h);for(const f of [8,6,3])await sixHop(j,44.5,f,h);}
export async function copperRise(j:TrackNative,h:Stroke){await sixFine(j,14.5,31,h);for(const f of [28,26,23,20,17,14,11,8,6,3])await sixHop(j,14.5,f,h);}
export async function shutterReturn(j:TrackNative,h:Stroke){const s=await upCopper(j,h,SHUTTER);if(s.f!==28)await sixHop(j,14.5,28,h);await sixFine(j,4.5,28,h);}
export async function untilCopper(j:TrackNative,h:Stroke,keys:string[],want:(s:Awaited<ReturnType<typeof copperState>>)=>boolean,n=150){let s=await copperState(j.page);for(let t=0;t<n&&!want(s);t++){await h(keys,1);s=await copperState(j.page);}expect(want(s),JSON.stringify(s)).toBe(true);return s;}
export async function armCopper(j:TrackNative,h:Stroke){await sixFine(j,24.5,28,h);await h([],4);await h([U],1);await h([],1);expect((await copperState(j.page)).actor).toMatchObject({phase:'ready',launchWitness:false,earned:false});
 // Real sheltered launch position with the source replay tolerance, not rounded/faked coordinates.
 for(let i=0;i<220;i++){const s=await trackTenRead(j.page),d=26.125-s.x;if(Math.abs(d)<.13&&Math.abs(s.vx)<.4&&s.ground&&s.f===28){await h([],3);return;}await h(Math.abs(d)<.13?[]:d>0?[R]:[L],1);}throw Error('Actual copper launch alignment '+JSON.stringify(await trackTenRead(j.page)));
}
export async function waitCopperPhase(j:TrackNative,h:Stroke,phase:number){await h([],1);return untilCopper(j,h,[],s=>s.phaseTick>=phase&&s.phaseTick<phase+1.2,340);}
export async function attemptCopper(j:TrackNative,h:Stroke,phase:number,witness?:(name:string)=>Promise<unknown>){
 await armCopper(j,h);const wind=await waitCopperPhase(j,h,phase);console.log('Actual copper launch clock/wind',wind.phaseTick,wind.actor?.reverse);if(witness)await witness('actual-vane-before-launch');
 await h([R,J],1);const aim=await untilCopper(j,h,[R,J],s=>!s.ground&&s.aim?.[0]===34.5&&s.aim[1]===24.5,100);
 expect(aim.actor).toMatchObject({launchWitness:true});await h([R,C],1);const pull=await copperState(j.page);expect(pull).toMatchObject({state:'hook',target:[34.5,24.5]});if(witness)await witness('actual-native-hook-contact');
 const pop=await untilCopper(j,h,[R],s=>s.state==='normal',55);expect(pop.vy).toBe(-5);expect(pop.hookT).toBeLessThan(50);if(witness)await witness('actual-native-hook-pop');
 const land=await untilCopper(j,h,[R],s=>s.ground&&s.vy>=0,110);await h([],3);console.log('Actual copper hook and landing',phase,pull.actor?.hookWind,land.x,land.f,land.actor?.phase);
 return {pull,pop,land};
}
export async function copperRetry(j:TrackNative,h:Stroke){const start=await trackTenRead(j.page);if(start.f===28){await h([],5);await sixFine(j,24.5,28,h);return;}if(start.f===29){await untilTen(j,[L],s=>s.x<=38.5,85,h,1);await stay(j,h,32);}if((await trackTenRead(j.page)).f===32){await sixFine(j,27.5,32,h);await sixHop(j,27.5,30,h);}await sixFine(j,27.6,30,h);await h([],2);let s=await trackTenRead(j.page);for(let i=0;i<100&&s.f>27.95;i++){await h(s.x>27.75?[L,J]:s.x<27.5?[R,J]:[J],1);s=await trackTenRead(j.page);}expect(s.f).toBeLessThanOrEqual(27.95);await untilTen(j,[L,J],s=>s.x<=26.5,100,h,1);await stay(j,h,28);await sixFine(j,24.5,28,h);const end=await trackTenRead(j.page);expect(end.roomTime-start.roomTime).toBeLessThan(260);console.log('Actual Copper safe retry ticks',end.roomTime-start.roomTime);}
