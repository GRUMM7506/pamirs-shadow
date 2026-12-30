import { expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { gateOpen } from '../src/game/entities/mech';
import type { Play } from '../src/game/play';
import { boundaries, checkRoomShape, parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { fabricSailCheckpoint, FABRIC_SAIL_LAYOUT as a, FABRIC_SAIL_MASK, fabricSailGust, fabricSailWind, makeFabricSail } from '../src/world/expedition-fabric-sail';
import { makeStoneShelter, STONE_SHELTER_SAIL_GATE } from '../src/world/expedition-stone-shelter';
import { mask, run, TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/dialog',()=>({DialogModal:class {}}));
vi.mock('../src/ui/labels',()=>({}));

test('059 retains the atlas shape; only paired faces join, and the Bowl is still stone',()=>{
  for(const [west,south] of [[false,false],[true,false],[true,true]] as const){
    const def=makeFabricSail(west,south),{map,ents}=parseRoom(def);
    expect([def.x,def.y,def.w,def.h,def.footprint]).toEqual([11,-22,7,4,FABRIC_SAIL_MASK]);
    expect(checkRoomShape(def)).toEqual([]);
    const passages=[];
    for(const b of boundaries(def))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)passages.push([x,y,map.get(x,y)]);
    }
    expect(passages.sort()).toEqual([
      ...(west?[6,7,8,9,10].map(y=>[0,y,T.EMPTY]):[]),
      ...(south?[193,194,195,196].map(x=>[x,67,T.EMPTY]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual(
      Array.from({length:Number(west)+Number(south)},()=>STONE_SHELTER_SAIL_GATE),
    );
    expect(ents.some(e=>['save','lever','shrine','coins','enemy'].includes(e.type))).toBe(false);
    expect(map.data.includes(T.WATER)).toBe(false);
  }
});

test('059 live west pair has the exact atlas-centered shutter and inherited Continue recovery',()=>{
  const shelter=makeStoneShelter(true,true), sail=makeFabricSail(true,false);
  for(const windows of [previewOpenings(shelter,sail,2,2),previewOpenings(sail,shelter,-1,0)]){
    expect(windows).toHaveLength(4);
    expect(windows.every(q=>!q.verticalTravel&&q.gates.join('|')===STONE_SHELTER_SAIL_GATE)).toBe(true);
  }
  const prior={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1},bosses:['dark'],abilities:['wall','swim','double']};
  expect(fabricSailCheckpoint(prior)).toBe('p_sail');
  expect(fabricSailCheckpoint({...prior,abilities:['wall','swim']})).toBe('k_fann_drain');
  expect(fabricSailCheckpoint({...prior,bosses:[]})).toBe('k_fann_drain');
});

test('native shutters on both faces accept a legacy Dark boss-array with owned Double only',()=>{
  for(const def of [makeStoneShelter(true,true),makeFabricSail(true,true)]){
    const open=(abilities:string[],bosses:string[],flags:Record<string,number>={})=>
      gateOpen({def,save:{abilities,bosses,flags}} as Play,STONE_SHELTER_SAIL_GATE);
    expect(open(['double'],['dark'])).toBe(true);
    expect(open(['double'],[],{'boss:dark':1})).toBe(true);
    expect(open(['double'],[])).toBe(false);
    expect(open(['dash','swim','wall'],['dark'])).toBe(false);
    expect(open(['double'],[],{'boss:dark':-1})).toBe(false);
  }
});

test('the cloth and player use the same signed gust, and the catch and shaft stay dry and still',()=>{
  expect(fabricSailWind(65*TILE,8*TILE,70)).toBe(fabricSailGust(70));
  expect(fabricSailWind(65*TILE,8*TILE,70)).toBeGreaterThan(.45);
  expect(fabricSailWind(65*TILE,8*TILE,210)).toBeLessThan(-.45);
  for(const [x,y] of [[4,10],[66,14],[106,40],[190,62]])
    expect(fabricSailWind(x*TILE,y*TILE,70)).toBe(0);
});

function fixture(x:number,f:number,time=0,paired=false){
  const p=new Player(),h=new TestHost(parseRoom(makeFabricSail(true,paired)).map,['dash','double']);
  h.wind=()=>fabricSailWind(p.cx,p.cy,time);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){run(p,h,1,()=>mask(...keys));time++;}
  };
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const walk=(to:number,tol=.27)=>{
    for(let i=0;i<80;i++){
      const d=to-cx();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(55,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('Walk '+to+' from '+cx()+' / '+feet());
  };
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(3);
  return {p,h,tick,walk,feet,cx,phase:()=>time%280};
}

test('native jumps and lost momentum: a mistimed advance falls into the fold, retry reaches the lip',()=>{
  const failed=fixture(60.5,10,207);
  failed.tick(5,'right','jump');failed.tick(1,'right','dash');failed.tick(34,'right');failed.tick(25);
  expect(failed.feet()).toBe(a.catch[2]);
  expect(failed.p.onGround).toBe(true);
  const ok=fixture(59.5,10,25);
  ok.tick(22,'right','jump');ok.tick(1,'right');ok.tick(18,'right','jump');
  ok.tick(1,'right','dash');ok.tick(37,'right');ok.tick(20);
  expect(ok.cx()).toBeGreaterThan(a.landing[0]);
  expect(ok.feet()).toBe(a.landing[1]);
});

test('native walk from the Shelter lip turns down through all four levels and uses the braces to return',()=>{
  const j=fixture(2.5,11);
  const stand=(f:number)=>expect([j.feet(),j.p.onGround,j.p.inWater],`x=${j.cx()}`).toEqual([f,true,false]);
  const hop=(d:'left'|'right',n=25)=>{j.tick(n,d,'jump');j.tick(35);};
  j.walk(41.8);stand(12);
  hop('right');stand(10);
  j.walk(59.5,.12);
  j.tick((25-j.phase()+280)%280);
  j.tick(22,'right','jump');j.tick(1,'right');j.tick(18,'right','jump');
  j.tick(1,'right','dash');j.tick(37,'right');j.tick(20);stand(9);
  j.walk(103.5,.24);j.tick(210);stand(63);
  j.walk(148.8);j.tick(25);
  hop('right',20);
  j.walk(174.3);hop('right',20);
  j.walk(188);j.tick(25);stand(64);
  j.walk(195);j.tick(20);stand(67);
  // The Whistle wall is still stone in this build. Its dry lip does not trap a return.
  hop('left',25);stand(64);
  j.walk(146);j.tick(25);
  j.walk(121.5);j.tick(22);
  hop('left',22);stand(63);
  j.walk(108.4,.24);
  j.tick(20);
  expect(j.feet()).toBe(63);
  let hops=0;
  while(j.feet()>17&&hops++<14){
    const lower=j.feet();
    j.tick(17,'jump');j.tick(1);j.tick(17,'jump');j.tick(40);
    expect(j.feet()).toBeLessThan(lower);
  }

  stand(17);
  j.walk(105.65,.23);
  j.tick(15,'jump','left');j.tick(1);j.tick(30,'jump','left');j.tick(35);
  stand(14);
  j.walk(97.5,.23);
  j.tick(17,'jump');j.tick(1);j.tick(26,'jump','left');j.tick(35);stand(9);
  j.walk(71.4,.22);
  j.walk(65,.2);j.tick(12);stand(16);
  j.walk(63.7,.15);hop('left',13);stand(13);
  j.walk(61.8,.18);j.tick(14,'jump');j.tick(1);j.tick(20,'left','jump');j.tick(35);stand(10);
  j.walk(42,.25);j.walk(19.4,.22);
  hop('left',14);stand(11);
  j.walk(2.5,.25);stand(11);
  expect(j.h.events).not.toContain('hazard');
});
