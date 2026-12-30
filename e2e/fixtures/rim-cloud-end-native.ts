import {installPureObservers} from './preview-source-observers';
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {DialogModal} from '../../src/ui/dialog';
import type {CloudEndSavePoint} from '../../src/game/entities/rim-cloud-end';
import {bootRigger} from './rigger-native';
import {type TrackNative,type Stroke} from './pamir-track-native';
import {CLOUD,ROAD,RECEIPT as APPROACH,oldCloudVisits,cloudRoadBoot,cloudRoadRead,cw,fine,hop,oldLookout,cloudRoof,enterRoof,launch,fly,readStand,retreat,returnCloud,windTouch,continuousTrackKeys,L,R,U,D,J} from './rim-cloud-road-native';
import {RIM_CLOUD_END_ROOM as END,RIM_CLOUD_END_RECEIPT as RECEIPT} from '../../src/world/cloud-rim-end-route';
export {CLOUD,ROAD,END,APPROACH,RECEIPT,oldCloudVisits,cloudRoadRead,windTouch,continuousTrackKeys,L,R,U,D,J};
type W=Window&{__game:Game};
export async function cloudEndBoot(page:Page,extra:Partial<SaveData>={}){return cloudRoadBoot(page,CLOUD,{visited:['l_cave',...oldCloudVisits],...extra});}
export async function cloudEndArchive(page:Page,extra:Partial<SaveData>={},room=ROAD){
 if(room===ROAD)return cloudRoadBoot(page,ROAD,{visited:['l_cave',...oldCloudVisits,ROAD],flags:{'design:west':1,[APPROACH]:1},...extra});
 const j=await bootRigger(page,{room:END,saveId:END,abilities:['wall','double'],bosses:['khurshed'],visited:['l_cave',...oldCloudVisits,ROAD,END],flags:{'design:west':1,[APPROACH]:1,[RECEIPT]:1},coins:81,collected:['older-item'],ending:null,...extra});await j.boot();return j;
}
export async function cloudEndRead(page:Page,render=false){
 const b=await cloudRoadRead(page,render),e=await page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play,m=p.modal as {sp?:{saveId:string};sel?:number;items?:(p:Play)=>string[];stops?:{id:string}[];t?:number}|null,
   s=p.ents.find(a=>'sitting'in a&&'saveId'in a&&a.saveId==='rim_cloud_end') as CloudEndSavePoint|undefined,
   dialog=m?.constructor.name==='DialogModal'?m as unknown as DialogModal:null;
  return {savePoint:s?{id:s.saveId,sitting:s.sitting,x:s.cx/16,f:(s.y+s.h)/16}:null,max:p.maxHearts,lightMax:p.save.lightMax,menu:m?.constructor.name??null,tea:m?.sp?.saveId??null,teaItems:m?.sp?m.items?.(p)??[]:[],selection:m?.sel??null,travel:m?.stops?.map(d=>d.id)??[],menuT:m?.t??0,dialog:dialog?.script.map(l=>({who:l.who,name:l.speakerName,text:l.text}))??null};
 });return {...b,...e};
}
export async function cloudEndTravelList(j:TrackNative){await installPureObservers(j.page);return j.page.evaluate(async()=>{const p=(window as unknown as W).__game.scene as Play,path='/__pamir_e2e_pure_observers.js',m=await import(/* @vite-ignore */path) as typeof import('../../src/ui/worldmap');return m.travelStops(p.save.visited,p.save.flags,p.save.bosses,p.save.abilities).map(d=>d.id);});}
export function cloudEndControl(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 const read=()=>cloudEndRead(j.page),g=(s:Awaited<ReturnType<typeof cloudRoadRead>>,f:number)=>s.ground&&s.vy>=0&&s.f===f;
 const drop=async(f:number)=>{await h([],2);await h([D,J],1);await cw(j,h,[],s=>g(s,f),100);await h([],3);};
 const earnRoad=async()=>{await oldLookout(j,h);await cloudRoof(j,h);await enterRoof(j,h);await launch(j,h);await fly(j,h);await readStand(j,h);expect((await read()).trial).toMatchObject({phase:'landed',earned:false});await h([U],1);expect(await read()).toMatchObject({room:ROAD,flags:{[APPROACH]:1},trial:{earned:true}});await h([],3);};
 const roof=async()=>{await fine(j,h,75,11);for(const f of [8,6,3])await hop(j,h,75,f);await h([],2);};
 const enter=async()=>{await cw(j,h,[J],s=>s.room===END,100);await cw(j,h,[],s=>g(s,31)||g(s,33),120);await fine(j,h,79.5,33);};
 const toTea=async()=>{await fine(j,h,85.5,33);for(const f of [32,29,26,23,20,17,14,11])await hop(j,h,85.5,f);await fine(j,h,54.5,13);await fine(j,h,33.5,13);await hop(j,h,31.5,11);await fine(j,h,23.5,11);};
 const toEntry=async()=>{await fine(j,h,33.5,13);await fine(j,h,53.5,13);await hop(j,h,55.5,11);await fine(j,h,85.5,11);for(const f of [14,17,20,23,26,29,32])await drop(f);await fine(j,h,79.5,33);};
 const leave=async()=>{await hop(j,h,74.5,31);await fine(j,h,75,31);await h([],2);await cw(j,h,[D,J],s=>s.room===ROAD,100);await cw(j,h,s=>Math.abs(s.x-75)<.2?[]:[s.x<75?R:L],s=>g(s,3),120);await cw(j,h,[],s=>s.gates.some(a=>a.flag===APPROACH&&a.x===73&&a.closed&&a.physical),100);for(const f of [6,8,11])await drop(f);await fine(j,h,76.5,11);};
 const keeper=async()=>fine(j,h,13.5,11);
 const tea=async()=>fine(j,h,23.5,11);
 const waitMenu=async(name:string|null)=>{for(let i=0;i<40;i++){if((await read()).menu===name)return;await h([],3);await j.page.waitForTimeout(10);}throw Error('Expected native menu '+name+' '+JSON.stringify(await read()));};
 const move=async(idx:number)=>{const delta=idx-((await read()).selection??0);for(let i=0;i<Math.abs(delta);i++){await h([delta<0?U:D],1);await h([],3);}expect((await read()).selection).toBe(idx);};
 const menuSelect=async(item:string)=>{await waitMenu('ChaykhanaMenu');await h([],13);const idx=(await read()).teaItems.indexOf(item);expect(idx).toBeGreaterThanOrEqual(0);await move(idx);await h([J],1);await h([],13);};
 const stand=async()=>{await menuSelect('Встать');await waitMenu(null);expect(await read()).toMatchObject({state:'normal',savePoint:{sitting:false}});};
 const travel=async(to:string)=>{await menuSelect('В путь');await waitMenu('TravelView');const idx=(await read()).travel.indexOf(to);expect(idx).toBeGreaterThanOrEqual(0);await move(idx);await h([J],1);await cw(j,h,[],s=>s.room===to&&s.ground,160);await h([],25);};
 return {read,earnRoad,roof,enter,toTea,toEntry,leave,keeper,tea,waitMenu,menuSelect,stand,travel,retreat:()=>retreat(j,h),returnCloud:()=>returnCloud(j,h)};
}
