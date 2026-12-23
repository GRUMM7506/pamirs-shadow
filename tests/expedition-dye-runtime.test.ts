import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {DyeTable,DyeWestNotice} from '../src/game/entities/dye-table';
import {ClayMatrix} from '../src/game/entities/clay-matrix';
import {ExitMark,Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {ASH_POTTER_MARK} from '../src/story/expedition-ash';
import {DYE_LINING_COPY,DYE_WORDS,dyeCopyKnown} from '../src/story/expedition-dye';
import {dyeAllows,dyeCheckpointReady,dyeCrossing,dyeLinked} from '../src/story/expedition-dye-route';
import {CLAY_IMPRINT} from '../src/story/expedition-clay';
import {DialogModal} from '../src/ui/dialog';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {ASH_LAYOUT as A} from '../src/world/ash-route';
import {DYE_GATE,DYE_LAYOUT as D,DYE_ROOM} from '../src/world/dye-route';
import {CLAY_LAYOUT,CLAY_ROOM} from '../src/world/clay-route';
import {SOGD_CLOTH} from '../src/world/sogd-cloth';
import {SOGD_EDICT} from '../src/world/sogd-edict';
import {SOGD_GATE_INSIDE,SOGD_PUBLIC} from '../src/world/sogd-evacuation';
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
  const s=newSave();s.room=s.saveId=DYE_ROOM;
  s.visited=['c_roof','r_sogd_gate_top',CLAY_ROOM,DYE_ROOM];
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
  const place=(cx:number,floor:number)=>{
    p.player.place(cx*TILE-p.player.body.w/2,floor*TILE-p.player.body.h);
    p.player.body.vx=p.player.body.vy=0;
    tick(4);
  };
  const at=(id:string,[x,y]:readonly [number,number])=>{p.loadRoom(id,{x:(x+.5)*TILE-p.player.body.w/2,y:(y+1)*TILE-p.player.body.h});tick(8);};
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  const until=(done:()=>boolean,max:number,...buttons:Action[])=>{
    for(let t=0;t<max&&!done();t++)tick(1,...buttons);
    expect(done(),p.def.id+': x='+p.player.cx/TILE+' f='+p.player.bottom/TILE).toBe(true);
  };
  return {p,tick,place,at,up,until,writes};
}

function actor(p:Play):DyeTable {
  const table=p.ents.find(e=>e instanceof DyeTable);
  if(!(table instanceof DyeTable))throw new Error('missing authored Dye table');
  return table;
}

