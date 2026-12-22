import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {TugaiSurvey} from '../src/game/entities/tugai-survey';
import type {Game} from '../src/game/game';
import {questState} from '../src/game/quests';
import {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {FORK_EDGE,FORK_NEST,FORK_PILE,FORK_SOCKET,surveyForkKnees} from '../src/gfx/expedition-tugai-fork';
import {paintScenery,type SceneGlow,type ScenePlan} from '../src/gfx/scenery';
import {SURVEY_FORK_JOURNAL,SURVEY_FORK_WORDS} from '../src/story/expedition-tugai-fork';
import {setLang} from '../src/ui/i18n';
import * as labels from '../src/ui/labels';
import {PauseMenu} from '../src/ui/pause';
import {makeSurveyLookout,SURVEY_LOOKOUT_FORK_TREADS,SURVEY_LOOKOUT_ROOM} from '../src/world/expedition-survey-lookout';
import {makeTugaiSurveyFork} from '../src/world/expedition-tugai-survey-fork';
import {surveyForkLookoutLinked} from '../src/world/survey-fork-connection';
import {SURVEY as Q} from '../src/world/tugai-survey';
import {SURVEY_FORK_LAYOUT as L,SURVEY_FORK_ROOM,SURVEY_FORK_TREADS} from '../src/world/tugai-survey-fork-route';
import {getRoom,putRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,
    apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly w:number,readonly h:number){this.data=new Uint8ClampedArray(w*h*4);}
  };
});

function live(room=SURVEY_FORK_ROOM,lang:Lang='en',rush=false,x=L.ford[0]+.5,f:number=L.ford[1]+1){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang}} as unknown as Game;
  const save=newSave(),p=new Play(game,save,-1),autosave=vi.fn();
  if(rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave,hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  save.flags[Q.quest]=1;save.flags[Q.bridge]=1;save.flags[Q.reeds]=1;
  const b=p.player.body;
  p.loadRoom(room,{x:x*TILE-b.w/2,y:f*TILE-b.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  tick(5);
  return {p,save,input,tick,autosave,scenery:(p as unknown as {scenery:ScenePlan}).scenery};
}

function raster(){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  let balance=0;
  const c={fillStyle:'',strokeStyle:'',lineWidth:1,beginPath(){},moveTo(){},lineTo(){},stroke(){},quadraticCurveTo(){},
    save(){balance++;},restore(){balance--;},fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});}};
  return {c:c as unknown as CanvasRenderingContext2D,rects,glows,balance:()=>balance};
}
function scene(j:ReturnType<typeof live>){
  const a=raster();
  paintScenery(a.c,j.scenery,a.glows);
  expect(a.balance()).toBe(0);
  return a;
}

test('native plan shows the three physical choices: wet broken piles, reed cradle and dry levee',()=>{
  const j=live();
  const a=scene(j),[l,t,r]=L.fordWater;
  expect(a.glows).toEqual([]);
  for(let x=l;x<=r;x++)expect(j.p.map.get(x,t)).toBe(T.WATER);
  for(const color of [FORK_PILE,FORK_NEST,FORK_EDGE])expect(a.rects.some(q=>q.color===color)).toBe(true);
  for(const [part,ground] of [['ford',T.SOLID],['brush',T.ONEWAY],['bank',T.SOLID]] as const){
    const [x,y]=L[part];expect(j.p.map.get(x,y+1)).toBe(ground);
  }
  expect(j.p.ents.filter(e=>'part' in e&&e instanceof TugaiSurvey).length).toBe(3);
  expect(a.rects.filter(p=>p.color===FORK_EDGE).every(p=>p.y<TILE*(L.bank[1]+1))).toBe(true);
  expect(a.rects.filter(p=>p.color===FORK_NEST).every(p=>p.y<TILE*(L.brush[1]+1))).toBe(true);
  const knees=surveyForkKnees(j.p.def,SURVEY_FORK_TREADS);
  expect(knees.length).toBeGreaterThan(15);
  for(const [x,f,sock,y] of knees){
    expect(j.p.map.get(x,f)).toBe(T.ONEWAY);expect(j.p.map.get(sock,y)).toBe(T.SOLID);
    expect(a.rects).toContainEqual({x:(x+.5)*TILE-5,y:f*TILE+2,w:10,h:3,color:FORK_SOCKET});
  }
});

