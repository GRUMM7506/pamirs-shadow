import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import type { Action } from '../src/engine/input';
import { Anchor } from '../src/game/entities/items';
import { Player,type Ability } from '../src/game/player';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import {
  makeObservatoryEaves,OBSERVATORY_EAVES_LAYOUT as a,OBSERVATORY_EAVES_MASK,
} from '../src/world/expedition-observatory-eaves';
import { mask,TestHost } from './helpers';

vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

function run(abilities:Ability[],wind=0) {
  const def=makeObservatoryEaves(true),{map,ents}=parseRoom(def),player=new Player();
  const rings=ents.filter(e=>e.type==='anchor').map(e=>new Anchor(e.x,e.y));
  const host=new class extends TestHost {
    override anchors(){return rings.map(a=>({x:a.cx,y:a.cy,active:true}));}
  }(map,abilities);
  host.blow=wind;
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){host.input.feed(mask(...keys));player.update(host);}
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const walk=(to:number,tol=.23)=>{
    for(let i=0;i<50;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(d>0&&wind<0?8:1,Math.min(70,Math.floor((Math.abs(d)-tol)*8))),d>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const expectFloor=(floor:number)=>expect([f(),player.onGround],`x=${x()}`).toEqual([floor,true]);
  player.place(2.5*TILE-player.body.w/2,11*TILE-player.body.h);tick(5);
  return {host,player,rings,tick,x,f,walk,expectFloor};
}

test('075 exact shell and only paired cuts, no premature shortcut from either factory configuration',()=>{
  for(const [star,shutter] of [[false,false],[true,false],[true,true]]){
    const r=makeObservatoryEaves(star,shutter),{map,ents}=parseRoom(r);
    expect([r.x,r.y,r.w,r.h,r.footprint]).toEqual([18,-10,2,3,OBSERVATORY_EAVES_MASK]);
    expect(checkRoomShape(r)).toEqual([]);
    const edge=[];
    for(const b of boundaries(r))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)edge.push(`${x},${y}`);
    }
    expect(edge.sort()).toEqual([
      ...(star?[6,7,8,9,10].map(y=>`0,${y}`):[]),
      ...(shutter?[6,7,8,9,10].map(y=>`59,${y}`):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual(a.rings);
    expect(ents.filter(e=>e.type==='observatory')).toMatchObject([{part:'marker',x:a.marker[0],y:a.marker[1]}]);
    expect(map.get(a.marker[0],a.marker[1]+1)).toBe(T.SOLID);
    expect(ents.map(e=>e.type).sort()).toEqual(['anchor','anchor','hint','observatory','sign','start']);
  }
});

test.each([[0,3],[-.145,5],[-.29,8]])('real two-ring Hook crosses under wind %s with a buffer at frame %i',(wind,bufferAt)=>{
  const j=run(['hook'],wind);
  j.walk(a.launch[0]);j.expectFloor(11);
  expect(j.player.aimAnchor(j.host)).toMatchObject({x:j.rings[0]!.cx,y:j.rings[0]!.cy});
  j.tick(1,'right','up','dash');
  expect(j.player.hookTarget).toMatchObject({x:j.rings[0]!.cx,y:j.rings[0]!.cy});
  j.tick(bufferAt,'right','up');j.tick(1,'right','up','dash');
  for(let i=0;i<45&&j.player.hookTarget?.x!==j.rings[1]!.cx;i++)j.tick(1,'right','up');
  expect(j.player.hookTarget).toMatchObject({x:j.rings[1]!.cx,y:j.rings[1]!.cy});
  for(let i=0;i<325&&j.x()<a.marker[0]+.5;i++)j.tick(1,'right');
  j.tick(12);
  expect(j.x()).toBeGreaterThan(44);
  j.expectFloor(11);
  expect(j.host.events.filter(e=>e==='hook')).toHaveLength(2);
});

test('no Hook falls to the supported catch, and right far deck returns without a new key or Hook',()=>{
  const j=run([],-.29);j.walk(16.8);j.expectFloor(16);
  expect(j.host.events).not.toContain('hook');
  j.walk(12);
  j.tick(38,'jump');j.tick(8);j.expectFloor(14);
  j.tick(40,'jump');j.tick(8);j.expectFloor(11);
  j.walk(2.5);j.expectFloor(11);
  expect(j.host.events).not.toContain('hazard');
  const far=run([],-.29); // Only the return leg starts at the marker.
  far.player.place(45.5*TILE-far.player.body.w/2,11*TILE-far.player.body.h);
  far.tick(5);far.walk(30.5);far.expectFloor(11);
  far.tick(33,'left');far.tick(15);far.expectFloor(16);
  far.walk(12);
  far.tick(38,'jump');far.tick(8);far.expectFloor(14);
  far.tick(40,'jump');far.tick(8);far.expectFloor(11);
  far.walk(2.5);far.expectFloor(11);
});

test('the live dome and eaves are ungated both ways; Vane and lower Winch remain sealed',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const get=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
  const dome=get('p_star'),eaves=get('p_star_eaves'),vane=get('p_return_vane');
  for(const pair of [previewOpenings(dome,eaves,3,2),previewOpenings(eaves,dome,-1,0)]){
    expect(pair).toHaveLength(4);
    expect(pair.every(o=>o.gates.length===0&&!o.verticalTravel)).toBe(true);
  }
  expect(previewOpenings(eaves,vane,1,3)).toEqual([]);
  expect(previewOpenings(vane,eaves,0,-1)).toEqual([]);
  expect(previewOpenings(dome,get('p_relief_winch'),2,4)).toEqual([]);
});
