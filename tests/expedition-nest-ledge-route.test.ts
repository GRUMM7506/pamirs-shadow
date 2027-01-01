import './helpers/quiet-passages';
import {T} from '../src/engine/tilemap';
import {VANE_LAYOUT as V} from '../src/world/vane-route';
import {MovingPlatform} from '../src/game/entities/mech';
import {makeNestLedge} from '../src/world/expedition-nest-ledge';
import {LOW_LAYOUT as L,LOW_ROOM as ROOM,LOW_BRAKE_GATE,LOW_VANE_GATE,LOW_EAGLE_GATE,isAuthoredLow} from '../src/world/low-route';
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

function drop(j:Walker,f:number,n=90){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,n);
}
function dropThrough(j:Walker,room:string){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id===room,90);j.tick(10);
}
function floor(j:Walker,f:number){
  expect([foot(j),j.p.hp,j.p.player.onGround],j.status()).toEqual([f,5,true]);
}
function ride(j:Walker,layout:{x:number}){
  const p=j.p.ents.find((e):e is MovingPlatform=>e instanceof MovingPlatform&&e.ox/TILE===layout.x);
  expect(p).toBeDefined();return p!;
}

function boardFromCatch(j:Walker,c:MovingPlatform,low:number,f:number){
  const riders=()=>j.p.player.onGround&&foot(j)===c.y/TILE;
  if(riders())return;
  j.until(()=>riders()||j.p.player.onGround&&foot(j)===f&&c.y/TILE>low-1,710);
  if(!riders()){
    j.tick(29,'jump');j.until(riders,80);
  }
}
const routeSave=()=>{
  const s=newSave();s.flags.v_upper_lantern=1;s.abilities=['swim'];return s;
};

function enterFromBrake(j:Walker){
  floor(j,28);align(j,44.5);floor(j,28);drop(j,65,250);
  dropThrough(j,ROOM);floor(j,3);
}
function reachTop(j:Walker){
  for(const f of [6,9,11])drop(j,f);
}
function lowRide(j:Walker,c:MovingPlatform,base:number,safe:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&[base,safe].includes(foot(j)),660);
  expect([j.p.hp,foot(j)===safe||c.y/TILE===foot(j)],j.status()).toEqual([5,true]);
}
function downBothCages(j:Walker){
  align(j,40.75);floor(j,11);
  lowRide(j,ride(j,L.upper),61,62);
  align(j,47.7);floor(j,62);
  lowRide(j,ride(j,L.lower),112,113);
  align(j,32.5);floor(j,114);
}
function fromEagle(j:Walker){
  j.until(()=>j.p.def.id===ROOM,60,'jump');j.tick(14);floor(j,133);
  for(const f of [130,127,124,121,118,115])jump(j,14.5,f);
  jump(j,18.4,114);align(j,25.1);floor(j,114);
}
function upBothCages(j:Walker){
  align(j,44.2);floor(j,114);
  // The jump can catch the ascending cage directly before a static step.
  j.until(()=>j.x()>=47.6,55,'right','jump');j.tick(10);
  const low=ride(j,L.lower);boardFromCatch(j,low,112,113);
  j.until(()=>low.y===65*TILE&&foot(j)===65,670);
  jump(j,48.4,62);align(j,40.8);floor(j,62);
  const high=ride(j,L.upper);boardFromCatch(j,high,61,62);
  j.until(()=>high.y===14*TILE&&foot(j)===14,670);
  jump(j,40.7,11);floor(j,11);
}
function leaveToBrake(j:Walker){
  align(j,14.5);for(const f of [9,6,3])jump(j,14.5,f);
  j.until(()=>j.p.def.id==='v_brake',60,'jump');j.tick(12);floor(j,65);
  align(j,47.55);floor(j,65);
  const c=ride(j,L.brakeCabin);boardFromCatch(j,c,64,65);
  j.until(()=>c.y===31*TILE&&foot(j)===31,610);
  j.until(()=>j.x()<=47.04,30,'left');
  j.until(()=>j.p.player.onGround&&foot(j)===28,50,'left','jump');
  align(j,41.0);floor(j,28);
}

test('actual Brake descent reaches Eagle across both capacious catches without lighting the new lantern',()=>{
  const s=routeSave(),j=fixture(s,'v_brake',37.5,27.375,false);j.tick(12);
  enterFromBrake(j);reachTop(j);downBothCages(j);
  align(j,21.4);floor(j,114);drop(j,125);
  jump(j,17.3,124);align(j,14.5);floor(j,124);
  for(const f of [127,130,133])drop(j,f);
  dropThrough(j,'v_eagle');floor(j,3);
  expect([j.p.hp,s.coins,s.abilities,s.deaths,s.collected]).toEqual([5,0,['swim'],0,[]]);
},150000);

