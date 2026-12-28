import {afterEach,expect,test,vi} from 'vitest';
import {CliffBrace,CliffStep} from '../src/game/entities/cliff-brace';
import {RiverBrake,RiverSignal,cliffGaugeBackOrder} from '../src/game/entities/riverbank';
import {gateOpen} from '../src/game/entities/mech';
import {EXPEDITION} from '../src/world/expedition';
import {parseRoom} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {cliffGaugeState,cliffGaugeLabels,cliffGaugeMessage,GAUGE_WORDS,type CliffGaugeState} from '../src/game/cliff-gauge';
import {drawCliffGaugeDiagram} from '../src/gfx/cliff-gauge';
import {CLIFF as C,CLIFF_BRACE_FRAMES} from '../src/world/varzob-cliff';
import type {Play} from '../src/game/play';
import type {Lang} from '../src/game/settings';
import type {RouteGuidanceMode} from '../src/game/route-guidance';
import {newSave,serialize,deserialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {fitToast} from '../src/ui/toastfit';

// Same host canvas shim used by native entity/UI tests; the real diagram
// still draws to the test's own rectangle recorder and the font uses real metrics.
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});
const env=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>({
  get expedition(){return env.expedition;},
  get atlas(){return env.atlas;},
}));
afterEach(()=>{env.expedition=true;env.atlas=false;vi.clearAllMocks();});

const high={waterLow:false,cable:'slack',secured:false,hatchOpen:false,reliable:true} as const;
const slack={waterLow:true,cable:'slack',secured:false,hatchOpen:false,reliable:true} as const;
const moving={waterLow:true,cable:'moving',secured:false,hatchOpen:false,reliable:true} as const;
const held={waterLow:true,cable:'held',secured:false,hatchOpen:false,reliable:true} as const;
const secured={waterLow:true,cable:'held',secured:true,hatchOpen:true,reliable:true} as const;
const cases:ReadonlyArray<{flags:Record<string,number>;taut:boolean;state:CliffGaugeState}>=[
  {flags:{},taut:false,state:high},
  {flags:{'boss:dev':1},taut:false,state:high},
  {flags:{[C.sluice]:1},taut:false,state:slack},
  {flags:{[C.sluice]:1},taut:true,state:moving},
  {flags:{[C.sluice]:1,[C.braced]:1},taut:false,state:held},
  {flags:{[C.sluice]:1,[C.braced]:1,[C.crossing]:1},taut:false,state:secured},
  {flags:{[C.crossing]:7},taut:false,state:{...secured,waterLow:false}},
];

function fixture(lang:Lang='ru',mode:RouteGuidanceMode='explore'){
  const save=newSave();save.abilities=['pogo'];save.routeGuidance=mode;save.coins=31;save.collected=['prior'];
  const anchor=new CliffBrace(39,44,'anchor',true),ring=new CliffBrace(44,44,'catch',true),gauge=new RiverSignal(46,44,'gauge',true);
  const def={...EXPEDITION.find(r=>r.id==='v_cliff')!},map=parseRoom(def).map;
  const raw={save,def,game:{settings:{lang}},time:20,rush:null,modal:null,
    has:(key:string)=>save.abilities.some(a=>a===key),ents:[anchor,ring,gauge],
    toastMsg:vi.fn(),autosave:vi.fn(),player:{cx:gauge.cx,cy:gauge.cy},
    map,input:{pressed:vi.fn(()=>true),consume:vi.fn()}};
  const p=raw as unknown as Play,stopper=new CliffStep(p,52,45,true);
  const inspect=(expected:ReturnType<typeof cliffGaugeState>,text?:string)=>{
    const snapshot=serialize(save),writes=raw.autosave.mock.calls.length;
    expect(gauge.cliffReadout(p)).toEqual(expected);
    gauge.update(p);
    expect(serialize(save)).toBe(snapshot);expect(raw.autosave).toHaveBeenCalledTimes(writes);
    if(text)expect(raw.toastMsg.mock.lastCall?.[0]).toContain(text);
    expect(raw.modal).toBeNull();
  };
  return {raw,p,save,anchor,ring,gauge,stopper,inspect};
}

