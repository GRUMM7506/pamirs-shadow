import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {deserialize,newSave,serialize} from '../src/game/save';
import {Play} from '../src/game/play';
import {mask} from './helpers';
import {SURVEY as Q,SURVEY_REWARD} from '../src/world/tugai-survey';
import {Gate} from '../src/game/entities/mech';
import {DialogModal} from '../src/ui/dialog';
import {checkRoomShape} from '../src/world/room';
import {makeSurveyLookout} from '../src/world/expedition-survey-lookout';
import {SURVEY_FORK_NORTH_GATE} from '../src/world/tugai-survey-fork-route';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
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
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});
function fixture(save=newSave(),room='t_survey_fork',px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE;
  const damage:Array<[number,number,number]>=[], hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,forced)=>{
    damage.push([x(),p.player.bottom/TILE,from/TILE]);
    hurt(n,from,forced);
  });
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp+' damage='+JSON.stringify(damage);
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,until,recorded,status};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=700){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function align(j:Walker,x:number){
  walk(j,x);j.tick(10);
}
function jump(j:Walker,to:number,floor:number){
  j.tick(2);
  const close=()=>Math.abs(j.x()-to)<.2;
  for(let i=0;i<55;i++){
    if(i>0&&j.p.player.onGround&&foot(j)===floor&&close()){j.tick(5);return;}
    const steer=close()?[]:j.x()<to?['right' as const]:['left' as const];
    const keys:Action[]=[...steer];
    if(i<24)keys.push('jump');
    j.tick(1,...keys);
  }
  expect([foot(j),Math.round(j.x())],j.status()).toEqual([floor,Math.round(to)]);
}


function drop(j:Walker,floor:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===floor,68);
}
function downLookout(j:Walker){
  align(j,26.5);
  for(const f of [48,51,54,57])drop(j,f);
  align(j,36.5);drop(j,60);
  align(j,44.5);drop(j,63);drop(j,66);
  expect([j.p.def.id,j.p.player.inWater,j.p.hp],j.status()).toEqual(['t_survey_lookout',false,5]);
}
function roofFork(j:Walker){
  for(const f of [5,8,11])drop(j,f);
}
test('native Lookout descent is reciprocal with real gate and no kit',()=>{
  const s=newSave();s.flags[Q.quest]=1;s.flags[Q.bridge]=1;s.flags[Q.reeds]=1;
  const j=fixture(s,'t_survey_lookout',11.5,44.375,false);j.tick(10);
  downLookout(j);
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id==='t_survey_fork',60);j.tick(24);
  expect([foot(j),j.p.hp],j.status()).toEqual([2,5]);
  roofFork(j);
  for(const f of [8,5,2])jump(j,14.5,f);
  j.tick(2);j.until(()=>j.p.def.id==='t_survey_lookout',60,'jump');j.tick(20);
  expect([foot(j),j.p.hp],j.status()).toEqual([66,5]);
  for(const f of [63,60])if(foot(j)>f)jump(j,44.5,f);
  align(j,37.5);jump(j,36.5,57);
  align(j,26.5);for(const f of [54,51,48,45])jump(j,26.5,f);
  expect([foot(j),j.p.hp,s.flags[Q.route]],j.status()).toEqual([45,5,undefined]);
},25000);

function inspect(j:Walker){j.tick(3);j.tick(1,'up');j.tick(3);}
function descendFork(j:Walker){
  align(j,8.5);inspect(j);
  expect(j.p.save.flags[Q.route]).toBeUndefined();
  walk(j,45.5);j.tick(10);
  for(const f of [14,17,20])drop(j,f);
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===23,60);
  align(j,43.5);inspect(j);
  expect(j.p.save.flags[Q.route]).toBeUndefined();
  align(j,47.5);j.until(()=>j.p.player.onGround&&foot(j)===26,60);
  for(const [x,f] of [[44.5,29],[44.5,32],[43.5,35],[42.5,38],[40,41]] as const){
    align(j,x);if(foot(j)<f)drop(j,f);
  }
  align(j,23.5);j.until(()=>foot(j)===44,50);
}
function climbFork(j:Walker){
  align(j,27.5);
  for(const [x,f] of [[30.5,41],[37.5,38],[40.5,35],[42.5,32],[44.5,29],[46.5,26],[45.2,23],[44.5,20],[44.5,17],[44.5,14],[44.5,11]] as const){
    if(f===38)align(j,35.5);jump(j,x,f);
  }
}

