import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import type { Action } from '../src/engine/input';
import { ReturnVane, ReturnWindow } from '../src/game/entities/pamir-return';
import type { Play } from '../src/game/play';
import { Player,type Ability } from '../src/game/player';
import { DialogModal } from '../src/ui/dialog';
import { PAMIR_RETURN as R } from '../src/world/pamir-return';
import {
  makePamirReturnVane,returnVaneCheckpoint,returnVaneHasClearPull,RETURN_VANE_LAYOUT as a,RETURN_VANE_MASK,RETURN_VANE_WINCH_GATE as rescue,
} from '../src/world/expedition-return-vane';
import { validateWorld } from '../src/world/validator';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask, TestHost } from './helpers';

vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn(),voice:vi.fn()}}));

test('070 exact footprint exposes only the paired Winch face; Saddle, Turn and roofs are stone',()=>{
  for(const paired of [true,false]){
    const d=makePamirReturnVane(paired),{map,ents}=parseRoom(d);
    expect([d.x,d.y,d.w,d.h,d.footprint]).toEqual([19,-7,4,2,RETURN_VANE_MASK]);
    expect(checkRoomShape(d)).toEqual([]);
    const open=[];
    for(const b of boundaries(d))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y,map.get(x,y)]);
    }
    expect(open).toEqual(paired?[6,7,8,9,10].map(y=>[0,y,T.EMPTY]):[]);
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual(paired?[rescue]:[]);
    expect(ents.filter(e=>e.type==='returnVane')).toHaveLength(1);
    expect(ents.filter(e=>e.type==='returnWindow')).toHaveLength(1);
    expect(ents.some(e=>e.type==='coins'||e.type==='lever'||e.type==='save')).toBe(false);
    for(const pos of [a.start,a.window])expect(map.get(pos[0],pos[1]+1)).toBe(T.SOLID);
    for(let x=a.catch[0];x<=a.catch[1];x++)expect(map.get(x,a.catch[2])).toBe(T.SOLID);
  }
});

