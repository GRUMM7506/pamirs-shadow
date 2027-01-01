import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { deserialize,newSave,serialize } from '../src/game/save';
import { Play } from '../src/game/play';
import { FANN_AIR_LAYOUT,FANN_AIR_ROOM,fannAir } from '../src/world/expedition-fann-air';
import { FANN_DRAIN_ROOM,FANN_DRAIN_LATCH } from '../src/world/fann-drain';
import { fannDrain } from '../src/world/expedition-fann-drain';
import { FANN_ECHO_FLAG } from '../src/world/fann-echo';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { EXPEDITION } from '../src/world/expedition';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import {UNDER_NEGATIVE_ENTRY_GATE} from '../src/world/negative-route';
import {Gate,gateOpen} from '../src/game/entities/mech';
import { Sign } from '../src/game/entities/items';
import { mask } from './helpers';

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
function fixture(save=newSave(),room='k_fann_drain',px=6.5,py=10.375,checkpoint=true){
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
  return {p,tick,x,y,until,recorded,status,minAir:()=>minAir,wetFrames:()=>wetFrames,measureAir:()=>{minAir=600;}};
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
function jump(j:Walker,to:number,floor:number,double=false){
  j.tick(2);
  const close=()=>Math.abs(j.x()-to)<.2;
  let used=false;
  for(let i=0;i<55;i++){
    if(i>0&&j.p.player.onGround&&foot(j)===floor&&close()){j.tick(5);return;}
    const steer=close()?[]:j.x()<to?['right' as const]:['left' as const];
    const keys:Action[]=[...steer];
    if(i<24&&(!double||i!==19)){keys.push('jump');}
    if(double&&i===20)used=true;
    if(double&&used&&i>=24&&i<37)keys.push('jump');
    j.tick(1,...keys);
  }
  expect([foot(j),Math.round(j.x())],j.status()).toEqual([floor,Math.round(to)]);
}


function drop(j:Walker,floor:number) {
  j.tick(2);
  j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===floor,50);
}







function approach(swim=false){
  const s=newSave();s.flags[SOGD_PUBLIC]=1;s.flags[FANN_ECHO_FLAG]=1;
  if(swim)s.abilities=['swim'];
  return fixture(s,FANN_DRAIN_ROOM);
}
function enterAir(j:Walker){
  align(j,14.55);
  for(const f of [5,8])drop(j,f);
  align(j,35.4);expect(foot(j),j.status()).toBe(9);
  align(j,37.6);expect(foot(j),j.status()).toBe(12);
  for(const f of [15,18,21,24,27])drop(j,f);
  j.until(()=>j.p.def.id===FANN_AIR_ROOM,170,'right');j.tick(13);
  expect([foot(j),j.p.hp,j.wetFrames()],j.status()).toEqual([11,5,0]);
}
function runDry(j:Walker,target:number){
  for(const [x,f] of [[22.2,11],[25.4,9],[48.35,11],[51.3,10],[71.1,11],[74.45,9]]){
    if(x>target)break;
    if(f===11)align(j,x);
    else jump(j,x,f);
  }
  align(j,target);expect(foot(j),j.status()).toBe(11);
}
function runWest(j:Walker){
  align(j,85.3);jump(j,81.05,9);
  align(j,60.1);jump(j,56.25,10);
  align(j,36.95);jump(j,33.1,9);
  j.until(()=>j.p.def.id===FANN_DRAIN_ROOM,265,'left');
  expect([foot(j),j.p.hp],j.status()).toEqual([28,5]);
}
function toWell(j:Walker){
  align(j,44.85);jump(j,40.65,27);align(j,37.55);
  for(const f of [24,21,18,15,12])jump(j,37.55,f);
  align(j,36.55);jump(j,34.15,9);align(j,14.55);
  for(const f of [8,5,2])jump(j,14.55,f);
  j.tick(2);j.until(()=>j.p.def.id==='k_fann_return',45,'jump');j.tick(24);
  expect([foot(j),j.p.hp],j.status()).toEqual([47,5]);
}
function descendBank(j:Walker,x:number){
  align(j,x);
  for(const f of [14,17,20])drop(j,f);
  expect(j.p.player.inWater,j.status()).toBe(false);
}
function riseBank(j:Walker,x:number){
  for(const f of [17,14,11])jump(j,x,f);
}
function diveTo(j:Walker,y:number){
  j.until(()=>j.y()>=y,125,'down');
}
function atSurface(j:Walker):boolean{
  return j.p.map.at(j.p.player.cx,j.p.player.body.y+4)!==T.WATER;
}
function pursue(j:Walker,x:number){
  const dir=j.x()<x?'right':'left';
  j.until(()=>dir==='right'?j.x()>=x:j.x()<=x,170,dir,'down');
}
function findAir(j:Walker){
  pursue(j,104.55);j.tick(4,'down');
  j.until(()=>atSurface(j),140,'up');
  j.tick(17,'left','jump');j.tick(26);
  expect([foot(j),j.p.hp,j.p.player.inWater],j.status()).toEqual([24,5,false]);
  align(j,102.45);j.until(()=>j.p.player.air===600,100);
  expect(j.p.ents.find((e):e is Sign=>e instanceof Sign&&Math.floor(e.x/TILE)===102)?.show).toBeGreaterThan(.9);
}
function outToBank(j:Walker,east:boolean){
  align(j,104.55);diveTo(j,26.25);pursue(j,east?110.8:98.45);
  j.until(()=>atSurface(j),150,'up');
  j.tick(18,east?'right':'left','jump');j.tick(25);
  expect([foot(j),j.p.hp,j.p.player.inWater],j.status()).toEqual([20,5,false]);
  align(j,east?115.25:94.45);
}
test('genuine Drain checkpoint route reaches both dry banks and returns to the old Well without a power',()=>{
  const j=approach();enterAir(j);runDry(j,94.45);
  descendBank(j,94.45);riseBank(j,94.45);
  align(j,115.25);descendBank(j,115.25);riseBank(j,115.25);
  runWest(j);toWell(j);
  expect([j.p.save.abilities,j.p.save.collected,j.p.save.flags[FANN_DRAIN_LATCH],j.wetFrames(),j.minAir()],j.status())
    .toEqual([[],[],undefined,0,600]);
});
test('the actual west and east dives can each refill genuinely depleted oxygen in the same dry refuge',()=>{
  const j=approach(true);enterAir(j);runDry(j,94.45);descendBank(j,94.45);
  walk(j,98.45);diveTo(j,27.4);
  j.until(()=>j.p.player.air<=170,575,'down');
  findAir(j);
  const first=j.minAir();
  expect(first,j.status()).toBeGreaterThan(45);
  expect(first,j.status()).toBeLessThan(170);
  outToBank(j,true);
  j.measureAir();
  walk(j,110.75);diveTo(j,27.4);
  j.until(()=>j.p.player.air<=170,575,'down');
  findAir(j);outToBank(j,false);
  expect(j.minAir(),j.status()).toBeGreaterThan(45);
  expect(j.minAir(),j.status()).toBeLessThan(170);
  riseBank(j,94.45);runWest(j);
  expect([j.p.hp,j.p.save.deaths,j.p.save.abilities,j.p.save.collected],j.status()).toEqual([5,0,['swim'],[]]);
});

