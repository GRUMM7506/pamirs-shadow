import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {CLAY_EXPOSURE,ClayMatrix} from '../src/game/entities/clay-matrix';
import {Gate} from '../src/game/entities/mech';
import {Sign} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {CLAY_IMPRINT,CLAY_TRACE,clayImprintKnown} from '../src/story/expedition-clay';
import {clayAllows,clayCheckpoint,clayCrossing,clayLinked} from '../src/story/expedition-clay-route';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {CLAY_LAYOUT as C,CLAY_LIFT_GATE,CLAY_ROOM,CLAY_WEST_GATE} from '../src/world/clay-route';
import {FANN_SALT_LIFT_BRAKE,FANN_SALT_LIFT_ROOM} from '../src/world/fann-salt-lift';
import {SOGD_EDICT} from '../src/world/sogd-edict';
import {SOGD_CLOTH} from '../src/world/sogd-cloth';
import {SOGD_GATE_TOP,SOGD_PUBLIC} from '../src/world/sogd-evacuation';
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

function slot(west=true){
  const s=newSave();
  s.room=s.saveId=CLAY_ROOM;s.visited=['c_roof',SOGD_GATE_TOP,CLAY_ROOM];
  s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,'hint:heal':1};
  s.abilities=['light','dash'];s.coins=39;
  s.bosses=west?['dark']:[];
  return s;
}
function run(s=slot(),lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(serialize(s))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const tick=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const place=(cx:number,floor:number)=>{
    p.player.place(cx*TILE-p.player.body.w/2,floor*TILE-p.player.body.h);tick(2);
  };
  const at=(id:string,[x,y]:readonly [number,number])=>{p.loadRoom(id,{x:(x+.5)*TILE-p.player.body.w/2,y:(y+1)*TILE-p.player.body.h});tick(8);};
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  const matrix=()=>{
    const unit=p.ents.find(e=>e instanceof ClayMatrix);
    if(!unit)throw new Error('missing native Clay matrix');
    return unit;
  };
  const note=(text:string=CLAY_TRACE.textEn)=>{
    const unit=p.ents.find((e):e is Sign=>e instanceof Sign&&e.text===text);
    if(!unit)throw new Error('missing native Clay trace');
    return unit;
  };
  return {p,tick,at,place,up,matrix,note,writes};
}

test('actual Clay doors respect the independent proofs and safe archive landing without minting a witness',()=>{
  const w=getRoom(CLAY_ROOM)!,k=getRoom(FANN_SALT_LIFT_ROOM)!,g=getRoom(SOGD_GATE_TOP)!,s=slot();
  expect([clayLinked(w,k,'lift'),clayLinked(w,g,'gate')]).toEqual([true,true]);
  expect(clayCrossing(k,w,'lift','u',164,0)).toBe(true);
  expect(clayCrossing(w,k,'lift','d',14,16)).toBe(true);
  expect(clayCrossing(w,k,'lift','u',14,16)).toBe(false);
  expect(clayCrossing(w,g,'gate','r',89,25)).toBe(true);
  expect(clayCrossing(g,w,'gate','l',0,24)).toBe(true);
  expect(clayCrossing(g,w,'gate','l',0,17)).toBe(false);
  expect(roomInfos().get(CLAY_ROOM)?.doors.map(r=>r.to).sort()).toEqual([FANN_SALT_LIFT_ROOM,SOGD_GATE_TOP,'r_ash','r_dye'].sort());
  expect(roomInfos().get(CLAY_ROOM)?.hidden).toEqual([]);
  expect(roomInfos().get(CLAY_ROOM)?.hintedSecrets).toEqual([]);
  expect(travelStops(s.visited).some(r=>r.id===CLAY_ROOM)).toBe(false);
  const [al,ar,ay]=C.ash,[dl,dr,dy]=C.dye;
  expect(w.rows[ay]?.slice(al,ar+1)).toBe('....');
  expect(w.rows[dy]?.slice(dl,dr+1)).toBe('....');
  const r=run(s);
  const controls=[
    [FANN_SALT_LIFT_ROOM,C.lift.lift,CLAY_LIFT_GATE], [CLAY_ROOM,C.lift.clay,CLAY_LIFT_GATE],
    [SOGD_GATE_TOP,C.gate.gate,CLAY_WEST_GATE], [CLAY_ROOM,C.gate.clay,CLAY_WEST_GATE],
  ] as const;
  for(const [id,[x,a,b],key] of controls){
    const [gx,gy]=key===CLAY_LIFT_GATE?[x,b]:[x,a];
    r.at(id,id===CLAY_ROOM?C.start:id===SOGD_GATE_TOP?[4,27]:[110,41]);
    const gate=r.p.ents.find(e=>e instanceof Gate&&e.x===gx*TILE&&e.y===gy*TILE&&e.flag===key);
    if(!(gate instanceof Gate))throw new Error('missing real paired authored shutter');
    s.flags[SOGD_PUBLIC]=-1;s.flags[SOGD_NAMES.lamp]=1;
    s.flags[SOGD_EDICT.flag]=1;s.flags[SOGD_CLOTH.flag]=1;
    expect(gate.isOpen(r.p)).toBe(false);
    const witnesses=new Set<string>([SOGD_NAMES.lamp,SOGD_EDICT.flag,SOGD_CLOTH.flag]);
    s.flags=Object.fromEntries(Object.entries(s.flags).filter(([flag])=>!witnesses.has(flag)));
    s.flags[SOGD_PUBLIC]=1;s.bosses=[];s.flags['boss:dark']=-1;
    expect(gate.isOpen(r.p)).toBe(key===CLAY_WEST_GATE);
    s.bosses=['dark'];
    expect(gate.isOpen(r.p)).toBe(true);
  }
  expect(clayCheckpoint(s,w,k,g)).toEqual({id:CLAY_ROOM,stand:C.starts.west});
  for(const [side,save] of [['west',s],['east',slot(false)]] as const){
    save.room=save.saveId=CLAY_ROOM;
    const before={...save.flags},q=run(deserialize(serialize(save)));
    q.p.enter();q.tick(8);
    expect([q.p.def.id,q.p.player.cx/TILE,q.p.player.bottom/TILE,q.p.player.onGround])
      .toEqual([CLAY_ROOM,C.starts[side][0]+.5,C.starts[side][1]+1,true]);
    expect(q.p.save.flags).toEqual(before);
  }
  const stale=newSave();stale.room=stale.saveId=CLAY_ROOM;stale.flags[SOGD_NAMES.lamp]=1;
  expect(clayAllows(stale,'gate')).toBe(false);
  expect(clayCheckpoint(stale,w,k,g)).toEqual({id:'c_roof'});
},85000);

