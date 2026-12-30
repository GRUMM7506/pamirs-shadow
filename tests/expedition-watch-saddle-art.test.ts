import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {ExitMark,EXIT_LINGER,EXIT_PATIENCE} from '../src/game/entities/mech';
import * as labels from '../src/ui/labels';
import {Eagle,Wolf} from '../src/game/entities/enemies';
import {WatchSaddle,WatchSaddleBasket} from '../src/game/entities/watch-saddle';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {TURN_SADDLE_KNEES,WATCH_SADDLE_POSTS,WATCH_SADDLE_ROOF_POSTS} from '../src/gfx/expedition-watch-saddle';
import {paintScenery,type SceneGlow,type ScenePlan} from '../src/gfx/scenery';
import {WATCH_SADDLE_WORDS as W} from '../src/story/expedition-watch-saddle';
import {PAMIR_RETURN as R} from '../src/world/pamir-return';
import {WATCH_SADDLE_BAG as BAG,WATCH_SADDLE_DONE as DONE,WATCH_SADDLE_LAYOUT as L} from '../src/world/watch-saddle-route';
import {PAMIR} from '../src/world/rooms/pamir';
import {makeWatchSaddle} from '../src/world/expedition-watch-saddle';
import {makeTurnPlatform} from '../src/world/expedition-turn-platform';
import {getRoom,putRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  // createImageData uses true native-sized byte storage, not the generic
  // method sink. Every real bakeRoom pixel write still runs unchanged.
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k==='createImageData'
    ?(w:number,h:number)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)})
    :k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,
    apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly w:number,readonly h:number){this.data=new Uint8ClampedArray(w*h*4);}
  };
});

function fixture(opts:{lang?:Lang;save?:ReturnType<typeof newSave>;rush?:boolean;at?:number;room?:string;foot?:number}={}){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:opts.lang??'en'}} as unknown as Game;
  const s=opts.save??newSave();
  if(!opts.save)s.abilities.push('dash','double','hook');
  const p=new Play(game,s,-1),writes:string[]=[];
  if(opts.rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>writes.push(serialize(s)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const hero=(x:number,f:number)=>{
    const b=p.player.body;p.player.place(x*TILE-b.w/2,f*TILE-b.h);
  };
  const b=p.player.body;
  p.loadRoom(opts.room??'p_watch_saddle',{x:(opts.at??14.5)*TILE-b.w/2,y:(opts.foot??28)*TILE-b.h});
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}
  };
  tick(5);
  const watch=p.ents.find((e):e is WatchSaddle=>e instanceof WatchSaddle)!;
  const basket=p.ents.find((e):e is WatchSaddleBasket=>e instanceof WatchSaddleBasket)!;
  return {p,s,writes,tick,watch,basket,hero};
}
function paint(){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  let archives=0;
  const c={fillStyle:'',strokeStyle:'',lineWidth:1,beginPath(){},moveTo(){},lineTo(){},stroke(){},save(){},restore(){},
    drawImage(){archives++;},fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});}};
  return {c:c as unknown as CanvasRenderingContext2D,rects,glows,archives:()=>archives};
}

test('real Play room load selects the grounded Saddle painter only for the actual Expedition footprint',()=>{
  const r=getRoom('p_watch_saddle')!,old=PAMIR.find(v=>v.id===r.id)!;
  const draw=(rush=false)=>{
    const j=fixture({rush}),a=paint();
    paintScenery(a.c,(j.p as unknown as {scenery:ScenePlan}).scenery,a.glows);
    return {j,a};
  };
  try{
    const {j,a}=draw();
    expect(a.archives()).toBe(0);expect(a.glows).toEqual([]);
    for(const [x,deck,foot] of WATCH_SADDLE_POSTS){
      expect(j.p.map.get(x,deck)).toBe(T.ONEWAY);expect(j.p.map.get(x,foot)).toBe(T.SOLID);
      expect(a.rects.some(r=>r.x===(x+.5)*TILE-4&&r.y===deck*TILE+4&&r.y+r.h===foot*TILE)).toBe(true);
    }
    for(const x of WATCH_SADDLE_ROOF_POSTS){
      expect(j.p.map.get(x,20)).toBe(T.SOLID);expect(j.p.map.get(x,28)).toBe(T.SOLID);
      expect(a.rects.some(r=>r.x===(x+.5)*TILE-4&&r.y===21*TILE&&r.y+r.h===28*TILE)).toBe(true);
    }
    expect(j.p.map.get(28,14)).toBe(T.SOLID);expect(j.p.map.get(28,18)).toBe(T.EMPTY);
    expect(a.rects.some(r=>r.x===28.5*TILE-2&&r.y===15*TILE&&r.color==='#4e4751')).toBe(true);
    expect(draw(true).a.archives()).toBe(1);
    mode.atlas=true;expect(draw().a.archives()).toBe(1);mode.atlas=false;
    putRoom(old);expect(draw().a.archives()).toBe(1);
    mode.expedition=false;expect(draw().a.archives()).toBe(1);
  }finally{mode.expedition=true;mode.atlas=false;putRoom(r);}
});

