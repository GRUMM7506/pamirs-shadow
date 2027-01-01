import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {AshSamples,AshWorkbench} from '../src/game/entities/ash-workbench';
import {ClayMatrix} from '../src/game/entities/clay-matrix';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {ASH_POTTER_MARK,ASH_WORDS,ashReturnKnown,ashStampKnown} from '../src/story/expedition-ash';
import {ashAllows,ashCheckpointReady,ashCrossing,ashLinked} from '../src/story/expedition-ash-route';
import {CLAY_IMPRINT} from '../src/story/expedition-clay';
import {DialogModal} from '../src/ui/dialog';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {ASH_GATE,ASH_LAYOUT as A,ASH_ROOM} from '../src/world/ash-route';
import {CLAY_LAYOUT,CLAY_ROOM} from '../src/world/clay-route';
import {DYE_GATE,DYE_ROOM} from '../src/world/dye-route';
import {SOGD_CLOTH} from '../src/world/sogd-cloth';
import {SOGD_EDICT} from '../src/world/sogd-edict';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {SOGD_NAMES} from '../src/world/sogd-names';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

function slot(){
  const s=newSave();s.room=s.saveId=ASH_ROOM;
  s.visited=['c_roof','r_sogd_gate_top',CLAY_ROOM,ASH_ROOM];
  s.flags={[SOGD_PUBLIC]:1};s.coins=37;
  s.collected=['wall:r_clay:26,9'];
  return s;
}

function run(s=slot(),lang:Lang='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(serialize(s))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const tick=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const place=(cx:number,floor:number)=>{p.player.place(cx*TILE-p.player.body.w/2,floor*TILE-p.player.body.h);tick(3);};
  const at=(id:string,[x,y]:readonly [number,number])=>{p.loadRoom(id,{x:(x+.5)*TILE-p.player.body.w/2,y:(y+1)*TILE-p.player.body.h});tick(8);};
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  const until=(done:()=>boolean,max:number,...buttons:Action[])=>{
    for(let t=0;t<max&&!done();t++)tick(1,...buttons);
    expect(done(),p.def.id+': x='+p.player.cx/TILE+' f='+p.player.bottom/TILE).toBe(true);
  };
  return {p,tick,place,at,up,until,writes};
}

test('the only physical Ash pair checks old public strictly from both sides and restores onto a safe actual shelf',()=>{
  const ash=getRoom(ASH_ROOM)!,c=getRoom(CLAY_ROOM)!,s=slot();
  expect(ashLinked(ash,c)).toBe(true);
  expect(ashCrossing(ash,c,'d',14)).toBe(true);
  expect(ashCrossing(c,ash,'u',44)).toBe(true);
  expect(ashCrossing(ash,c,'u',14)).toBe(false);
  expect(ashCrossing(ash,c,'d',17)).toBe(false);
  expect(roomInfos().get(ASH_ROOM)?.doors.map(d=>d.to)).toEqual([CLAY_ROOM]);
  expect(roomInfos().get(ASH_ROOM)?.hidden).toEqual([]);
  expect(roomInfos().get(ASH_ROOM)?.hintedSecrets).toEqual([]);
  expect(travelStops(s.visited).some(d=>d.id===ASH_ROOM)).toBe(false);
  const [dl,dr,dy]=CLAY_LAYOUT.dye;
  // 161 opens Dye on the separate lower lip, but Ash must still land above a solid floor.
  expect(c.rows[dy]?.slice(dl,dr+1)).toBe('....');
  expect(c.rows[11]?.slice(dl,dr+1)).toBe('####');
  expect(c.ents?.find(e=>e.type==='gate'&&e.x===dl&&e.y===dy)).toMatchObject({w:4,h:1,flag:DYE_GATE});
  expect(s.visited).not.toContain(DYE_ROOM);
  const r=run(s);
  for(const [id,[l,,y]] of [[ASH_ROOM,A.clay.ash],[CLAY_ROOM,A.clay.clay]] as const){
    r.at(id,id===ASH_ROOM?A.start:CLAY_LAYOUT.start);
    const gate=r.p.ents.find(e=>e instanceof Gate&&e.flag===ASH_GATE&&e.x===l*TILE&&e.y===y*TILE);
    if(!(gate instanceof Gate))throw new Error('missing native Ash threshold');
    s.flags={[SOGD_PUBLIC]:-1,[SOGD_EDICT.flag]:1,[SOGD_CLOTH.flag]:1,[SOGD_NAMES.lamp]:1,[CLAY_IMPRINT]:1,[ASH_POTTER_MARK]:2};
    s.bosses=['dark'];s.abilities=['light','double'];
    expect(gate.isOpen(r.p)).toBe(false);
    s.flags={[SOGD_PUBLIC]:true as unknown as number};s.bosses=[];s.abilities=[];
    expect([ashAllows(s),gate.isOpen(r.p)]).toEqual([true,true]);
  }
  expect(ashCheckpointReady(s,ash,c)).toBe(true);
  expect(ashCheckpointReady({...s,visited:[CLAY_ROOM]},ash,c)).toBe(false);
  const known=run();known.p.enter();known.tick(8);
  expect([known.p.def.id,known.p.player.cx/TILE,known.p.player.bottom/TILE,known.p.player.onGround,known.p.hp])
    .toEqual([ASH_ROOM,A.start[0]+.5,A.start[1]+1,true,5]);
  const stale=run({...slot(),visited:['r_sogd_gate_top',CLAY_ROOM]});
  stale.p.enter();stale.tick(8);
  expect([stale.p.def.id,stale.p.player.bottom/TILE,stale.p.player.onGround,stale.p.save.flags])
    .toEqual([CLAY_ROOM,CLAY_LAYOUT.starts.east[1]+1,true,{[SOGD_PUBLIC]:1}]);
},85000);

