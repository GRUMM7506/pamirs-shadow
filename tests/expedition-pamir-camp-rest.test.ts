import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {SavePoint} from '../src/game/entities/items';
import {Npc,pickTalk} from '../src/game/entities/npcs';
import {PamirCampCloth} from '../src/game/entities/pamir-camp-cloth';
import type {Game} from '../src/game/game';
import {npcPlace} from '../src/game/lore';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {spawnEntity} from '../src/game/spawn';
import {expeditionPamirCampArchitecture} from '../src/gfx/expedition-pamir-camp';
import {paintScenery,type SceneGlow} from '../src/gfx/scenery';
import {CAMP_REST_WORDS,PAMIR_CAMP_SIGNS,campMadinaTalk,campZuhraTalk} from '../src/story/expedition-pamir-camp';
import {ChaykhanaMenu} from '../src/ui/chaykhana';
import {DialogModal} from '../src/ui/dialog';
import {menuItem} from '../src/ui/kit';
import {TravelView} from '../src/ui/travel';
import {pamirCamp} from '../src/world/expedition-pamir-camp';
import {CAMP_REST} from '../src/world/pamir-camp-rest';
import {parseRoom} from '../src/world/room';
import {getRoom,putRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.mock('../src/ui/kit',async original=>({
  ...await original<typeof import('../src/ui/kit')>(),menuItem:vi.fn(),drawPanel:vi.fn(),
}));
const sink=vi.hoisted(()=>{
  const mock:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:mock,
    set:()=>true,apply:()=>mock,construct:()=>mock as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=mock;
  (globalThis as {document?:unknown}).document??=mock;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
  return mock;
});

function glacierArrivalSave(){
  const s=newSave();
  s.abilities.push('double'); // the existing Tract entrance is how an early hero reaches the Glacier
  return s;
}

function walker(s=glacierArrivalSave(),lang:Lang='en'){
  if(!getRoom('p_camp'))putRoom(pamirCamp);
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,s,-1),saves:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>saves.push(serialize(s)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('p_camp','save');
  const ticks=(n:number,...keys:Action[])=>{
    for(let f=0;f<n;f++){input.feed(mask(...keys));p.update();}
  };
  const hero=(x:number,f:number)=>{
    const b=p.player.body;
    p.player.place((x+.5)*TILE-b.w/2,f*TILE-b.h);
    ticks(3);
    expect([p.player.bottom/TILE,p.player.onGround,p.player.inWater]).toEqual([f,true,false]);
  };
  const actors=(id:string)=>p.ents.filter((e):e is Npc=>e instanceof Npc&&e.id===id);
  const step=()=>{ticks(12);ticks(1,'confirm');ticks(1);ticks(1,'confirm');ticks(1);};
  const open=async()=>{
    ticks(1);ticks(1,'up');
    await vi.waitFor(()=>expect(p.modal).toBeInstanceOf(DialogModal));
    return p.modal as DialogModal;
  };
  return {p,s,ticks,hero,saves,actors,step,open,toast:vi.spyOn(p,'toastMsg')};
}

test.each(['ru','tg','en'] as const)('native %s samovar restores the original slot and lists only already visited shuttle stops', async lang=>{
  const s=glacierArrivalSave();s.visited=['c_roof'];s.coins=13;
  const j=walker(s,lang);
  const sp=j.p.ents.find(e=>e instanceof SavePoint)! as SavePoint;
  expect(sp.saveId).toBe('p_camp');
  expect([sp.cx/TILE,(sp.y+sp.h)/TILE]).toEqual([18.5,38]);
  j.hero(CAMP_REST.samovar.x,38);
  j.p.hp=1;j.p.light=0;
  const before=j.saves.length;
  j.ticks(1,'up');
  await vi.waitFor(()=>expect(j.p.modal).toBeInstanceOf(ChaykhanaMenu));
  expect(j.p.hp).toBe(j.p.maxHearts);expect(j.p.light).toBe(j.s.lightMax);
  expect(j.s.room).toBe('p_camp');expect(j.s.saveId).toBe('p_camp');
  expect(j.s.coins).toBe(13);
  expect(j.saves).toHaveLength(before+1);
  expect(j.toast).toHaveBeenLastCalledWith(CAMP_REST_WORDS[lang].saved,expect.any(String));
  const menu=vi.mocked(menuItem);menu.mockClear();
  (j.p.modal as ChaykhanaMenu).render(sink as CanvasRenderingContext2D,j.p);
  expect(menu.mock.calls.map(v=>v[1])).toEqual([
    CAMP_REST_WORDS[lang].stay,CAMP_REST_WORDS[lang].travel,CAMP_REST_WORDS[lang].stand,
  ]);
  j.ticks(12);j.ticks(1,'down');j.ticks(1);j.ticks(1,'confirm');
  expect(j.p.modal).toBeInstanceOf(TravelView);
  j.ticks(12);j.ticks(1,'up');j.ticks(1);j.ticks(1,'confirm');
  expect(j.p.def.id).toBe('c_roof');
  expect(j.s.saveId).toBe('c_roof');
  const retry=walker(deserialize(j.saves[before]!));
  expect(retry.p.player.state).toBe('normal');
  retry.ticks(4);
  expect(retry.p.hp).toBe(retry.p.maxHearts);
  expect(retry.p.player.bottom/TILE).toBe(38);
});

test('native authored Madina rescue has no gift, survives interruption and advances to original Hook track',async()=>{
  const j=walker(glacierArrivalSave(),'tg');
  expect(j.actors('alpinist')).toHaveLength(1);
  expect(j.actors('bolo')).toEqual([]);
  j.hero(CAMP_REST.madina.x,38);
  const first=await j.open();
  expect(first.script.map(l=>l.text)).toEqual(campMadinaTalk('a1','tg').map(l=>l[1]));
  j.step();
  expect(j.s.flags['talk:a1']).toBeUndefined();expect(j.s.coins).toBe(0);
  const replay=walker(deserialize(serialize(j.s)),'tg');
  replay.hero(CAMP_REST.madina.x,38);
  await replay.open();replay.step();replay.step();
  expect(replay.s.flags['talk:a1']).toBe(1);expect(replay.s.coins).toBe(0);
  replay.s.abilities.push('hook');expect(pickTalk(replay.p,'alpinist').key).toBe('talk:a2');
  await replay.open();replay.step();replay.step();
  expect(replay.s.flags['talk:a2']).toBe(1);
  expect(pickTalk(replay.p,'alpinist').key).toBeNull();
  expect(replay.s.flags['q:flags']).toBeUndefined();
});

test('only actual Dark moves the existing grounded Bolo and real Leopard moves Madina away; map gifts are not duplicated',async()=>{
  const legacy=newSave();legacy.bosses=['dark','leopard'];
  const j=walker(legacy);
  expect(npcPlace(j.s,'bolo')).toEqual({room:'p_camp',x:26,y:14});
  expect(j.actors('alpinist')).toHaveLength(0);
  const bolo=j.actors('bolo');
  expect(bolo).toHaveLength(1);
  expect([bolo[0]!.x/TILE,(bolo[0]!.y+bolo[0]!.h)/TILE]).toEqual([26,38]);
  j.hero(CAMP_REST.bolo.x,38);
  const first=await j.open();
  expect(first.script.every(l=>l.speakerName==='Zuhra')).toBe(true);
  j.step();
  expect(j.s.flags['map:city']).toBeUndefined();
  expect(j.s.flags['talk:z1']).toBeUndefined();
  j.step();
  expect(j.s.flags['map:city']).toBe(1);
  expect(j.s.flags['talk:z1']).toBe(1);
  expect(j.s.coins).toBe(0);
  const archived=walker(deserialize(serialize(j.s)));
  expect(pickTalk(archived.p,'bolo').key).toBe('talk:z4');
  const malformed=glacierArrivalSave();malformed.flags['boss:dark']=-1;malformed.flags['boss:leopard']=-1;
  const invalid=walker(malformed);
  expect(invalid.actors('bolo')).toEqual([]);
  expect(invalid.actors('alpinist')).toHaveLength(1);
  expect(invalid.s.flags['talk:z4']).toBeUndefined();
});

test('native TG late Zuhra line survives interruption and truly reopens the idle after one Hisor map',async()=>{
  const s=glacierArrivalSave();s.bosses=['dark','leopard'];s.abilities.push('hook');s.coins=41;
  Object.assign(s.flags,{'talk:z1':1,'talk:z2':1,'talk:z3':1});
  const first=walker(s,'tg');
  expect(first.actors('alpinist')).toHaveLength(0);
  expect(first.actors('bolo')).toHaveLength(1);
  first.hero(CAMP_REST.bolo.x,38);
  const original=await first.open();
  expect(original.script.map(l=>[l.who,l.text])).toEqual(campZuhraTalk('z4','tg'));
  first.step();
  expect(first.p.modal).toBe(original);expect(original.i).toBe(1);
  expect(s.flags['talk:z4']).toBeUndefined();expect(s.flags['map:hisor']).toBeUndefined();
  const resume=walker(deserialize(serialize(s)),'tg');
  resume.hero(CAMP_REST.bolo.x,38);
  expect((await resume.open()).script).toEqual(original.script);
  resume.step();expect(resume.s.flags['map:hisor']).toBeUndefined();resume.step();
  expect(resume.p.modal).toBeNull();
  expect(resume.s.flags).toMatchObject({'talk:z4':1,'map:hisor':1});expect(resume.s.coins).toBe(41);
  const lastSave=resume.saves.at(-1)!;
  expect(JSON.parse(lastSave).flags).toMatchObject({'talk:z4':1,'map:hisor':1});
  const later=walker(deserialize(lastSave),'tg');
  expect(later.actors('alpinist')).toHaveLength(0);expect(later.actors('bolo')).toHaveLength(1);
  later.hero(CAMP_REST.bolo.x,38);
  const idle=await later.open();
  expect(idle.script.map(l=>[l.who,l.text])).toEqual(campZuhraTalk('idle','tg'));
  const before=later.saves.length;
  later.step();expect(later.p.modal).toBeNull();
  expect(later.s.flags).toMatchObject({'talk:z4':1,'map:hisor':1});
  expect(later.saves).toHaveLength(before);expect(later.s.coins).toBe(41);
});

test('grounded shelter and moving no-light cloth are physically clear of the hidden seam',()=>{
  const {map}=parseRoom(pamirCamp),j=walker(),rects:{x:number;y:number;w:number;h:number;color:string}[]=[];
  const c={fillStyle:'',fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});},save(){},restore(){}};
  const glows:SceneGlow[]=[];
  paintScenery(c as unknown as CanvasRenderingContext2D,{zid:'pamir',seed:0,items:[],
    architecture:expeditionPamirCampArchitecture(pamirCamp)},glows);
  expect(glows).toEqual([]);
  for(const x of [12,27]){
    expect(map.get(x,38)).toBe(T.SOLID);
    expect(rects.some(r=>r.x===(x+.5)*TILE-7&&r.y+r.h===38*TILE)).toBe(true);
  }
  // Upper shaft hardware can extend left; the concealed western pocket on f40–45 cannot.
  expect(rects.some(r=>r.x<8*TILE && r.y+r.h>40*TILE && r.y<45*TILE)).toBe(false);
  const cloth=spawnEntity({type:'pamirCampCloth',...CAMP_REST.cloth},j.p)!;
  expect(cloth).toBeInstanceOf(PamirCampCloth);
  const light=vi.spyOn(j.p.lightLayer,'add');
  cloth.lights(j.p);expect(light).not.toHaveBeenCalled();
  rects.length=0;cloth.render(c as unknown as CanvasRenderingContext2D,j.p,cloth.x,cloth.y);
  const frame=rects.filter(r=>r.w===7).map(r=>r.x);
  expect(frame.length).toBeGreaterThan(4);
  rects.length=0;j.ticks(23);cloth.render(c as unknown as CanvasRenderingContext2D,j.p,cloth.x,cloth.y);
  expect(rects.filter(r=>r.w===7).map(r=>r.x)).not.toEqual(frame);
  j.p.def={...pamirCamp,id:'v_ledge'};
  expect(spawnEntity({type:'pamirCampCloth',...CAMP_REST.cloth},j.p)).toBeNull();
  expect(expeditionPamirCampArchitecture(j.p.def)).toBeUndefined();
  expect(PAMIR_CAMP_SIGNS.inside.textEn).not.toMatch(/strike|door|left|west/i);
});
