import {createHash} from 'node:crypto';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeAshtTrail} from '../src/world/expedition-asht-trail';
import {makeAshtPasture} from '../src/world/expedition-asht-pasture';
import {ASHT_TRAIL_LAMB,ASHT_TRAIL_MASK,ASHT_TRAIL_SECRET,ashtTrailCheckpoint,isAuthoredAshtTrail} from '../src/world/asht-trail-route';
import {boundaries,CELL_H,CELL_W,checkRoomShape,mapAnchor,ownsCell,parseRoom} from '../src/world/room';
import {expeditionAshtTrailArchitecture} from '../src/gfx/expedition-asht-trail';
import {expeditionAshtTrailPastureBank,expeditionPastureTrailApron,isAshtPasturePreviewPair} from '../src/gfx/expedition-asht-pasture';
import {previewOpenings} from '../src/world/preview-passages';
import type {SceneGlow} from '../src/gfx/scenery';
import {mask,run,TestHost} from './helpers';

vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));

test('the three retired cells are solid sentinel rock and all four authored builder variants retain their exact prior gameplay',()=>{
  const variants=[];
  for(const east of [false,true])for(const west of [false,true]){
    const r=makeAshtTrail(east,west),{map}=parseRoom(r);
    variants.push([r.rows,r.ents,r.decorations]);
    expect([r.x,r.y,r.w,r.h,r.footprint,r.secret,r.indoor]).toEqual([-19,-11,6,3,ASHT_TRAIL_MASK,true,false]);
    expect(ASHT_TRAIL_MASK).toEqual(['000000','111111','000110']);
    expect(isAuthoredAshtTrail(r)).toBe(true);
    expect(isAuthoredAshtTrail({...r,x:r.x+1})).toBe(false);
    expect(isAuthoredAshtTrail({...r,footprint:['110000','111111','100110']})).toBe(false);
    expect(checkRoomShape(r)).toEqual([]);
    expect(mapAnchor(r)).toEqual([2.5,1.5]);
    expect(r.footprint?.join('').split('1').length).toBe(9);
    for(const [cx,cy] of [[0,0],[1,0],[0,2]]){
      expect(ownsCell(r,cx,cy)).toBe(false);
      for(let y=cy*CELL_H;y<(cy+1)*CELL_H;y++)for(let x=cx*CELL_W;x<(cx+1)*CELL_W;x++){
        expect(r.rows[y]?.[x]).toBe('#');expect(map.get(x,y)).toBe(T.SOLID);
      }
    }
    for(const b of boundaries(r))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
      const want=y>=23&&y<=27&&east&&x===179?T.FAKE:y>=23&&y<=27&&west&&x===0?T.EMPTY:T.SOLID;
      expect(map.get(x,y),`${x},${y}`).toBe(want);
    }
  }
  // Captured from official a207e5e4 before changing the footprint.
  expect(createHash('sha256').update(JSON.stringify(variants)).digest('hex')).toBe('c813e2096c40fa61b8dff4ec767fd7793887cfbd51f8d056e88d7ee25f6620cb');
});

test('ordinary west face, sealed lower Pasture wall and historical checkpoint proofs remain independent',()=>{
  const r=makeAshtTrail(true,true),pasture=makeAshtPasture(true,true,true);
  for(let y=23;y<=27;y++){
    expect(r.rows[y]?.[0]).toBe('.');expect(pasture.rows[y]?.[119]).toBe('.');
    expect(r.rows[y]?.[179]).toBe('?');
  }
  for(let y=34;y<51;y++)expect(pasture.rows[y]?.[119]).toBe('#');
  expect(previewOpenings(r,pasture,-1,1)).toEqual([]);
  expect(previewOpenings(pasture,r,4,1)).toEqual([]);
  expect(isAshtPasturePreviewPair(r,pasture,-1,1)).toBe(true);
  expect(isAshtPasturePreviewPair(pasture,r,4,1)).toBe(true);
  expect(isAshtPasturePreviewPair(r,pasture,-1,2)).toBe(false);
  const empty={visited:[],collected:[],flags:{}};
  expect(ashtTrailCheckpoint(empty)).toBe('l_pier');
  expect(ashtTrailCheckpoint({...empty,visited:['a_trail']})).toBe('a_trail');
  expect(ashtTrailCheckpoint({...empty,collected:[ASHT_TRAIL_SECRET]})).toBe('a_trail');
  expect(ashtTrailCheckpoint({...empty,flags:{[ASHT_TRAIL_LAMB]:1}})).toBe('a_trail');
  expect(ashtTrailCheckpoint({...empty,flags:{[ASHT_TRAIL_LAMB]:-1}})).toBe('l_pier');
});

