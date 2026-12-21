import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Npc,pickTalk} from '../src/game/entities/npcs';
import {Observatory} from '../src/game/entities/observatory';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {questsForJournal} from '../src/game/quests';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {BEACON_STAIR_KNEES,WATCH_BEACON_KNEES} from '../src/gfx/expedition-observatory-beacon';
import {paintScenery,type SceneGlow,type ScenePlan} from '../src/gfx/scenery';
import {STAR_BEACON_COPY,STAR_BEACON_END,STAR_BEACON_OFFER} from '../src/story/expedition-observatory-beacon';
import {STAR_SHUTTER_JOURNAL} from '../src/story/expedition-observatory-shutter';
import {DialogModal} from '../src/ui/dialog';
import {setLang} from '../src/ui/i18n';
import {OBSERVATORY as O} from '../src/world/observatory';
import {makeObservatoryBeacon} from '../src/world/expedition-observatory-beacon';
import {makeWatchRear} from '../src/world/expedition-watch-rear';
import {OBSERVATORY_LAYOUT} from '../src/world/expedition-observatory';
import {OBSERVATORY_BEACON_LAYOUT as L} from '../src/world/observatory-beacon-route';
import {PAMIR} from '../src/world/rooms/pamir';
import {getRoom,putRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly w:number,readonly h:number){this.data=new Uint8ClampedArray(w*h*4);}
  };
});

function veteran(){
  const save=newSave();save.bosses=['dark','leopard'];save.coins=19;save.collected=['traditional-letter'];
  save.abilities.push('double','hook','light','wall');
  Object.assign(save.flags,{p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1});
  return save;
}
function live(room:string,px:number,py:number,lang:Lang='en',save=veteran(),rush=false){
  const input=new Input();
  const g={input,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(g,save,-1),writes:string[]=[];
  if(rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>writes.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h});
  const ticks=(n:number,...keys:Action[])=>{
    for(let f=0;f<n;f++){input.feed(mask(...keys));p.update();}
  };
  const step=()=>{ticks(12);ticks(1,'confirm');ticks(1);ticks(1,'confirm');ticks(1);};
  const open=async()=>{
    ticks(4);ticks(1,'up');
    await vi.waitFor(()=>expect(p.modal).toBeInstanceOf(DialogModal));
    return (p.modal as DialogModal).script.map(l=>l.text);
  };
  return {p,save,ticks,step,open,writes};
}

function paint(){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  let archives=0,beams=0;
  const c={fillStyle:'',strokeStyle:'',lineWidth:1,beginPath(){},moveTo(){},lineTo(){},closePath(){},
    fill(){},stroke(){},save(){},restore(){},drawImage(){archives++;},
    createLinearGradient(){beams++;return {addColorStop(){}};},
    fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});}};
  return {c:c as unknown as CanvasRenderingContext2D,rects,glows,archives:()=>archives,beams:()=>beams};
}

test('real loaded Beacon chooses its mounted scene, every support meets stone, archive excluded only in live Expedition',()=>{
  const r=getRoom('p_star_beacon')!,old=PAMIR.find(d=>d.id===r.id)!;
  const scene=(rush=false)=>{
    const j=live(r.id,24.5,11,'en',veteran(),rush),a=paint();
    paintScenery(a.c,(j.p as unknown as {scenery:ScenePlan}).scenery,a.glows);
    return {j,a};
  };
  try{
    const {j,a}=scene();
    expect(j.p.def).toBe(r);expect(a.archives()).toBe(0);expect(a.glows).toEqual([]);
    for(const [x,f,sock,rock] of BEACON_STAIR_KNEES){
      expect(j.p.map.get(x,f),`tread ${x}/${f}`).toBe(T.ONEWAY);
      expect(j.p.map.get(sock,rock),`socket ${sock}/${rock}`).toBe(T.SOLID);
      const xx=Math.round((sock+(sock<x?.85:.1))*TILE)-2,yy=Math.round((rock+.35)*TILE)-2;
      expect(a.rects.some(r=>r.x===xx&&r.y===yy&&r.color==='#94796f')).toBe(true);
    }
    expect(scene(true).a.archives()).toBe(1);
    mode.atlas=true;expect(scene().a.archives()).toBe(1);mode.atlas=false;
    putRoom(old);expect(scene().a.archives()).toBe(1);
    mode.expedition=false;expect(scene().a.archives()).toBe(1);
  }finally{mode.atlas=false;mode.expedition=true;putRoom(r);}
});

