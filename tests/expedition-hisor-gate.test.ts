import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import { HISOR_GATE_ALLEY_RULE as rule,HISOR_GATE_LAYOUT as a,HISOR_GATE_MASK,makeHisorGate } from '../src/world/expedition-hisor-gate';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { mask,TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

function support(link=true){
  const def=makeHisorGate(link),{map}=parseRoom(def),player=new Player(),host=new TestHost(map);
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){host.input.feed(mask(...keys));player.update(host);}
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const stand=(value:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([value,true,false]);
  const walk=(to:number,tol=.2)=>{
    for(let i=0;i<80;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(100,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(9);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  player.place((a.start[0]+.5)*TILE-player.body.w/2,13*TILE-player.body.h);tick(5);
  return {def,map,player,host,tick,stand,walk,x,f};
}

test('082 authored mask, closed inactive faces, standable original functions and no added reward',()=>{
  for(const link of [false,true]){
    const def=makeHisorGate(link),{map,ents}=parseRoom(def);
    expect([def.id,def.x,def.y,def.w,def.h,def.footprint]).toEqual(['h_gate',-3,5,3,2,HISOR_GATE_MASK]);
    expect(checkRoomShape(def)).toEqual([]);
    const holes=[];
    for(const b of boundaries(def))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
    }
    expect(holes).toEqual(link?[8,9,10,11,12].map(y=>[89,y]):[]);
    expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.h,e.flag])).toEqual(link?[[89,8,5,rule]]:[]);
    expect(ents.filter(e=>e.type==='npc').map(e=>e.id)).toEqual(['guard']); // Bobo and Rafik are the native movers
    expect(ents.filter(e=>e.type==='save')).toHaveLength(1);
    expect(ents.filter(e=>e.type==='returnWindow').map(e=>e.hisor)).toEqual([true]);
    expect(ents.filter(e=>e.type==='hisorAfterwatch').map(e=>Boolean(e.frame))).toEqual([false,true]);
    expect(ents.every(e=>!['qitem','coins','secret','finaleKeeper','boss','lever'].includes(e.type))).toBe(true);
    for(const [x,y] of [a.start,a.samovar,a.rafik,a.bobo,a.guard,a.window,a.table,a.frame]){
      expect(map.get(x,y-1)).toBe(T.EMPTY);
      expect(map.get(x,y)).toBe(T.EMPTY);
      expect([T.SOLID,T.ONEWAY]).toContain(map.get(x,y+1));
    }
  }
});

test('native dry path from the east to the samovar, below-grade watch post, and ordinary return',()=>{
  const j=support();
  j.stand(13);j.walk(68.5);j.stand(13);
  j.walk(32.5);j.stand(15);
  j.walk(18.5);j.stand(15);
  for(const feet of [18,21,24,27]){
    j.tick(1,'down','jump');j.tick(28);j.stand(feet);
  }
  j.walk(24.5);j.stand(27);
  j.walk(11.5);j.stand(27);
  j.walk(18.5);
  for(const feet of [24,21,18,15]){
    j.tick(33,'jump');j.tick(15);j.stand(feet);
  }
  j.walk(32.5);j.stand(15);
  j.walk(53.8);j.tick(24,'right','jump');j.tick(30);j.stand(14);
  j.walk(62.6);j.tick(24,'right','jump');j.tick(29);j.stand(13);
  j.walk(86.5);j.stand(13);
  for(let i=0;i<44&&j.x()<=90;i++)j.tick(1,'right');
  expect(j.x()).toBeGreaterThan(90);
  expect(j.host.events).not.toContain('hazard');
  expect(j.host.events).not.toContain('splash');
});

test('upper frame is reachable on real one-way treads, and you can go back without any skill',()=>{
  const j=support();
  j.walk(53.25);j.stand(15);j.tick(32,'jump');j.tick(14);j.stand(12);
  j.walk(51.6);j.tick(24,'jump','left');j.tick(22);j.stand(9);
  j.walk(45.5);j.stand(9);
  j.tick(1,'down','jump');j.tick(28);j.stand(15);
});

test('one genuine missing Guardian keeps the opened physical mouth locked; both historical forms restore legitimately',async()=>{
  const {gateOpen}=await import('../src/game/entities/mech');
  const {HISOR_GUARDIANS,newSave,restoreGuardianFlags}=await import('../src/game/save');
  const {npcPlace,rafikRoom}=await import('../src/game/lore');
  const j=support();
  const save=newSave(),p={def:j.def,save} as Play;
  expect(rule).toBe('all:boss:serpent,boss:dev,boss:nahang,boss:bronze,boss:dark,boss:leopard');
  for(const missing of HISOR_GUARDIANS){
    save.flags={};save.bosses=HISOR_GUARDIANS.filter(b=>b!==missing);
    restoreGuardianFlags(save);
    expect(gateOpen(p,rule)).toBe(false);
    expect(save.flags).not.toHaveProperty('boss:'+missing);
    expect(npcPlace(save,'bobo')).toBeNull();
    expect(rafikRoom(save)).not.toBe('h_gate');
  }
  save.flags={'boss:serpent':1,'boss:dev':1,'boss:nahang':1};
  save.bosses=['bronze','dark','leopard'];
  restoreGuardianFlags(save);
  expect(gateOpen(p,rule)).toBe(true);
  expect(npcPlace(save,'bobo')).toEqual({room:'h_gate',x:a.bobo[0],y:a.bobo[1]});
  expect(rafikRoom(save)).toBe('h_gate');
  expect(a.rafik).toEqual([a.samovar[0]-5,a.samovar[1]]);
});

