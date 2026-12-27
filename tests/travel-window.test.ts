import {textWidth} from '../src/gfx/font';
import {expect,test} from 'vitest';
import {TRAVEL_VISIBLE_ROWS,travelWindow,fitTravelName} from '../src/ui/travel-window';
test('old short travel lists remain unwindowed, with original row spacing',()=>{
 for(const n of [0,1,5,13,14])for(let s=0;s<Math.max(n,1);s++){
  expect(travelWindow(n,s)).toEqual({start:0,end:n,step:n>13?13:15,scroll:false});
 }
});
test('every late-game destination remains selectable in its real absolute position, including both ends',()=>{
 for(const n of [15,18,33,50])for(let s=0;s<n;s++){
  const w=travelWindow(n,s);expect(w.scroll).toBe(true);expect(w.start).toBeGreaterThanOrEqual(0);expect(w.end).toBeLessThanOrEqual(n);
  expect(w.end-w.start).toBe(TRAVEL_VISIBLE_ROWS);expect(s).toBeGreaterThanOrEqual(w.start);expect(s).toBeLessThan(w.end);
  expect(36+(w.end-w.start-1)*w.step+11).toBeLessThan(224);
  if(s===0)expect(w.start).toBe(0);if(s===n-1)expect(w.end).toBe(n);
 }
});

test('very long regional teahouse names fit in the right list without changing short names',()=>{
 for(const name of ['Чайхана последнего перевала','Чайхана над солончаками','Чайхана над проводами','Чойхонаи охирин','Last pass teahouse']){
  const fitted=fitTravelName(name);expect(textWidth(fitted)).toBeLessThanOrEqual(108);
  if(textWidth(name)<=108)expect(fitted).toBe(name);else expect(fitted.endsWith('...')).toBe(true);
 }
});

import {addTap,beginTapFrame,hitTap,tapPlan} from '../src/ui/taps';
test('touch can move the visible window to every far destination before confirming',()=>{
 const total=33,render=(selected:number)=>{
  const w=travelWindow(total,selected);beginTapFrame();
  for(let i=w.start;i<w.end;i++){const y=36+(i-w.start)*w.step;addTap({x0:326,x1:466,y0:y,y1:y+11,ax:340,ay:y,sel:i===selected,twoStep:true,preciseY:true});}
  beginTapFrame();return w;
 };
 let selected=0;
 while(selected<total-1){
  const w=render(selected),want=w.end-1;
  const hit=hitTap(380,36+(want-w.start)*w.step+5)!;expect(hit).toBeDefined();
  const moves=tapPlan(hit,380);expect(moves).not.toContain('confirm');
  for(const m of moves){expect(m).toBe('down');selected++;}expect(selected).toBe(want);
 }
 const right=render(selected),hit=hitTap(380,36+(selected-right.start)*right.step+5)!;
 expect(tapPlan(hit,380)).toEqual(['confirm']);
});
