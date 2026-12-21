import { trailMirror } from '../src/world/expedition-trail-mirror';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { Gate } from '../src/game/entities/mech';
import { Crystal } from '../src/game/entities/items';
import { FannTrail } from '../src/game/entities/fann-trail';
import { BAT_HALL } from '../src/world/expedition-bat-hall';
import { TRAIL_MARKS_ROOM,trailMarks } from '../src/world/expedition-trail-marks';
import { TRAIL_FAULT_LAYOUT,TRAIL_FAULT_ROOM,trailFault } from '../src/world/expedition-trail-fault';
import { gateInside } from '../src/world/expedition-gate-inside';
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
function fixture(save=newSave(),room=TRAIL_FAULT_ROOM,px=6.5,py=10.375,checkpoint=true){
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


function marksApproach(s=newSave()){
  s.flags[SOGD_PUBLIC]=1;
  return fixture(s,TRAIL_MARKS_ROOM,22.45,10.375,false);
}
function enterFault(j:Walker){
  j.until(()=>j.p.def.id===TRAIL_FAULT_ROOM,180,'left');
  expect([foot(j),j.p.hp],j.status()).toEqual([28,5]);
}
function westRidge(j:Walker){
  align(j,77.6);
  jump(j,74.7,26);
}
function toSurvey(j:Walker){
  westRidge(j);
  align(j,50.2);
  expect(foot(j),j.status()).toBe(28);
  for(const y of [25,22,19,16])jump(j,50.2,y);
}
function returnEast(j:Walker){
  align(j,71.3);
  jump(j,73.8,26);
  j.until(()=>j.p.def.id===TRAIL_MARKS_ROOM,160,'right');
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}
test('Fault retains its chalk side, true rim hatch, and closed GateInside cap',()=>{
  expect(checkRoomShape(trailFault)).toEqual([]);
  expect([trailFault.x,trailFault.y,trailFault.footprint]).toEqual([-27,12,['110','011','010']]);
  for(const mouths of [previewOpenings(trailMarks,trailFault,-1,0),previewOpenings(trailFault,trailMarks,3,1)]) {
    expect(mouths).toHaveLength(4);
    expect(mouths.every(m=>m.gates.length===1&&m.gates[0]===F.chalk&&!m.verticalTravel)).toBe(true);
  }
  expect(previewOpenings(trailFault,gateInside,1,-1)).toEqual([]);
  expect(previewOpenings(gateInside,trailFault,2,2)).toEqual([]);
  const oldGate=parseRoom(gateInside).map;
  for(let x=73;x<=76;x++)expect(oldGate.get(x,33)).toBe(T.SOLID);
  const {map,ents}=parseRoom(trailFault);
  for(const b of boundaries(trailFault))for(let k=0;k<b.length;k++){
    const x=b.x+(b.dy?k:0),y=b.y+(b.dx?k:0);
    expect(map.get(x,y),x+','+y).toBe((x===89&&y>=23&&y<=27||y===50&&x>=43&&x<=46)?T.EMPTY:T.SOLID);
  }
  expect(EXPEDITION.some(r=>r.id==='k_trail_mirror')).toBe(true);
  for(const mouths of [previewOpenings(trailFault,trailMirror,1,3),previewOpenings(trailMirror,trailFault,2,-1)]){
    expect(mouths).toHaveLength(3);
    expect(mouths.every(m=>m.verticalTravel&&m.gates.length===1&&m.gates[0]===F.rim)).toBe(true);
  }
  const {rim,refill,proof:[first,last,floor]}=TRAIL_FAULT_LAYOUT;
  for(const x of [rim.x,first,last,refill.x]){
    expect(map.get(x,floor)).toBe(T.SOLID);
    for(const y of [floor-3,floor-2,floor-1])expect(map.get(x,y)).toBe(T.EMPTY);
  }
  expect(ents.filter(e=>['coins','heart','vessel','secret','enemy','current'].includes(e.type))).toEqual([]);
});
test('positive chalk-only historical gates are physically reciprocal without assuming other quest proof',()=>{
  for(const chalk of [undefined,0,-1,1,2]){
    const s=newSave();if(chalk!==undefined)s.flags[F.chalk]=chalk;
    const j=marksApproach(s);
    j.tick(170,'left');
    const open=(chalk??0)>0;
    expect(j.p.def.id,j.status()).toBe(open?TRAIL_FAULT_ROOM:TRAIL_MARKS_ROOM);
    if(!open)expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===F.chalk&&e.solid.active)).toBe(true);
    const k=fixture(s,TRAIL_FAULT_ROOM,83.5,27.375,false);
    k.tick(85,'right');
    expect(k.p.def.id,k.status()).toBe(open?TRAIL_MARKS_ROOM:TRAIL_FAULT_ROOM);
  }
});
test('old ability-free request and actual dry ledges allow a full survey-chamber visit and return',()=>{
  const s=newSave();s.flags[F.quest]=2;s.flags[F.chalk]=1;
  const j=marksApproach(s);
  enterFault(j);toSurvey(j);align(j,34.5);
  expect([foot(j),j.p.hp,s.abilities,j.wetFrames(),s.flags[F.rim]],j.status()).toEqual([16,5,[],0,undefined]);
  align(j,50.2);
  for(const y of [19,22,25,28])drop(j,y);
  returnEast(j);
  expect([j.p.hp,s.deaths],j.status()).toEqual([5,0]);
});
test('actual native dark survey refills, reads one eight-tick exposure and commits on exactly the distinct dry tiles',()=>{
  const s=newSave();s.abilities=['light'];s.flags[F.quest]=1;s.flags[F.chalk]=1;
  const j=marksApproach(s);j.p.light=0;
  enterFault(j);toSurvey(j);
  align(j,46.1);j.tick(1,'left');j.tick(1,'attack');j.tick(25);
  expect(j.p.ents.some(e=>e instanceof Crystal&&e.glow>0)).toBe(true);
  expect(j.p.light).toBeGreaterThan(.9);
  align(j,34.5);
  j.tick(7,'light');
  expect(s.flags[F.rim]).toBeUndefined();
  j.tick(1,'light');
  expect(s.flags[F.rim]).toBeUndefined();
  align(j,37.55);
  expect(s.flags[F.rim]).toBeUndefined();
  j.tick(26,'right','jump');j.tick(24);
  expect([foot(j),s.flags[F.rim]],j.status()).toEqual([16,undefined]);
  align(j,38.85);j.tick(15);
  expect([s.flags[F.rim],s.flags[F.aligned],s.flags[F.rope],s.coins],j.status()).toEqual([1,undefined,undefined,0]);
  expect(j.recorded.filter(slot=>deserialize(slot).flags[F.rim]===1)).toHaveLength(1);
  align(j,50.2);for(const y of [19,22,25,28])drop(j,y);
  returnEast(j);
  enterFault(j);
  expect(s.flags[F.rim]).toBe(1);
});
test('Marks actual upper collar above the chalk cannot expose/read the dry carving through the rock',()=>{
  const s=newSave();s.abilities=['light'];s.flags[F.quest]=1;
  const j=marksApproach(s);
  align(j,11.5);expect(foot(j),j.status()).toBe(11);
  j.tick(45,'light');
  expect(s.flags[F.chalk]).toBeUndefined();
  const prop=j.p.ents.find((e):e is FannTrail=>e instanceof FannTrail&&e.part==='chalk')!;
  const strokes:string[]=[];
  const surface={fillStyle:'',globalAlpha:1,save:vi.fn(),restore:vi.fn(),
    fillRect(){strokes.push(surface.fillStyle);},beginPath:vi.fn(),moveTo:vi.fn(),lineTo:vi.fn(),stroke:vi.fn(),
  };
  prop.render(surface as unknown as CanvasRenderingContext2D,j.p,40,70);
  expect(strokes).not.toContain('#c6d2bd');
  align(j,22.45);
  for(const y of [14,17,20,23,26,27])drop(j,y);
  align(j,12.35);j.tick(20,'light');
  expect(s.flags[F.chalk]).toBe(1);
});
test('legacy Continue distinguishes incomplete chalk, missing scheme and real historical proof without changing archive data',()=>{
  for(const [quest,chalk,room,x,y] of [
    [undefined,7,BAT_HALL,34.5,28],[0,7,BAT_HALL,34.5,28],[-1,7,BAT_HALL,34.5,28],
    [2,undefined,TRAIL_MARKS_ROOM,15.5,27],[1,0,TRAIL_MARKS_ROOM,15.5,27],[1,-1,TRAIL_MARKS_ROOM,15.5,27],
    [2,7,TRAIL_FAULT_ROOM,83.5,28],
  ] as const){
    const s=newSave();s.room=s.saveId=TRAIL_FAULT_ROOM;s.coins=61;s.abilities=['light','swim'];
    if(quest!==undefined)s.flags[F.quest]=quest;
    if(chalk!==undefined)s.flags[F.chalk]=chalk;
    s.flags[F.rim]=3;s.flags[F.rope]=2;s.collected=['legacy-item'];s.dropped={room:TRAIL_FAULT_ROOM,x:43,y:288,amount:11};
    const j=fixture(s);
    expect([s.room,s.saveId,j.p.def.id,j.x(),foot(j)],j.status()).toEqual([room,room,room,x,y]);
    expect([s.flags[F.quest],s.flags[F.chalk],s.flags[F.rim],s.flags[F.rope],s.coins,s.collected,s.abilities,s.dropped])
      .toEqual([quest,chalk,3,2,61,['legacy-item'],['light','swim'],{room:TRAIL_FAULT_ROOM,x:43,y:288,amount:11}]);
  }
});

