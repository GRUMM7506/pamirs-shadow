import {createHash} from 'node:crypto';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import {market} from '../src/world/expedition-market';
import {MARKET_MASK,isAuthoredMeasureMarket} from '../src/world/market-measure';
import {isBowlMarket} from '../src/world/potter-bowls';
import {marketArchitecture} from '../src/gfx/expedition-market';
import {makeOpticsShaft} from '../src/world/expedition-optics-shaft';
import {LENS_LAYOUT,LENS_MASK,LENS_GATE,isAuthoredLens} from '../src/world/lens-route';
import {makePamirObservatory} from '../src/world/expedition-observatory';
import {makeWindWhistle} from '../src/world/expedition-wind-whistle';
import {opticsShaftLinked,opticsShaftCrossing,opticsShaftGateProof,opticsShaftCheckpoint} from '../src/story/expedition-optics-shaft-checkpoint';
import {opticsShaftArchitecture} from '../src/gfx/expedition-optics-shaft';
import {boundaries,CELL_H,CELL_W,ownsCell,mapAnchor,checkRoomShape,parseRoom,type RoomDef} from '../src/world/room';
import {mask,TestHost} from './helpers';
import type {SceneGlow} from '../src/gfx/scenery';

vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,
    apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly w:number,readonly h:number){this.data=new Uint8ClampedArray(w*h*4);}
  };
});


const sha=(x:unknown)=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const variant=(r:RoomDef)=>[r.rows,r.ents,r.decorations];
function retired(r:RoomDef,cells:readonly (readonly [number,number])[]){
  const {map}=parseRoom(r);
  for(const [cx,cy] of cells){
    expect(ownsCell(r,cx,cy)).toBe(false);
    for(let y=cy*CELL_H;y<(cy+1)*CELL_H;y++)for(let x=cx*CELL_W;x<(cx+1)*CELL_W;x++){
      expect(r.rows[y]?.[x]).toBe('#');expect(map.get(x,y)).toBe(T.SOLID);
    }
  }
}
function render(paint:((c:CanvasRenderingContext2D,g:SceneGlow[])=>void)|undefined){
  const marks:[number,number,number,number,string][]=[],glows:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push([x,y,w,h,this.fillStyle]);}};
  expect(paint).toBeDefined();paint!(c as unknown as CanvasRenderingContext2D,glows);
  return [marks,glows] as const;
}

test('Market retains all original gameplay coordinates, guarded identity, painted stalls and actual save pin',()=>{
  expect(market.footprint).toEqual(MARKET_MASK);expect(MARKET_MASK).toEqual(['00000','11111','10011']);
  expect(mapAnchor(market)).toEqual([3.5,1.5]);expect(checkRoomShape(market)).toEqual([]);
  expect(isAuthoredMeasureMarket(market)).toBe(true);expect(isBowlMarket(market)).toBe(true);
  expect(isAuthoredMeasureMarket({...market,footprint:['01000','11111','10111']})).toBe(false);
  expect(isAuthoredMeasureMarket({...market,x:market.x+1})).toBe(false);
  retired(market,[[1,0],[2,2]]);
  expect(ownsCell(market,3,2)).toBe(true);
  expect(sha(variant(market))).toBe('51183d6bc00775c4a410dda740cae51f3a16d374ee412bde0cef9a92164945e7');
  const art=render(marketArchitecture(market));
  expect(art.map(a=>a.length)).toEqual([1993,9]);
  expect(sha(art)).toBe('65277262bd722acf47aaf0e72e30f98abc6c02f135c1e3f500eb88b2fe69a401');
  expect(marketArchitecture({...market,x:market.x+1})).toBeUndefined();
});

test('Lens retires only the lower sealed cell; the structural upper west wall, mechanism and all four raw variants stay exactly the same',()=>{
  const variants=[];
  for(let i=0;i<4;i++){
    const r=makeOpticsShaft(Boolean(i&1),Boolean(i&2));variants.push(variant(r));
    expect(r.footprint).toEqual(LENS_MASK); expect(LENS_MASK).toEqual(['11','01','01','01','01','01']);
    expect(mapAnchor(r)).toEqual([1.5,2.5]);expect(checkRoomShape(r)).toEqual([]);
    expect(isAuthoredLens(r)).toBe(true);expect(isAuthoredLens({...r,x:r.x+1})).toBe(false);
    expect(isAuthoredLens({...r,footprint:['11','01','01','01','11','01']})).toBe(false);
    retired(r,[[0,4]]);
    expect(ownsCell(r,0,0)).toBe(true);
    for(let y=4;y<=10;y++){expect(r.rows[y]?.[30]).toBe('.');expect(r.rows[y]?.[29]).toBe('#');}
    for(const b of boundaries(r))for(let j=0;j<b.length;j++){
      const x=b.x+(b.dx?0:j),y=b.y+(b.dy?0:j);
      expect(r.rows[y]?.[x]).toBe((i&1)&&x===59&&y>=6&&y<=10||(i&2)&&y===101&&x>=43&&x<=46?'.':'#');
    }
  }
  expect(sha(variants)).toBe('a4e416ae61913d4739e52b967e26f1648f87214c8a959ca731f0686f5b6bb13c');
  const r=makeOpticsShaft(true,true),art=render(opticsShaftArchitecture(r));
  expect(art.map(a=>a.length)).toEqual([371,0]);
  expect(sha(art)).toBe('4e34562af13680e5de3617565da46889213a7a1a4258524cb7d0a2938fd3c16f');
});

