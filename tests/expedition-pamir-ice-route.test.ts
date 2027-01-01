import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {deserialize,newSave,serialize} from '../src/game/save';
import {Play} from '../src/game/play';
import {mask} from './helpers';
import {T} from '../src/engine/tilemap';
import {Wolf} from '../src/game/entities/enemies';
import {EXPEDITION} from '../src/world/expedition';
import {pamirIce,PAMIR_ICE_LAYOUT} from '../src/world/expedition-pamir-ice';
import {pamirRoad} from '../src/world/expedition-pamir-road';
import {pamirGlacier} from '../src/world/expedition-pamir-glacier';
import {boundaries,checkRoomShape,parseRoom} from '../src/world/room';
import {previewOpenings} from '../src/world/preview-passages';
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
function fixture(save=newSave(),room='p_ice',px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE,y=()=>p.player.cy/TILE;
  let minAir=600,wetFrames=0;
  const damage:Array<[number,number,number]>=[], hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,forced)=>{
    damage.push([x(),p.player.bottom/TILE,from/TILE]);
    hurt(n,from,forced);
  });
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp+' damage='+JSON.stringify(damage);
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();minAir=Math.min(minAir,p.player.air);if(p.player.inWater)wetFrames++;
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,y,until,recorded,status,minAir:()=>minAir,wetFrames:()=>wetFrames};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=400){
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


function drop(j:Walker,floor:number,frames=50) {
  j.tick(2);
  j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===floor,frames);
}



function road(abilities:('double'|'dash')[]=[]){
  const s=newSave();s.abilities=abilities;
  const j=fixture(s,'p_road',44.5,10.3125,false);
  j.tick(10);
  return j;
}
function enterIce(j:Walker){
  for(const floor of [8,5,2])jump(j,44.5,floor);
  j.tick(2);j.until(()=>j.p.def.id==='p_ice',38,'jump');j.tick(34);
  expect([foot(j),j.p.hp],j.status()).toEqual([48,5]);
}
function exitIce(j:Walker){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id==='p_road',55);j.tick(24);
  expect([foot(j),j.p.hp],j.status()).toEqual([2,5]);
}

test('ungated ordinary route no kit, walking and returning physically through the inset lower mouth',()=>{
  const j=road();enterIce(j);
  expect(j.p.save.abilities).toEqual([]);
  exitIce(j);
  for(const floor of [5,8,11])drop(j,floor);
  enterIce(j);exitIce(j);
});

function practice(j:Walker){
  align(j,17.4);
  jump(j,20.5,45);
  expect([foot(j),j.p.hp],j.status()).toEqual([45,5]);
}
test('early native braking stays on the actual ice; late braking falls to a safe shelf and retries',()=>{
  const j=road();enterIce(j);practice(j);
  j.until(()=>j.x()>=31,105,'right');
  const fast=j.p.player.body.vx;
  expect(j.p.map.get(Math.floor(j.x()),45)).toBe(T.ICE);
  j.until(()=>j.p.player.body.vx<=0,60,'left');
  expect([foot(j),j.p.hp],j.status()).toEqual([45,5]);
  expect(fast).toBeGreaterThan(2);
  expect(j.x()).toBeGreaterThan(33);
  expect(j.x()).toBeLessThan(36);
  const late=road();enterIce(late);practice(late);
  late.until(()=>late.x()>=35.45,145,'right');
  late.tick(45,'left');
  expect(late.p.hp,late.status()).toBe(5);
  expect([47,49],late.status()).toContain(foot(late));
  if(foot(late)===49)jump(late,38.55,47);
  else align(late,38.55);
  jump(late,41.3,45);
  expect(late.p.hp,late.status()).toBe(5);
});
function crossSchool(j:Walker){
  practice(j);
  j.until(()=>j.x()>=34.85,145,'right');
  jump(j,41.7,45);
}
function highRest(j:Walker){
  align(j,44.5);
  jump(j,45.6,42);
  align(j,62.15);
  jump(j,62.6,39);
  align(j,68.4);
  jump(j,69.5,36);
  jump(j,69.5,33);
  jump(j,73.15,30);
}
test('ice onward real ordinary grade crosses toward both wolves without forced damage',()=>{
  const j=road();enterIce(j);crossSchool(j);highRest(j);
  expect(j.p.ents.filter(e=>e instanceof Wolf)).toHaveLength(2);
  expect(j.p.hp,j.status()).toBe(5);
});
test('both stock wolves wind up and leap on separately reached shelves with fair warning and dry retreat',()=>{
  const j=road();enterIce(j);crossSchool(j);
  const [a,b]=j.p.ents.filter((e):e is Wolf=>e instanceof Wolf);
  const watch=(wolf:Wolf,x:number,retreat:number)=>{
    walk(j,x);
    j.until(()=>wolf.state===1,65);
    expect(wolf.windup).toBeGreaterThan(9);
    j.until(()=>j.x()<=retreat,35,'left');
    j.until(()=>wolf.state===2,28);
    j.tick(25);
    expect(j.p.hp,j.status()).toBe(5);
  };
  watch(a!,46.05,44.35);
  expect(b?.state).toBe(0);
  highRest(j);
  watch(b!,80.05,78.6);
  expect([foot(j),j.p.hp],j.status()).toEqual([30,5]);
});
test('allowed Dash fast approach to the same ordinary return has a safe Road landing and native reentry',()=>{
  const j=road(['dash']);enterIce(j);align(j,10.7);
  j.tick(11,'right','dash');
  expect(j.x(),j.status()).toBeGreaterThan(13.5);
  expect(j.x(),j.status()).toBeLessThan(15.8);
  j.tick(1,'down','jump');
  j.until(()=>j.p.def.id==='p_road',55);
  j.tick(24);
  expect([foot(j),j.p.hp],j.status()).toEqual([2,5]);
  for(const f of [5,8,11])drop(j,f);
  enterIce(j);
});


