import {describe,expect,test,vi} from 'vitest';
import {drawTeaPhoneRow,teaMenuBox,teaMenuRow,teaGearRow,teaTravelRow,teaTextScale,TEA_TRAVEL_ROWS} from '../src/ui/tea-phone';
import {travelWindow} from '../src/ui/travel-window';
import {textWidth,wrapText} from '../src/gfx/font';
import {CAMP_REST_WORDS} from '../src/story/expedition-pamir-camp';
import {amuletCatalog} from '../src/game/amulets';
import {beginTapFrame,dropTaps,hitTap,tapItems,tapPlan} from '../src/ui/taps';
vi.hoisted(()=>{
 const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});
 (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
 (globalThis as {document?:unknown}).document??=sink;
});
describe('readable mobile samovar layouts',()=>{
 test('all tea rows large and confined to panel without overlap in three languages',()=>{
  for(let n=2;n<=4;n++){
   const box=teaMenuBox(n);
   expect(box.y).toBeGreaterThan(30);
   for(let i=0;i<n;i++){
    const b=teaMenuRow(n,i);
    expect(b.h).toBe(36);
    expect(b.y+b.h).toBeLessThan(box.y+box.h);
    expect(b.x+b.w).toBeLessThan(box.x+box.w);
    for(const words of Object.values(CAMP_REST_WORDS))for(const label of [words.amulets,words.stay,words.travel,words.stand]){
     expect(textWidth(label,1.9)).toBeLessThan(b.w-33);
    }
   }
  }
 });
 test('every owned amulet count fits the enlarged grid and detail footer',()=>{
  for(let n=1;n<=17;n++){
   const rows=Array.from({length:n},(_,i)=>teaGearRow(n,i));
   for(const b of rows){
    expect(b.h).toBeGreaterThanOrEqual(20);
    expect(b.y+b.h).toBeLessThan(219);
    for(const a of amuletCatalog(true))expect(teaTextScale(a.name,b.w-25-47,1.5)).toBeGreaterThan(1.25);
   }
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const a=rows[i]!,b=rows[j]!;
    expect(a.x>=b.x+b.w||b.x>=a.x+a.w||a.y>=b.y+b.h||b.y>=a.y+a.h).toBe(true);
   }
  }
  for(const a of amuletCatalog(true))expect(wrapText(a.desc,420/1.4).length).toBeLessThanOrEqual(2);
 });
 test('mobile grid hitboxes preserve flat logical index and the exact final row boundary',()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});
  for(let selected=0;selected<17;selected++){
   dropTaps();
   for(let i=0;i<17;i++)drawTeaPhoneRow(sink as CanvasRenderingContext2D,teaGearRow(17,i),i,'Амулеты',selected===i);
   beginTapFrame();
   expect(tapItems()).toHaveLength(17);
   for(let i=0;i<17;i++){
    const b=teaGearRow(17,i),x=b.x+b.w/2;
    for(const y of [b.y,b.y+b.h-.01]){
     const hit=hitTap(x,y);
     expect(hit?.ay).toBe(i);
     expect(tapPlan(hit!,x)).toEqual([...Array(Math.abs(i-selected)).fill(i<selected?'up':'down'),'confirm']);
    }
   }
   const final=teaGearRow(17,16);
   expect(hitTap(final.x+20,final.y+final.h)).toBeUndefined();
  }
 });
 test('late travel window always shows selected stop, preserves desktop fourteen rows',()=>{
  for(let n=1;n<=50;n++)for(let i=0;i<n;i++){
   const win=travelWindow(n,i,TEA_TRAVEL_ROWS);
   expect(win.start).toBeLessThanOrEqual(i);expect(win.end).toBeGreaterThan(i);
   expect(win.end-win.start).toBe(Math.min(n,TEA_TRAVEL_ROWS));
   if(n>8)expect(win.scroll).toBe(true);
  }
  expect(travelWindow(20,19).end-travelWindow(20,19).start).toBe(14);
  const b=teaTravelRow(TEA_TRAVEL_ROWS-1);
  expect(b.h).toBe(23);expect(b.y+b.h).toBeLessThan(222);
 });
});
