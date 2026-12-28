import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Npc} from '../src/game/entities/npcs';
import {QuestItem} from '../src/game/entities/quest';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {LETTERS} from '../src/game/quests';
import {deserialize,newSave,serialize} from '../src/game/save';
import {EXPEDITION} from '../src/world/expedition';
import {buildAtlas} from '../src/world/atlas';
import {LAKE} from '../src/world/rooms/lake';
import {spawnExtra} from '../src/game/spawnextra';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

function walker(room:string,x:number,floor:number,s=newSave()){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,s,-1),stored:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>stored.push(serialize(s)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,{x:x*TILE-p.player.body.w/2,y:floor*TILE-p.player.body.h});
  function ticks(n:number,...actions:Action[]){for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}}
  const npc=(id:string)=>p.ents.filter((e):e is Npc=>e instanceof Npc&&e.id===id);
  const xAt=()=>p.player.cx/TILE,foot=()=>p.player.bottom/TILE;
  return {p,s,stored,ticks,npc,xAt,foot};
}

test('all eight original envelopes exactly once in the 292 exported rooms; no new secret or purse',()=>{
  expect(EXPEDITION).toHaveLength(292);
  for(const {to} of LETTERS){
    const found=EXPEDITION.flatMap(r=>(r.ents??[]).filter(e=>e.type==='qitem'&&e.id==='let_'+to));
    expect(found,to).toHaveLength(1);
  }
  const v=EXPEDITION.find(r=>r.id==='l_village')!;
  expect(v.ents?.find(e=>e.id==='let_sogdian')).toMatchObject({x:7,y:26,concealed:true});
  expect(v.ents?.find(e=>e.key==='coins:l_village:cellar')).toMatchObject({amount:40,x:4,y:26});
  expect((v.ents??[]).filter(e=>e.key==='secret:l_village:cellar')).toHaveLength(1);
});

test('Atlas retains its old entities; only Expedition receives the three new placements',()=>{
  const rooms=buildAtlas(EXPEDITION);
  expect(rooms.flatMap(r=>r.ents??[]).some(e=>e.expeditionLetterPlacement===true)).toBe(false);
  expect(rooms.find(r=>r.id==='l_village')!.ents?.some(e=>e.id==='kampir'||e.id==='let_sogdian')).toBe(false);
  expect(rooms.find(r=>r.id==='l_shore')!.ents?.some(e=>e.id==='rafik')).toBe(false);
});

test('Classic existing Bibi and Nanai letter stay usable; tagged Expedition placements are inert in Classic or Rush',()=>{
  const placements=EXPEDITION.flatMap(r=>r.ents??[]).filter(e=>e.expeditionLetterPlacement===true);
  const s=newSave(),p={save:s,def:{id:'l_village'},rush:null} as unknown as Play;
  try{
    mode.expedition=false;
    expect(placements.every(e=>spawnExtra(e,p)===null)).toBe(true);
    expect(spawnExtra(LAKE.flatMap(r=>r.ents??[]).find(e=>e.id==='kampir')!,p)).toBeInstanceOf(Npc);
    expect(spawnExtra(LAKE.flatMap(r=>r.ents??[]).find(e=>e.id==='let_sogdian')!,p)).toBeInstanceOf(QuestItem);
    mode.expedition=true;
    p.rush={} as NonNullable<Play['rush']>;
    expect(placements.every(e=>spawnExtra(e,p)===null)).toBe(true);
  }finally{mode.expedition=true;}
});

test('Bibi is on the real village deck and can be approached on foot before Nahang',()=>{
  const j=walker('l_village',59.5,11);j.ticks(3);
  expect(j.npc('kampir')).toHaveLength(1);
  j.ticks(17,'right');j.ticks(8);
  expect(j.npc('kampir')[0]!.near(j.p)).toBe(true);
  expect([j.foot(),j.p.player.inWater,j.p.hp]).toEqual([11,false,j.s.maxHp]);
  j.ticks(17,'left');j.ticks(8);
  expect(j.xAt()).toBeLessThan(61);
});

