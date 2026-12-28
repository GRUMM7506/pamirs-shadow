import {createHash} from 'node:crypto';
import { expect,test,vi } from 'vitest';
import { sound } from '../src/audio/sound';
import { TILE } from '../src/config';
import type { Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Play } from '../src/game/play';
import { Player } from '../src/game/player';
import { newSave,deserialize } from '../src/game/save';
import {
  HISOR_WALL_LAYOUT as a,HISOR_WALL_MASK,HISOR_WALL_WATCH_GATE as WATCH,makeHisorWall,
} from '../src/world/expedition-hisor-wall';
import { boundaries,checkRoomShape,parseRoom,mapAnchor,ownsCell,CELL_H,CELL_W,type RoomDef } from '../src/world/room';
import { mask,TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

function setup(withWatch=true,def=makeHisorWall(withWatch)){
  const {map}=parseRoom(def),player=new Player(),host=new TestHost(map);
  let follow=()=>{};
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){host.input.feed(mask(...keys));player.update(host);follow();}
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const walk=(to:number,tol=.22)=>{
    for(let i=0;i<86;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(55,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const stand=(feet:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([feet,true,false]);
  const place=(px:number,feet:number)=>{player.place(px*TILE-player.body.w/2,feet*TILE-player.body.h);tick(8);};
  const hop=(dir:Action,t=29)=>{tick(t,dir,'jump');tick(28);};
  const drop=()=>{tick(1,'down','jump');tick(29);};
  const updates=(callback:()=>void)=>{follow=callback;};
  return {def,map,player,host,tick,x,f,walk,place,stand,hop,drop,updates};
}

test('085 preserves the exact mask, one existing flag spot, eagle, both anchors and only the planned roof mouth',()=>{
  for(const linked of [false,true]){
    const def=makeHisorWall(linked),{map,ents}=parseRoom(def);
    expect([def.id,def.x,def.y,def.w,def.h,def.footprint]).toEqual(['h_wall',-7,5,4,2,HISOR_WALL_MASK]);
    expect(checkRoomShape(def)).toEqual([]);
    const holes=[];
    for(const b of boundaries(def))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
    }
    expect(holes).toEqual(linked?[13,14,15,16].map(x=>[x,0]):[]);
    expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.flag])).toEqual(linked?[[13,0,4,WATCH]]:[]);
    expect(ents.filter(e=>e.type==='flagspot').map(e=>[e.id,e.x,e.y])).toEqual([['wall',...a.flagspot]]);
    expect(ents.filter(e=>e.type==='enemy').map(e=>[e.kind,e.x,e.y])).toEqual([['eagle',...a.eagle]]);
    expect(ents.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual(a.anchors);
    expect(ents.every(e=>['start','sign','gate','flagspot','anchor','enemy'].includes(e.type))).toBe(true);
    for(const e of ents.filter(e=>e.type!=='gate')){
      expect(map.get(e.x,e.y-1)).toBe(T.EMPTY);
      expect(map.get(e.x,e.y)).toBe(T.EMPTY);
      if(e.type!=='enemy'&&e.type!=='anchor')expect(map.get(e.x,e.y+1)).toBe(T.SOLID);
    }
    for(const d of def.decorations!){
      expect(map.get(d.x,d.y-1)).toBe(T.EMPTY);expect(map.get(d.x,d.y)).toBe(T.SOLID);
    }
  }
});

test('085 the real roof gate admits a plain jump and fall only after WATCH; no Hook, Double or ending key needed',async()=>{
  const {Gate}=await import('../src/game/entities/mech');
  for(const linked of [false,true]){
    const j=setup(),save=newSave();
    if(linked)save.flags[WATCH]=1;
    const gate=new Gate({def:j.def,map:j.map,save,player:j.player} as unknown as Play,13,0,1,WATCH,'shutter',4);
    expect(gate.solid.active).toBe(!linked);
    if(linked){
      // The initial y=1 px is how the native downward crossing enters Wall.
      j.player.place(15.25*TILE-j.player.body.w/2,1);
      j.tick(20);j.stand(3);
    }else{
      j.place(15.25,3);
    }
    for(const feet of [6,9,12]){j.drop();j.stand(feet);}
    for(const feet of [9,6,3]){j.tick(32,'jump');j.tick(18);j.stand(feet);}
    j.tick(22,'jump');
    if(linked)expect(j.f()).toBeLessThan(0);
    else expect(j.player.y).toBeGreaterThanOrEqual(TILE);
    expect(j.host.abilities).toEqual([]);
    expect(j.host.events).not.toContain('hazard');
    expect(save.ending).toBeNull();
  }
});

test('085 the stone gap admits a normal leap in both directions, with optional dry catch and ordinary escape',()=>{
  const j=setup();
  j.place(15.5,12);
  j.walk(49);j.stand(12);
  j.walk(54.1);j.tick(15);j.stand(14);
  j.hop('left',20);j.stand(12);
  j.walk(51.5);j.hop('right',34);j.stand(11);
  expect(j.x()).toBeGreaterThan(56.25);
  j.walk(86.5);j.stand(11);
  j.walk(56.85);j.hop('left',34);j.stand(12);
  j.walk(15.5);j.stand(12);
  expect(j.host.events).not.toContain('hazard');
  expect(j.host.events).not.toContain('splash');
});

test('085 a single native eagle announces and commits to its dive; the player retreats and passes it alive',async()=>{
  const {Eagle}=await import('../src/game/entities/enemies');
  const j=setup(),save=newSave();
  const p={def:j.def,map:j.map,player:j.player,save,ents:[],parts:{},rng:{}} as unknown as Play;
  const eagle=new Eagle(p,...a.eagle);p.ents.push(eagle);
  let touched=0;const impacts:number[][]=[];
  const sfx=vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  try {
    j.updates(()=>{
      eagle.update(p);
      if(j.player.x<eagle.x+eagle.w&&j.player.x+j.player.body.w>eagle.x&&
        j.player.y<eagle.y+eagle.h&&j.player.bottom>eagle.y){touched++;if(impacts.length<8)impacts.push([j.x(),j.f(),eagle.cx/TILE,eagle.cy/TILE,eagle.state]);}
    });
    // The real bird stays well away from the shaft and cannot hurt you here.
    j.place(15.5,12);j.tick(114);
    expect(eagle.state).toBe(0);expect(touched).toBe(0);
    j.walk(51.5);j.hop('right',34);j.stand(11);j.walk(59.5);
    for(let i=0;i<180&&eagle.state!==1;i++)j.tick(1);
    expect(eagle.state,`bird=${eagle.cx/TILE}, hero=${j.x()}, age=${eagle.stateT}`).toBe(1);
    expect(eagle.windup).toBeGreaterThan(0);
    expect(sfx).toHaveBeenCalledWith('screech',.9,.6);
    const initial=eagle.stateT;
    while(eagle.state===1&&eagle.stateT-initial<28)j.tick(1);
    expect(eagle.state).toBe(2);
    // Move away from the locked target line as soon as the dive begins.
    const before=[j.x(),j.f(),eagle.cx/TILE,eagle.cy/TILE,eagle.vx,eagle.vy,touched];
    j.tick(45,'right');
    j.walk(86.5);j.stand(11);
    j.tick(180);j.stand(11); // inspection distance stays quiet through another patrol cycle
    expect(touched,JSON.stringify({before,impacts})).toBe(0);expect(eagle.dead).toBe(false);
  }finally{sfx.mockRestore();}
});

test('085 the cairn is only inspection in a fresh slot; an imported active or planted wall flag retains its old meaning',async()=>{
  const {FlagSpot}=await import('../src/game/entities/quest');
  const touch=(save:ReturnType<typeof newSave>)=>{
    const autosave=vi.fn(),toastMsg=vi.fn();
    const p={save,autosave,toastMsg,ring:vi.fn(),parts:{burst:vi.fn()},rng:{}} as unknown as Play;
    const tour=new FlagSpot(...a.flagspot,'wall');
    tour.onTouch(p);tour.onTouch(p);
    return {p,tour,autosave,toastMsg};
  };
  const plain=newSave(),fresh=touch(plain);
  expect(plain.flags).toEqual({});
  expect(fresh.tour.planted(fresh.p)).toBe(false);
  expect(fresh.autosave).not.toHaveBeenCalled();
  expect(fresh.toastMsg.mock.lastCall?.[0]).toContain('Каменный тур');
  const archived=deserialize('{"version":3,"room":"h_wall","flags":{"q:flags":1,"qi:flag_eagle":1}}');
  const before=archived.coins,legacy=touch(archived);
  expect(archived.flags).toEqual({'q:flags':1,'qi:flag_eagle':1,'qi:flag_wall':1});
  expect(legacy.autosave).toHaveBeenCalledTimes(1);expect(archived.coins).toBe(before);
  const restored=touch(archived);
  expect(restored.tour.planted(restored.p)).toBe(true);
  expect(restored.autosave).not.toHaveBeenCalled();
  expect(archived.flags[WATCH]).toBeUndefined();expect(archived.ending).toBeNull();
});

test('085 both previews use the same exact positive WATCH aperture; the Gate shortcut remains stone with the independent ungated Tower opening',async()=>{
  const [{getRoom},{previewOpenings},{gateOpen}]=await Promise.all([
    import('../src/world/world'),import('../src/world/preview-passages'),import('../src/game/entities/mech'),
  ]);
  const wall=getRoom('h_wall')!,watch=getRoom('h_watch_change')!,gate=getRoom('h_gate')!;
  const down=previewOpenings(watch,wall,0,2),up=previewOpenings(wall,watch,0,-1);
  expect(down).toHaveLength(3);expect(up).toHaveLength(3);
  for(const [def,openings] of [[watch,down],[wall,up]] as const){
    const save=newSave(),p={def,save} as Play;
    for(const v of [-1,0,1,9]){
      save.flags[WATCH]=v;
      expect(openings.every(o=>o.verticalTravel&&o.gates.length===1&&o.gates[0]===WATCH)).toBe(true);
      expect(openings.every(o=>o.gates.every(k=>gateOpen(p,k)))).toBe(v>0);
    }
  }
  expect(previewOpenings(wall,gate,4,0)).toEqual([]);
  expect(previewOpenings(gate,wall,-1,0)).toEqual([]);
  const tower=getRoom('h_tower')!;
  expect(previewOpenings(wall,tower,-1,0)).toEqual(Array.from({length:4},(_,i)=>({verticalTravel:false,gates:[],x:-1,y:6+i,w:2,h:2})));
  expect(previewOpenings(tower,wall,7,1)).toHaveLength(4);
});

test('085 local graph goes through the genuine Watch action to Wall and back, not through Gate',async()=>{
  const [{makeHisorGate},{makeHisorSealTrial},{makeHisorWatchChange},{validateWorld}]=await Promise.all([
    import('../src/world/expedition-hisor-gate'),import('../src/world/expedition-hisor-seal-test'),
    import('../src/world/expedition-hisor-watch-change'),import('../src/world/validator'),
  ]);
  const gate=makeHisorGate(false,true),trial=makeHisorSealTrial(true,true),watch=makeHisorWatchChange(true,true),wall=makeHisorWall(true);
  const source={...gate,ents:[...gate.ents!.filter(e=>e.type!=='start'),{type:'shrine',x:33,y:14,ability:'light'}]};
  const count=validateWorld([source,trial,watch,wall],{start:gate.id,final:wall.id});
  expect(count.errors).toEqual([]);
  expect(count.reachableRooms).toBe(4);
  expect(count.order).toContain('flag:'+WATCH+' ('+watch.id+')');
  const unavailable={...watch,ents:watch.ents!.filter(e=>e.type!=='watchRelief')};
  const withheld=validateWorld([source,trial,unavailable,wall],{start:gate.id,final:watch.id});
  expect(withheld.reachableRooms).toBe(3);
  expect(withheld.order).not.toContain('flag:'+WATCH+' ('+watch.id+')');
});


test('085 exact five-to-three contour removes two wholly solid cells, closing only the three old blind eastern edge tiles',()=>{
  const after=[],before=[];
  for(let i=0;i<4;i++){
    const r=makeHisorWall(Boolean(i&1),Boolean(i&2)),{map}=parseRoom(r);
    const restored=r.rows.map((row,y)=>y>=8&&y<=10?row.slice(0,89)+'.'+row.slice(90):row);
    after.push([r.rows,r.ents,r.decorations]);before.push([restored,r.ents,r.decorations]);
    expect(r.footprint).toEqual(['1110','0000']);expect(mapAnchor(r)).toEqual([1.5,.5]);
    expect(checkRoomShape(r)).toEqual([]);
    for(const [cx,cy] of [[0,1],[3,0]]){
      expect(ownsCell(r,cx,cy)).toBe(false);
      for(let y=cy*CELL_H;y<(cy+1)*CELL_H;y++)for(let x=cx*CELL_W;x<(cx+1)*CELL_W;x++)expect(map.get(x,y)).toBe(T.SOLID);
    }
    for(let y=8;y<=10;y++)expect(map.get(89,y)).toBe(T.SOLID);
    for(let y=8;y<=10;y++)expect(map.get(88,y)).toBe(T.EMPTY);
  }
  // Both exact official source hashes: old, and old with only x89/y8..10 sealed.
  expect(createHash('sha256').update(JSON.stringify(before)).digest('hex')).toBe('4b73669ce535d78e438aeb8ac4d0106fe0457903e819dd429545c18ad4051fb0');
  expect(createHash('sha256').update(JSON.stringify(after)).digest('hex')).toBe('bbfcbaa554f06266fb68058cb175f9e68f740e673fa731aaa402ec487f228045');
});

test('085 identical actual controls reach the cairn and read the eastern sign; only the final stop moves one tile inward',async()=>{
  const after=makeHisorWall(true,true);
  const before:RoomDef={...after,footprint:['1111','1000'],rows:after.rows.map((row,y)=>y>=8&&y<=10?row.slice(0,89)+'.'+row.slice(90):row)};
  const {Sign}=await import('../src/game/entities/items');
  const j0=setup(true,before),j1=setup(true,after);
  const stance=(j:ReturnType<typeof setup>)=>[j.x(),j.f(),j.player.onGround,j.player.inWater,j.player.body.vx,j.player.body.vy];
  const both=(fn:(j:ReturnType<typeof setup>)=>void)=>{fn(j0);fn(j1);expect(stance(j1)).toEqual(stance(j0));};
  both(j=>j.place(15.5,12));
  both(j=>j.walk(51.5));both(j=>j.hop('right',34));both(j=>j.stand(11));
  both(j=>j.walk(86.5));both(j=>j.stand(11));
  both(j=>j.walk(87.5));
  const signs=[];
  for(const [j,def] of [[j0,before],[j1,after]] as const){
    const e=def.ents!.find(e=>e.type==='sign'&&e.x===88&&e.y===10)!;
    const sign=new Sign(e.x,e.y,String(e.text),true);
    const p={player:j.player} as Play;
    for(let i=0;i<30;i++){j.tick(1);sign.update(p);}
    expect(sign.show).toBeGreaterThan(.95); signs.push(sign.show);
    expect(j.map.solidRect(j.player.x,j.player.y,j.player.body.w,j.player.body.h)).toBe(false);
  }
  expect(signs[1]).toBe(signs[0]);expect(stance(j1)).toEqual(stance(j0));
  j0.tick(90,'right');j1.tick(90,'right');
  expect(j0.x()-j1.x()).toBe(1);expect(j1.x()).toBe(88.6875);
  for(const j of [j0,j1]){
    j.stand(11);
    j.host.abilities=['dash'];j.tick(20,'right','dash');
    expect(j.x()).toBeLessThan(90);
    j.host.abilities=[];j.tick(10);j.walk(56.85);j.hop('left',34);j.stand(12);
    j.walk(15.5);j.stand(12);
    expect(j.host.events).not.toContain('hazard');expect(j.host.events).not.toContain('splash');
  }
});
