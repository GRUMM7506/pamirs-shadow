import { expect,test,vi } from 'vitest';
import { FRAME,TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { T } from '../src/engine/tilemap';
import { ledgeOnMap } from '../src/world/ledge';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { HISOR_SEAL_TRIAL_LAYOUT as a,HISOR_SEAL_TRIAL_MASK,
  HISOR_SEAL_TRIAL_READ as READ,makeHisorSealTrial } from '../src/world/expedition-hisor-seal-test';
import { mask,TestHost } from './helpers';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { newSave } from '../src/game/save';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/screen',async original=>{
  const actual=await original<typeof import('../src/ui/screen')>();
  return {...actual,toView:(x:number,y:number)=>({x,y})};
});
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

const RAW='hisor_pressure_seen';

function movement(link=true){
  const def=makeHisorSealTrial(link),{map}=parseRoom(def),player=new Player(),host=new TestHost(map);
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){host.input.feed(mask(...keys));player.update(host);}
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const walk=(to:number,tol=.2)=>{
    for(let i=0;i<66;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(40,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');
      tick(8);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const place=(tx:number,feet:number)=>{player.place(tx*TILE-player.body.w/2,feet*TILE-player.body.h);tick(8);};
  const stand=(feet:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([feet,true,false]);
  return {def,map,player,host,tick,x,f,walk,place,stand};
}

test('083 places one native Trial and one crystal, leaving every face except the exact paired hatch stone',()=>{
  for(const [linked,expected] of [[false,[]],[true,[13,14,15,16].map(x=>[x,33])]] as const){
    const def=makeHisorSealTrial(linked),{map,ents}=parseRoom(def);
    expect([def.id,def.x,def.y,def.w,def.h,def.footprint]).toEqual(['h_seal_test',-2,3,2,2,HISOR_SEAL_TRIAL_MASK]);
    expect(checkRoomShape(def)).toEqual([]);
    const holes=[];
    for(const b of boundaries(def))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
    }
    expect(holes).toEqual(expected);
    expect(ents.filter(e=>e.type==='sealTrial').map(e=>[e.x,e.y])).toEqual([a.trial]);
    expect(ents.filter(e=>e.type==='crystal').map(e=>[e.x,e.y])).toEqual([a.crystal]);
    expect(ents.every(e=>['sealTrial','crystal','start','sign'].includes(e.type))).toBe(true);
    for(const e of ents){
      expect(map.get(e.x,e.y)).toBe(T.EMPTY);
      expect(map.get(e.x,e.y-1)).toBe(T.EMPTY);
      expect([T.SOLID,T.ONEWAY]).toContain(map.get(e.x,e.y+1));
    }
  }
});

test('083 dry ordinary ascent from both actual hatch bearings, and whole unassisted descent through the bottom opening',()=>{
  for(const dir of [-1,1]){
    const j=movement(),w=j.player.body.w,h=j.player.body.h;
    // Same native upward room-entry rule used by Play.checkExit.
    const landed=ledgeOnMap(j.map,14.5*TILE-w/2,33*TILE-h-2,w,h,dir)!;
    expect(landed).toBeDefined();
    const incoming=(landed.y+h)/TILE;
    expect([30,33]).toContain(incoming);
    j.place((landed.x+w/2)/TILE,incoming);
    j.stand(incoming);
    if(incoming===33){
      j.tick(24,'jump',dir<0?'right':'left');j.tick(25);j.stand(30);
    }
    j.walk(16.5);
    for(const feet of [27,24,21,18,15]){
      j.tick(33,'jump');j.tick(15);j.stand(feet);
    }
    j.walk(a.trial[0]+.5);j.stand(15);
    j.walk(a.crystal[0]+.5);j.stand(15);
    j.walk(15.7);
    for(const feet of [18,21,24,27,30]){
      j.tick(1,'down','jump');j.tick(28);j.stand(feet);
    }
    j.tick(1,'down','jump');j.tick(30);
    expect(j.f()).toBeGreaterThan(34);
    expect(j.host.events).not.toContain('hazard');
    expect(j.host.events).not.toContain('splash');
  }
});

async function ritual(owns=true,amount=3,star=false,flags:Record<string,number>={}){
  const [{SealTrial},{Crystal}]=await Promise.all([
    import('../src/game/entities/hisor-seal'),import('../src/game/entities/items'),
  ]);
  const j=movement(),seal=new SealTrial(...a.trial,true),crystal=new Crystal(...a.crystal);
  const save=newSave(),autosave=vi.fn(),toastMsg=vi.fn();
  save.abilities=owns?['light']:[];save.flags=flags;
  const p={def:j.def,save,player:j.player,input:j.host.input,autosave,toastMsg,lighting:false,light:amount,
    has:(ability:string)=>owns&&ability==='light',perk:(id:string)=>star&&id==='starjump',
    gainLight:(v:number)=>{p.light=Math.min(save.lightMax,p.light+v);},
    parts:{burst:vi.fn()},rng:{},modal:null} as unknown as Play;
  const update=()=>{
    const down=j.host.input.down('light');
    if(!star&&owns&&down)p.light=Math.max(0,p.light-.0025);
    p.lighting=star||(owns&&down&&p.light>0);
    seal.update(p);
  };
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){j.tick(1,...keys);update();}
  };
  const release=()=>{j.host.input.noteLightRelease();tick(1);};
  const poll=(callSeal=true)=>{
    j.host.input.poll();j.player.update(j.host);if(callSeal)update();
  };
  j.place(a.trial[0]+.5,15);
  return {...j,seal,crystal,save,autosave,toastMsg,tick,release,poll,p};
}

