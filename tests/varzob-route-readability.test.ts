import {describe,expect,it,vi} from 'vitest';
import {EXPEDITION} from '../src/world/expedition';
import {lowApproach,paintVarzobLiftRails,paintVarzobSpanSupport,ROAD_DOCK,varzobLiftTracks,varzobLiftTrack,varzobRoadDock} from '../src/gfx/varzob-route-readability';
import type {RoomDef} from '../src/world/room';
import {PostCradle} from '../src/game/entities/expedition';
import type {Play} from '../src/game/play';
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});
const room=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
const paint=(r:RoomDef)=>{
  const out:Parameters<Parameters<typeof paintVarzobLiftRails>[1]>[]=[];
  paintVarzobLiftRails(r,(...a)=>out.push(a));return out;
};

describe('Varzob authored lift readability (render-only)',()=>{
  it.each([['v_road_transfer',1],['v_low',2],['v_flume',2],['v_brake',1]] as const)('%s has only its genuine moving guides', (id,n)=>{
    const r=room(id),copy=structuredClone(r);
    const tracks=varzobLiftTracks(r), output=paint(r);
    expect(tracks.length).toBe(n);expect(output.length).toBeGreaterThan(36);
    for(const a of tracks){
      expect(varzobLiftTrack(r,a.x*16,a.y*16,a.w*16,a.dy,a.period)).toEqual(a);
      for(const f of [a.y+a.dy,a.y]){
        expect(output.some(([x,y,w,h])=>x>=a.x*16&&x+w<=(a.x+a.w)*16&&y<=f*16&&y+h>=f*16)).toBe(true);
      }
    }
    expect(output.every(([x,y,w,h])=>[x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=r.w*480&&y+h<=r.h*272)).toBe(true);
    expect(paint(r)).toEqual(output);
    expect(r).toEqual(copy);
  });

  it('does not mark a relocated cabin, blocked shaft or another region',()=>{
    const r=room('v_road_transfer');
    const edited={...r,ents:r.ents!.map(e=>e.type==='platform'?{...e,y:e.y+1}:e)};
    const obstructed={...r,rows:r.rows.map((row,y)=>y===19?row.slice(0,10)+'#'+row.slice(11):row)};
    for(const variant of [edited,obstructed,{...r,id:'c_roof'}]){
      expect(varzobLiftTracks(variant)).toEqual([]);
      expect(varzobRoadDock(variant)).toBe(false);expect(paint(variant)).toEqual([]);
    }
    expect(varzobRoadDock(r)).toBe(true);
    expect(ROAD_DOCK.markX).toBe(ROAD_DOCK.x+1);
    expect(r.rows[ROAD_DOCK.y]![ROAD_DOCK.markX]).toBe('#');
  });

  it('indicates position and downward travel, not a new timer or success flag',()=>{
    expect(lowApproach(25*16,24.6875*16,1)).toBe(true);
    expect(lowApproach(25*16,24.6875*16,-1)).toBe(false);
    expect(lowApproach(25*16,21*16,2)).toBe(false);
    expect(lowApproach(25*16,26*16,2)).toBe(false);
    expect(lowApproach(25*16,25*16,0)).toBe(true);
  });

  it('keeps the moving body and rider carry identical to the original oscillator',()=>{
    const r=room('v_road_transfer');
    const pl={bottom:-1000,x:0,body:{w:12,vy:0},platformDx:0};
    const p={def:r,map:{solids:[]},player:pl,time:0} as unknown as Play;
    const a=new PostCradle(p,10,25,4,0,-15,320);
    for(let t=0;t<=640;t++){
      a.t=t;p.time=t;a.update(p);
      const k=(1-Math.cos(t/320*Math.PI*2))/2;
      expect(a.y).toBe(Math.round((25-15*k)*16));
      expect(a.solid.y).toBe(a.y);
      expect(a.solid.x).toBe(10*16);
      expect(a.solid.w).toBe(4*16);expect(a.solid.oneWay).toBe(true);
    }
  });

  it('localizes the actual boarding instruction using the real input labels',()=>{
    const r=room('v_road_transfer');
    const e=r.ents!.find(e=>e.type==='hint'&&e.x===16&&e.y===23)!;
    for(const key of ['text','textTg','textEn'])expect(e[key]).toMatch(/\{jump\}.*\{dash\}/);
  });
});

describe('static scaffold art never invents another ledge',()=>{
  it('selects brackets on true rock-backed service steps and a support on the genuine waterfall span',()=>{
    const v=room('v_vane'),f=room('v_falls');
    const draw=(r:RoomDef,row:number,l:number,rr:number)=>{
      const out:Parameters<Parameters<typeof paintVarzobLiftRails>[1]>[]=[];
      const matched=paintVarzobSpanSupport(r,row,l,rr,(...a)=>out.push(a));
      return {out,matched};
    };
    const bracket=draw(v,25,42,45),rope=draw(f,24,33,37);
    expect(bracket.matched).toBe(true);expect(rope.matched).toBe(true);
    expect(bracket.out.every(([x,y,w,h])=>x>=42*16&&x+w<=46*16&&y>=25*16&&y+h<=25*16+25)).toBe(true);
    expect(rope.out.some(([,y,,h])=>y<24*16&&y+h>=24*16)).toBe(true);
    expect(draw(f,24,32,37)).toEqual({out:[],matched:false});
    expect(draw({...v,w:1},25,42,45)).toEqual({out:[],matched:false});
  });
});
