import {installLiveTaps,installPureObservers} from './fixtures/preview-source-observers';
/** UI regression using an imported late-game visit history, not a full-world playthrough.
 * Verify the actual samovar, map, rendered tap rectangles and native travel/save. */
import {expect,test} from '@playwright/test';
import type {Play} from '../src/game/play';
import {EXPEDITION} from '../src/world/expedition';
import type {Game} from '../src/game/game';
import {BIT} from '../src/engine/input';
import {SURVEY} from '../src/world/tugai-survey';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {wellBoot} from './fixtures/well-native';
import {netRaw,netWrites,watchNetWrites} from './fixtures/high-net-native';

const HOME='c_teahouse';
const visited=EXPEDITION.filter(d=>!d.secret&&d.ents?.some(e=>e.type==='save')).map(d=>d.id);
type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});
test.setTimeout(180000);
for(const priorCamp of [false,true])test('late Expedition travel: real 8-row phone window, both edges, trusted portrait selection then confirm without accidental travel'+(priorCamp?' with historical Arzu request':' from imported visits only'),async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
   const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
   const j=await wellBoot(page,{room:HOME,saveId:HOME,visited,abilities:['dash','wall','pogo','light','swim','double','hook'],bosses:['nahang','bronze','dark','leopard'],flags:priorCamp?{[SURVEY.quest]:1}:{},coins:47,collected:['older-item']},'ru',false,{music:0,sfx:0,flashes:false});
   await j.boot();
   const state=()=>page.evaluate(()=>{
     const p=(window as unknown as W).__game.scene as Play;
     // Production minifies class names; identify the attached live samovar/menu
     // or the actual travel view, not a label inferred from expected phase.
     const m=p.modal as {sel?:number;t?:number;stops?:Array<{id:string;name?:string}>;
       items?:(p:Play)=>string[];sp?:import('../src/game/entities/items').SavePoint;back?:()=>void}|null;
     const items=m?.items?.(p)??[];
     const seated=!!m?.sp&&m.sp.sitting&&p.ents.includes(m.sp)&&items.includes('Отдохнуть ещё')&&items.includes('Встать');
     const travelling=Array.isArray(m?.stops)&&typeof m.back==='function'&&typeof m.sel==='number'&&typeof m.t==='number';
     const menu=seated?'ChaykhanaMenu':travelling?'TravelView':m?.constructor.name??null;
     return {room:p.def.id,checkpoint:p.save.saveId,hp:p.hp,ground:p.player.onGround,coins:p.save.coins,menu,sel:m?.sel??-1,t:m?.t??0,stops:m?.stops?.map(d=>({id:d.id,name:d.name??d.id}))??[],items};
   });
   expect(await state()).toMatchObject({room:HOME,ground:true,coins:47});
   const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
   const before=await audit(),touch=new FannTouch(page,await ctx.newCDPSession(page));
   await touch.stick(0,-43);await touch.mask(BIT.up);await j.drive([],3);await touch.releaseAtNextFrame();await j.drive([],3);
   await expect.poll(state,{timeout:30_000}).toMatchObject({menu:'ChaykhanaMenu'});
   await j.drive([],14);
   // Read only the actual rendered tap registry. Do not assign menu selection,
   // travel coordinates, visit flags, or synthetic input after Continue.
   const rows=async(ax:number,index:number)=>{await installLiveTaps(page);return page.evaluate(async({ax,index})=>{
     const w=window as unknown as FannWindow,g=w.__game,v=w.__view(),path='/__pamir_e2e_live_taps.js';
     g.render(1);g.render(1);
     const m=await import(/* @vite-ignore */path) as typeof import('../src/ui/taps');
     const rows=m.tapItems().filter(a=>a.ax===ax).sort((a,b)=>a.ay-b.ay),r=rows[index<0?rows.length-1:index];
     if(!r)throw Error('No rendered row '+ax+' '+index);
     const x=(r.x0+r.x1)/2+(r.dx??0),y=(r.y0+r.y1)/2+(r.dy??0),b=document.getElementById('game')!.getBoundingClientRect(),u=x/v.w,t=y/v.h;
     const hit=m.hitTap(x,y);
     return {rot:v.rot,menuMode:w.__touch.menuMode(),rows:rows.map(r=>({y:r.ay,top:r.y0,bottom:r.y1,sel:r.sel,two:r.twoStep,precise:r.preciseY})),plan:hit?m.tapPlan(hit,x):[],point:v.rot?{x:b.right-t*b.width,y:b.top+u*b.height}:{x:b.left+u*b.width,y:b.top+t*b.height}};
   },{ax,index});};
   await j.capture(info,'late-travel-seated-teahouse');
   const tea=await state(),travelIdx=tea.items.indexOf('В путь');expect(travelIdx).toBeGreaterThanOrEqual(0);
   const tr=await rows(0,travelIdx);expect(tr.rot).toBe(true);expect(tr.menuMode).toBe(true);expect(tr.plan.at(-1)).toBe('confirm');await page.touchscreen.tap(tr.point.x,tr.point.y);await j.drive([],36);
   const initial=await state();expect(initial.menu).toBe('TravelView');expect(initial.room).toBe(HOME);expect(initial.stops.length).toBeGreaterThan(14);
   // Validate the pure observer against the actual open production TravelView.
   await installPureObservers(page);
   const referenceStops=await page.evaluate(async()=>{
     const path='/__pamir_e2e_pure_observers.js',m=await import(/* @vite-ignore */path) as typeof import('../src/ui/worldmap');
     const s=((window as unknown as W).__game.scene as Play).save;
     return m.travelStops(s.visited,s.flags,s.bosses,s.abilities,s.collected).map(d=>d.id);
   });
   expect(referenceStops).toEqual(initial.stops.map(stop=>stop.id));
   const count=initial.stops.length,last=count-1;expect(initial.stops[initial.sel]?.id).toBe(HOME);
   // Merely importing visits must not open these gated rest stations.
   expect(initial.stops.map(s=>s.id)).not.toContain('rim_neon_end');
   expect(initial.stops.map(s=>s.id)).not.toContain('rim_wind_end');
   expect(initial.stops.map(s=>s.id)).not.toContain('rim_cloud_end');
   expect(initial.stops.map(s=>s.id)).not.toContain('rim_river_end');
   expect(initial.stops.map(s=>s.id)).not.toContain('p_kishlak');
   expect(initial.stops.map(s=>s.id)).not.toContain('p_shelter');
   expect(initial.stops.some(s=>s.id==='t_camp')).toBe(priorCamp);
   expect(initial.stops[last]!.id).toBe(priorCamp?'t_camp':'p_camp');
   const raw=await netRaw(page),writes=await netWrites(page);
   const selectEdge=async(edge:0|-1)=>{
     const s=await state(),r=await rows(0,edge);
     expect(r.rot&&r.menuMode).toBe(true);expect(r.rows).toHaveLength(8);
     expect(r.rows.every(a=>a.two===true&&a.precise===true)).toBe(true);
     expect(r.rows.at(-1)!.bottom).toBeLessThan(222);
     expect(r.rows.filter(a=>a.sel)).toHaveLength(1);
     expect(r.plan.length).toBeGreaterThan(0);
     const key=edge===0?'up':'down';expect(r.plan.every(k=>k===key)).toBe(true);
     await page.touchscreen.tap(r.point.x,r.point.y);await j.drive([],2*r.plan.length+10);
     expect(await state()).toMatchObject({room:HOME,menu:'TravelView',sel:s.sel+(edge===0?-1:1)*r.plan.length});
     expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
   };
   for(let i=0;i<24&&(await state()).sel>0;i++)await selectEdge(0);
   expect((await state()).sel).toBe(0);await j.capture(info,'late-travel-first-window');
   for(let i=0;i<24&&(await state()).sel<last;i++)await selectEdge(-1);
   expect(await state()).toMatchObject({room:HOME,menu:'TravelView',sel:last});
   await j.capture(info,'late-travel-last-window');
   const r=await rows(0,-1);expect(r.plan).toEqual(['confirm']);expect(r.rows.at(-1)?.sel).toBe(true);
   const destination=initial.stops[last]!.id;expect(destination).not.toBe(HOME);
   await page.touchscreen.tap(r.point.x,r.point.y);await j.drive([],60);
   expect(await state()).toMatchObject({room:destination,checkpoint:destination,coins:47,menu:null,ground:true});
   expect(JSON.parse((await netRaw(page))!)).toMatchObject({room:destination,saveId:destination,coins:47,collected:['older-item']});
   expect(await netWrites(page)).toBe(writes+1);
   const after=await audit();expect(after.keyboard).toBe(before.keyboard);expect(after.synthetic).toBe(0);expect(after.trusted.pointerdown??0).toBeGreaterThan(before.trusted.pointerdown??0);
   await j.capture(info,'late-travel-arrived-native');
 }finally{await ctx.close();}
});
