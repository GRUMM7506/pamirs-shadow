import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { BeachSafety } from '../src/game/entities/beach-safety';
import type { Play } from '../src/game/play';
import { Player } from '../src/game/player';
import {
  BEACH_OVERLOOK_CLIFF as cliff, BEACH_OVERLOOK_LAYOUT as b,
  beachOverlookCheckpoint, makeBeachOverlook,
} from '../src/world/expedition-beach-overlook';
import { UPPER_PIER_NET as net } from '../src/world/expedition-upper-pier';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));
vi.mock('../src/ui/labels',()=>({promptLabel:vi.fn()}));

test('Beach reserves only two independently paired faces; future mouths are bedrock',()=>{
  for(const [crown,cliffs] of [[false,false],[true,false],[true,true]] as const){
    const def=makeBeachOverlook(crown,cliffs), {map,ents}=parseRoom(def), clear=[];
    expect(checkRoomShape(def)).toEqual([]);
    for(const s of boundaries(def))for(let i=0;i<s.length;i++){
      const x=s.x+(s.dy?i:0),y=s.y+(s.dx?i:0);
      if(map.get(x,y)!==T.SOLID)clear.push([x,y,map.get(x,y)]);
    }
    const want=[
      ...(crown?[40,41,42,43,44].map(y=>[0,y,T.EMPTY]):[]),
      ...(cliffs?[163,164,165,166].map(x=>[x,101,T.EMPTY]):[]),
    ];
    expect(clear.sort()).toEqual(want.sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([
      ...(crown?[net]:[]),...(cliffs?[cliff]:[]),
    ]);
    expect(ents.filter(e=>e.type==='beachShoreWindow').map(e=>e.mark)).toEqual([0,1,2]);
    expect(ents.some(e=>['save','secret','coins','shrine','enemy'].includes(e.type))).toBe(false);
  }
  const s={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1},bosses:['dark'],abilities:['swim','double']};
  expect(beachOverlookCheckpoint(s)).toBe('l_crown');
  expect(beachOverlookCheckpoint({...s,flags:{...s.flags,[net]:1}})).toBe('l_beach');
});

