import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {PotterRest,PotterRestDialog} from '../src/game/entities/potter-rest';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {CLAY_IMPRINT} from '../src/story/expedition-clay';
import {DYE_LINING_COPY} from '../src/story/expedition-dye';
import {REST_WORDS,restPrints} from '../src/story/expedition-rest';
import {restAllows,restCheckpointFallback,restCheckpointReady,restCrossing,restLinked} from '../src/story/expedition-rest-route';
import {vaultGateProof,vaultLowerGrilleMounted} from '../src/story/expedition-vault-route';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {MARKET} from '../src/world/expedition-market';
import {LINE_ROOM} from '../src/world/line-route';
import {THRESHOLD} from '../src/world/panjakent-threshold';
import {REST_GATE,REST_LAYOUT as R,REST_ROOM} from '../src/world/rest-route';
import {VAULT_LAYOUT,VAULT_ROOM,VAULT_WORKSHOP_OPEN} from '../src/world/vault-route';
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
  const s=newSave();s.room=REST_ROOM;s.saveId='c_roof';
  s.visited=['c_roof',LINE_ROOM,VAULT_ROOM,REST_ROOM];
  s.flags={[THRESHOLD.witnessed]:1};s.coins=37;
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

function scene(p:Play):PotterRestDialog{
  if(!(p.modal instanceof PotterRestDialog))throw new Error('missing seated pottery reading');
  return p.modal;
}

function finish(r:ReturnType<typeof run>):void{
  for(let page=0;page<2;page++){
    r.tick(12);r.tick(1,'confirm');r.tick(1);r.tick(1,'confirm');
  }
}

test('the only native Rest hatch needs actual threshold testimony on both faces, never the workshop or prints',()=>{
  const rest=getRoom(REST_ROOM)!,vault=getRoom(VAULT_ROOM)!;
  expect(restLinked(rest,vault)).toBe(true);
  expect(restCrossing(vault,rest,'d',14)).toBe(true);
  expect(restCrossing(rest,vault,'u',14)).toBe(true);
  expect(restCrossing(rest,vault,'d',14)).toBe(false);
  expect(restCrossing(rest,vault,'u',17)).toBe(false);
  expect(roomInfos().get(REST_ROOM)?.doors.map(d=>d.to)).toEqual([VAULT_ROOM]);
  expect(travelStops([REST_ROOM]).some(d=>d.id===REST_ROOM)).toBe(false);
  const s=slot(),r=run(s);
  for(const [id,[left,,y]] of [[VAULT_ROOM,R.vault.vault],[REST_ROOM,R.vault.rest]] as const){
    r.at(id,id===VAULT_ROOM?VAULT_LAYOUT.start:R.start);
    const gate=r.p.ents.find(e=>e instanceof Gate&&e.flag===REST_GATE&&e.x===left*TILE&&e.y===y*TILE);
    if(!(gate instanceof Gate))throw new Error('missing mounted Rest threshold');
    s.flags={[VAULT_WORKSHOP_OPEN]:1,[CLAY_IMPRINT]:1,[DYE_LINING_COPY]:1,[THRESHOLD.lifted]:1};
    expect(gate.isOpen(r.p)).toBe(false);
    for(const value of [0,-1,Infinity,'1']){
      s.flags[THRESHOLD.witnessed]=value as number;
      expect([restAllows(s),gate.isOpen(r.p)]).toEqual([false,false]);
    }
    s.flags={[THRESHOLD.witnessed]:true as unknown as number};
    expect(gate.isOpen(r.p)).toBe(true);
  }
  expect(vaultLowerGrilleMounted(vault)).toBe(true);
  const [x,y]=R.workshopGrille;
  expect(vaultGateProof(vault,VAULT_WORKSHOP_OPEN,s,[x,y])).toBe(false);
  s.flags[VAULT_WORKSHOP_OPEN]=true as unknown as number;
  expect(vaultGateProof(vault,VAULT_WORKSHOP_OPEN,s,[x,y])).toBe(true);
  const badGrille={...vault,rows:vault.rows.slice()};
  badGrille.rows[y]=badGrille.rows[y]!.slice(0,x)+'#'+badGrille.rows[y]!.slice(x+1);
  expect(vaultGateProof(badGrille,VAULT_WORKSHOP_OPEN,s,[x,y])).toBe(false);
  const badInbound={...rest,rows:rest.rows.slice()};
  badInbound.rows[1]=badInbound.rows[1]!.slice(0,13)+'#'+badInbound.rows[1]!.slice(14);
  expect(restLinked(badInbound,vault)).toBe(false);
  expect(restCheckpointReady(s,rest,vault)).toBe(true);
  expect(restCheckpointReady(s,badInbound,vault)).toBe(false);
  const missingVisit={...s,visited:[VAULT_ROOM,LINE_ROOM]};
  expect(restCheckpointReady(missingVisit,rest,vault)).toBe(false);
  expect(restCheckpointFallback(missingVisit,rest,vault)).toBe(VAULT_ROOM);
  const market=getRoom('r_market')!;
  expect(market.ents?.filter(e=>e.type==='marketMeasure'&&e.part==='zarrina').map(e=>[e.x,e.y])).toEqual([[...MARKET.zarrina]]);
  expect(rest.ents?.some(e=>e.type==='save'||e.type==='npc'||e.part==='zarrina')).toBe(false);
},85000);

