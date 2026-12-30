import { describe, expect, it } from 'vitest';
import { hasGlyph, textWidth, wrapText } from '../src/gfx/font';
import { phoneTitleBox } from '../src/ui/phone-menu';
import { addTap, beginTapFrame, hitTap, tapPlan } from '../src/ui/taps';
import { otherWorld, worldSwitchAvailable, worldSwitchRow, worldSwitchUrl, worldSwitchWords } from '../src/ui/world-mode-switch';

describe('a deliberate edition switch keeps the installed app and its saves separate', () => {
  it('uses explicit playable editions on both sides, same origin and subdirectory',()=>{
    const address = 'https://example.org/pamirs-shadow/';
    const first=worldSwitchUrl(address+'?world=expedition&hd=1&safe=3,16,2,10','classic');
    expect(first).toBe(address+'?world=classic&hd=1&safe=3,16,2,10');
    expect(worldSwitchUrl(first,'expedition')).toBe(address+'?world=expedition&hd=1&safe=3,16,2,10');
    expect(otherWorld(true)).toBe('classic');
    expect(otherWorld(false)).toBe('expedition');
  });
  it('drops every one-use preview, editor and transfer parameter, never carries the hash',()=>{
    const input='https://example.org/games/pamir/index.html?world=atlas&hd=2&lite=1&safe=8,0,8,0&assets=procedural&atmos=baked&water=canvas&perf=1&room=h_throne&tx=42&ty=30&ab=hook&play=1&pack=draft&open=talk:b1&seed=x&skin=star&unknown=secret#save=not-a-save';
    const out=worldSwitchUrl(input,'expedition');
    expect(out).toBe('https://example.org/games/pamir/index.html?world=expedition&hd=2&lite=1&safe=8,0,8,0&assets=procedural&atmos=baked&water=canvas&perf=1');
    expect(worldSwitchUrl('https://example.org/pamir/?hd=3%26ab%3Dall&safe=no&world=classic&lite=2&assets=%2e%2e%2f','expedition')).toBe('https://example.org/pamir/?world=expedition');
  });
  it('offers the switch to real players only, never in atlas or private archive previews',()=>{
    for(const search of ['', '?world=classic','?world=expedition','?world=']) {
      expect(worldSwitchAvailable(false,search)).toBe(true);
      expect(worldSwitchAvailable(true,search)).toBe(false);
    }
    for(const mode of ['atlas','archive169','unknown']) expect(worldSwitchAvailable(false,'?world='+mode)).toBe(false);
  });
  it('all three locales fit the existing mobile and desktop layouts and use real glyphs',()=>{
    for(const lang of ['ru','tg','en'] as const)for(const expedition of [true,false]){
      const copy=worldSwitchWords(expedition,lang);
      for(const value of Object.values(copy)) expect([...value].filter(ch=>!hasGlyph(ch)),value).toEqual([]);
      expect(textWidth(copy.active,1.45)).toBeLessThan(350);
      expect(wrapText(copy.note,300/1.45).length).toBeLessThanOrEqual(2);
      for(const n of [9,10,11,12,13,14]) {
        const b=phoneTitleBox(n,n-1);
        expect(Math.min(1.3,(b.w-10)/textWidth(copy.action))).toBeGreaterThanOrEqual(1.1);
        expect(b.y+b.h).toBeLessThanOrEqual(250);
      }
      expect(textWidth(copy.stay,1.45)).toBeLessThan(270);
    }
  });
  it('confirmation is two separated rows and the selected Stay needs no move',()=>{
    beginTapFrame();
    for(const i of [0,1] as const){
      const {x,y,w,h}=worldSwitchRow(i);
      addTap({x0:x,x1:x+w,y0:y,y1:y+h,ax:240,ay:y+h/2,sel:i===1,preciseY:true});
    }
    beginTapFrame();
    const pick=(i:0|1)=>{const b=worldSwitchRow(i);return hitTap(240,b.y+b.h/2)!;};
    expect(tapPlan(pick(1),240)).toEqual(['confirm']);
    expect(tapPlan(pick(0),240)).toEqual(['up','confirm']);
    expect(hitTap(240,171)).toBeUndefined();
    expect(hitTap(240,242)).toBeUndefined();
  });
});
