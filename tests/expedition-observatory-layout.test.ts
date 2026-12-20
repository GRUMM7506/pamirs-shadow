import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import type { Action } from '../src/engine/input';
import { Npc,pickTalk } from '../src/game/entities/npcs';
import type { Play } from '../src/game/play';
import { Player,type Ability } from '../src/game/player';
import { newSave } from '../src/game/save';
import { spawnEntity } from '../src/game/spawn';
import type { DialogModal } from '../src/ui/dialog';
import { OBSERVATORY as quest } from '../src/world/observatory';
import {
  makePamirObservatory,OBSERVATORY_LAYOUT as a,OBSERVATORY_MASK,OBSERVATORY_PEAK_GATE,
  OBSERVATORY_HEART,OBSERVATORY_PURSE,OBSERVATORY_SECRET,observatoryCheckpoint,observatoryEavesOpen,
} from '../src/world/expedition-observatory';
import { pamirLeopardWon } from '../src/world/expedition-pamir-peak';
import { boundaries,checkRoomShape,parseRoom,type RoomDef } from '../src/world/room';
import { mask,TestHost } from './helpers';

vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn(),voice:vi.fn()}}));

test('074 exact footprint opens only paired internal Peak cut at the correct atlas height',()=>{
  for(const paired of [false,true]){
    const r=makePamirObservatory(paired),{map,ents}=parseRoom(r);
    expect([r.x,r.y,r.w,r.h,r.footprint]).toEqual([15,-12,4,4,OBSERVATORY_MASK]);
    expect(checkRoomShape(r)).toEqual([]);
    const open=[];
    for(const b of boundaries(r))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y,map.get(x,y)]);
    }
    expect(open).toEqual(paired?[40,41,42,43,44].map(y=>[30,y,T.EMPTY]):[]);
    expect(observatoryEavesOpen(r)).toBe(false);
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual(paired?[OBSERVATORY_PEAK_GATE]:[]);
    for(const xy of [a.start,a.dome,a.marker,a.fresco,a.lookout,a.cache])expect(map.get(xy[0],xy[1]+1)).toBe(T.SOLID);
    expect(ents.find(e=>e.type==='heart')?.key).toBe(OBSERVATORY_HEART);
    expect(ents.find(e=>e.type==='coins')).toMatchObject({key:OBSERVATORY_PURSE,amount:40,purse:true});
    expect(ents.find(e=>e.type==='secret')?.key).toBe(OBSERVATORY_SECRET);
    expect(ents.find(e=>e.type==='fresco')?.id).toBe('pamir_star');
    expect(map.get(63,53)).toBe(T.FAKE);
  }
  expect(pamirLeopardWon({flags:{},bosses:['leopard']})).toBe(true);
  expect(pamirLeopardWon({flags:{'boss:leopard':1},bosses:[]})).toBe(true);
  expect(pamirLeopardWon({flags:{'boss:leopard':-1},bosses:[]})).toBe(false);
});

