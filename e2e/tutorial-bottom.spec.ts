import { expect, test, type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Loop } from '../src/engine/loop';
import { touchPoints } from './touch-points';

type W = Window & { __loop: Loop; __game: Game; __view(): {w:number;h:number;il:number;it:number;ir:number;ib:number;rot:boolean};
  __touch: {buttons(): {id:string;x:number;y:number;r:number}[]}};
async function measure(page: Page) {
  return page.evaluate(() => {
    const w=window as unknown as W, g=w.__game, p=g.scene as Play;
    const canvas=document.querySelector('canvas#game') as HTMLCanvasElement;
    const ctx=canvas.getContext('2d')!;
    const old=ctx.fillRect, frame=w.__view(), hd=canvas.width/frame.w;
    const plates:{x:number;y:number;w:number;h:number}[]=[];
    ctx.fillRect=function(x,y,width,height){
      // компьютер и планшет — плотная плашка внизу, телефон — полупрозрачная наверху
      if(this.fillStyle==='rgba(10, 6, 20, 0.92)'||this.fillStyle==='rgba(10, 6, 20, 0.6)'){
        const m=this.getTransform();
        plates.push({x:(m.e+x*m.a)/hd-frame.il,y:(m.f+y*m.d)/hd-frame.it,w:width*m.a/hd,h:height*m.d/hd});
      }
      old.call(this,x,y,width,height);
    };
    try {g.render(1);} finally {ctx.fillRect=old;}
    // Two intersecting rectangles are the clipped-corner background.
    const card=plates.length ? {
      x:Math.min(...plates.map(q=>q.x)), y:Math.min(...plates.map(q=>q.y)),
      right:Math.max(...plates.map(q=>q.x+q.w)), bottom:Math.max(...plates.map(q=>q.y+q.h))
    }:null;
    return {card,frame,buttons:w.__touch.buttons(),toast:p.toast,modal:!!p.modal,device:g.input.device};
  });
}

for (const [lang, viewport] of [
  ['ru',{width:844,height:390}],['tg',{width:390,height:844}],['en',{width:1024,height:768}],
] as const) {
  const phone=Math.min(viewport.width,viewport.height)<=600;
  test.describe('нижняя подсказка '+lang,()=>{
    test.use({viewport,hasTouch:true,isMobile:true});
    test('actual roof lesson survives touch, remains clear of buttons and hides behind pause',async({page},info)=>{
      await page.goto('/?world=expedition&room=c_roof&hd=1');
      await page.waitForFunction(()=>(window as unknown as W).__game?.scene?.id==='Play');
      await page.evaluate((lang)=>{
        const w=window as unknown as W,g=w.__game,p=g.scene as Play;
        w.__loop.stop(); g.settings.lang=lang; g.settings.showFps=true; g.settings.fullscreen=false; g.saveSettings();
        // Isolated fixture positions the player just before the actual authored
        // jump lesson (x45..47, y22..24), not inside it.
        p.loadRoom('c_roof',{x:43*16,y:24*16-20});
        p.banner=null;
        for(let i=0;i<12;i++)g.update();
        g.render(1);
      },lang);
      const point=await page.evaluate(()=>{
        const w=window as unknown as W,f=w.__view(),r=document.querySelector('canvas#game')!.getBoundingClientRect();
        const xy=(u:number,v:number):[number,number]=>f.rot?[r.right-r.width*v,r.top+r.height*u]:[r.left+r.width*u,r.top+r.height*v];
        return {start:xy(.13,.78),right:xy(.20,.78)};
      });
      const cdp=await page.context().newCDPSession(page);
      const send=(type:'touchStart'|'touchMove'|'touchEnd',xy?:[number,number])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:xy?[{x:xy[0],y:xy[1],id:1}]:[]});
      await send('touchStart',point.start);
      await send('touchMove',point.right);
      const progress=await page.evaluate(()=>{
        const g=(window as unknown as W).__game,p=g.scene as Play,x=p.player.cx;
        let n=0;
        while(!p.toast && n++<60)g.update();
        return {moved:p.player.cx-x,toast:p.toast?.text};
      });
      expect(progress.moved).toBeGreaterThan(10);
      expect(progress.toast).toBe({ru:'Прыжок — прыжок',tg:'Ҷаҳиш — ҷаҳиш',en:'Jump — jump'}[lang]);
      await send('touchEnd');
      await page.evaluate(()=>{const g=(window as unknown as W).__game;for(let i=0;i<14;i++)g.update();g.render(1);});
      const result=await measure(page), card=result.card!;
      expect(result.device).toBe('touch');
      expect(card).toBeTruthy();
      // Автор попросил убрать подсказки на телефоне из-под рук: там они в верхней полосе.
      if(phone){expect(card.y).toBeGreaterThanOrEqual(3);expect(card.bottom).toBeLessThan(result.frame.h*.5);}
      else expect(card.bottom).toBeGreaterThan(result.frame.h*.58);
      expect(card.x).toBeGreaterThanOrEqual(3);
      expect(card.right).toBeLessThanOrEqual(result.frame.w-result.frame.il-result.frame.ir-3);
      expect(card.bottom).toBeLessThanOrEqual(result.frame.h-result.frame.it-result.frame.ib-3);
      for(const b of result.buttons){
        const x=Math.max(card.x,Math.min(card.right,b.x)),y=Math.max(card.y,Math.min(card.bottom,b.y));
        expect(Math.hypot(x-b.x,y-b.y)).toBeGreaterThan(b.r);
      }
      if(!process.env.NO_SHOTS)await page.screenshot({path:info.outputPath('actual-lesson.png')});
      const {pause}=await touchPoints(page,['pause']);
      await send('touchStart',pause); await send('touchEnd');
      await page.evaluate(()=>{const g=(window as unknown as W).__game;for(let i=0;i<10;i++)g.update();g.render(1);});
      // Pause is loaded by a real asynchronous import after the touch.
      // Wait for the mounted modal rather than racing that import.
      await page.waitForFunction(()=>!!((window as unknown as W).__game.scene as Play).modal);
      // A live pause overlay must not have the tutorial drawn beneath it.
      const paused=await measure(page);
      expect(paused.modal).toBe(true);
      expect(paused.card).toBeNull();
      console.log(JSON.stringify({lang,viewport,card,frame:result.frame,toast:result.toast?.text}));
    });
  });
}

