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





import {ASHT_ORCHARD_LAYOUT as A,ASHT_ORCHARD_PURSES} from '../src/world/asht-orchard-route';
import {T} from '../src/engine/tilemap';

function climbToSpur(j:Walker){
  align(j,49.5);jump(j,45.5,25);jump(j,43.5,22);
  align(j,45.5);jump(j,47.5,19);
  jump(j,44.5,16);jump(j,45.5,13);
}
function orchard(j:Walker){
  for(const f of [10,7,4,2])jump(j,44.5,f);
  j.tick(2);
  j.until(()=>j.p.def.id==='a_orchard',55,'jump');j.tick(12);
}
function fallTo(j:Walker,f:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,75);
}

test('ordinary separate spur reaches the lower orchard and the same Pasture fork without abilities',()=>{
  const s=newSave(),j=fixture(s,'a_pasture',51.5,27.375,false);j.tick(10);
  climbToSpur(j);orchard(j);
  expect([foot(j),j.p.hp,s.abilities,s.collected],j.status()).toEqual([49,5,[],[]]);
  jump(j,18.5,46);align(j,21.5);jump(j,24.5,43);
  align(j,30.5);
  expect([foot(j),j.p.hp,s.flags['lamb:orchard']],j.status()).toEqual([43,5,undefined]);
  align(j,22.5);fallTo(j,46);
  align(j,15.5);fallTo(j,49);
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id==='a_pasture',65);j.tick(10);
  expect([foot(j),j.p.hp,s.abilities,s.collected],j.status()).toEqual([2,5,[],[]]);
  align(j,44.5);
  for(const f of [4,7,10,13])fallTo(j,f);
  jump(j,40.5,11);
  j.until(()=>j.p.def.id==='a_camp',510,'left');j.tick(6);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
},60000);

test('only the precise bottom and Fold mouths open; both real Crown faces remain physically sealed',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const room=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
  const o=room('a_orchard'),p=parseRoom(room('a_pasture')).map,c=parseRoom(room('l_crown')).map,fold=parseRoom(room('a_fold')).map;
  expect([o.x,o.y,o.footprint,o.secret]).toEqual([-22,-14,['111','010','110'],true]);
  const {map,ents}=parseRoom(o);
  for(const b of boundaries(o))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe((y===50&&x>=13&&x<=16||x===0&&y>=6&&y<=10)?T.EMPTY:T.SOLID);
    if(y===50&&x>=13&&x<=16)expect(p.get(x+30,0)).toBe(T.EMPTY);
    if(x===0&&y>=6&&y<=10)expect(fold.get(119,y)).toBe(T.EMPTY);
  }
  for(let y=57;y<=61;y++)expect(c.get(0,y)).toBe(T.SOLID);
  expect(ents.filter(e=>e.type==='lamb').map(e=>[e.x,e.y,e.id])).toEqual([[...A.lamb,'orchard']]);
  expect(ents.filter(e=>e.type==='coins').map(e=>[e.x,e.y,e.key])).toEqual(ASHT_ORCHARD_PURSES.map(e=>[e.x,e.y,e.key]));
  expect(ents.some(e=>e.type==='gate'||e.type==='save'||e.type==='secret'||e.type==='whisper')).toBe(false);
});

test('the upper fold is optional: actual Ram warning and charge pass below a rooted refuge',async()=>{
  const {Ram}=await import('../src/game/entities/flock');
  const s=newSave();s.flags['lamb:orchard']=1;
  const j=fixture(s,'a_orchard',39.5,42.375,false);j.tick(10);
  const r=j.p.ents.find((e):e is InstanceType<typeof Ram>=>e instanceof Ram)!;
  expect(r.state).toBe(0);
  for(const [x,f] of [[42.5,40],[45.5,37],[43.5,34],[45.5,31],[43.5,28],[45.5,25],[43.5,22],[45.5,19]] as const)jump(j,x,f);
  align(j,42.5);jump(j,42.5,16);jump(j,46.5,14);
  expect([foot(j),r.state,j.p.hp],j.status()).toEqual([14,0,5]);
  j.until(()=>r.state===1,95,'right');
  expect(r.windup).toBe(34);
  align(j,52.5);jump(j,57.5,11);
  const cueX=r.cx;
  j.until(()=>r.state===2||r.state===3||r.state===4,60);
  j.tick(12);
  expect(r.cx).toBeLessThan(cueX);
  expect([foot(j),j.p.hp,s.coins,s.abilities],j.status()).toEqual([11,5,0,[]]);
},15000);

test('the lower and upper purse envelopes have independent dry ground and physical approaches',()=>{
  const s=newSave();s.collected=ASHT_ORCHARD_PURSES.map(e=>e.key);s.flags['lamb:orchard']=1;
  const j=fixture(s,'a_pasture',51.5,27.375,false);j.tick(10);climbToSpur(j);orchard(j);
  jump(j,11.5,48);
  expect(j.p.map.get(Math.floor(j.x()),47),j.status()).toBe(T.FAKE);
  jump(j,15.5,49);jump(j,18.5,46);align(j,21.5);jump(j,24.5,43);
  align(j,39.5);
  for(const [x,f] of [[42.5,40],[45.5,37],[43.5,34],[45.5,31],[43.5,28],[45.5,25],[43.5,22],[45.5,19]] as const)jump(j,x,f);
  align(j,42.5);jump(j,42.5,16);align(j,38.5);jump(j,35.5,14);
  align(j,20.5);jump(j,17.5,13);align(j,12.5);
  expect(j.p.map.get(Math.floor(j.x()),12),j.status()).toBe(T.FAKE);
  align(j,17.5);align(j,21.5);
  expect(j.p.def.id).toBe('a_orchard');
  expect(s.visited).not.toContain('a_fold');
  expect([foot(j),j.p.hp,s.coins,s.collected],j.status()).toEqual([14,5,0,ASHT_ORCHARD_PURSES.map(e=>e.key)]);
},20000);
