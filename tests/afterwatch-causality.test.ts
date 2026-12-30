import { describe, expect, it, vi } from 'vitest';
import { AFTERWATCH, afterwatchCopy, afterwatchGoal, afterwatchView, canSeeAfterwatch } from '../src/game/afterwatch';
import { newSave, deserialize, serialize, HISOR_GUARDIANS } from '../src/game/save';
import { PRICE_ENDINGS } from '../src/game/price-ending';
import { setLang } from '../src/ui/i18n';
import { whereNext } from '../src/ui/wherenext';
import { expeditionLakeGoal } from '../src/story/expedition-lake-route';
import { hasGlyph, textWidth, wrapText } from '../src/gfx/font';
vi.mock('../src/world/expedition-mode', () => ({ expedition: true, atlas: false }));

describe('a completed ending leads to its own sign, not to a repeated decision', () => {
  for (const end of PRICE_ENDINGS) for (const lang of ['ru','tg','en'] as const) {
    it(`${end} · ${lang}`, () => {
      setLang(lang);
      const s = newSave();
      s.ending=end;
      s.bosses=[...HISOR_GUARDIANS,'shadow'];
      Object.assign(s.flags,{ h_hatch:1, hisor_watch_kept:1, 'hall:open':1, h_ledger_witnessed:1, hisor_finale_ready:1, hisor_finale_chosen:1 });
      const imported=deserialize(serialize(s));
      expect(imported.flags['boss:shadow']).toBeUndefined();
      expect(canSeeAfterwatch(imported)).toBe(true);
      expect(whereNext(imported,'h_gate')).toMatchObject({room:'h_gate',text:afterwatchCopy('table',lang)});
      imported.flags[AFTERWATCH.cloth]=1;
      expect(whereNext(imported,'h_gate')).toMatchObject({room:'h_gate',text:afterwatchCopy('frame',lang)});
      imported.flags[AFTERWATCH.done]=1;
      expect(afterwatchGoal(imported,'h_gate')).toBeNull();
      expect(whereNext(imported,'h_gate')).toMatchObject({room:null,text:afterwatchCopy('finished',lang)});
      expect(imported.flags['boss:shadow']).toBeUndefined();
      expect(imported.ending).toBe(end);
      const v=afterwatchView(end,lang);
      expect(v.lit).toBe(end==='duty'?1:end==='defer'?0:3);
      expect(v.request).not.toMatch(/два окна|two windows|ду тиреза/i);
      for(const text of [v.mark,v.request,v.reply,v.action,afterwatchCopy('ask',lang),afterwatchCopy('table',lang),
        afterwatchCopy('frame',lang),afterwatchCopy('granted',lang),afterwatchCopy('empty',lang),afterwatchCopy('ascent',lang),
        afterwatchCopy('missing',lang),afterwatchCopy('askSign',lang),afterwatchCopy('seeFrame',lang),
        afterwatchCopy('seeTable',lang),afterwatchCopy('seeTrail',lang),afterwatchCopy('finished',lang)]){
        expect([...text].filter(c=>!hasGlyph(c)),text).toEqual([]);
      }
      expect(148/Math.max(1,textWidth(v.mark))).toBeGreaterThan(0.5);
    });
  }
  it.each([null,'plain','true'] as const)('the old %s end never grants a new coda', end => {
    const s=newSave();s.ending=end;s.bosses.push('shadow');
    expect(canSeeAfterwatch(s)).toBe(false);
    expect(afterwatchGoal(s,'h_gate')).toBeNull();
  });
  it('negative victory flag without a list entry is not a win',()=>{
    const s=newSave();s.ending='duty';s.flags['boss:shadow']=-1;
    expect(canSeeAfterwatch(s)).toBe(false);
  });
});

describe('a promised handover is guidance, not a new gate',()=>{
  it.each(['ru','tg','en'] as const)('the pumped wreck · %s', lang=>{
    setLang(lang);
    const s=newSave();s.bosses.push('dev','nahang');s.abilities.push('swim');
    Object.assign(s.flags,{l_hold_drained:1,'talk:expedition:trapped':1,l_supply_live:1,l_lantern_lit:1,l_guide_done:1});
    for(const room of ['l_wreck','l_deep','l_tunnel']){
      const next=expeditionLakeGoal(s,room,true)!;
      expect(next.room).toBe('l_wreck');
      expect(wrapText(next.text,180).length).toBeLessThanOrEqual(4);
    }
    s.flags.l_boat_log=1;
    expect(expeditionLakeGoal(s,'l_wreck',true)?.room).toBe('l_tunnel');
    expect(expeditionLakeGoal(s,'l_tunnel',true)?.room).toBe('r_stair');
    delete s.flags.l_boat_log;delete s.flags['talk:expedition:trapped'];
    expect(expeditionLakeGoal(s,'l_wreck',true)?.room).toBe('l_tunnel');
  });
});
