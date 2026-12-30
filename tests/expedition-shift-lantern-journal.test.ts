import {expect,test} from 'vitest';
import {newSave} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {SHIFT_LANTERN_KEY} from '../src/story/expedition-shift-end-route';
import {SHIFT_LANTERN_JOURNAL as L,shiftLanternJournalEntry} from '../src/ui/shift-lantern-journal';

test('shift lantern journal displays only a true collected reward in native Expedition',()=>{
 const s=newSave();
 expect(shiftLanternJournalEntry(s,true,'ru')).toBeNull();
 s.collected.push(SHIFT_LANTERN_KEY);
 expect(shiftLanternJournalEntry(s,true,'ru')).toBeNull();
 s.flags['design:rim_shift_payoff']=1;
 expect(shiftLanternJournalEntry(s,false,'ru')).toBeNull();
 expect(shiftLanternJournalEntry(s,true,'ru')?.title).toBe('Фонарь смены');
 for(const raw of [true,'1',2,0,NaN]){
  s.flags['design:rim_shift_payoff']=raw as never;
  expect(shiftLanternJournalEntry(s,true,'ru')).toBeNull();
 }
 s.flags['design:rim_shift_payoff']=1;s.collected=[];
 expect(shiftLanternJournalEntry(s,true,'ru')).toBeNull();
});
test('all three labels fit after the last guided place row, before footer and inside the 480×270 panel',()=>{
 const s=newSave();s.flags['design:rim_shift_payoff']=1;s.collected.push(SHIFT_LANTERN_KEY);
 // Existing guided header y86, eight rows ending at y192. Last text ≤9 px.
 expect(L.y).toBeGreaterThan(192+9);
 expect(L.y+L.h).toBeLessThan(236);
 expect(L.x+L.w).toBeLessThan(480-14);
 for(const lang of ['ru','tg','en'] as const){
  const word=shiftLanternJournalEntry(s,true,lang)!;
  for(const text of [word.title,word.detail]){
   expect([...text].every(hasGlyph),text).toBe(true);
   expect(L.textX+textWidth(text)+4,text).toBeLessThanOrEqual(L.x+L.w);
  }
 }
});
