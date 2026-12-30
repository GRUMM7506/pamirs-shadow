import { expect,test,vi } from 'vitest';
import { sound } from '../src/audio/sound';
import { MOVE,TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { FlumeDrive,FlumeLowerShaft } from '../src/game/entities/flume-drive';
import { ExitMark,Gate } from '../src/game/entities/mech';
import { deserialize,newSave,serialize } from '../src/game/save';
import { flumeDriveKnown, FLUME_WORDS } from '../src/story/expedition-flume';
import { flumeLinked,flumeAllows,type FlumeBranch } from '../src/story/expedition-flume-pairs';
import type { Ability } from '../src/game/player';
import { CLOUD_WHEEL_ROOM } from '../src/world/expedition-cloud-wheel';
import { FLUME_LAYOUT,FLUME_ROOM,FLUME_DRIVE_FLAG,FLUME_WHEEL_GATE,FLUME_STORE_GATE,FLUME_SLUICE_GATE,FLUME_SHORE_GATE } from '../src/world/flume-route';
import { getRoom } from '../src/world/world';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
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

const wheel=CLOUD_WHEEL_ROOM,flume=FLUME_ROOM,store='v_mill_store',sluice='v_mill_sluice',shore='l_shore';
function fixture(save=newSave(),room=wheel,x0=34.5,f0=11) {
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),records:string[]=[],initialDrive=flumeDriveKnown(save.flags);
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>records.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const at=(id:string,x:number,floor:number)=>p.loadRoom(id,{x:x*TILE-MOVE.hitboxW/2,y:floor*TILE-MOVE.hitboxH});
  at(room,x0,f0);
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>[p.def.id,x(),feet(),p.hp,p.player.state,p.player.onGround].join(' / ');
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}
  };
  const until=(done:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!done();i++)tick(1,...keys);
    expect(done(),status()).toBe(true);
  };
  const walk=(target:number)=>{
    const right=x()<target;
    until(()=>right?x()>=target:x()<=target,320,right?'right':'left');tick(10);
  };
  const gate=(flag:string)=>{
    const ents=p.ents.filter(e=>e instanceof Gate&&e.flag===flag);
    expect(ents).toHaveLength(1);return ents[0] as Gate;
  };
  const drive=()=>{
    const ents=p.ents.filter(e=>e instanceof FlumeDrive);
    expect(ents).toHaveLength(1);return ents[0] as FlumeDrive;
  };
  return {p,save,at,x,feet,tick,until,walk,gate,drive,status,snapshots:()=>records.length,
    writes:()=>{
      let previous=initialDrive,n=0;
      for(const record of records){
        const current=flumeDriveKnown(deserialize(record).flags);
        if(current&&!previous)n++;
        previous=current;
      }
      return n;
    }};
}
const clockFace=(c:unknown,entity:FlumeLowerShaft,p:Play)=>{
  const fills:string[]=[];
  Object.assign(c as object,{fillRect(x:number,y:number,w:number,h:number){fills.push([x,y,w,h].join(','));}});
  entity.render(c as CanvasRenderingContext2D,p,0,0);
  return fills;
};

test('Wheel stop is an actual grounded dry action: raw Swim spoof, wrong reach, airborne and held opening cannot award anything',()=>{
  const s=newSave();s.flags['ab:swim']=1;
  const a=fixture(s);
  a.tick(30);
  expect(a.gate(FLUME_WHEEL_GATE).solid.active).toBe(true);
  expect(a.drive().reachable(a.p)).toBe(false);
  a.tick(1,'up');a.tick(1);a.walk(31.5);
  expect(a.drive().reachable(a.p)).toBe(true);
  a.tick(1,'up','jump');a.tick(47);
  expect(s.flags[FLUME_DRIVE_FLAG]).toBeUndefined();
  a.tick(1,'up');a.tick(1);
  expect(a.p.toast?.text).toBe(FLUME_WORDS.en.needSwim);
  expect([a.gate(FLUME_WHEEL_GATE).solid.active,a.writes(),s.flags[FLUME_DRIVE_FLAG],s.coins,s.abilities]).toEqual([true,0,undefined,0,[]]);
});

