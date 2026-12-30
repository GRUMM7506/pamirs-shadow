import { describe, expect, it } from 'vitest';
import { phoneTitleBox, phoneOptionBox } from '../src/ui/phone-menu';
import { addTap, beginTapFrame, hitTap, tapPlan } from '../src/ui/taps';

describe('roomy phone menus use physical rectangles but retain flat input order', () => {
  it('keeps every title row above the footer at every supported item count', () => {
    for(let n=7;n<=14;n++)for(let current=0;current<n;current++){
      beginTapFrame();
      for(let i=0;i<n;i++){const b=phoneTitleBox(n,i);
        expect(b.h).toBeGreaterThanOrEqual(26); expect(b.y).toBeGreaterThan(85);
        expect(b.y+b.h).toBeLessThanOrEqual(250);
        addTap({x0:b.x,x1:b.x+b.w,y0:b.y,y1:b.y+b.h,ax:0,ay:i,sel:current===i,preciseY:true});
      }
      beginTapFrame();
      for(let i=0;i<n;i++){
        const b=phoneTitleBox(n,i),x=b.x+b.w/2, hit=hitTap(x,b.y+b.h/2);
        expect(hit?.ay).toBe(i);
        expect(tapPlan(hit!,x)).toEqual([...Array(Math.abs(i-current)).fill(i<current?'up':'down'),'confirm']);
      }
    }
  });
  it('can tap every settings option from any current choice, including the final row', () => {
    for (const n of [6,17,19]) for (let current=0;current<n;current++){
      beginTapFrame();
      for(let i=0;i<n;i++){const b=phoneOptionBox(n,i);
        expect(b.y+b.h).toBeLessThanOrEqual(241);
        addTap({x0:b.x,x1:b.x+b.w,y0:b.y,y1:b.y+b.h,ax:0,ay:i,sel:i===current,preciseY:true});}
      beginTapFrame();
      for(let i=0;i<n;i++){
        const b=phoneOptionBox(n,i),x=b.x+b.w/2, hit=hitTap(x,b.y+b.h/2);
        expect(hit?.ay).toBe(i);
        expect(tapPlan(hit!,x)).toEqual([...Array(Math.abs(i-current)).fill(i<current?'up':'down'),'confirm']);
      }
    }
  });
});