test('exact Ice shape connects Glacier while Wind stays physical stone with archived maximum kit',()=>{
  expect([pamirIce.x,pamirIce.y,pamirIce.footprint]).toEqual([7,0,['00000','00111','11100','00000']]);
  expect(checkRoomShape(pamirIce)).toEqual([]);
  const {map,ents}=parseRoom(pamirIce);
  for(const b of boundaries(pamirIce))for(let n=0;n<b.length;n++){
    const x=b.x+(b.dy?n:0),y=b.y+(b.dx?n:0);
    expect(map.get(x,y),x+','+y).toBe(y===50&&x>=13&&x<=16||y===17&&x>=133&&x<=136?T.EMPTY:T.SOLID);
  }
  for(const [from,to,x,y] of [[pamirRoad,pamirIce,1,-1],[pamirIce,pamirRoad,0,3]] as const){
    const open=previewOpenings(from,to,x,y);
    expect(open).toHaveLength(3);
    expect(open.every(x=>x.verticalTravel&&x.gates.length===0)).toBe(true);
  }
  const wind=EXPEDITION.find(r=>r.id==='p_wind')!;
  expect(previewOpenings(pamirIce,pamirGlacier,4,0).map(o=>o.gates)).toEqual([[],[],[]]);
  for(let y=57;y<=61;y++)expect(parseRoom(wind).map.get(0,y)).toBe(T.SOLID);
  const [l,r,f]=PAMIR_ICE_LAYOUT.ready;
  for(let x=l;x<=r;x++)expect(map.get(x,f)).toBe(T.ICE);
  expect(ents.filter(e=>['secret','coins','qitem','heart','lever','gate'].includes(e.type))).toEqual([]);
  const s=newSave();s.abilities=['dash','wall','double','light','swim','pogo','hook'];
  s.flags={p_ice:9,p_wind:9,p_glacier:9,'boss:leopard':1};
  const j=fixture(s,'p_ice',136.9,29.3125,false);j.tick(10);
  j.tick(11,'right','dash');j.tick(20,'right','jump');j.tick(1,'right');j.tick(20,'right','jump');j.tick(25);
  expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual(['p_ice',27,5]);
  expect(j.x()).toBeLessThan(139);
});
test('old Ice Continue keeps true Double or repairs the address without touching the inventory or progress',()=>{
  for(const [double,cross,destination,floor] of [[true,0,'p_ice',48],[false,1,'p_kishlak',8],[false,0,'v_camp',30]] as const){
    const s=newSave();s.room=s.saveId='p_ice';s.abilities=double?['double']:[];
    s.coins=187;s.flags={v_river_crossing:cross,'qi:let_alpinist':1,'ab:double':99,p_glacier:8};
    s.collected=['secret:p_road:1,13','coins:c_tower:18,13'];
    s.dropped={room:'c_tower',x:44,y:115,amount:9};
    const old={coins:s.coins,flags:s.flags,collected:s.collected,dropped:s.dropped,abilities:s.abilities};
    const j=fixture(deserialize(serialize(s)),'p_ice');j.tick(12);
    expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual([destination,floor,5]);
    expect(j.p.save).toMatchObject(old);
    if(!double)expect(deserialize(j.recorded.at(-1)!)).toMatchObject({...old,room:destination,saveId:destination});
    else{
      align(j,14.5);exitIce(j);
      expect(j.p.save.flags['qi:let_alpinist']).toBe(1);
    }
  }
});


test('the genuine samovar slot can reach Ice and return to Murghab owning only the existing Wings',()=>{
  const s=newSave();s.abilities=['double'];s.flags.v_river_crossing=1;
  s.room=s.saveId='p_kishlak';
  const j=fixture(s,'p_kishlak');j.tick(10);
  align(j,28.5);
  j.until(()=>j.p.player.onGround&&foot(j)===11,20);
  drop(j,28,58);
  j.until(()=>j.p.def.id==='p_road',95,'right');j.tick(15);
  align(j,44.5);enterIce(j);exitIce(j);
  for(const f of [5,8,11])drop(j,f);
  j.until(()=>j.p.def.id==='p_kishlak',140,'left');j.tick(22);
  expect([j.p.hp,foot(j),s.abilities,s.collected],j.status()).toEqual([5,28,['double'],[]]);
});
test('no-kit uphill route from the real mouth has a continuous harmless descent into the same old Road',()=>{
  const j=road();enterIce(j);crossSchool(j);highRest(j);
  align(j,69.65);j.until(()=>j.p.player.onGround&&foot(j)===33,20);
  for(const f of [36,39])drop(j,f);
  align(j,62.35);drop(j,42);
  align(j,44.45);drop(j,45);
  align(j,37.75);j.until(()=>j.p.player.onGround&&foot(j)===47,22);
  jump(j,34.8,45);
  walk(j,17.55);j.tick(30);
  expect(foot(j),j.status()).toBe(48);
  align(j,14.5);exitIce(j);
  expect([j.p.hp,j.p.save.abilities],j.status()).toEqual([5,[]]);
});
