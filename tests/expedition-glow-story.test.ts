import {afterEach,expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T,Tilemap} from '../src/engine/tilemap';
import {DarkHeart} from '../src/game/entities/bosses';
import {CoinCache} from '../src/game/entities/items';
import {Gate} from '../src/game/entities/mech';
import {Fresco,FrescoModal} from '../src/game/entities/npcs';
import type {Game} from '../src/game/game';
import {FRESCOES,FRESCO_IDS} from '../src/game/lore';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {spawnEntity} from '../src/game/spawn';
import {frescoProgress,frescoTranscription} from '../src/story/expedition-fresco';
import {setLang} from '../src/ui/i18n';
import {promptLabel} from '../src/ui/labels';
import {PauseMenu} from '../src/ui/pause';
import {FANN_ECHO_FLAG as E} from '../src/world/fann-echo';
import {GLOW_CACHE as C,GLOW_ECHO_ONLY,GLOW_FRESCO as A} from '../src/world/glow-canonical';
import type {RoomDef} from '../src/world/room';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {build} from '../src/world/expedition-build';
import {validateWorld} from '../src/world/validator';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.mock('../src/ui/labels',async original=>({
  ...await original<typeof import('../src/ui/labels')>(),promptLabel:vi.fn(),
}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

afterEach(()=>{setLang('ru');mode.expedition=true;});
const glow:RoomDef={id:'k_glow',zone:'caves',x:-8,y:14,w:5,h:3,footprint:['11111','10010','10010'],rows:[]};
const spec={type:'fresco',...A};
const cache={type:'coins',x:C.x,y:C.y,amount:C.amount,key:C.key,purse:true,concealed:true};
function base(save=newSave(),lang:Lang='en',room='k_shrine'){
  setLang(lang);
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,'save');
  const pl=p.player;
  const place=(x:number,feet:number)=>{
    Object.assign(pl.body,{x:x*TILE-pl.body.w/2,y:feet*TILE-pl.body.h,vx:0,vy:0,rx:0,ry:0});
    pl.facing=1;
  };
  const ticks=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const press=()=>{ticks(2);ticks(1,'up');};
  return {p,input,save,recorded,place,ticks,press};
}
function fixture(save=newSave(),lang:Lang='en',room=glow){
  const j=base(save,lang);
  j.p.def=room;j.p.map=new Tilemap(150,51);
  for(let x=52;x<64;x++)j.p.map.set(x,11,T.SOLID);
  for(let x=105;x<119;x++){
    j.p.map.set(x,26,T.SOLID);
    if(x<108){j.p.map.set(x,24,T.FAKE);j.p.map.set(x,25,T.FAKE);}
  }
  const panel=spawnEntity(spec,j.p) as Fresco,purse=spawnEntity(cache,j.p) as CoinCache|null;
  j.p.ents=purse?[panel,purse]:[panel];
  j.place(57.5,11);j.ticks(3);
  j.recorded.length=0; // fixture starts after ordinary room-entry autosave
  return {...j,panel,purse};
}

test.each([
  ['ru','Ничьи','Вместе не так обидно.'],
  ['tg','Бекасон','Бо ҳам дард камтар буд.'],
  ['en','The Unclaimed','Together, it hurt less.'],
] as const)('%s canonical fresco at zero charge, no owned Light, no Dark or Echo, one collectible; reread in journal', (lang,title,text)=>{
  const j=fixture(newSave(),lang);
  j.p.light=0;j.press();
  expect(j.p.modal).toBeInstanceOf(FrescoModal);
  const m=j.p.modal as FrescoModal;
  expect([m.id,m.f.title,m.quietHud,m.tapAdvance]).toEqual([A.id,title,true,true]);
  expect(m.f.text).toContain(text);
  expect(m.lines.length).toBeLessThanOrEqual(4);
  expect(j.recorded.map(deserialize).map(s=>s.frescoes)).toEqual([[A.id]]);
  expect(j.save.flags).toEqual({});
  expect(j.save.abilities).toEqual([]);
  expect(j.save.coins).toBe(0);
  expect(FRESCO_IDS).toHaveLength(9);
  expect(frescoProgress(j.save.frescoes)).toMatch(/1.+9/);
  j.ticks(35);j.ticks(1,'confirm');
  expect(j.p.modal).toBeNull();
  const journal=new PauseMenu();journal.page='journal';journal.sub=FRESCO_IDS.indexOf(A.id);j.p.modal=journal;
  j.ticks(2);j.ticks(1,'confirm');
  expect(j.p.modal).toBeInstanceOf(FrescoModal);
  const read=j.p.modal as unknown as FrescoModal;
  expect([read.f.title,read.tapAdvance,read.fresh]).toEqual([title,true,false]);
  j.ticks(35);j.ticks(1,'confirm');
  expect(j.p.modal).toBe(journal);
  expect(j.recorded).toHaveLength(1);
});

test('dry floor and solid occlusion guard original art, interaction label and read',()=>{
  const j=fixture();
  const light=vi.spyOn(j.p.lightLayer,'add'), labels=vi.mocked(promptLabel);
  const c={drawImage:vi.fn()} as unknown as CanvasRenderingContext2D;
  j.place(56.5,11);j.ticks(2);
  const wall={x:57*TILE,y:8*TILE,w:.75,h:3*TILE,oneWay:false,active:true,dx:0,dy:0};
  j.p.map.solids.push(wall);
  labels.mockClear();j.panel.render(c,j.p,70,80);j.panel.lights(j.p);
  expect(labels).not.toHaveBeenCalled();expect(light).not.toHaveBeenCalled();
  j.press();expect(j.p.modal).toBeNull();
  wall.active=false;
  j.place(56.5,9.5);j.press();expect(j.p.modal).toBeNull();
  j.place(56.5,11);j.ticks(3);j.panel.lights(j.p);
  expect(light).toHaveBeenCalled();
  j.press();expect(j.p.modal).toBeInstanceOf(FrescoModal);
  expect(spawnEntity({...spec,x:A.x+1},j.p)).toBeNull();
});

test('hidden +5 is independent, emitted and awarded only once after bodily cover entry',()=>{
  const j=fixture(),purse=j.purse!;
  const light=vi.spyOn(j.p.lightLayer,'add');
  j.place(107,26);j.ticks(2);
  purse.lights(j.p);expect(light).not.toHaveBeenCalled();
  expect(purse.onHit(j.p)).toBe(false);
  purse.onTouch(j.p);expect(j.save.coins).toBe(0);
  j.place(114.4,17);purse.lights(j.p);expect(light).not.toHaveBeenCalled();
  j.place(107,26);j.ticks(20,'right'); // cross the faux facade with normal body motion
  expect(j.p.player.cx/TILE).toBeGreaterThan(108);
  purse.lights(j.p);expect(light).toHaveBeenCalled();
  for(let i=0;i<65&&j.save.coins===0;i++)j.ticks(1,'right');
  expect(j.save.coins).toBe(5);
  expect(j.save.collected).toEqual([C.key]);
  expect(j.save.frescoes).toEqual([]);
  expect(j.save.flags).toEqual({});
  const reload=fixture(deserialize(j.recorded.at(-1)!));
  expect(reload.purse).toBeNull();
  const archive=newSave();archive.collected.push(C.key);
  expect(fixture(archive).purse).toBeNull();
});

test('strict Echo gates reject Dark-only save on both faces but keep old western eligibility',()=>{
  const s=newSave();s.flags[SOGD_PUBLIC]=1;s.bosses.push('dark');
  const roof=base(s,'en','k_boss'),grotto=fixture(s);
  const one=new Gate(roof.p,103,0,1,GLOW_ECHO_ONLY,'bars',4);
  const two=new Gate(grotto.p,13,50,1,GLOW_ECHO_ONLY,'bars',4);
  const historicWest=roof.p.ents.find((e):e is Gate=>e instanceof Gate&&e.x===TILE&&e.flag===E)!;
  expect(historicWest.isOpen(roof.p)).toBe(true);
  for(const absent of [0,-1]){
    s.flags[E]=absent;
    expect(one.isOpen(roof.p)).toBe(false);expect(two.isOpen(grotto.p)).toBe(false);
  }
  expect(roof.p.ents.some(e=>e instanceof DarkHeart)).toBe(false);
  expect(s.flags[E]).toBe(-1);
  s.flags[E]=1;
  expect(one.isOpen(roof.p)).toBe(true);expect(two.isOpen(grotto.p)).toBe(true);
  expect(historicWest.isOpen(roof.p)).toBe(true);
});

test('actual existing Dark awake predicate allows retreat on eastern deck until grounded deliberate approach; then shutters hold',()=>{
  const s=newSave();s.flags[SOGD_PUBLIC]=s.flags[E]=1;
  const j=base(s,'en','k_boss');
  const dark=j.p.ents.find((e):e is DarkHeart=>e instanceof DarkHeart)!;
  j.place(64.5,11);j.ticks(6,'right');j.ticks(2);
  expect(dark.awake).toBe(false);expect(j.p.lockedDoors).toBe(false);
  j.place(58.4,9.25);j.ticks(5,'left');expect(dark.awake).toBe(false); // air over inner margin isn't battle
  j.place(64.5,11);j.ticks(5);
  for(let i=0;i<85&&!dark.awake;i++)j.ticks(1,'left');
  expect(dark.awake).toBe(true);
  expect(j.p.player.cx/TILE).toBeLessThanOrEqual(57);
  expect(j.p.player.bottom/TILE).toBe(11);
  expect(j.p.lockedDoors).toBe(true);
  for(let i=0;i<80;i++)j.ticks(1,'right');
  expect(j.p.def.id).toBe('k_boss');
  expect(j.p.player.cx/TILE).toBeLessThan(61);
  expect(s.flags[E]).toBe(1);
  expect(s.flags['boss:dark']).toBeUndefined();
});

test('Classic keeps the original Russian title, reading UI and ordinary archived coin factory',()=>{
  mode.expedition=false;
  const old=fixture(newSave(),'en',{...glow,x:-2,y:8,w:2,h:1,footprint:undefined});
  old.press();
  const m=old.p.modal as FrescoModal;
  expect([m.f.title,m.quietHud,m.tapAdvance]).toEqual(['Ничьи',false,false]);
  expect(frescoTranscription(A.id,FRESCOES[A.id]!,false)).toBe(FRESCOES[A.id]);
  expect(spawnEntity({type:'coins',x:24,y:8,amount:5},old.p)).toMatchObject({key:C.key,purse:false});
});


test('the real validator parses the one-member all-expression as raw Echo in a bounded two-face graph',()=>{
  const local=(proof:boolean,west:boolean)=>{
    const ox=west?29:0,id=west?'echo_west_fixture':'echo_east_fixture';
    return build(id,id,west?0:1,0,['1'],{piers:[[0,29,11]],openings:[[ox,6,ox,10]]},[
      {type:'start',x:12,y:10},
      {type:'lever',x:13,y:10,flag:'boss:dark'},
      ...(proof?[{type:'lever',x:15,y:10,flag:E}]:[]),
      {type:'gate',x:ox,y:6,h:5,w:1,flag:GLOW_ECHO_ONLY},
    ],{zone:'caves'});
  };
  for(const west of [false,true]){
    const left=local(false,true),right=local(false,false);
    const start=west?left.id:right.id;
    const without=validateWorld([left,right],{start});
    expect(without.reachableRooms).toBe(1);
    expect(without.order).toContain(`flag:boss:dark (${start})`);
    const good=validateWorld([west?local(true,true):left,west?right:local(true,false)],{start});
    expect(good.reachableRooms).toBe(2);
    expect(good.order).toContain(`flag:${E} (${start})`);
  }
});