test('native samovar writes the existing checkpoint, but fresh window and coda cannot write story or ending',async()=>{
  const {SavePoint}=await import('../src/game/entities/items');
  const {ReturnWindow}=await import('../src/game/entities/pamir-return');
  const {HisorAfterwatch}=await import('../src/game/entities/hisor-afterwatch');
  const {newSave}=await import('../src/game/save');
  const j=support(),save=newSave(),autosave=vi.fn();
  const p={def:j.def,save,player:j.player,input:j.host.input,autosave,
    hp:1,maxHearts:5,light:0,modal:null,parts:{spawn:vi.fn(),burst:vi.fn()},
    rng:{range:()=>0},toastMsg:vi.fn()} as unknown as Play;
  const place=([x,y]:readonly[number,number])=>{
    j.player.place((x+.5)*TILE-j.player.body.w/2,(y+1)*TILE-j.player.body.h);j.tick(5);j.tick(1,'up');
  };
  place(a.window);new ReturnWindow(...a.window,true).update(p);
  place(a.table);new HisorAfterwatch(...a.table,false).update(p);
  place(a.frame);new HisorAfterwatch(...a.frame,true).update(p);
  expect(autosave).not.toHaveBeenCalled();expect(save.flags).toEqual({});expect(save.ending).toBeNull();
  place(a.samovar);
  const bench=new SavePoint(...a.samovar,j.def.id);
  bench.update(p);
  expect([p.hp,p.light,save.room,save.saveId]).toEqual([5,save.lightMax,'h_gate','h_gate']);
  expect([save.ending,save.flags,p.modal]).toEqual([null,{},null]);
  expect(autosave).toHaveBeenCalledTimes(1);
  bench.standUp(p);
});

test('082: matching previews and native input cross both gates only with the six wins',async()=>{
  const {getRoom}=await import('../src/world/world');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const {Play}=await import('../src/game/play');
  const {Gate}=await import('../src/game/entities/mech');
  const {HISOR_GUARDIANS,newSave}=await import('../src/game/save');
  const alley=getRoom('c_alley')!,gate=getRoom('h_gate')!;
  for(const links of [previewOpenings(alley,gate,-1,0),previewOpenings(gate,alley,3,0)]){
    expect(links).toHaveLength(4);
    expect(links.every(v=>!v.verticalTravel&&v.gates.join('|')===rule)).toBe(true);
  }

  for(const eligible of [false,true])for(const [def,dest,keys,start] of [[alley,gate,'left',2.5],[gate,alley,'right',86.5]] as const){
    const parsed=parseRoom(def);
    const player=new Player(),host=new TestHost(parsed.map),save=newSave();
    save.bosses=HISOR_GUARDIANS.slice(0,eligible?6:5); // list-only archive, no fabricated flag
    const landings:{x:number;y:number}[]=[];
    const loadRoom=vi.fn((id:string,point:{x:number;y:number},keepVelocity:boolean)=>{
      expect(id).toBe(dest.id);expect(keepVelocity).toBe(true);
      landings.push(point);
    });
    const p={def,map:parsed.map,player,save,loadRoom,lockedDoors:false} as unknown as Play;
    const seam=parsed.ents.find(e=>e.flag===rule)!;
    const grate=new Gate(p,seam.x,seam.y,5,rule,'light');
    expect(grate.solid.active).toBe(!eligible);
    const checkExit=(Play.prototype as unknown as {checkExit(this:Play,x:number,y:number):void}).checkExit;
    player.place(start*TILE-player.body.w/2,13*TILE-player.body.h);
    for(let i=0;i<72&&!landings.length;i++){
      host.input.feed(mask(keys));const old=[player.cx,player.cy] as const;player.update(host);
      checkExit.call(p,...old);
    }
    if(eligible){
      expect(loadRoom).toHaveBeenCalledTimes(1);
      expect(landings[0]).toEqual({x:dest.id==='h_gate'?90*TILE-player.body.w-1:1,y:13*TILE-player.body.h});
      const landing=parseRoom(dest).map,q=landings[0]!;
      expect(landing.solidRect(q.x,q.y,player.body.w,player.body.h)).toBe(false);
      expect(landing.solidRect(q.x,q.y+1,player.body.w,player.body.h)).toBe(true);
    }else{
      expect(loadRoom).not.toHaveBeenCalled();
      expect(player.bottom/TILE).toBe(13);
    }
    expect(save.flags).toEqual({});
  }
});