test('083 demonstration persists its own existing proof; the fresh 44-tick groove arms without saving, actual release saves just once',async()=>{
  const j=await ritual();
  j.tick(1,'up','light');j.tick(68,'light');
  expect(j.save.flags).toEqual({});expect(j.autosave).not.toHaveBeenCalled();
  j.tick(1,'light');expect(j.save.flags).toEqual({[RAW]:1});
  expect(j.autosave).toHaveBeenCalledTimes(1);
  j.tick(80,'light');expect(j.seal.charge).toBe(0);
  j.tick(1);j.tick(43,'light');expect(j.seal.charge).toBe(43);
  j.tick(1,'light');expect(j.seal.charge).toBe(44);
  expect(j.toastMsg.mock.lastCall?.[0]).toContain('Отпусти');
  j.tick(8,'light');
  expect(j.save.flags).toEqual({[RAW]:1});
  j.release();expect(j.save.flags).toEqual({[RAW]:1,[READ]:1});
  expect(j.autosave).toHaveBeenCalledTimes(2);
  j.tick(50,'light');j.tick(1);
  expect(j.autosave).toHaveBeenCalledTimes(2);
  expect(j.save.ending).toBeNull();
  expect(j.save.coins).toBe(0);
});

test('083 an early release, stepping away, not owning Light and falling dark cannot commit',async()=>{
  const short=await ritual(true,3,false,{[RAW]:1});
  short.tick(22,'light');short.release();expect(short.seal.charge).toBe(0);
  short.tick(44,'light');short.tick(36,'right','light');short.release();
  expect(short.save.flags).toEqual({[RAW]:1});expect(short.autosave).not.toHaveBeenCalled();
  const no=await ritual(false,3,true,{[RAW]:1});
  no.tick(100,'light');no.release();
  expect(no.save.flags).toEqual({[RAW]:1});expect(no.autosave).not.toHaveBeenCalled();
  const empty=await ritual(true,.035,false,{[RAW]:1});
  empty.tick(100,'light');empty.release();
  expect(empty.save.flags).toEqual({[RAW]:1});expect(empty.p.light).toBe(0);
  // The one existing side crystal (not a saved gift) can refill an empty
  // lamp; 1 point covers the groove's vanilla cost of .11 at 44 frames.
  expect(empty.crystal.onHit(empty.p)).toBe(true);expect(empty.p.light).toBe(1);
  empty.tick(44,'light');expect(empty.p.light).toBeCloseTo(.89,6);
  expect(empty.save.flags[READ]).toBeUndefined();
  empty.release();expect(empty.save.flags[READ]).toBe(1);
  expect(empty.autosave).toHaveBeenCalledTimes(1);
});