test('actual local manual gauge follows the real sluice, temporary Pogo cable, held catch and separate stopper; never writes',()=>{
  const {raw,p,save,anchor,ring,stopper,inspect}=fixture();
  inspect(high,'Вода выше риски');
  save.flags['boss:dev']=1;
  inspect(high,'Настил не закреплён');
  expect(anchor.onHit(p,1,0,'pogo')).toBe(true);inspect(high);expect(raw.autosave).not.toHaveBeenCalled();
  const brake=new RiverBrake(18,43);
  expect(brake.onHit(p,1,0,'melee')).toBe(false);inspect(high);
  expect(brake.onHit(p,1,0,'pogo')).toBe(true);
  expect(raw.autosave).toHaveBeenCalledTimes(1);inspect(slack,'Трос провис');
  expect(ring.onHit(p,1,0,'pogo')).toBe(true);inspect(slack);
  expect(anchor.onHit(p,1,0,'pogo')).toBe(true);inspect(moving,'Трос натянут');
  raw.time+=CLIFF_BRACE_FRAMES;inspect(moving);expect(anchor.isTaut(p)).toBe(true);
  raw.time++;inspect(slack);expect(anchor.isTaut(p)).toBe(false);
  anchor.update(p);ring.update(p);
  expect(anchor.onHit(p,1,0,'pogo')).toBe(true);inspect(moving);
  expect(ring.onHit(p,1,0,'pogo')).toBe(true);inspect(held,'Скоба держит трос');
  expect(save.flags[C.crossing]).toBeUndefined();expect(raw.map.solids[0]?.active).toBe(false);
  expect(raw.autosave).toHaveBeenCalledTimes(2);
  raw.player.cx=52*16-9;raw.player.cy=45*16-13;
  stopper.update(p);
  expect(raw.autosave).toHaveBeenCalledTimes(3);expect(raw.map.solids[0]?.active).toBe(true);
  raw.player.cx=46.5*16;raw.player.cy=44.5*16;
  inspect(secured,'Настил закреплён');expect(save.coins).toBe(31);expect(save.collected).toEqual(['prior']);
  expect(save.abilities).toEqual(['pogo']);
  const legacy=deserialize(serialize(save));
  expect(cliffGaugeState(legacy.flags,false)).toEqual(secured);
});

test('scope: Classic, Atlas, Rush, off-room and non-manual keep their existing gauge behavior',()=>{
  const {raw,p,save,gauge}=fixture();
  save.flags['boss:dev']=1;
  expect(gauge.cliffReadout(p)).toEqual(high);
  const other=new RiverSignal(46,44,'gauge',false);
  expect(other.cliffReadout(p)).toBeNull();
  other.update(p);expect(raw.toastMsg.mock.lastCall?.[0]).toContain('настил держится');
  for(const e of [{expedition:false,atlas:false},{expedition:true,atlas:true}]){
    Object.assign(env,e);
    expect(gauge.cliffReadout(p)).toBeNull();
  }
  Object.assign(env,{expedition:true,atlas:false});
  raw.def.id='v_gorge';expect(gauge.cliffReadout(p)).toBeNull();
  raw.def.id='v_cliff';Object.assign(raw,{rush:{}});expect(gauge.cliffReadout(p)).toBeNull();
  expect(raw.autosave).not.toHaveBeenCalled();
});

test('water, cable and latch shapes are distinct independently of colour; held is different from secured',()=>{
  const rects=(state:ReturnType<typeof cliffGaugeState>)=>{
    const ink:number[][]=[];
    const ctx={fillStyle:'',fillRect(x:number,y:number,w:number,h:number){ink.push([x,y,w,h]);}};
    drawCliffGaugeDiagram(ctx as unknown as CanvasRenderingContext2D,100,100,state);return ink;
  };
  const states=[high,slack,moving,held,secured].map(rects);
  expect(new Set(states.map(v=>JSON.stringify(v))).size).toBe(5);
  expect(states[0]).toContainEqual([105,67,5,2]); // float above physical mark
  expect(states[1]).toContainEqual([105,91,5,2]); // float below it
  expect(states[1]).toContainEqual([130,61,2,2]); // loose V shape
  expect(states[2]).toContainEqual([130,55,2,2]); // level taut wire
  expect(states[3]).toContainEqual([128,53,5,2]); // locked jaws
  expect(states[3]).not.toContainEqual([122,74,17,2]);
  expect(states[4]).toContainEqual([122,74,17,2]); // deck now level and secured
});

test('negative or NaN imported receipts never turn physical truthiness into hatch permission or invented advice',()=>{
  for(const value of [-1,NaN]){
    const {p,save,raw,stopper,inspect}=fixture();
    save.flags[C.crossing]=value;
    stopper.update(p);
    expect(raw.map.solids[0]?.active).toBe(!!value);
    expect(gateOpen(p,C.crossing,[72,0])).toBe(false);
    for(const lang of ['ru','tg','en'] as const)for(const mode of ['explore','hints','help'] as const){
      raw.game.settings.lang=lang;save.routeGuidance=mode;
      inspect({waterLow:false,cable:value?'held':'slack',secured:!!value,hatchOpen:false,reliable:false},GAUGE_WORDS[lang].uncertain);
      expect(raw.toastMsg.mock.lastCall?.[0]).not.toContain(GAUGE_WORDS[lang].secure);
      expect(Object.is(save.flags[C.crossing],value)).toBe(true);
    }
    expect(raw.autosave).not.toHaveBeenCalled();
  }
  const {p,save,raw,stopper,inspect}=fixture();
  save.flags[C.crossing]=7;
  stopper.update(p);
  expect(gateOpen(p,C.crossing,[72,0])).toBe(true);
  expect(raw.map.solids[0]?.active).toBe(true);
  inspect({...secured,waterLow:false});
  save.flags[C.sluice]=NaN;
  inspect({...secured,waterLow:null,reliable:false},GAUGE_WORDS.ru.unknown);
  save.routeGuidance='help';inspect({...secured,waterLow:null,reliable:false},GAUGE_WORDS.ru.uncertain);
  expect(raw.autosave).not.toHaveBeenCalled();
});

