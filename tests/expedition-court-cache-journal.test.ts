import {expect,test} from 'vitest';
import {newSave} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {completion,secretsFound} from '../src/game/completion';
import {questsDone} from '../src/game/quests';
import {COURT_CACHE_SLIP_KEY,COURT_CACHE_COINS,courtCachePaid,courtCacheHasSlip} from '../src/story/expedition-court-cache-reward';
import {RIM_COURT_CACHE_RECEIPT} from '../src/world/court-rim-cache-route';
import {WIND_CACHE_PATCH_KEY} from '../src/story/expedition-wind-cache-route';
import {RIM_WIND_CACHE_RECEIPT} from '../src/world/wind-rim-cache-route';
import {SHIFT_LANTERN_KEY} from '../src/story/expedition-shift-end-route';
import {RIM_SHIFT_END_RECEIPT} from '../src/world/shift-rim-end-route';
import {COURT_KEEPSAKE_BAND as B,courtCacheJournalEntry,courtKeepsakeCards} from '../src/ui/court-cache-journal';

test('strict ownership and receipt only, no optional clue or other mode; separate reward token',()=>{
 const s=newSave();s.visited.push('rim_court_cache');
 expect(COURT_CACHE_COINS).toBe(55);expect(courtKeepsakeCards(s,true,'ru')).toBeNull();
 expect(courtCacheJournalEntry(s,true,'ru')).toBeNull();s.collected.push(COURT_CACHE_SLIP_KEY);
 expect(courtCacheHasSlip(s)).toBe(false);
 for(const raw of [true,'1',0,2,NaN]){
  s.flags[RIM_COURT_CACHE_RECEIPT]=raw as never;
  expect(courtCachePaid(s)).toBe(false);expect(courtCacheJournalEntry(s,true,'ru')).toBeNull();
 }
 s.flags[RIM_COURT_CACHE_RECEIPT]=1;
 expect(courtCacheHasSlip(s)).toBe(true);expect(courtCacheJournalEntry(s,false,'ru')).toBeNull();
 expect(courtCacheJournalEntry(s,true,'ru')?.title).toBe('Расписка о ремонте');
 const counts=[completion(s,true),secretsFound(s),questsDone(s),s.amulets.length,s.coins];
 s.collected=[];expect(courtCacheHasSlip(s)).toBe(false);expect(courtKeepsakeCards(s,true,'ru')).toBeNull();
 expect([completion(s,true),secretsFound(s),questsDone(s),s.amulets.length,s.coins]).toEqual(counts);
});
test('compact all-three keepsake card labels retain legacy rewards and fit before keyboard legend, all three locales',()=>{
 const s=newSave();s.flags[RIM_WIND_CACHE_RECEIPT]=1;s.flags[RIM_SHIFT_END_RECEIPT]=1;
 s.collected.push(WIND_CACHE_PATCH_KEY,SHIFT_LANTERN_KEY);expect(courtKeepsakeCards(s,true,'ru')).toBeNull();
 s.flags[RIM_COURT_CACHE_RECEIPT]=1;s.collected.push(COURT_CACHE_SLIP_KEY);
 for(const lang of ['ru','tg','en'] as const){
  const cards=courtKeepsakeCards(s,true,lang)!;
  expect(cards.map(c=>c.id)).toEqual(['guides','lantern','repair']);
  expect(cards.map(c=>c.x)).toEqual([24,170,316]);
  for(const card of cards)for(const line of [card.title,card.detail]){
   for(const c of line)expect(hasGlyph(c),lang+' '+c).toBe(true);
   expect(textWidth(line),lang+' '+line).toBeLessThanOrEqual(B.w-8);
  }
  expect(cards[2]!.x+B.w).toBeLessThanOrEqual(480-14);
 }
 expect(B.y).toBeGreaterThan(55+8*18+11);
 expect(B.y).toBeGreaterThanOrEqual(86+15+9*11+11);
 expect(B.detailY+11).toBeLessThanOrEqual(B.y+B.h);
 expect(B.y+B.h).toBeLessThan(239);
});
