import {afterEach,expect,test,vi} from 'vitest';
import {FRAME,SAFE_H,SAFE_W,setView} from '../src/config';
import {BIT,Input} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {glyphDef,GLYPH_H,getFont,textWidth} from '../src/gfx/font';
import {HD} from '../src/gfx/hd';
import {TouchControls} from '../src/ui/touch';
import {beginTapFrame} from '../src/ui/taps';

const expected={
  ru:['Прыжок','Удар','Рывок','Свет','Луч','Вдох','II','◆'],
  tg:['Ҷаҳиш','Зарба','Ҷаст','Нур','Шуоъ','Шифо','II','◆'],
  en:['Jump','Attack','Dash','Light','Beam','Heal','II','◆'],
} as const;
const languages=['ru','tg','en'] as const;
const capture=(touch:TouchControls)=>touch.buttons().map(({label:_label,...b})=>b);
function fixture(){
  const input=new Input(),scene={id:'Play',has:(_a:string)=>true,perk:(_id:string)=>false,modal:null as null|{tapAdvance:boolean}};
  const settings={lang:'ru' as unknown,touchSize:1,touchOffsetX:0,touchOffsetY:0,touchOpacity:.5,vibrate:false};
  const canvas=new EventTarget();
  const game={input,scene,settings} as unknown as Game;
  const touch=new TouchControls(game,canvas as unknown as HTMLCanvasElement);
  beginTapFrame();beginTapFrame();
  return {touch,input,scene,settings,canvas};
}
afterEach(()=>{setView(480,270);HD.s=1;vi.unstubAllGlobals();});

test('localized caption cache changes live, while every control id/radius/coord/color/mask and menu pictogram stays fixed',()=>{
  const {touch,scene,settings}=fixture();
  for(const [w,h,il,it,ir,ib] of [[480,270,0,0,0,0],[640,270,44,4,24,12],[480,360,40,12,40,20],[480,270,80,45,80,45]]){
    setView(w!,h!,il!,it!,ir!,ib!);
    for(const size of [.7,.84,1,1.5])for(const ox of [-40,0,40])for(const oy of [-40,0,20]){
      Object.assign(settings,{touchSize:size,touchOffsetX:ox,touchOffsetY:oy,lang:'ru'});
      const original=capture(touch);
      expect(original.map(b=>b.id)).toEqual(['jump','attack','dash','light','cast','heal','pause','map']);
      expect(original.map(b=>b.bits)).toEqual([BIT.jump|BIT.confirm,BIT.attack,BIT.dash,BIT.light,BIT.cast,BIT.heal,BIT.pause|BIT.back,BIT.map]);
      for(const lang of languages){
        settings.lang=lang;const localized=touch.buttons();
        expect(localized.map(b=>b.label)).toEqual(expected[lang]);
        expect(capture(touch)).toEqual(original);
        expect(touch.buttons()).toBe(localized);
        for(const b of localized.slice(0,6)){
          for(const ch of b.label)expect(glyphDef(ch),lang+' '+ch).toBeDefined();
          const width=textWidth(b.label);
          if(['jump','attack','dash','light'].includes(b.id)&&b.r>=15){
            // The exact bakeButton rectangle and label placement, including
            // the one-pixel shadow, at each supported HD scale.
            const R=b.r+3,x=Math.round(R-width/2),y=Math.round(R+b.r*.3);
            for(const hd of [1,2,3,4]){
              const extent=Math.ceil(R*2*hd);
              expect(x*hd).toBeGreaterThanOrEqual(0);expect((x+width+1)*hd).toBeLessThanOrEqual(extent);
              expect((y+GLYPH_H+1)*hd).toBeLessThanOrEqual(extent);
            }
          }
          if(b.id==='cast'||b.id==='heal'){
            expect(Math.round(b.x-b.r-3-width)).toBeGreaterThanOrEqual(0);
            expect(b.y-5+GLYPH_H+1).toBeLessThanOrEqual(SAFE_H);
          }
          expect(b.x-b.r).toBeGreaterThanOrEqual(0);expect(b.x+b.r).toBeLessThanOrEqual(SAFE_W);
        }
      }
    }
  }
  // Restored settings and test fixtures without a language retain Russian.
  for(const lang of [undefined,null,'xx','EN',0]){
    settings.lang=lang;expect(touch.buttons().map(b=>b.label)).toEqual(expected.ru);
  }
  for(const lang of languages){
    settings.lang=lang;scene.id='Title';
    expect(touch.buttons().map(b=>[b.id,b.label,b.bits])).toEqual([['back','‹',BIT.back]]);
    scene.id='Play';scene.modal={tapAdvance:true};expect(touch.buttons()).toEqual([]);
    scene.modal=null;
  }
  scene.has=a=>a==='hook';scene.perk=id=>id==='starjump';
  expect(touch.buttons().map(b=>b.id)).toContain('dash');
  expect(touch.buttons().map(b=>b.id)).toContain('light');
  scene.has=()=>false;scene.perk=()=>false;
  expect(touch.buttons().map(b=>b.id)).toEqual(['jump','attack','cast','heal','pause','map']);
});

