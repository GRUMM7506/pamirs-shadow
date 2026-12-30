import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { BellowsHaul } from '../src/game/entities/bellows-haul';
import { spawnEntity } from '../src/game/spawn';
import type { Play } from '../src/game/play';
import { Player } from '../src/game/player';
import { makeFannBellows } from '../src/world/expedition-fann-bellows';
import { BELLOWS_HAUL } from '../src/world/fann-bellows';
import { parseRoom } from '../src/world/room';
import { mask,TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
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

function route(dir:'right'|'left',initialPhase=0){
  const room=makeFannBellows(true),{map,ents}=parseRoom(room),p=new Player(),host=new TestHost(map,[]);
  const play={player:p,map,def:room,time:0,rush:false} as unknown as Play;
  const carts=ents.filter(e=>e.bellowsHaul===true).map(e=>spawnEntity(e,play) as BellowsHaul);
  const [a,b]=dir==='right'?[carts[0]!,carts[1]!]:[carts[1]!,carts[0]!];
  const sign=dir==='right'?1:-1;
  const xStart=(a.ox+a.w/2),xEnd=(b.ox+b.w/2);
  p.place(xStart-p.body.w/2,26*TILE-p.body.h);
  const tick=(buttons:Parameters<typeof mask>=[])=>{
    host.input.feed(mask(...buttons));p.update(host);play.time++;
    for(const cart of carts){cart.t++;cart.update(play);}
  };
  for(const c of carts){c.t=initialPhase;c.update(play);}
  return {p,host,a,b,tick,sign,xStart,xEnd,map,ents,play,carts};
}

test('dry track changes neither geometry nor rewards: old hatch, pump and launch stay outside the sweep',()=>{
  const {map,ents,play}=route('right');
  expect(ents.filter(e=>e.bellowsHaul===true)).toMatchObject(BELLOWS_HAUL);
  for(let x=105;x<=188;x++){
    expect(map.get(x,26)).toBe(T.SOLID);
    for(let y=23;y<=25;y++)expect(map.get(x,y)).toBe(T.EMPTY);
  }
  const rail=ents.find(e=>e.type==='bellowsHaulRail')!;
  const solidsBefore=map.solids.length;
  expect(spawnEntity(rail,play)).not.toBeNull();
  expect(map.solids.length).toBe(solidsBefore);
  const valid=ents.find(e=>e.bellowsHaul===true)!;
  expect(spawnEntity({...valid,dx:999},play)).toBeNull();
  expect(spawnEntity(valid,{...play,rush:true} as unknown as Play)).toBeNull();
  expect(spawnEntity(valid,{...play,def:{...play.def,id:'other'}} as Play)).toBeNull();
  const pump=ents.filter(e=>e.type==='fannBellows').map(e=>e.x);
  expect(Math.min(...pump)).toBe(206);
  expect(ents.filter(e=>e.type==='gate').every(e=>e.x<105||e.x>188)).toBe(true);
});

for(const dir of ['left','right'] as const){
  test(dir+': walking underneath always works without jump, skills or a platform schedule',()=>{
    for(const phase of [0,75,150,225]){
      const {p,xEnd,sign,tick,host}=route(dir,phase);
      let ticks=0;
      while((xEnd-p.cx)*sign>0&&ticks++<605)tick([dir]);
      expect((xEnd-p.cx)*sign).toBeLessThanOrEqual(0);
      expect(ticks).toBeGreaterThan(540);
      expect(ticks).toBeLessThan(575);
      expect(p.bottom).toBe(26*TILE);
      expect(host.events).not.toContain('hazard');
    }
  });
  test(dir+': two genuine boardings shorten the trip; a missed transfer lands on the old service floor',()=>{
    for(const miss of [false,true]){
      const {p,a,b,xEnd,sign,tick,host}=route(dir);
      const riding=(c:BellowsHaul)=>p.bottom===c.y&&p.x+p.body.w>c.x&&p.x<c.x+c.w;
      let first=false,second=false,caught=false;
      let t=0;
      for(;t<440&&(xEnd-p.cx)*sign>0;t++){
        const keys:Parameters<typeof mask>=[];
        if(t<20)keys.push('jump');
        const target=dir==='right'?a.x+a.w-4:a.x+4;
        if(t>72&&t<142&&(target-p.cx)*sign>0)keys.push(dir);
        if(t>=142&&t<172){if(!miss)keys.push('jump');keys.push(dir);}
        if(miss&&t>162&&p.bottom===26*TILE)caught=true;
        if(t>172&&!second)keys.push(dir);
        if(riding(b)&&t>245&&(xEnd-p.cx)*sign<85)keys.push(dir);
        tick(keys);
        if(t>20&&riding(a))first=true;
        if(t>143&&riding(b))second=true;
        if(miss&&caught)break;
      }
      expect(first).toBe(true);
      if(miss){
        expect(caught).toBe(true);
        const at=p.cx;
        for(let f=0;f<7;f++)tick([dir]);
        expect((p.cx-at)*sign).toBeGreaterThan(4);
        for(let f=0;f<360&&(xEnd-p.cx)*sign>0;f++)tick([dir]);
        expect((xEnd-p.cx)*sign).toBeLessThanOrEqual(0);
      }
      else{
        expect(second).toBe(true);
        expect((xEnd-p.cx)*sign).toBeLessThanOrEqual(0);
        expect(t).toBeLessThan(350);
      }
      expect(host.events.some(e=>e==='hazard'||e==='drown')).toBe(false);
    }
  });
}
