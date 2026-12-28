import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';

/** The fixed-step harness deliberately does not render during drive().
 * PauseMenu starts its actual 14-tick fade on the first render, not on input.
 * Initiate that production transition, advance actual update ticks, and only
 * then capture the readable journal; never edit its timers or canvas colors.
 */
export async function settleJournalCapture(page:Page,advance:(frames:number)=>Promise<unknown>):Promise<void>{
  await page.evaluate(()=>(window as unknown as {__game:Game}).__game.render(1));
  await advance(16);
  const state=await page.evaluate(()=>{
    const g=(window as unknown as {__game:Game}).__game,p=g.scene as Play;
    const m=p.modal as unknown as {page:string;tab:number;shownTab:number;t:number;flipAt:number}|null;
    return m?{page:m.page,tab:m.tab,shownTab:m.shownTab,elapsed:m.t-m.flipAt,fading:g.fading}:null;
  });
  expect(state).toMatchObject({page:'journal',tab:1,shownTab:1,fading:false});
  expect(state?.elapsed).toBeGreaterThanOrEqual(14);
}
