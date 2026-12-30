import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import type { Action } from '../src/engine/input';
import { RescueShelter } from '../src/game/entities/pamir-relief';
import type { Play } from '../src/game/play';
import { Player } from '../src/game/player';
import type { DialogModal } from '../src/ui/dialog';
import { makeReliefShelter,reliefShelterCheckpoint,RELIEF_SHELTER_LAYOUT as a,RELIEF_SHELTER_MASK,RELIEF_SHELTER_WINCH_GATE as rescued } from '../src/world/expedition-relief-shelter';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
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

test('071 exact atlas footprint exposes each ordinary floor only if paired, no secret or new key',()=>{
  for(const [winch,chasm] of [[false,false],[true,false],[true,true]] as const){
    const d=makeReliefShelter(winch,chasm),{map,ents}=parseRoom(d);
    expect([d.x,d.y,d.w,d.h,d.footprint]).toEqual([15,-8,2,3,RELIEF_SHELTER_MASK]);
    expect(checkRoomShape(d)).toEqual([]);
    const open=[];
    for(const b of boundaries(d))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y,map.get(x,y)]);
    }
    expect(open.sort()).toEqual([
      ...(winch?[6,7,8,9,10].map(y=>[59,y,T.EMPTY]):[]),
      ...(chasm?[6,7,8,9,10].map(y=>[0,y,T.EMPTY]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual(winch?[rescued]:[]);
    expect(ents.filter(e=>e.type==='rescueShelter')).toHaveLength(1);
    expect(ents.filter(e=>e.type==='crystal')).toHaveLength(1);
    expect(ents.some(e=>['coins','lever','secret','enemy'].includes(e.type))).toBe(false);
    for(const xy of [a.start,a.stove,a.crystal])expect(map.get(xy[0],xy[1]+1)).toBe(T.SOLID);
  }
});

function fixture(relief=true) {
  const def=makeReliefShelter(true),map=parseRoom(def).map,player=new Player(),host=new TestHost(map);
  const entity=new RescueShelter(...a.stove);
  const state={
    def,player,input:host.input,modal:null as DialogModal|null,
    save:{flags:relief?{[rescued]:1}:{},coins:46,collected:['legacy']},toastMsg:vi.fn(),autosave:vi.fn(),
    lightLayer:{add:vi.fn()},
  };
  const play=state as unknown as Play;
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      host.input.feed(mask(...keys));
      const dialog=state.modal;
      if(dialog){
        dialog.update(play);
        if(dialog.done)state.modal=null;
      }else{
        player.update(host);entity.update(play);
      }
    }
  };
  const place=(x:number,f:number)=>{player.place(x*TILE-player.body.w/2,f*TILE-player.body.h);tick(5);};
  place(a.start[0]+.5,11);
  const x=()=>player.cx/TILE;
  const f=()=>player.bottom/TILE;
  const stand=(floor:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([floor,true,false]);
  const walk=(to:number,tol=.24)=>{
    for(let i=0;i<55;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(62,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  return {def,map,player,host,entity,state,play,tick,walk,place,stand};
}

test('bare player can skip the side room, or descend, hear the guard, and return without gifts or reading',()=>{
  const j=fixture();const save=structuredClone(j.state.save);
  j.walk(2.5);j.stand(11);
  j.walk(37.5);j.stand(11);
  // A down-only long press, then explicit dry drops at each backed tread.
  j.tick(25,'down');j.tick(8);j.stand(14);
  for(const f of [17,20,23,26]){
    j.tick(2,'down','jump');j.tick(24);j.stand(f);
  }
  j.walk(45.5);j.stand(26);
  expect(j.state.toastMsg).toHaveBeenCalledTimes(1);
  expect(j.state.modal).toBeNull();
  j.entity.lights(j.play);expect(j.state.lightLayer.add).toHaveBeenCalledOnce();
  j.walk(37.5);
  for(const f of [23,20,17,14,11]){
    j.tick(36,'jump');j.tick(12);j.stand(f);
  }
  j.walk(55.5);j.stand(11);
  expect(j.state.save).toEqual(save);
  expect(j.state.autosave).not.toHaveBeenCalled();
  expect(j.host.events).not.toContain('hazard');
});

test('note is a local voluntary interaction, not a checkpoint or reward; no rescue means no guard',()=>{
  const cold=fixture(false);
  cold.place(45.5,26);cold.tick(1,'up');cold.entity.lights(cold.play);
  expect(cold.state.toastMsg).not.toHaveBeenCalled();
  expect(cold.state.lightLayer.add).not.toHaveBeenCalled();
  expect(cold.state.modal).toBeNull();

  const j=fixture();const save=structuredClone(j.state.save);
  j.place(45.5,26);j.tick(1,'up');j.tick(1);
  expect(j.state.modal?.script).toHaveLength(6);
  expect(j.state.modal?.script[0]?.text).toContain('записка');
  expect(j.state.modal?.script.at(-1)?.text).toContain('Дозорный вернулся');
  for(let i=0;i<6;i++){j.tick(10);j.tick(1,'confirm');j.tick(1);j.tick(1,'confirm');}
  expect(j.state.modal).toBeNull();
  expect(j.state.save).toEqual(save);
  expect(j.state.autosave).not.toHaveBeenCalled();
});

test('installed Shelter’s east requires actual rescue; its west is an independent dry passage',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const winch=EXPEDITION.find(r=>r.id==='p_relief_winch')!,shelter=EXPEDITION.find(r=>r.id==='p_relief_shelter')!;
  for(const openings of [previewOpenings(winch,shelter,-1,0),previewOpenings(shelter,winch,2,0)]){
    expect(openings).toHaveLength(4);
    expect(openings.every(o=>!o.verticalTravel&&o.gates.join('|')===rescued)).toBe(true);
  }
  const chasm=EXPEDITION.find(r=>r.id==='p_bridge')!;
  const west=previewOpenings(shelter,chasm,-1,0);
  expect(west).toHaveLength(4);
  expect(west.every(o=>!o.verticalTravel&&o.gates.length===0)).toBe(true);
  const old={flags:{p_watch_route_ready:1,pamir_rope_set:1},bosses:['dark'],abilities:['hook']};
  expect(reliefShelterCheckpoint(old)).toBe('p_relief_winch');
  expect(reliefShelterCheckpoint({...old,flags:{...old.flags,[rescued]:1}})).toBe('p_relief_shelter');
  expect(reliefShelterCheckpoint({...old,abilities:[],flags:{...old.flags,[rescued]:1}})).toBe('p_shrine');
});