test('Hamid stays at the original camp until Nahang, then moves onto the dry pier',()=>{
  const a=walker('v_camp',19.5,30);a.ticks(3);
  expect(a.npc('baliqchi')).toHaveLength(1);
  const s=newSave();s.flags['boss:nahang']=1;
  const j=walker('l_pier',85.5,11,s);j.ticks(3);
  expect(j.npc('baliqchi')).toHaveLength(1);
  expect(j.npc('baliqchi')[0]!.cx/TILE).toBe(80.5);
  j.ticks(27,'left');j.ticks(8);
  expect(j.npc('baliqchi')[0]!.near(j.p)).toBe(true);
  expect([j.foot(),j.p.player.inWater,j.p.hp]).toEqual([11,false,s.maxHp]);
  j.ticks(27,'right');j.ticks(8);
  expect(j.xAt()).toBeGreaterThan(83);
  expect(walker('v_camp',19.5,30,s).npc('baliqchi')).toHaveLength(0);
});

test('Rafik is present once on the dry Shore before Nahang, and leaves afterward',()=>{
  const s=newSave();s.abilities=['dash','pogo'];s.flags['boss:dev']=1;
  const j=walker('l_shore',11.5,11,s);j.ticks(3);
  expect(j.npc('rafik')).toHaveLength(1);
  j.ticks(17,'left');j.ticks(8);
  expect(j.npc('rafik')[0]!.near(j.p)).toBe(true);
  expect([j.foot(),j.p.player.inWater,j.p.hp]).toEqual([11,false,s.maxHp]);
  j.ticks(17,'right');j.ticks(8);expect(j.xAt()).toBeGreaterThan(10);
  s.flags['boss:nahang']=1;
  expect(walker('l_shore',11.5,11,s).npc('rafik')).toHaveLength(0);
  expect(walker('k_entry',19.5,11,s).npc('rafik')).toHaveLength(1);
});

test('real jump into the existing village cellar collects the missing letter; Continue and historic receipt do not respawn it',()=>{
  const j=walker('l_village',4.5,11);j.ticks(3);
  expect(j.p.ents.filter(e=>e instanceof QuestItem&&e.id==='let_sogdian')).toHaveLength(1);
  const balance=j.s.coins;
  const move=(to:number)=>{
    for(let i=0;i<10;i++){
      const d=to-j.xAt();if(Math.abs(d)<.42)return;
      j.ticks(Math.max(1,Math.round(Math.abs(d)*6)),d>0?'right':'left');j.ticks(7);
    }
    throw Error('could not reach '+to+' from '+j.xAt()+', floor '+j.foot());
  };
  // Starting beside the actual samovar, descend the old one-way steps.
  move(12.5);j.ticks(2,'down','jump');j.ticks(25);
  expect(j.foot()).toBe(14);
  for(const [to,f] of [[17.5,17],[12.5,20],[17.5,23],[12.5,26],[17.5,29]]){
    move(to!);j.ticks(25);
    expect(j.foot(),'descent to '+to+' from '+j.xAt()).toBe(f);
  }
  j.ticks(100,'left','jump');j.ticks(8);
  expect(j.s.flags['qi:let_sogdian']).toBe(1);
  expect(j.s.coins).toBe(balance+40);
  expect(j.s.collected).toContain('secret:l_village:cellar');
  move(11.5);j.ticks(30);
  // Falling out of the pocket lands on the bottom stair, never a pit.
  expect(j.foot(),'bottom tread').toBe(32);
  for(const [to,f] of [[17.5,29],[12.5,26],[17.5,23],[12.5,20],[17.5,17],[12.5,14],[15.5,11]]){
    const d=to!-j.xAt();
    j.ticks(7,'jump');j.ticks(Math.round(Math.abs(d)*6),d>0?'right':'left','jump');j.ticks(36);
    expect(j.foot(),'jump to '+to+' from '+j.xAt()).toBe(f);
  }
  expect(j.p.hp).toBe(j.s.maxHp);
  const saved=deserialize(j.stored.at(-1)!);
  expect(walker('l_village',17,29,saved).p.ents.filter(e=>e instanceof QuestItem&&e.id==='let_sogdian')).toHaveLength(0);
  const old=newSave();old.flags['talk:q_let_sogdian']=1;
  expect(walker('l_village',17,29,old).p.ents.filter(e=>e instanceof QuestItem&&e.id==='let_sogdian')).toHaveLength(0);
});
