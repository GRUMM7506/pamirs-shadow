import { expect,test,vi } from 'vitest';
import { sound } from '../src/audio/sound';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { WindWhistlePost } from '../src/game/entities/wind-whistle-post';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import {
  makeWindWhistle, WIND_WHISTLE_GATE, WIND_WHISTLE_LAYOUT as b,
  whistlePush, windWhistleCheckpoint, windWhistleWind,
} from '../src/world/expedition-wind-whistle';
import { mask,run,TestHost } from './helpers';

vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));
vi.mock('../src/ui/labels',()=>({promptLabel:vi.fn()}));

test('only the exact paired roof cut opens, future side walls stay solid, and the old save is not granted gifts',()=>{
  for(const [sail,bowl] of [[false,false],[true,false],[true,true]] as const){
    const r=makeWindWhistle(sail,bowl), {map,ents}=parseRoom(r),clear=[];
    expect(checkRoomShape(r)).toEqual([]);
    for(const q of boundaries(r))for(let i=0;i<q.length;i++){
      const x=q.x+(q.dy?i:0),y=q.y+(q.dx?i:0);
      if(map.get(x,y)!==T.SOLID)clear.push([x,y,map.get(x,y)]);
    }
    expect(clear.sort()).toEqual([
      ...(sail?[13,14,15,16].map(x=>[x,0,T.EMPTY]):[]),
      ...(bowl?[40,41,42,43,44].map(y=>[149,y,T.EMPTY]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([
      ...(sail?[WIND_WHISTLE_GATE]:[]),...(bowl?[WIND_WHISTLE_GATE]:[]),
    ]);
    expect(ents.some(e=>['save','secret','coins','lever','shrine','enemy'].includes(e.type))).toBe(false);
    expect(map.get(15,3)).toBe(sail?T.ONEWAY:T.EMPTY);
    expect(map.get(15,6)).toBe(T.ONEWAY);
    expect(map.data.includes(T.WATER)).toBe(false);
  }
  const s={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1},bosses:['dark'],abilities:['wall','swim','double']};
  expect(windWhistleCheckpoint(s)).toBe('p_whistle');
  expect(windWhistleCheckpoint({...s,bosses:[],flags:{...s.flags,'boss:dark':1}})).toBe('p_whistle');
  expect(windWhistleCheckpoint({...s,abilities:['wall','swim']})).not.toBe('p_whistle');
  expect(windWhistleCheckpoint({...s,bosses:[]})).not.toBe('p_whistle');
});

function fixture(x:number,f:number,start=0){
  const p=new Player(),h=new TestHost(parseRoom(makeWindWhistle(true,false)).map,['dash','double','swim']);
  let ts=start;h.wind=()=>windWhistleWind(p.cx,p.cy,ts);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){run(p,h,1,()=>mask(...keys));ts++;}
  };
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const stand=(y:number)=>expect([feet(),p.onGround,p.inWater]).toEqual([y,true,false]);
  const walk=(to:number,tol=.28)=>{
    for(let i=0;i<50;i++){
      const a=to-cx();if(Math.abs(a)<=tol)return;
      tick(Math.max(a<0?5:1,Math.min(80,Math.floor((Math.abs(a)-tol)*6))),a>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const hop=()=>{tick(38,'jump');tick(12);};
  const double=()=>{tick(19,'jump');tick(1);tick(38,'jump');tick(12);};
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(4);
  return {p,h,cx,feet,stand,tick,walk,hop,double};
}

test('native dry route reaches the quiet cup, runs below the second stream, then returns to the roof springboard',()=>{
  const j=fixture(15.5,6,60);
  j.walk(38.2);j.stand(10);
  j.tick(12,'right','jump');j.tick(1,'right');j.tick(10,'right','dash');j.tick(11,'right');
  j.tick(18,'right','jump');j.tick(32);
  j.stand(8);
  j.walk(61.5);j.stand(10);
  expect(windWhistleWind(j.p.cx,j.p.cy,60)).toBe(0);
  j.walk(71.65);
  j.tick(14,'right','jump');j.tick(1,'right');j.tick(10,'right','dash');j.tick(18,'right');j.tick(31);
  j.stand(10);expect(j.cx()).toBeGreaterThan(78);

  j.walk(78.65,.35);
  j.tick(14,'left','jump');j.tick(1,'left');j.tick(10,'left','dash');j.tick(19,'left');j.tick(32);
  j.stand(10);expect(j.cx()).toBeLessThan(72);
  j.walk(55.5);j.tick(18,'left','jump');j.tick(35);j.stand(8);
  j.walk(46.6,.38);
  j.tick(12,'left','jump');j.tick(1,'left');j.tick(10,'left','dash');j.tick(19,'left');j.tick(36);
  j.stand(10);expect(j.cx()).toBeLessThan(40);
  j.walk(20.5);
  j.tick(19,'left','jump');j.tick(1,'left');j.tick(13,'left','jump');j.tick(43);j.stand(6);
  j.walk(15.4);j.hop();j.stand(3);
  expect(j.h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
});

test('a shortfall is caught below the crosswind without a ground bypass or death',()=>{
  const j=fixture(38.2,10,60);
  j.tick(45,'right');j.tick(35);
  j.stand(13);expect(j.cx()).toBeLessThan(46);
  j.walk(44.5);j.tick(14);j.stand(16);
  j.walk(41);j.hop();j.stand(13);
  j.tick(8,'jump');j.tick(18,'left','jump');j.tick(35);j.stand(10);
  expect(j.cx()).toBeLessThan(40);
});

test('right descent and reversal use the actual dry braces with no Wall',()=>{
  const j=fixture(119.5,10);
  j.walk(129.5);j.stand(14);
  for(const [x,f] of [[139,19],[128.5,24],[139,29],[128.5,34],[139,39],[129,45]] as const){
    j.walk(x);j.tick(13);j.stand(f);
  }
  j.walk(136.5);j.double();j.stand(39);
  // Adjacent braces overlap at the sheltered column, letting a steady,
  // ordinary two-impulse climb bring the courier back to the upper traverse.
  j.walk(133.5);
  for(const f of [34,29,24,19,14]){j.double();j.stand(f);}
  j.walk(124.5);j.tick(19,'jump');j.tick(1);j.tick(26,'left','jump');j.tick(35);j.stand(10);
  expect(j.cx()).toBeLessThan(123);
  expect(j.h.abilities).not.toContain('wall');
  expect(j.h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
});

test('the pocket is windless, and the three timed captions/chirps are local and cancellable',()=>{
  expect(whistlePush(60,false)).toBeLessThan(0);
  expect(whistlePush(180,false)).toBe(-0);
  expect(whistlePush(180,true)).toBeGreaterThan(0);
  expect(whistlePush(60,true)).toBe(0);
  for(const time of [0,60,120,180])expect(windWhistleWind(61.5*TILE,9*TILE,time)).toBe(0);
  const j=fixture(61.5,10), post=new WindWhistlePost(...b.cup);
  const state={
    player:j.p,input:j.h.input,modal:null,game:{settings:{lang:'en'}},
    save:{flags:{},coins:4},autosave:vi.fn(),toastMsg:vi.fn(),
  };
  const p=state as unknown as Play;
  const beat=(n:number,...k:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){j.tick(1,...k);post.update(p);}
  };
  vi.mocked(sound.sfx).mockClear();
  beat(1,'up');beat(37);
  expect(post.played).toBe(1);
  expect(state.toastMsg).toHaveBeenLastCalledWith(expect.stringContaining('First whistle'),'#c6d3be');
  beat(1);expect(post.played).toBe(2);
  beat(44);expect(post.played).toBe(3);
  expect(vi.mocked(sound.sfx).mock.calls).toEqual([['whistle',.81,.40],['whistle',1.04,.40],['whistle',.9,.40]]);
  expect(state.toastMsg).toHaveBeenLastCalledWith(expect.stringContaining('Third whistle'),'#c6d3be');
  beat(44);beat(1,'up');beat(34,'left');
  expect(post.age).toBe(-1);
  expect(vi.mocked(sound.sfx)).toHaveBeenCalledTimes(4);
  expect(state.save).toEqual({flags:{},coins:4});
  expect(state.autosave).not.toHaveBeenCalled();
});

test('installed Sail, Whistle, Bowl and Rear preserve their paired openings and later exact reciprocal mouths',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const sail=EXPEDITION.find(r=>r.id==='p_sail')!,whistle=EXPEDITION.find(r=>r.id==='p_whistle')!;
  for(const p of [previewOpenings(sail,whistle,6,4),previewOpenings(whistle,sail,0,-1)]){
    expect(p).toHaveLength(3);
    expect(p.every(o=>o.verticalTravel&&o.gates.join('|')===WIND_WHISTLE_GATE)).toBe(true);
  }
  const bowl=EXPEDITION.find(r=>r.id==='p_bowl')!, rear=EXPEDITION.find(r=>r.id==='p_back')!;
  for(const p of [previewOpenings(whistle,bowl,5,2),previewOpenings(bowl,whistle,3,6),
    previewOpenings(bowl,rear,6,6),previewOpenings(rear,bowl,-1,0)]){
    expect(p).toHaveLength(4);
    expect(p.every(o=>!o.verticalTravel&&o.gates.join('|')===WIND_WHISTLE_GATE)).toBe(true);
  }
  // Later authored rooms used to be intentionally absent. Confirm their
  // actual reciprocal mouths rather than retaining the obsolete absence check.
  const by=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
  for(const [a,b,i,j,count,vertical,gate] of [
    ['p_lens','p_whistle',2,0,4,false,'design:lens'],
    ['p_whistle','p_lens',-1,1,4,false,'design:lens'],
    ['p_back','p_turn',2,10,3,true,WIND_WHISTLE_GATE],
    ['p_turn','p_back',5,-1,3,true,WIND_WHISTLE_GATE],
    ['p_back','p_star_beacon',0,6,4,false,'all:boss:leopard,p_observatory_shutter'],
    ['p_star_beacon','p_back',2,1,4,false,'all:boss:leopard,p_observatory_shutter'],
    ['p_back','p_track_01',4,1,4,false,'all:ab:hook,boss:leopard'],
    ['p_track_01','p_back',-1,0,4,false,'all:ab:hook,boss:leopard'],
    ['p_track_01','p_track_02',2,2,4,false,'all:ab:hook,boss:leopard'],
    ['p_track_02','p_track_01',-1,1,4,false,'all:ab:hook,boss:leopard'],
    ['p_track_02','p_track_03',2,-1,3,true,'all:ab:hook,boss:leopard'],
    ['p_track_03','p_track_02',1,2,3,true,'all:ab:hook,boss:leopard'],
    ['p_track_03','p_track_04',4,2,3,true,'all:ab:hook,boss:leopard'],
    ['p_track_04','p_track_03',0,-1,3,true,'all:ab:hook,boss:leopard'],
    ['p_track_04','p_track_05',0,3,4,false,'all:ab:hook,boss:leopard'],
    ['p_track_05','p_track_04',3,0,4,false,'all:ab:hook,boss:leopard'],
    ['p_track_05','p_track_06',1,3,3,true,'all:ab:hook,boss:leopard'],
    ['p_track_06','p_track_05',0,-1,3,true,'all:ab:hook,boss:leopard'],
    ['p_track_06','p_track_07',2,3,3,true,'all:ab:hook,boss:leopard'],
    ['p_track_07','p_track_06',2,-1,3,true,'all:ab:hook,boss:leopard'],
    ['p_track_07','rim_wind_road',3,0,4,false,'all:boss:leopard,ab:hook'],
    ['rim_wind_road','p_track_07',-1,0,4,false,'all:boss:leopard,ab:hook'],
    ['rim_wind_road','rim_wind_end',2,1,4,false,'design:rim_wind_approach'],
    ['rim_wind_end','rim_wind_road',-1,2,4,false,'design:rim_wind_approach'],
    ['p_track_07','p_track_08',-1,2,4,false,'all:ab:hook,boss:leopard'],
    ['p_track_08','p_track_07',4,1,4,false,'all:ab:hook,boss:leopard'],
    ['p_track_08','p_track_09',-1,0,4,false,'all:ab:hook,boss:leopard'],
    ['p_track_09','p_track_08',1,2,4,false,'all:ab:hook,boss:leopard'],
    ['p_track_09','p_track_10',0,-1,3,true,'all:ab:hook,boss:leopard'],
    ['p_track_10','p_track_09',1,3,3,true,'all:ab:hook,boss:leopard'],
    ['p_track_10','p_rope',0,-1,3,true,'all:ab:hook,boss:leopard,design:snow'],
    ['p_rope','p_track_10',0,3,3,true,'all:ab:hook,boss:leopard,design:snow'],
    ['p_rope','p_track_01',0,-1,3,true,'all:ab:hook,boss:leopard,design:snow'],
    ['p_track_01','p_rope',0,3,3,true,'all:ab:hook,boss:leopard,design:snow'],
  ] as const){
    const openings=previewOpenings(by(a),by(b),i,j);
    expect(openings).toHaveLength(count);
    expect(openings.every(o=>o.verticalTravel===vertical&&o.gates.join('|')===gate)).toBe(true);
  }
  expect(previewOpenings(by('rim_wind_road'),by('rim_wind_cache'),1,-1)).toEqual([]); // secret must not be previewed
  const cacheReverse=previewOpenings(by('rim_wind_cache'),by('rim_wind_road'),0,2);
  expect(cacheReverse).toHaveLength(3);
  expect(cacheReverse.every(o=>o.verticalTravel&&o.gates.join('|')==='all:ab:hook,boss:leopard')).toBe(true);
});