test('both exact Dye pairs have native public-only gates, no aliases and a truthful west notice',()=>{
  const dye=getRoom(DYE_ROOM)!,clay=getRoom(CLAY_ROOM)!,inside=getRoom(SOGD_GATE_INSIDE)!;
  expect(dyeLinked(dye,clay,'clay')).toBe(true);
  expect(dyeLinked(dye,inside,'inside')).toBe(true);
  const fake={...inside,rows:inside.rows.slice()};
  fake.rows[6]='#'+fake.rows[6]!.slice(1);
  expect(dyeLinked(dye,fake,'inside')).toBe(false);
  expect(dyeCrossing(clay,dye,'clay','d',44,50)).toBe(true);
  expect(dyeCrossing(dye,clay,'clay','u',14,0)).toBe(true);
  expect(dyeCrossing(dye,inside,'inside','r',59,10)).toBe(true);
  expect(dyeCrossing(inside,dye,'inside','l',0,10)).toBe(true);
  expect(dyeCrossing(inside,dye,'inside','l',0,11)).toBe(false);
  expect(dyeCrossing(dye,clay,'clay','d',14,0)).toBe(false);
  expect(roomInfos().get(DYE_ROOM)?.doors.map(e=>e.to).sort()).toEqual([CLAY_ROOM,SOGD_GATE_INSIDE].sort());
  expect(travelStops([DYE_ROOM]).some(e=>e.id===DYE_ROOM)).toBe(false);
  const s=slot(),r=run(s);
  const oldProof={[SOGD_EDICT.flag]:1,[SOGD_CLOTH.flag]:1,[SOGD_NAMES.lamp]:1,[CLAY_IMPRINT]:1,[ASH_POTTER_MARK]:2,[DYE_LINING_COPY]:1,'boss:dark':1};
  for(const [id,x,y] of [[DYE_ROOM,13,0],[DYE_ROOM,59,6],[CLAY_ROOM,43,50],[SOGD_GATE_INSIDE,0,6]] as const){
    r.at(id,id===DYE_ROOM?D.start:id===CLAY_ROOM?CLAY_LAYOUT.start:D.insideNotice);
    const gate=r.p.ents.find(e=>e instanceof Gate&&e.flag===DYE_GATE&&e.x===x*TILE&&e.y===y*TILE);
    if(!(gate instanceof Gate))throw new Error('missing scoped physical shutter at '+id+':'+x+','+y);
    s.flags={...oldProof};
    expect(gate.isOpen(r.p)).toBe(false);
    for(const value of [-1,0,Infinity,'1']) {
      s.flags={...oldProof,[SOGD_PUBLIC]:value as number};
      expect([dyeAllows(s),gate.isOpen(r.p)]).toEqual([false,false]);
    }
    s.flags={[SOGD_PUBLIC]:true as unknown as number};
    expect(gate.isOpen(r.p)).toBe(true);
  }
  const sign=r.p.ents.find(e=>e instanceof DyeWestNotice);
  if(!(sign instanceof DyeWestNotice))throw new Error('missing exact old west notice');
  expect(sign.activeSign(r.p).text).toBe(DYE_WORDS.en.westOpen);
  s.flags={[SOGD_PUBLIC]:-1,[SOGD_CLOTH.flag]:1};
  expect(sign.activeSign(r.p).text).toBe(DYE_WORDS.en.westClosed);
  s.flags={[SOGD_PUBLIC]:1};
  expect(sign.activeSign({...r.p,def:fake} as Play).text).toBe(DYE_WORDS.en.westClosed);
  expect(dyeCheckpointReady(s,dye,clay,inside)).toBe(true);
  expect(dyeCheckpointReady(s,dye)).toBe(false);
  expect(dyeCheckpointReady({...s,visited:[CLAY_ROOM]},dye,clay,inside)).toBe(false);
},85000);

test('the real dry world seam admits both returns without any abilities or cloth copy',()=>{
  const r=run();
  r.at(CLAY_ROOM,CLAY_LAYOUT.start);
  r.place(44.5,47); // actual last drop tread; the geometry suite additionally traverses the full approach.
  expect(r.p.map.get(44,47)).toBe(T.ONEWAY);
  r.tick(1,'down','jump');
  r.until(()=>r.p.def.id===DYE_ROOM,35);
  r.tick(35);
  expect(r.p.player.inWater).toBe(false);
  // Up from actual highest return board crosses into Clay, never back into Ash.
  r.place(14.5,3);
  r.until(()=>r.p.def.id===CLAY_ROOM,28,'jump');
  expect(r.p.def.id).toBe(CLAY_ROOM);
  r.tick(40);
  expect([r.p.player.bottom/TILE,r.p.player.onGround]).toEqual([47,true]);
  r.tick(1,'down','jump');
  r.until(()=>r.p.def.id===DYE_ROOM,35);
  r.place(56.5,11);
  r.until(()=>r.p.def.id===SOGD_GATE_INSIDE,70,'right');
  r.tick(10);r.until(()=>r.p.def.id===DYE_ROOM,70,'left');
  expect([r.p.hp,r.p.player.inWater,r.p.save.abilities,r.p.save.coins,r.p.save.flags])
    .toEqual([5,false,[],37,{[SOGD_PUBLIC]:1}]);
  // A closed gate cannot be used by holding movement; no cheer or shortcut.
  r.p.save.flags={[SOGD_PUBLIC]:-1,[SOGD_CLOTH.flag]:1};
  r.place(56.5,11);r.tick(100,'right');
  expect(r.p.def.id).toBe(DYE_ROOM);
  const marker=r.p.ents.find(e=>e instanceof ExitMark&&e.to===CLAY_ROOM);
  expect(marker).toBeInstanceOf(ExitMark);
  expect(marker instanceof ExitMark&&marker.exitShown).toBe(false);
  expect(r.p.save.flags[DYE_LINING_COPY]).toBeUndefined();
},85000);