test('real lens shows partial heat, exactly two visible reply pulses and durable fire without repeating after reload',()=>{
  const s=veteran();s.flags[O.quest]=1;s.flags[O.shutter]=1;
  const j=live('p_star_beacon',24.5,11,'en',s);
  const lens=(p:Play)=>p.ents.find((e):e is Observatory=>e instanceof Observatory&&e.part==='beacon')!;
  const draw=(p:Play)=>{
    const a=paint(),l=lens(p);
    expect([l.x/TILE,l.y/TILE]).toEqual(L.lens);
    l.render(a.c,p,l.x,l.y);
    return {
      flash:a.rects.some(r=>r.color==='#fff0bf'&&r.x===36.5*TILE&&r.y>8*TILE&&r.y<10*TILE),
      warm:a.rects.some(r=>r.color==='#ffc678'),
      core:a.rects.some(r=>r.color==='#fffdf1'), beam:a.beams()>0,
    };
  };
  j.ticks(5);expect(j.p.player.onGround).toBe(true);
  expect(draw(j.p)).toEqual({flash:false,warm:false,core:false,beam:false});
  j.ticks(29,'light');
  expect(draw(j.p)).toEqual({flash:false,warm:true,core:false,beam:false});
  expect(s.flags[O.beacon]).toBeUndefined();
  j.ticks(1);expect(draw(j.p).warm).toBe(false);
  j.ticks(30,'light');expect(s.flags[O.beacon]).toBe(1);expect(s.coins).toBe(19);
  expect(j.writes).toHaveLength(1);
  const flashFrames:number[]=[];
  for(let f=0;f<68;f++){
    const b=draw(j.p);
    expect(b.core&&b.beam).toBe(true);
    if(b.flash)flashFrames.push(f);
    j.ticks(1);
  }
  expect(flashFrames).toEqual([...Array.from({length:11},(_,k)=>18+k),...Array.from({length:11},(_,k)=>46+k)]);
  const old=live('p_star_beacon',24.5,11,'en',deserialize(j.writes[0]!));
  old.ticks(48);expect(draw(old.p)).toEqual({flash:false,warm:false,core:true,beam:true});
  expect(old.writes).toHaveLength(0);
});

test.each([['ru',0],['tg',1],['en',2]] as const)('Farhod’s real %s opening and ending only record on the final native line',async(lang,i)=>{
  const at=()=>[OBSERVATORY_LAYOUT.dome[0]+.5,OBSERVATORY_LAYOUT.dome[1]+1] as const;
  const s=veteran(),begin=live('p_star',...at(),lang,s);
  expect(await begin.open()).toEqual(STAR_BEACON_OFFER[lang]);
  begin.step();begin.step();
  expect(s.flags[O.quest]).toBeUndefined();
  begin.step();expect(s.flags[O.quest]).toBe(1);
  expect(s.flags['talk:q_observatory_start']).toBe(1);
  expect(s.coins).toBe(19);
  s.flags[O.shutter]=1;s.flags[O.beacon]=-1;
  expect(pickTalk(begin.p,'astronom').key).not.toBe('talk:q_observatory_done');
  s.flags[O.beacon]=3; // valid old signal, independently from new ignition.
  const stop=live('p_star',...at(),lang,s);
  expect(await stop.open()).toEqual(STAR_BEACON_END[lang]);
  stop.step();stop.step();
  expect(s.flags['talk:q_observatory_done']).toBeUndefined();
  expect(s.flags[O.quest]).toBe(1);expect(s.coins).toBe(19);
  const old=deserialize(serialize(s));
  old.flags['talk:q_observatory_done']=1; // old opening-only receipt remains replayable.
  const pay=live('p_star',...at(),lang,old);
  expect(await pay.open()).toEqual(STAR_BEACON_END[lang]);
  pay.step();pay.step();expect(old.coins).toBe(19);
  pay.step();expect(old.coins).toBe(79);expect(old.flags[O.quest]).toBe(2);
  expect(old.flags['talk:q_observatory_done']).toBe(1);
  expect(old.flags[O.beacon]).toBe(3);expect(old.collected).toEqual(['traditional-letter']);
  expect(pay.writes).toHaveLength(1);
  const replay=live('p_star',...at(),lang,deserialize(pay.writes[0]!));
  expect(pickTalk(replay.p,'astronom').key).not.toBe('talk:q_observatory_done');
  expect(replay.save.coins).toBe(79);
  setLang(lang);
  try{
    const q=questsForJournal().find(q=>q.id==='observatory')!,journal=veteran();
    journal.flags[O.quest]=1;journal.flags[O.shutter]=1;
    journal.routeGuidance='explore';expect(q.hint(journal)).toBe(STAR_BEACON_COPY.journalDark[i]);
    journal.routeGuidance='hints';expect(q.hint(journal)).toBe(STAR_BEACON_COPY.journalDark[i]);
    journal.routeGuidance='help';expect(q.hint(journal)).toBe(STAR_BEACON_COPY.journalHelp[i]);
    journal.flags[O.beacon]=1;expect(q.hint(journal)).toBe(STAR_SHUTTER_JOURNAL.beacon[i]);
    expect(q.done(replay.save)).toBe(true);
  }finally{setLang('ru');}
});

