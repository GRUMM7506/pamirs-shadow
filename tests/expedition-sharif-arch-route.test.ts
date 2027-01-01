import './helpers/quiet-passages';
import {T} from '../src/engine/tilemap';
import {MovingPlatform} from '../src/game/entities/mech';
import {SavePoint} from '../src/game/entities/items';
import {makeSharifArch} from '../src/world/expedition-sharif-arch';
import {SILL_ARCH_GATE,SILL_LAYOUT,SILL_ROOM} from '../src/world/sill-route';
import {SHARIF_SHOP_LAYOUT as S} from '../src/world/sharif-shop-route';
import {makeResonanceLift} from '../src/world/expedition-resonance-lift';
import {boundaries,parseRoom} from '../src/world/room';
import {RESONANCE_LIFT_LAYOUT as R,RESONANCE_LIFT_ROOM as LIFT} from '../src/world/resonance-lift-route';
import {SHARIF_ARCH_LAYOUT as A,SHARIF_ARCH_ROOM as ARCH,isAuthoredSharifArch} from '../src/world/sharif-arch-route';
import {getRoom} from '../src/world/world';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {newSave,serialize} from '../src/game/save';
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
function fixture(save=newSave(),room='t_poplars',px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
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
  return {p,tick,x,until,recorded,status};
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
function jump(j:Walker,to:number,floor:number,doubleAt=0){
  j.tick(2);
  const close=()=>Math.abs(j.x()-to)<.2;
  for(let i=0;i<55;i++){
    if(i>0&&j.p.player.onGround&&foot(j)===floor&&close()){j.tick(5);return;}
    const steer=close()?[]:j.x()<to?['right' as const]:['left' as const];
    const keys:Action[]=[...steer];
    if(doubleAt ? i<doubleAt-1 || (i>=doubleAt&&i<doubleAt+17) : i<24)keys.push('jump');
    j.tick(1,...keys);
  }
  expect([foot(j),Math.round(j.x())],j.status()).toEqual([floor,Math.round(to)]);
}

function enter(j:Walker){
  j.until(()=>j.p.def.id===ARCH,470,'right');j.tick(8);
  expect([foot(j),j.p.player.onGround,j.p.hp],j.status()).toEqual([11,true,5]);
}
function leave(j:Walker){
  j.until(()=>j.p.def.id===LIFT,330,'left');j.tick(8);
  expect([foot(j),j.p.player.onGround,j.p.hp],j.status()).toEqual([62,true,5]);
}
function lift(j:Walker):MovingPlatform{
  const cabin=j.p.ents.find((e):e is MovingPlatform=>e instanceof MovingPlatform);
  expect(cabin).toBeDefined();
  return cabin!;
}

test('actual Mirror entry, two real lift rides, dry Arch boards/terraces and the whole return need no ability',()=>{
  const s=newSave(),j=fixture(s,'k_trail_mirror',32.5,10.375,false);j.tick(12);
  j.until(()=>j.p.def.id===LIFT,300,'left');j.tick(8);
  const cabin=lift(j);
  align(j,51.5);j.until(()=>cabin.y===28*TILE,670);
  j.until(()=>j.x()<50.5,45,'left');j.tick(8);
  j.until(()=>cabin.y===62*TILE&&foot(j)===62,650);
  j.until(()=>j.x()>52.5,55,'right');j.tick(10);
  enter(j);
  align(j,14.5);expect(foot(j),j.status()).toBe(11);
  align(j,22.5);expect(foot(j),j.status()).toBe(13);
  align(j,31.5);expect(foot(j),j.status()).toBe(15);
  const sp=j.p.ents.filter((e):e is SavePoint=>e instanceof SavePoint);
  expect(sp.map(e=>[e.saveId,e.cx/TILE,(e.y+e.h)/TILE])).toEqual([[ARCH,31.5,15]]);
  j.tick(85,'right');
  expect([j.x(),foot(j)],j.status()).toEqual([37.6875,15]);
  align(j,26.5);jump(j,22.5,13);
  align(j,21.25);jump(j,18.6,11);
  leave(j);
  align(j,51.5);const beside=lift(j);
  j.until(()=>beside.y===62*TILE,650);
  j.until(()=>j.x()<50.5,45,'left');j.tick(8);
  j.until(()=>beside.y===28*TILE&&foot(j)===28,650);
  j.until(()=>j.x()>52.5,55,'right');j.tick(10);
  j.until(()=>j.p.def.id==='k_trail_mirror',340,'right');j.tick(8);
  expect([foot(j),j.p.hp,s.deaths,s.coins,s.abilities,s.collected],j.status()).toEqual([11,5,0,0,[],[]]);
},25000);

test('only deliberate Down+Jump can reach the guarded board catch, and ordinary jump returns',()=>{
  const s=newSave(),j=fixture(s,LIFT,75.5,61.375,false);j.tick(12);
  enter(j);align(j,14.5);
  expect(foot(j),j.status()).toBe(11);
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===14,50);
  jump(j,14.5,11);
  expect([foot(j),j.p.hp,s.coins,s.collected,s.flags.fj_sharif_open],j.status()).toEqual([11,5,0,[],undefined]);
  leave(j);
},18000);

