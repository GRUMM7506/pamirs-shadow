import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {RiverEndSavePoint} from '../../src/game/entities/rim-river-end';
import type {DialogModal} from '../../src/ui/dialog';
import {reedBoot} from './reed-native';
import {spoorArchive,safeMoor,type MoorNative,type Stroke} from './moor-native';
import {riverRead,riverController,riverArchive,riverBoot,riverTouch,continuousKeys,riverVisits,L,R,U,D,J,RIM,RECEIPT as APPROACH} from './rim-river-road-native';
import {RIM_RIVER_END_ROOM as END,RIM_RIVER_END_RECEIPT as RECEIPT} from '../../src/world/river-rim-end-route';
export {END,RECEIPT,APPROACH,RIM,L,R,U,D,J,riverRead,riverBoot,riverTouch,continuousKeys,riverController,safeMoor};
type W=Window&{__game:Game};
export async function riverEndBoot(page:Page,extra:Partial<SaveData>={}){return riverBoot(page,{visited:['l_cave',...riverVisits.filter(id=>id!==RIM)],...extra});}
export async function riverEndArchive(page:Page,extra:Partial<SaveData>={},room=RIM){if(room===RIM)return riverArchive(page,{visited:['l_cave',...riverVisits],flags:{...spoorArchive.flags,[APPROACH]:1},...extra});const j=await reedBoot(page,END,{...spoorArchive,visited:['l_cave',...riverVisits,END],abilities:['double','swim'],bosses:[...spoorArchive.bosses,'boar'],flags:{...spoorArchive.flags,[APPROACH]:1,[RECEIPT]:1},...extra},{quality:0});await j.boot();return j;}
export async function riverEndRead(page:Page,render=false){const b=await riverRead(page,render),e=await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play,m=p.modal as {sp?:{saveId:string};sel?:number;items?:(p:Play)=>string[];stops?:{id:string}[];t?:number}|null,s=p.ents.find(a=>'sitting'in a&&'saveId'in a&&a.saveId==='rim_river_end') as RiverEndSavePoint|undefined,dialog=m?.constructor.name==='DialogModal'?m as unknown as DialogModal:null;return {savePoint:s?{id:s.saveId,sitting:s.sitting,x:s.cx/16,f:(s.y+s.h)/16}:null,max:p.maxHearts,lightMax:p.save.lightMax,menu:m?.constructor.name??null,tea:m?.sp?.saveId??null,teaItems:m?.sp?m.items?.(p)??[]:[],selection:m?.sel??null,travel:m?.stops?.map(d=>d.id)??[],menuT:m?.t??0,dialog:dialog?.script.map(l=>({who:l.who,name:l.speakerName,text:l.text}))??null};});return {...b,...e};}
export async function riverEndTravelList(j:MoorNative){return j.page.evaluate(async()=>{const p=(window as unknown as W).__game.scene as Play,path='/src/ui/worldmap.ts',m=await import(/* @vite-ignore */path) as typeof import('../../src/ui/worldmap');return m.travelStops(p.save.visited,p.save.flags,p.save.bosses,p.save.abilities).map(d=>d.id);});}
export function riverEndControl(j:MoorNative,h:Stroke=continuousKeys(j)){
 const c=riverController(j,h),read=()=>riverEndRead(j.page);
 const roof=async()=>{await c.fine(51.5,22);for(const f of [19,16,13,11])await c.jump(51.5,f);await c.fine(44.5,11);for(const f of [9,6,3])await c.jump(44.5,f);};
 const enter=async()=>{await h([],2);await c.until(s=>s.room===END,100,[J]);await c.until(s=>c.ground(s,31),100);await c.fine(75.5,31);await c.fine(78.5,33);};
 const leave=async()=>{await c.fine(78.5,33);await c.jump(76.5,31);await c.fine(74.5,31);await h([],2);await c.until(s=>s.room===RIM,100,[D,J]);await c.until(s=>c.ground(s,3),100,s=>c.steer(s,44.5));await c.until(s=>s.gates.some(g=>g.flag===APPROACH&&g.closed&&g.physical),100);for(const f of [6,9,11])await c.drop(f);await c.fine(51.5,11);for(const f of [13,16,19,22])await c.drop(f);await c.fine(55.5,22);};
 const ferry=async()=>{await c.fine(78.5,33);await c.jump(76.5,31);await c.fine(67.5,33);};
 const backFromFerry=async()=>{await c.fine(71.5,33);await c.jump(73.5,31);await c.fine(80.5,33);};
 const vista=async()=>{await c.fine(82.5,33);await c.jump(85.5,32);for(const f of [29,26,23,20,17,14,11])await c.jump(85.5,f);await c.fine(74.5,11);};
 const fromVista=async()=>{await c.fine(85.5,11);for(const f of [14,17,20,23,26,29,32])await c.drop(f);await c.fine(80.5,33);};
 const waitMenu=async(name:string|null)=>{for(let i=0;i<40;i++){if((await read()).menu===name)return;await h([],3);await j.page.waitForTimeout(10);}throw Error('Expected native menu '+name+' '+JSON.stringify(await read()));};
 const menuSelect=async(item:string)=>{await waitMenu('ChaykhanaMenu');await h([],13);const m=await read(),index=m.teaItems.indexOf(item);expect(index).toBeGreaterThanOrEqual(0);const delta=index-(m.selection??0);for(let i=0;i<Math.abs(delta);i++){await h([delta<0?U:D],1);await h([],3);}expect((await read()).selection).toBe(index);await h([J],1);await h([],13);};
 const stand=async()=>{await menuSelect('Встать');await waitMenu(null);expect(await read()).toMatchObject({state:'normal',savePoint:{sitting:false}});};
 const travel=async(to:string)=>{await menuSelect('В путь');await waitMenu('TravelView');const route=await read(),idx=route.travel.indexOf(to);expect(idx).toBeGreaterThanOrEqual(0);const delta=idx-(route.selection??0);for(let i=0;i<Math.abs(delta);i++){await h([delta<0?U:D],1);await h([],3);}expect((await read()).selection).toBe(idx);await h([J],1);await c.until(s=>s.room===to&&s.ground,160);await h([],25);};
 return {...c,oldEnter:c.enter,read,roof,enter,leave,ferry,backFromFerry,vista,fromVista,waitMenu,menuSelect,stand,travel};
}
