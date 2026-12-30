import {expect,test} from 'vitest';
import {newSave} from '../src/game/save';
import {riverCacheJournalEntry,riverKeepsakeEntries} from '../src/ui/river-cache-journal';
import {RIM_RIVER_CACHE_BIRD,RIM_RIVER_CACHE_RECEIPT} from '../src/world/river-rim-cache-route';
import {textWidth,wrapText} from '../src/gfx/font';
test('bird unlocks a separate localized keepsake tab only with exact receipt and collected key',()=>{
 const s=newSave();s.flags['design:rim_wind_cache']=1;s.flags['design:rim_shift_payoff']=1;s.flags['design:rim_court_cache']=1;s.collected=['find:rim_wind_cache:guide_patch','find:rim_shift_end:shift_lantern','find:rim_court_cache:repair_slip'];
 expect(riverKeepsakeEntries(s,true,'en')).toBeNull();s.flags[RIM_RIVER_CACHE_RECEIPT]=1;expect(riverCacheJournalEntry(s,true,'en')).toBeNull();s.collected.push(RIM_RIVER_CACHE_BIRD);
 for(const lang of ['ru','tg','en'] as const){const cards=riverKeepsakeEntries(s,true,lang)!;expect(cards.map(c=>c.id)).toEqual(['guides','lantern','repair','bird']);expect(riverKeepsakeEntries(s,false,lang)).toBeNull();for(const c of cards){const title=wrapText(c.title,162),detail=wrapText(c.detail,162);expect(title.length+detail.length).toBeLessThanOrEqual(4);for(const line of [...title,...detail])expect(textWidth(line)).toBeLessThanOrEqual(162);}}
});
