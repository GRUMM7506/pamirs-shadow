import './helpers/quiet-passages';
import {T} from '../src/engine/tilemap';
import {LOW_VANE_GATE} from '../src/world/low-route';
import {VANE_LAYOUT as V,VANE_ROOM as ROOM,VANE_RIBS_GATE,isAuthoredVane} from '../src/world/vane-route';
import {makeShepherdVane} from '../src/world/expedition-shepherd-vane';
import {boundaries,parseRoom} from '../src/world/room';
import {getRoom} from '../src/world/world';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {newSave} from '../src/game/save';
import {Play} from '../src/game/play';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});
function fixture(save=newSave(),room:string=ROOM,px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1);
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>{},hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE;
  const damage:Array<[number,number,number]>=[], hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,forced)=>{
    damage.push([x(),p.player.bottom/TILE,from/TILE]);
    hurt(n,from,forced);
  });
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp+' damage='+JSON.stringify(damage);
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,until,status};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=650){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function align(j:Walker,x:number){
  walk(j,x);j.tick(10);
}
function jump(j:Walker,to:number,targetFloor:number){
  j.tick(2);
  const close=()=>Math.abs(j.x()-to)<.22;
  for(let i=0;i<65;i++){
    if(i>0&&j.p.player.onGround&&foot(j)===targetFloor&&close()){j.tick(5);return;}
    const keys:Action[]=close()?[]:j.x()<to?['right']:['left'];
    if(i<24)keys.push('jump');
    j.tick(1,...keys);
  }
  expect([foot(j),Math.round(j.x())],j.status()).toEqual([targetFloor,Math.round(to)]);
}

function drop(j:Walker,f:number,n=100){
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.player.onGround&&foot(j)===f,n);
}
function floor(j:Walker,f:number){
  expect([foot(j),j.p.hp,j.p.player.onGround],j.status()).toEqual([f,5,true]);
}
const onlySwim=()=>{
  const s=newSave();s.flags.v_upper_lantern=1;s.abilities=['swim'];return s;
};

function fromRibs(useSave:ReturnType<typeof newSave>){
  const j=fixture(useSave,'v_ribs',130.5,10.375,false);
  j.tick(10);floor(j,11);align(j,134.5);floor(j,11);
  drop(j,14);
  return j;
}

function enterVane(j:Walker){
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===ROOM,65);j.tick(10);floor(j,3);
}
function reachMeasure(j:Walker){
  for(const f of [6,9,12,15,18])drop(j,f);
  align(j,19.5);floor(j,20);
}
function returnRibs(j:Walker){
  align(j,14.5);jump(j,14.5,18);
  for(const f of [15,12,9,6,3])jump(j,14.5,f);
  j.until(()=>j.p.def.id==='v_ribs',55,'jump');j.tick(15);floor(j,14);
  jump(j,134.5,11);align(j,130.5);floor(j,11);
}

test('paired dry roof serves an ordinary-jump route back from the wind station with Swim alone',()=>{
  const s=onlySwim(),j=fromRibs(s);
  enterVane(j);reachMeasure(j);
  // Maintain horizontal speed before taking off at the lip.
  align(j,21.5);walk(j,26.15);
  j.until(()=>j.p.player.onGround&&j.x()>=29.7&&foot(j)===22,50,'right','jump');
  align(j,35.5);floor(j,22);
  // Return is always available by the west-facing step, even without setting the weight.
  align(j,30.15);j.tick(15);floor(j,23);drop(j,26);
  jump(j,27.5,23);jump(j,24.5,20);
  returnRibs(j);
  expect([j.p.hp,s.coins,s.collected,s.deaths,s.abilities]).toEqual([5,0,[],0,['swim']]);
},75000);

test('the deliberate low landing has ordinary-jump recovery to each bank without power or injury',()=>{
  const j=fromRibs(onlySwim());
  enterVane(j);reachMeasure(j);
  // Walk past the narrow safety tread into the bottom catch.
  align(j,27.2);j.tick(18);floor(j,26);
  jump(j,29.6,23);jump(j,32.5,22);floor(j,22);
  align(j,30.15);j.tick(15);floor(j,23);drop(j,26);
  jump(j,27.5,23);jump(j,24.5,20);floor(j,20);
  returnRibs(j);
},75000);

