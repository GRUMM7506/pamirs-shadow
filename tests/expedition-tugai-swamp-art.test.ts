import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Upgrade} from '../src/game/entities/items';
import {TugaiSurvey} from '../src/game/entities/tugai-survey';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {mix} from '../src/gfx/canvas';
import {SWAMP_BACK,SWAMP_DRY_REEDS,SWAMP_KNEES,SWAMP_WATER} from '../src/gfx/expedition-tugai-swamp';
import {paintScenery,type SceneGlow,type ScenePlan} from '../src/gfx/scenery';
import {SWAMP_SURVEY_RECAP} from '../src/story/expedition-tugai-swamp';
import * as labels from '../src/ui/labels';
import {TUGAI_SWAMP_HEART,TUGAI_SWAMP_LAYOUT as L} from '../src/world/tugai-swamp-route';
import {SURVEY as Q} from '../src/world/tugai-survey';
import {getRoom,putRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{ get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,
    apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly w:number,readonly h:number){this.data=new Uint8ClampedArray(w*h*4);}
  };
});

function live(room='t_swamp',lang:Lang='en',rush=false,x=L.trail[0]+.5,f=L.trail[1]+1){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang}} as unknown as Game;
  const save=newSave(),p=new Play(game,save,-1),autosave=vi.fn();
  if(rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave,hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const b=p.player.body;
  p.loadRoom(room,{x:x*TILE-b.w/2,y:f*TILE-b.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  tick(5);
  const {scenery,liquids}=p as unknown as {scenery:ScenePlan;liquids:{light:string}};
  return {p,save,scenery,liquids,tick,autosave};
}

function paint(){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  let balance=0;
  const c={fillStyle:'',strokeStyle:'',lineWidth:1,beginPath(){},moveTo(){},lineTo(){},stroke(){},
    save(){balance++;},restore(){balance--;},fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});}};
  return {c:c as unknown as CanvasRenderingContext2D,rects,glows,balance:()=>balance};
}

test('actual Play Swamp scene mounts its banks, carries soil behind only the old concealed heart, and uses distinct native water',()=>{
  const j=live(),a=paint(),[l,t,r,b]=L.blind;
  paintScenery(a.c,j.scenery,a.glows);
  expect(a.balance()).toBe(0);expect(a.glows).toEqual([]);
  expect(j.liquids.light).toBe(mix(SWAMP_WATER,'#ffffff',.65));
  for(const [left,top,right,bottom] of [L.shallows,L.channel]){
    for(const [x,y] of [[left,top],[right,bottom]] as const){
      expect(j.p.map.get(x,y)).toBe(T.WATER);
      expect(j.p.current((x+.5)*TILE,(y+.5)*TILE)).toBe(0); // quiet basins, not fake directional flow
    }
  }
  for(const [x,y] of [[27,10],[40,10],[99,10],[91,30],[108,30]])
    expect(j.p.current((x!+.5)*TILE,(y!+.5)*TILE)).toBe(0);

  for(const [x,f,sock,rock] of SWAMP_KNEES){
    expect(j.p.map.get(x,f),`tread ${x}/${f}`).toBe(T.ONEWAY);
    expect(j.p.map.get(sock,rock),`socket ${sock}/${rock}`).toBe(T.SOLID);
    const ax=(x+.5)*TILE-6,ay=f*TILE+2;
    expect(a.rects.some(p=>p.x===ax&&p.y===ay&&p.color==='#797258')).toBe(true);
  }
  for(const [x,f] of SWAMP_DRY_REEDS){
    expect(j.p.map.get(x,f-1)).toBe(T.EMPTY);
    expect(j.p.map.get(x,f)).toBe(T.SOLID);
    const y=f*TILE;
    expect(a.rects.some(r=>r.color==='#564d3a'&&Math.abs(r.x-(x+.5)*TILE)<=15&&r.y<y&&r.y>=y-3)).toBe(true);
  }
  expect(a.rects.filter(p=>p.color===SWAMP_BACK)).toEqual([{x:l*TILE,y:t*TILE,w:(r-l+1)*TILE,h:(b-t+1)*TILE,color:SWAMP_BACK}]);
  const bounds=a.rects.filter(p=>[SWAMP_BACK,'#293027','#303328','#35372b','#2b3025'].includes(p.color));
  expect(bounds.every(p=>p.x>=l*TILE&&p.x+p.w<=(r+1)*TILE&&p.y>=t*TILE&&p.y+p.h<=(b+1)*TILE)).toBe(true);
  const heart=j.p.ents.find((e):e is Upgrade=>e instanceof Upgrade&&e.key===TUGAI_SWAMP_HEART)!;
  expect(heart).toBeDefined();
  const emit=vi.spyOn(j.p.lightLayer,'add');
  const hArt=paint();heart.render(hArt.c,j.p,heart.x,heart.y);heart.lights(j.p);
  expect(emit).not.toHaveBeenCalled();expect(hArt.rects).toEqual([]);
  expect(j.save.collected).toEqual([]);
});

test('Swamp-specific painter and water tint do not leak to Atlas, Rush, Classic or a relocated same-ID lookalike',()=>{
  const r=getRoom('t_swamp')!,livePaint=live(),stock=mix(livePaint.p.zone.water,'#ffffff',.65);
  const state=(rush=false)=>{
    const j=live('t_swamp','en',rush),p=paint();
    paintScenery(p.c,j.scenery,p.glows);
    expect(j.liquids.light).toBe(stock);
    expect(p.rects.some(r=>r.color===SWAMP_BACK)).toBe(false);
  };
  try{
    state(true);mode.atlas=true;state();mode.atlas=false;
    putRoom({...r,x:r.x+200});state();putRoom(r);
    mode.expedition=false;state();
  }finally{mode.atlas=false;mode.expedition=true;putRoom(r);}
});

test.each([['ru',0],['tg',1],['en',2]] as const)('authored %s trail recaps only real survey receipts, no arrow, action or state advance',(lang,i)=>{
  const j=live('t_swamp',lang),label=vi.spyOn(labels,'promptLabel');
  try{
    const actor=j.p.ents.find((e):e is TugaiSurvey=>e instanceof TugaiSurvey&&e.part==='trail')!;
    expect(actor).toBeDefined();
    expect(j.p.player.onGround).toBe(true);
    const snap=()=>{
      label.mockClear();
      const a=paint();actor.render(a.c,j.p,actor.x,actor.y);return a.rects;
    };
    expect(snap()).toEqual([]);
    j.save.flags[Q.route]=7;expect(snap()).toEqual([]);
    j.save.flags[Q.quest]=1;j.save.flags[Q.bridge]=1;j.save.flags[Q.reeds]=-1;expect(snap()).toEqual([]);
    j.save.flags[Q.reeds]=1;
    const field=snap();
    expect(field.some(r=>r.color==='#b09d70')).toBe(true);
    expect(field.some(r=>r.color==='#a4dfb4')).toBe(false); // no legacy jade arrow
    expect(label.mock.calls[0]?.slice(3,5)).toEqual([SWAMP_SURVEY_RECAP[i],null]);
    j.save.routeGuidance='explore';
    expect(snap()).toEqual(field);expect(label).not.toHaveBeenCalled();
    j.save.flags={[Q.quest]:2};
    expect(snap()).toEqual(field);
    j.tick(1,'up');j.tick(5);
    expect(j.save.flags).toEqual({[Q.quest]:2});
    expect(j.autosave).not.toHaveBeenCalled();
  }finally{label.mockRestore();}
});