test('exact paired Lens routes and late checkpoint preserve the canonical Leopard + lens proof, not ability or arbitrary receipt',()=>{
  const r=makeOpticsShaft(true,true),s=makePamirObservatory(true,true,true),w=makeWindWhistle(true,true,true);
  expect(opticsShaftLinked(r,s,'star')).toBe(true);expect(opticsShaftLinked(r,w,'whistle')).toBe(true);
  expect(opticsShaftCrossing(r,w,'whistle','r',59,8)).toBe(true);
  expect(opticsShaftCrossing(w,r,'whistle','l',0,25)).toBe(true);
  expect(opticsShaftCrossing(r,s,'star','d',44,101)).toBe(true);
  expect(opticsShaftCrossing(s,r,'star','u',44,17)).toBe(true);
  expect(opticsShaftCrossing(r,s,'star','d',42,101)).toBe(false);
  const ready:Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'|'saveId'>={flags:{[LENS_GATE]:1},bosses:['leopard'],abilities:[],visited:['p_lens'],saveId:'c_roof'};
  for(const d of [r,s,w])expect(opticsShaftGateProof(d,LENS_GATE,ready)).toBe(true);
  expect(opticsShaftCheckpoint(ready,r,s,w)).toBe('p_lens');
  const denied:typeof ready[]=[{...ready,bosses:[]},{...ready,flags:{}},{...ready,flags:{[LENS_GATE]:-1}}];
  for(const state of denied){
    for(const d of [r,s,w])expect(opticsShaftGateProof(d,LENS_GATE,state)).toBe(false);
    expect(opticsShaftCheckpoint(state,r,s,w)).toBe('c_roof');
  }
});

test('actual no-kit Player descends the original frame and the real moving cradle carries him back to its original top dock',async()=>{
  const {MovingPlatform}=await import('../src/game/entities/mech');
  const r=makeOpticsShaft(true,true),p=new Player(),host=new TestHost(parseRoom(r).map,[]);
  const stub={map:host.map,player:p,time:0};
  const c=LENS_LAYOUT.cabin,cart=new MovingPlatform(stub as unknown as Play,c.x,c.y,c.w,0,c.dy,c.period);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{for(let i=0;i<n;i++){stub.time++;host.input.feed(mask(...keys));p.update(host);cart.t++;cart.update(stub as unknown as Play);}};
  const x=()=>p.cx/TILE,foot=()=>p.bottom/TILE;
  const stand=(f:number)=>expect([p.onGround,foot()],`x=${x()}`).toEqual([true,f]);
  const walk=(target:number)=>{
    const dir=x()<target?'right':'left';
    for(let i=0;i<400&&(dir==='right'?x()<target:x()>target);i++)tick(1,dir);
    tick(10);
  };
  p.place(47.1*TILE-p.body.w/2,11*TILE-p.body.h);tick(4);stand(11);
  for(const f of [32,53,74,95]){
    tick(2);tick(1,'down','jump');
    for(let i=0;i<170&&!(p.onGround&&foot()===f);i++)tick(1);
    stand(f);
  }
  walk(50.5);stand(95);
  walk(40.6);
  for(let i=0;i<45&&!p.onGround;i++)tick(1);
  const riding=()=>p.onGround&&foot()===cart.y/TILE;
  if(!riding()){
    stand(96);
    for(let i=0;i<710&&!riding()&&!(p.onGround&&foot()===96&&cart.y/TILE>94);i++)tick(1);
    if(!riding()){tick(29,'jump');for(let i=0;i<80&&!riding();i++)tick(1);}
  }
  expect(riding()).toBe(true);
  for(let i=0;i<830&&!(cart.y===14*TILE&&foot()===14);i++)tick(1);
  expect([cart.y/TILE,foot()]).toEqual([14,14]);
  tick(24,'jump');tick(40);stand(11);
  expect(host.events).not.toContain('hazard');
});

test('the actual Market ground and no-kit boards still connect the samovar, lower measuring bench and upper stalls in both directions',()=>{
  const p=new Player(),h=new TestHost(parseRoom(market).map,[]);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{for(let i=0;i<n;i++){h.input.feed(mask(...keys));p.update(h);}};
  const x=()=>p.cx/TILE,foot=()=>p.bottom/TILE;
  const stand=(f:number)=>expect([p.onGround,foot()],`x=${x()}`).toEqual([true,f]);
  const walk=(target:number)=>{
    const dir=x()<target?'right':'left';
    for(let i=0;i<520&&(dir==='right'?x()<target:x()>target);i++)tick(1,dir);
    tick(10);
  };
  p.place(95.5*TILE-p.body.w/2,28*TILE-p.body.h);tick(4);stand(28);
  walk(125.5);stand(28);
  for(const f of [31,34,37]){
    tick(2);tick(1,'down','jump');
    for(let i=0;i<70&&!(p.onGround&&foot()===f);i++)tick(1);
    stand(f);
  }
  walk(126.5);stand(37);
  for(const f of [34,31,28]){
    tick(24,'jump');tick(35);stand(f);
  }
  walk(95.5);stand(28);
  expect(h.events).not.toContain('hazard');
});
