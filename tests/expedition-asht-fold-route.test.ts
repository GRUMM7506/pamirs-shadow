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





import {ASHT_FOLD_LAYOUT as A,ASHT_FOLD_HEART} from '../src/world/asht-fold-route';
import {ASHT_ORCHARD_PURSES} from '../src/world/asht-orchard-route';
import {T} from '../src/engine/tilemap';
import {Khurshed} from '../src/game/entities/bosses3';

function enter(j:Walker){
  align(j,20.5);jump(j,17.5,13);jump(j,16.5,10);
  jump(j,13.5,8);
  j.until(()=>j.p.def.id==='a_fold',220,'left');j.tick(6);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}
function drop(j:Walker,f:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,75);
}
function retreat(j:Walker){
  align(j,95.5);jump(j,97.5,13);jump(j,101.5,11);
  j.until(()=>j.p.def.id==='a_orchard',220,'right');j.tick(8);
  expect(foot(j),j.status()).toBe(11);
  align(j,6.5);jump(j,10.5,8);walk(j,16.5);j.tick(12);
  expect(foot(j),j.status()).toBe(10);
  drop(j,13);align(j,21.5);
  expect([foot(j),j.p.hp,j.p.save.abilities,j.p.save.collected.includes(ASHT_ORCHARD_PURSES[1].key)],j.status()).toEqual([14,5,[],false]);
}
test('actual Orchard apron passes over the old cache, reaches quiet Fold and returns before the challenge',()=>{
  const s=newSave(),j=fixture(s,'a_orchard',23.5,13.375,false);j.tick(10);
  enter(j);
  const b=j.p.ents.find((e):e is Khurshed=>e instanceof Khurshed)!;
  expect(b.awake).toBe(false);
  align(j,97.5);expect(foot(j),j.status()).toBe(13);
  align(j,94.5);expect(foot(j),j.status()).toBe(15);
  j.tick(45);
  expect([j.p.lockedDoors,b.awake,j.p.hp,s.coins,s.abilities,s.collected]).toEqual([false,false,5,0,[],[]]);
  retreat(j);
},20000);

test('an old winner can leave the actual Fold nook without taking the old Orchard purse',()=>{
  const s=newSave();s.flags['boss:khurshed']=1;
  const j=fixture(s,'a_orchard',23.5,13.375,false);j.tick(10);
  enter(j);align(j,94.5);expect(foot(j)).toBe(15);
  retreat(j);
},20000);

test('post-win dry cache and separately accessible sheep ledge do not depend on jumping over a reward',()=>{
  const s=newSave();s.flags['boss:khurshed']=1;s.collected=[ASHT_FOLD_HEART];s.flags['lamb:fold']=1;
  const j=fixture(s,'a_orchard',23.5,13.375,false);j.tick(10);enter(j);
  align(j,78.5);align(j,16.5);expect(foot(j),j.status()).toBe(15);
  align(j,11.5);
  expect(j.p.map.get(Math.floor(j.x()),14),j.status()).toBe(T.FAKE);
  align(j,20.5);jump(j,24.5,12);
  expect([foot(j),j.p.hp,s.abilities,s.collected],j.status()).toEqual([12,5,[],[ASHT_FOLD_HEART]]);
  walk(j,32.5);j.tick(12);
  expect([foot(j),j.p.hp],j.status()).toEqual([15,5]);
},20000);

test('only the true Orchard seam opens; rooted native gate volume, receiving, tea and hidden reward placement',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const f=EXPEDITION.find(r=>r.id==='a_fold')!,o=parseRoom(EXPEDITION.find(r=>r.id==='a_orchard')!).map;
  const {map,ents}=parseRoom(f);
  expect([f.x,f.y,f.footprint,f.secret]).toEqual([-26,-14,['1111','0001'],true]);
  for(const b of boundaries(f))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(x===119&&y>=6&&y<=10?T.EMPTY:T.SOLID);
    if(x===119&&y>=6&&y<=10)expect(o.get(0,y)).toBe(T.EMPTY);
  }
  for(let x=13;x<=16;x++)expect(map.get(x,16)).toBe(T.SOLID);
  for(const [x,t,b] of [A.retreat,A.vaultGate]){
    expect([map.get(x,t-1),map.get(x,b+1)]).toEqual([T.SOLID,T.SOLID]);
    for(let y=t;y<=b;y++)expect(map.get(x,y)).toBe(T.EMPTY);
  }
  for(const [x,y] of [A.start,A.tea,A.boss])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect([map.get(A.lamb[0],A.lamb[1]),map.get(A.lamb[0],A.lamb[1]+1)]).toEqual([T.EMPTY,T.ONEWAY]);
  expect([map.get(A.heart[0],A.heart[1]-1),map.get(A.heart[0],A.heart[1]),map.get(A.heart[0],A.heart[1]+1)]).toEqual([T.FAKE,T.FAKE,T.SOLID]);
  expect(ents.filter(e=>e.type==='heart').map(e=>[e.key,e.concealed])).toEqual([[ASHT_FOLD_HEART,true]]);
  expect(ents.some(e=>e.type==='save'||e.type==='secret'||e.type==='whisper')).toBe(false);
});