test('actual matrix Up rotates but only correct dry uninterrupted owned Charog with charge and LOS exposes the print',()=>{
  const r=run(),before={...r.p.save.flags};r.at(CLAY_ROOM,C.matrix);const m=r.matrix();
  r.tick(36,'light');expect([m.detent,m.warm,r.writes.length]).toEqual([0,0,0]);
  r.up();r.tick(35,'light');expect([m.detent,m.warm]).toEqual([1,0]);
  r.tick(22,'up');expect(m.detent).toBe(2);
  r.tick(2);
  r.p.save.abilities=[];r.tick(36,'light');expect(m.warm).toBe(0);
  r.p.save.abilities=['light'];r.p.light=0;r.tick(36,'light');expect(m.warm).toBe(0);
  r.p.light=3;r.place(36.25,11);
  const wall={x:35.55*TILE,y:11*TILE-26,w:1,h:18,oneWay:false,active:true,dx:0,dy:0};
  r.p.map.solids.push(wall);
  r.tick(35,'light');expect([m.warm,r.writes.length]).toEqual([0,0]);
  wall.active=false;
  r.tick(CLAY_EXPOSURE-1,'light');expect([m.warm,clayImprintKnown(r.p.save)]).toEqual([CLAY_EXPOSURE-1,false]);
  r.tick(1);expect(m.warm).toBe(0);
  r.tick(CLAY_EXPOSURE-1,'light');expect(clayImprintKnown(r.p.save)).toBe(false);
  r.tick(1,'light');
  expect([m.warm,clayImprintKnown(r.p.save),r.writes.length,r.p.save.coins]).toEqual([CLAY_EXPOSURE,true,1,39]);
  expect(r.p.save.flags).toEqual({...before,[CLAY_IMPRINT]:1});
  expect(r.p.save.collected).toEqual([]);
  r.up();r.tick(40,'light');expect(r.writes).toHaveLength(1);
  const old=run(deserialize(r.writes[0]!));old.p.enter();old.tick(8);
  expect([clayImprintKnown(old.p.save),old.matrix().warm,old.writes.length]).toEqual([true,CLAY_EXPOSURE,0]);
},85000);

test('actual east-side Sword opens only the two kiln tiles and saves before the hidden independent witness can be read',()=>{
  const r=run(slot(),'tg'),base={...r.p.save.flags};
  r.at(CLAY_ROOM,[28,10]);
  const [x,t,,b]=C.plug,sign=r.note(CLAY_TRACE.textTg);
  r.tick(24,'left','light');r.tick(1,'left','dash');r.tick(28);
  expect([r.p.map.get(x,t),r.p.map.get(x,b),sign.show,sign.isVisible(r.p),r.writes.length])
    .toEqual([T.BREAK,T.BREAK,0,false,0]);
  r.p.player.facing=-1;r.tick(1,'attack');r.tick(18);
  expect([r.p.map.get(x,t),r.p.map.get(x,b),sign.isVisible(r.p),r.writes.length])
    .toEqual([T.EMPTY,T.EMPTY,false,1]);
  expect(r.p.save.collected).toEqual([expect.stringMatching(/^wall:r_clay:26,(9|10)$/)]);
  const revived=run(deserialize(r.writes[0]!),'tg');
  revived.p.enter();revived.tick(8);
  expect([revived.p.map.get(x,t),revived.p.map.get(x,b),revived.note(CLAY_TRACE.textTg).isVisible(revived.p),revived.writes.length])
    .toEqual([T.EMPTY,T.EMPTY,false,0]);
  r.tick(32,'left');r.tick(12);
  expect([sign.isVisible(r.p),sign.show>0,r.p.player.onGround]).toEqual([true,true,true]);
  expect([r.p.save.flags,r.p.save.coins,clayImprintKnown(r.p.save),r.writes.length]).toEqual([base,39,false,1]);
  r.tick(10,'jump');expect(sign.isVisible(r.p)).toBe(false);
},85000);
