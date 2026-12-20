import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { overlapXYWH } from '../src/engine/math';
import { PamirWatchRoute } from '../src/game/entities/pamir-watch-route';
import type { Entity } from '../src/game/entity';
import { Player,type Ability } from '../src/game/player';
import { Play } from '../src/game/play';
import { iceGullyCheckpoint,isAuthoredIceGully,makeIceGully,ICE_GULLY_LAYOUT as a } from '../src/world/expedition-ice-gully';
import { WATCH_ROUTE as W } from '../src/world/pamir-watch-route';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

test('Gully opens only paired apertures with no physical gate placed on an asymmetric mouth',()=>{
  for(const [board,wind] of [[false,false],[true,false],[true,true]] as const){
    const d=makeIceGully(board,wind),{map,ents}=parseRoom(d),open=[];
    expect(isAuthoredIceGully(d)).toBe(true);
    expect(checkRoomShape(d)).toEqual([]);
    for(const b of boundaries(d))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y]);
    }
    expect(open.sort()).toEqual([
      ...(board?[6,7,8,9,10].map(y=>[119,y]):[]),
      ...(wind?[57,58,59,60,61].map(y=>[0,y]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='pamirWatchRoute')).toEqual([
      {type:'pamirWatchRoute',x:a.pin[0],y:a.pin[1],part:'pin'},
    ]);
    expect(ents.some(e=>['gate','secret','coins','save','anchor','enemy'].includes(e.type))).toBe(false);
    expect(map.get(a.pin[0],11)).toBe(T.SOLID);
    expect(map.data.includes(T.WATER)).toBe(false);
  }
});

function fixture(x:number,f:number,abilities:Ability[]=['pogo','double'],wind=false){
  const p=new Player(),h=new TestHost(parseRoom(makeIceGully(true,wind)).map,abilities);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>run(p,h,n,()=>mask(...keys));
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const stand=(y:number)=>expect([feet(),p.onGround,p.inWater],`x=${cx()}`).toEqual([y,true,false]);
  const walk=(to:number,tol=.35)=>{
    for(let i=0;i<45;i++){
      const dx=to-cx();if(Math.abs(dx)<=tol)return;
      tick(Math.max(1,Math.min(80,Math.floor((Math.abs(dx)-.19)*6))),dx>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(4);
  return {p,h,tick,feet,cx,stand,walk};
}

test('Player arriving dry from Board can jump directly above the native pin; only its first authentic Pogo hit persists',()=>{
  const j=fixture(116.7,11,['pogo']);
  j.walk(107.5);j.stand(11);
  const pin=new PamirWatchRoute(...a.pin,'pin');
  const state={
    player:j.p,has:(ab:Ability)=>j.h.has(ab),
    save:{flags:{} as Record<string,number>,amulets:[],equipped:[],coins:89,collected:['existing']},
    autosave:vi.fn(),toastMsg:vi.fn(),
  };
  const play=state as unknown as Play;
  const down=(t:number)=>Play.prototype.attackBox.call(play,{t,dir:'down',combo:0,facing:-1,hit:new Set<Entity>(),pogoDone:false,kind:'normal'});
  expect(pin.onHit(play,1,-1,'melee')).toBe(false);
  j.tick(30,'jump');
  expect(j.p.onGround).toBe(false);
  let contact=false;
  for(let t=1;t<=13;t++){
    j.tick(1,'down','attack');
    const attack=down(t);
    if(attack.y<pin.y&&overlapXYWH(attack.x,attack.y,attack.w,attack.h,pin.x,pin.y,pin.w,pin.h)){
      contact=true;break;
    }
  }
  expect(contact).toBe(true);
  j.h.abilities=[];
  expect(pin.onHit(play,1,0,'pogo')).toBe(false);
  expect(state.autosave).not.toHaveBeenCalled();
  j.h.abilities=['pogo'];
  expect(pin.onHit(play,1,0,'pogo')).toBe(true);
  expect(new PamirWatchRoute(...a.pin,'pin').onHit(play,1,0,'pogo')).toBe(false);
  expect(state.autosave).toHaveBeenCalledTimes(1);
  expect(state.save).toMatchObject({coins:89,collected:['existing'],flags:{[W.clear]:1}});
  j.tick(55);j.walk(117);j.stand(11);
});

test('an impossible imported room cannot strand a courier behind the directional return',()=>{
  const old={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1,'design:rear':1},bosses:['dark']};
  const abilities:Ability[]=['swim','wall','double'];
  expect(iceGullyCheckpoint({...old,abilities})).toBe('v_foot');
  expect(iceGullyCheckpoint({...old,abilities:[...abilities,'pogo']})).toBe('p_watch_gully');
  expect(iceGullyCheckpoint({...old,abilities,flags:{...old.flags,[W.clear]:1}})).toBe('p_watch_gully');
  expect(iceGullyCheckpoint({...old,abilities,bosses:[]})).not.toBe('p_watch_gully');
});

test('the lower dry lookout and the pass back to the pin are physically connected without Hook',()=>{
  const east=fixture(109.5,11,['double','pogo'],true);
  const west=fixture(2.5,62,['double','pogo'],true);
  const apply=(j:typeof east,steps:readonly (readonly [number,...Parameters<typeof mask>])[])=>{
    for(const [n,...keys] of steps)j.tick(n,...keys);
    j.tick(47);
    expect(j.p.onGround).toBe(true);
  };
  for(const move of [
    [[140,'left']],[[330,'left']],[[28,'right']],[[2,'down','jump']],[[330,'left']],
  ] as const)apply(east,move);
  east.stand(62);
  expect(east.cx()).toBeLessThan(4);
  for(const move of [
    [[9,'right','jump'],[1,'right'],[27,'right','jump']],
    [[19,'right','jump'],[1,'right'],[15,'right','jump']],
    [[9,'right','jump'],[1,'right'],[27,'right','jump']],
    [[9,'right','jump'],[1,'right'],[42,'right','jump']],
    [[19,'right','jump'],[1,'right'],[15,'right','jump']],
    [[12,'right','jump']],
    [[9,'right','jump'],[1,'right'],[15,'right','jump']],
    [[9,'right','jump'],[1,'right'],[15,'right','jump']],
    [[12,'right','jump']],
    [[13,'jump'],[1],[16,'left','jump']],
    [[19,'right','jump'],[1,'right'],[15,'right','jump']],
    [[19,'right','jump'],[1,'right'],[58,'right','jump']],
    [[330,'right']],
    [[8,'left']],
    [[19,'left','jump'],[1,'left'],[15,'left','jump']],
    [[19,'left','jump'],[1,'left'],[15,'left','jump']],
    [[19,'right','jump'],[1,'right'],[15,'right','jump']],
    [[19,'right','jump'],[1,'right'],[58,'right','jump']],
    [[330,'right']],
  ] as const)apply(west,move);
  west.stand(11);
  expect(west.cx()).toBeGreaterThan(107);
  expect([...east.h.events,...west.h.events].filter(e=>['hazard','deep','drown'].includes(e))).toEqual([]);
});
