import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player,WIND_ANCHOR,type Ability} from '../src/game/player';
import {Play} from '../src/game/play';
import {spawnEntity} from '../src/game/spawn';
import {GullyReliefVent} from '../src/game/entities/gully-relief-vent';
import {makeIceGully,GULLY_HIGH_TREADS,GULLY_VENTS,gullyReliefDraft,gullyReliefMounted,isAuthoredIceGully} from '../src/world/expedition-ice-gully';
import {WATCH_ROUTE as W} from '../src/world/pamir-watch-route';
import {parseRoom,type RoomDef} from '../src/world/room';
import {mask,TestHost} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});
const dir='left';
const phases=[0,62,124,186];
const kit:Ability[]=['dash','pogo','wall','double','swim','hook','light'];

function sample(opts:{phase:number;clear:number;boots?:boolean;kit?:boolean;mode:'high'|'walk'|'miss';reverse?:boolean}){
  const room=makeIceGully(true,true),{map}=parseRoom(room),p=new Player();
  const host=new TestHost(map,opts.kit?kit:[]);
  const save={flags:{[W.clear]:opts.clear,'old-key':1},equipped:opts.boots?['anchor']:[],coins:61,collected:['old']};
  const play={def:room,player:p,time:opts.phase,rush:false,save} as unknown as Play;
  // Invoke the live entry point, not a separate wind law in a test simulator.
  host.wind=()=>Play.prototype.wind.call(play);
  const direction=opts.reverse?'right':dir;
  const start=opts.reverse?55:100.5,end=opts.reverse?100.5:55;
  p.place(start*TILE-p.body.w/2,11*TILE-p.body.h);
  let first=false,second=false,miss=false,air=0,launch=-1,n=0;
  for(;n<600&&(opts.reverse?p.cx/TILE<end:p.cx/TILE>end);n++){
    const x=p.cx/TILE,foot=p.bottom/TILE;
    const keys:Parameters<typeof mask>=[direction];
    if(opts.mode!=='walk'){
      // Only ordinary jump, no hidden ability, teleport or artificial impulse.
      const onFirst=p.onGround&&foot===8&&x>=86;
      if(onFirst)first=true;
      if(first&&onFirst&&x<=86.5&&launch<0)launch=n;
      if(p.onGround&&foot===8&&x<82)second=true;
      if(first&&!second&&x<85&&p.onGround&&foot===11)miss=true;
      if(n<20||launch>=0&&n-launch<22&&opts.mode!=='miss')keys.push('jump');
    }
    if(host.wind()!==0)air++;
    host.input.feed(mask(...keys));p.update(host);play.time++;
  }
  expect(n).toBeLessThan(600);
  expect(p.bottom).toBe(11*TILE);
  expect(host.events.filter(e=>e==='hazard'||e==='drown'||e==='djump'||e==='deep')).toEqual([]);
  expect(save).toEqual({flags:{[W.clear]:opts.clear,'old-key':1},equipped:opts.boots?['anchor']:[],coins:61,collected:['old']});
  return {first,second,miss,air,n};
}