test('082: stale visits, sealed/missing definitions and a six-missing slot do not become tea travel',async()=>{
  const {getRoom}=await import('../src/world/world');
  const {Play}=await import('../src/game/play');
  const {travelStops}=await import('../src/ui/worldmap');
  const {newSave,HISOR_GUARDIANS}=await import('../src/game/save');
  const {hisorGateCheckpoint,HISOR_GATE_ALLEY_SAFE}=await import('../src/world/expedition-hisor-gate');
  const gate=getRoom('h_gate')!,alley=getRoom('c_alley')!,save=newSave();
  save.room='h_gate';save.saveId='h_gate';save.visited=['c_teahouse','h_gate'];
  save.flags={recoveredItem:1};save.bosses=HISOR_GUARDIANS.slice(0,5);
  expect(hisorGateCheckpoint(save,gate,alley)).toBe('c_alley');
  expect(travelStops(save.visited,save.flags,save.bosses).map(d=>d.id)).toEqual(['c_teahouse']);
  const saved=JSON.stringify(save);
  const loadRoom=vi.fn(),modal={done:false},p={save,loadRoom,modal} as unknown as Play;
  Play.prototype.travel.call(p,'h_gate');
  expect(loadRoom).not.toHaveBeenCalled();expect(p.modal).toBe(modal);
  expect(JSON.stringify(save)).toBe(saved);
  save.bosses.push('leopard');
  expect(hisorGateCheckpoint(save,gate,alley)).toBe('h_gate');
  expect(hisorGateCheckpoint(save,undefined,alley)).toBe('c_alley');
  expect(hisorGateCheckpoint(save,makeHisorGate(),alley)).toBe('c_alley');
  expect(hisorGateCheckpoint(save,gate,undefined)).toBe('c_alley');
  expect(travelStops(save.visited,save.flags,save.bosses).map(d=>d.id)).toEqual(['h_gate','c_teahouse']);
  expect(travelStops(['c_teahouse'],save.flags,save.bosses).map(d=>d.id)).toEqual(['c_teahouse']);
  const map=parseRoom(alley).map,[x,f]=HISOR_GATE_ALLEY_SAFE;
  const player=new Player(),host=new TestHost(map);
  player.place(x*TILE-player.body.w/2,f*TILE-player.body.h);
  host.input.feed(mask());player.update(host);
  expect([player.cx/TILE,player.bottom/TILE,player.onGround]).toEqual([x,f,true]);
});

test('082: first Guard dialogue uses the existing read key and directs no one into the future fortress',async()=>{
  const {newSave}=await import('../src/game/save');
  const {expeditionConversation}=await import('../src/story/expedition-dialogue');
  const s=newSave();
  for(const lang of ['ru','tg','en']){
    const talk=expeditionConversation(s,'guard',lang,'h_gate')!;
    expect(talk.key).toBe('talk:g1');
    expect(talk.lines).toHaveLength(2);
    expect(talk.lines.map(line=>line[1]).join(' ')).not.toMatch(/сафар|safar|хуршед|khurshed|трон|throne|люк|hatch/i);
  }
  expect(s.flags).toEqual({});
  expect(expeditionConversation(s,'guard','ru','c_alley')).toBeNull();
  s.flags['talk:g1']=1;
  expect(expeditionConversation(s,'guard','ru','h_gate')).toBeNull();
});

test('082: strict local validator learns all six native boss proofs before opening Hisor',async()=>{
  const {getRoom}=await import('../src/world/world');
  const {validateWorld}=await import('../src/world/validator');
  const {HISOR_GUARDIANS}=await import('../src/game/save');
  const alley=getRoom('c_alley')!,gate=getRoom('h_gate')!;
  // Extract only this paired apron from the live room; its unrelated market and
  // Collector links are closed in this fixture. No production proofs are faked.
  const fixture={...alley,rows:alley.rows.map((r,y)=>Array.from(r,(ch,x)=>x===29||y===16||(x>=13&&x<=16&&y>=13&&y<=15)?'#':ch).join(''))};
  for(const n of [5,6]){
    const start={...fixture,ents:[{type:'save',x:6,y:12},...fixture.ents!.filter(e=>e.type==='gate'),
      ...HISOR_GUARDIANS.slice(0,n).map((boss,i)=>({type:'boss',boss,x:5+i,y:12}))]};
    const rep=validateWorld([start,gate],{start:alley.id,final:gate.id});
    expect(rep.reachableRooms).toBe(n===6?2:1);
    if(n===6)expect(rep.errors).toEqual([]);
    else expect(rep.errors).toContain('Комната недостижима: h_gate');
  }
});