type Blit={image:TraceCanvas;args:number[]};
/** Native render trace: real touch.ts, real font draws, and actual cache
 * identities through a small canvas sink. No browser or simulation required. */
class TraceCanvas{
  blits:Blit[]=[];
  ctx:CanvasRenderingContext2D;
  constructor(readonly width:number,readonly height:number){
    const target={
      drawImage:(image:TraceCanvas,...args:number[])=>this.blits.push({image,args}),
      createRadialGradient:()=>({addColorStop:()=>{}}),
    };
    this.ctx=new Proxy(target,{get:(t,k)=>Reflect.has(t,k)?Reflect.get(t,k):()=>{},set:(t,k,v)=>Reflect.set(t,k,v)}) as unknown as CanvasRenderingContext2D;
  }
  getContext(){return this.ctx;}
}
function glyphTrace(canvas:TraceCanvas):string{
  const alphabet=new Map([...getFont().glyphs].map(([ch,g])=>[g.x,ch]));
  return canvas.blits.filter(b=>b.args.length===8&&b.args[1]===0&&b.args[3]===GLYPH_H)
    .map(b=>alphabet.get(b.args[0]!)).join('');
}
test('baked discs and external captions refresh through live RU→TG→EN→RU, preserving reusable icons, including a pressed disc',()=>{
  vi.stubGlobal('OffscreenCanvas',TraceCanvas);vi.stubGlobal('window',new EventTarget());
  setView(480,270);HD.s=1;
  const {touch,settings,input,canvas,scene}=fixture();
  touch.attach();input.setDevice('touch');touch.active=true;
  const render=()=>{
    const out=new TraceCanvas(480,270);touch.render(out.ctx);
    return {sprites:out.blits.filter(b=>b.args.length===4).slice(0,8).map(b=>b.image),words:glyphTrace(out)};
  };
  const ru=render();
  expect(ru.sprites).toHaveLength(8);
  for(let i=0;i<4;i++)expect(glyphTrace(ru.sprites[i]!)).toBe(expected.ru[i]!.repeat(2));
  expect(ru.words).toBe(expected.ru[4].repeat(2)+expected.ru[5].repeat(2));
  for(const lang of ['tg','en'] as const){
    settings.lang=lang;
    const drawn=render();
    for(let i=0;i<4;i++){
      expect(drawn.sprites[i]).not.toBe(ru.sprites[i]);expect(glyphTrace(drawn.sprites[i]!)).toBe(expected[lang][i]!.repeat(2));
    }
    for(let i=4;i<8;i++)expect(drawn.sprites[i]).toBe(ru.sprites[i]);
    expect(drawn.words).toBe(expected[lang][4].repeat(2)+expected[lang][5].repeat(2));
  }
  settings.lang='ru';render().sprites.forEach((sprite,i)=>expect(sprite).toBe(ru.sprites[i]));

  const jump=touch.buttons()[0]!;
  const dispatch=(type:string,b:{x:number;y:number},id=1)=>canvas.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),
    {pointerType:'touch',pointerId:id,clientX:b.x+FRAME.il,clientY:b.y+FRAME.it}));
  dispatch('pointerdown',jump);input.poll();
  expect(input.down('jump')).toBe(true);expect(input.touchMask).toBe(BIT.jump|BIT.confirm);
  expect(glyphTrace(render().sprites[0]!)).toBe(expected.ru[0]);
  settings.lang='tg';expect(glyphTrace(render().sprites[0]!)).toBe(expected.tg[0]);
  expect(input.touchMask).toBe(BIT.jump|BIT.confirm);
  dispatch('pointerup',jump);input.poll();expect(input.touchMask).toBe(0);

  // Language switches cannot act like a slide/cancel of the light gesture.
  const light=touch.buttons().find(b=>b.id==='light')!;
  dispatch('pointerdown',light,2);input.poll();expect(input.down('light')).toBe(true);
  const revision=input.lightCancelRevision;
  settings.lang='en';expect(glyphTrace(render().sprites[3]!)).toBe(expected.en[3]);
  dispatch('pointerup',light,2);input.poll();
  expect(input.deliberateLightRelease()).toBe(true);expect(input.lightCancelRevision).toBe(revision);
  expect(input.touchMask).toBe(0);

  const menuOut=new TraceCanvas(480,270);
  scene.id='Title';touch.render(menuOut.ctx);
  expect(glyphTrace(menuOut)).toBe(''); // Back is a drawn icon, not a word.
});
