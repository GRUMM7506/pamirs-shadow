import {T} from '../src/engine/tilemap';
import {FannSaltCage} from '../src/game/entities/fann-salt-lift';
import {makeOiler} from '../src/world/expedition-oiler';
import {makeFannSaltLift} from '../src/world/expedition-fann-salt-lift';
import {FANN_SALT_LIFT_BRAKE as BRAKE,FANN_SALT_LIFT_ROOM as LIFT,SALT_LIFT_LAYOUT as L} from '../src/world/fann-salt-lift';
import {OILER_LAYOUT as O,OILER_ROOM,OILER_MASK,isAuthoredOiler} from '../src/world/oiler-route';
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
function fixture(save=newSave(),room='k_lift',px=6.5,py=10.375,checkpoint=true){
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
function cage(j:Walker):FannSaltCage{
  const c=j.p.ents.find((e):e is FannSaltCage=>e instanceof FannSaltCage);
  expect(c).toBeDefined();return c!;
}
function comeDownFromLift(j:Walker){
  align(j,69.5);expect(foot(j),j.status()).toBe(41);
  align(j,64.5);expect(foot(j),j.status()).toBe(44);
  align(j,55.5);expect(foot(j),j.status()).toBe(47);
  align(j,44.5);expect(foot(j),j.status()).toBe(49);
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===OILER_ROOM,80);j.tick(8);
  expect([foot(j),j.p.hp],j.status()).toEqual([2,5]);
}
function returnToLift(j:Walker){
  j.until(()=>j.p.def.id===LIFT,55,'jump');j.tick(12);
  expect([foot(j),j.p.hp],j.status()).toEqual([49,5]);
}
function climbLift(j:Walker){
  align(j,48.25);jump(j,50.8,47);
  align(j,56.1);jump(j,59.7,44);
  align(j,65.0);jump(j,68.2,41);
  align(j,69.4);jump(j,72.3,38);
}

test('the real brake and two native cage rides reach Oiler; ordinary reverse calls the cage from the safe left bank',()=>{
  const s=newSave(),j=fixture(s,LIFT,96.5,158.375,false);j.tick(10);
  align(j,101.5);let c=cage(j);expect([foot(j),c.y/TILE,s.flags[BRAKE]],j.status()).toEqual([159,159,undefined]);
  j.until(()=>c.y===107*TILE&&foot(j)===107,350);
  align(j,113.1);expect(foot(j),j.status()).toBe(107);
  j.tick(7,'right','attack');j.tick(12);
  expect(s.flags[BRAKE],j.status()).toBe(1);
  align(j,101.5);
  j.until(()=>c.y===42*TILE&&foot(j)===42,420);
  align(j,94.5);expect(foot(j),j.status()).toBe(42);
  jump(j,89.5,40);align(j,84.0);jump(j,80.5,38);
  comeDownFromLift(j);
  for(const f of [5,8,11,14])drop(j,f);
  align(j,27.25);expect([foot(j),j.p.hp],j.status()).toEqual([16,5]);
  align(j,19.4);jump(j,16,14);align(j,14.5);
  for(const f of [11,8,5,2])jump(j,14.5,f);
  returnToLift(j);
  c=cage(j);expect(c.y/TILE).toBe(159);
  climbLift(j);align(j,94.9);
  expect([foot(j),j.p.player.onGround],j.status()).toEqual([42,true]);
  j.tick(1,'right','attack');j.tick(12);
  j.until(()=>c.y===42*TILE,370);
  align(j,101.5);
  expect([foot(j),c.y/TILE,s.flags[BRAKE],j.p.hp,s.deaths,s.coins,s.abilities,s.collected],j.status())
    .toEqual([42,42,1,5,0,0,[],[]]);
},28000);

test('the optional mouth has only the exact open tiles and preserves the old run, brake and floor',()=>{
  const linked=makeFannSaltLift(true,true),bare=makeFannSaltLift(true);
  const room=getRoom(OILER_ROOM)!;expect(isAuthoredOiler(room)).toBe(true);
  expect([room.x,room.y,room.footprint]).toEqual([-35,11,OILER_MASK]);
  const {map,ents}=parseRoom(room),a=parseRoom(linked).map,b=parseRoom(bare).map,closed=parseRoom(makeOiler()).map;
  for(const edge of boundaries(room))for(let i=0;i<edge.length;i++){
    const x=edge.x+(edge.dx?0:i),y=edge.y+(edge.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(y===0&&x>=13&&x<=16?T.EMPTY:T.SOLID);
    expect(closed.get(x,y)).toBe(T.SOLID);
  }
  for(let x=43;x<=46;x++)expect([a.get(x,49),a.get(x,50),b.get(x,50)]).toEqual([T.ONEWAY,T.EMPTY,T.SOLID]);
  for(const [l,r,f] of O.liftBanks)for(let x=l;x<=r;x++)
    expect([a.get(x,f-2),a.get(x,f-1),a.get(x,f)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  for(let y=35;y<=169;y++)for(let x=71;x<=119;x++)expect(a.get(x,y)).toBe(b.get(x,y));
  expect(a.get(...O.returnCall)).toBe(T.EMPTY);
  expect(a.get(O.returnCall[0],O.returnCall[1]+1)).toBe(T.ONEWAY);
  expect(a.get(O.bell[0],O.bell[1]+1)).toBe(T.SOLID);
  expect(linked.ents!.filter(e=>e.type==='gate')).toEqual(bare.ents!.filter(e=>e.type==='gate'));
  expect(linked.ents!.filter(e=>e.type==='fannSaltCage')).toEqual([{type:'fannSaltCage',x:L.rail[0],y:L.docks[0],w:L.rail[1]}]);
  expect(ents.map(e=>[e.type,e.x,e.y])).toEqual([['start',19,15],['fannOiler',27,15],['sign',24,15]]);
  for(const e of ents)expect([map.get(e.x,e.y-1),map.get(e.x,e.y),map.get(e.x,e.y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
});