function state(j:ReturnType<typeof fixture>){
  const a=paint();
  j.watch.render(a.c,j.p,j.watch.x,j.watch.y);
  const colors=(x:number,y:number)=>a.rects.find(r=>r.x===(x+.5)*TILE-5&&
    r.y===(y+1)*TILE-(x===L.watch[0]?37:29)+4)?.color;
  return {lower:colors(...L.watch),upper:colors(...L.lamp),
    ring:a.rects.some(r=>r.color==='#d8bd98')};
}

test.each([['ru',0],['tg',1],['en',2]] as const)('native %s opt-in only lights the lower arena; archived completion lights both, no reward replay',(lang,i)=>{
  const j=fixture({lang});
  expect(state(j)).toEqual({lower:'#64737e',upper:'#64737e',ring:false});
  expect(j.p.ents.filter(e=>e instanceof Wolf||e instanceof Eagle)).toHaveLength(0);
  j.tick(1,'up');j.tick(3);
  expect(j.p.ents.filter(e=>e instanceof Wolf&&!e.dead)).toHaveLength(2);
  expect(j.p.toast?.text).toBe(W.wolves[i]);
  expect(state(j)).toEqual({lower:'#b87753',upper:'#64737e',ring:false});
  expect(j.writes).toHaveLength(0);expect(j.s.flags[DONE]).toBeUndefined();
  const saved=deserialize(serialize(j.s));saved.flags[DONE]=1;saved.coins=37;
  const old=fixture({lang,save:saved});old.tick(1,'up');old.tick(3);
  expect(old.p.ents.filter(e=>e instanceof Wolf||e instanceof Eagle)).toHaveLength(0);
  expect(state(old)).toEqual({lower:'#83bead',upper:'#83bead',ring:false});
  expect(saved.coins).toBe(37);expect(old.writes).toHaveLength(0);
});

test('the new upper lantern remains banked through the ring stage; native Hook lights it and earns no payout yet',()=>{
  const j=fixture();
  j.s.routeGuidance='help';
  j.tick(1,'up');j.tick(3);
  // Entity hit fixtures for the color transition only; separate route tests exercise real combat inputs.
  for(const e of j.p.ents)if(e instanceof Wolf)e.onHit(j.p,50,1,'melee');
  j.tick(10); // Let native impact stop elapse before reading the next phase.
  expect(j.p.toast?.text).toBe(W.ringHelp[2]);
  const frames=Array.from({length:48},()=>{const c=state(j);j.tick(1);return c;});
  expect(frames.every(c=>c.upper==='#64737e')).toBe(true);
  expect(frames.some(c=>c.ring)).toBe(true);
  j.hero(26.5,25);j.tick(5);
  j.tick(1,'up','dash');j.tick(24,'up');
  expect(j.p.ents.filter(e=>e instanceof Eagle&&!e.dead)).toHaveLength(2);
  expect(state(j)).toEqual({lower:'#b87753',upper:'#b87753',ring:false});
  expect(j.writes).toHaveLength(0);expect(j.s.coins).toBe(0);
});

test('the basket has a believable grounded closed catch, but advertises release only after report and watch',()=>{
  const j=fixture({at:19.5});
  const labels=vi.spyOn(j.p,'label');
  expect(j.p.map.get(19,28)).toBe(T.SOLID);
  const view=()=>{
    labels.mockClear();
    const a=paint();j.basket.render(a.c,j.p,j.basket.x,j.basket.y);return a.rects;
  };
  expect(view().some(r=>r.color==='#70727a')).toBe(true);expect(labels).not.toHaveBeenCalled();
  j.s.flags[R.sent]=1;expect(view().some(r=>r.color==='#70727a')).toBe(true);expect(labels).not.toHaveBeenCalled();
  j.s.flags[DONE]=1;expect(view().some(r=>r.color==='#70727a')).toBe(true);expect(labels).toHaveBeenCalledTimes(1);
  j.tick(1,'up');j.tick(2);
  expect(j.s.flags[BAG]).toBe(1);expect(j.s.coins).toBe(0);
  expect(view().some(r=>r.color==='#938072')).toBe(true);expect(labels).not.toHaveBeenCalled();
});

