import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import type { Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Play } from '../src/game/play';
import { Player } from '../src/game/player';
import { newSave } from '../src/game/save';
import { HISOR_SEAL_TRIAL_READ as READ } from '../src/world/expedition-hisor-seal-test';
import {
  HISOR_WATCH_CHANGE_KEPT as KEPT,HISOR_WATCH_CHANGE_LAYOUT as a,HISOR_WATCH_CHANGE_MASK,
  makeHisorWatchChange,
} from '../src/world/expedition-hisor-watch-change';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

function movement(link=true){
  const def=makeHisorWatchChange(link),{map}=parseRoom(def),player=new Player(),host=new TestHost(map);
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){host.input.feed(mask(...keys));player.update(host);}
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const walk=(to:number,tol=.2)=>{
    for(let i=0;i<86;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(55,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const stand=(feet:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([feet,true,false]);
  const place=(px:number,feet:number)=>{player.place(px*TILE-player.body.w/2,feet*TILE-player.body.h);tick(8);};
  const hop=(dir:Action,t=29)=>{tick(t,dir,'jump');tick(25);};
  place(a.start[0]+.5,11);
  return {def,map,player,host,tick,x,f,walk,place,stand,hop};
}

test('084 exact shape, only the opt-in Trial face, original requirements and single grounded Safar',()=>{
  for(const link of [false,true]){
    const def=makeHisorWatchChange(link),{map,ents}=parseRoom(def);
    expect([def.id,def.x,def.y,def.w,def.h,def.footprint]).toEqual(['h_watch_change',-7,3,5,2,HISOR_WATCH_CHANGE_MASK]);
    expect(checkRoomShape(def)).toEqual([]);
    const holes=[];
    for(const b of boundaries(def))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
    }
    expect(holes).toEqual(link?[6,7,8,9,10].map(y=>[149,y]):[]);
    expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.h,e.flag])).toEqual(link?[[149,6,5,READ]]:[]);
    expect(ents.filter(e=>e.type==='watchRelief').map(e=>[e.x,e.y])).toEqual([a.rim]);
    expect(ents.every(e=>['start','sign','gate','watchRelief'].includes(e.type))).toBe(true);
    for(const e of ents.filter(e=>e.type!=='gate')){
      expect(map.get(e.x,e.y-1)).toBe(T.EMPTY);
      expect(map.get(e.x,e.y)).toBe(T.EMPTY);
      expect(map.get(e.x,e.y+1)).toBe(T.SOLID);
    }
    for(const d of def.decorations!){
      expect(map.get(d.x,d.y-1)).toBe(T.EMPTY);expect(map.get(d.x,d.y)).toBe(T.SOLID);
    }
  }
});

test('084 normal leaps, dry misstep and return work both ways on the real apron',()=>{
  const j=movement();
  j.walk(118.45);j.stand(11);
  // A too-short run off the edge drops onto the visible brace, not a hit.
  j.walk(114.5);j.tick(10);j.stand(14);
  j.hop('right',18);j.stand(11);
  j.walk(116.8);j.hop('left');j.stand(11);expect(j.x()).toBeGreaterThan(109.4);
  j.walk(107.4);j.tick(10);j.stand(14);
  j.hop('right',17);j.stand(11);
  j.walk(109.7);j.hop('left');j.stand(11);expect(j.x()).toBeLessThan(105.5);
  j.walk(48.6);j.stand(16);j.hop('left',26);j.stand(13);
  j.walk(a.rim[0]+.5);j.stand(13);
  j.walk(53.7);j.stand(16);j.hop('right',23);j.stand(14);
  j.walk(67.5);j.hop('right',24);j.stand(11);
  j.walk(104.5);j.hop('right');j.stand(11);expect(j.x()).toBeLessThan(112.8);
  j.walk(112.3);j.hop('right');j.stand(11);expect(j.x()).toBeGreaterThan(116);
  j.walk(147.5);j.stand(11);
  for(let i=0;i<45&&j.x()<=150;i++)j.tick(1,'right');
  expect(j.x()).toBeGreaterThan(150);
  expect(j.host.events).not.toContain('hazard');
  expect(j.host.events).not.toContain('splash');
});

async function watch(flags:Record<string,number>={[READ]:1},authored=true){
  const {WatchRelief}=await import('../src/game/entities/hisor-seal');
  const j=movement(),save=newSave(),autosave=vi.fn(),toastMsg=vi.fn();
  save.flags=flags;save.coins=17;
  const rim=new WatchRelief(...a.rim,authored);
  const p={player:j.player,save,input:j.host.input,modal:null,toastMsg,autosave} as unknown as Play;
  j.place(a.rim[0]+.5,13);
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){j.tick(1,...keys);rim.update(p);}
  };
  return {...j,save,autosave,toastMsg,rim,p,pollWithoutRim:j.tick,tick};
}

