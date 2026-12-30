import { expect,test,vi } from 'vitest';
import { MOVE,TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { SitoraLens,SpyAlbumView,SpyLensView,SpyShoreGate } from '../src/game/entities/sitora-lens';
import { deserialize,newSave,serialize } from '../src/game/save';
import { SPY_ALBUM,spyAlbumKnown } from '../src/story/expedition-spy';
import { BEACH_OVERLOOK_ROOM } from '../src/world/expedition-beach-overlook';
import { UPPER_PIER_NET } from '../src/world/expedition-upper-pier';
import { SPY_ROOM } from '../src/world/spy-route';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});
const beach=BEACH_OVERLOOK_ROOM,spy=SPY_ROOM;
function fixture(save=newSave(),room=beach,x0=155.5,f0=79){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),records:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>records.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,{x:x0*TILE-MOVE.hitboxW/2,y:f0*TILE-MOVE.hitboxH});
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>[p.def.id,x(),feet(),p.hp,p.player.state,p.modal?.constructor.name].join(' / ');
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}
  };
  const until=(done:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!done();i++)tick(1,...keys);
    expect(done(),status()).toBe(true);
  };
  const walk=(target:number)=>{
    const right=x()<target;
    until(()=>right?x()>=target:x()<=target,550,right?'right':'left');tick(10);
  };
  const jump=(target:number,floor:number)=>{
    tick(2);
    for(let i=0;i<80;i++){
      const keys:Action[]=Math.abs(x()-target)<0.20?[]:[x()<target?'right':'left'];
      if(i<24)keys.push('jump');
      tick(1,...keys);
      if(feet()===floor&&p.player.onGround&&Math.abs(x()-target)<0.21){tick(5);return;}
    }
    expect([feet(),Math.round(x())],status()).toEqual([floor,Math.round(target)]);
  };
  const lens=()=>{
    const actors=p.ents.filter(e=>e instanceof SitoraLens);
    expect(actors).toHaveLength(1);return actors[0]!;
  };
  return {p,save,x,feet,tick,until,walk,jump,lens,status,
    writes:()=>records.filter(s=>spyAlbumKnown(deserialize(s).flags)).length};
}
type Rig=ReturnType<typeof fixture>;
function approach(j:Rig){
  j.until(()=>j.p.def.id===spy,130,'left');j.tick(10);
  expect([j.feet(),j.p.hp],j.status()).toEqual([11,5]);
  j.walk(43.4);j.jump(39.6,12);j.walk(17.5);
  expect([j.feet(),j.lens().reachable(j.p),j.p.hp],j.status()).toEqual([13,true,5]);
}
function leave(j:Rig){
  j.walk(28.4);j.jump(31.5,12);j.walk(46.8);j.jump(50.2,11);
  j.until(()=>j.p.def.id===beach,150,'right');j.tick(8);
  expect([j.feet(),j.p.hp,j.save.deaths],j.status()).toEqual([79,5,0]);
}
function captureCanvas(){
  const fills:Array<[string,number,number,number,number]>=[];
  const c={fillStyle:'',
    fillRect(x:number,y:number,w:number,h:number){fills.push([this.fillStyle,x,y,w,h]);},
    beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},drawImage(){},save(){},restore(){},
  };
  return {ctx:c as unknown as CanvasRenderingContext2D,fills};
}

