import './helpers/quiet-passages';
import {T} from '../src/engine/tilemap';
import {sillPairLinked} from '../src/story/expedition-sill-pairs';
import {SILL_ROOM} from '../src/world/sill-route';
import {SHARIF_SHOP_LAYOUT as S, SHARIF_SHOP_OPEN as OPEN, SHARIF_SHOP_ROOM as SHOP,isAuthoredSharifShop} from '../src/world/sharif-shop-route';
import {boundaries,parseRoom} from '../src/world/room';
import {RESONANCE_LIFT_ROOM as LIFT} from '../src/world/resonance-lift-route';
import {SHARIF_ARCH_ROOM as ARCH} from '../src/world/sharif-arch-route';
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


function arrive(j:Walker){
  j.until(()=>j.p.def.id===ARCH,100,'right');j.tick(8);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  align(j,35.5);
  expect(foot(j),j.status()).toBe(15);
}
function drop(j:Walker,f:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,75);
}
function westDown(j:Walker){
  for(const f of [18,21,24,26,28])drop(j,f);
}
function westUp(j:Walker){
  align(j,26.5);
  for(const f of [26,24,21,18,15])jump(j,26.5,f);
}
function eastDown(j:Walker){
  jump(j,41.5,10,13);
  align(j,61.5);expect(foot(j),j.status()).toBe(12);
  align(j,66.5);expect(foot(j),j.status()).toBe(15);
  jump(j,71.5,12);
  align(j,98.5);expect(foot(j),j.status()).toBe(14);
  jump(j,103.5,11);
  align(j,131.5);expect(foot(j),j.status()).toBe(16);
  for(const f of [19,22,25,28])drop(j,f);
}

test('without Double the tall first step and the virgin west shutter are blocked; the catch returns normally',()=>{
  const s=newSave(),j=fixture(s,LIFT,84.5,61.375,false);j.tick(12);arrive(j);
  j.tick(48,'right','jump');j.tick(10);
  expect([j.x(),foot(j)],j.status()).toEqual([37.6875,15]);
  align(j,26.5);westDown(j);
  j.tick(45,'right');j.tick(4);
  expect([j.p.def.id,foot(j),s.flags[OPEN]],j.status()).toEqual([ARCH,28,undefined]);
  expect(j.x()).toBe(28.6875);
  westUp(j);jump(j,22.5,13);align(j,21.25);jump(j,18.6,11);
  j.until(()=>j.p.def.id===LIFT,330,'left');j.tick(8);
  expect([foot(j),j.p.hp,s.deaths,s.abilities],j.status()).toEqual([62,5,0,[]]);
},23000);

test('actual Double and the long inset, then the lower post-visit return and reentry',()=>{
  const s=newSave();s.abilities=['double'];
  const j=fixture(s,LIFT,84.5,61.375,false);j.tick(12);arrive(j);
  eastDown(j);
  expect(s.flags[OPEN]).toBeUndefined();
  j.until(()=>j.p.def.id===SHOP,125,'left');j.tick(8);
  expect([foot(j),j.p.hp,s.flags[OPEN]],j.status()).toEqual([11,5,1]);
  align(j,43.5);expect(foot(j),j.status()).toBe(14);
  align(j,25.75);jump(j,21.5,11);
  j.until(()=>j.p.def.id===ARCH,240,'left');j.tick(8);
  expect([foot(j),j.p.hp],j.status()).toEqual([28,5]);
  // The shortcut needs no movement ability after genuine opening.
  s.abilities=[];
  j.until(()=>j.p.def.id===SHOP,125,'right');j.tick(8);
  expect([foot(j),j.p.hp,s.coins,s.collected],j.status()).toEqual([11,5,0,[]]);
  j.until(()=>j.p.def.id===ARCH,100,'left');j.tick(8);
  westUp(j);
  expect([foot(j),s.flags[OPEN],s.deaths],j.status()).toEqual([15,1,0]);
},26000);

test('exact paired seam geometry, two separate full gates, one grounded workshop and no Sill',()=>{
  const shop=getRoom(SHOP)!,arch=getRoom(ARCH)!;
  expect(isAuthoredSharifShop(shop)).toBe(true);
  expect([shop.x,shop.y,shop.footprint]).toEqual([-27,18,['111','000']]);
  const {map,ents}=parseRoom(shop),A=parseRoom(arch);
  for(const b of boundaries(shop))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe((x===0||x===89)&&y>=6&&y<=10?T.EMPTY:T.SOLID);
  }
  for(const [span,flag] of [[S.west,OPEN],[S.east,'ab:double']] as const){
    for(const [tiles,r] of [[span.arch,A],[span.shop,{map,ents}]] as const){
      const [x,t,b]=tiles;
      expect(r.ents.filter(e=>e.type==='gate'&&e.x===x&&e.y===t)).toEqual([{type:'gate',x,y:t,w:1,h:5,flag,style:'shutter'}]);
      for(let y=t;y<=b;y++)expect(r.map.get(x,y)).toBe(T.EMPTY);
      expect(r.map.get(x,b+1)).toBe(T.SOLID);
    }
  }
  expect(ents.filter(e=>e.type!=='gate')).toEqual([{type:'start',x:45,y:13},{type:'sharifWorkshop',x:43,y:13}]);
  for(const e of ents.filter(e=>e.type!=='gate'))
    expect([map.get(e.x,e.y-1),map.get(e.x,e.y),map.get(e.x,e.y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(sillPairLinked(getRoom(SILL_ROOM),arch,'arch')).toBe(true);
});
