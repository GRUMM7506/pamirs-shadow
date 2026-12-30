import {afterEach,expect,test,vi} from 'vitest';
import {Input,BIT} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,serialize,slotSnapshot,sameSlotSnapshot,type SaveData} from '../src/game/save';
import {Title} from '../src/ui/title';

const mode=vi.hoisted(()=>({expedition:false,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>({get expedition(){return mode.expedition;},get atlas(){return mode.atlas;}}));
vi.mock('../src/gfx/atmos-prebaked',()=>({prepareAtmos:vi.fn(),cancelAtmosPreparation:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
});
afterEach(()=>{vi.unstubAllGlobals();vi.clearAllMocks();mode.expedition=false;});

function setup(expedition:boolean){
  mode.expedition=expedition;
  const prefix=expedition?'expedition4:':'';
  const data=new Map<string,string>();
  const ops:string[]=[];
  vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{ops.push(k);data.set(k,v);},
    removeItem:(k:string)=>{ops.push(k);data.delete(k);}});
  const slot=(i:number)=>prefix+'pamir_shadow_slot_'+i,trail=(i:number)=>prefix+'pamir_shadow_trail_'+i;
  const seed=(id:number,coins:number,marker:number,cleared=false):SaveData=>{
    const s=newSave();s.coins=coins;s.flags.qa=marker;if(cleared)s.flags.cleared=1;
    data.set(slot(id),serialize(s));data.set(trail(id),JSON.stringify({marker}));return s;
  };
  seed(0,41,11,true);data.set(prefix+'pamir_shadow_last','0');
  const game={input:new Input(),settings:{shake:false,vibrate:false,lang:'ru',keyHints:2,keysAsked:true},
    setScene:vi.fn(),fadeTo:vi.fn(),saveSettings:vi.fn()} as unknown as Game;
  const title=new Title(game,true);
  // Initial title writes its normal build/news markers, before the tested action.
  ops.length=0;
  const tick=(bits=0)=>{game.input.feed(bits);title.update();};
  const confirm=()=>{tick();tick(BIT.confirm);tick();};
  return {title,game,data,ops,slot,trail,seed,confirm};
}
for(const expedition of [false,true]){
  test.each(['continue','slot'] as const)('existing %s reads the latest bytes without a title write: '+expedition,(entry)=>{
    const j=setup(expedition),v2=j.seed(0,913,22,true),before=slotSnapshot(0);
    if(entry==='continue')j.title.mainPick('Продолжить');
    else{j.title.slotSel=0;j.title.slotPick('Играть');}
    const play=vi.mocked(j.game.setScene).mock.calls[0]?.[0] as Play;
    expect(play).toBeInstanceOf(Play);expect(play.save.coins).toBe(v2.coins);expect(play.save.flags.qa).toBe(22);
    expect(sameSlotSnapshot(before,slotSnapshot(0))).toBe(true);
    expect(j.ops.filter(k=>k.includes('slot_')||k.includes('trail_'))).toEqual([]);
  });
  test('removed slot never resurrects from an old title '+expedition,()=>{
    const j=setup(expedition);j.data.delete(j.slot(0));j.data.delete(j.trail(0));
    j.title.mainPick('Продолжить');
    expect(j.game.setScene).not.toHaveBeenCalled();expect(j.title.page).toBe('main');expect(j.title.slots[0]).toBeNull();
    expect(j.ops).toEqual([]);
  });
  test('a stale confirmation preserves newer slot and ghost bytes '+expedition,()=>{
    const j=setup(expedition);j.title.slotSel=0;j.title.slotPick('Стереть');expect(j.title.page).toBe('confirm');
    j.seed(0,913,22);const before=slotSnapshot(0);j.title.slotMenuSel=0;j.confirm();
    expect(j.title.page).toBe('slots');expect(j.game.setScene).not.toHaveBeenCalled();
    expect(sameSlotSnapshot(before,slotSnapshot(0))).toBe(true);expect(j.ops).toEqual([]);
  });
  test('a new game pending on an empty slot cannot overwrite a newer occupied slot '+expedition,()=>{
    const j=setup(expedition);j.title.slotSel=1;j.title.slotPick('Новая игра');expect(j.title.page).toBe('diff');
    j.seed(1,913,22);const before=slotSnapshot(1);j.confirm();
    expect(j.title.page).toBe('slots');expect(j.game.setScene).not.toHaveBeenCalled();
    expect(sameSlotSnapshot(before,slotSnapshot(1))).toBe(true);expect(j.ops).toEqual([]);
  });
}
test('an unchanged explicit delete still removes only its chosen save and trail',()=>{
  const j=setup(false);j.seed(1,8,2);const other=slotSnapshot(1);
  j.title.slotSel=0;j.title.slotPick('Стереть');j.title.slotMenuSel=0;j.confirm();
  expect(slotSnapshot(0)).toEqual({save:null,trail:null});
  expect(sameSlotSnapshot(other,slotSnapshot(1))).toBe(true);expect(j.ops).toEqual([j.slot(0),j.trail(0)]);
});
test('a later ghost-only write also invalidates a destructive confirmation',()=>{
  const j=setup(false);j.title.slotSel=0;j.title.slotPick('Стереть');j.data.set(j.trail(0),'new trail');const before=slotSnapshot(0);
  j.title.slotMenuSel=0;j.confirm();expect(sameSlotSnapshot(before,slotSnapshot(0))).toBe(true);expect(j.ops).toEqual([]);
});
test('stale NG+ choice cannot replace a later saved game',()=>{
  const j=setup(false);j.title.slotSel=0;j.title.slotPick('Новая игра+');expect(j.title.page).toBe('diff');
  j.seed(0,913,22,true);const before=slotSnapshot(0);j.confirm();
  expect(j.title.page).toBe('slots');expect(j.game.setScene).not.toHaveBeenCalled();
  expect(sameSlotSnapshot(before,slotSnapshot(0))).toBe(true);expect(j.ops).toEqual([]);
});

test('Expedition delete has a harmless default and only touches its own slot and trail',()=>{
  const j=setup(true);
  j.seed(1,8,2);
  j.data.set('pamir_shadow_slot_0','classic exact bytes');
  j.data.set('pamir_shadow_trail_0','classic ghost exact bytes');
  j.data.set('atlas4:pamir_shadow_slot_0','atlas exact bytes');
  j.data.set('expedition4:pamir_shadow_settings','settings exact bytes');
  const prior=new Map(j.data);
  j.title.slotSel=0;j.title.slotPick('Стереть');
  expect(j.title.slotMenuSel).toBe(1);
  j.confirm();
  expect(j.title.page).toBe('slots');expect(j.data).toEqual(prior);expect(j.ops).toEqual([]);

  j.title.slotPick('Стереть');j.title.slotMenuSel=0;j.confirm();
  prior.delete(j.slot(0));prior.delete(j.trail(0));
  expect(j.data).toEqual(prior);
  expect(j.ops).toEqual([j.slot(0),j.trail(0)]);
  expect(j.title.msg).toBe('Мир удалён.');
  expect(j.title.slotItems()).toEqual(['Новая игра','Назад']);
});

test('Expedition can explicitly delete unreadable bytes without treating them as a New Game slot',()=>{
  const j=setup(true);
  j.data.set(j.slot(0),'{invalid');
  j.title.refresh();j.title.slotSel=0;
  expect(j.title.slots[0]).toBeNull();
  expect(j.title.slotItems()).toEqual(['Стереть','Назад']);
  j.title.slotPick('Новая игра');
  expect(j.title.page).not.toBe('diff');
  j.title.slotPick('Стереть');j.title.slotMenuSel=0;j.confirm();
  expect(j.data.has(j.slot(0))).toBe(false);expect(j.data.has(j.trail(0))).toBe(false);
  expect(j.title.slotItems()).toEqual(['Новая игра','Назад']);
});

test('a denied save deletion preserves the trail and does not report success',()=>{
  const j=setup(true);
  const before = new Map(j.data);
  const removeItem = vi.spyOn(localStorage,'removeItem').mockImplementation(()=>{ throw Error('blocked'); });
  j.title.slotSel=0;j.title.slotPick('Стереть');j.title.slotMenuSel=0;j.confirm();
  expect(removeItem).toHaveBeenCalledExactlyOnceWith(j.slot(0));
  expect(j.data).toEqual(before);
  expect(j.title.msg).toBe('Не удалось полностью удалить сохранение.');
  expect(j.title.slots[0]).not.toBeNull();
});
