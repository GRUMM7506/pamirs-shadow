import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {cloudEndJournalTabs} from '../src/ui/cloud-end-journal';
import {journalCompleted,journalShell,journalTabs} from '../src/ui/journal-shell';
import {newSave} from '../src/game/save';
import {setLang} from '../src/ui/i18n';
import {EXPEDITION_YARN_JOURNAL as yarn,YARN_COPY,YARN_FLOCK,YARN_QUEST,YARN_TWIST} from '../src/story/expedition-yarn-quest';

const extra={
 ru:{finds:'Находки',views:'Виды',album:'Альбом'},
 tg:{finds:'Ёдгориҳо',views:'Манзара',album:'Албом'},
 en:{finds:'Finds',views:'Views',album:'Album'},
} as const;
const ordinary={
 ru:['Фрески','Поручения','Люди','Стражи','Итоги'],
 tg:['Нақшҳо','Супориш','Одамон','Посбонон','Натиҷа'],
 en:['Frescoes','Quests','People','Guardians','Summary'],
} as const;
const completed={ru:'Выполнено 2 из 20',tg:'Иҷро шуд 2 аз 20',en:'Completed 2 of 20'} as const;

test('Ordinary and optional-find journal tabs are all localized without changing the Russian or visual variants',()=>{
  for(const lang of ['ru','tg','en'] as const){
    const {finds,views,album}=extra[lang];
    expect(journalTabs(lang)).toEqual(ordinary[lang]);
    expect(journalTabs(lang,finds)).toEqual([...ordinary[lang],finds]);
    for(const visual of [views,album]){
      expect(journalTabs(lang,undefined,visual)).toEqual([...cloudEndJournalTabs(lang),visual]);
      expect(journalTabs(lang,finds,visual)).toEqual([...cloudEndJournalTabs(lang),finds,visual]);
    }
    for(const [f,v] of [[undefined,undefined],[finds,undefined],[undefined,views],[finds,album]] as const){
      const tabs=journalTabs(lang,f,v);
      // Existing drawTabs 440px row: hit-cell minus 2px both sides;
      // icon reservation (13px) is turned off for the existing visual variant.
      expect(tabs.every(s=>[...s].every(hasGlyph)&&textWidth(s)+(v?0:13)<=440/tabs.length-4)).toBe(true);
    }
  }
});
test('Journal shell copy uses supported glyphs and fits the original hit rows/body/footer',()=>{
  for(const lang of ['ru','tg','en'] as const){
    const w=journalShell(lang);
    expect(journalCompleted(lang,2,20)).toBe(completed[lang]);
    for(const s of [...Object.values(w),journalCompleted(lang,999,999)])expect([...s].every(hasGlyph),lang+': '+s).toBe(true);
    for(const s of [w.emptyQuest,w.emptyQuestHelp,w.emptyPeople])expect(textWidth(s)).toBeLessThanOrEqual(420);
    for(const s of [w.previous,w.next])expect(textWidth(s)).toBeLessThanOrEqual(156);
    for(const s of [w.done,w.active,w.reward])expect(textWidth(s)).toBeLessThanOrEqual(130);
    // Footer begins x28, page indicator is right aligned at x207.
    expect(textWidth(journalCompleted(lang,999,999))).toBeLessThanOrEqual(154);
    expect(textWidth(w.tabs)+textWidth(w.back)+100).toBeLessThanOrEqual(440);
  }
});


test('The localized shell must not replace the Yarn card title, giver, outcome or own pre-repair and observation hints',()=>{
  const pause=readFileSync('src/ui/pause.ts','utf8');
  // This is an integration wiring check: the quest's specific localized
  // values must win over the generic shell fallback (not the reverse).
  for(const use of ['yarn?.title??vadim?.quest??q.name','yarn?.umed??sharif?.giver','yarn?.done??sharif?.done??vadimStatus?.done??shell.done',
    'yarn?.of??sharif?.of??vadimStatus?.of??shell.of','yarn?.active??sharif?.active??vadimStatus?.active??shell.active',
    'yarn?.rewardLabel??sharif?.rewardLabel??vadimStatus?.reward??shell.reward','drawIcon(ctx, sharif||yarn?',':q.hint(s));'])
    expect(pause).toContain(use);
  try{
    for(const lang of ['ru','tg','en'] as const){
      setLang(lang);const w=YARN_COPY[lang],s=newSave();
      expect(yarn.name).toBe(w.title);expect(yarn.reward).toBe(w.reward);
      for(const text of [w.title,w.umed,w.done,w.active,w.of,w.rewardLabel+' '+w.reward])expect([...text].every(hasGlyph)).toBe(true);
      expect(textWidth(w.title)).toBeLessThanOrEqual(154);expect(textWidth(w.umed)).toBeLessThanOrEqual(154);
      expect(textWidth(w.rewardLabel+' '+w.reward)).toBeLessThanOrEqual(192);
      s.flags[YARN_QUEST]=1;
      for(const stage of [w.unwoven,w.loom,w.flock,w.end]){
        for(const mode of ['explore','hints','help'] as const){
          s.routeGuidance=mode;expect(yarn.hint(s)).toBe(stage===w.unwoven?stage[1]:stage[0]+' '+stage[1]);
        }
        if(stage===w.unwoven)s.flags.a_wool_canopy=1;
        if(stage===w.loom)s.flags[YARN_TWIST]=1;
        if(stage===w.flock)Object.assign(s.flags,{[YARN_FLOCK]:1,a_shears_settled:1});
      }
      s.flags[YARN_QUEST]=2;expect(yarn.hint(s)).toBe(w.after);
    }
  }finally{setLang('ru');}
});
