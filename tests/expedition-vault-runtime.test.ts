import {REST_GATE,REST_ROOM} from '../src/world/rest-route';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {VaultWorkshop} from '../src/game/entities/vault-workshop';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {LINE_SHADOW_TRACE} from '../src/story/expedition-line';
import {VAULT_EXPOSURE,VAULT_WORDS,vaultWorkshopOpened} from '../src/story/expedition-vault';
import {vaultAllows,vaultCheckpointFallback,vaultCheckpointReady,vaultCrossing,vaultLinked,vaultWorkshopMounted} from '../src/story/expedition-vault-route';
import {DialogModal} from '../src/ui/dialog';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {HOME} from '../src/world/flooded-home';
import {LINE_ROOM} from '../src/world/line-route';
import {THRESHOLD} from '../src/world/panjakent-threshold';
import {SOGD_SHUTTERS} from '../src/world/sogd-shutters';
import {VAULT_GATE,VAULT_LAYOUT as V,VAULT_ROOM,VAULT_WORKSHOP_OPEN} from '../src/world/vault-route';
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
  const s=newSave();s.room=s.saveId=VAULT_ROOM;
  s.visited=['c_roof',LINE_ROOM,VAULT_ROOM];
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

const C=V.challenge;

function actor(p:Play):VaultWorkshop{
  const workshop=p.ents.find(e=>e instanceof VaultWorkshop);
  if(!(workshop instanceof VaultWorkshop))throw new Error('missing native Vault actor');
  return workshop;
}

function walkTo(r:ReturnType<typeof run>,x:number):void{
  const q=r.p.player;
  for(let i=0;i<270;i++){
    if(Math.abs(q.cx/TILE-x)<.32&&q.onGround&&Math.abs(q.body.vx)<.38)return;
    const dx=x-q.cx/TILE;
    if(Math.abs(dx)<.30)r.tick(1);
    else r.tick(1,dx<0?'left':'right');
  }
  throw new Error('native walk failed: '+q.cx/TILE+'/'+q.bottom/TILE+' to '+x);
}

function firstGrip(r:ReturnType<typeof run>):void{
  r.place(99.5,11); // Controlled start on the real ordinary lip, not inside a wall.
  r.tick(5);
  r.tick(1,'down','jump');
  r.tick(20,'left');
}

function twoGripsAndExit(r:ReturnType<typeof run>):void{
  firstGrip(r);
  expect([r.p.player.wallDir,actor(r.p).gripMask]).toEqual([-1,1]);
  r.tick(45,'right','jump');
  expect([r.p.player.wallDir,actor(r.p).gripMask]).toEqual([1,3]);
  r.tick(1,'right');r.tick(18,'right','jump');
  r.tick(1,'right');r.tick(27,'right','jump');
  walkTo(r,107.65);walkTo(r,106.5);
  expect([r.p.player.bottom/TILE,r.p.player.facing,actor(r.p).armed]).toEqual([11,-1,true]);
}

test('Vault keeps its strictly witnessed old seam and the new Rest hatch has its own physical mount',()=>{
  const r=run(),s=r.p.save,v=getRoom(VAULT_ROOM)!,l=getRoom(LINE_ROOM)!;
  expect(vaultLinked(v,l)).toBe(true);
  expect(vaultWorkshopMounted(v)).toBe(true);
  expect(vaultCrossing(v,l,'r',8)).toBe(true);
  expect(vaultCrossing(l,v,'l',8)).toBe(true);
  expect(vaultCrossing(l,v,'l',11)).toBe(false);
  const [a,b,y]=V.rest;
  expect(v.rows[y]?.slice(a,b+1)).toBe('....');
  expect(v.rows[y-2]?.slice(a,b+1)).toBe('====');
  expect(v.ents?.find(e=>e.type==='gate'&&e.x===a&&e.y===y)).toMatchObject({w:b-a+1,h:1,flag:REST_GATE});
  expect(roomInfos().get(VAULT_ROOM)?.doors.map(e=>e.to).sort()).toEqual([LINE_ROOM,REST_ROOM].sort());
  expect(travelStops([VAULT_ROOM]).some(e=>e.id===VAULT_ROOM)).toBe(false);
  const workshopPos=C.gate;
  for(const [room,[x,y]] of [[v,V.line.vault],[l,V.line.line]] as const){
    r.at(room.id,room===v?V.start:[4,10]);
    const gate=r.p.ents.find(e=>e instanceof Gate&&e.flag===VAULT_GATE&&e.x===x*TILE&&e.y===y*TILE);
    if(!(gate instanceof Gate))throw new Error('missing native Vault seam shutter');
    s.flags={[LINE_SHADOW_TRACE]:1,[VAULT_WORKSHOP_OPEN]:1,[THRESHOLD.lifted]:1,[HOME.kitchen]:1,[SOGD_SHUTTERS]:1};
    expect([vaultAllows(s),gate.isOpen(r.p)]).toEqual([false,false]);
    for(const value of [-1,0,Infinity,'1']){
      s.flags[THRESHOLD.witnessed]=value as number;
      expect(gate.isOpen(r.p)).toBe(false);
    }
    s.flags[THRESHOLD.witnessed]=true as unknown as number;
    expect(gate.isOpen(r.p)).toBe(true);
  }
  r.at(VAULT_ROOM,V.start);
  const local=r.p.ents.find(e=>e instanceof Gate&&e.flag===VAULT_WORKSHOP_OPEN&&e.x===workshopPos[0]*TILE);
  if(!(local instanceof Gate))throw new Error('missing optional local workshop shutter');
  s.flags={[THRESHOLD.witnessed]:1,[VAULT_WORKSHOP_OPEN]:-1};
  expect(local.isOpen(r.p)).toBe(false);
  s.flags={[VAULT_WORKSHOP_OPEN]:true as unknown as number};
  expect(local.isOpen(r.p)).toBe(true);
  expect(vaultCheckpointReady(s,v,l)).toBe(false);
  s.flags[THRESHOLD.witnessed]=1;
  expect(vaultCheckpointReady(s,v,l)).toBe(true);
  expect(vaultCheckpointReady({...s,visited:[LINE_ROOM]},v,l)).toBe(false);
  expect(vaultCheckpointFallback({...s,visited:[LINE_ROOM]},v,l)).toBe(LINE_ROOM);
  const stale=run({...slot(),visited:[LINE_ROOM]});stale.p.enter();stale.tick(8);
  expect([stale.p.def.id,stale.p.player.onGround,vaultWorkshopOpened(stale.p.save)])
    .toEqual([LINE_ROOM,true,false]);
},85000);

