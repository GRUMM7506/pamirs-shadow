import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player,type Ability } from '../src/game/player';
import {
  makePamirChasm, PAMIR_CHASM_LAYOUT as a, PAMIR_CHASM_MASK, PAMIR_CHASM_PEAK_GATE, pamirChasmPeakUnlocked,
} from '../src/world/expedition-pamir-chasm';
import { RELIEF_DONE_FLAG } from '../src/world/expedition-relief-winch';
import { PAMIR_RETURN } from '../src/world/pamir-return';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

test('only actually paired Shelter, Camp and Peak faces can open, with the three exact independent peak conditions',()=>{
  for(const [shelter,peak,camp] of [[false,false,false],[true,false,false],[true,true,true]] as const){
    const r=makePamirChasm(shelter,peak,camp),{map,ents}=parseRoom(r),open=[];
    expect(r.footprint).toEqual(PAMIR_CHASM_MASK);
    expect(checkRoomShape(r)).toEqual([]);
    for(const d of boundaries(r))for(let i=0;i<d.length;i++){
      const x=d.x+(d.dy?i:0),y=d.y+(d.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y]);
    }
    expect(open.sort()).toEqual([
      ...(shelter?[6,7,8,9,10].map(y=>[89,y]):[]),...(camp?[23,24,25,26,27].map(y=>[0,y]):[]),
      ...(peak?[73,74,75,76].map(x=>[x,0]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([...(camp?[PAMIR_CHASM_PEAK_GATE]:[]),...(peak?[PAMIR_CHASM_PEAK_GATE]:[])]);
    expect(ents.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual(a.rings);
    expect(ents.filter(e=>e.type==='reliefReturnAnchor').map(e=>[e.x,e.y])).toEqual(a.returnRings);
    expect(map.data.includes(T.SPIKE)).toBe(false);
    expect(map.get(87,11)).toBe(T.SOLID);
    for(const [x,y] of a.rings)expect(map.get(x,y)).toBe(T.EMPTY);
  }
  const ready={flags:{[RELIEF_DONE_FLAG]:1,[PAMIR_RETURN.sent]:1},abilities:['hook']};
  expect(pamirChasmPeakUnlocked(ready)).toBe(true);
  expect(pamirChasmPeakUnlocked({...ready,abilities:['dash','double']})).toBe(false);
  expect(pamirChasmPeakUnlocked({...ready,flags:{[PAMIR_RETURN.sent]:1}})).toBe(false);
  expect(pamirChasmPeakUnlocked({...ready,flags:{[RELIEF_DONE_FLAG]:1}})).toBe(false);
});

function fixture(x:number,f:number,abilities:Ability[]=['dash','hook','double'],peak=false) {
  const p=new Player(),h=new TestHost(parseRoom(makePamirChasm(true,peak)).map,abilities);
  h.anchors=()=>a.rings.map(([tx,ty])=>({x:(tx+.5)*TILE,y:(ty+.5)*TILE,active:true}));
  const tick=(n:number,...keys:Parameters<typeof mask>)=>run(p,h,n,()=>mask(...keys));
  const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
  const stand=(f:number)=>expect([feet(),p.onGround,p.inWater],`x=${cx()}, f=${feet()}`).toEqual([f,true,false]);
  const walk=(to:number,tol=.30)=>{
    for(let i=0;i<65;i++){
      const d=to-cx();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(75,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const drop=()=>{tick(2,'down','jump');tick(30);};
  const double=(dir?:'left'|'right',n=26)=>{
    tick(17,'jump');tick(1);tick(n,'jump',...(dir?[dir]:[]));tick(35);
  };
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(6);
  return {p,h,tick,cx,feet,walk,stand,drop,double};
}

test('dry approach and the same fallback up to Shelter work even without Hook',()=>{
  const j=fixture(87,11,['dash','double']);
  j.stand(11);
  j.walk(80.6);j.tick(30);j.stand(15);
  for(const f of [19,22,25,28]){j.drop();j.stand(f);}
  j.drop();j.stand(31);
  j.walk(67);j.double();j.stand(27);
  j.tick(34,'jump');j.tick(10);j.stand(24);
  j.walk(74.8);j.tick(40);j.stand(31);
  j.walk(80.6);
  for(const f of [25,19,15]){j.double();j.stand(f);}
  j.double('right',33);j.stand(11);
  j.walk(87);j.stand(11);
  expect(j.h.events.filter(e=>['hazard','deep','drown'].includes(e))).toEqual([]);
});

test('native Hook visits all three anchored rings and reaches the dry upper perch even with Peak sealed',()=>{
  const j=fixture(66.5,24);
  const expected=a.rings.map(([x,y])=>({x:(x+.5)*TILE,y:(y+.5)*TILE}));
  j.tick(1,'up','right','dash');
  expect(j.p.hookTarget).toMatchObject(expected[0]);
  for(let i=1;i<3;i++){
    j.tick(6,'up','right');j.tick(1,'up','right','dash');
    for(let n=0;n<40&&j.p.hookTarget?.x!==expected[i]!.x;n++)j.tick(1,'up','right');
    expect(j.p.hookTarget).toMatchObject(expected[i]);
  }
  j.tick(78);j.stand(9);
  expect(j.h.events.filter(e=>e==='hook')).toHaveLength(3);
  expect(j.h.map.get(74,0)).toBe(T.SOLID);
  j.walk(72.5);j.drop();j.tick(60);j.stand(24);
});

test('the paired-only summit hatch has a normal recovery tread and a reachable upward exit; detached stone cannot open',()=>{
  const j=fixture(74.5,9,['double'],true);
  j.double();j.stand(4);
  j.tick(17,'jump');j.tick(1);j.tick(15,'jump');
  expect(j.p.bottom).toBeLessThan(0);
  const detached=fixture(74.5,9,['double']);
  detached.double();detached.stand(9);
  expect(detached.h.map.get(74,0)).toBe(T.SOLID);
});

test('only Shelter and Chasm are a real reciprocal installed pair, and old incomplete addresses fall back without grants',async()=>{
  const { EXPEDITION } = await import('../src/world/expedition');
  const { previewOpenings } = await import('../src/world/preview-passages');
  const { pamirChasmCheckpoint } = await import('../src/world/expedition-pamir-chasm');
  const shelter=EXPEDITION.find(r=>r.id==='p_relief_shelter')!,chasm=EXPEDITION.find(r=>r.id==='p_bridge')!;
  for(const seams of [previewOpenings(shelter,chasm,-1,0),previewOpenings(chasm,shelter,3,0)]){
    expect(seams).toHaveLength(4);
    expect(seams.every(s=>!s.verticalTravel&&s.gates.length===0)).toBe(true);
  }
  expect(EXPEDITION.some(r=>r.id==='p_peak')).toBe(true);
  expect(EXPEDITION.some(r=>r.id==='p_camp')).toBe(true);
  const before={flags:{p_watch_route_ready:1,pamir_rope_set:1},bosses:['dark'],abilities:['hook']};
  expect(pamirChasmCheckpoint(before)).toBe('p_relief_winch');
  const arrived={...before,flags:{...before.flags,[RELIEF_DONE_FLAG]:1}};
  expect(pamirChasmCheckpoint(arrived)).toBe('p_bridge');
  expect(pamirChasmCheckpoint({...arrived,abilities:[]})).toBe('p_shrine');
  expect(before.flags).toEqual({p_watch_route_ready:1,pamir_rope_set:1});
  expect(arrived.flags[PAMIR_RETURN.sent as keyof typeof arrived.flags]).toBeUndefined();
});