test('the new Watch Rear marker needs a genuine positive stored signal, not a malformed flag',()=>{
  const s=veteran(),j=live('p_back',34.5,113,'en',s);
  const marker=j.p.ents.find((e):e is Observatory=>e instanceof Observatory&&e.part==='marker'&&e.x===36*TILE&&e.y===112*TILE)!;
  expect(marker).toBeDefined();
  const light=vi.spyOn(j.p.lightLayer,'add');
  for(const raw of [-1,0,1]){
    s.flags[O.beacon]=raw;light.mockClear();marker.lights(j.p);
    expect(light).toHaveBeenCalledTimes(raw>0?1:0);
  }
  expect(s.flags[O.quest]).toBeUndefined();
  expect(j.p.ents.filter(e=>e instanceof Npc&&e.id==='astronom')).toHaveLength(0);
});

test('real Play mounts only the two new Watch Rear treads, only with an actual paired Beacon mouth',()=>{
  const bay=getRoom('p_back')!,opposite=getRoom('p_star_beacon')!;
  const scene=()=>{
    const j=live('p_back',34.5,113),a=paint();
    const plan=(j.p as unknown as {scenery:ScenePlan}).scenery;
    paintScenery(a.c,plan,a.glows);
    const joints=a.rects.filter(r=>r.color==='#aa8e82');
    return {j,a,plan,joints};
  };
  try{
    const valid=scene();
    expect(valid.j.p.def).toBe(bay);
    expect(valid.joints).toHaveLength(2);
    for(const [x,deck,socket,rock] of WATCH_BEACON_KNEES){
      expect(valid.j.p.map.get(x,deck)).toBe(T.ONEWAY);
      expect(valid.j.p.map.get(socket,rock)).toBe(T.SOLID);
      expect(valid.j.p.map.get(socket+1,rock)).toBe(T.EMPTY);
      const px=(socket+1)*TILE+1,py=Math.round((rock+.58)*TILE)-1;
      expect(valid.joints.some(r=>r.x===px&&r.y===py)).toBe(true);
    }
    putRoom(makeObservatoryBeacon(true,false));
    const absent=scene();
    expect(absent.joints).toEqual([]);
    expect(JSON.stringify(absent.plan.items)).toBe(JSON.stringify(valid.plan.items));
    expect(absent.a.glows).toEqual(valid.a.glows);
    putRoom(opposite);
    putRoom(makeWatchRear(true,true,false));
    expect(scene().joints).toEqual([]);
    putRoom(bay);
    mode.atlas=true;expect(scene().joints).toEqual([]);
    mode.atlas=false;mode.expedition=false;expect(scene().joints).toEqual([]);
  }finally{mode.expedition=true;mode.atlas=false;putRoom(bay);putRoom(opposite);}
});