test('genuine no-gear native round trip reaches the dry vault without opening the workshop',()=>{
  const s=slot();s.visited=[LINE_ROOM];
  const r=run(s);
  r.at(LINE_ROOM,[4,10]);
  r.until(()=>r.p.def.id===VAULT_ROOM,90,'left');
  walkTo(r,107.6);
  expect([r.p.player.bottom/TILE,actor(r.p).gripMask,r.p.save.visited.includes(VAULT_ROOM)])
    .toEqual([11,0,true]);
  r.until(()=>r.p.def.id===LINE_ROOM,130,'right');
  expect([r.p.hp,r.p.player.inWater,r.p.save.coins,r.p.save.flags,r.p.save.abilities])
    .toEqual([5,false,37,{[THRESHOLD.witnessed]:1},[]]);
},85000);

test('true two-wall route and correctly aimed steady Light open a real walkable local workshop once',()=>{
  const powerless=run();powerless.at(VAULT_ROOM,V.start);firstGrip(powerless);
  expect([actor(powerless.p).gripMask,powerless.p.player.wallDir]).toEqual([0,0]);
  const one=slot();one.abilities=['wall','light'];
  const single=run(one);single.at(VAULT_ROOM,V.start);firstGrip(single);single.tick(12,'left','light');
  expect(actor(single.p).gripMask).toBe(1);
  expect(single.writes).toHaveLength(0);
  const cold=run(deserialize(serialize(one)));cold.p.enter();cold.tick(8);
  expect([cold.p.def.id,actor(cold.p).gripMask,vaultWorkshopOpened(cold.p.save)]).toEqual([VAULT_ROOM,0,false]);
  single.tick(160);expect(actor(single.p).gripMask).toBe(0); // real low catch resets

  const s=slot();s.abilities=['wall','light'];
  const r=run(s);r.at(VAULT_ROOM,V.start);twoGripsAndExit(r);
  const a=actor(r.p);
  const state=()=>[a.exposure,vaultWorkshopOpened(s),r.writes.length];
  expect(state()).toEqual([0,false,0]);
  walkTo(r,107.1);expect(r.p.player.facing).toBe(1);
  r.tick(31,'light');expect(state()).toEqual([0,false,0]);
  walkTo(r,106.4);expect(r.p.player.facing).toBe(-1);
  r.p.light=0;
  r.tick(29,'light');expect(state()).toEqual([0,false,0]);
  r.p.light=1;
  r.tick(1);r.tick(VAULT_EXPOSURE-1,'light');
  expect(a.exposure).toBe(VAULT_EXPOSURE-1);
  r.tick(1);expect(state()).toEqual([0,false,0]);
  // Blocking real masonry breaks the whole left ray even after both contacts.
  for(let y=8;y<=10;y++)r.p.map.set(101,y,T.SOLID);
  r.tick(31,'light');expect(state()).toEqual([0,false,0]);
  for(let y=8;y<=10;y++)r.p.map.set(101,y,T.EMPTY);
  r.tick(1);r.tick(VAULT_EXPOSURE,'light');
  expect(state()).toEqual([0,true,1]);
  expect(r.p.toast?.text).toBe(VAULT_WORDS.en.open);
  r.tick(38,'light');expect(r.writes).toHaveLength(1);
  // Actual native horizontal input now passes through the former collision at x93.
  walkTo(r,C.workshop[0]+.5);r.up();
  if(!(r.p.modal instanceof DialogModal))throw new Error('no useful reading on upper platform');
  expect([r.p.modal.script[0]?.text,s.flags,s.coins,s.collected,r.p.hp,r.writes.length]).toEqual([
    VAULT_WORDS.en.tool,{[THRESHOLD.witnessed]:1,[VAULT_WORKSHOP_OPEN]:1},37,[],5,1,
  ]);

  const archived=run(deserialize(r.writes[0]!),'tg');archived.p.enter();archived.tick(8);
  expect([vaultWorkshopOpened(archived.p.save),actor(archived.p).gripMask]).toEqual([true,0]);
  walkTo(archived,C.workshop[0]+.5);archived.up();
  if(!(archived.p.modal instanceof DialogModal))throw new Error('saved true shelf not available');
  expect([archived.p.modal.script[0]?.text,archived.writes.length]).toEqual([VAULT_WORDS.tg.tool,0]);
},85000);
