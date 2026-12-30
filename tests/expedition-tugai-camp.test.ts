import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import type { Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import { TugaiSurvey } from '../src/game/entities/tugai-survey';
import type { Play } from '../src/game/play';
import { Player } from '../src/game/player';
import { newSave } from '../src/game/save';
import type { DialogModal } from '../src/ui/dialog';
import { makeTugaiCamp,TUGAI_CAMP_LAYOUT as a,TUGAI_CAMP_MASK } from '../src/world/expedition-tugai-camp';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { SURVEY as Q,SURVEY_REWARD } from '../src/world/tugai-survey';
import { mask,TestHost } from './helpers';

vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});
vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn(),voice:vi.fn()}}));
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));

function setup(lang:'ru'|'tg'|'en'='ru',legacy?:{done?:boolean;ready?:boolean}){
  const def=makeTugaiCamp(true),{map}=parseRoom(def),player=new Player(),save=newSave();
  save.abilities=[];save.coins=73;save.flags['q:hunt']=1;save.flags['qk:hunt']=8;
  if(legacy?.done)save.flags[Q.quest]=2;
  else if(legacy?.ready){
    save.flags[Q.quest]=1;save.flags[Q.bridge]=1;save.flags[Q.reeds]=1;save.flags[Q.route]=1;
  }
  const host=new TestHost(map),autosave=vi.fn(),toastMsg=vi.fn();
  const state={def,map,player,save,input:host.input,game:{settings:{lang}},modal:null as DialogModal|null,autosave,toastMsg};
  const ctx=state as unknown as Play,arzu=new TugaiSurvey(...a.arzu,'arzu');
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){
      host.input.feed(mask(...keys));
      if(state.modal){
        const m=state.modal;m.update(ctx);if(m.done)state.modal=null;
      }else {player.update(host);arzu.update(ctx);}
    }
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const floor=(value:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([value,true,false]);
  const walk=(to:number,tol=.21)=>{
    for(let i=0;i<48;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(70,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+x()+'/'+f());
  };
  const place=(px:number,y:number)=>{player.place(px*TILE-player.body.w/2,y*TILE-player.body.h);tick(5);};
  const finish=()=>{
    const n=state.modal?.script.length??0;
    for(let i=0;i<n;i++){tick(12);tick(1,'confirm');tick(1);tick(1,'confirm');tick(2);}
    expect(state.modal).toBeNull();
  };
  place(86.5,28);
  return {player,map,save,host,state,tick,x,f,floor,walk,place,finish,autosave,toastMsg};
}
type J=ReturnType<typeof setup>;

function climb(j:J){
  j.floor(28);j.walk(72.5);
  for(const [next,f] of [[69.5,25],[67.5,22],[65.5,19],[63.5,16],[61.5,13]]){
    j.tick(36,'jump');j.tick(13);j.floor(f);
    j.walk(next);j.floor(f);
  }
  j.tick(6,'jump');j.tick(29,'jump','left');j.tick(23);j.floor(11);
  j.walk(49.5);j.floor(11);
}

test('079 exact footprint and reversible physical cut option, future three sides remain stone',()=>{
  for(const linked of [false,true]){
    const r=makeTugaiCamp(linked),{map,ents}=parseRoom(r);
    expect([r.x,r.y,r.w,r.h,r.footprint]).toEqual([14,6,3,3,TUGAI_CAMP_MASK]);
    expect(checkRoomShape(r)).toEqual([]);
    const cuts=[];
    for(const b of boundaries(r))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)cuts.push([x,y,map.get(x,y)]);
    }
    expect(cuts).toEqual(linked?[23,24,25,26,27].map(y=>[89,y,T.EMPTY]):[]);
    expect(ents.filter(e=>e.type==='gate')).toEqual([]);
    expect(ents.find(e=>e.type==='save')).toMatchObject({x:a.samovar[0],y:a.samovar[1]});
    expect(ents.find(e=>e.type==='npc')).toMatchObject({id:'safar',x:a.safar[0],y:a.safar[1]});
    for(const [x,y] of [a.entry,a.samovar,a.safar,a.arzu]){
      expect(map.get(x,y)).toBe(T.EMPTY);expect(map.get(x,y+1)).toBe(T.SOLID);
    }
  }
});

test('ordinary jumps reach Arzu, the supported legacy samovar and a dry return to the same aperture',()=>{
  const j=setup();climb(j);
  expect(j.save.flags[Q.quest]).toBeUndefined();
  j.walk(24.5);j.floor(11);expect(j.host.events).not.toContain('hazard');
  j.walk(63.5);j.floor(13);
  for(const [x,f] of [[63.5,16],[67.4,19],[69.6,22],[72.2,25]]){
    j.walk(x);j.tick(2,'down','jump');j.tick(24);j.floor(f);
  }
  j.walk(86.5);j.floor(28);
  expect(j.save.flags[Q.quest]).toBeUndefined();
});

test('native Up is voluntary; no airborne start or interrupted gift; completion writes the same old quest once',()=>{
  const j=setup('en');climb(j);
  j.tick(6,'jump');j.tick(1,'up');
  expect(j.state.modal).toBeNull();
  j.tick(65);j.floor(11);
  j.tick(1,'up');j.tick(15);
  expect(j.state.modal?.script).toHaveLength(2);
  expect(j.state.modal?.script[0]?.text).toContain('Zuhra');
  j.tick(1,'confirm');j.tick(1);j.tick(1,'confirm');j.tick(6);
  expect(j.state.modal?.i).toBe(1);
  expect(j.save.flags[Q.quest]).toBeUndefined();expect(j.autosave).not.toHaveBeenCalled();
  // Discard transient dialog as a reload would. The browser integration must redo the actual Continue.
  j.state.modal=null;j.tick(2);
  expect(j.state.modal).toBeNull();
  expect(j.save.flags[Q.quest]).toBeUndefined();
  j.tick(1,'up');j.finish();
  expect(j.save.flags[Q.quest]).toBe(1);
  expect(j.save.flags[Q.route]).toBeUndefined();expect(j.save.flags[Q.bridge]).toBeUndefined();
  expect(j.save.flags[Q.reeds]).toBeUndefined();
  expect([j.save.flags['q:hunt'],j.save.flags['qk:hunt'],j.save.coins]).toEqual([1,8,73]);
  expect(j.autosave).toHaveBeenCalledOnce();
  j.tick(1,'up');expect(j.state.modal).toBeNull();
  expect(j.autosave).toHaveBeenCalledOnce();
});