function advance(j:Walker){
  j.tick(12);j.tick(1,'confirm');j.tick(1);j.tick(1,'confirm');j.tick(2);
}

test('observations, three choices, actual west shortcut and full report are native and one-time',()=>{
  const s=newSave();s.flags[Q.quest]=1;s.coins=73;
  const j=fixture(s,'t_survey_lookout',114.5,44.375,false);j.tick(10);
  align(j,106.5);inspect(j);
  expect([s.flags[Q.bridge],s.flags[Q.reeds]]).toEqual([1,undefined]);
  align(j,96.5);
  for(const f of [42,39,36,33])jump(j,96.5,f);
  align(j,56.5);
  for(const f of [31,28,25])jump(j,56.5,f);
  inspect(j);
  expect([s.flags[Q.bridge],s.flags[Q.reeds],s.flags[Q.route]]).toEqual([1,1,undefined]);
  for(const f of [28,31,33])drop(j,f);
  align(j,23.5);
  for(const f of [36,39,42,45])drop(j,f);
  downLookout(j);j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id==='t_survey_fork',60);j.tick(24);
  expect([foot(j),j.p.hp],j.status()).toEqual([2,5]);
  roofFork(j);
  descendFork(j);
  j.tick(4,'jump');inspect(j);
  expect(s.flags[Q.route]).toBeUndefined();
  j.tick(55);
  expect(foot(j),j.status()).toBe(44);
  inspect(j);
  expect(s.flags[Q.route]).toBe(1);
  expect(s.coins).toBe(73);
  const writes=j.recorded.length;
  inspect(j);
  expect(j.recorded).toHaveLength(writes);
  climbFork(j);
  j.until(()=>j.p.def.id==='t_swamp',400,'left');j.tick(8);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  // Return on the very same opened seam, then take it west again.
  j.until(()=>j.p.def.id==='t_survey_fork',60,'right');j.tick(8);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  j.until(()=>j.p.def.id==='t_swamp',60,'left');j.tick(8);
  align(j,44.5);
  for(const f of [8,5,2])jump(j,44.5,f);
  j.tick(2);j.until(()=>j.p.def.id==='t_camp',60,'jump');j.tick(20);
  if(foot(j)>47)jump(j,45.5,47);
  align(j,45.5);
  expect(foot(j),j.status()).toBe(47);
  for(const [x,f] of [[49.5,45],[61.5,43],[64.5,40]] as const){
    if(f===43)align(j,56.5);
    jump(j,x,f);
  }
  for(const f of [37,34,31,28,25])jump(j,64.5,f);
  align(j,66.5);for(const f of [22,19,16,13])jump(j,66.5,f);
  align(j,60.5);jump(j,57.5,11);align(j,49.5);inspect(j);
  const report=j.p.modal;
  expect(report).toBeInstanceOf(DialogModal);
  if (!(report instanceof DialogModal)) throw Error('Missing Arzu report dialogue');
  expect(report.script).toHaveLength(3);
  advance(j);advance(j);
  expect([s.coins,s.flags[Q.quest]]).toEqual([73,1]);
  advance(j);
  expect([s.coins,s.flags[Q.quest],j.p.hp,s.abilities]).toEqual([73+SURVEY_REWARD,2,5,[]]);
  inspect(j);advance(j);
  expect(s.coins).toBe(73+SURVEY_REWARD);
  expect(j.recorded.some(data=>deserialize(data).flags[Q.route]===1)).toBe(true);
},35000);