test('each missing old proof leaves the real physical threshold closed in both directions',()=>{
  for(const miss of ['swim','v_upper_lantern'] as const){
    const s=onlySwim();
    if(miss==='swim')s.abilities=[];else delete s.flags.v_upper_lantern;
    const j=fromRibs(s);
    j.tick(1,'down','jump');j.tick(32);
    expect(j.p.def.id,j.status()).toBe('v_ribs');
    expect(j.p.player.body.y+j.p.player.body.h).toBeLessThanOrEqual(16*TILE);
    const reverse=fixture(s,ROOM,14.5,2.375,false);
    reverse.tick(10);floor(reverse,3);
    reverse.tick(40,'jump');reverse.tick(10);
    expect(reverse.p.def.id,reverse.status()).toBe(ROOM);
    floor(reverse,3);
  }
},65000);

test('exact paired roof and service hatch are cut only in live Vane; bank mounts and catch stay intact',()=>{
  const room=getRoom(ROOM)!,ribs=getRoom('v_ribs')!;
  const {map,ents}=parseRoom(room),closed=parseRoom(makeShepherdVane()).map;
  expect(isAuthoredVane(room)).toBe(true);
  for(const b of boundaries(room))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe((y===0||y===101)&&x>=13&&x<=16?T.EMPTY:T.SOLID);
    expect(closed.get(x,y)).toBe(T.SOLID);
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[13,0,4,1,VANE_RIBS_GATE],[13,101,4,1,LOW_VANE_GATE]]);
  expect(ents.filter(e=>e.type!=='gate').map(e=>[e.type,e.x,e.y])).toEqual([
    ['start',...V.start],['vaneMeasure',...V.vane],['vaneWeight',...V.weight],['vaneCounterweight',...V.deposit],
  ]);
  for(const [x,y] of [V.start,V.vane,V.weight,V.deposit])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  for(const f of V.north.treads)for(let x=13;x<=16;x++)expect(map.get(x,f)).toBe(T.ONEWAY);
  for(const [l,r,f] of V.recovery)for(let x=l;x<=r;x++)expect(map.get(x,f)).toBe(T.ONEWAY);
  expect([map.get(28,23),map.get(28,25),map.get(28,26)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  const old=makeShepherdVane(true);
  for(let y=0;y<26;y++)for(let x=0;x<60;x++){
    const isEntry=y>=22&&x>=42&&x<=45;
    const entry=y===22||y===25?'=':'.';
    expect(room.rows[y]?.[x],x+','+y).toBe(isEntry?entry:old.rows[y]?.[x]);
  }
  for(const f of V.service.eastTreads)for(let x=42;x<=45;x++)expect(map.get(x,f)).toBe(T.ONEWAY);
  for(const f of V.service.westTreads)for(let x=13;x<=16;x++)expect(map.get(x,f)).toBe(T.ONEWAY);
  for(let x=13;x<=16;x++)expect(map.get(x,100)).toBe(T.EMPTY);
  const rm=parseRoom(ribs).map;
  for(let x=133;x<=136;x++)expect([rm.get(x,11),rm.get(x,14),rm.get(x,16)]).toEqual([T.ONEWAY,T.ONEWAY,T.EMPTY]);
  expect([rm.get(132,11),rm.get(137,11)]).toEqual([T.SOLID,T.SOLID]);
});

test('old Vane catch stays solid while deliberate far-bank plank leads through both real service shafts',()=>{
  const s=onlySwim(),j=fromRibs(s);
  enterVane(j);reachMeasure(j);
  align(j,21.5);walk(j,26.15);
  j.until(()=>j.p.player.onGround&&j.x()>=29.7&&foot(j)===22,50,'right','jump');
  align(j,46.5);floor(j,22);
  align(j,43.5);floor(j,22);
  for(const f of [...V.service.eastTreads.slice(1),V.service.turn])drop(j,f);
  align(j,14.5);floor(j,V.service.turn);
  for(const f of V.service.westTreads.slice(1))drop(j,f);
  floor(j,99);
  for(const f of [...V.service.westTreads.slice(0,-1)].reverse())jump(j,14.5,f);
  align(j,43.5);floor(j,V.service.turn);
  for(const f of [...V.service.eastTreads].reverse())jump(j,43.5,f);
  align(j,30.15);j.tick(15);floor(j,23);drop(j,26);
  jump(j,27.5,23);jump(j,24.5,20);
  returnRibs(j);
  expect([j.p.hp,s.coins,s.collected,s.deaths,s.abilities]).toEqual([5,0,[],0,['swim']]);
},90000);
