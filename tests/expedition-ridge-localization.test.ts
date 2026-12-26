import {expect,test} from 'vitest';
import {hasGlyph} from '../src/gfx/font';
import {RIDGE_END_WORDS} from '../src/story/expedition-ridge-end';
import {RIDGE_WORDS} from '../src/story/expedition-ridge';
test('every restored Ridge prompt and belt receipt uses supported glyphs',()=>{
 const wordings:readonly Readonly<Record<string,Readonly<Record<string,string>>>>[]=[RIDGE_WORDS,RIDGE_END_WORDS];
 for(const wording of wordings)for(const lang of Object.values(wording))
  for(const text of Object.values(lang))for(const ch of text)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
});