test('Classic movement and strike lessons occupy the bottom during real keyboard movement',async({page},info)=>{
  await page.goto('/?world=classic&room=c_roof&hd=1');
  await page.waitForFunction(()=>(window as unknown as W).__game?.scene?.id==='Play');
  await page.evaluate(()=>{
    const w=window as unknown as W,g=w.__game,p=g.scene as Play;
    w.__loop.stop();p.loadRoom('c_roof',{x:3*16,y:13*16-20});p.banner=null;
    for(let i=0;i<12;i++)g.update();g.render(1);
  });
  const move=async(term:string, jump=false)=>{
    await page.keyboard.down('ArrowRight');
    if(jump)await page.keyboard.down('Space');
    const result=await page.evaluate(()=>{
      const g=(window as unknown as W).__game,p=g.scene as Play,start=p.player.cx;
      for(let i=0;i<25 && !p.toast;i++)g.update();
      for(let i=0;i<12;i++)g.update();
      return {text:p.toast?.text,moved:p.player.cx-start,hp:p.hp,deaths:p.save.deaths};
    });
    if(jump)await page.keyboard.up('Space');
    await page.keyboard.up('ArrowRight');
    expect(result.moved).toBeGreaterThan(10);
    expect(result).toMatchObject({hp:5,deaths:0});
    expect(result.text).toContain(term);
    const r=await measure(page);
    expect(r.card).toBeTruthy();
    expect(r.card!.bottom).toBeGreaterThan(r.frame.h*.8);
  };
  await move('идти');
  if(!process.env.NO_SHOTS)await page.screenshot({path:info.outputPath('walk-lesson.png')});
  await page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    // The original Classic95 roof has a living crawler in the strike lesson
    // (tile 24,10). Approach from the prior platform and jump over it instead
    // of walking directly into contact and measuring knockback as movement.
    p.loadRoom('c_roof',{x:21*16,y:11*16-20});p.toast=null;p.banner=null;
    for(let i=0;i<5;i++)g.update();g.render(1);
  });
  await move('удар',true);
  if(!process.env.NO_SHOTS)await page.screenshot({path:info.outputPath('attack-lesson.png')});
});
