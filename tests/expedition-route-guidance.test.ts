import { afterEach,expect,test,vi } from 'vitest';
import { Input,BIT } from '../src/engine/input';
import { Play } from '../src/game/play';
import type { Game } from '../src/game/game';
import { cliffGuidance,routeGuidanceEnabled,routeGuidanceMode } from '../src/game/route-guidance';
import { deserialize,loadSlot,newSave,serialize,writeSlot } from '../src/game/save';
import { CliffBrace } from '../src/game/entities/cliff-brace';
import { PauseMenu } from '../src/ui/pause';
import { Title } from '../src/ui/title';
import { drawGoal } from '../src/ui/mapview';
import { whereNext } from '../src/ui/wherenext';
import { requestedRouteGuidance,ROUTE_GUIDANCE_LABEL,routeGuidanceRegion } from '../src/ui/route-guidance';
import { CLIFF as C,CLIFF_BRACE_FRAMES } from '../src/world/varzob-cliff';
import { getRoom } from '../src/world/world';

const env=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>({
  get expedition(){return env.expedition;},
  get atlas(){return env.atlas;},
}));
vi.mock('../src/ui/wherenext',()=>({whereNext:vi.fn(()=>({room:null,zone:'varzob',text:'unsafe raw route'}))}));
vi.mock('../src/gfx/atmos-prebaked',()=>({prepareAtmos:vi.fn(),cancelAtmosPreparation:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
});
afterEach(()=>{
  env.expedition=true;env.atlas=false;
  vi.unstubAllGlobals();vi.clearAllMocks();
});

function makeGame(){
  const game={input:new Input(),settings:{shake:false,vibrate:false,lang:'ru',keyHints:2,keysAsked:true},
    setScene:vi.fn(),fadeTo:vi.fn(),saveSettings:vi.fn()};
  return game as unknown as Game;
}

test('optional route guidance: both fresh and legacy slots default to Hints, invalid values are harmless',()=>{
  const s=newSave();
  expect(routeGuidanceMode(s.routeGuidance)).toBe('hints');
  const raw=JSON.stringify({...s,version:2,coins:24,flags:{test:1}});
  const old=deserialize(raw);
  expect(routeGuidanceMode(old.routeGuidance)).toBe('hints');
  expect(JSON.parse(serialize(old))).not.toHaveProperty('routeGuidance');
  expect([old.coins,old.flags.test]).toEqual([24,1]);
  for(const v of [null,1,'bogus',[],{}])expect(routeGuidanceMode(v)).toBe('hints');
});

test('new slot offers help without moving the difficulty; keyboard option writes only the pending save',()=>{
  const game=makeGame(),title=new Title(game,true);
  const tick=(bits=0)=>{game.input.feed(bits);title.update();};
  title.slotPick('Новая игра');expect(title.page).toBe('diff');
  tick(BIT.down);tick(); // Hard chosen as proposed difficulty, not the route mode.
  expect(title.diffSel).toBe(2);
  tick(BIT.down);tick();tick(BIT.down);tick();tick(BIT.confirm);
  expect(title.page).toBe('guidance');
  tick();tick(BIT.up);tick();tick(BIT.confirm);
  expect(title.page).toBe('diff');expect(title.diffSel).toBe(2); // Never lands on locked Hardcore.
  const pending=(title as unknown as {pending?:ReturnType<typeof newSave>}).pending!;
  expect(pending.routeGuidance).toBe('explore');
  expect(pending.difficulty).toBe('normal'); // The separate difficulty choice is not committed by changing guidance.
  expect(game.settings.keyHints).toBe(2);expect(game.saveSettings).not.toHaveBeenCalled();
});

test('old slot changes guidance in Pause, persistence is scoped, requested answer disappears instead of touching gameplay toasts',()=>{
  const m=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>m.set(k,v),removeItem:(k:string)=>m.delete(k)});
  const old=newSave();old.room='v_camp';old.saveId='v_camp';old.coins=57;old.abilities=['pogo'];old.flags[C.sluice]=1;
  const second=newSave();second.routeGuidance='explore';writeSlot(1,second);writeSlot(0,old);
  const p=new Play(makeGame(),loadSlot(0)!,0);
  p.def=getRoom('v_cliff')!;
  p.toastMsg('Несвязанный сигнал об опасности','#fff');
  const vital=p.toast;
  const pause=new PauseMenu();const read=()=> (pause as unknown as {guidanceText:string|null}).guidanceText;
  const tick=(bits=0)=>{p.input.feed(bits);pause.update(p);};
  pause.sel=pause.items().indexOf(ROUTE_GUIDANCE_LABEL);tick(BIT.confirm);
  expect(pause.page).toBe('guidance');expect(pause.sub).toBe(1);expect(read()).toBeNull();
  tick();tick(BIT.down);tick();tick(BIT.down);tick();tick(BIT.confirm);
  expect(read()).toMatch(/провис/);expect(read()).not.toMatch(/ударь/i);
  tick();tick(BIT.up);tick();tick(BIT.confirm); // enter Help, no cached Hint remains
  expect(read()).toBeNull();
  expect(loadSlot(0)).toMatchObject({routeGuidance:'help',room:'v_camp',saveId:'v_camp',coins:57,abilities:['pogo'],flags:{[C.sluice]:1}});
  expect(loadSlot(1)).toEqual(second);
  expect(p.toast).toBe(vital);
  tick();tick(BIT.down);tick();tick(BIT.confirm);
  expect(read()).toMatch(/ударь сверху по левому устою/i);
  tick();tick(BIT.up);tick();tick(BIT.up);tick();tick(BIT.up);tick();tick(BIT.confirm); // Explore
  expect(read()).toBeNull();expect(requestedRouteGuidance(p)).toBeNull();
  expect(loadSlot(0)?.routeGuidance).toBe('explore');
  expect(p.toast).toBe(vital);expect(p.game.settings.keyHints).toBe(2);
});

