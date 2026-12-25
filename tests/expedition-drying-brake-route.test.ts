import {Gate} from '../src/game/entities/mech';
import {LOW_BRAKE_GATE,LOW_LAYOUT,LOW_ROOM} from '../src/world/low-route';
import {nestLedgeLinked} from '../src/story/expedition-nest-ledge-checkpoint';
import {T} from '../src/engine/tilemap';
import {BRAKE_LAYOUT as B,BRAKE_ROOM as ROOM,BRAKE_CANYON_GATE,BRAKE_DRYING_GATE,isAuthoredBrake} from '../src/world/brake-route';
import {makeDryingBrake} from '../src/world/expedition-drying-brake';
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
function fixture(save=newSave(),room='v_brake',px=6.5,py=10.375,checkpoint=true){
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







function drop(j:Walker,f:number,n=100){
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.player.onGround&&foot(j)===f,n);
}
function floor(j:Walker,f:number){
  expect([foot(j),j.p.hp,j.p.player.onGround],j.status()).toEqual([f,5,true]);
}
function nearRibsHatch(j:Walker){
  floor(j,24);
  for(const f of [30,36,42]) drop(j,f);
  j.tick(2);j.tick(1,'down','jump','left');
  j.until(()=>j.x()<75.1,45,'left');j.tick(12);
  if(foot(j)===45){
    align(j,74.5);drop(j,48);
  }else{
    expect(foot(j),j.status()).toBe(48);align(j,74.5);
  }
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===ROOM,65);j.tick(10);floor(j,3);
}
function toMidBay(j:Walker){
  for(const f of [6,9])drop(j,f);
  align(j,44.5);floor(j,14);
  for(const f of [17,20,23,26,28])drop(j,f);
}
function toRibs(j:Walker){
  align(j,41.25);jump(j,44.5,26);
  for(const f of [23,20,17,14])jump(j,44.5,f);
  jump(j,40,11);align(j,29.6);jump(j,26.4,9);
  align(j,14.5);jump(j,14.5,6);jump(j,14.5,3);
  j.until(()=>j.p.def.id==='v_ribs',60,'jump');j.tick(55);floor(j,48);
  for(const [x,f] of [[74,45],[77,42],[74,39],[77,36],[74,33],[77,30],[75.5,27],[77,24]] as const)jump(j,x,f);
  floor(j,24);
}

test('genuine Ribs drop and ordinary unsupported-shortcut return are safe with Swim only',()=>{
  const s=newSave();s.flags.v_upper_lantern=1;s.abilities=['swim'];
  const j=fixture(s,'v_ribs',77.5,23.375,false);j.tick(10);
  nearRibsHatch(j);toMidBay(j);
  j.tick(140,'left');j.tick(10);
  expect([j.p.def.id,j.x(),foot(j),s.flags.mill_brake,s.flags.mill_clutch],j.status()).toEqual([ROOM,31.3125,28,undefined,undefined]);
  toRibs(j);
  expect([s.coins,s.collected,s.deaths,s.abilities],j.status()).toEqual([0,[],0,['swim']]);
},75000);

test('old Drying gate reaches the middle bank both ways without touching the optional gear',()=>{
  const s=newSave();s.flags.mill_brake=1;s.flags.mill_clutch=1;s.abilities=['double'];
  const j=fixture(s,'v_mill_drying',84.5,9.375,false);j.tick(10);
  j.until(()=>j.p.def.id===ROOM,110,'right');j.tick(10);floor(j,28);
  align(j,41.25);jump(j,44.5,26);
  for(const f of [23,20,17,14])jump(j,44.5,f);
  jump(j,40,11);align(j,36.5);
  // A voluntary drop before any repair still has a solid recovery bank.
  drop(j,28);
  j.until(()=>j.p.def.id==='v_mill_drying',105,'left');j.tick(10);floor(j,11);
  expect([s.flags.mill_brake,s.flags.mill_clutch,s.flags.v_dryer_shortcut,s.coins,s.deaths,s.collected],j.status()).toEqual([1,1,undefined,0,0,[]]);
},65000);

test('the installed three live mouths, old sealed variant and reciprocal Lower Ledge are exact',()=>{
  const room=getRoom(ROOM)!,ribs=getRoom('v_ribs')!,dry=getRoom('v_mill_drying')!;
  const {map,ents}=parseRoom(room),closed=parseRoom(makeDryingBrake()).map;
  expect(isAuthoredBrake(room)).toBe(true);
  for(const b of boundaries(room))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(y===0&&x>=13&&x<=16||x===30&&y>=23&&y<=27||y===67&&x>=43&&x<=46?T.EMPTY:T.SOLID);
    expect(closed.get(x,y)).toBe(T.SOLID);
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[13,0,4,1,BRAKE_CANYON_GATE],[30,23,1,5,BRAKE_DRYING_GATE],[43,67,4,1,LOW_BRAKE_GATE]]);
  expect(ents.filter(e=>e.type!=='gate').map(e=>[e.type,e.x,e.y])).toEqual([
    ['start',...B.start],['dryerBelt',...B.belt],['dryerGear',...B.gear],['dryerLadder',34,26],['platform',LOW_LAYOUT.brakeCabin.x,LOW_LAYOUT.brakeCabin.y],
  ]);
  for(const [x,y] of [B.start,B.belt])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(map.get(B.gear[0],B.gear[1])).toBe(T.EMPTY);
  expect(map.get(B.gear[0],22)).toBe(T.SOLID);
  for(let x=34;x<=38;x++)for(const f of B.ladder.treads)expect(map.get(x,f)).toBe(T.EMPTY);
  for(let x=43;x<=46;x++)for(const f of B.steps.treads)expect(map.get(x,f)).toBe(T.ONEWAY);
  const historical=makeDryingBrake(true,true);
  for(let y=29;y<=67;y++)expect(historical.rows[y]).toBe('#'.repeat(60));
  const low=getRoom(LOW_ROOM)!;expect(nestLedgeLinked(low,room,'brake')).toBe(true);
  expect(room.rows[65]!.slice(43,47)).toBe('====');
  expect(room.rows[66]!.slice(43,47)).toBe('....');
  expect(ents.find(e=>e.type==='platform')).toMatchObject({...LOW_LAYOUT.brakeCabin,suspended:true});
  for(const [id,x,y,gateX,gateY] of [[ROOM,44.5,64.375,43,67],[LOW_ROOM,14.5,2.375,13,0]] as const){
    for(const [lantern,swim,want] of [[0,false,false],[1,false,false],[0,true,false],[1,true,true]] as const){
      const s=newSave();s.flags.v_upper_lantern=lantern;s.abilities=swim?['swim']:[];
      const j=fixture(s,id,x,y,false);
      const door=j.p.ents.find(e=>e instanceof Gate&&e.x===gateX*TILE&&e.y===gateY*TILE) as Gate;
      expect(door).toBeDefined();expect(door.isOpen(j.p)).toBe(want);expect(door.solid.active).toBe(!want);
    }
  }
  expect(parseRoom(ribs).map.get(74,50)).toBe(T.EMPTY);
  expect([parseRoom(dry).map.get(89,10),parseRoom(dry).map.get(89,11)]).toEqual([T.EMPTY,T.SOLID]);
});