test('dry, front, airborne and obstructed attempts do not copy; damp rear preserves the original and restores the only copy',()=>{
  const s=slot();
  Object.assign(s.flags,{[SOGD_EDICT.flag]:1,[SOGD_CLOTH.flag]:1,[CLAY_IMPRINT]:1,[ASH_POTTER_MARK]:2});
  const originalFlags={...s.flags};
  const r=run(s);
  r.at(DYE_ROOM,D.rear);r.up();
  expect([r.p.toast?.text,actor(r.p).damp,r.writes.length]).toEqual([DYE_WORDS.en.dry,false,0]);
  r.place(D.basin[0]+.5,D.basin[1]+1);r.up();
  expect([r.p.toast?.text,actor(r.p).damp,r.writes.length]).toEqual([DYE_WORDS.en.damp,true,0]);
  const interrupted=run(deserialize(serialize(s)));
  interrupted.p.enter();interrupted.tick(8);
  expect([interrupted.p.def.id,interrupted.p.player.cx/TILE,interrupted.p.player.bottom/TILE,actor(interrupted.p).damp])
    .toEqual([DYE_ROOM,D.start[0]+.5,D.start[1]+1,false]);
  interrupted.place(D.rear[0]+.5,11);interrupted.up();
  expect([interrupted.p.toast?.text,interrupted.writes.length]).toEqual([DYE_WORDS.en.dry,0]);
  r.place(D.front[0]+.5,11);r.up();
  expect([r.p.toast?.text,actor(r.p).damp,r.writes.length]).toEqual([DYE_WORDS.en.smooth,true,0]);
  r.place(D.rear[0]+.5,11);
  r.tick(5,'jump');r.tick(1,'up');r.tick(60);
  expect([dyeCopyKnown(s),r.writes.length]).toEqual([false,0]);
  // Controlled occlusion inserts real stone between the rear stance and the frame.
  r.p.map.set(41,9,T.SOLID);r.p.map.set(41,10,T.SOLID);r.up();
  expect([dyeCopyKnown(s),actor(r.p).damp,r.writes.length]).toEqual([false,true,0]);
  r.p.map.set(41,9,T.EMPTY);r.p.map.set(41,10,T.EMPTY);r.up();r.tick(12,'up');
  expect([dyeCopyKnown(s),actor(r.p).damp,r.writes.length]).toEqual([true,false,1]);
  expect([s.flags,s.collected,s.coins,s.abilities]).toEqual([
    {...originalFlags,[DYE_LINING_COPY]:1},['wall:r_clay:26,9'],37,[],
  ]);
  const loaded=run(deserialize(r.writes[0]!),'tg');
  loaded.p.enter();loaded.tick(8);
  expect([loaded.p.def.id,dyeCopyKnown(loaded.p.save),actor(loaded.p).damp]).toEqual([DYE_ROOM,true,false]);
  loaded.place(D.copy[0]+1.5,11);loaded.up();
  if(!(loaded.p.modal instanceof DialogModal))throw new Error('missing native read-only scene');
  expect([loaded.p.modal.script[0]?.text,loaded.writes.length,loaded.p.save.coins]).toEqual([DYE_WORDS.tg.seam,0,37]);
  loaded.at(CLAY_ROOM,A.gloss);
  expect(loaded.p.ents.some(e=>e instanceof ClayMatrix)).toBe(true);
  expect(loaded.p.save.flags[ASH_POTTER_MARK]).toBe(2);
  const [x,t,,b]=CLAY_LAYOUT.plug;
  expect([loaded.p.map.get(x,t),loaded.p.map.get(x,b)]).toEqual([T.EMPTY,T.EMPTY]);
  const stale=run({...slot(),visited:[CLAY_ROOM]});
  stale.p.enter();stale.tick(8);
  expect([stale.p.def.id,stale.p.player.onGround,dyeCopyKnown(stale.p.save),stale.p.save.flags])
    .toEqual([CLAY_ROOM,true,false,{[SOGD_PUBLIC]:1}]);
},85000);
