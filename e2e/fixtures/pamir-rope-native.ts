/** Card 202 native rope loop: no direct start as navigation evidence. */
import {expect,type Page} from '@playwright/test';
import type {SaveData} from '../../src/game/save';
import {bootRigger} from './rigger-native';
import {oldBosses,historic,oldHistory,oldFlags,dryTrackWalk,hopToward,dropTrack,riseTrack,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {sixFine,sixHop} from './pamir-track-six-native';
import {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9,TRACK10,ROPE,BACK,BEACON,D,J,R,L,U,SNOW,trackTenRead,untilTen,snowArm,snowPogo,snowFirst,snowSecond,snowDouble} from './pamir-track-ten-native';
export {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9,TRACK10,ROPE,BACK,BEACON,D,J,R,L,U,SNOW};
export const trailVisits=[TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9,TRACK10];
export const snowEarnedFlags={...oldFlags,[SNOW]:1};
export const ropeFaces={snow:[13,0,4,1],lower:[13,50,4,1],upper:[13,0,4,1],sled:[13,50,4,1]} as const;
export async function oldRope(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:ROPE,saveId:ROPE,abilities:historic,bosses:oldBosses,visited:[...oldHistory,...trailVisits,ROPE],flags:snowEarnedFlags,...extra});
 await j.boot();return j;
}
export async function snowProof(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,35.5,45,h);await snowArm(j,h);await snowPogo(j,h);
 await untilTen(j,[R],s=>s.ground&&s.f===42&&s.vy>=0,110,h,1);await sixFine(j,48.5,42,h);
 expect((await trackTenRead(j.page)).actor).toMatchObject({phase:'band1',completedBands:1});
 await snowFirst(j,h);await snowSecond(j,h);await untilTen(j,[R],s=>s.ground&&s.f===43&&s.vy>=0,110,h,1);await sixFine(j,67.5,43,h);
 expect((await trackTenRead(j.page)).actor).toMatchObject({phase:'band2',completedBands:2});
 await snowDouble(j,h);await untilTen(j,[R,J],s=>s.ground&&s.f===37&&s.vy>=0,110,h,1);await sixFine(j,82.5,37,h);
 expect((await trackTenRead(j.page)).actor).toMatchObject({phase:'ready',completedBands:3,released:false});
 await h([],3);
}
export async function snowPerchToControl(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[R],s=>s.x>=86.5,100,h,1);await h([],2);await untilTen(j,[],s=>s.ground&&s.f===49,110,h,1);
 await sixFine(j,40.5,49,h);await sixHop(j,40.5,47,h);await h([],2);
 await untilTen(j,[J],s=>s.f<=44.95,45,h,1);await untilTen(j,[L,J],s=>s.x<=37.5,60,h,1);await h([],2);await untilTen(j,[],s=>s.ground&&s.f===45,100,h,1);
 await sixFine(j,35.5,45,h);
}
export async function snowControlToRoof(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixHop(j,33.5,44,h);await sixFine(j,32.5,44,h);
 for(const f of [41,38,35,32,29,26,23,20,17,14,11])await sixHop(j,32.5,f,h);
 await sixFine(j,16.5,11,h);await sixHop(j,16.5,8,h);await sixHop(j,16.5,6,h);await sixHop(j,14.5,3,h);
}
export async function throughRopeRoof(j:TrackNative,to:string,f:number,h:Stroke=continuousTrackKeys(j)){
 await h([],3);await untilTen(j,[J],s=>s.room===to,120,h,1);await h([],45);
 expect(await trackTenRead(j.page)).toMatchObject({room:to,f,ground:true,hp:5,clip:false,deaths:0});
}
export async function throughRopeBottom(j:TrackNative,to:string,f:number,h:Stroke=continuousTrackKeys(j)){
 await h([],3);await h([D,J],2);await untilTen(j,[],s=>s.room===to,120,h,1);await h([],45);
 expect(await trackTenRead(j.page)).toMatchObject({room:to,f,ground:true,hp:5,clip:false,deaths:0});
}
export async function ropeClimb(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,14.5,48,h);
 for(let f=45;f>=3;f-=3)await sixHop(j,14.5,f,h);
}
export async function ropeDescend(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 for(let f=6;f<=48;f+=3){await h([],2);await h([D,J],1);await h([],2);await untilTen(j,[],s=>s.ground&&s.f===f,100,h,1);}
}
export async function oldSledToBottom(j:TrackNative){
 await dryTrackWalk(j,TRACK,14.5,11);
 for(const f of [14,17,20,23,26,29,32,35,38,41,43,46,49])await dropTrack(j,TRACK,f);
}
export async function sledAtWinch(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixHop(j,14.5,46,h);await sixHop(j,14.5,43,h);await sixHop(j,14.5,41,h);await sixFine(j,17.5,43,h);
}
export async function sledWinchToBottom(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixHop(j,14.5,41,h);
 for(const f of [43,46,49]){await h([],2);await h([D,J],1);await h([],2);await untilTen(j,[],s=>s.ground&&s.f===f,100,h,1);}
}
export async function snowRoofToVista(j:TrackNative){
 for(const f of [6,8,11])await dropTrack(j,TRACK10,f);await dryTrackWalk(j,TRACK10,9.5,11);
}
export async function snowVistaToRoof(j:TrackNative){
 await dryTrackWalk(j,TRACK10,16.5,11);await riseTrack(j,TRACK10,8);await riseTrack(j,TRACK10,6);await hopToward(j.page,j,TRACK10,14.5,3);
}
