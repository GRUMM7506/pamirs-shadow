import { expect,it } from 'vitest';
import {createHash} from 'node:crypto';
import { TILE } from '../src/config';
import { expeditionResonanceLiftArchitecture,paintExpeditionResonanceCabin } from '../src/gfx/expedition-resonance-lift';
import type { SceneGlow } from '../src/gfx/scenery';
import {boundaries,checkRoomShape,mapAnchor,ownsCell,parseRoom,type RoomDef} from '../src/world/room';
import {RESONANCE_LIFT_LEGACY_MASK,RESONANCE_LIFT_MASK,isAuthoredResonanceLift} from '../src/world/resonance-lift-route';
import {T} from '../src/engine/tilemap';
import { makeResonanceLift } from '../src/world/expedition-resonance-lift';

function board(){
  const marks:{box:number[];color:string}[]=[];
  const ctx={
    fillStyle:'',save(){},restore(){},
    fillRect(this:{fillStyle:string},...box:number[]){marks.push({box,color:this.fillStyle});},
  } as unknown as CanvasRenderingContext2D;
  return {ctx,marks};
}

const fixture=():RoomDef=>({
  id:'k_resonance_01',zone:'caves',x:-31,y:14,w:3,h:4,footprint:['110','011','010','011'],
  rows:Array.from({length:68},(_,y)=>Array.from({length:90},(_,x)=>
    ((x===41&&y>=22&&y<=61)||(x===51&&y>=29&&y<=61)||
    ((y===28||y===62)&&x>=52&&x<=56))?'#':'.').join('')),
});

it('lights only dock banks rooted in real stone and never treats the old footprint as authored',()=>{
  const r=fixture(),{ctx,marks}=board(),paint=expeditionResonanceLiftArchitecture(r)!;
  expect(expeditionResonanceLiftArchitecture({...r,footprint:['11','10','10']})).toBeUndefined();
  const lights:SceneGlow[]=[];
  paint(ctx,lights);
  expect(lights.map(l=>[l.x,l.y])).toEqual([[52*TILE+8,28*TILE-19],[52*TILE+8,62*TILE-19]]);
  expect(marks.length).toBeGreaterThan(150);
  const authoredLights:SceneGlow[]=[];
  expeditionResonanceLiftArchitecture(makeResonanceLift(true))!(board().ctx,authoredLights);
  expect(authoredLights).toEqual(lights);
  const rows=r.rows.slice();
  rows[28]=rows[28]!.slice(0,52)+'.'+rows[28]!.slice(53);
  const cutLights:SceneGlow[]=[];
  expeditionResonanceLiftArchitecture({...r,rows})!(ctx,cutLights);
  expect(cutLights.map(l=>l.y)).toEqual([62*TILE-19]);
});

it('keeps the artwork on the native 9-tile moving floor and changes only the dock accent',()=>{
  const {ctx,marks}=board(),x=40,y=90,w=9*TILE;
  paintExpeditionResonanceCabin(ctx,x,y,w,false);
  const transit=marks.splice(0);
  paintExpeditionResonanceCabin(ctx,x,y,w,true);
  expect(transit.map(a=>a.box)).toEqual(marks.map(a=>a.box));
  expect(transit.every(({box:[l,t,b,h]})=>l!>=x&&l!+b!<=x+w&&t!>=y-4&&t!+h!<=y+8)).toBe(true);
  expect(transit.filter((a,i)=>a.color!==marks[i]!.color).length).toBeGreaterThan(0);
  expect(transit.some(a=>a.box.join(',')===[x,y,w,1].join(','))).toBe(true);
});


it('removes two wholly rocky roof cells from atlas ownership but preserves each real shaft stage and artwork',()=>{
  const rows=["7532e9a1e409b525d3d6720a29ad0594afde61832c5fb3b3bce14d1f96f40ec9", "72c6b9219988682c8e7c12f30d55002e89addc323239f63ec437eb2dbc7a9263", "40b74a283e8657b877e6b7b1114c52e83c3b473e0951f55152b9a86649cd7635", "41d63fe52cce0f1d2e85af3355165c578e77cafdc14b4ca87fe50f293f306c23"];
  const ents=["e9b49f91ff0ecfbbc5ebd9e18410c19c2661d383f183cb2040dba31caae22b15", "e9b49f91ff0ecfbbc5ebd9e18410c19c2661d383f183cb2040dba31caae22b15", "e9b49f91ff0ecfbbc5ebd9e18410c19c2661d383f183cb2040dba31caae22b15", "e9b49f91ff0ecfbbc5ebd9e18410c19c2661d383f183cb2040dba31caae22b15"];
  const sha=(v:string)=>createHash('sha256').update(v).digest('hex');
  const paint=(r:RoomDef)=>{const {ctx,marks}=board(),lights:SceneGlow[]=[];
    expeditionResonanceLiftArchitecture(r)?.(ctx,lights);return{marks,lights};};
  const openings=(r:RoomDef)=>[...boundaries(r)].flatMap(b=>
    Array.from({length:b.length},(_,i)=>[b.x+(b.dx?0:i),b.y+(b.dy?0:i)]).filter(([x,y])=>r.rows[y][x]!=='#')).sort();
  for(const m of [false,true])for(const a of [false,true]){
    const i=2*Number(m)+Number(a),r=makeResonanceLift(m,a),old={...r,footprint:[...RESONANCE_LIFT_LEGACY_MASK]};
    expect(r.footprint).toEqual(RESONANCE_LIFT_MASK);
    expect(sha(r.rows.join('\n'))).toBe(rows[i]);expect(sha(JSON.stringify(r.ents))).toBe(ents[i]);
    expect(checkRoomShape(r)).toEqual([]);
    expect([isAuthoredResonanceLift(r),isAuthoredResonanceLift(old)]).toEqual([true,true]);
    const p=parseRoom(r),q=parseRoom(old);expect(p.map.data).toEqual(q.map.data);expect(p.back).toEqual(q.back);
    expect(mapAnchor(r)).toEqual([1.5,1.5]);expect(mapAnchor(r)).toEqual(mapAnchor(old));
    const removed:number[][]=[];
    for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++)if(ownsCell(old,x,y)&&!ownsCell(r,x,y)){
      removed.push([x,y]);
      for(let j=y*17;j<(y+1)*17;j++){
        expect(r.rows[j].slice(x*30,(x+1)*30)).toBe('#'.repeat(30));
        expect(Array.from({length:30},(_,k)=>p.map.get(x*30+k,j))).toEqual(Array(30).fill(T.SOLID));
      }
    }
    expect(removed).toEqual([[0,0],[1,0]]);
    expect(openings(r)).toEqual(openings(old));expect(openings(r)).toHaveLength(5*(Number(m)+Number(a)));
    expect(paint(r)).toEqual(paint(old));expect(paint(r).lights).toHaveLength(2);
    expect(r.ents!.every(e=>ownsCell(r,Math.floor(e.x/30),Math.floor(e.y/17)))).toBe(true);
    for(const bad of [{...r,footprint:['100','011','010','011']},{...r,zone:'city' as const},{...r,x:r.x+1},{...r,h:3},{...r,id:'r_court'}]){
      expect(isAuthoredResonanceLift(bad)).toBe(false);expect(expeditionResonanceLiftArchitecture(bad)).toBeUndefined();
    }
  }
});