test('an old repair does not turn the lower Arch path into a shortcut to Sill',()=>{
  const s=newSave();s.abilities=['double','dash','wall','light','pogo','swim','hook'];
  s.flags={fj_sharif_open:1,fj_sharif_fixed:1,fj_watermark:3};
  const j=fixture(s,LIFT,82.5,61.375,false);j.tick(12);
  enter(j);j.tick(400,'right');
  expect([j.p.def.id,j.x(),foot(j),j.p.hp],j.status()).toEqual([ARCH,37.6875,15,5]);
  const [x,t,b]=SILL_LAYOUT.arch.arch;
  expect(j.p.def.ents?.filter(e=>e.x===x&&e.y===t)).toEqual([{type:'gate',x,y:t,w:1,h:b-t+1,flag:SILL_ARCH_GATE,style:'shutter'}]);
  expect(getRoom(SILL_ROOM)).toBeDefined();
  expect(s.flags).toMatchObject({fj_sharif_open:1,fj_sharif_fixed:1,fj_watermark:3});
},20000);

test('exact atlas shape: only the physically founded reciprocal door is empty and all native placements are supported',()=>{
  const room=getRoom(ARCH)!,liftRoom=getRoom(LIFT)!,closed=parseRoom(makeResonanceLift(true)).map;
  const {map,ents}=parseRoom(room),L=parseRoom(liftRoom).map;
  expect(isAuthoredSharifArch(room)).toBe(true);
  expect([room.x,room.y,room.footprint]).toEqual([-28,17,['11111','10001','00000']]);
  for(const b of boundaries(room))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe([[0,6,10],S.west.arch,S.east.arch,SILL_LAYOUT.arch.arch].some(([a,t,z])=>x===a&&y>=t&&y<=z)?T.EMPTY:T.SOLID);
  }
  for(let y=57;y<=61;y++){
    expect([L.get(R.arch[0],y),closed.get(R.arch[0],y)]).toEqual([T.EMPTY,T.SOLID]);
    for(let x=74;x<89;x++)expect(L.get(x,y)).toBe(T.EMPTY);
  }
  for(let x=51;x<=89;x++)expect(L.get(x,62)).toBe(T.SOLID);
  for(let x=0;x<=10;x++)expect(map.get(x,11)).toBe(T.SOLID);
  for(let x=11;x<18;x++)
    expect([map.get(x,10),map.get(x,11),map.get(x,12),map.get(x,13),map.get(x,14)])
      .toEqual([T.EMPTY,T.ONEWAY,T.EMPTY,T.EMPTY,T.SOLID]);
  expect(map.get(18,11)).toBe(T.SOLID);
  const quiet=ents.filter(e=>e.type!=='gate');
  expect(quiet.map(e=>[e.type,e.x,e.y])).toEqual([['start',31,14],['save',31,14],['sign',34,14]]);
  const previous=parseRoom(makeSharifArch(true)).map;
  for(const [x,t,b] of [S.west.arch,S.east.arch,...A.future])for(let y=t;y<=b;y++)expect(previous.get(x,y)).toBe(T.SOLID);
  for(const e of quiet)expect([map.get(e.x,e.y-1),map.get(e.x,e.y),map.get(e.x,e.y+1)])
    .toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(map.get(30,15)).toBe(T.SOLID);
});