test('Cliff observation is not a walk-through; Help is one local action and moves with the real clock',()=>{
  const s=newSave();s.abilities=['pogo'];s.flags[C.sluice]=1;s.routeGuidance='help';
  const p=new Play(makeGame(),s,-1);p.def=getRoom('v_cliff')!;
  const anchor=new CliffBrace(39,44,'anchor',true),catcher=new CliffBrace(44,44,'catch',true);
  p.ents.push(anchor,catcher);
  for(const lang of ['ru','tg','en'] as const){
    expect(cliffGuidance(s,false,'explore',lang)).toBeNull();
    expect(cliffGuidance(s,false,'hints',lang)).not.toBe(cliffGuidance(s,false,'help',lang));
  }
  expect(requestedRouteGuidance(p)).toMatch(/левому устою/);
  expect(anchor.onHit(p,1,0,'pogo')).toBe(true);
  expect(p.toast?.text).toBe('Трос натянут. Скоба движется.');
  expect(requestedRouteGuidance(p)).toMatch(/движущейся скобе/);
  p.time+=CLIFF_BRACE_FRAMES;
  expect(anchor.isTaut(p)).toBe(true);
  p.time++;
  expect(anchor.isTaut(p)).toBe(false);
  expect(requestedRouteGuidance(p)).toMatch(/левому устою/);
  anchor.update(p);expect(p.toast?.text).toBe('Трос ослаб.');
  anchor.onHit(p,1,0,'pogo');catcher.onHit(p,1,0,'pogo');
  expect(s.flags[C.braced]).toBe(1);
  expect(s.flags[C.crossing]).toBeUndefined();
  expect(requestedRouteGuidance(p)).toMatch(/Закрепить настил/);
  expect(p.def.ents?.some(e=>e.type==='hint'&&e.x===35&&e.y===40)).toBe(false);
  expect(getRoom('v_ledge')?.ents?.some(e=>e.type==='sign'&&String(e.text).includes('рога'))).toBe(true);
});

test('outside the pilot only an ordinary region is shown, not visited neighbors, hidden destinations or raw steps',()=>{
  const s=newSave();s.routeGuidance='help';s.visited=['c_alley'];
  const p=new Play(makeGame(),s,-1);p.def=getRoom('v_camp')!;
  vi.mocked(whereNext).mockReturnValueOnce({room:'l_cave',zone:'lake',text:'unsafe raw route'});
  expect(requestedRouteGuidance(p)).toBe('Область маршрута: Озеро Искандеркуль.');
  vi.mocked(whereNext).mockReturnValueOnce({room:'not-authored',zone:'lake',text:'unsafe raw route'});
  expect(requestedRouteGuidance(p)).toBe('Здесь пока нет заметки о пути.');
  s.routeGuidance='explore';expect(routeGuidanceRegion(p)).toBeNull();
  s.routeGuidance='hints';p.def=getRoom('c_roof')!;
  expect(requestedRouteGuidance(p)).toBe('Внизу под крышами видны огни Ночного рынка.');
});

test('Expedition map never consults the raw objective in any mode, Classic and Atlas keep it',()=>{
  const p=new Play(makeGame(),newSave(),-1);p.def=getRoom('v_cliff')!;
  const paint=()=>drawGoal({} as CanvasRenderingContext2D,p,{x:0,y:0,w:10,h:10},{ox:0,oy:0,cw:1,ch:1},1);
  for(const mode of ['explore','hints','help'] as const){p.save.routeGuidance=mode;paint();}
  expect(whereNext).not.toHaveBeenCalled();
  env.atlas=true;expect(routeGuidanceEnabled()).toBe(false);paint();
  expect(whereNext).toHaveBeenCalledTimes(1);
  env.atlas=false;env.expedition=false;expect(routeGuidanceEnabled()).toBe(false);paint();
  expect(whereNext).toHaveBeenCalledTimes(2);
});