function fixture(abilities:Ability[]=['hook'],rescued=true) {
  const d=makePamirReturnVane(true),map=parseRoom(d).map,player=new Player(),h=new TestHost(map,abilities);
  const vane=new ReturnVane(...a.ring),window=new ReturnWindow(...a.window);
  h.anchors=()=>[{x:vane.cx,y:vane.cy,active:true}];
  const state={
    player,def:d,rush:false,time:0,save:{flags:rescued?{[rescue]:1} as Record<string,number>:{},coins:25,collected:['legacy']},
    map,input:h.input,modal:null as DialogModal|null,has:(ab:Ability)=>h.has(ab),autosave:vi.fn(),toastMsg:vi.fn(),
  };
  const play=state as unknown as Play;
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));
      if(state.modal){
        const modal=state.modal;modal.update(play);
        if(modal.done)state.modal=null;
      }else{
        state.time++;player.update(h);vane.update(play);window.update(play);
      }
    }
  };
  const place=(x:number,f:number)=>{player.place(x*TILE-player.body.w/2,f*TILE-player.body.h);tick(5);};
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const walk=(to:number,tol=.24)=>{
    for(let i=0;i<55;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(62,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const stand=(floor:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([floor,true,false]);
  place(a.start[0]+.5,11);
  return {d,map,h,player,vane,window,state,play,tick,place,x,f,walk,stand};
}

test('real red ring uses the owned native Thread and dry catch; walking and blocked pull cannot raise it',()=>{
  const j=fixture();j.walk(a.launch[0]);j.stand(a.launch[1]);
  expect(j.player.aimAnchor(j.h)).toMatchObject({x:j.vane.cx,y:j.vane.cy});
  expect(returnVaneHasClearPull(j.map,j.player.cx,j.player.cy,j.vane.cx,j.vane.cy)).toBe(true);
  j.tick(1,'dash');expect(j.player.state).toBe('hook');
  j.tick(70);
  expect(j.state.save.flags).toMatchObject({[R.raised]:1,[rescue]:1});
  expect(j.state.save.flags[R.sent]).toBeUndefined();
  expect(j.state.autosave).toHaveBeenCalledTimes(1);
  expect(j.player.onGround).toBe(true);
  expect(j.h.events).toContain('hook');
  expect(j.h.events).not.toContain('hazard');

  const blocked=fixture();
  blocked.map.set(22,7,T.SOLID);
  expect(returnVaneHasClearPull(blocked.map,21.95*TILE,7.5*TILE,blocked.vane.cx,blocked.vane.cy)).toBe(false);
  const p=blocked.player;
  p.place(21.95*TILE-p.body.w/2,7.5*TILE-p.body.h/2);
  p.state='hook';p.hookTarget={x:blocked.vane.cx,y:blocked.vane.cy};
  blocked.vane.update(blocked.play);
  expect(blocked.state.save.flags[R.raised]).toBeUndefined();
  expect(blocked.state.autosave).not.toHaveBeenCalled();

  const unowned=fixture([]);unowned.walk(a.launch[0]);unowned.tick(3,'dash');unowned.tick(60);
  expect(unowned.state.save.flags[R.raised]).toBeUndefined();
  const unrescued=fixture(['hook'],false);unrescued.state.save.flags[rescue]=-1;unrescued.walk(a.launch[0]);unrescued.tick(3,'dash');unrescued.tick(70);
  expect(unrescued.state.save.flags[R.raised]).toBeUndefined();
});

test('the native window checks the flag, saves only after the fourth dialogue beat, and stays done on revisit',()=>{
  const j=fixture();j.place(a.window[0]+.5,9);
  j.tick(1,'up');j.tick(3);expect(j.state.modal).toBeNull();
  expect(j.state.save.flags[R.sent]).toBeUndefined();
  j.state.save.flags[R.raised]=-1;
  j.tick(1,'up');j.tick(3);expect(j.state.modal).toBeNull();
  j.state.save.flags[R.raised]=1; // Test only window behavior; native acquisition has its own fixture above.
  j.tick(1,'up');j.tick(2);
  expect(j.state.modal?.script).toHaveLength(4);
  expect(j.state.save.flags[R.sent]).toBeUndefined();
  j.state.modal=null; // Interrupted session before last confirm has no durable report.
  j.tick(9);j.tick(1,'up');
  for(let i=0;i<4;i++){
    j.tick(10);j.tick(1,'confirm');j.tick(1);j.tick(1,'confirm');
  }
  expect(j.state.modal).toBeNull();
  expect(j.state.save).toMatchObject({flags:{[R.sent]:1,[R.raised]:1,[rescue]:1},coins:25,collected:['legacy']});
  expect(j.state.autosave).toHaveBeenCalledTimes(1);
  expect(j.state.toastMsg.mock.lastCall?.[0]).not.toContain('Пик');
  j.tick(3);j.tick(1,'up');expect(j.state.modal).toBeNull();
  expect(j.state.autosave).toHaveBeenCalledTimes(1);
});

test('from the station landing: missed release to the catch, report via native Hook and dry return to gate',()=>{
  const j=fixture();
  j.walk(17.5);j.stand(11);
  j.walk(21.5);j.tick(15);j.stand(15);
  expect(j.state.save.flags[R.raised]).toBeUndefined();
  j.walk(19.5);j.tick(36,'jump');j.tick(12);j.stand(13);
  j.tick(7,'jump');j.tick(27,'left','jump');j.tick(33);j.stand(11);
  j.walk(a.launch[0]);j.tick(1,'dash');
  for(let i=0;i<50&&j.player.state==='hook';i++)j.tick(1);
  expect(j.state.save.flags[R.raised]).toBe(1);
  j.tick(30,'right');j.tick(15);
  if(j.f()===12){
    j.walk(28.7);j.tick(8,'jump');j.tick(26,'right','jump');j.tick(30);
  }
  j.stand(9);j.walk(35.5);
  j.tick(1,'up');j.tick(3);
  expect(j.state.modal?.script).toHaveLength(4);
  for(let i=0;i<4;i++){j.tick(10);j.tick(1,'confirm');j.tick(1);j.tick(1,'confirm');}
  expect(j.state.save.flags[R.sent]).toBe(1);

  j.walk(27.5);j.tick(22);j.stand(12);
  j.walk(21.5);j.tick(15);j.stand(15);
  j.walk(19.5);j.tick(36,'jump');j.tick(12);j.stand(13);
  j.tick(7,'jump');j.tick(27,'left','jump');j.tick(33);j.stand(11);
  j.walk(2.5);j.stand(11);
  expect(j.h.events).not.toContain('hazard');
  expect(j.state.autosave).toHaveBeenCalledTimes(2);
});

test('returned old slot only keeps a lawful room, preserving owned Hook and the historic Dark fact',()=>{
  const prior={flags:{p_watch_route_ready:1,pamir_rope_set:1},bosses:['dark'],abilities:['hook']};
  expect(returnVaneCheckpoint(prior)).toBe('p_relief_winch');
  expect(returnVaneCheckpoint({...prior,flags:{...prior.flags,[rescue]:1}})).toBe('p_return_vane');
  expect(returnVaneCheckpoint({...prior,abilities:[],flags:{...prior.flags,[rescue]:1}})).toBe('p_shrine');
});

test('bounded authored validator acquires report through a visible Hook node, not a trajectory touch or missing gift',()=>{
  const raw=makePamirReturnVane();
  const run=(hook:boolean,blocked:boolean)=>{
    const rows=[...raw.rows];
    if(blocked)for(const [x,y] of [[22,6],[23,6],[24,6],[22,7],[24,7],[22,8],[23,8],[24,8]] as const)
      rows[y]=rows[y]!.slice(0,x)+'#'+rows[y]!.slice(x+1);
    const ents=[...raw.ents!,{type:'lever',x:7,y:10,flag:rescue},...(hook?[{type:'shrine',x:10,y:10,ability:'hook'}]:[])];
    return validateWorld([{...raw,ents,rows}]);
  };
  const expected=[`flag:${R.raised} (${raw.id})`,`flag:${R.sent} (${raw.id})`];
  const good=run(true,false);
  expect(good.errors).toEqual([]);
  expect(good.order.filter(k=>expected.includes(k))).toEqual(expected);
  for(const [hook,blocked] of [[false,false],[true,true]] as const){
    const no=run(hook,blocked);
    expect(no.order.some(k=>expected.includes(k))).toBe(false);
    expect(no.errors).toEqual(expect.arrayContaining([
      `Ключ недостижим: flag:${R.raised} в ${raw.id}`,`Ключ недостижим: flag:${R.sent} в ${raw.id}`,
    ]));
  }
});

test('installed Vane and Winch keep their rescued passage; Copper roof is separate and Turn stays stone',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const vane=EXPEDITION.find(r=>r.id==='p_return_vane')!;
  const winch=EXPEDITION.find(r=>r.id==='p_relief_winch')!;
  const turn=EXPEDITION.find(r=>r.id==='p_turn')!;
  const copper=EXPEDITION.find(r=>r.id==='p_copper')!;
  const {PAMIR_COPPER_EXIT_GATE}=await import('../src/world/copper-route');
  for(const openings of [previewOpenings(winch,vane,2,1),previewOpenings(vane,winch,-1,0)]){
    expect(openings).toHaveLength(4);
    expect(openings.every(o=>!o.verticalTravel&&o.gates.join('|')===rescue)).toBe(true);
  }
  const gm=parseRoom(turn).map,vm=parseRoom(vane).map;
  for(const y of [6,7,8,9,10])expect(gm.get(60,y)).toBe(T.SOLID);
  for(const y of [23,24,25,26,27])expect(vm.get(119,y)).toBe(T.SOLID);
  expect(previewOpenings(vane,turn,4,1)).toEqual([]);
  expect(previewOpenings(turn,vane,1,0)).toEqual([]);
  const old=makePamirReturnVane(true,true),om=parseRoom(old).map;
  expect(copper.secret).toBe(true);
  for(let x=43;x<=46;x++)expect([om.get(x,0),vm.get(x,0),vm.get(x,1),vm.get(x,3),vm.get(x,6),vm.get(x,8)]).toEqual([T.SOLID,T.EMPTY,T.EMPTY,T.ONEWAY,T.ONEWAY,T.ONEWAY]);
  expect(vane.ents?.filter(e=>e.flag!==PAMIR_COPPER_EXIT_GATE)).toEqual(old.ents);
  expect(vane.ents?.filter(e=>e.flag===PAMIR_COPPER_EXIT_GATE)).toEqual([{type:'gate',x:43,y:0,w:4,h:1,flag:PAMIR_COPPER_EXIT_GATE,style:'stone'}]);
  expect(previewOpenings(vane,copper,1,-1)).toEqual([]);
  const reverse=previewOpenings(copper,vane,0,2);
  expect(reverse).toHaveLength(3);
  expect(reverse.every(o=>o.verticalTravel&&o.gates.length===1&&o.gates[0]===PAMIR_COPPER_EXIT_GATE)).toBe(true);
});