test('no-kit native drop and return use the same real Rest opening without opening the earned shelf',()=>{
  const s=slot();s.saveId='c_roof';s.visited=[LINE_ROOM,VAULT_ROOM];
  const r=run(s);
  r.at(VAULT_ROOM,VAULT_LAYOUT.start);
  r.place(14.5,31); // Final grounded service lip; the geometry tests traverse the full bypass.
  expect(r.p.map.get(14,31)).toBe(T.ONEWAY);
  r.tick(1,'down','jump');r.until(()=>r.p.def.id===REST_ROOM,50);
  r.tick(32);
  expect([r.p.player.inWater,r.p.save.visited.includes(REST_ROOM),r.p.ents.some(e=>e instanceof PotterRest)])
    .toEqual([false,true,true]);
  r.place(14.5,3);r.until(()=>r.p.def.id===VAULT_ROOM,45,'jump');
  r.tick(35);
  expect([r.p.hp,r.p.player.bottom/TILE,r.p.save.abilities,r.p.save.flags,r.p.save.saveId])
    .toEqual([5,31,[],{[THRESHOLD.witnessed]:1},'c_roof']);
  const stale=run({...slot(),visited:[LINE_ROOM,VAULT_ROOM]});
  stale.p.enter();stale.tick(8);
  expect([stale.p.def.id,stale.p.player.onGround,stale.p.save.flags]).toEqual([VAULT_ROOM,true,{[THRESHOLD.witnessed]:1}]);
},85000);

test('actual grounded rest can be canceled or fully read, reflects four established receipt combinations and writes nothing',()=>{
  const s=slot(),r=run(s);
  r.p.enter();r.tick(10);
  expect([r.p.def.id,r.p.player.bottom/TILE,r.p.player.onGround]).toEqual([REST_ROOM,11,true]);
  r.place(R.bench[0]+.5,11);
  r.p.hp=3;r.p.light=.27;
  r.tick(6,'jump');r.tick(1,'up');r.tick(50);
  expect(r.p.modal).toBeNull();

  for(const [clay,lining,state] of [[-1,'1','none'],[true,0,'clay'],[0,true,'lining'],[1,1,'both']] as const){
    const flags={[THRESHOLD.witnessed]:1,[CLAY_IMPRINT]:clay as number,[DYE_LINING_COPY]:lining as number};
    s.flags=flags;
    expect(restPrints(s)).toBe(state);
    r.up();expect([r.p.player.state,r.p.player.cx/TILE]).toEqual(['sit',22.125]);
    expect(scene(r.p).script.map(l=>l.text)).toEqual([REST_WORDS.en.note,REST_WORDS.en[state]]);
    if(state==='none'){r.tick(1,'down');r.tick(1);}
    else finish(r);
    expect([r.p.modal,r.p.player.state,r.p.hp,r.p.light,r.writes.length,s.flags,s.coins,s.collected,s.saveId])
      .toEqual([null,'normal',3,.27,0,flags,37,[],'c_roof']);
  }
  const tg=run(deserialize(serialize(s)),'tg');
  tg.p.enter();tg.tick(8);tg.place(R.bench[0]+.5,11);tg.up();
  expect(scene(tg.p).script.map(l=>l.text)).toEqual([REST_WORDS.tg.note,REST_WORDS.tg.both]);
  tg.tick(1,'back');tg.tick(1);
  expect([tg.p.modal,tg.p.player.state,tg.writes.length,tg.p.save.saveId]).toEqual([null,'normal',0,'c_roof']);
},85000);