test('old Air hydraulic geometry stays exact; the live Negative mouth is dry and hidden',()=>{
  expect(checkRoomShape(fannAir)).toEqual([]);
  expect([fannAir.x,fannAir.y,fannAir.footprint]).toEqual([-17,23,['1111','0001']]);
  for(const mouths of [previewOpenings(fannDrain,fannAir,2,1),previewOpenings(fannAir,fannDrain,-1,0)]){
    expect(mouths).toHaveLength(4);
    expect(mouths.every(m=>!m.verticalTravel&&m.gates.length===0)).toBe(true);
  }
  const {map,ents}=parseRoom(fannAir),d=parseRoom(fannDrain).map;
  for(const b of boundaries(fannAir))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe((x===0&&y>=6&&y<=10||y===0&&x>=103&&x<=106)?T.EMPTY:T.SOLID);
  }
  for(let y=23;y<=27;y++)for(let x=43;x<=59;x++)expect(d.get(x,y)).toBe(T.EMPTY);
  for(let x=43;x<=59;x++)expect(d.get(x,28)).toBe(T.SOLID);
  const flow=ents.find(e=>e.type==='current')!;
  for(let y=flow.y;y<flow.y+Number(flow.h);y++)for(let x=flow.x;x<flow.x+Number(flow.w);x++)
    expect(map.get(x,y),x+','+y).toBe(T.WATER);
  expect(map.get(FANN_AIR_LAYOUT.bubbles.x,FANN_AIR_LAYOUT.bubbles.y)).toBe(T.WATER);
  expect([map.get(102,23),map.get(102,24)]).toEqual([T.EMPTY,T.SOLID]);
  const live=EXPEDITION.find(r=>r.id===FANN_AIR_ROOM)!,negative=EXPEDITION.find(r=>r.id==='x_negative')!;
  expect(negative.secret).toBe(true);
  const liveMap=parseRoom(live).map;
  for(let y=6;y<=10;y++)expect([map.get(119,y),liveMap.get(119,y)]).toEqual([T.SOLID,T.EMPTY]);
  expect([liveMap.get(118,11),liveMap.get(119,11)]).toEqual([T.SOLID,T.SOLID]);
  expect(live.ents?.filter(e=>e.type==='gate')).toEqual([{type:'gate',x:119,y:6,w:1,h:5,flag:UNDER_NEGATIVE_ENTRY_GATE,style:'stone'}]);
  expect(live.ents?.filter(e=>e.type!=='gate')).toEqual(fannAir.ents);
  expect(previewOpenings(live,negative,4,0)).toEqual([]);
  const reverse=previewOpenings(negative,live,-1,1);
  expect(reverse).toHaveLength(4);
  expect(reverse.every(o=>!o.verticalTravel&&o.gates.length===1&&o.gates[0]===UNDER_NEGATIVE_ENTRY_GATE)).toBe(true);
  expect(ents.filter(e=>['gate','coins','heart','quest','secret','enemy','lever'].includes(e.type))).toEqual([]);
});
test('legacy positive numeric latch remains valid; actual Negative shutter independently requires owned Double and finite positive latch',()=>{
  const s=newSave();s.abilities=['dash','wall','pogo','swim','double','hook','light'];
  s.flags[SOGD_PUBLIC]=1;s.flags[FANN_ECHO_FLAG]=1;s.flags[FANN_DRAIN_LATCH]=9;s.flags['boss:dark']=1;
  const j=fixture(s,FANN_AIR_ROOM);
  for(let x=103;x<=106;x++)expect(j.p.map.get(x,0)).toBe(T.EMPTY);
  for(let y=6;y<=10;y++)expect(j.p.map.get(119,y)).toBe(T.EMPTY);
  runDry(j,115.25);
  const gate=j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===UNDER_NEGATIVE_ENTRY_GATE);
  expect(gate).toBeDefined();
  expect(j.p.current(104*TILE,23*TILE)).toBe(0);
  expect(j.p.current(104*TILE,28*TILE)).toBeGreaterThan(0);
  expect(gateOpen(j.p,UNDER_NEGATIVE_ENTRY_GATE)).toBe(true);
  // The physical old archive route is above; change only the two credential
  // inputs to the new shutter for independent negative/positive diagnostics.
  s.abilities=s.abilities.filter(a=>a!=='double');j.tick(6);
  expect(gate!.solid.active).toBe(true);j.tick(35,'right','dash');
  expect([j.p.def.id,j.p.hp,s.flags[FANN_DRAIN_LATCH]]).toEqual([FANN_AIR_ROOM,5,9]);
  align(j,115.25);s.abilities.push('double');s.flags[FANN_DRAIN_LATCH]='9' as unknown as number;j.tick(6);
  expect(gateOpen(j.p,UNDER_NEGATIVE_ENTRY_GATE)).toBe(false);expect(gate!.solid.active).toBe(true);
  j.tick(35,'right','dash');expect([j.p.def.id,j.p.hp]).toEqual([FANN_AIR_ROOM,5]);
  align(j,115.25);s.flags[FANN_DRAIN_LATCH]=9;j.tick(24);expect(gate!.solid.active).toBe(false);
  j.until(()=>j.p.def.id==='x_negative',90,'right');j.tick(12);
  expect([foot(j),j.p.hp,j.p.save.deaths,s.flags[FANN_DRAIN_LATCH],s.flags['design:discover_x_negative']]).toEqual([28,5,0,9,undefined]);
  j.until(()=>j.p.def.id===FANN_AIR_ROOM,90,'left');j.tick(12);
  expect([foot(j),j.p.hp,s.flags[FANN_DRAIN_LATCH]]).toEqual([11,5,9]);
},60000);
test('old direct Air addresses keep authentic prior proof or recover dry without inventing history',()=>{
  const candidates:Array<[Record<string,number>,string[],string,number]>=[
    [{[SOGD_PUBLIC]:1,[FANN_ECHO_FLAG]:3},[],FANN_AIR_ROOM,11],
    [{[SOGD_PUBLIC]:1,[FANN_DRAIN_LATCH]:8},['dark'],FANN_AIR_ROOM,11],
    [{[SOGD_PUBLIC]:1,[FANN_ECHO_FLAG]:0,[FANN_DRAIN_LATCH]:8},[],'k_fann_ascent',28],
    [{[SOGD_PUBLIC]:0,[FANN_ECHO_FLAG]:2,[FANN_DRAIN_LATCH]:8},['dark'],'l_cave',11],
  ];
  for(const [f,bosses,room,floor] of candidates){
    const s=newSave();s.room=s.saveId=FANN_AIR_ROOM;s.flags={...f};s.bosses=[...bosses];
    s.coins=183;s.collected=['old_air_letter'];s.dropped={room:'c_roof',x:35,y:90,amount:13};
    const j=fixture(s,FANN_AIR_ROOM);j.tick(12);
    // The base loader normalizes an already-owned archived boss win to a
    // raw boss flag; absence of Echo/public/other proof stays literal.
    const expected={...f,...Object.fromEntries(bosses.map(id=>['boss:'+id,1]))};
    expect([j.p.def.id,foot(j),s.flags,s.bosses,s.coins,s.collected,s.dropped],j.status())
      .toEqual([room,floor,expected,bosses,183,['old_air_letter'],{room:'c_roof',x:35,y:90,amount:13}]);
    if(room!==FANN_AIR_ROOM)expect(deserialize(j.recorded.at(-1)!).room).toBe(room);
  }
});
