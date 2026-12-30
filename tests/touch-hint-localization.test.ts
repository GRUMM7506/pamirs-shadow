import {afterEach,expect,test,vi} from 'vitest';
import {FRAME,setView} from '../src/config';
import {ACTIONS,BIT,actionLabel,fillKeys,keyLabel} from '../src/engine/input';
import {Game} from '../src/game/game';
import {storage} from '../src/game/save';
import {glyphDef,textWidth,wrapText} from '../src/gfx/font';
import {getLang,setLang} from '../src/ui/i18n';
import {TouchControls} from '../src/ui/touch';
import {beginTapFrame} from '../src/ui/taps';
import {touchLabels,touchLocale} from '../src/ui/touch-labels';

const langs=['ru','tg','en'] as const;
afterEach(()=>{setLang('ru');setView(480,270);vi.unstubAllGlobals();});

function makeGame(lang:'ru'|'tg'|'en'){
  const saved=new Map<string,string>();
  vi.stubGlobal('localStorage',{
    getItem:(k:string)=>saved.get(k)??null,
    setItem:(k:string,v:string)=>{saved.set(k,v);},removeItem:(k:string)=>{saved.delete(k);},
  });
  // Exercise the real settings loader regardless of Classic/Expedition prefix.
  storage()!.setItem('pamir_shadow_settings',JSON.stringify({lang}));
  const canvas=Object.assign(new EventTarget(),{getContext:()=>({imageSmoothingEnabled:true})});
  const g=new Game(canvas as unknown as HTMLCanvasElement);
  g.scene={id:'Play',update(){},render(){}};
  Object.assign(g.scene,{has:()=>true});
  return {g,canvas};
}

/** Real authored wording from mech.ts (bowl) and expedition-relief-ledge.ts (hook).
 * No map/room import is necessary to verify the presentation substitution. */
const sentences={
  ru:[
    ['Держи {light} у чаши','Держи Свет у чаши'],
    ['Посмотри на кольцо и нажми {dash}. Линия натянется, когда зацеп дойдёт до кольца.','Посмотри на кольцо и нажми Рывок. Линия натянется, когда зацеп дойдёт до кольца.'],
  ],
  tg:[
    ['Назди коса {light}-ро нигоҳ дор','Назди коса Нур-ро нигоҳ дор'],
    ['Ба ҳалқа нигар ва {dash} зер кун. Вақте чангак ба ҳалқа мерасад, таноб кашида мешавад.','Ба ҳалқа нигар ва Ҷаст зер кун. Вақте чангак ба ҳалқа мерасад, таноб кашида мешавад.'],
  ],
  en:[
    ['Hold {light} by the bowl','Hold Light by the bowl'],
    ['Face the ring and press {dash}. The line tightens when the hook reaches it.','Face the ring and press Dash. The line tightens when the hook reaches it.'],
  ],
} as const;

