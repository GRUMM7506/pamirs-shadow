import { expect,test,vi } from 'vitest';
import { sound } from '../src/audio/sound';
import { TILE } from '../src/config';
import type { Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import { Hopper } from '../src/game/entities/enemies';
import type { Play } from '../src/game/play';
import { Player,type Ability } from '../src/game/player';
import { makeTugaiEdge,TUGAI_EDGE_GATE,TUGAI_EDGE_LAYOUT as a,TUGAI_EDGE_MASK } from '../src/world/expedition-tugai-edge';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,TestHost } from './helpers';
import {TUGAI_CITY_RETURN_GATE} from '../src/world/tugai-city-return';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

function setup(abilities:Ability[]=[],cityLink=false){
  const def=makeTugaiEdge(true,cityLink),{map}=parseRoom(def),player=new Player(),host=new TestHost(map,abilities);
  const ctx={def,map,player,ents:[],save:{flags:{},ngPlus:0},parts:{burst:vi.fn()},rng:{}} as unknown as Play;
  let enemy:Hopper|null=null;
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){host.input.feed(mask(...keys));player.update(host);enemy?.update(ctx);}
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const stand=(value:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([value,true,false]);
  const walk=(to:number,tol=.22)=>{
    for(let i=0;i<56;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(70,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const place=(px:number,y:number)=>{player.place(px*TILE-player.body.w/2,y*TILE-player.body.h);tick(7);};
  const patrol=()=>{enemy=new Hopper(ctx,...a.hopper);ctx.ents.push(enemy);return enemy;};
  place(86.5,11);
  return {def,map,player,host,tick,x,f,stand,walk,place,patrol};
}

test('081 opens only exact paired faces, preserving the Hopper and the original sign',()=>{
  for(const [reeds,city] of [[false,false],[true,false],[true,true]] as const){
    const def=makeTugaiEdge(reeds,city),{map,ents}=parseRoom(def);
    expect([def.x,def.y,def.w,def.h,def.footprint]).toEqual([6,6,3,2,TUGAI_EDGE_MASK]);
    expect(checkRoomShape(def)).toEqual([]);
    const cuts=[];
    for(const b of boundaries(def))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)cuts.push([x,y]);
    }
    expect(cuts).toEqual([
      ...(city?[11,12,13,14].map(y=>[0,y]):[]),
      ...(reeds?[6,7,8,9,10].map(y=>[89,y]):[]),
    ]);
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([...(reeds?[TUGAI_EDGE_GATE]:[]),...(city?[TUGAI_CITY_RETURN_GATE]:[])]);
    expect(ents.filter(e=>e.type==='enemy')).toEqual([expect.objectContaining({kind:'hopper',x:a.hopper[0],y:a.hopper[1]})]);
    expect(ents.some(e=>e.type==='sign'&&e.text==='Тигровая балка. Тигров нет. Остальное на месте.')).toBe(true);
    expect(ents.filter(e=>['shrine','coins','save','secret'].includes(e.type))).toEqual([]);
    for(const e of ents.filter(e=>['sign','enemy','start'].includes(e.type))){
      expect(map.get(e.x,e.y-1)).toBe(T.EMPTY);
      expect(map.get(e.x,e.y)).toBe(T.EMPTY);
      expect(map.get(e.x,e.y+1)).toBe(T.SOLID);
    }
  }
});

test('native Wing rise from lower bank after a miss; safe descent and dry Reed Sea return',()=>{
  const j=setup(['double']);
  j.stand(11);j.walk(66.5);j.stand(15);
  j.walk(10.5);j.stand(15);
  j.walk(a.launch[0]);j.tick(3,'jump');j.tick(1);j.tick(36,'jump');j.tick(15);j.stand(15);
  j.tick(17,'jump');j.tick(1);j.tick(36,'jump');j.tick(15);j.stand(9);
  j.walk(85.5);j.stand(11);
  expect(j.map.get(0,12)).toBe(T.SOLID);
  expect(j.host.events).not.toContain('hazard');
  expect(j.host.events).not.toContain('splash');
});

test('ordinary and late second jumps cannot stand on the 6-tile high ledge; landing stays dry',()=>{
  const no=setup();
  no.walk(a.launch[0]);no.stand(15);
  for(let i=0;i<3;i++){no.tick(32,'jump');no.tick(15);no.stand(15);}
  const late=setup(['double']);late.walk(a.launch[0]);late.stand(15);
  late.tick(36,'jump');late.tick(3);late.tick(36,'jump');late.tick(20);late.stand(15);
  expect(no.host.events).not.toContain('hazard');expect(late.host.events).not.toContain('hazard');
});

test('the actual Hopper starts away from entry; crouch announces its native leap and backing off avoids contact',()=>{
  const j=setup(),enemy=j.patrol();
  const effect=vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  try{
    j.tick(70);expect(enemy.state).toBe(0);
    for(let i=0;i<660&&enemy.state!==1;i++)j.tick(1,'left');
    j.stand(15);expect(j.x()).toBeGreaterThan(34);
    expect(enemy.state).toBe(1);expect(enemy.windup).toBe(24);
    expect(enemy.y+enemy.h).toBe(15*TILE);
    expect(enemy.vy).toBeGreaterThanOrEqual(0);
    j.tick(34,'right');j.tick(6);j.stand(15);
    expect(enemy.x+enemy.w).toBeLessThan(j.player.x);
    expect(enemy.dead).toBe(false);
    expect(effect).toHaveBeenCalledWith('jump',.6,.5);
  }finally{effect.mockRestore();}
});


test('the separately paired west face can be approached on dry ground without any ability',()=>{
  const j=setup([],true);
  j.walk(66.5);j.stand(15);
  j.walk(2.5);j.stand(15);
  for(let i=0;i<45&&j.x()>=0;i++)j.tick(1,'left');
  expect(j.x()).toBeLessThan(0);
  expect(j.host.events).not.toContain('hazard');
});

test('the live Double gates remain reciprocal and the independently earned city shutter has its own paired faces',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { gateOpen }=await import('../src/game/entities/mech');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const { tugaiEdgeCheckpoint }=await import('../src/world/expedition-tugai-edge');
  const get=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
  const edge=get('t_edge'),reed=get('t_reeds'),city=get('c_underpass');
  for(const paths of [previewOpenings(reed,edge,-1,1),previewOpenings(edge,reed,3,0)]){
    expect(paths).toHaveLength(4);
    expect(paths.every(p=>!p.verticalTravel&&p.gates.join('|')===TUGAI_EDGE_GATE)).toBe(true);
  }
  expect(previewOpenings(city,edge,2,0)).toHaveLength(3);
  const reedMap=parseRoom(reed).map;
  for(let x=0;x<=7;x++)expect(reedMap.get(x,28)).toBe(T.SOLID);
  expect(previewOpenings(edge,city,-1,0)).toHaveLength(3);
  for(const y of [11,12,13,14]){
    expect(edge.rows[y]?.[0]).toBe('.');expect(city.rows[y]?.[59]).toBe('.');
  }
  for(const def of [edge,reed]){
    const state=(actual:boolean,flags:Record<string,number>={})=>
      ({def,has:(a:string)=>a==='double'&&actual,perk:(p:string)=>p==='starjump',save:{flags}} as unknown as Play);
    expect(gateOpen(state(true),TUGAI_EDGE_GATE)).toBe(true);
    expect(gateOpen(state(false,{'ab:double':1}),TUGAI_EDGE_GATE)).toBe(false);
    expect(gateOpen(state(false),TUGAI_EDGE_GATE)).toBe(false);
  }
  const flags={p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1,
    'design:post':1,'boss:leopard':1,'ab:double':1,'q:tugai_survey':1};
  expect(tugaiEdgeCheckpoint({flags,abilities:['hook'],bosses:['dark','leopard']})).toBe('t_reeds');
  expect(tugaiEdgeCheckpoint({flags,abilities:['hook','double'],bosses:['dark','leopard']})).toBe('t_edge');
});

test('local world validator grants ordinary return only after the genuine Wing acquisition',async()=>{
  const {makeReedSea}=await import('../src/world/expedition-reed-sea');
  const {validateWorld}=await import('../src/world/validator');
  const reed=makeReedSea(false,true),edge=makeTugaiEdge(true);
  const no=validateWorld([reed,edge],{start:reed.id,final:edge.id});
  expect(no.reachableRooms).toBe(1);
  expect(no.errors).toContain('Комната недостижима: t_edge');
  const eligible={...reed,ents:[...reed.ents!,{type:'shrine',x:145,y:27,ability:'double'}]};
  const yes=validateWorld([eligible,edge],{start:reed.id,final:edge.id});
  expect(yes.reachableRooms).toBe(2);
  expect(yes.order).toContain('ab:double (t_reeds)');
  expect(yes.errors).toEqual([]);
});
