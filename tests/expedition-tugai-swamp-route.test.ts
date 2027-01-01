import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {deserialize,newSave,serialize} from '../src/game/save';
import {Play} from '../src/game/play';
import {mask} from './helpers';
import {TUGAI_SWAMP_HEART} from '../src/world/tugai-swamp-route';
import {Fish} from '../src/game/entities/enemies';
import {Upgrade} from '../src/game/entities/items';
import {T} from '../src/engine/tilemap';
import {parseRoom} from '../src/world/room';
import {SURVEY as Q} from '../src/world/tugai-survey';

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
function fixture(save=newSave(),room='t_swamp',px=6.5,py=10.375,checkpoint=true){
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

function walk(j:Walker,target:number,n=400){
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
test('ordinary camp climb and return via actual native aperture',()=>{
  const j=fixture(newSave(),'t_camp',24.5,10.375,false);j.tick(10);
  align(j,66.5);
  expect(foot(j),j.status()).toBe(13);
  for(const f of [16,19,22,25,28,31,34,37,40])if(foot(j)<f)drop(j,f);
  walk(j,61.5);j.tick(18);expect(foot(j),j.status()).toBe(43);
  walk(j,53.5);j.tick(18);expect(foot(j),j.status()).toBe(45);
  align(j,45.5);expect(foot(j),j.status()).toBe(47);
  if(foot(j)===47)drop(j,49);
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id==='t_swamp',60);j.tick(24);
  expect([foot(j),j.p.hp],j.status()).toEqual([2,5]);
  j.tick(2);j.until(()=>j.p.def.id==='t_camp',60,'jump');j.tick(20);
  expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual(['t_camp',47,5]);
  for(const [x,f] of [[45.5,47],[49.5,45],[61.5,43],[64.5,40]] as const){
    if(foot(j)>f){if(f===43)align(j,56.5);jump(j,x,f);}
  }
  for(const f of [37,34,31,28,25])jump(j,64.5,f);
  align(j,66.5);
  for(const f of [22,19,16,13])jump(j,66.5,f);
  align(j,60.5);jump(j,57.5,11);
  expect([foot(j),j.p.hp,j.p.save.abilities],j.status()).toEqual([11,5,[]]);
},20000);

test('native Grove canopy to dry Swamp, wade both ways from the bridge',()=>{
  for(const dir of ['left','right'] as const){
    const j=fixture(newSave(),'t_poplars',74.5,1.375,false);j.tick(10);
    drop(j,5);drop(j,8);
    walk(j,86.5);j.tick(10);
    expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
    j.until(()=>j.p.def.id==='t_swamp',300,'right');j.tick(8);
    expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
    align(j,dir==='left'?32.5:35.5);
    drop(j,14);expect(j.p.player.inWater).toBe(true);
    jump(j,dir==='left'?29.5:38.5,11);
    expect([j.p.player.inWater,j.p.player.air,j.p.hp],j.status()).toEqual([false,600,5]);
    j.until(()=>j.p.def.id==='t_poplars',300,'left');j.tick(12);
    expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  }
},25000);

function lower(j:Walker){
  align(j,107.5);
  for(const f of [14,17,20,23,26,29])drop(j,f);
}
test('native dry descent keeps the old heart hidden until deliberate entry, then walks out',()=>{
  const j=fixture(newSave(),'t_swamp',96.5,10.375,false);j.tick(10);
  const item=j.p.ents.find(e=>e instanceof Upgrade)!;
  const glow=vi.spyOn(j.p.lightLayer,'add');
  item.lights(j.p);item.onTouch(j.p);
  expect(glow).not.toHaveBeenCalled();
  expect(j.p.save.collected).toEqual([]);
  expect(j.p.save.heartShards).toBe(0);
  lower(j);
  for(const [x,f] of [[111.5,34],[110.5,37],[109.75,40],[104.5,43],[98.5,46]] as const){
    align(j,x);if(foot(j)<f)drop(j,f);
  }
  walk(j,76.5);j.tick(15);expect(j.p.save.collected,j.status()).toContain(TUGAI_SWAMP_HEART);
  align(j,94.5);
  for(const [x,f] of [[98.5,46],[103.5,43],[107.5,40],[110.5,37],[110.5,34],[108.5,31],[108.5,29]] as const)if(foot(j)>f)jump(j,x,f);
  expect([foot(j),j.p.hp],j.status()).toEqual([29,5]);
  const recovered=fixture(deserialize(serialize(j.p.save)),'t_swamp',76.5,46.375,false);
  recovered.tick(20);
  expect(recovered.p.ents.some(e=>e instanceof Upgrade)).toBe(false);
  expect(recovered.p.save.collected).toEqual([TUGAI_SWAMP_HEART]);
  expect(recovered.p.save.heartShards).toBe(1);
},25000);

test('native Fish never warns on dry treads, commits only after a wet player and has safe dry air surfaces',()=>{
  for(const dir of ['left','right'] as const){
    const s=newSave();s.abilities=['swim'];
    const j=fixture(s,'t_swamp',96.5,10.375,false);j.tick(10);
    lower(j);
    const fish=j.p.ents.find(e=>e instanceof Fish)!;
    j.tick(90);
    expect([fish.state,fish.windup,j.p.player.inWater],j.status()).toEqual([0,0,false]);
    // Dry clifftop descends into the open end above the native water.
    if(dir==='left'){
      walk(j,104.25);j.tick(4);
    }else{
      align(j,106.5);j.tick(2);j.tick(1,'down','jump');
    }
    j.until(()=>j.p.player.inWater,32);
    j.until(()=>fish.windup>0,55,...(dir==='left'?['left' as const]:[]));
    expect([fish.state,fish.windup],j.status()).toEqual([1,22]);
    j.p.player.air=130;
    if(dir==='left'){
      j.until(()=>j.x()<94.3,120,'left','up');
      j.until(()=>!j.p.player.inWater&&j.p.player.onGround,70,'left','jump');
    }else{
      j.until(()=>j.x()>106.8,120,'right','up');
      j.until(()=>!j.p.player.inWater&&j.p.player.onGround,70,'right','jump');
    }
    expect(fish.dead).toBe(false);
    expect(j.p.player.air,j.status()).toBeGreaterThan(40);
    expect(j.p.hp,j.status()).toBe(5);
  }
},25000);

test('Whisper uses the actual strict discovery hatch; survey and malformed flags cannot open it',async()=>{
  const { makeTugaiSwamp }=await import('../src/world/expedition-tugai-swamp');
  const { TUGAI_WHISPER_EXIT_GATE }=await import('../src/world/whisper-route');
  const old=parseRoom(makeTugaiSwamp(true,true,true)).map;
  for(let x=13;x<=16;x++)expect(old.get(x,0)).toBe(T.SOLID);
  for(const raw of [undefined,0,-1,2,'1',true,1] as const){
    const s=newSave();s.abilities=[];
    Object.assign(s.flags,{[Q.quest]:2,[Q.route]:1,[Q.bridge]:1,[Q.reeds]:1});
    if(raw!==undefined)Object.assign(s.flags,{[TUGAI_WHISPER_EXIT_GATE]:raw});
    const w=fixture(s,'t_swamp',14.5,10.375,false);w.tick(6);
    for(const f of [8,6,3])jump(w,14.5,f);
    if(raw===1){
      w.until(()=>w.p.def.id==='t_whisper',65,'jump');w.until(()=>w.p.player.onGround&&foot(w)===32,85);
      w.tick(2);w.tick(1,'down','jump');w.until(()=>w.p.def.id==='t_swamp',80);w.until(()=>w.p.player.onGround&&foot(w)===3,90);
    }else{
      w.tick(30,'jump');w.until(()=>w.p.player.onGround&&foot(w)===3,90);
      expect(w.p.def.id,w.status()).toBe('t_swamp');
    }
    for(const f of [6,8,11])drop(w,f);
    expect(w.p.def.id,w.status()).toBe('t_swamp');expect(w.p.hp).toBe(5);
    expect(w.p.save.flags[Q.route]).toBe(1);
    expect(w.p.save.flags[TUGAI_WHISPER_EXIT_GATE]).toBe(raw);
    expect(w.p.save.collected).toEqual([]);
  }
});

test('historic heart receipts and survey proof survive Continue without fabricated progress',async()=>{
  const {tugaiCampCheckpoint}=await import('../src/world/survey-camp-seam');
  for(const valid of [false,true]){
    const s=newSave();s.room=s.saveId='t_swamp';s.coins=77;s.heartShards=1;
    s.collected=[TUGAI_SWAMP_HEART];
    if(valid)s.flags[Q.quest]=1;
    else s.flags[Q.quest]=-1;
    const j=fixture(deserialize(serialize(s)),'t_swamp');j.tick(12);
    expect(j.p.def.id,j.status()).toBe(valid?'t_swamp':tugaiCampCheckpoint(s));
    if(valid)expect([foot(j),j.p.hp],j.status()).toEqual([5,5]);
    expect(j.p.save).toMatchObject({coins:77,flags:s.flags,abilities:[],heartShards:1,collected:[TUGAI_SWAMP_HEART]});
    expect(j.p.save.flags[Q.route]).toBeUndefined();
  }
});

test('exact published Swamp preserves both bank stitches and no quest-creating actor',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,checkRoomShape}=await import('../src/world/room');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const get=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
  const swamp=get('t_swamp'),camp=get('t_camp'),grove=get('t_poplars');
  expect([swamp.x,swamp.y,swamp.footprint]).toEqual([14,9,['1111','0001','0011']]);
  expect(checkRoomShape(swamp)).toEqual([]);
  const {TUGAI_WHISPER_EXIT_GATE}=await import('../src/world/whisper-route');
  const {whisperLinked}=await import('../src/story/expedition-whisper-route');
  const {makeTugaiSwamp}=await import('../src/world/expedition-tugai-swamp');
  const historical=makeTugaiSwamp(true,true,true),whisper=get('t_whisper');
  const {map,ents}=parseRoom(swamp);
  for(const b of boundaries(swamp))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),x+','+y).toBe(((x===0||x===119)&&y>=6&&y<=10)||(y===0&&(x>=43&&x<=46||x>=13&&x<=16))?T.EMPTY:T.SOLID);
  }
  expect(ents.filter(e=>e.type==='heart')).toMatchObject([{x:76,y:46,key:TUGAI_SWAMP_HEART,concealed:true}]);
  expect(ents.filter(e=>e.type==='tugaiSurvey')).toMatchObject([{x:99,y:10,part:'trail'}]);
  expect(ents.filter(e=>e.type==='enemy')).toMatchObject([{kind:'fish',x:98,y:32}]);
  expect(ents.filter(e=>e.type==='gate')).toMatchObject([{x:13,y:0,w:4,h:1,flag:TUGAI_WHISPER_EXIT_GATE},{x:119,y:6,h:5,flag:Q.route}]);
  expect(ents.some(e=>['secret','save'].includes(e.type))).toBe(false);
  expect(whisper.secret).toBe(true);
  expect(whisperLinked(whisper,swamp,'swamp')).toBe(true);
  expect(whisperLinked(whisper,historical,'swamp')).toBe(false);
  expect(swamp.ents?.filter(e=>e.flag!==TUGAI_WHISPER_EXIT_GATE)).toEqual(historical.ents);
  for(let y=0;y<swamp.rows.length;y++)for(let x=0;x<swamp.rows[y]!.length;x++)if(swamp.rows[y]![x]!==historical.rows[y]![x])expect(x>=13&&x<=16&&y<=8).toBe(true);
  for(let x=13;x<=16;x++)expect([map.get(x,0),map.get(x,1),map.get(x,3),map.get(x,6),map.get(x,8)]).toEqual([T.EMPTY,T.EMPTY,T.ONEWAY,T.ONEWAY,T.ONEWAY]);
  expect(previewOpenings(swamp,whisper,0,-1)).toEqual([]);
  const reverse=previewOpenings(whisper,swamp,0,2);
  expect(reverse.map(o=>[o.x,o.y,o.w,o.h])).toEqual([13,14,15].map(x=>[x,33,2,2]));
  expect(reverse.every(o=>o.verticalTravel&&o.gates.join('|')===TUGAI_WHISPER_EXIT_GATE)).toBe(true);
  for(const openings of [previewOpenings(camp,swamp,1,3),previewOpenings(swamp,camp,1,-1)]){
    expect(openings).toHaveLength(3);
    expect(openings.every(edge=>edge.verticalTravel&&edge.gates.length===0)).toBe(true);
  }
  for(const openings of [previewOpenings(grove,swamp,4,0),previewOpenings(swamp,grove,-1,0)]){
    expect(openings).toHaveLength(4);
    expect(openings.every(edge=>!edge.verticalTravel&&edge.gates.length===0)).toBe(true);
  }
});

test('leaving the dry path without Swim does not trap a dying courier or duplicate rewards',()=>{
  const s=newSave();
  s.room=s.saveId='t_camp';
  s.flags[Q.quest]=1;
  const j=fixture(s,'t_swamp',96.5,10.375,false);j.tick(10);
  lower(j);
  // Wounded fixture at the actual earned fall line, not a death or warp injection.
  j.p.hp=1;
  walk(j,104.25);j.tick(4);
  j.until(()=>j.p.player.inWater,40);
  j.until(()=>j.p.def.id==='t_camp'&&j.p.hp===5,240);
  j.tick(20);
  expect([foot(j),j.p.player.inWater,j.p.hp],j.status()).toEqual([11,false,5]);
  expect(j.p.save.flags[Q.route]).toBeUndefined();
  expect(j.p.save.heartShards).toBe(0);
  expect(j.p.save.abilities).toEqual([]);
});