test('native real Beach entrance, wrong and reversible aim, visible boat, stable new capture and genuine safe return',()=>{
  const s=newSave();s.flags[UPPER_PIER_NET]=2;
  const j=fixture(s);approach(j);j.p.light=0;
  expect([s.flags[SPY_ALBUM],j.writes(),s.abilities,s.coins]).toEqual([undefined,0,[],0]);
  const pos=[j.p.player.x,j.p.player.y];
  j.tick(24,'up');
  const v=j.p.modal;expect(v).toBeInstanceOf(SpyLensView);
  if(!(v instanceof SpyLensView))throw new Error(j.status());
  expect([v.offset,v.miss,s.flags[SPY_ALBUM]]).toEqual([44,0,undefined]);
  j.tick(1);j.tick(1,'up');
  expect(v.miss).toBeGreaterThan(0);
  expect(j.writes()).toBe(0);
  const first=captureCanvas();v.render(first.ctx,j.p);
  const hullX=(fills:typeof first.fills)=>fills.find(([color,,y,w])=>color==='#f0eee1'&&y===129&&w===26)?.[1];
  expect(hullX(first.fills)).toBe(271);
  j.tick(8,'right');expect(v.offset).toBeLessThan(44);
  j.tick(8,'left');expect(v.offset).toBeCloseTo(44);
  j.tick(38,'right');expect(Math.abs(v.offset)).toBeLessThan(2);
  expect(v.settled).toBe(0);
  const aligned=captureCanvas();v.render(aligned.ctx,j.p);
  expect(hullX(aligned.fills)).toBe(227);
  j.tick(8);j.tick(1,'up');
  expect(v.fixed).toBe(false);
  expect(s.flags[SPY_ALBUM]).toBeUndefined();
  j.tick(14);
  expect(v.fixed).toBe(true);
  expect(j.writes()).toBe(0);
  j.tick(1,'up');
  expect(j.p.modal).toBeInstanceOf(SpyAlbumView);
  expect([s.flags[SPY_ALBUM],j.writes(),s.flags[UPPER_PIER_NET],s.coins,s.collected]).toEqual([1,1,2,0,[]]);
  const album=captureCanvas();j.p.modal?.render(album.ctx,j.p);
  expect(album.fills.some(([ink,,,w,h])=>ink==='#bb9d7f'&&w===42&&h===39)).toBe(true);
  expect(album.fills.some(([ink,,,w,h])=>ink==='#748783'&&w===42&&h===39)).toBe(true);
  j.tick(5);j.tick(1,'down');j.tick(1);
  expect(j.p.modal).toBeNull();
  expect([j.p.player.x,j.p.player.y]).toEqual(pos);
  j.tick(1,'up');expect(j.p.modal).toBeInstanceOf(SpyAlbumView);
  j.tick(5);j.tick(1,'down');j.tick(1);
  expect(j.writes()).toBe(1);
  leave(j);
});

test('airborne or distant Up cannot take control, and Down cancels only on neutral without moving the body',()=>{
  const s=newSave();s.flags[UPPER_PIER_NET]=1;
  const j=fixture(s,spy,11.5,13);
  j.tick(1,'up');j.tick(2);
  expect(j.p.modal).toBeNull();
  j.walk(17.5);j.tick(1,'up','jump');j.tick(48);
  expect(j.p.modal).toBeNull();
  const pos=[j.p.player.x,j.p.player.y];
  j.tick(1,'up');j.tick(10);
  expect(j.p.modal).toBeInstanceOf(SpyLensView);
  j.tick(10,'right');j.tick(1,'down','right');j.tick(6,'right');
  expect(j.p.modal).toBeInstanceOf(SpyLensView);
  expect([j.p.player.x,j.p.player.y]).toEqual(pos);
  j.tick(1);
  expect(j.p.modal).toBeNull();
  expect([j.p.player.x,j.p.player.y,s.flags[SPY_ALBUM],j.writes()]).toEqual([...pos,undefined,0]);
});

test('a valid archived album is read-only and a stale room address cannot manufacture a photograph or a net',()=>{
  const s=deserialize(JSON.stringify({...newSave(),flags:{[SPY_ALBUM]:true,[UPPER_PIER_NET]:7}}));
  const j=fixture(s,spy,17.5,13);
  j.tick(1,'up');
  expect(j.p.modal).toBeInstanceOf(SpyAlbumView);
  expect([s.flags[SPY_ALBUM],s.flags[UPPER_PIER_NET],j.writes(),s.coins]).toEqual([true,7,0,0]);
  const invalid=fixture(newSave());
  invalid.p.loadRoom(spy,'save');
  expect(invalid.p.def.id).not.toBe(spy);
  expect([invalid.save.flags[SPY_ALBUM],invalid.save.flags[UPPER_PIER_NET],invalid.writes()]).toEqual([undefined,undefined,0]);
});

test('a numeric-looking malformed net leaves both exact spy shutters physically closed',()=>{
  const s=deserialize(JSON.stringify({...newSave(),flags:{[UPPER_PIER_NET]:'2',[SPY_ALBUM]:1}}));
  const a=fixture(s),b=fixture(s,spy,55.5,11);
  const gate=(j:Rig)=>j.p.ents.find(e=>e instanceof SpyShoreGate) as SpyShoreGate;
  expect([gate(a)?.solid.active,gate(b)?.solid.active]).toEqual([true,true]);
  a.tick(140,'left');b.tick(140,'right');
  expect([a.p.def.id,b.p.def.id,a.p.hp,b.p.hp,s.flags[UPPER_PIER_NET]]).toEqual([beach,spy,5,5,'2']);
});
