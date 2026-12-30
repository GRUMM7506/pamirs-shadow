import {afterEach,expect,test,vi} from 'vitest';
import {Input,BIT,type Action} from '../src/engine/input';
import {drawText,hasGlyph,wrapText} from '../src/gfx/font';
import type {Play} from '../src/game/play';
import {newSave,serialize,type SaveData} from '../src/game/save';
import {questState,questsForJournal} from '../src/game/quests';
import {requestedErrandGuidance,hasLocalErrandGuidance} from '../src/story/expedition-errand-guidance';
import {YARN_QUEST as YQ,YARN_FLOCK as YF,YARN_TWIST as YT} from '../src/story/expedition-yarn-quest';
import {SHARIF_BOOT as B} from '../src/story/expedition-sharif-boot';
import {SHARIF_FAMILY_CALL as CALL} from '../src/story/expedition-sharif-shop';
import {SHARIF_SHOP_OPEN as OPEN} from '../src/world/sharif-shop-route';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {getRoom} from '../src/world/world';
import {setLang} from '../src/ui/i18n';
import {PauseMenu} from '../src/ui/pause';
import {hasAuthoredRouteGuidance,ROUTE_GUIDANCE_LABEL,requestedRouteGuidance} from '../src/ui/route-guidance';

const world=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>({
  get expedition(){return world.expedition;},get atlas(){return world.atlas;},
}));
vi.mock('../src/gfx/font',async original=>{
  const mod=await original<typeof import('../src/gfx/font')>();return {...mod,drawText:vi.fn(mod.drawText)};
});
const canvas=vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{readonly data:Uint8ClampedArray;constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}};
  return sink as CanvasRenderingContext2D;
});
afterEach(()=>{setLang('ru');world.expedition=true;world.atlas=false;vi.clearAllMocks();});