function fixture(x:number,f:number,cliffs=false){
  const p=new Player(),h=new TestHost(parseRoom(makeBeachOverlook(true,cliffs)).map,['dash','double']);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>run(p,h,n,()=>mask(...keys));
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const stand=(y:number)=>expect([feet(),p.onGround,p.inWater]).toEqual([y,true,false]);
  const walk=(to:number,tol=.22)=>{
    for(let i=0;i<40;i++){
      const a=to-cx();if(Math.abs(a)<=tol)return;
      tick(Math.max(1,Math.min(80,Math.floor((Math.abs(a)-tol)*6))),a>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const hop=()=>{tick(38,'jump');tick(12);};
  const two=()=>{tick(19,'jump');tick(1);tick(38,'jump');tick(12);};
  const fall=()=>{tick(2,'down','jump');tick(40);};
  const goUp=(to:number)=>{for(let i=0;i<60&&cx()>to;i++){
    tick(Math.max(1,Math.min(24,Math.round((cx()-to)*5))),'left','jump');tick(35);
  }expect(cx()).toBeLessThanOrEqual(to);};
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(4);
  return {p,h,cx,feet,stand,tick,walk,hop,two,fall,goUp};
}

test('only a grounded fresh safety action with the genuine Crown flag is durable',()=>{
  const j=fixture(160.5,96), q=new BeachSafety(...b.safety);
  const s={
    player:j.p,input:j.h.input,modal:null,game:{settings:{lang:'en'}},
    save:{flags:{} as Record<string,number>,coins:9,collected:['old']},autosave:vi.fn(),toastMsg:vi.fn(),
  };
  const p=s as unknown as Play;
  const press=()=>{j.tick(1);j.tick(1,'up');};
  press();q.update(p);expect(s.save.flags).toEqual({});
  s.save.flags[net]=1;
  j.tick(1,'up');q.update(p);
  expect(q.secured(p)).toBe(false);
  s.modal={} as never;press();q.update(p);s.modal=null;
  j.tick(1,'jump');j.tick(1,'up');q.update(p);expect(q.secured(p)).toBe(false);
  j.tick(60);press();q.update(p);
  expect(s.save).toEqual({flags:{[net]:1,[cliff]:1},coins:9,collected:['old']});
  expect(s.autosave).toHaveBeenCalledTimes(1);
  const reentered=new BeachSafety(...b.safety);press();reentered.update(p);
  expect(reentered.secured(p)).toBe(true);
  expect(s.autosave).toHaveBeenCalledTimes(1);
});

test('dry upper lookout from the west, failed span recovery and real extreme-window descent',()=>{
  const j=fixture(2.5,45);
  j.walk(60.5);j.stand(47);
  j.walk(66.5);j.tick(12);j.stand(50);
  j.walk(63.5);
  j.tick(8,'jump');j.tick(13,'left','jump');j.tick(40);j.stand(47);
  j.walk(61.1);
  j.tick(12,'right','jump');j.tick(1,'right');j.tick(10,'right','dash');j.tick(10,'right');
  j.tick(28,'right','jump');j.tick(35);
  expect(j.cx()).toBeGreaterThan(70);j.stand(45);
  j.walk(137);j.stand(49);
  j.walk(142.5);j.stand(51);
  j.walk(146.5);j.stand(54);
  j.walk(149.5);j.tick(12);j.stand(57);
  j.walk(155);j.tick(12);j.stand(59);
  expect(j.h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
});

test('lower safety deck, true ledges, long rise and safe reverse over the windows',()=>{
  const j=fixture(155,59);
  j.walk(161.5);j.stand(65);
  j.walk(167);j.stand(70);
  j.walk(161.5);j.stand(75);
  j.walk(167);j.stand(80);
  j.walk(161.5);j.stand(85);
  j.walk(167);j.stand(90);
  j.walk(161.5);j.stand(93);
  j.fall();j.stand(96);
  expect(j.cx()).toBeGreaterThan(160);
  j.hop();j.stand(93);
  function rise(right:boolean,f:number){
    j.tick(13,'jump');j.tick(11,'jump',right?'right':'left');j.tick(1);
    j.tick(36,'jump');j.tick(12);
    j.stand(f);
  }
  rise(true,90);rise(false,85);rise(true,80);rise(false,75);rise(true,70);rise(false,65);
  j.walk(157.5);j.two();j.stand(59);
  j.goUp(143);j.stand(51);
  j.goUp(123);j.stand(49);
  j.goUp(72);j.walk(70.6);j.stand(45);
  j.tick(14,'left','jump');j.tick(1,'left');j.tick(10,'left','dash');j.tick(21,'left');j.tick(35);
  expect(j.cx()).toBeLessThan(62);j.stand(47);
  j.goUp(16);j.walk(2.5);j.stand(45);
  expect(j.h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
});

test('the reserved paired roof includes a physical return tread without moving the safety station',()=>{
  const def=makeBeachOverlook(true,true), {map}=parseRoom(def);
  expect(map.get(160,96)).toBe(T.SOLID);
  expect(map.get(164,101)).toBe(T.EMPTY);
  expect(map.get(164,99)).toBe(T.ONEWAY);
  const j=fixture(160.5,96,true);
  j.walk(164.5);j.tick(20);j.stand(99);
  j.tick(9,'jump');j.tick(17,'left','jump');j.tick(35);j.stand(96);
  expect(j.cx()).toBeLessThan(163);
});

test('installed reciprocal mouths are exact and preserve the old Shore caches and walkway',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const c=EXPEDITION.find(r=>r.id==='l_crown')!;
  const d=EXPEDITION.find(r=>r.id==='l_beach')!;
  const e=EXPEDITION.find(r=>r.id==='l_cliffs')!;
  const horn=EXPEDITION.find(r=>r.id==='l_horn')!;
  for(const p of [previewOpenings(d,horn,0,-1),previewOpenings(horn,d,0,3)]){
    expect(p).toHaveLength(3);
    expect(p.every(q=>q.verticalTravel&&q.gates.join()===net)).toBe(true);
  }
  for(const p of [previewOpenings(c,d,7,1),previewOpenings(d,c,-1,2)]){
    expect(p).toHaveLength(4);
    expect(p.every(q=>!q.verticalTravel&&q.gates.join()===net)).toBe(true);
  }
  for(const p of [previewOpenings(d,e,5,6),previewOpenings(e,d,0,-1)]){
    expect(p).toHaveLength(3);
    expect(p.every(q=>q.verticalTravel&&q.gates.join()===cliff)).toBe(true);
  }
  expect(e.ents?.filter(q=>q.type==='coins')).toEqual([
    {type:'coins',key:'coins:l_cliffs:survey',purse:true,x:6,y:8,amount:45},
    {type:'coins',key:'coins:l_cliffs:lower',purse:true,x:87,y:59,amount:30},
  ]);
  expect(e.rows[7]!.slice(3,10)).toBe('???????');
  expect(e.rows[8]!.slice(3,10)).toBe('???????');
  for(const y of [40,41,42,43,44]){
    expect(e.rows[y]![0]).toBe('.');
    expect(e.rows[y]![89]).toBe('.');
  }
});