test('actual persisted Game locale and live settings switch update touch captions and raw key hints once, without altering other devices',()=>{
  const {g}=makeGame('tg'),input=g.input;
  expect(g.settings.lang).toBe('tg');expect(getLang()).toBe('tg');
  const touch=new TouchControls(g,g.canvas);
  beginTapFrame();beginTapFrame();
  input.setDevice('touch');
  // The loaded language applies before the first save or gameplay frame.
  expect(actionLabel(input,'jump')).toBe('Ҷаҳиш');expect(actionLabel(input,'dash')).toBe('Ҷаст');
  const initialRevision=input.labelRev;
  g.saveSettings();expect(input.labelRev).toBe(initialRevision);
  for(const lang of langs){
    const rev=input.labelRev,previous=g.settings.lang;
    g.settings.lang=lang;g.saveSettings();
    expect(input.labelRev).toBe(rev+(previous===lang?0:1));
    expect(getLang()).toBe(lang);
    const buttons=touch.buttons();
    for(const a of ['jump','attack','dash','light','cast','heal'] as const)
      expect(buttons.find(b=>b.id===a)?.label).toBe(actionLabel(input,a));
    for(const [raw,resolved] of sentences[lang]){
      expect(fillKeys(raw,input)).toBe(resolved);
      expect(fillKeys(resolved,input)).toBe(resolved); // not a second translation
      expect(wrapText(resolved,170).every(line=>textWidth(line)<=170)).toBe(true);
    }
    expect(fillKeys('{light} {unknown}',input)).toBe(touchLabels(lang).light+' {unknown}');
    const known=touchLabels(lang);
    for(const a of ACTIONS){
      expect(actionLabel(input,a)).toBe(known[a]);
      for(const c of known[a].replaceAll(' ',''))expect(glyphDef(c)).toBeDefined();
    }
    expect(textWidth(known.confirm)).toBeLessThanOrEqual(36);
    expect(fillKeys('{left} {right} {up} {down}',input)).toBe('← → ↑ ↓');
    const steady=input.labelRev;
    g.saveSettings();g.saveSettings();
    expect(input.labelRev).toBe(steady);
    expect(touch.buttons()).toBe(buttons);
  }
  for(const d of ['kb','xbox','ps'] as const){
    input.setDevice(d);
    const labels=ACTIONS.map(a=>actionLabel(input,a)),oldBindings=structuredClone(input.bindings);
    for(const lang of langs){
      g.settings.lang=lang;g.saveSettings();
      expect(ACTIONS.map(a=>actionLabel(input,a))).toEqual(labels);
      expect(input.bindings).toEqual(oldBindings);
    }
    expect(actionLabel(input,'dash')).toBe({kb:'C',xbox:'RT',ps:'R2'}[d]);
    expect(actionLabel(input,'light')).toBe({kb:'V',xbox:'LT',ps:'L2'}[d]);
  }
  expect(keyLabel('Space')).toBe('Пробел');
  expect(keyLabel('Mouse0')).toBe('ЛКМ');
  // Explicit invalid imports still recover the familiar touch vocabulary.
  input.setDevice('touch');
  for(const invalid of [undefined,null,'xx',0]){
    setLang(invalid as never);
    expect(touchLocale(invalid)).toBe('ru');
    expect(actionLabel(input,'light')).toBe('Свет');
  }
});

test('live language selection during actual held Jump/Light and a menu tap does not alter input masks or the deliberate release contract',()=>{
  const {g,canvas}=makeGame('ru');vi.stubGlobal('window',new EventTarget());
  setView(480,270);beginTapFrame();beginTapFrame();
  const touch=new TouchControls(g,g.canvas);touch.attach();
  const input=g.input;
  const point=(event:string,x:number,y:number,id:number)=>canvas.dispatchEvent(Object.assign(new Event(event,{cancelable:true}),
    {pointerType:'touch',pointerId:id,clientX:x+FRAME.il,clientY:y+FRAME.it}));
  const jump=touch.buttons().find(b=>b.id==='jump')!,light=touch.buttons().find(b=>b.id==='light')!;
  point('pointerdown',jump.x,jump.y,1);point('pointerdown',light.x,light.y,2);input.poll();
  expect(input.down('jump')).toBe(true);expect(input.down('light')).toBe(true);
  expect(input.touchMask).toBe(BIT.jump|BIT.confirm|BIT.light);
  const lightRevision=input.lightCancelRevision,rev=input.labelRev;
  g.settings.lang='tg';g.saveSettings();
  expect(input.labelRev).toBe(rev+1);expect(input.lightCancelRevision).toBe(lightRevision);
  expect(actionLabel(input,'light')).toBe('Нур');
  expect(touch.buttons().find(b=>b.id==='light')?.label).toBe('Нур');
  expect(input.down('jump')).toBe(true);expect(input.down('light')).toBe(true);
  point('pointerup',light.x,light.y,2);input.poll();
  expect(input.deliberateLightRelease()).toBe(true);
  expect(input.lightCancelRevision).toBe(lightRevision);
  expect(input.touchMask).toBe(BIT.jump|BIT.confirm);
  point('pointerup',jump.x,jump.y,1);input.poll();expect(input.touchMask).toBe(0);
  g.settings.lang='en';g.saveSettings();
  g.scene={id:'Title',update(){},render(){}};
  expect(touch.buttons().map(b=>[b.id,b.label,b.bits])).toEqual([['back','‹',BIT.back]]);
  expect(actionLabel(input,'confirm')).toBe('Tap');
  // Tap on actual menu/dialog content (no item grid) confirms, not a new action button.
  point('pointerdown',200,140,3);input.poll();
  expect(input.pressed('confirm')).toBe(true);
  expect(input.pressed('jump')).toBe(false);
  point('pointerup',200,140,3);input.poll();expect(input.touchMask).toBe(0);
});
