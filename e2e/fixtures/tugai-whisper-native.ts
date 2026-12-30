import {installPureObservers} from './preview-source-observers';
/** Independent 211 QA: real continued slot; only read-only body/actor observations. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {TugaiWhisperTrial} from '../../src/game/entities/tugai-whisper-trial';
import {T} from '../../src/engine/tilemap';
import {bootRigger} from './rigger-native';
import {oldBosses,oldFlags,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {sixFine,sixHop} from './pamir-track-six-native';
import {trackTenRead,untilTen,D,J,L,R,U} from './pamir-track-ten-native';
import {laterMadina} from './road-native';
export {D,J,L,R,U};
export const REEDS='t_reeds',WHISPER='t_whisper',SWAMP='t_swamp',CAMP='t_camp',DISCOVER='design:discover_t_whisper';
export const ENTRY='all:ab:double,ab:swim',CAMP_GATE='all:design:discover_t_whisper,ab:swim';
export const F={reeds:[149,40,1,5],west:[0,6,1,5],bottom:[13,33,4,1],swamp:[13,0,4,1],roof:[13,0,4,1],camp:[13,16,4,1]} as const;
export const flags={...oldFlags,...laterMadina,'design:post':1,'q:tugai_survey':1};
export const visits=['l_cave','r_sogd_names',CAMP,REEDS];
type W=Window&{__game:Game};
export async function whisperBoot(page:Page,room=REEDS,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room,saveId:room,abilities:['double','swim'],bosses:oldBosses,flags,visited:room===REEDS?visits:[...visits,room],...extra});await j.boot();return j;
}
export async function whisperRead(page:Page){
 const s=await trackTenRead(page);
 await installPureObservers(page);const e=await page.evaluate(async({water})=>{const p=(window as unknown as W).__game.scene as Play,q=p.player,a=p.ents.find(e=>'quietWitness'in e&&'crossingWitness'in e) as TugaiWhisperTrial|undefined;
 const wp='/__pamir_e2e_pure_observers.js',mp='/__pamir_e2e_pure_observers.js';const [w,m]=await Promise.all([import(/* @vite-ignore */wp),import(/* @vite-ignore */mp)]) as [typeof import('../../src/world/world'),typeof import('../../src/ui/worldmap')];const room=w.getRoom('t_whisper');
 return {actor:a?{phase:a.phase,quietTicks:a.quietTicks,progress:a.progress,quietWitness:a.quietWitness,farWitness:a.farWitness,underWitness:a.underWitness,crossingWitness:a.crossingWitness,submergedTicks:a.submergedTicks,earned:a.earned,fenceProgress:a.fenceProgress}:null,
 headClear:p.map.at(q.cx,q.y+2)!==water,headY:q.y/16,left:q.x/16,right:(q.x+q.body.w)/16,swimming:q.swimming,wading:q.wading,mapKnown:room?m.known(p,room):null,secret:p.def.secret===true};},{water:T.WATER});
 return {...s,...e};
}
export async function untilWhisper(j:TrackNative,h:Stroke,keys:string[],want:(s:Awaited<ReturnType<typeof whisperRead>>)=>boolean,n=150){
 let s=await whisperRead(j.page);for(let t=0;t<n&&!want(s);t++){await h(keys,1);s=await whisperRead(j.page);}expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export const whisperKeys=continuousTrackKeys;
export const stay=(j:TrackNative,h:Stroke,f:number,n=160)=>untilTen(j,[],s=>s.ground&&!s.wet&&s.f===f&&s.vy>=0,n,h,1);
export async function drop(j:TrackNative,h:Stroke,f:number){await h([],2);await h([D,J],1);await stay(j,h,f);}
export async function through(j:TrackNative,h:Stroke,dir:string,room:string,f:number){await untilTen(j,[dir],s=>s.room===room,180,h,1);await stay(j,h,f);}
export async function down(j:TrackNative,h:Stroke,room:string,f:number){await h([],3);await h([D,J],1);await untilTen(j,[],s=>s.room===room,120,h,1);await stay(j,h,f);}
export async function up(j:TrackNative,h:Stroke,room:string,f:number){await h([],3);await untilTen(j,[J],s=>s.room===room,120,h,1);await stay(j,h,f);}
export async function reedsMouth(j:TrackNative,h:Stroke){await sixFine(j,141.5,28,h);for(const f of [31,34,37,40,43])await drop(j,h,f);await sixFine(j,145.5,43,h);await untilTen(j,[R],s=>s.x>=147.5,90,h,1);await stay(j,h,45);}
export async function reedsReturn(j:TrackNative,h:Stroke){await sixFine(j,147.5,45,h);await h([],2);await untilTen(j,[J],s=>s.f<=42.95,55,h,1);await untilTen(j,[L,J],s=>s.x<=145.5,65,h,1);await stay(j,h,43);await sixFine(j,141.5,43,h);for(const f of [40,37,34,31,28])await sixHop(j,141.5,f,h);await sixFine(j,146.5,28,h);}
export async function root(j:TrackNative,h:Stroke){await sixFine(j,23.5,11,h);}
export async function bottom(j:TrackNative,h:Stroke){await sixFine(j,14.5,11,h);for(const f of [14,17,20,23,26,29,32])await drop(j,h,f);}
export async function fromBottom(j:TrackNative,h:Stroke){for(const f of [29,26,23,20,17,14,11])await sixHop(j,14.5,f,h);}
export async function roof(j:TrackNative,h:Stroke){await sixFine(j,14.5,11,h);for(const f of [8,6,3])await sixHop(j,14.5,f,h);}
export async function fromRoof(j:TrackNative,h:Stroke){for(const f of [6,8,11])await drop(j,h,f);}
export async function allReciprocals(j:TrackNative,h:Stroke){
 await bottom(j,h);await down(j,h,SWAMP,3);await fromRoof(j,h);await sixFine(j,20.5,11,h);await roof(j,h);await up(j,h,WHISPER,32);
 await fromBottom(j,h);await roof(j,h);await up(j,h,CAMP,11);await sixFine(j,24.5,11,h);await sixFine(j,14.5,11,h);for(const f of [13,15])await drop(j,h,f);await down(j,h,WHISPER,3);await fromRoof(j,h);
 await through(j,h,L,REEDS,45);await reedsReturn(j,h);
}
export async function farBank(j:TrackNative,h:Stroke){
 await sixFine(j,30.5,11,h);await sixHop(j,30.5,8,h);await sixFine(j,31.5,8,h);await sixHop(j,34.5,6,h);
 await untilTen(j,[R],s=>s.x>=51.5,180,h,1);await stay(j,h,8);await sixFine(j,51.5,8,h);await drop(j,h,11);await sixFine(j,50.5,11,h);
}
export async function diveFar(j:TrackNative,h:Stroke){
 await untilWhisper(j,h,[L],s=>s.x<=46.5,100);await untilWhisper(j,h,[D],s=>s.wet&&!s.headClear&&s.y>=14.3,100);await h([D],5);return whisperRead(j.page);
}
export async function riseNear(j:TrackNative,h:Stroke){
 let low=(await whisperRead(j.page)).air;await untilWhisper(j,h,[U,L],s=>s.x<=34.5,90);await untilWhisper(j,h,[U],s=>{low=Math.min(low,s.air);return s.wet&&s.headClear&&s.f<=11.5625;},100);await h([L],1);
 await h([L,J],1);await untilWhisper(j,h,[L,J],s=>s.x<=31.5,90);await stay(j,h,8,100);await drop(j,h,11);await sixFine(j,31.5,11,h);return low;
}
export async function diveUnder(j:TrackNative,h:Stroke,low=false){
 const before=await diveFar(j,h);expect(before).toMatchObject({wet:true,headClear:false,actor:{farWitness:true}});if(low)await untilWhisper(j,h,[D],s=>s.air<=170,500);
 const under=await untilWhisper(j,h,[D,L],s=>s.x<=35,160);expect(under).toMatchObject({wet:true,headClear:false,actor:{underWitness:true,crossingWitness:true}});expect(under.right).toBeLessThan(39);return under;
}