test('083 owned Light in Star mode still releases explicitly; an old READ and classic timing stay unchanged',async()=>{
  const star=await ritual(true,0,true,{[RAW]:1});
  star.tick(44,'light');
  expect(star.save.flags[READ]).toBeUndefined();
  star.release();expect(star.save.flags[READ]).toBe(1);
  const old=await ritual(true,0,true,{[READ]:9});
  old.tick(1,'up');old.tick(56,'light');old.tick(1);
  expect(old.save.flags).toEqual({[READ]:9});expect(old.autosave).not.toHaveBeenCalled();
  const {SealTrial}=await import('../src/game/entities/hisor-seal');
  const classic=new SealTrial(...a.trial);
  const legacy=await ritual(true,3,false,{[RAW]:1});
  for(let i=0;i<44;i++){
    legacy.host.input.feed(mask('light'));legacy.p.lighting=true;classic.update(legacy.p);
  }
  expect(legacy.save.flags[READ]).toBe(1); // Classic does not wait for final release.
});

function keyboard(input:Input){
  const window=new EventTarget();
  input.attach(window as unknown as Window);
  const key=(type:'keydown'|'keyup', code='KeyV')=>
    window.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code,repeat:false}));
  return {window,key};
}

test('083 Input: observed keyboard keyup is a one-frame Light confirmation; blur and blind keyup are not',()=>{
  const input=new Input(),{window,key}=keyboard(input);
  key('keydown');input.poll();
  expect(input.pressed('light')).toBe(true);expect(input.deliberateLightRelease()).toBe(false);
  key('keyup');input.poll();
  expect(input.released('light')).toBe(true);expect(input.deliberateLightRelease()).toBe(true);
  input.poll();expect(input.deliberateLightRelease()).toBe(false);
  key('keydown');input.poll();const rev=input.lightCancelRevision;
  window.dispatchEvent(new Event('blur'));input.poll();
  expect(input.released('light')).toBe(true);expect(input.deliberateLightRelease()).toBe(false);
  expect(input.lightCancelRevision).toBe(rev+1);
  key('keyup');input.poll();expect(input.deliberateLightRelease()).toBe(false);
});

test('083 an armed gesture cannot spend a bare bit drop, blur, or the release after an unobserved hitstop/map tick',async()=>{
  for(const interruption of ['raw-mask','blur','skipped-frame','overlay'] as const){
    const j=await ritual(true,3,false,{[RAW]:1});
    if(interruption==='raw-mask'){
      j.tick(44,'light');expect(j.seal.charge).toBe(44);
      j.tick(1);
    }else{
      const {window,key}=keyboard(j.host.input);
      key('keydown');for(let n=0;n<44;n++)j.poll();
      expect(j.seal.charge).toBe(44);
      if(interruption==='blur')window.dispatchEvent(new Event('blur'));
      if(interruption==='skipped-frame')j.poll(false);
      if(interruption==='overlay'){
        j.p.modal={} as Play['modal'];j.poll();j.p.modal=null;
      }
      key('keyup');j.poll();
    }
    expect(j.seal.charge).toBe(0);
    expect(j.save.flags).toEqual({[RAW]:1});
    expect(j.autosave).not.toHaveBeenCalled();
    // A fresh gesture after the cancellation can finish without reloading.
    j.tick(44,'light');j.release();
    expect(j.save.flags[READ]).toBe(1);
    expect(j.autosave).toHaveBeenCalledTimes(1);
  }
});