test('a crumbling wrong stamp saves nothing; actual correct Up and only real Ash return offer the optional cord gloss',()=>{
  const r=run();
  r.at(ASH_ROOM,A.charred);r.up();
  const bench=r.p.ents.find(e=>e instanceof AshSamples);
  if(!bench)throw new Error('missing native specimens');
  expect(bench.rejected).toBeGreaterThan(0);
  expect([r.p.toast?.text,r.writes.length,ashStampKnown(r.p.save)]).toEqual([ASH_WORDS.en.wrong,0,false]);
  r.at(ASH_ROOM,A.shard);
  r.tick(1,'jump');r.tick(5,'jump');r.tick(1,'up');r.tick(50);
  expect([ashStampKnown(r.p.save),r.writes.length]).toEqual([false,0]);
  r.up();
  expect([r.p.save.flags[ASH_POTTER_MARK],r.p.toast?.text,r.writes.length,r.p.save.coins])
    .toEqual([1,ASH_WORDS.en.marked,1,37]);
  r.up();expect(r.writes).toHaveLength(1);
  const archived=run(deserialize(r.writes[0]!));
  archived.p.enter();archived.tick(8);
  expect([archived.p.def.id,archived.p.save.flags[ASH_POTTER_MARK],archived.writes.length]).toEqual([ASH_ROOM,1,0]);
  archived.at(CLAY_ROOM,A.gloss);archived.up(); // explicit stale address is not a crossing
  expect(archived.p.ents.some(e=>e instanceof AshWorkbench)).toBe(true);
  expect([archived.p.modal,ashReturnKnown(archived.p.save),archived.writes.length]).toEqual([null,false,0]);
  archived.at(ASH_ROOM,A.start);
  archived.place(14.5,31); // controlled real return footing, not a staged crossing
  expect(archived.p.map.get(14,31)).toBe(T.ONEWAY);
  archived.tick(1,'down','jump');
  archived.until(()=>archived.p.def.id===CLAY_ROOM,40);
  expect([ashReturnKnown(archived.p.save),archived.p.hp,archived.writes.length]).toEqual([true,5,1]);
  archived.place(A.gloss[0]+.5,11);archived.up();
  const reading=archived.p.modal;
  if(!(reading instanceof DialogModal))throw new Error('native return reading did not open');
  expect(reading.script[0]?.text).toBe(ASH_WORDS.en.cord);
  expect([archived.p.save.flags,archived.p.save.collected,archived.p.save.coins]).toEqual(
    [{[SOGD_PUBLIC]:1,[ASH_POTTER_MARK]:2},slot().collected,37]);
  expect(archived.p.ents.some(e=>e instanceof ClayMatrix)).toBe(true);
  const [x,t,,b]=CLAY_LAYOUT.plug;
  expect([archived.p.map.get(x,t),archived.p.map.get(x,b)]).toEqual([T.EMPTY,T.EMPTY]);
},85000);

test('an already revealed matrix changes only the returned reading, restored by canonical history',()=>{
  const s=slot();s.flags={[SOGD_PUBLIC]:1,[ASH_POTTER_MARK]:2,[CLAY_IMPRINT]:1};
  const r=run(deserialize(serialize(s)),'tg');r.at(CLAY_ROOM,A.gloss);r.up();
  if(!(r.p.modal instanceof DialogModal))throw new Error('missing native localized gloss');
  expect([r.p.modal.script[0]?.text,r.p.modal.script[0]?.speakerName,r.writes.length])
    .toEqual([ASH_WORDS.tg.hands,ASH_WORDS.tg.name,0]);
  expect(r.p.save.flags).toEqual(s.flags);
},85000);
