import { expect,test,vi } from 'vitest';
import { sound } from '../src/audio/sound';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Hopper } from '../src/game/entities/enemies';
import { CoinCache } from '../src/game/entities/items';
import { ReedRustle } from '../src/game/entities/reed-rustle';
import type { Play } from '../src/game/play';
import { Player,type Ability } from '../src/game/player';
import {
  makeReedSea,reedServiceMounted,REED_SEA_LAYOUT as a,REED_SEA_MASK,REED_SEA_PURSE,
} from '../src/world/expedition-reed-sea';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,TestHost } from './helpers';

vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

test('only the paired borders open; five native patrols and the original 5-coin key are preserved',()=>{
  for(const [camp,edge] of [[false,false],[true,false],[true,true]] as const){
    const r=makeReedSea(camp,edge),{map,ents}=parseRoom(r),open=[];
    expect(r.footprint).toEqual(REED_SEA_MASK);expect(checkRoomShape(r)).toEqual([]);
    for(const d of boundaries(r))for(let i=0;i<d.length;i++){
      const x=d.x+(d.dy?i:0),y=d.y+(d.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y]);
    }
    expect(open.sort()).toEqual([
      ...(camp?[23,24,25,26,27].map(y=>[149,y]):[]),
      ...(edge?[23,24,25,26,27].map(y=>[0,y]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='enemy').map(e=>e.kind).sort()).toEqual(['crawler','crawler','hopper','spitter','swarm']);
    const [coins,...duplicates]=ents.filter(e=>e.type==='coins');
    expect(duplicates).toEqual([]);
    expect(coins).toMatchObject({amount:5,key:REED_SEA_PURSE,purse:true,x:a.purse[0],y:a.purse[1]});
    expect(map.get(a.purse[0],a.purse[1])).toBe(T.FAKE);
    expect(map.get(a.purse[0],a.purse[1]+1)).toBe(T.SOLID);
    expect(ents.some(e=>e.type==='secret'||e.type==='save')).toBe(false);
    for(const e of ents.filter(e=>e.type==='enemy')){
      expect(map.get(e.x,e.y),String(e.kind)).toBe(T.EMPTY);
      if(e.kind!=='swarm')expect([T.SOLID,T.ONEWAY]).toContain(map.get(e.x,e.y+1));
    }
  }
});

function setup(abilities:Ability[]=[]){
  const room=makeReedSea(true),pl=new Player(),h=new TestHost(parseRoom(room).map,abilities);
  let t=0;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){h.input.feed(mask(...keys));pl.update(h);t++;}
  };
  const feet=()=>pl.bottom/TILE,cx=()=>pl.cx/TILE;
  const stand=(f:number)=>expect([feet(),pl.onGround,pl.inWater],`x=${cx()} f=${feet()} t=${t}`).toEqual([f,true,false]);
  const walk=(to:number,tol=.24)=>{
    for(let i=0;i<70;i++){
      const d=to-cx();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(75,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const hop=(dir?:'left'|'right',n=22)=>{
    if(dir){tick(n,'jump',dir);tick(25);}else{tick(34,'jump');tick(10);}
  };
  const drop=()=>{tick(2,'down','jump');tick(30);};
  const place=(x:number,f:number)=>{pl.place(x*TILE-pl.body.w/2,f*TILE-pl.body.h);tick(7);};
  place(149.5,28);
  return {pl,h,stand,walk,hop,drop,tick,place,feet,cx};
}

test('ungated dry entry and ordinary jumps on both reed banks return without opening the concealed pocket',()=>{
  const j=setup();
  j.stand(28);j.walk(125.9);j.hop('left',24);j.stand(28);
  j.walk(51.65,.15);j.hop('left',34);
  j.stand(28);j.walk(10);j.tick(55,'left');j.stand(28);expect(j.cx()).toBeGreaterThan(6);
  j.walk(46.15,.14);j.hop('right',34);j.stand(28);
  j.walk(120.5);j.hop('right',25);j.stand(28);
  j.walk(149.4);j.tick(12,'right');expect(j.cx()).toBeGreaterThan(150);
  expect(j.h.events.filter(e=>['hazard','deep','drown','splash'].includes(e))).toEqual([]);
});

test('a missed first jump lands on the real dry catch; the exit bank is reachable with an ordinary redirected jump',()=>{
  const j=setup();
  j.walk(122.8,.1);j.tick(31);j.stand(32);
  j.walk(125.4);j.hop();j.stand(30);j.hop();j.stand(28);
  expect(j.h.events).not.toContain('splash');
});

test('deliberate lower route reaches the camouflaged purse, awards the original key once and returns dry',()=>{
  const j=setup();
  j.walk(141.5);
  for(const f of [31,34,37,40,43]){j.drop();j.stand(f);}
  j.walk(134.5);
  for(const f of [46,49,52]){j.drop();j.stand(f);}
  j.walk(127.4);j.stand(52);
  expect(j.h.map.get(Math.floor(j.cx()),51)).toBe(T.FAKE);
  const purse=new CoinCache(a.purse[0],a.purse[1],5,REED_SEA_PURSE,true);
  const bank={coins:73,collected:[] as string[]},ring=vi.fn(),autosave=vi.fn(),add=vi.fn();
  const state={save:bank,map:j.h.map,fakeAlpha:1,ring,autosave,lightLayer:{add}} as unknown as Play;
  purse.lights(state);expect(add).not.toHaveBeenCalled();
  purse.onTouch(state);purse.onTouch(state);
  expect(bank).toEqual({coins:78,collected:[REED_SEA_PURSE]});
  expect(autosave).toHaveBeenCalledTimes(1);
  j.walk(134.5);
  for(const f of [49,46,43]){j.hop();j.stand(f);}
  j.walk(141.5);
  for(const f of [40,37,34,31,28]){j.hop();j.stand(f);}
  j.walk(149.5);j.tick(12,'right');expect(j.cx()).toBeGreaterThan(150);
  expect(j.h.events).not.toContain('splash');
});

test('two audible rustles lead the still-live threat; entering farther away or killing it silences the callback',()=>{
  const j=setup();
  const cue=new ReedRustle(...a.listen);
  const toastMsg=vi.fn(),sfx=vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  try{
    const p={ents:[],player:j.pl,map:j.h.map,def:{zone:'tugai'},save:{ngPlus:0},parts:{burst:vi.fn()},
      game:{settings:{lang:'en'}},toastMsg} as unknown as Play;
    const enemy=new Hopper(p,...a.hopper);p.ents.push(enemy);
    cue.update(p);expect(sfx).not.toHaveBeenCalled();
    j.walk(133.5);cue.update(p);
    expect(j.pl.cx-enemy.cx).toBeGreaterThan(16*TILE);
    expect(sfx).toHaveBeenCalledExactlyOnceWith('step',.77,.62);
    expect(toastMsg).toHaveBeenCalledExactlyOnceWith('[A rustle in the reeds ahead.]','#d7bd82');
    for(let i=0;i<13;i++)cue.update(p);
    expect(sfx).toHaveBeenNthCalledWith(2,'step',1.28,.48);
    j.place(115.6,28);
    for(let i=0;i<51;i++)enemy.update(p);
    expect(enemy.windup).toBe(24);
    for(let i=0;i<24;i++)enemy.update(p);
    expect(enemy.state).toBe(2);expect(enemy.vy).toBeLessThan(0);
    enemy.dead=true;j.place(134.5,28);j.walk(133.5);for(let i=0;i<185;i++)cue.update(p);
    expect(sfx.mock.calls.filter(call=>call[0]==='step')).toHaveLength(2);
  }finally{sfx.mockRestore();}
});

test('the Camp/Reed Sea pass is ungated; old Camp hall remains byte-identical from its samovar east',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {makeTugaiCamp}=await import('../src/world/expedition-tugai-camp');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const camp=EXPEDITION.find(r=>r.id==='t_camp')!,reeds=EXPEDITION.find(r=>r.id==='t_reeds')!;
  const prior=makeTugaiCamp(true,false,true),oldCamp=makeTugaiCamp(true,true,true),oldReeds=makeReedSea(true,true,true,false,true);
  // Hold the independent dry service detour constant when testing Whisper.
  expect(reedServiceMounted(reeds)).toBe(true);expect(reedServiceMounted(oldReeds)).toBe(true);
  // Opening Reed Sea still changes nothing from the samovar east, even
  // after adding the independent descent to the Mire.
  for(let y=0;y<camp.rows.length;y++)expect(camp.rows[y]?.slice(18)).toBe(prior.rows[y]?.slice(18));
  const beforeMire=makeTugaiCamp(true,true,false), diffs: [number,number][]=[];
  for(let y=0;y<camp.rows.length;y++)for(let x=0;x<camp.rows[y].length;x++)
    if (oldCamp.rows[y][x]!==beforeMire.rows[y][x]) diffs.push([x,y]);
  const descent=[[63,24,70,45],[57,38,68,45],[48,41,65,46],[42,43,50,49],[43,50,46,50]];
  expect(diffs.length).toBeGreaterThan(4);
  expect(diffs.filter(([x,y])=>!descent.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b))).toEqual([]);
  for(const paths of [previewOpenings(camp,reeds,-1,0),previewOpenings(reeds,camp,5,1)]){
    expect(paths).toHaveLength(4);expect(paths.every(p=>!p.verticalTravel&&p.gates.length===0)).toBe(true);
  }
  expect(EXPEDITION.some(r=>r.id==='t_poplars')).toBe(true);
  const {TUGAI_WHISPER_ENTRY_GATE,TUGAI_WHISPER_CAMP_GATE}=await import('../src/world/whisper-route');
  const {whisperLinked}=await import('../src/story/expedition-whisper-route');
  const whisper=EXPEDITION.find(r=>r.id==='t_whisper')!;
  expect(whisper.secret).toBe(true);
  for(const [live,old,branch,flag] of [[reeds,oldReeds,'reeds',TUGAI_WHISPER_ENTRY_GATE],[camp,oldCamp,'camp',TUGAI_WHISPER_CAMP_GATE]] as const){
    expect(whisperLinked(whisper,live,branch)).toBe(true);
    expect(whisperLinked(whisper,old,branch)).toBe(false);
    expect(live.ents?.filter(e=>e.flag!==flag)).toEqual(old.ents);
    const cuts: [number,number][]=[];
    for(let y=0;y<live.rows.length;y++)for(let x=0;x<live.rows[y].length;x++)if(live.rows[y]![x]!==old.rows[y]![x]){
      expect(branch==='reeds'?x>=147&&x<=149&&y>=40&&y<=44:x>=13&&x<=16&&y>=11&&y<=16).toBe(true);
      cuts.push([x,y]);
    }
    expect(cuts.length).toBeGreaterThan(4);
  }
  const rm=parseRoom(reeds).map,cm=parseRoom(camp).map,orm=parseRoom(oldReeds).map,ocm=parseRoom(oldCamp).map;
  for(let y=40;y<=44;y++)expect([orm.get(149,y),rm.get(149,y),rm.get(148,y)]).toEqual([T.SOLID,T.EMPTY,T.EMPTY]);
  expect([rm.get(149,45),rm.get(148,45)]).toEqual([T.SOLID,T.SOLID]);
  for(let x=13;x<=16;x++)expect([ocm.get(x,16),cm.get(x,16),cm.get(x,15),cm.get(x,13),cm.get(x,11)]).toEqual([T.SOLID,T.EMPTY,T.ONEWAY,T.ONEWAY,T.ONEWAY]);
  expect(reeds.ents?.filter(e=>e.flag===TUGAI_WHISPER_ENTRY_GATE)).toEqual([{type:'gate',x:149,y:40,w:1,h:5,flag:TUGAI_WHISPER_ENTRY_GATE,style:'stone'}]);
  expect(camp.ents?.filter(e=>e.flag===TUGAI_WHISPER_CAMP_GATE)).toEqual([{type:'gate',x:13,y:16,w:4,h:1,flag:TUGAI_WHISPER_CAMP_GATE,style:'stone'}]);
  expect(previewOpenings(reeds,whisper,5,2)).toEqual([]);
  expect(previewOpenings(camp,whisper,0,1)).toEqual([]);
  const toReeds=previewOpenings(whisper,reeds,-1,0),toCamp=previewOpenings(whisper,camp,0,-1);
  expect(toReeds.map(o=>[o.x,o.y,o.w,o.h])).toEqual([6,7,8,9].map(y=>[-1,y,2,2]));
  expect(toReeds.every(o=>!o.verticalTravel&&o.gates.join('|')===TUGAI_WHISPER_ENTRY_GATE)).toBe(true);
  expect(toCamp.map(o=>[o.x,o.y,o.w,o.h])).toEqual([13,14,15].map(x=>[x,-1,2,2]));
  expect(toCamp.every(o=>o.verticalTravel&&o.gates.join('|')===TUGAI_WHISPER_CAMP_GATE)).toBe(true);
  const city=EXPEDITION.find(r=>r.id==='c_dispatch_switch')!;
  expect(previewOpenings(reeds,city,2,-1)).toEqual([]);
  expect(previewOpenings(city,reeds,reeds.x+2-city.x,reeds.y-city.y)).toEqual([]);
});

test('the low eastern overhang accepts a timed short jump and normal dash in both directions',()=>{
  const j=setup(['dash']);
  const through=(dir:'left'|'right')=>{
    j.tick(5,dir,'jump');j.tick(2,dir);j.tick(1,dir,'dash');j.tick(16,dir);j.tick(24);
  };
  j.walk(125.6);through('left');j.stand(28);expect(j.cx()).toBeLessThan(122);
  j.walk(120.9);through('right');j.stand(28);expect(j.cx()).toBeGreaterThan(124);
});
