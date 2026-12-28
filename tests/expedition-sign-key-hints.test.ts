import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {setLang} from '../src/ui/i18n';
import type {Play} from '../src/game/play';
import {Sign} from '../src/game/entities/items';
import {spawnEntity} from '../src/game/spawn';
import {makeHisorWatchChange} from '../src/world/expedition-hisor-watch-change';
import {Input,fillKeys} from '../src/engine/input';
import {hasGlyph,textWidth,wrapText} from '../src/gfx/font';

const {mode,label}=vi.hoisted(()=>{
 const sink:unknown=new Proxy(function(){},{
  get:(_t,key)=>key===Symbol.toPrimitive?()=>0:key==='length'?0:sink,
  set:()=>true,apply:()=>sink,construct:()=>sink as object,
 });
 (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
 (globalThis as {document?:unknown}).document??=sink;
 return {mode:{expedition:true,atlas:false},label:vi.fn()};
});
vi.mock('../src/world/expedition-mode',()=>({get expedition(){return mode.expedition;},get atlas(){return mode.atlas;}}));
vi.mock('../src/ui/labels',async original=>({...await original<typeof import('../src/ui/labels')>(),signLabel:label}));

const ctx={fillStyle:'',fillRect(){}} as unknown as CanvasRenderingContext2D;
const actual=makeHisorWatchChange(true,true).ents!.find(e=>e.type==='sign'&&typeof e.text==='string'&&e.text.includes('{down}'))!;
function make(lang:'ru'|'tg'|'en'='en',rush=false,input=new Input()){
 // Real Game initialization synchronizes the locale with the settings.
 setLang(lang);
 const p={game:{settings:{lang}},input,rush,time:0} as unknown as Play;
 const sign=spawnEntity(actual,p);
 expect(sign).toBeInstanceOf(Sign);
 (sign as Sign).show=1;
 return {p,sign:sign as Sign,input};
}
function draw(sign:Sign,p:Play):readonly string[]{
 sign.render(ctx,p,20,20);
 const [host,,,lines,width,alpha]=label.mock.lastCall!;
 expect(host).toBe(p);expect(alpha).toBe(1);expect(lines).toBe(sign.lines);
 expect(width).toBe(Math.max(...sign.lines.map(l=>textWidth(l)))+10);
 return lines as string[];
}
beforeEach(()=>{mode.expedition=true;mode.atlas=false;label.mockClear();});
afterEach(()=>setLang('ru'));

it.each(['ru','tg','en'] as const)('actual %s Watch sign wraps resolved current keyboard, then actual touch labels with supported glyphs',(lang)=>{
 const {p,sign,input}=make(lang);
 const keyboard=draw(sign,p);
 expect(keyboard).toEqual(wrapText(fillKeys(sign.text,input),170));
 expect(keyboard.join(' ')).not.toMatch(/[{}]/);
 expect(keyboard.join(' ')).toContain('↓');expect(keyboard.join(' ')).toContain('Z');
 expect(keyboard.every(l=>textWidth(l)<=170)).toBe(true);
 expect([...keyboard.join(' ')].filter(c=>!hasGlyph(c))).toEqual([]);
 input.setDevice('touch');
 const touch=draw(sign,p);
 expect(touch).toEqual(wrapText(fillKeys(sign.text,input),170));
 expect(touch).not.toBe(keyboard);expect(touch.join(' ')).toContain({ru:'Прыжок',tg:'Ҷаҳиш',en:'Jump'}[lang]);
 expect(touch.join(' ')).not.toMatch(/[{}]/);
 expect(touch.every(l=>textWidth(l)<=170)).toBe(true);
 expect([...touch.join(' ')].filter(c=>!hasGlyph(c))).toEqual([]);
});

it('actual device and rebind revision refresh layout, unchanged frames retain same allocation',()=>{
 const {p,sign,input}=make();const a=draw(sign,p);
 expect(draw(sign,p)).toBe(a);
 input.labelRev++;expect(draw(sign,p)).toBe(a); // unrelated revision, same labels
 input.setKeyStyle(1,true);
 const b=draw(sign,p);expect(b).not.toBe(a);expect(b).toEqual(wrapText(fillKeys(sign.text,input),170));expect(b.join(' ')).toContain('S');
 // Settings updates the binding and its existing labelRev together.
 input.bindings.jump=['KeyB'];input.labelRev++;
 const c=draw(sign,p);expect(c).not.toBe(b);expect(c.join(' ')).toContain('B');expect(draw(sign,p)).toBe(c);
 // Device check also works if a host changes the public device independently of revision.
 const rev=input.labelRev;input.device='touch';expect(input.labelRev).toBe(rev);const touch=draw(sign,p);
 expect(touch.join(' ')).toContain('Jump');expect(draw(sign,p)).toBe(touch);
 // Game.saveSettings increments only the label revision for a locale switch.
 p.game.settings.lang='tg';setLang('tg');input.labelRev++;
 const tj=draw(sign,p);expect(tj).not.toBe(touch);expect(tj.join(' ')).toContain('Ҷаҳиш');
 expect(draw(sign,p)).toBe(tj);
 input.setDevice('kb');expect(draw(sign,p)).toEqual(c);
});

it.each([{expedition:false,atlas:false,rush:false},{expedition:true,atlas:true,rush:false},{expedition:true,atlas:false,rush:true}])('non-live Expedition mode $expedition/$atlas/$rush preserves old raw sign and wraps',(m)=>{
 mode.expedition=m.expedition;mode.atlas=m.atlas;
 const {p,sign,input}=make('en',m.rush);const original=sign.lines;
 expect(draw(sign,p)).toBe(original);input.setDevice('touch');
 expect(draw(sign,p)).toBe(original);expect(original).toEqual(wrapText(sign.text,170));
});

it('plain and unknown-placeholder signs retain exact legacy wraps; hidden sign never resolves or queues a label',()=>{
 const {p,input}=make();
 for(const text of ['Plain old wall inscription.','Untouched unknown {invalid} label.']){
  const sign=new Sign(2,2,text,true);sign.show=1;const original=sign.lines;
  expect(draw(sign,p)).toBe(original);input.setDevice('touch');expect(draw(sign,p)).toBe(original);expect(sign.lines).toEqual(wrapText(text,170));
 }
 const sign=new Sign(2,2,'Hold {jump}',true,null,()=>false);sign.show=1;const original=sign.lines;label.mockClear();
 sign.render(ctx,p,20,20);expect(label).not.toHaveBeenCalled();expect(sign.lines).toBe(original);
});
