import './helpers/quiet-passages';
import { trailFault } from '../src/world/expedition-trail-fault';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { Gate } from '../src/game/entities/mech';
import { CoinCache, Crystal } from '../src/game/entities/items';
import { BAT_HALL,BAT_PURSE,batHall } from '../src/world/expedition-bat-hall';
import { TRAIL_MARKS_LAYOUT,TRAIL_MARKS_ROOM,trailMarks } from '../src/world/expedition-trail-marks';
import { FANN_TRAIL as F } from '../src/world/fann-trail';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { EXPEDITION } from '../src/world/expedition';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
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
function fixture(save=newSave(),room=TRAIL_MARKS_ROOM,px=6.5,py=10.375,checkpoint=true){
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

function batApproach(s=newSave()){
  s.flags[SOGD_PUBLIC]=1;
  return fixture(s,BAT_HALL,34.5,27.375,false);
}
function enterMarks(j:Walker){
  j.until(()=>j.p.def.id===TRAIL_MARKS_ROOM,280,'left');
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}
function toShelter(j:Walker){
  align(j,67.0);
  jump(j,63.8,9);
  align(j,22.45);
  expect(foot(j),j.status()).toBe(11);
  for(const y of [14,17,20,23,26,27])drop(j,y);
  expect(j.p.player.onGround).toBe(true);
}
function returnHall(j:Walker){
  align(j,22.45);
  for(const y of [26,23,20,17,14,11])jump(j,22.45,y);
  align(j,57.3);
  jump(j,60.5,9);
  j.until(()=>j.p.def.id===BAT_HALL,290,'right');
  expect([foot(j),j.p.hp,j.wetFrames()],j.status()).toEqual([28,5,0]);
}
test('Marks keeps the prior gated routes and old cache roof, plus only the genuine new aperture',()=>{
  expect(checkRoomShape(trailMarks)).toEqual([]);
  expect([trailMarks.x,trailMarks.y,trailMarks.footprint]).toEqual([-24,13,['111','100']]);
  for(const mouths of [previewOpenings(batHall,trailMarks,-1,1),previewOpenings(trailMarks,batHall,3,0)]) {
    expect(mouths).toHaveLength(4);
    expect(mouths.every(m=>m.gates.length===1&&m.gates[0]===F.quest&&!m.verticalTravel)).toBe(true);
  }
  for(const mouths of [previewOpenings(trailMarks,trailFault,-1,0),previewOpenings(trailFault,trailMarks,3,1)]){
    expect(mouths).toHaveLength(4);
    expect(mouths.every(m=>m.gates.length===1&&m.gates[0]===F.chalk&&!m.verticalTravel)).toBe(true);
  }
  const bats=parseRoom(batHall).map,{map,ents}=parseRoom(trailMarks);
  for(let x=0;x<=11;x++){
    for(let y=23;y<=27;y++)expect(bats.get(x,y),x+','+y).toBe(T.EMPTY);
    expect(bats.get(x,28),x+',28').toBe(T.SOLID);
  }
  for(let x=5;x<=11;x++)for(let y=29;y<=30;y++)expect(bats.get(x,y)).toBe(T.FAKE);
  for(const b of boundaries(trailMarks))for(let k=0;k<b.length;k++){
    const x=b.x+(b.dy?k:0),y=b.y+(b.dx?k:0);
    expect(map.get(x,y),x+','+y).toBe(((x===89||x===0)&&y>=6&&y<=10||y===33&&x>=13&&x<=16)?T.EMPTY:T.SOLID);
  }
  expect(EXPEDITION.some(r=>r.id==='k_trail_rope')).toBe(true);
  for(const {x,y} of [TRAIL_MARKS_LAYOUT.chalk,TRAIL_MARKS_LAYOUT.crystal]){
    expect(map.get(x,y+1)).toBe(T.SOLID);
    for(const d of [0,1,2])expect(map.get(x,y-d)).toBe(T.EMPTY);
  }
  expect(ents.filter(e=>['coins','heart','vessel','secret','enemy'].includes(e.type))).toEqual([]);
});
test('without a positive scheme both old hall and far side grilles physically hold',()=>{
  for(const q of [undefined,0,-1]){
    const s=newSave();if(q!==undefined)s.flags[F.quest]=q;
    const j=batApproach(s);j.tick(270,'left');
    expect(j.p.def.id,j.status()).toBe(BAT_HALL);
    expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===F.quest&&e.solid.active)).toBe(true);
    const k=fixture(s,TRAIL_MARKS_ROOM,83.5,10.375,false);
    k.tick(90,'right');
    expect(k.p.def.id,k.status()).toBe(TRAIL_MARKS_ROOM);
    expect(k.p.ents.some(e=>e instanceof Gate&&e.flag===F.quest&&e.solid.active)).toBe(true);
  }
});
test('active and archived completed schemes both permit actual two-way traversal with cache concealed',()=>{
  for(const q of [1,2]){
    const s=newSave();s.flags[F.quest]=q;
    const j=batApproach(s);
    align(j,8.5);
    expect(foot(j),j.status()).toBe(28);
    const cache=j.p.ents.find((e):e is CoinCache=>e instanceof CoinCache&&e.key===BAT_PURSE)!;
    const add=vi.spyOn(j.p.lightLayer,'add');add.mockClear();
    cache.lights(j.p);
    expect(add).not.toHaveBeenCalled();
    const ctx={drawImage:vi.fn()} as unknown as CanvasRenderingContext2D;
    cache.render(ctx,j.p,0,0);
    expect(ctx.drawImage).not.toHaveBeenCalled();
    enterMarks(j);
    j.tick(40,'left');j.until(()=>j.p.def.id===BAT_HALL,105,'right');
    expect([foot(j),s.flags[F.quest],s.coins,s.collected,s.abilities],j.status()).toEqual([28,q,0,[],[]]);
  }
});
test('new district from Vadim has a valid native refill, interrupted exposure, once-only chalk and ordinary return',()=>{
  const s=newSave();s.abilities=['light'];s.flags[F.quest]=1;
  const j=batApproach(s);j.p.light=0;
  enterMarks(j);toShelter(j);
  align(j,12.35);
  j.tick(30,'light');
  expect(s.flags[F.chalk]).toBeUndefined();
  align(j,15.45);
  j.tick(1,'attack');j.tick(25);
  const crystal=j.p.ents.find((e):e is Crystal=>e instanceof Crystal)!;
  expect(crystal.glow).toBeGreaterThan(0);
  expect(j.p.light).toBeGreaterThan(.9);
  align(j,12.35);
  j.tick(12,'light');j.tick(1);j.tick(19,'light');
  expect(s.flags[F.chalk]).toBeUndefined();
  j.tick(1,'light');j.tick(24,'light');
  expect([s.flags[F.chalk],s.flags[F.rim],s.flags[F.aligned],s.flags[F.rope],s.coins,s.collected],j.status())
    .toEqual([1,undefined,undefined,undefined,0,[]]);
  expect(j.recorded.filter(slot=>deserialize(slot).flags[F.chalk]===1)).toHaveLength(1);
  returnHall(j);
  enterMarks(j);
  expect([s.flags[F.chalk],j.p.def.id,j.p.hp],j.status()).toEqual([1,TRAIL_MARKS_ROOM,5]);
});
test('stale direct continue puts only missing, zero or negative schemes in Vadim shelter and preserves unrelated data',()=>{
  for(const q of [undefined,0,-1,1,2]){
    const s=newSave();s.room=s.saveId=TRAIL_MARKS_ROOM;s.coins=43;s.collected=[BAT_PURSE];s.abilities=['wall','light'];
    if(q!==undefined)s.flags[F.quest]=q;
    s.flags[F.chalk]=1;s.flags.archive_old=7;
    s.dropped={room:TRAIL_MARKS_ROOM,x:33,y:229,amount:4};
    const j=fixture(s);
    const where=(q??0)>0?TRAIL_MARKS_ROOM:BAT_HALL;
    expect([s.room,s.saveId,j.p.def.id],j.status()).toEqual([where,where,where]);
    expect([j.x(),foot(j)],j.status()).toEqual(where===BAT_HALL?[34.5,28]:[82.5,11]);
    expect([s.coins,s.collected,s.abilities,s.flags[F.quest],s.flags[F.chalk],s.flags.archive_old,s.dropped])
      .toEqual([43,[BAT_PURSE],['wall','light'],q,1,7,{room:TRAIL_MARKS_ROOM,x:33,y:229,amount:4}]);
  }
});
test('with a historical Rope flag ordinary walking cannot fall through the lower decking or trap the live return',()=>{
  const s=newSave();s.abilities=['dash','wall','pogo','light'];s.flags[F.quest]=2;
  for(const key of [F.chalk,F.rim,F.aligned,F.rope])s.flags[key]=1;
  const j=batApproach(s);
  enterMarks(j);toShelter(j);
  j.tick(155,'left');
  expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual([TRAIL_MARKS_ROOM,27,5]);
  expect(j.x()).toBeGreaterThan(6);
  returnHall(j);
});