test('each negative or missing observation blocks both grounded hatch faces; no stale west proof',()=>{
  for(const invalid of [Q.bridge,Q.reeds]){
    const s=newSave();s.flags[Q.quest]=1;s.flags[Q.bridge]=1;s.flags[Q.reeds]=1;s.flags[invalid]=-1;
    for(const [room,x,y,exit] of [['t_survey_lookout',44.5,65.375,'down'],['t_survey_fork',14.5,1.375,'up']] as const){
      const j=fixture(s,room,x,y,false);j.tick(10);
      if(exit==='up')j.tick(35,'jump');
      else {j.tick(1,'down','jump');j.tick(65);}
      expect(j.p.def.id,j.status()).toBe(room);
      const gate=j.p.ents.find(e=>e instanceof Gate&&e.flag===SURVEY_FORK_NORTH_GATE) as Gate;
      expect(gate.solid.active).toBe(true);
    }
  }
  for(const [here,x,dir] of [['t_swamp',116.5,'right'],['t_survey_fork',3.5,'left']] as const){
    const s=newSave();s.flags[Q.route]=-1;s.abilities=['dash'];s.flags[Q.bridge]=1;s.flags[Q.reeds]=1;
    const j=fixture(s,here,x,10.375,false);j.tick(10);j.tick(65,dir);j.tick(2);j.tick(1,dir,'dash');j.tick(40,dir);
    expect(j.p.def.id,j.status()).toBe(here);
    const gate=j.p.ents.find(e=>e instanceof Gate&&e.flag===Q.route) as Gate;
    expect(gate.solid.active).toBe(true);
  }
},25000);


test('historic west receipt keeps a safe recovery without adding quest notes or paying again',async()=>{
  const {tugaiCampCheckpoint}=await import('../src/world/survey-camp-seam');
  for(const valid of [false,true]){
    const s=newSave();
    s.room=s.saveId='t_survey_fork';
    s.flags[Q.route]=valid?1:-1;
    s.coins=91;
    const j=fixture(deserialize(serialize(s)));j.tick(12);
    expect(j.p.def.id,j.status()).toBe(valid?'t_survey_fork':tugaiCampCheckpoint(s));
    expect(j.p.save).toMatchObject({flags:s.flags,coins:91,abilities:[]});
    if(valid){
      expect(foot(j),j.status()).toBe(5);
      drop(j,8);drop(j,11);
      j.until(()=>j.p.def.id==='t_swamp',140,'left');
      expect([j.p.hp,j.p.save.flags[Q.quest],j.p.save.flags[Q.bridge],j.p.save.flags[Q.reeds]]).toEqual([5,undefined,undefined,undefined]);
    }
  }
},20000);

test('fork uses exactly the authored physical pairs and three legitimate field markers',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const get=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
  const fork=get('t_survey_fork'),lookout=get('t_survey_lookout'),swamp=get('t_swamp');
  expect([fork.x,fork.y,fork.footprint]).toEqual([18,9,['11','01','11']]);
  for(const opens of [previewOpenings(lookout,fork,1,4),previewOpenings(fork,lookout,0,-1)]){
    expect(opens).toHaveLength(3);expect(opens.every(o=>o.verticalTravel&&o.gates.join()===SURVEY_FORK_NORTH_GATE)).toBe(true);
  }
  for(const opens of [previewOpenings(swamp,fork,4,0),previewOpenings(fork,swamp,-1,0)]){
    expect(opens).toHaveLength(4);expect(opens.every(o=>!o.verticalTravel&&o.gates.join()===Q.route)).toBe(true);
  }
  expect(fork.ents?.filter(e=>e.type==='tugaiSurvey').map(e=>e.part)).toEqual(['ford','brush','bank']);
  expect(fork.ents?.filter(e=>!['gate','start','tugaiSurvey'].includes(e.type))).toEqual([]);
  expect(fork.rows[0]?.slice(13,17)).toBe('....');
  expect(fork.rows.slice(6,11).every(row=>row.startsWith('.'))).toBe(true);
  expect(fork.rows[12]?.[15]).toBe('~');
  expect(fork.rows[24]?.[43]).toBe('.');
  expect(fork.rows[44]?.[23]).toBe('#');
});

test('both observations without actual Arzu map do not turn a visit into a report',()=>{
  const s=newSave();s.flags[Q.bridge]=1;s.flags[Q.reeds]=1;s.flags[Q.quest]=-1;
  const j=fixture(s,'t_survey_fork',23.5,43.375,false);j.tick(10);inspect(j);
  expect([s.flags[Q.route],s.flags[Q.quest],s.coins]).toEqual([undefined,-1,0]);
  expect(j.recorded).toHaveLength(0);
});


test('Lookout descent treads stop at the real notch on the two affected levels',()=>{
  const lookout=makeSurveyLookout(true,true,true);
  expect(checkRoomShape(lookout)).toEqual([]);
  for(const floor of [45,48]){
    expect(lookout.rows[floor].slice(28,31)).toBe('=##');
  }
});