test('genuine owned Swim runs the Wheel stop once, two real Wheel faces and running lower shaft do not mint Halim or ratchet progress',()=>{
  const s=newSave();s.abilities=['swim'];s.flags.mill_clutch=1;
  const j=fixture(s),sfx=vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  try{
    j.walk(31.5);j.p.light=0;
    expect(j.drive().reachable(j.p)).toBe(true);
    expect(s.flags[FLUME_DRIVE_FLAG]).toBeUndefined();
    j.tick(1,'up');j.tick(36,'up');
    expect(j.p.toast?.text).toBe(FLUME_WORDS.en.started);
    expect([s.flags[FLUME_DRIVE_FLAG],j.writes(),s.coins,s.collected,s.abilities]).toEqual([1,1,0,[],['swim']]);
    expect(j.gate(FLUME_WHEEL_GATE).solid.active).toBe(false);
    expect(sfx.mock.calls.filter(([key,pitch])=>key==='lever'&&pitch===0.85)).toHaveLength(1);
    const beforeRepeat=j.snapshots();
    j.tick(1);j.tick(1,'up');
    expect([j.writes(),j.snapshots()]).toEqual([1,beforeRepeat]);
    // The dry service dock is an isolated starting waypoint for the actual
    // native threshold; the route suite starts up at the old Wheel cage.
    j.at(wheel,74.5,83);j.tick(2);j.tick(1,'down','jump');
    j.until(()=>j.p.def.id===flume,125);j.tick(12);
    expect([j.feet(),j.p.hp],j.status()).toEqual([2,5]);
    j.until(()=>j.p.def.id===wheel,70,'jump');j.tick(20);
    expect([j.p.hp,s.deaths],j.status()).toEqual([5,0]);
    j.at(flume,52.5,115);
    const shaft=j.p.ents.find(e=>e instanceof FlumeLowerShaft) as FlumeLowerShaft;
    expect(shaft.running(j.p)).toBe(true);
    const a=clockFace({},shaft,j.p);j.tick(4);const b=clockFace({},shaft,j.p);
    expect(a).not.toEqual(b);
    expect([s.flags.mill_clutch,s.flags.mill_return,s.flags['q:mill_flour'],s.flags['qi:mill_flour'],j.writes()]).toEqual([1,undefined,undefined,undefined,1]);
  }finally{sfx.mockRestore();}
});

test('lower shaft is visually still for a legitimate Store visit before Wheel release; genuine old stop stays literal after direct loads',()=>{
  const j=fixture(newSave(),flume,52.5,115);
  const shaft=j.p.ents.find(e=>e instanceof FlumeLowerShaft) as FlumeLowerShaft;
  expect(shaft.running(j.p)).toBe(false);
  const a=clockFace({},shaft,j.p);j.tick(12);
  expect(clockFace({},shaft,j.p)).toEqual(a);
  const historical=deserialize(JSON.stringify({...newSave(),flags:{[FLUME_DRIVE_FLAG]:true}}));
  const k=fixture(historical,wheel,31.5,11),beforeRepeat=k.snapshots();
  expect(k.drive().running(k.p)).toBe(true);
  k.tick(1,'up');k.tick(10);
  expect([historical.flags[FLUME_DRIVE_FLAG],k.writes(),k.gate(FLUME_WHEEL_GATE).solid.active,k.snapshots()]).toEqual([true,0,false,beforeRepeat]);
});

test('both actual Store and Sluice pairs use their own proofs and ignore Wheel receipts',()=>{
  for(const [id,x,foot,kit,flag] of [
    [store,114.5,113,['swim'],FLUME_STORE_GATE],
    [sluice,86.5,79,['double'],FLUME_SLUICE_GATE],
  ] as const){
    const s=newSave();s.abilities=[...kit];if(id===sluice)s.flags.mill_return=1;
    const j=fixture(s,flume,x,foot);
    expect(j.gate(flag).solid.active).toBe(false);
    j.until(()=>j.p.def.id===id,115,'right');j.tick(9);
    expect([j.p.hp,s.flags[FLUME_DRIVE_FLAG],s.coins]).toEqual([5,undefined,0]);
    j.until(()=>j.p.def.id===flume,70,'left');j.tick(12);
    expect([j.feet(),j.p.hp],j.status()).toEqual([foot,5]);
  }
});

