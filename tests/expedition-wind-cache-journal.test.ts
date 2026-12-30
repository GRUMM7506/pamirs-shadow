import {expect,it} from 'vitest';
import {glyphDef,textWidth} from '../src/gfx/font';
import {newSave} from '../src/game/save';
import {windCacheJournalEntry,WIND_CACHE_JOURNAL as W} from '../src/ui/wind-cache-journal';
import {SHIFT_LANTERN_JOURNAL as S} from '../src/ui/shift-lantern-journal';
import {RIM_WIND_CACHE_RECEIPT as receipt} from '../src/world/wind-rim-cache-route';
import {WIND_CACHE_PATCH_KEY as patch} from '../src/story/expedition-wind-cache-route';
it('shows only truly collected guide patch, never a malformed receipt or other mode, and leaves lantern panel distinct',()=>{
 const s=newSave();s.visited.push('rim_wind_cache');expect(windCacheJournalEntry(s,true,'ru')).toBeNull();
 s.collected.push(patch);for(const value of [0,2,true,'1']){s.flags[receipt]=value as number;expect(windCacheJournalEntry(s,true,'ru')).toBeNull();}
 s.flags[receipt]=1;expect(windCacheJournalEntry(s,false,'ru')).toBeNull();
 for(const lang of ['ru','tg','en'] as const){const entry=windCacheJournalEntry(s,true,lang)!;expect(entry).toBeTruthy();for(const str of [entry.title,entry.detail]){for(const ch of str)if(ch!==' ')expect(glyphDef(ch),`${lang}: ${ch}`).toBeDefined();expect(textWidth(str)).toBeLessThanOrEqual(W.x+W.w-W.textX-4);}}
 expect(W.x+W.w).toBeLessThan(S.x);expect(W.y).toBeGreaterThanOrEqual(55+8*18+11+2);expect(W.y+W.h).toBeLessThan(239);expect(W.detailY+11).toBeLessThanOrEqual(W.y+W.h);
 s.collected=[];expect(windCacheJournalEntry(s,true,'tg')).toBeNull();
});