function active(flags:Record<string,number>,abilities:SaveData['abilities']=['light','double','wall']):SaveData{
  const s=newSave();s.abilities=abilities;s.flags={...flags};s.visited=['k_sharif_arch',...(flags[OPEN]===1?['k_sharif_shop']:[]),'k_bats','k_trail_marks','k_trail_fault','k_trail_mirror','k_trail_rope','a_camp','a_wool','a_shears'];return s;
}
const baseYarn={[YQ]:1,'design:west':1};
type Case={id:string;room:string;s:SaveData};
const cases=():Case[]=>[
  {id:'fann_trail',room:'k_trail_marks',s:active({[F.quest]:1})},
  {id:'fann_trail',room:'k_trail_fault',s:active({[F.quest]:1,[F.chalk]:1})},
  {id:'fann_trail',room:'k_trail_mirror',s:active({[F.quest]:1,[F.chalk]:1,[F.rim]:1})},
  {id:'fann_trail',room:'k_trail_rope',s:active({[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:1})},
  {id:'fann_trail',room:'k_bats',s:active({[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:1,[F.rope]:1})},
  {id:'fann_trail',room:'c_teahouse',s:active({[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:1,[F.rope]:1,'boss:dark':1})},
  {id:'boot',room:'k_sharif_arch',s:active({[B.heard]:1})},
  {id:'boot',room:'k_sharif_shop',s:active({[B.heard]:1,[OPEN]:1})},
  {id:'boot',room:'k_sharif_arch',s:active({[B.heard]:1,[OPEN]:1,[B.fixed]:1})},
  {id:'boot',room:'k_sharif_shop',s:active({[B.heard]:1,[OPEN]:1,[B.fixed]:1,[B.tested]:1})},
  {id:'yarn',room:'a_wool',s:active(baseYarn)},
  {id:'yarn',room:'a_wool',s:active({...baseYarn,a_wool_canopy:1})},
  {id:'yarn',room:'a_shears',s:active({...baseYarn,a_wool_canopy:1,[YT]:1})},
  {id:'yarn',room:'a_shears',s:active({...baseYarn,a_wool_canopy:1,[YT]:1,a_shears_settled:1})},
  {id:'yarn',room:'a_camp',s:active({...baseYarn,a_wool_canopy:1,[YT]:1,a_shears_settled:1,[YF]:1})},
];

function open(s:SaveData,room:string,lang:'ru'|'tg'|'en'){
  const input=new Input(),autosave=vi.fn(),p={save:s,input,def:getRoom(room)!,rush:false,game:{input,settings:{lang}},autosave} as unknown as Play;
  const menu=new PauseMenu();p.modal=menu;
  const act=(a:Action)=>{input.feed(BIT[a]);menu.update(p);input.feed(0);menu.update(p);};
  const go=(name:string)=>{const i=menu.items().indexOf(name);expect(i).toBeGreaterThanOrEqual(0);
    while(menu.sel!==i)act(menu.sel<i?'down':'up');act('confirm');};
  const draw=()=>{vi.mocked(drawText).mockClear();menu.render(canvas,p);return vi.mocked(drawText).mock.calls;};
  return {p,menu,act,go,draw,autosave};
}

test('actual Pause journal body never reveals the separately requested Help action in any preset or locale',()=>{
  for(const {id,room,s} of cases())for(const lang of ['ru','tg','en'] as const){
    setLang(lang);
    const q=questsForJournal().find(q=>q.id===id)!;expect(questState(s,q)).toBe('active');
    const {p,menu,act,go,draw,autosave}=open(s,room,lang);
    go('Журнал');expect(menu.page).toBe('journal');act('right');expect(menu.tab).toBe(1);
    const index=menu.errands(p).findIndex(v=>v.id===id);expect(index).toBeGreaterThanOrEqual(0);
    for(let i=0;i<index;i++)act('down');
    let body:string[]|undefined;
    for(const mode of ['explore','hints','help'] as const){
      s.routeGuidance=mode;const before=serialize(s);
      const rows=draw().filter(r=>r[2]===232&&r[3]>=124&&r[3]<=190).map(r=>r[1]);
      expect(rows).toEqual(wrapText(q.hint(s),200));expect(rows.length).toBeLessThanOrEqual(6);
      if(body)expect(rows).toEqual(body);else body=rows;
      expect(serialize(s)).toBe(before);
    }
    expect(autosave).not.toHaveBeenCalled();act('back');expect(menu.page).toBe('main');
    go(ROUTE_GUIDANCE_LABEL);expect(menu.page).toBe('guidance');
    type View={guidanceText:string|null};
    const message=()=> (menu as unknown as View).guidanceText;
    expect(message()).toBeNull();
    const help=requestedErrandGuidance(s,room,'help'),hint=requestedErrandGuidance(s,room,'hints');
    expect(help).toBeTruthy();expect(hint).toBeTruthy();expect(help).not.toBe(hint);expect(help).not.toBe(q.hint(s));
    expect(requestedErrandGuidance(s,room,'explore')).toBeNull();expect(hasAuthoredRouteGuidance(p)).toBe(true);
    expect([...help!,...hint!,...q.hint(s)].every(hasGlyph)).toBe(true);
    expect(wrapText(help!,318).length).toBeLessThanOrEqual(3);expect(wrapText(hint!,318).length).toBeLessThanOrEqual(3);
    const before=serialize(s);act('down');expect(message()).toBeNull();act('confirm');
    expect(message()).toBe(help);expect(serialize(s)).toBe(before);expect(autosave).not.toHaveBeenCalled();
    expect(requestedRouteGuidance(p)).toBe(help);
  }
});

test('scope follows real stage/scene, with no unaccepted, wrong-place, completed, locked-shop, Atlas, Rush or Classic leakage',()=>{
  const [chalk]=cases();expect(chalk).toBeDefined();const s=chalk!.s;
  expect(hasLocalErrandGuidance(s,'k_trail_marks')).toBe(true);
  expect(requestedErrandGuidance(s,'k_trail_fault','help')).toBeNull();
  s.flags[F.chalk]=1;expect(requestedErrandGuidance(s,'k_trail_marks','help')).toBeNull();
  expect(requestedErrandGuidance(s,'k_trail_fault','help')).toBeTruthy();
  s.flags[F.quest]=2;expect(requestedErrandGuidance(s,'k_trail_fault','help')).toBeNull();
  const returned=active({[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:1,[F.rope]:1,'boss:dark':1});
  expect(requestedErrandGuidance(returned,'k_bats','help')).toBeNull();
  expect(requestedErrandGuidance(returned,'c_teahouse','help')).toBeTruthy();
  const y=active(baseYarn);expect(requestedErrandGuidance(y,'a_shears','help')).toBeTruthy(); // independent stop, even before wool
  expect(requestedErrandGuidance(y,'a_camp','help')).toBeNull();
  Object.assign(y.flags,{a_wool_canopy:1,[YT]:1});
  expect(requestedErrandGuidance(y,'a_wool','help')).toBeNull();
  expect(requestedErrandGuidance(y,'a_shears','hints')).toBeTruthy();
  y.abilities=[];expect(requestedErrandGuidance(y,'a_shears','help')).toBeNull();
  y.flags[YQ]=0;expect(requestedErrandGuidance(y,'a_wool','help')).toBeNull();
  const sh=active({[B.heard]:1},[]);expect(requestedErrandGuidance(sh,'k_sharif_arch','help')).toBeNull();
  sh.abilities=['double'];expect(requestedErrandGuidance(sh,'k_sharif_shop','help')).toBeNull();
  expect(requestedErrandGuidance(sh,'c_roof','help')).toBeNull();
  sh.flags[B.heard]=0;expect(requestedErrandGuidance(sh,'k_sharif_arch','help')).toBeNull();
  for(const {id,room,s} of cases()){
    const q=questsForJournal().find(q=>q.id===id)!;
    const completed=structuredClone(s);
    if(id==='fann_trail')completed.flags[F.quest]=2;
    else if(id==='boot'){Object.assign(completed.flags,{[B.heard]:1,[OPEN]:1,[B.fixed]:1,[B.tested]:1,[CALL]:1});if(!completed.visited.includes('k_sharif_shop'))completed.visited.push('k_sharif_shop');}
    else Object.assign(completed.flags,{[YQ]:2,a_wool_canopy:1,[YT]:1,a_shears_settled:1,[YF]:1});
    expect(q.done(completed)).toBe(true);
    for(const mode of ['explore','hints','help'] as const){
      completed.routeGuidance=mode;expect(q.hint(completed)).toBe(q.after);
      expect(requestedErrandGuidance(completed,room,mode)).toBeNull();
    }
    world.atlas=true;expect(requestedErrandGuidance(s,room,'help')).toBeNull();world.atlas=false;
    world.expedition=false;expect(requestedErrandGuidance(s,room,'help')).toBeNull();world.expedition=true;
    s.routeGuidance='help';const {p}=open(s,room,'en');
    p.rush={} as Play['rush'];expect(requestedRouteGuidance(p)).toBeNull();expect(hasAuthoredRouteGuidance(p)).toBe(false);
  }
});