function atWaterSurface(j:Walker):boolean {
  return j.p.map.at(j.p.player.cx,j.p.player.body.y+4)!==T.WATER;
}
function swimAcross(j:Walker,dir:'left'|'right',entryX:number,underX:number,bankX:number){
  walk(j,entryX);
  j.until(()=>j.y()>=42.0,170,'down');
  expect(j.p.player.inWater,j.status()).toBe(true);
  j.until(()=>dir==='right'?j.x()>=underX:j.x()<=underX,185,dir,'down');
  j.until(()=>atWaterSurface(j),170,'up');
  j.tick(17,dir,'jump');j.tick(26);
  align(j,bankX);
  expect([37,38],j.status()).toContain(foot(j));
  expect([j.p.player.inWater,j.p.hp],j.status()).toEqual([false,5]);
}
test('optional sump swims from shore to shore and back to breathable dry land, followed by the old dry return',()=>{
  const s=newSave();s.abilities=['swim'];s.flags[F.quest]=1;s.flags[F.chalk]=1;
  const j=marksApproach(s);
  enterFault(j);westRidge(j);align(j,36.55);
  for(const f of [31,34,37,38])drop(j,f);
  swimAcross(j,'right',41.9,52.85,56);
  swimAcross(j,'left',50.35,39.1,36.55);
  expect(j.minAir()).toBeGreaterThan(375);
  expect(j.wetFrames()).toBeGreaterThan(10);
  if(foot(j)===38)jump(j,36.55,37);
  for(const f of [34,31,28])jump(j,36.55,f);
  align(j,71.3);jump(j,73.8,26);
  j.until(()=>j.p.def.id===TRAIL_MARKS_ROOM,160,'right');
  expect([foot(j),j.p.hp,s.deaths,s.flags[F.rim]],j.status()).toEqual([11,5,0,undefined]);
});
test('legacy rope and Double cannot drop through the existing GateInside floor or jump through the new Fault roof',()=>{
  const s=newSave();s.abilities=['wall','double','light'];s.flags[SOGD_PUBLIC]=1;
  for(const key of [F.quest,F.chalk,F.rim,F.aligned,F.rope])s.flags[key]=1;
  const upper=fixture(s,gateInside.id,74.6,28.375,false);
  upper.tick(65,'down');upper.tick(1,'down','jump');upper.tick(30);
  expect([upper.p.def.id,upper.p.hp],upper.status()).toEqual([gateInside.id,5]);
  expect(foot(upper),upper.status()).toBeLessThanOrEqual(29);
  const j=marksApproach(s);
  enterFault(j);toSurvey(j);align(j,44.8);
  j.tick(16,'jump');j.tick(1);j.tick(24,'jump');j.tick(35);
  expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual([TRAIL_FAULT_ROOM,16,5]);
});
