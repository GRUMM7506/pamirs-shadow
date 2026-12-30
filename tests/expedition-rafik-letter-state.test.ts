import {expect,test} from 'vitest';
import {deserialize,newSave,serialize} from '../src/game/save';
import {deliveredEnvelopeCount,foundEnvelopeCount,freshLetterDelivery,freshLettersOffer,freshLettersReport,
  RAFIK_ENVELOPE_IDS,RESTORED_LETTER_RECIPIENTS,letterPossession,letterReceipt,LETTERS_QUEST,
  LETTERS_OFFER,LETTERS_REPORT,restoredLetterLines} from '../src/story/expedition-rafik-letters';
import type {Talk} from '../src/game/lore';

const imported=(flags:Record<string,unknown>)=>deserialize(JSON.stringify({...newSave(),flags}));
test('all existing eight receipt IDs, numeric/boolean legacy proof only, no coupling to new postal errands',()=>{
  const s=imported(Object.fromEntries(RAFIK_ENVELOPE_IDS.map(id=>[letterReceipt(id),1])));
  expect(deliveredEnvelopeCount(s)).toBe(8);
  expect(foundEnvelopeCount(s)).toBe(8);
  expect(freshLettersReport(s)).toBe(true);
  for(const invalid of ['1','2',-1,2,null,{},[],false,0]){
    const a=imported({...s.flags,[letterReceipt('astronom')]:invalid,'q:satchel':2,'q:fifth_rating':2,c_house_lit:1});
    expect(deliveredEnvelopeCount(a)).toBe(7);expect(freshLettersReport(a)).toBe(false);
  }
  expect(deliveredEnvelopeCount(imported({...s.flags,[letterReceipt('astronom')]:true}))).toBe(8);
});

test('five restored individualized delivery gates accept fresh real item, not wrong item, and never remint old historic receipts',()=>{
  for(const id of RESTORED_LETTER_RECIPIENTS){
    const f={[letterPossession(id)]:1};
    expect(freshLetterDelivery(imported(f),id)).toBe(true);
    expect(freshLetterDelivery(imported({[letterPossession('bobo')]:1}),id)).toBe(false);
    for(const invalid of ['1','2',-1,2,null,{},[]]){
      expect(freshLetterDelivery(imported({[letterPossession(id)]:invalid}),id)).toBe(false);
      expect(freshLetterDelivery(imported({...f,[letterReceipt(id)]:invalid}),id)).toBe(false);
      expect(freshLetterDelivery(imported({...f,[LETTERS_QUEST]:invalid}),id)).toBe(false);
    }
    for(const receipt of [1,true])expect(freshLetterDelivery(imported({...f,[letterReceipt(id)]:receipt}),id)).toBe(false);
    expect(freshLetterDelivery(imported({...f,[LETTERS_QUEST]:2}),id)).toBe(false);
  }
});

test('offer follows a real original or adapted introduction, final report at 8/8 remains retryable after interrupted old marking',()=>{
  expect(freshLettersOffer(newSave())).toBe(false);
  for(const key of ['talk:r1','talk:r3','talk:expedition:restored','talk:expedition:sixth']){
    expect(freshLettersOffer(imported({[key]:1}))).toBe(true);
    expect(freshLettersOffer(imported({[key]:1,[LETTERS_OFFER]:1}))).toBe(true);
    expect(freshLettersOffer(imported({[key]:1,[LETTERS_QUEST]:1}))).toBe(false);
  }
  const receipt=Object.fromEntries(RAFIK_ENVELOPE_IDS.map(id=>[letterReceipt(id),1]));
  expect(freshLettersReport(imported({...receipt,[LETTERS_REPORT]:1,[LETTERS_QUEST]:1}))).toBe(true);
  for(const completed of [2,'2',-1,null,{},[]])expect(freshLettersReport(imported({...receipt,[LETTERS_QUEST]:completed}))).toBe(false);
  const done=imported({...receipt,[LETTERS_QUEST]:2});
  expect(freshLettersReport(deserialize(serialize(done)))).toBe(false);
});

test('translation rows align with all original 3/4 line handover sequences',()=>{
  for(const id of [...RESTORED_LETTER_RECIPIENTS,'report'] as const){
    const origin:Talk=Array.from({length:id==='report'?4:3},()=>['hero','исходник']);
    const ru=restoredLetterLines(id,'ru',origin);
    expect(ru).toEqual(origin);
    for(const lang of ['tg','en'] as const){
      const lines=restoredLetterLines(id,lang,origin);
      expect(lines).toHaveLength(origin.length);
      expect(lines.every(line=>line[1]!=='исходник'&&line[1].trim().length>0)).toBe(true);
    }
  }
});
