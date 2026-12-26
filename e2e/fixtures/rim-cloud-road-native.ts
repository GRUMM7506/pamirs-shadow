import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {RIM_CLOUD_ROAD_ROOM as ROAD,RIM_CLOUD_ROAD_GATE as GATE,RIM_CLOUD_ROAD_RECEIPT as RECEIPT} from '../../src/world/cloud-rim-road-route';
import {bootRigger} from './rigger-native';
import {trackTenRead} from './pamir-track-ten-native';
import {windTouch,continuousTrackKeys,D,L,R,J,U,T} from './rim-wind-road-native';
import {sixHop} from './pamir-track-six-native';
import {drop} from './rim-kiln-native';
import {CLOUD,GAUGE,ROCK,STEP,SATCHEL,SHEARS} from './cloud-native';
import type {TrackNative,Stroke} from './pamir-track-native';
export {CLOUD,ROAD,GATE,RECEIPT,D,L,R,J,U,T,windTouch,continuousTrackKeys};
export const oldCloudVisits=[GAUGE,ROCK,STEP,SATCHEL,SHEARS,CLOUD];
type W=Window&{__game:Game};
export async function cloudRoadBoot(page:Page,room=CLOUD,extra:Partial<SaveData>={}){const j=await bootRigger(page,{room,saveId:SHEARS,abilities:['wall','double'],bosses:['khurshed'],visited:[...oldCloudVisits,...(room===ROAD?[ROAD]:[])],flags:{'design:west':1},coins:81,collected:['older-item'],ending:null,...extra});await j.boot();return j;}
export async function cloudRoadRead(page:Page,render=false){const base=await trackTenRead(page,[],render),other=await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play,a=p.cloudRoadTrial,q=p.player;return {trial:a?{phase:a.phase,ribbon:a.ribbonPhase,taut:a.ribbonTaut,draft:a.activeDraft,doubled:a.doubleWitness,liftTicks:a.liftTicks,lift:a.liftDistance,earned:a.earned}:null,doubleAvail:q.doubleAvail,wind:p.wind(),ending:p.save.ending,endingT:p.endingT,frescoes:[...p.save.frescoes],future:p.def.id==='rim_cloud_road'?{roof:[73,74,75,76].map(x=>p.map.raw(x,0)),cache:[6,7,8,9,10].map(y=>p.map.raw(30,y)),markers:p.ents.filter(e=>'to'in e&&(e.to==='rim_cloud_end'||e.to==='rim_cloud_cache')).length}:null};});return {...base,...other};}
type S=Awaited<ReturnType<typeof cloudRoadRead>>;
const g=(s:S,f:number)=>s.ground&&s.f===f&&s.vy>=0;
export async function cw(j:TrackNative,h:Stroke,keys:string[]|((s:S)=>string[]),ok:(s:S)=>boolean,max=180){let s=await cloudRoadRead(j.page);for(let i=0;i<max&&!ok(s);i++){await h(typeof keys==='function'?keys(s):keys,1);s=await cloudRoadRead(j.page);}expect(ok(s),JSON.stringify(s)).toBe(true);return s;}
const steer=(s:S,x:number,t=.2)=>Math.abs(s.x-x)<t?[]:[s.x<x?R:L];
export async function fine(j:TrackNative,h:Stroke,x:number,f:number){await cw(j,h,s=>steer(s,x,.125),s=>Math.abs(s.x-x)<.125&&g(s,f)&&Math.abs(s.vx)<.7,600);await h([],3);}
export async function hop(j:TrackNative,h:Stroke,x:number,f:number){await h([],2);for(let i=0;i<120;i++){const s=await cloudRoadRead(j.page);if(i&&g(s,f)&&Math.abs(s.x-x)<.26){await h([],3);return;}await h([...steer(s,x),...(i<24?[J]:[])],1);}throw Error('hop '+JSON.stringify(await cloudRoadRead(j.page)));}
export async function oldLookout(j:TrackNative,h:Stroke){await fine(j,h,33.5,28);await cw(j,h,[R],s=>s.x>=34.8,30);expect((await cloudRoadRead(j.page)).ground).toBe(true);await h([R,J],3);const land=await cw(j,h,[R,J],s=>s.x>37.5&&(g(s,28)||g(s,31)),80);await h([],3);if(land.f===31)await hop(j,h,39.5,28);await fine(j,h,51.5,28);await hop(j,h,53.5,26);await cw(j,h,[R],s=>s.x>=95.5&&g(s,28),700);await fine(j,h,97.5,28);for(const f of [25,22,19,16,13,11])await sixHop(j,97.5,f,h);await fine(j,h,115.5,11);await h([U],1);await h([],3);expect((await cloudRoadRead(j.page)).toast).toMatch(/Smoke from the sheep camp/);}
export async function cloudRoof(j:TrackNative,h:Stroke){await fine(j,h,104.5,11);for(const f of [9,6,3])await hop(j,h,104.5,f);}
export async function enterRoof(j:TrackNative,h:Stroke){await h([],2);await cw(j,h,[J],s=>s.room===ROAD,100);await cw(j,h,s=>steer(s,50.5),s=>g(s,31),150);await fine(j,h,50.5,31);}
export async function launch(j:TrackNative,h:Stroke){await fine(j,h,12.5,31);await hop(j,h,12.5,28);await hop(j,h,15.5,26);await hop(j,h,20.5,25);await fine(j,h,26.5,25);}
export async function retry(j:TrackNative,h:Stroke){await fine(j,h,29.5,31);await hop(j,h,29.5,28);await hop(j,h,26.5,25);await fine(j,h,26.5,25);}
export async function fly(j:TrackNative,h:Stroke,shot?:(n:string)=>Promise<unknown>){await cw(j,h,[],s=>s.trial?.ribbon===30,180);await h([R,J],1);expect((await cloudRoadRead(j.page)).trial?.phase).toBe('flight');await h([R,J],23);await h([R],1);const pre=await cw(j,h,[R],s=>s.x>=31.2&&s.trial?.taut===true,50);expect(pre.doubleAvail).toBe(true);await h([R,J],1);const post=await cloudRoadRead(j.page);expect(post).toMatchObject({doubleAvail:false,trial:{phase:'flight',doubled:true}});if(shot)await shot('consumed-native-second-jump');await cw(j,h,[R],s=>s.x>=40.5,150);const landed=await cw(j,h,s=>steer(s,40.5,.5),s=>g(s,18),150);expect(landed.trial).toMatchObject({phase:'landed',doubled:true,earned:false});expect(landed.trial!.liftTicks).toBeGreaterThanOrEqual(12);expect(landed.trial!.lift).toBeGreaterThanOrEqual(16);await fine(j,h,40.5,18);}
export async function readStand(j:TrackNative,h:Stroke){await fine(j,h,48.5,18);await hop(j,h,52.5,16);await hop(j,h,57.5,13);await hop(j,h,62.5,11);await fine(j,h,76.5,11);}
async function edge(j:TrackNative,h:Stroke,x:number,f:number){await cw(j,h,[L],s=>s.x<=x,150);await cw(j,h,s=>steer(s,x,.3),s=>g(s,f),150);await fine(j,h,x,f);}
export async function retreat(j:TrackNative,h:Stroke){await fine(j,h,60.5,11);await edge(j,h,57.5,13);await edge(j,h,52.5,16);await edge(j,h,46.5,18);await fine(j,h,36.5,18);await edge(j,h,31.5,31);await fine(j,h,50.5,31);}
export async function returnCloud(j:TrackNative,h:Stroke){await fine(j,h,44.5,31);await h([],2);await cw(j,h,[D,J],s=>s.room===CLOUD,100);await cw(j,h,s=>steer(s,104.5),s=>g(s,3),150);await cw(j,h,[],s=>s.gates.some(a=>a.flag===GATE&&a.physical),100);for(const [from,to] of [[3,6],[6,9],[9,11]] as const){await fine(j,h,105,from);await drop(j,h,to);}await fine(j,h,115.5,11);}