test('old ready map still earns the original reward once; rereading an old completed map issues nothing',()=>{
  const ready=setup('ru',{ready:true});climb(ready);ready.tick(1,'up');ready.finish();
  expect(ready.save.flags[Q.quest]).toBe(2);
  expect(ready.save.coins).toBe(73+SURVEY_REWARD);
  expect(ready.autosave).toHaveBeenCalledOnce();
  ready.tick(1,'up');ready.finish();
  expect(ready.save.coins).toBe(73+SURVEY_REWARD);
  const done=setup('tg',{done:true});climb(done);done.tick(1,'up');done.finish();
  expect(done.save.flags[Q.quest]).toBe(2);
  expect(done.save.coins).toBe(73);expect(done.autosave).not.toHaveBeenCalled();
});


test('invalid old negative flags do not replace the voluntary map with a stale turn-in or active hint',()=>{
  const j=setup('ru');climb(j);
  j.save.flags[Q.quest]=-1;j.save.flags[Q.route]=-1;
  j.tick(1,'up');
  expect(j.state.modal?.script).toHaveLength(2);
  expect(j.state.modal?.script[0]?.text).toContain('Зухра');
  expect(j.autosave).not.toHaveBeenCalled();
  j.finish();
  expect(j.save.flags[Q.quest]).toBe(1);
  expect(j.save.coins).toBe(73);
});

test('d375 accepts post or map; d366 accepts only the positive map on the actual paired faces',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const { SURVEY_CAMP_RETURN,surveyCampPasses,surveyCampRule,tugaiCampCheckpoint }=await import('../src/world/survey-camp-seam');
  const { SURVEY_LOOKOUT_CAMP_GATE }=await import('../src/world/expedition-survey-lookout');
  const camp=EXPEDITION.find(r=>r.id==='t_camp')!,lookout=EXPEDITION.find(r=>r.id==='t_survey_lookout')!;
  expect(previewOpenings(lookout,camp,-1,2)).toHaveLength(4);
  expect(previewOpenings(camp,lookout,3,1)).toHaveLength(4);
  for(const e of previewOpenings(lookout,camp,-1,2))expect(e.gates).toEqual([SURVEY_LOOKOUT_CAMP_GATE]);
  for(const e of previewOpenings(camp,lookout,3,1))expect(e.gates).toEqual([SURVEY_CAMP_RETURN]);
  expect(surveyCampRule({...lookout,footprint:undefined},camp,'l',42)).toBeNull();
  expect(surveyCampRule(lookout,makeTugaiCamp(), 'l',42)).toBeNull();
  expect(surveyCampRule(camp,lookout,'r',22)).toBeNull();
  for(const [map,post,into,out] of [[0,0,false,false],[0,1,true,false],[-1,1,true,false],[1,0,true,true],[2,0,true,true]] as const){
    const flags:Record<string,number>={[Q.quest]:map,'design:post':post};
    const has=(key:string)=>(flags[key]??0)>0;
    expect(surveyCampPasses(SURVEY_LOOKOUT_CAMP_GATE,has)).toBe(into);
    expect(surveyCampPasses(SURVEY_CAMP_RETURN,has)).toBe(out);
  }
  expect(tugaiCampCheckpoint({flags:{[Q.quest]:1},abilities:[],bosses:[]})).toBe('t_camp');
  expect(tugaiCampCheckpoint({flags:{[Q.quest]:-1},abilities:[],bosses:[]})).not.toBe('t_camp');
});

test('small real geometry graph earns the map and both observations only after a postal approach',async()=>{
  const { makeSurveyLookout }=await import('../src/world/expedition-survey-lookout');
  const { validateWorld }=await import('../src/world/validator');
  const original=makeSurveyLookout(false,true),camp=makeTugaiCamp(true);
  // The real eastern postal route offers upstream saves. In this capped
  // fixture a save at the arrival pad stands in for that safety, not an edge.
  const lookout={...original,ents:[...original.ents!,{type:'save',x:114,y:44}]};
  // Source proof lives outside the two-room slice in production. A fixture
  // lever at the actual Lookout arrival pad enables the real room seam only.
  const source={...lookout,ents:[...lookout.ents!,{type:'lever',x:114,y:44,flag:'design:post'}]};
  const yes=validateWorld([source,camp],{start:lookout.id,final:camp.id});
  expect(yes.errors).toEqual([]);
  expect(yes.reachableRooms).toBe(2);
  expect(yes.order).toEqual([
    'flag:design:post (t_survey_lookout)',`flag:${Q.quest} (t_camp)`,
    `flag:${Q.bridge} (t_survey_lookout)`,`flag:${Q.reeds} (t_survey_lookout)`,
  ]);
  const no=validateWorld([lookout,camp],{start:lookout.id,final:camp.id});
  expect(no.reachableRooms).toBe(1);
  expect(no.order).toEqual([]);
  expect(no.errors).toContain('Комната недостижима: t_camp');
});