test('084 actual wait at the rim accepts once at frame 78, with no reward or ending',async()=>{
  const j=await watch();
  j.tick(1,'up');expect(j.rim.shift).toBe(1);
  expect(j.toastMsg.mock.lastCall?.[0]).toContain('Побудь рядом');
  j.tick(76);expect(j.rim.shift).toBe(77);
  expect(j.save.flags).toEqual({[READ]:1});expect(j.autosave).not.toHaveBeenCalled();
  j.tick(1);
  expect(j.save.flags).toEqual({[READ]:1,[KEPT]:1});expect(j.autosave).toHaveBeenCalledTimes(1);
  expect(j.toastMsg.mock.lastCall?.[0]).toContain('Я принял пост');
  expect(j.toastMsg.mock.lastCall?.[0]).not.toContain('путь открыт');
  j.tick(1,'up');j.tick(100);
  expect(j.save.ending).toBeNull();expect(j.save.coins).toBe(17);
  expect(j.autosave).toHaveBeenCalledTimes(1);expect(j.toastMsg).toHaveBeenCalledTimes(2);
});

test('084 early retreat, final-frame jump, skipped ticks or modal reset the handoff; retry starts at 1',async()=>{
  for(const interrupted of ['left','jump','skip','modal'] as const){
    const j=await watch();
    j.tick(1,'up');j.tick(interrupted==='left'?25:76);
    switch(interrupted){
      case 'left': j.tick(38,'left');j.place(a.rim[0]+.5,13);break;
      case 'jump': j.tick(1,'jump');j.tick(50);break;
      case 'skip': j.pollWithoutRim(2);j.tick(1);break;
      case 'modal': j.p.modal={} as Play['modal'];j.tick(1);j.p.modal=null;break;
    }
    expect(j.rim.shift,interrupted).toBe(0);expect(j.save.flags).toEqual({[READ]:1});expect(j.autosave).not.toHaveBeenCalled();
    j.tick(1,'up');expect(j.rim.shift).toBe(1);j.tick(77);
    expect(j.save.flags[KEPT]).toBe(1);expect(j.autosave).toHaveBeenCalledTimes(1);
  }
});

test('084 wrong proof and an early reload never commit; old WATCH stays untouched and Classic keeps the original timer',async()=>{
  const cases:Record<string,number>[]=[{},{[READ]:-1},{[KEPT]:9}];
  for(const flags of cases){
    const j=await watch({...flags});
    j.tick(1,'up');j.tick(90);
    expect(j.save.flags).toEqual(flags);expect(j.autosave).not.toHaveBeenCalled();
  }
  const first=await watch();first.tick(1,'up');first.tick(72);
  const continued=await watch({...first.save.flags});
  continued.tick(90);
  expect(continued.save.flags).toEqual({[READ]:1});
  expect(continued.rim.shift).toBe(0);expect(continued.autosave).not.toHaveBeenCalled();
  const classic=await watch({[READ]:1},false);
  classic.tick(1,'up');classic.tick(77,'right');
  expect(classic.save.flags[KEPT]).toBe(1);
});

test('084 local route uses the real reading and supported Watch contact without phantom later rooms',async()=>{
  const [{makeHisorGate},{makeHisorSealTrial},{validateWorld}]=await Promise.all([
    import('../src/world/expedition-hisor-gate'),import('../src/world/expedition-hisor-seal-test'),import('../src/world/validator'),
  ]);
  const gate=makeHisorGate(false,true),trial=makeHisorSealTrial(true,true),room=makeHisorWatchChange(true);
  const base=gate.ents!.filter(e=>e.type!=='start');
  for(const variant of ['unread','ground','air'] as const){
    const source={...gate,ents:variant==='unread'?base:[...base,{type:'shrine',x:33,y:14,ability:'light'}]};
    const post=variant==='air'?{...room,ents:room.ents!.map(e=>e.type==='watchRelief'?{...e,y:9}:e)}:room;
    const result=validateWorld([source,trial,post],{start:gate.id,final:variant==='unread'?trial.id:post.id});
    expect(result.reachableRooms,variant).toBe(variant==='unread'?2:3);
    expect(result.order.includes('flag:'+READ+' ('+trial.id+')'),variant).toBe(variant!=='unread');
    expect(result.order.includes('flag:'+KEPT+' ('+post.id+')'),variant).toBe(variant==='ground');
    if(variant==='ground')expect(result.errors).toEqual([]);
  }
});