test('the only additional supports occupy safe overhead air; old low road is still continuous',()=>{
  const {map,ents,def}=parseRoom(makeIceGully(true,true));
  for(let x=52;x<=119;x++){
    expect(map.raw(x,11)).toBe(T.SOLID);
    expect(map.raw(x,10)).toBe(T.EMPTY);expect(map.raw(x,9)).toBe(T.EMPTY);
    if(GULLY_HIGH_TREADS.some(([a,b])=>x>=a&&x<=b))expect(map.raw(x,8)).toBe(T.ONEWAY);
    else expect(map.raw(x,8)).toBe(T.EMPTY);
  }
  const fixture={def,map,rush:false} as unknown as Play;
  const before=map.solids.length;
  expect(ents.filter(e=>e.type==='gullyReliefVent').map(e=>[e.x,e.y])).toEqual(GULLY_VENTS);
  for(const entry of ents.filter(e=>e.type==='gullyReliefVent'))expect(spawnEntity(entry,fixture)).toBeInstanceOf(GullyReliefVent);
  expect(map.solids.length).toBe(before);
  expect(spawnEntity({type:'gullyReliefVent',x:107,y:10},fixture)).toBeNull();
});
test('the authored flag alone opens the draft, never a visit, ready or call; boots use the existing coefficient',()=>{
  const p=new Player(),def=makeIceGully(true,true);
  p.place(85*TILE-p.body.w/2,8*TILE-p.body.h);
  const save={flags:{[W.clear]:0,[W.call]:1,[W.ready]:1},equipped:[] as string[]};
  const play={player:p,time:62,def,save,rush:false} as unknown as Play;
  for(const val of [0,-1,1]){
    save.flags[W.clear]=val;
    expect(Play.prototype.wind.call(play)).toBe(val>0?gullyReliefDraft(p.cx,p.cy,62,true):0);
  }
  save.equipped.push('anchor');
  expect(Play.prototype.wind.call(play)).toBe(gullyReliefDraft(p.cx,p.cy,62,true)*WIND_ANCHOR);
  for(const [x,y] of [[107,7],[51,6],[80,11],[119,11],[42,24]]){
    p.place(x!*TILE-p.body.w/2,y!*TILE-p.body.h);expect(Play.prototype.wind.call(play)).toBe(0);
  }
});
test('old dry path in both directions and four phases has identical time before and after real clear, with or without kit',()=>{
  for(const phase of phases)for(const clear of [0,1])for(const hasKit of [false,true])for(const reverse of [false,true])
    expect(sample({phase,clear,kit:hasKit,mode:'walk',reverse})).toEqual({first:false,second:false,miss:false,air:0,n:320});
});
test('post-clear shortcut is a real pair of landings and faster than walking even with existing boots',()=>{
  for(const phase of phases){
    const closed=sample({phase,clear:0,mode:'high'});
    expect(closed.air).toBe(0);
    const regular=sample({phase,clear:1,mode:'high'});
    const boots=sample({phase,clear:1,mode:'high',boots:true});
    for(const result of [regular,boots]){
      expect(result).toMatchObject({first:true,second:true,miss:false});
      expect(result.air).toBeGreaterThan(100);
      expect(result.n).toBeLessThan(320);
    }
    expect(regular.n).toBeLessThan(220);
    expect(boots.n).toBeLessThan(300);
    expect(regular.n).toBeLessThan(closed.n);
  }
});
test('skipping the second jump lands on the old safe floor and still reaches the same stair approach',()=>{
  for(const phase of phases){
    const failed=sample({phase,clear:1,mode:'miss'});
    expect(failed).toMatchObject({first:true,second:false,miss:true});
    expect(failed.n).toBeLessThan(320);
  }
});

test('editor overrides of the same mask cannot retain an invisible relief draft',()=>{
  const original=makeIceGully(true,true),p=new Player();
  p.place(85*TILE-p.body.w/2,8*TILE-p.body.h);
  const save={flags:{[W.clear]:1},equipped:[]};
  const state={def:original,player:p,time:62,save,rush:false,ambientWind:()=>0};
  const wind=()=>Play.prototype.wind.call(state as unknown as Play);
  const vent=original.ents!.find(e=>e.type==='gullyReliefVent')!;
  expect(gullyReliefMounted(original)).toBe(true);
  expect(wind()).toBeLessThan(0);
  const editCell=(d:RoomDef,x:number,y:number,ch:string)=>{
    d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);
  };
  for(const mutate of [
    (d:RoomDef)=>{d.ents=d.ents!.filter(e=>e.type!=='gullyReliefVent'||e.x!==96);},
    (d:RoomDef)=>{d.ents=d.ents!.filter(e=>e.type!=='gullyReliefVent');},
    (d:RoomDef)=>{d.ents!.find(e=>e.type==='gullyReliefVent')!.x++;},
    (d:RoomDef)=>{d.ents!.push({...vent});},
    (d:RoomDef)=>editCell(d,86,8,'.'), // missing tread
    (d:RoomDef)=>editCell(d,80,8,'#'), // fake solid deck
    (d:RoomDef)=>editCell(d,83,8,'='), // filled gap
    (d:RoomDef)=>editCell(d,96,4,'#'), // blocked vent mouth
    (d:RoomDef)=>editCell(d,74,10,'#'), // old dry catch no longer clear
  ]){
    const modified=makeIceGully(true,true);
    expect(gullyReliefMounted(modified)).toBe(true);
    state.def=modified;expect(wind()).toBeLessThan(0);
    mutate(modified);
    expect(isAuthoredIceGully(modified)).toBe(true); // old seam contract untouched
    expect(gullyReliefMounted(modified)).toBe(false);
    expect(wind()).toBe(0);
    expect(spawnEntity(vent,state as unknown as Play)).toBeNull();
  }
  state.def=original;
  expect(wind()).toBeLessThan(0);
  expect(spawnEntity(vent,state as unknown as Play)).toBeInstanceOf(GullyReliefVent);
});