test('authored Lookout retains both sightlines but only mounts the receiving extension on the real paired north opening',()=>{
  const fork=getRoom(SURVEY_FORK_ROOM)!,sight=getRoom(SURVEY_LOOKOUT_ROOM)!;
  expect(surveyForkLookoutLinked(fork,sight)).toBe(true);
  const actual=scene(live(SURVEY_LOOKOUT_ROOM));
  try{
    const mounts=surveyForkKnees(sight,SURVEY_LOOKOUT_FORK_TREADS);
    expect(mounts.length).toBeGreaterThan(2);
    expect(actual.rects.filter(r=>r.color===FORK_SOCKET)).toHaveLength(mounts.length);
    expect(actual.rects.some(r=>r.color==='#cdb38b')).toBe(true); // native original sightline rim
    putRoom(makeTugaiSurveyFork(false,true));
    const absent=scene(live(SURVEY_LOOKOUT_ROOM));
    expect(absent.rects.some(r=>r.color===FORK_SOCKET)).toBe(false);
    expect(absent.rects.filter(r=>r.color==='#cdb38b')).toEqual(actual.rects.filter(r=>r.color==='#cdb38b'));
    putRoom(fork);
    putRoom(makeSurveyLookout(true,true,false));
    const closed=scene(live());
    expect(closed.rects.some(r=>r.color===FORK_SOCKET&&r.y<=8*TILE+2)).toBe(false);
    expect(surveyForkLookoutLinked(fork,getRoom(SURVEY_LOOKOUT_ROOM))).toBe(false);
  }finally{putRoom(fork);putRoom(sight);}
});

test('no Fork foreground changes in Classic, Atlas, Rush or a same-ID relocated layout',()=>{
  const fork=getRoom(SURVEY_FORK_ROOM)!;
  const noArt=(rush=false)=>expect(scene(live(SURVEY_FORK_ROOM,'en',rush)).rects.some(
    r=>[FORK_EDGE,FORK_NEST,FORK_SOCKET].includes(r.color),
  )).toBe(false);
  try{
    noArt(true);mode.atlas=true;noArt();mode.atlas=false;mode.expedition=false;noArt();mode.expedition=true;
    putRoom({...fork,x:fork.x+100});noArt();
  }finally{mode.expedition=true;mode.atlas=false;putRoom(fork);}
});

test('only a correctly recorded levee adds the quiet paper marker; the brush and other signs show no early answer',()=>{
  const j=live(SURVEY_FORK_ROOM,'en',false,L.bank[0]+.5,L.bank[1]+1);
  const actors=j.p.ents.filter((e):e is TugaiSurvey=>e instanceof TugaiSurvey);
  const marks=()=>actors.filter(actor=>{
    const a=raster();actor.render(a.c,j.p,actor.x,actor.y);
    return a.rects.some(r=>r.color==='#b5b58f');
  }).map(actor=>actor.part);
  expect(j.p.player.onGround).toBe(true);expect(marks()).toEqual([]);
  j.save.flags[Q.route]=-1;expect(marks()).toEqual([]);
  const before=j.save.coins;
  j.tick(1,'up');expect(j.save.flags[Q.route]).toBe(1);
  expect(marks()).toEqual(['bank']);expect(j.save.coins).toBe(before);
});

test.each([['ru',0],['tg',1],['en',2]] as const)('real %s prompt and pause Journal show observations without spoiling the choice by default',(lang,i)=>{
  const j=live(SURVEY_FORK_ROOM,lang);
  const spy=vi.spyOn(labels,'promptLabel');setLang(lang);
  try{
    const actor=j.p.ents.find((e):e is TugaiSurvey=>e instanceof TugaiSurvey&&e.part==='ford')!;
    expect(j.p.player.onGround).toBe(true);
    const a=raster();actor.render(a.c,j.p,actor.x,actor.y);
    expect(spy.mock.calls[0]?.slice(3,5)).toEqual([SURVEY_FORK_WORDS.ford[i],'↑']);
    spy.mockClear();
    const b=j.p.player.body;b.y-=4;
    actor.render(a.c,j.p,actor.x,actor.y);
    expect(spy).not.toHaveBeenCalled();
    const modal=new PauseMenu();
    const journal=()=>modal.errands(j.p).find(q=>q.id==='tugai_survey');
    const row=journal()!;
    expect(questState(j.save,row)).toBe('active');
    expect(row.name).toBe(SURVEY_FORK_JOURNAL.title[i]);expect(row.progress?.(j.save)).toEqual([2,3]);
    expect(row.hint(j.save)).toBe(SURVEY_FORK_JOURNAL.notes[i]);
    j.save.routeGuidance='explore';expect(row.hint(j.save)).toBe(SURVEY_FORK_JOURNAL.explore[i]);
    j.save.routeGuidance='help';expect(row.hint(j.save)).toBe(SURVEY_FORK_JOURNAL.help[i]);
    j.save.flags[Q.route]=1;expect(row.hint(j.save)).toBe(SURVEY_FORK_JOURNAL.report[i]);
    j.save.flags[Q.quest]=2;expect(questState(j.save,row)).toBe('done');expect(row.after).toBe(SURVEY_FORK_JOURNAL.after[i]);
    j.save.flags[Q.quest]=0;expect(journal()).toBeUndefined();
  }finally{spy.mockRestore();setLang('ru');}
});