test('mounted readout alone can render before the moving catch; original update array remains in its real order',()=>{
  const {p,raw,anchor,ring,gauge,save}=fixture();
  expect([gauge.z,ring.z]).toEqual([-1,-1]);
  expect(raw.ents).toEqual([anchor,ring,gauge]);
  save.flags[C.sluice]=1;anchor.onHit(p,1,0,'pogo');
  for(const age of [81,160,162]){
    raw.time=20+age;anchor.update(p);ring.update(p);
    expect(gauge.cliffReadout(p)).toEqual(moving);
    // Old ruler still overlaps the moving ring at these moments. The new
    // auxiliary plate ends above its actual two-row warning timer.
    expect(ring.x-2).toBeLessThan(gauge.cx+17);
    expect(ring.x+ring.w+2).toBeGreaterThan(gauge.cx-17);
    expect(gauge.y+16-7-45+36).toBeLessThan(ring.y-4);
    expect(cliffGaugeBackOrder(p)).toEqual([anchor,gauge,ring]);
    expect(raw.ents).toEqual([anchor,ring,gauge]); // no change in hit order
  }
  raw.map.set(49,42,T.SOLID);
  expect(gauge.cliffReadout(p)).toBeNull();expect(cliffGaugeBackOrder(p)).toBe(raw.ents);
  raw.map.set(49,42,T.EMPTY);
  const moved=new RiverSignal(47,44,'gauge',true);
  expect(moved.cliffReadout(p)).toBeNull();
  raw.def.footprint=['1'];expect(gauge.cliffReadout(p)).toBeNull();expect(cliffGaugeBackOrder(p)).toBe(raw.ents);
});

test('localized meter labels in every guidance mode; only Help gives an action, and historical braced without Pogo still reads the stopper',()=>{
  for(const lang of ['ru','tg','en'] as const){
    for(const {flags,taut,state} of cases){
      const s=newSave();s.flags={...flags};s.abilities=['pogo'];
      expect(cliffGaugeState(s.flags,taut)).toEqual(state);
      const labels=cliffGaugeLabels(state,lang);
      for(const label of [...labels,GAUGE_WORDS[lang].read,GAUGE_WORDS[lang].unknown,GAUGE_WORDS[lang].raised]){
        expect([...label].every(ch=>ch===' '||hasGlyph(ch))).toBe(true);
        expect(textWidth(label)).toBeLessThanOrEqual(150);
      }
      const msgs=['explore','hints','help'].map(mode=>cliffGaugeMessage({...s,routeGuidance:mode as RouteGuidanceMode},taut,lang));
      expect(msgs[0]).toBe(labels.join('. ')+'. '+GAUGE_WORDS[lang].note);
      for(const msg of msgs){
        expect(labels.every(label=>msg.includes(label))).toBe(true);
        expect(fitToast(msg,80,360).lines.join(' ')).toBe(msg);
        expect(fitToast(msg,80,360).w).toBeLessThanOrEqual(300);
      }
      expect(msgs[1]).not.toBe(msgs[2]);
    }
    const old=newSave();old.abilities=[];old.flags={[C.braced]:1};old.routeGuidance='help';
    expect(cliffGaugeState(old.flags,false)).toEqual({...held,waterLow:false});
    expect(cliffGaugeMessage(old,false,lang)).toMatch(lang==='ru'?/стопора справа/:lang==='tg'?/боздори рост/:/right-hand stopper/);
  }
  const {raw,p,save,inspect}=fixture();
  save.flags[C.sluice]=1;
  expect(cliffGaugeMessage(save,false,'ru')).not.toMatch(/ударь/i);
  inspect(slack);
  save.routeGuidance='hints';inspect(slack);
  expect(raw.toastMsg.mock.lastCall?.[0]).not.toMatch(/ударь/i);
  save.routeGuidance='help';inspect(slack,'Ударь сверху по левому устою');
  expect(raw.input.consume).toHaveBeenCalledTimes(3);
  expect(raw.autosave).not.toHaveBeenCalled();
  expect(p.modal).toBeNull();
});