test('083 native TouchControls reports only pointerup within the Light target, never cancel or slide',async()=>{
  const {TouchControls}=await import('../src/ui/touch');
  const window=new EventTarget();
  vi.stubGlobal('window',window);
  try {
    const canvas=new EventTarget(),input=new Input();
    const touch=new TouchControls({input,scene:{id:'Play',has:()=>true},
      settings:{touchSize:1,touchOffsetX:0,touchOffsetY:0,vibrate:false}} as unknown as Game,canvas as unknown as HTMLCanvasElement);
    touch.attach();
    const light=touch.buttons().find(b=>b.id==='light')!,attack=touch.buttons().find(b=>b.id==='attack')!;
    const point=(type:string,x:number,y:number,id=1)=>
      canvas.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{pointerType:'touch',pointerId:id,clientX:x+FRAME.il,clientY:y+FRAME.it}));
    for(const mode of ['up','cancel','slide','off-target-up','off-target-return'] as const){
      point('pointerdown',light.x,light.y);input.poll();
      expect(input.pressed('light'),mode).toBe(true);
      const rev=input.lightCancelRevision;
      if(mode==='slide')point('pointermove',attack.x,attack.y);
      if(mode==='off-target-return'){
        point('pointermove',light.x-29,light.y-29);
        point('pointermove',light.x,light.y);
      }
      const t=mode==='off-target-up'||mode==='slide'?attack:light;
      point(mode==='cancel'?'pointercancel':'pointerup',t.x,t.y);
      input.poll();
      expect(input.released('light'),mode).toBe(true);
      expect(input.deliberateLightRelease(),mode).toBe(mode==='up');
      expect(input.lightCancelRevision===rev,mode).toBe(mode==='up');
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

test('083 an actual L2 release on a connected controller is valid; removing the pad is not',()=>{
  const input=new Input();
  const buttons=Array.from({length:16},()=>({pressed:false,value:0,touched:false}));
  const pad={index:0,id:'xbox',buttons,connected:true,axes:[]};
  let connected=true;
  vi.stubGlobal('navigator',{getGamepads:()=>[connected?pad:null]});
  try{
    buttons[6]!.pressed=true;buttons[6]!.value=1;input.poll();
    expect(input.down('light')).toBe(true);
    buttons[6]!.pressed=false;buttons[6]!.value=0;input.poll();
    expect(input.deliberateLightRelease()).toBe(true);
    buttons[6]!.pressed=true;buttons[6]!.value=1;input.poll();
    const rev=input.lightCancelRevision;
    connected=false;input.poll();
    expect(input.released('light')).toBe(true);
    expect(input.deliberateLightRelease()).toBe(false);
    expect(input.lightCancelRevision).toBe(rev+1);
  }finally{
    vi.unstubAllGlobals();
  }
});

test('083 local graph can climb and return without Light but credits only a supported, reachable rim with Light',async()=>{
  const [{makeHisorGate},{validateWorld}]=await Promise.all([
    import('../src/world/expedition-hisor-gate'),import('../src/world/validator'),
  ]);
  const gate=makeHisorGate(false,true),trial=makeHisorSealTrial(true);
  const basic=gate.ents!.filter(e=>e.type!=='start');
  for(const variant of ['no-light','supported','airborne'] as const){
    const opts={start:gate.id,final:trial.id};
    const source={...gate,ents:variant==='no-light'?basic:[...basic,{type:'shrine',x:33,y:14,ability:'light'}]};
    const room=variant==='airborne' ? {...trial,ents:trial.ents!.map(e=>e.type==='sealTrial'?{...e,y:11}:e)}:trial;
    const report=validateWorld([source,room],opts);
    expect(report.errors,variant).toEqual(variant==='supported'?[]:[`Ключ недостижим: flag:${READ} в ${trial.id}`]);
    expect(report.reachableRooms,variant).toBe(2);
    expect(report.order.includes('flag:'+READ+' ('+trial.id+')'),variant).toBe(variant==='supported');
  }
});

test('083 native Player launch frame rejects a deliberate light release despite the stale ground sample',async()=>{
  const j=await ritual(true,3,false,{[RAW]:1});
  j.tick(44,'light');
  expect(j.seal.charge).toBe(44);
  j.host.input.noteLightRelease();
  j.tick(1,'jump');
  expect(j.player.onGround).toBe(true);
  expect(j.player.body.vy).toBeLessThan(0);
  expect(j.save.flags[READ]).toBeUndefined();
  expect(j.autosave).not.toHaveBeenCalled();
  j.tick(44);
  j.stand(15);
  j.tick(44,'light');
  j.release();
  expect(j.save.flags[READ]).toBe(1);
  expect(j.autosave).toHaveBeenCalledTimes(1);
});