test('standing on the old Eagle-side roof step permits a real long ascent to the original Brake machine',()=>{
  const s=routeSave(),j=fixture(s,'v_eagle',14.5,5.375,false);j.tick(12);
  floor(j,6);jump(j,14.5,3);fromEagle(j);
  upBothCages(j);leaveToBrake(j);
  expect([j.p.hp,s.coins,s.abilities,s.deaths,s.collected]).toEqual([5,0,['swim'],0,[]]);
},160000);

test('the lower Vane shaft opens to the second Low roof and returns to the authentic f22 puzzle bay',()=>{
  const s=routeSave(),j=fixture(s,'v_vane',36.5,21.375,false);j.tick(12);
  align(j,43.5);floor(j,22);
  for(const f of V.service.eastTreads.slice(1))drop(j,f);
  drop(j,79);align(j,14.5);floor(j,79);
  for(const f of V.service.westTreads.slice(1))drop(j,f);
  dropThrough(j,ROOM);floor(j,3);
  reachTop(j);align(j,44.5);
  for(const f of [9,6,3])jump(j,44.5,f);
  j.until(()=>j.p.def.id==='v_vane',60,'jump');j.tick(12);floor(j,97);
  for(const f of V.service.westTreads.slice(0,-2).reverse())jump(j,14.5,f);
  align(j,43.5);floor(j,79);
  for(const f of [...V.service.eastTreads].reverse())jump(j,43.5,f);
  align(j,36.5);floor(j,22);
  expect([s.abilities,s.deaths,s.coins,s.collected]).toEqual([['swim'],0,0,[]]);
},180000);

test('either missing canyon proof blocks the real Brake hatch, with enough dry room to jump back',()=>{
  for(const proof of ['swim','v_upper_lantern'] as const){
    const s=routeSave();
    if(proof==='swim')s.abilities=[];else delete s.flags.v_upper_lantern;
    const j=fixture(s,'v_brake',37.5,27.375,false);j.tick(12);
    align(j,44.5);floor(j,28);drop(j,65,250);drop(j,67);
    expect(j.p.def.id,j.status()).toBe('v_brake');
    const b=j.p.player.body;
    expect(j.p.map.solidRect(b.x,b.y,b.w,b.h),j.status()).toBe(false);
    jump(j,44.5,65);floor(j,65);
  }
},85000);

test('all registered mouths have one exact gate; both swept body envelopes and the off-axis lantern are fully supported',()=>{
  const room=makeNestLedge(true,true,true);expect(isAuthoredLow(room)).toBe(true);
  const {map,ents}=parseRoom(room),closed=parseRoom(makeNestLedge()).map;
  const open=(x:number,y:number)=>y===0&&(x>=13&&x<=16||x>=43&&x<=46)||y===135&&x>=13&&x<=16;
  for(const b of boundaries(room))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(open(x,y)?T.EMPTY:T.SOLID);
    expect(closed.get(x,y)).toBe(T.SOLID);
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([
    [13,0,4,1,LOW_BRAKE_GATE],[43,0,4,1,LOW_VANE_GATE],[13,135,4,1,LOW_EAGLE_GATE],
  ]);
  const actors=ents.filter(e=>e.type==='platform');
  expect(actors).toEqual([{type:'platform',...L.upper,suspended:true},{type:'platform',...L.lower,suspended:true}]);
  for(const [car,catchFloor] of [[L.upper,L.upperCatch],[L.lower,L.lowerCatch]] as const)
    for(let x=car.x;x<car.x+car.w;x++){
      for(let y=car.y+car.dy-2;y<=car.y;y++)expect(map.get(x,y),x+','+y).toBe(T.EMPTY);
      expect(map.get(x,catchFloor),x+','+catchFloor).toBe(T.SOLID);
    }
  for(const [x,y] of [L.start,L.lantern])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  for(let y=L.tether.top;y<=L.tether.bottom;y++)expect(map.get(24,y)).toBe(T.SOLID);
  expect([...map.data].some(t=>t===T.WATER||t===T.SPIKE||t===T.LAVA||t===T.BREAK||t===T.FAKE)).toBe(false);
  expect(getRoom('v_eagle')!.name).toBe('Гнездо');
});