test('both real authored painters and reciprocal apron remain pixel-primitive-identical',()=>{
  const r=makeAshtTrail(true,true),pasture=makeAshtPasture(true,true,true);
  const raster=(paint:((c:CanvasRenderingContext2D,g:SceneGlow[])=>void)|undefined)=>{
    const marks:[number,number,number,number,string][]=[],g:SceneGlow[]=[];
    const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push([x,y,w,h,this.fillStyle]);}};
    expect(paint).toBeDefined();paint!(c as unknown as CanvasRenderingContext2D,g);
    return [marks,g] as const;
  };
  const r0=[raster(expeditionAshtTrailPastureBank(r,pasture,expeditionAshtTrailArchitecture(r))),
    raster(expeditionPastureTrailApron(pasture,r,-1)),raster(expeditionPastureTrailApron(r,pasture,1))];
  expect(r0.map(([m,g])=>[m.length,g.length])).toEqual([[2683,0],[76,0],[95,0]]);
  expect(createHash('sha256').update(JSON.stringify(r0)).digest('hex')).toBe('2bbeb931526945292b353174e5b4dab36b5002a1339a5cedcf18f33435dd7779');
});

test('native no-kit Player/Input still descends to both flocks and climbs back along the old treads and west bank',()=>{
  const r=makeAshtTrail(true,true),p=new Player(),host=new TestHost(parseRoom(r).map,[]);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>run(p,host,n,()=>mask(...keys));
  const x=()=>p.cx/TILE,foot=()=>p.bottom/TILE;
  const walk=(to:number,settle=22)=>{
    const dir=x()<to?'right':'left';
    const reached=()=>dir==='right'?x()>=to:x()<=to;
    for(let i=0;i<420&&!reached();i++)tick(1,dir);
    expect(reached(),`target=${to} x=${x()} feet=${foot()}`).toBe(true);
    tick(settle);
  };
  const align=(to:number)=>walk(to,10);
  const jump=(to:number,f:number)=>{
    tick(2);
    for(let i=0;i<55;i++){
      if(i>0&&p.onGround&&foot()===f&&Math.abs(x()-to)<.2){tick(5);return;}
      const keys:Parameters<typeof mask>=Math.abs(x()-to)<.2?[]:[x()<to?'right':'left'];
      if(i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([foot(),Math.round(x())]).toEqual([f,Math.round(to)]);
  };
  p.place(172.5*TILE-p.body.w/2,28*TILE-p.body.h);tick(10);
  for(const [to,f] of [[161.5,31],[148.5,34],[141.5,37],[133.5,40],[126.5,43]] as const){
    walk(to);
    if(foot()<f){tick(2);tick(1,'down','jump');for(let i=0;i<70&&!(p.onGround&&foot()===f);i++)tick(1);}
    expect(foot()).toBe(f);
  }
  walk(119.5);expect(foot()).toBe(43);
  for(const [from,to,f] of [[127.5,131.5,40],[136.5,138.5,37],[143.5,145.5,34],[148.5,151.5,31],[161.5,165.5,28]] as const){
    walk(from);jump(to,f);
  }
  walk(172.5);expect(foot()).toBe(28);
  p.place(112.5*TILE-p.body.w/2,43*TILE-p.body.h);tick(10);
  for(const [from,to,f] of [[109.5,106.5,40],[105.5,102.5,37],[101.5,98.5,34],[97.5,94.5,31],[93.5,90.5,28],[72.5,69.5,26],[37,33.5,31],[19.5,15.5,28]] as const){
    align(from);jump(to,f);
  }
  walk(3.5);expect(foot()).toBe(28);
  walk(33.5);jump(37.5,29);walk(52.5);jump(55.5,26);
  walk(113.5);expect(foot()).toBe(43);
  expect(host.events).not.toContain('hazard');
});
