import {expect,test,vi} from 'vitest';
import {Ending} from '../src/ui/ending';
import {newSave,type SaveData} from '../src/game/save';
import type {Game} from '../src/game/game';
import type {Lang} from '../src/game/settings';
import {drawUnderWavesCredit,UNDER_WAVES_CREDIT_WORDS} from '../src/gfx/under-waves-credit';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {UNDER_WAVES_COMPLETED} from '../src/story/expedition-under-waves';
vi.mock('../src/game/entities/npcs',()=>({registerCast:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
});
const game=(lang:Lang)=>({settings:{lang}} as Game);
function ledger(ending:SaveData['ending'],receipt:unknown,visit=true):SaveData{
  const s=newSave();s.ending=ending;
  if(receipt!==undefined)(s.flags as unknown as Record<string,unknown>)[UNDER_WAVES_COMPLETED]=receipt;
  if(visit)s.visited.push('x_waves');
  return s;
}
test('earned spectator is only an authored Price of Light credit, independent of finale choice',()=>{
  for(const ending of ['duty','defer','dawn'] as const)for(const lang of ['ru','tg','en'] as const){
    const plain=new Ending(game(lang),ledger(ending,undefined),-1,true);
    const earned=new Ending(game(lang),ledger(ending,1),-1,true);
    expect(plain.spectatorCredit).toBe(false);expect(earned.spectatorCredit).toBe(true);
    expect([earned.variant,earned.isTrue,earned.text]).toEqual([plain.variant,plain.isTrue,plain.text]);
    expect(earned.save.ending).toBe(ending);expect(earned.save.flags[UNDER_WAVES_COMPLETED]).toBe(1);
    expect(new Ending(game(lang),ledger(ending,1),-1,false).spectatorCredit).toBe(false);
  }
  expect(new Ending(game('ru'),ledger('plain',1),-1,true).spectatorCredit).toBe(false);
  for(const raw of [0,-1,2,true,'1',null,{},[]])
    expect(new Ending(game('ru'),ledger('duty',raw),-1,true).spectatorCredit).toBe(false);
  expect(new Ending(game('ru'),ledger('duty',1,false),-1,true).spectatorCredit).toBe(false);
});
test('localized seated silhouette fits the existing final credit band',()=>{
  const fills:{color:string;x:number;y:number;w:number;h:number}[]=[],images:unknown[][]=[];
  const ctx={fillStyle:'',save:vi.fn(),restore:vi.fn(),fillRect(this:{fillStyle:string},x:number,y:number,w:number,h:number){fills.push({color:this.fillStyle,x,y,w,h});},drawImage(...args:unknown[]){images.push(args);}} as unknown as CanvasRenderingContext2D;
  for(const lang of ['ru','tg','en'] as const){
    fills.length=0;images.length=0;
    drawUnderWavesCredit(ctx,200,76,lang);
    expect(fills.some(r=>r.color==='#160e1d'&&r.x===197&&r.y===78&&r.w===6&&r.h===7)).toBe(true);
    expect(fills.filter(r=>r.color==='#795a68').map(r=>r.x)).toEqual([169,193,217]);
    expect(fills.every(r=>r.x>=166&&r.x+r.w<=234&&r.y>=76&&r.y+r.h<=105)).toBe(true);
    expect(images.length).toBeGreaterThan(0);
    const caption=UNDER_WAVES_CREDIT_WORDS[lang];
    expect([...caption].every(hasGlyph)).toBe(true);expect(textWidth(caption)).toBeLessThan(180);
  }
  expect(ctx.save).toHaveBeenCalledTimes(3);expect(ctx.restore).toHaveBeenCalledTimes(3);
});