test.each([['ru','Удерживай ↓, чтобы спуститься'],['tg','Барои фуромадан ↓-ро нигоҳ дор'],['en','Hold ↓ to drop']] as const)(
  'real %s Saddle hatch marker is dark while locked and keeps the one-thumb cue after release',(lang,caption)=>{
    const j=fixture({lang}),p=j.p;
    const mark=p.ents.find((e):e is ExitMark=>e instanceof ExitMark&&e.to==='p_turn')!;
    expect(mark).toBeDefined();expect(mark.dir).toBe(1);
    expect(p.player.onGround).toBe(true);expect(p.player.bottom/TILE).toBe(28);
    p.input.setDevice('touch');
    p.roomTime=EXIT_PATIENCE+1;
    const label=vi.spyOn(labels,'promptLabel'),light=vi.spyOn(p.lightLayer,'add');
    const advance=(mark:ExitMark)=>{for(let i=0;i<EXIT_LINGER+45;i++)mark.update(p);};
    const render=(mark:ExitMark)=>{
      label.mockClear();light.mockClear();
      const a=paint();mark.render(a.c,p,mark.x,mark.y);mark.lights(p);return a.rects;
    };
    try{
      for(const missing of [R.sent,DONE,BAG]){
        Object.assign(j.s.flags,{[R.sent]:1,[DONE]:1,[BAG]:1,[missing]:-1});
        advance(mark);
        expect(mark.exitShown).toBe(false);expect(render(mark)).toEqual([]);
        expect(label).not.toHaveBeenCalled();expect(light).not.toHaveBeenCalled();
      }
      j.s.flags[BAG]=1;
      advance(mark);expect(mark.exitShown).toBe(true);
      expect(render(mark).length).toBeGreaterThan(0);
      expect(label.mock.calls[0]?.[3]).toBe(caption);expect(light).toHaveBeenCalledTimes(1);
      // The delivery's negative historical proof cannot leave an already-faded arrow behind.
      j.s.flags[DONE]=-1;
      expect(render(mark)).toEqual([]);expect(label).not.toHaveBeenCalled();expect(light).not.toHaveBeenCalled();
      mark.update(p);expect(mark.exitShown).toBe(false);
      const sibling=new ExitMark(p,mark.cx,1,'unrelated',33*TILE);
      advance(sibling);expect(sibling.exitShown).toBe(true);render(sibling);
      expect(label.mock.calls[0]?.[3]).toBe('Держи ↓ — вниз');
    }finally{label.mockRestore();light.mockRestore();}
  });

test('real Play Turn scenery attaches exactly the three reciprocal Saddle roof bands, not old routes or props',()=>{
  const turn=getRoom('p_turn')!,saddle=getRoom('p_watch_saddle')!;
  const view=(rush=false)=>{
    const j=fixture({room:'p_turn',at:74.5,foot:5,rush}),a=paint();
    const plan=(j.p as unknown as {scenery:ScenePlan}).scenery;
    paintScenery(a.c,plan,a.glows);
    return {j,a,plan,bolts:a.rects.filter(r=>r.color==='#a89285')};
  };
  try{
    const active=view();
    expect(active.j.p.def).toBe(turn);
    expect(active.bolts).toHaveLength(3);
    for(const [x,f,socket,y] of TURN_SADDLE_KNEES){
      expect(active.j.p.map.get(x,f)).toBe(T.ONEWAY);
      expect(active.j.p.map.get(socket,y)).toBe(T.SOLID);
      expect(active.j.p.map.get(socket+(socket<x?1:-1),y)).toBe(T.EMPTY);
      const x0=(socket+(socket<x?1:0))*TILE+(socket<x?1:-3),y0=Math.round((y+.52)*TILE)-1;
      expect(active.bolts.some(r=>r.x===x0&&r.y===y0)).toBe(true);
    }
    expect(active.a.rects.some(r=>r.color==='#a89285'&&r.y>10*TILE)).toBe(false);
    putRoom(makeWatchSaddle(true,false));
    const sealed=view();
    expect(sealed.bolts).toEqual([]);
    expect(JSON.stringify(sealed.plan.items)).toBe(JSON.stringify(active.plan.items));
    expect(sealed.a.glows).toEqual(active.a.glows);
    putRoom(saddle);putRoom(makeTurnPlatform(true,true,true,false));
    expect(view().bolts).toEqual([]);
    putRoom(turn);
    expect(view(true).bolts).toEqual([]);
    mode.atlas=true;expect(view().bolts).toEqual([]);
    mode.atlas=false;mode.expedition=false;expect(view().bolts).toEqual([]);
  }finally{mode.atlas=false;mode.expedition=true;putRoom(turn);putRoom(saddle);}
});