test('authentic Shore return and missing-proofs classifiers never mutate earlier progression',()=>{
  const s=newSave();s.abilities=['swim'];s.flags.v_upper_lantern=2;
  const j=fixture(s,flume,44.5,FLUME_LAYOUT.shoreTread[2]);
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===shore,110);j.tick(13);
  expect([j.feet(),j.p.hp],j.status()).toEqual([2,5]);
  j.until(()=>j.p.def.id===flume,70,'jump');j.tick(20);
  expect([j.p.hp,s.deaths,s.flags.v_upper_lantern,s.flags[FLUME_DRIVE_FLAG]]).toEqual([5,0,2,undefined]);
  const profile=(abilities:Ability[],flags:Record<string,number>)=>({abilities,flags});
  expect(flumeAllows('store',profile([],{[FLUME_DRIVE_FLAG]:1}))).toBe(false);
  expect(flumeAllows('sluice',profile(['double'],{[FLUME_DRIVE_FLAG]:1}))).toBe(false);
  expect(flumeAllows('sluice',profile([],{mill_return:1,'ab:double':1}))).toBe(false);
  expect(flumeAllows('shore',profile(['swim'],{v_upper_lantern:-1}))).toBe(false);
  expect(flumeAllows('shore',profile([],{v_upper_lantern:1,'ab:swim':1}))).toBe(false);
  expect(flumeAllows('wheel',profile(['swim'],{[FLUME_DRIVE_FLAG]:-1}))).toBe(false);
  const r=getRoom(flume)!;
  for(const [b,id] of [['wheel',wheel],['store',store],['sluice',sluice],['shore',shore]] as const)
    expect(flumeLinked(r,getRoom(id),b as FlumeBranch)).toBe(true);
  const [x]=FLUME_LAYOUT.shore.shore;
  const o=getRoom(shore)!;
  const rows=[...o.rows];rows[0]=rows[0]!.slice(0,x)+'#'+rows[0]!.slice(x+1);
  expect(flumeLinked(r,{...o,rows},'shore')).toBe(false);
});

test('stale address and bare direct Flume load cannot fabricate the authored stop',()=>{
  const s=newSave();s.abilities=['swim'];
  const j=fixture(s);
  j.p.loadRoom(flume,'save');
  expect(j.p.def.id).not.toBe(flume);
  expect([s.flags[FLUME_DRIVE_FLAG],s.flags.mill_return,s.coins,j.writes()]).toEqual([undefined,undefined,0,0]);
  expect(FLUME_SHORE_GATE).toBe('all:ab:swim,v_upper_lantern');
});

test('closed Flume vertical hatches never advertise an impassable descent or return',()=>{
  const s=newSave(), j=fixture(s,flume,44.5,FLUME_LAYOUT.shoreTread[2]);
  const mark=(to:string)=>{
    const found=j.p.ents.filter(e=>e instanceof ExitMark&&e.to===to);
    expect(found).toHaveLength(1);
    return found[0] as ExitMark;
  };
  const shoreMark=mark(shore), wheelMark=mark(wheel);
  j.p.roomTime=2000;
  for(let i=0;i<50;i++){shoreMark.update(j.p);wheelMark.update(j.p);}
  expect([shoreMark.exitShown,wheelMark.exitShown]).toEqual([false,false]);
  s.abilities.push('swim');s.flags.v_upper_lantern=1;
  for(let i=0;i<50;i++){shoreMark.update(j.p);wheelMark.update(j.p);}
  expect([shoreMark.exitShown,wheelMark.exitShown]).toEqual([true,false]);
  s.flags.v_upper_lantern=0;s.flags[FLUME_DRIVE_FLAG]=1;
  for(let i=0;i<50;i++){shoreMark.update(j.p);wheelMark.update(j.p);}
  expect([shoreMark.exitShown,wheelMark.exitShown]).toEqual([false,true]);
});