function fixture(abilities:Ability[]=[],lang='ru') {
  const def=makePamirObservatory(true),map=parseRoom(def).map,player=new Player(),host=new TestHost(map,abilities);
  const save=newSave();save.abilities=[...abilities];
  const state={
    def,player,save,rush:false,input:host.input,modal:null as DialogModal|null,
    game:{settings:{lang}},autosave:vi.fn(),ring:vi.fn(),toastMsg:vi.fn(),parts:{burst:vi.fn()},
    rng:{},
  };
  const ctx=state as unknown as Play,astronom=new Npc(ctx,...a.dome,'astronom');
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      host.input.feed(mask(...keys));
      if(state.modal){
        const modal=state.modal;modal.update(ctx);
        if(modal.done)state.modal=null;
      }else {
        player.update(host);
        if(keys.includes('up'))astronom.update(ctx);
      }
    }
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const stand=(floor:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([floor,true,false]);
  const walk=(to:number,tol=.24)=>{
    for(let i=0;i<55;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(62,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const place=(px:number,floor:number)=>{player.place(px*TILE-player.body.w/2,floor*TILE-player.body.h);tick(5);};
  place(31.5,45);
  return {def,map,player,host,save,state,ctx,astronom,tick,walk,place,stand,x,f};
}
type Fixture=ReturnType<typeof fixture>;

function walkDome(j:Fixture) {
  j.walk(44.5);j.stand(45);
  j.tick(36,'jump');j.tick(12);j.stand(43);
  j.walk(47.6);
  j.tick(6,'jump');j.tick(21,'right','jump');j.tick(35);j.stand(42);
  j.walk(56.5);j.stand(42);
}

test('straight dome visit, fresco floor and reversible original Peak mouth without gifts',()=>{
  const j=fixture();walkDome(j);
  j.walk(66.5);j.stand(42);
  expect(j.save.collected).toEqual([]);
  j.walk(47.5);j.tick(20);j.stand(43);
  j.walk(42.5);j.tick(20);j.stand(45);
  j.walk(31.5);j.stand(45);
  expect(j.host.events).not.toContain('hazard');
});

test('ordinary drops to deliberate optional lookout and concealed vault, ordinary safe climb back',()=>{
  const j=fixture();j.walk(44.5);j.stand(45);
  j.tick(25,'down');j.tick(10);j.stand(48);
  for(const f of [51,54]){j.tick(2,'down','jump');j.tick(24);j.stand(f);}
  j.walk(51.5);j.stand(54);
  j.walk(68.5);j.stand(54);
  expect(j.map.at(j.player.cx,j.player.cy)).toBe(T.FAKE);
  j.walk(44.5);
  for(const f of [51,48,45]){
    j.tick(36,'jump');j.tick(12);j.stand(f);
  }
  j.walk(31.5);j.stand(45);
  expect(j.host.events).not.toContain('hazard');
});

test('actual Farhod quest only with native Hook and Light, only once the player finishes the dialogue',async()=>{
  const j=fixture(['hook','light']);
  walkDome(j);
  expect(j.astronom.near(j.ctx)).toBe(true);
  expect(pickTalk(j.ctx,'astronom')).toMatchObject({key:'talk:q_observatory_start',gift:{quest:'observatory'}});
  expect(j.save.flags[quest.quest]).toBeUndefined();
  j.tick(1,'up');
  await vi.waitFor(()=>expect(j.state.modal?.script).toHaveLength(2));
  expect(j.state.modal?.script[1]?.text).toContain('пока в породе');
  j.tick(12);
  expect(j.save.flags[quest.quest]).toBeUndefined();
  expect(j.state.autosave).not.toHaveBeenCalled();
  expect(pickTalk(j.ctx,'astronom').key).toBe('talk:q_observatory_start');
  for(let i=0;i<2;i++){j.tick(12);j.tick(1,'confirm');j.tick(1);j.tick(1,'confirm');}
  expect(j.state.modal).toBeNull();
  expect(j.save.flags[quest.quest]).toBe(1);
  expect(j.save.flags[quest.shutter]).toBeUndefined();
  expect(j.save.flags[quest.beacon]).toBeUndefined();
  expect(j.save.flags['design:lens']).toBeUndefined();
  expect(j.state.autosave).toHaveBeenCalledOnce();
  expect(pickTalk(j.ctx,'astronom').key).not.toBe('talk:q_observatory_start');
  for(const a of [['hook'],['light']] as Ability[][]){
    const no=fixture(a);
    expect(pickTalk(no.ctx,'astronom').gift?.quest).not.toBe('observatory');
  }
  const unbuilt=fixture(['hook','light'],'en');
  unbuilt.save.flags['talk:q_observatory_start']=1; // A legacy partial read is not a completed offer.
  expect(pickTalk(unbuilt.ctx,'astronom').lines[1]?.[1]).toContain('still sealed');
  unbuilt.state.def={...unbuilt.def,footprint:undefined};
  expect(pickTalk(unbuilt.ctx,'astronom').gift?.quest).not.toBe('observatory');
});

test('native pickup bodies credit the old heart and purse IDs exactly once and restore old claims',()=>{
  const j=fixture();
  const heart=j.def.ents!.find(e=>e.type==='heart')!,purse=j.def.ents!.find(e=>e.type==='coins')!;
  const h=spawnEntity(heart,j.ctx)!,p=spawnEntity(purse,j.ctx)!;
  j.walk(44.5);j.tick(25,'down');j.tick(10);
  for(const f of [51,54]){j.tick(2,'down','jump');j.tick(24);j.stand(f);}
  j.walk(51.5);
  expect(Math.abs(j.player.cx-h.cx)).toBeLessThan(8);
  h.onTouch(j.ctx);h.onTouch(j.ctx);
  expect(j.save.heartShards).toBe(1);
  const before=j.save.coins;
  j.walk(68.5);
  expect(Math.abs(j.player.cx-p.cx)).toBeLessThan(8);
  p.onTouch(j.ctx);p.onTouch(j.ctx);
  expect(j.save.coins).toBe(before+40);
  expect(j.save.collected).toEqual([OBSERVATORY_HEART,OBSERVATORY_PURSE]);
  expect(spawnEntity(heart,j.ctx)).toBeNull();
  expect(spawnEntity(purse,j.ctx)).toBeNull();
  expect(j.state.autosave).toHaveBeenCalledTimes(2);
});

test('real Peak Observatory opening reciprocates actual victory; old unproved room address never awards it',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const peak=EXPEDITION.find(r=>r.id==='p_peak')!,obs=EXPEDITION.find(r=>r.id==='p_star')!;
  const winch=EXPEDITION.find(r=>r.id==='p_relief_winch')!;
  for(const apertures of [previewOpenings(peak,obs,7,0),previewOpenings(obs,peak,0,2)]){
    expect(apertures).toHaveLength(4);
    expect(apertures.every(o=>!o.verticalTravel&&o.gates.join('|')===OBSERVATORY_PEAK_GATE)).toBe(true);
  }
  expect(previewOpenings(winch,obs,0,-1)).toEqual([]);
  expect(previewOpenings(obs,winch,2,4)).toEqual([]);
  const proof={abilities:['hook'],bosses:['dark'],flags:{p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1}};
  expect(observatoryCheckpoint(proof)).toBe('p_peak');
  expect(observatoryCheckpoint({...proof,bosses:['dark','leopard']})).toBe('p_star');
  expect(observatoryCheckpoint({...proof,flags:{...proof.flags,'boss:leopard':1}})).toBe('p_star');
});

test('both authored shutters accept historic victories without broadening the archive gate',async()=>{
  const { gateOpen }=await import('../src/game/entities/mech');
  const { makePamirPeak }=await import('../src/world/expedition-pamir-peak');
  const testGate=(def:RoomDef,
    flags:Record<string,number>,bosses:string[])=>{
    return gateOpen({def,save:{flags,bosses}} as unknown as Play,OBSERVATORY_PEAK_GATE);
  };
  for(const def of [makePamirPeak(true,false,true),makePamirObservatory(true)]){
    expect(testGate(def,{},['leopard'])).toBe(true);
    expect(testGate(def,{'boss:leopard':1},[])).toBe(true);
    expect(testGate(def,{'boss:leopard':-1},[])).toBe(false);
    expect(testGate(def,{},[])).toBe(false);
  }
  expect(testGate({...makePamirObservatory(true),footprint:undefined},{},['leopard'])).toBe(false);
});
