import {createHash} from 'node:crypto';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import type { Action } from '../src/engine/input';
import { Anchor } from '../src/game/entities/items';
import { Player,type Ability } from '../src/game/player';
import { boundaries,CELL_W,CELL_H,ownsCell,mapAnchor,checkRoomShape,parseRoom } from '../src/world/room';
import {
  makeObservatoryEaves,OBSERVATORY_EAVES_LAYOUT as a,OBSERVATORY_EAVES_MASK,isAuthoredObservatoryEaves,observatoryEavesCheckpoint,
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
  const dome=get('p_star'),eaves=get('p_star_eaves'),vane=get('p_return_vane'),shutter=get('p_star_shutter');
  for(const pair of [previewOpenings(dome,eaves,3,2),previewOpenings(eaves,dome,-1,0)]){
    expect(pair).toHaveLength(4);
    expect(pair.every(o=>o.gates.length===0&&!o.verticalTravel)).toBe(true);
  }
  for(const pair of [previewOpenings(eaves,shutter,2,0),previewOpenings(shutter,eaves,-1,1)]){
    expect(pair).toHaveLength(4);
    expect(pair.every(o=>o.gates.length===0&&!o.verticalTravel)).toBe(true);
  }
  expect(previewOpenings(eaves,vane,1,3)).toEqual([]);
  expect(previewOpenings(vane,eaves,0,-1)).toEqual([]);
  expect(previewOpenings(dome,get('p_relief_winch'),2,4)).toEqual([]);
  const {copperLinked,copperAllows}=await import('../src/story/expedition-copper-route');
  const copper=get('p_copper');
  expect(copper.secret).toBe(true);
  expect(copperLinked(copper,shutter,'shutter')).toBe(true);
  expect(copperLinked(copper,vane,'vane')).toBe(true);
  const cold:Parameters<typeof copperAllows>[1]={abilities:['hook'],bosses:['leopard'],flags:{}};
  expect(copperAllows('shutter',cold)).toBe(false);
  expect(copperAllows('shutter',{...cold,flags:{p_observatory_shutter:1}})).toBe(true);
  expect(copperAllows('vane',{...cold,flags:{p_observatory_shutter:1}})).toBe(false);
  expect(copperAllows('vane',{...cold,flags:{p_observatory_shutter:1,'design:discover_p_copper':1}})).toBe(true);
});


test('the four official old builders retain every raw row, ring, marker and draw payload after retiring the lower ownership',()=>{
  const variants=[];
  for(const [star,shutter] of [[false,false],[true,false],[false,true],[true,true]] as const){
    const r=makeObservatoryEaves(star,shutter),{map}=parseRoom(r);
    variants.push([r.rows,r.ents,r.decorations]);
    expect([r.x,r.y,r.w,r.h]).toEqual([18,-10,2,3]);
    expect(isAuthoredObservatoryEaves(r)).toBe(true);
    expect(isAuthoredObservatoryEaves({...r,x:r.x+1})).toBe(false);
    expect(isAuthoredObservatoryEaves({...r,footprint:['11','01','01']})).toBe(false);
    expect(mapAnchor(r)).toEqual([.5,.5]);
    expect(checkRoomShape(r)).toEqual([]);
    for(let cy=1;cy<3;cy++){
      expect(ownsCell(r,1,cy)).toBe(false);
      for(let y=cy*CELL_H;y<(cy+1)*CELL_H;y++)for(let x=0;x<2*CELL_W;x++){
        expect(r.rows[y]?.[x]).toBe('#');expect(map.get(x,y)).toBe(T.SOLID);
      }
    }
  }
  // This is the actual aggregate captured from official a207e5e4 before the mask change.
  expect(createHash('sha256').update(JSON.stringify(variants)).digest('hex')).toBe('b14934ad89c1fa1bce8d77e1a24b37c68e833761abbe55a974751865721722e8');
  const proof={abilities:['hook'],bosses:['dark'],flags:{p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1}};
  expect(observatoryEavesCheckpoint(proof)).toBe('p_peak');
  expect(observatoryEavesCheckpoint({...proof,bosses:['dark','leopard']})).toBe('p_star_eaves');
  expect(observatoryEavesCheckpoint({...proof,flags:{...proof.flags,'boss:leopard':1}})).toBe('p_star_eaves');
});

test('the exact previous roof artwork and glow are retained, with no paint inside either retired lower cell',async()=>{
  const {expeditionDomeEavesArchitecture}=await import('../src/gfx/expedition-observatory');
  const before=globalThis.OffscreenCanvas;
  let image:Uint8ClampedArray|undefined;
  class Recorder {
    constructor(readonly width:number,readonly height:number){}
    getContext(){return {createImageData:(w:number,h:number)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData:(i:{data:Uint8ClampedArray})=>{image=i.data.slice();}};}
  }
  (globalThis as unknown as {OffscreenCanvas:typeof Recorder}).OffscreenCanvas=Recorder;
  try{
    const glows:Parameters<NonNullable<ReturnType<typeof expeditionDomeEavesArchitecture>>>[1]=[];
    let dims:number[]=[];
    expeditionDomeEavesArchitecture(makeObservatoryEaves(true,true))!({drawImage(c:Recorder){dims=[c.width,c.height];}} as unknown as CanvasRenderingContext2D,glows);
    expect(dims).toEqual([60*TILE,51*TILE]);
    expect(image).toBeDefined();
    let alpha=0,below=0;
    for(let y=0;y<dims[1]!;y++)for(let x=0;x<dims[0]!;x++)if(image![(y*dims[0]!+x)*4+3]){
      alpha++;if(y>=CELL_H*TILE)below++;
    }
    expect([alpha,below]).toEqual([2154,0]);
    expect(createHash('sha256').update(image!).update(JSON.stringify(glows)).digest('hex')).toBe('53a21ac78dc17c4eb78aba808fcc7e951827e8b672dc5bd4e91cebdd5444a70e');
  }finally{globalThis.OffscreenCanvas=before;}
});
