import {T} from '../src/engine/tilemap';
import {makeSpy} from '../src/world/expedition-spy';
import {makeBeachOverlook,BEACH_OVERLOOK_ROOM as BEACH} from '../src/world/expedition-beach-overlook';
import {UPPER_PIER_NET as NET} from '../src/world/expedition-upper-pier';
import {SPY_LAYOUT as S,SPY_ROOM,isAuthoredSpy} from '../src/world/spy-route';
import {previewOpenings} from '../src/world/preview-passages';
import {boundaries,parseRoom} from '../src/world/room';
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
function fixture(save=newSave(),room='l_beach',px=6.5,py=10.375,checkpoint=true){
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






function drop(j:Walker,f:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,75);
}
function enter(j:Walker){
  j.until(()=>j.p.def.id===SPY_ROOM,125,'left');j.tick(10);
  expect([foot(j),j.p.hp,j.p.player.onGround],j.status()).toEqual([11,5,true]);
}
function leave(j:Walker){
  j.until(()=>j.p.def.id===BEACH,140,'right');j.tick(8);
  expect([foot(j),j.p.hp,j.p.player.onGround],j.status()).toEqual([79,5,true]);
}

test('old live Beach braces, dry catch, grounded lens and reciprocal dock are all playable without a movement kit',()=>{
  const s=newSave();s.flags[NET]=1;
  const j=fixture(s,BEACH,158.25,58.375,false);j.tick(10);
  expect(foot(j),j.status()).toBe(59);
  drop(j,65);align(j,164.1);drop(j,70);drop(j,75);
  enter(j);
  align(j,43.4);expect(foot(j),j.status()).toBe(13);
  jump(j,39.6,12);
  drop(j,15);
  jump(j,38.5,12);
  align(j,17.5);
  expect([foot(j),j.p.hp],j.status()).toEqual([13,5]);
  align(j,28.4);jump(j,31.5,12);align(j,46.8);
  expect(foot(j),j.status()).toBe(13);
  jump(j,50.2,11);
  leave(j);
  align(j,155.1);jump(j,155.5,77);jump(j,158.7,75);
  expect([foot(j),j.p.hp,s.deaths,s.coins,s.abilities,s.collected],j.status()).toEqual([75,5,0,0,[],[]]);
},65000);

test('without the positive old net both native shutters block even with the full kit',()=>{
  const s=newSave();s.flags[NET]=-1;s.abilities=['double','dash','wall','swim','light','pogo','hook'];
  const a=fixture(s,BEACH,159.25,74.375,false);a.tick(10);
  a.tick(140,'left');a.tick(10);
  expect([a.p.def.id,a.x(),a.p.hp,s.flags[NET]],a.status()).toEqual([BEACH,151.3125,5,-1]);
  const b=fixture(s,SPY_ROOM,53.5,10.375,false);b.tick(10);
  b.tick(120,'right');b.tick(10);
  expect([b.p.def.id,b.x(),b.p.hp,s.flags[NET]],b.status()).toEqual([SPY_ROOM,58.6875,5,-1]);
  expect(s.deaths).toBe(0);
},40000);

test('the only new contour and gates match the two exact claimed faces, with the old Beach pocket intact',()=>{
  const spy=getRoom(SPY_ROOM)!,beach=getRoom(BEACH)!;
  expect(isAuthoredSpy(spy)).toBe(true);
  expect([spy.x,spy.y,spy.footprint]).toEqual([-9,-14,['11']]);
  // Isolate the original Spy apron delta while retaining the later independent Horn roof route.
  const {map,ents}=parseRoom(spy),b=parseRoom(beach),old=makeBeachOverlook(true,true,true,false,true);
  const sealed=parseRoom(makeSpy()).map;
  for(const edge of boundaries(spy))for(let i=0;i<edge.length;i++){
    const x=edge.x+(edge.dx?0:i),y=edge.y+(edge.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(x===59&&y>=6&&y<=10?T.EMPTY:T.SOLID);
    expect(sealed.get(x,y)).toBe(T.SOLID);
  }
  let changed=0;
  for(let y=0;y<beach.rows.length;y++)for(let x=0;x<beach.rows[y]!.length;x++){
    if(beach.rows[y]![x]===old.rows[y]![x])continue;
    expect(x).toBeGreaterThanOrEqual(150);expect(x).toBeLessThanOrEqual(156);
    expect(y).toBeGreaterThanOrEqual(71);expect(y).toBeLessThanOrEqual(78);
    expect(old.rows[y]![x]).toBe('#');changed++;
  }
  expect(changed).toBe(47);
  expect(ents).toEqual([
    {type:'start',x:54,y:10},{type:'spyLens',x:17,y:12},{type:'gate',x:59,y:6,w:1,h:5,flag:NET,style:'shutter'},
  ]);
  expect(b.ents.filter(e=>e.x===150&&e.type==='gate')).toEqual([{type:'gate',x:150,y:74,w:1,h:5,flag:NET,style:'shutter'}]);
  for(const [x,y] of [S.start,S.lens])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  for(let x=36;x<=40;x++)expect([map.get(x,12),map.get(x,15)]).toEqual([T.ONEWAY,T.SOLID]);
  expect([map.get(35,12),map.get(41,12)]).toEqual([T.SOLID,T.SOLID]);
  for(const views of [previewOpenings(beach,spy,4,4),previewOpenings(spy,beach,2,0)]){
    expect(views).toHaveLength(4);expect(views.every(v=>!v.verticalTravel&&v.gates.join()===NET)).toBe(true);
  }
});
