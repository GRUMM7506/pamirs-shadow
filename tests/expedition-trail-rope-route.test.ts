import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { Gate } from '../src/game/entities/mech';
import { TRAIL_MIRROR_ROOM,trailMirror } from '../src/world/expedition-trail-mirror';
import { FANN_TRAIL as F } from '../src/world/fann-trail';
import { TRAIL_ROPE_ROOM,trailRope } from '../src/world/expedition-trail-rope';
import { TRAIL_MARKS_ROOM,trailMarks } from '../src/world/expedition-trail-marks';
import { TRAIL_FAULT_ROOM,trailFault } from '../src/world/expedition-trail-fault';
import { EXPEDITION } from '../src/world/expedition';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { BAT_HALL } from '../src/world/expedition-bat-hall';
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
function fixture(save=newSave(),room=TRAIL_MIRROR_ROOM,px=6.5,py=10.375,checkpoint=true){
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




function knownMirror(aligned=0){
  const s=newSave();s.flags[F.quest]=1;s.flags[F.chalk]=1;s.flags[F.rim]=1;s.flags[F.aligned]=aligned;
  return fixture(s,TRAIL_MIRROR_ROOM);
}
function enterRope(j:Walker) {
  j.until(()=>j.p.def.id===TRAIL_ROPE_ROOM,170,'right');j.tick(12);
  expect(foot(j),j.status()).toBe(28);
}
function toAnchor(j:Walker) {
  align(j,9.6);
  drop(j,33);drop(j,35);
  align(j,23.1);
  for(const f of [32,29,26,23,20])jump(j,23.6,f);
  align(j,39.7);
  expect([foot(j),j.p.hp],j.status()).toEqual([25,5]);
}
function toMarks(j:Walker) {
  align(j,44.54);
  for(const f of [22,19])jump(j,44.54,f);
  j.tick(2);j.until(()=>j.p.def.id===TRAIL_MARKS_ROOM,40,'jump');j.tick(30);
  expect([foot(j),j.p.hp],j.status()).toEqual([30,5]);
  jump(j,14.5,27);
}
function leaveMarks(j:Walker){
  align(j,22.4);
  for(const f of [26,23,20,17,14,11])jump(j,22.4,f);
  align(j,57.3);jump(j,60.5,9);
  j.until(()=>j.p.def.id===BAT_HALL,280,'right');
  expect([foot(j),j.p.hp,j.wetFrames()],j.status()).toEqual([28,5,0]);
}
test('both exact reciprocal doors are physical and are the only open Rope boundaries',()=>{
  expect(checkRoomShape(trailRope)).toEqual([]);
  expect([trailRope.x,trailRope.y,trailRope.footprint]).toEqual([-25,14,['10','11','10']]);
  for(const edges of [previewOpenings(trailMirror,trailRope,3,0),previewOpenings(trailRope,trailMirror,-1,1)]){
    expect(edges).toHaveLength(4);
    expect(edges.every(e=>!e.verticalTravel&&e.gates.length===1&&e.gates[0]===F.aligned)).toBe(true);
  }
  for(const edges of [previewOpenings(trailMarks,trailRope,0,2),previewOpenings(trailRope,trailMarks,1,0)]){
    expect(edges).toHaveLength(3);
    expect(edges.every(e=>e.verticalTravel&&e.gates.length===1&&e.gates[0]===F.rope)).toBe(true);
  }
  const {map,ents}=parseRoom(trailRope);
  for(const b of boundaries(trailRope))for(let k=0;k<b.length;k++){
    const x=b.x+(b.dy?k:0),y=b.y+(b.dx?k:0);
    expect(map.get(x,y),x+','+y).toBe((x===0&&y>=23&&y<=27||y===17&&x>=43&&x<=46)?T.EMPTY:T.SOLID);
  }
  expect([map.get(39,24),map.get(39,25)]).toEqual([T.EMPTY,T.SOLID]);
  expect(ents.filter(e=>['coins','secret','enemy','heart','vessel','current'].includes(e.type))).toEqual([]);
});
test('the separate Sogd bypass is hard stone on both exact atlas faces even with all listed prerequisites',()=>{
  const gate=EXPEDITION.find(r=>r.id==='r_sogd_gate_inside')!;
  const save=newSave();save.flags['sogd_public:open']=3;save.flags[F.rope]=7;save.abilities=['double'];
  const upper=fixture(save,gate.id,75,32,false);
  const lower=fixture(save,trailFault.id,45,2,false);
  for(let x=73;x<=76;x++)expect(upper.p.map.get(x,33)).toBe(T.SOLID);
  for(let x=43;x<=46;x++)expect(lower.p.map.get(x,0)).toBe(T.SOLID);
  expect(previewOpenings(gate,trailFault,2,2)).toEqual([]);
  expect(previewOpenings(trailFault,gate,1,-1)).toEqual([]);
});
test('no alignment: physical Mirror gate stops the route',()=>{
  const j=knownMirror(-1);j.tick(130,'right');
  expect(j.p.def.id,j.status()).toBe(TRAIL_MIRROR_ROOM);
  expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===F.aligned&&e.solid.active)).toBe(true);
});
test('aligned Mirror opens; actual anchor once; ordinary ascent to Marks and beyond to Bats',()=>{
  const j=knownMirror(2);enterRope(j);toAnchor(j);
  expect(j.p.save.flags[F.rope]).toBeUndefined();
  j.tick(1,'up');j.tick(12);
  expect(j.p.save.flags[F.rope],j.status()).toBe(1);
  j.tick(1,'up');j.tick(12);
  expect(j.p.save.flags[F.rope]).toBe(1);
  toMarks(j);leaveMarks(j);
});

function fromMarks(j:Walker){
  align(j,14.5);drop(j,30);j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id===TRAIL_ROPE_ROOM,45);j.tick(18);
  expect(foot(j),j.status()).toBe(19);
}
function returnWest(j:Walker) {
  align(j,38.0);jump(j,34.7,23);jump(j,31.4,20);
  align(j,23.6);
  for(const f of [23,26,29,32,35])drop(j,f);
  align(j,11.4);
  for(const f of [33,31])jump(j,10.1,f);
  jump(j,6.5,28);
}
test('before tying, the inner gate closes and an ordinary physical retreat to Mirror remains possible',()=>{
  const j=knownMirror(1);enterRope(j);toAnchor(j);
  align(j,44.5);jump(j,44.5,22);j.tick(4,'jump');j.tick(40);
  expect(j.p.def.id,j.status()).toBe(TRAIL_ROPE_ROOM);
  expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===F.rope&&e.solid.active)).toBe(true);
  for(const f of [25])drop(j,f);
  returnWest(j);j.until(()=>j.p.def.id===TRAIL_MIRROR_ROOM,95,'left');
  expect([foot(j),j.p.hp,j.p.save.flags[F.rope]],j.status()).toEqual([11,5,undefined]);
});
test('old Rope-only profile takes real Marks hatch; west is shut, upper safely leads back to Marks',()=>{
  const s=newSave();s.flags[F.quest]=2;s.flags[F.rope]=7;s.flags[F.aligned]=-1;
  const j=fixture(s,TRAIL_MARKS_ROOM,14.5,26.375,false);
  fromMarks(j);align(j,44.5);drop(j,22);drop(j,25);returnWest(j);
  j.tick(110,'left');
  expect(j.p.def.id,j.status()).toBe(TRAIL_ROPE_ROOM);
  expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===F.aligned&&e.solid.active)).toBe(true);
  toAnchor(j);j.tick(1,'up');j.tick(25);toMarks(j);
  expect([s.flags[F.rope],s.flags[F.aligned],j.p.hp,j.wetFrames()],j.status()).toEqual([7,-1,5,0]);
  leaveMarks(j);
});

test('Marks lower collar catches no-rope saves even with alignment; ordinary jump returns to chalk',()=>{
  const s=newSave();s.flags[F.quest]=1;s.flags[F.aligned]=4;s.flags[F.rope]=-2;
  const j=fixture(s,TRAIL_MARKS_ROOM,14.5,26.375,false);
  drop(j,30);drop(j,32);
  expect(j.p.def.id,j.status()).toBe(TRAIL_MARKS_ROOM);
  expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===F.rope&&e.solid.active)).toBe(true);
  jump(j,14.5,30);jump(j,14.5,27);
  expect([s.flags[F.aligned],s.flags[F.rope],j.p.hp],j.status()).toEqual([4,-2,5]);
});
test('Marks grille meets the right jamb without a bypass or an extra obstruction when open',()=>{
  const {map,ents}=parseRoom(trailMarks);
  expect(ents.find(e=>e.type==='gate'&&e.flag===F.rope)).toMatchObject({x:13,y:32,w:3,h:1});
  expect([13,14,15,16].map(x=>map.get(x,32))).toEqual([T.EMPTY,T.EMPTY,T.EMPTY,T.SOLID]);
  for(const oldRope of [0,8]) {
    const s=newSave();s.flags[F.quest]=2;s.flags[F.rope]=oldRope;
    // Only 0.45 tiles from the solid jamb, a nearly edge-aligned full body.
    const j=fixture(s,TRAIL_MARKS_ROOM,15.55,26.375,false);
    j.tick(4);drop(j,30);j.tick(2);j.tick(1,'down','jump');
    if(oldRope) {
      j.until(()=>j.p.def.id===TRAIL_ROPE_ROOM,40);j.tick(18);
      expect(foot(j),j.status()).toBe(19);
    } else {
      j.tick(36);
      expect([j.p.def.id,foot(j)],j.status()).toEqual([TRAIL_MARKS_ROOM,32]);
    }
    expect([j.p.hp,s.flags[F.rope]],j.status()).toEqual([5,oldRope]);
  }
});
test('old Rope Continue respects each legitimate exit and otherwise rewinds without changing proof or possessions',()=>{
  const guide=F.quest, known={ [guide]:2,[F.chalk]:3,[F.rim]:4 };
  const cases:Array<[Record<string,number>,string,number]>=[
    [{...known,[F.rope]:7},TRAIL_ROPE_ROOM,28],
    [{...known,[F.aligned]:5},TRAIL_ROPE_ROOM,28],
    [{...known,[F.aligned]:-5,[F.rope]:0},TRAIL_MIRROR_ROOM,11],
    [{[guide]:1,[F.chalk]:1,[F.rim]:0},TRAIL_FAULT_ROOM,16],
    [{[guide]:1,[F.chalk]:-1,[F.rim]:3},TRAIL_MARKS_ROOM,27],
    [{[guide]:-2,[F.rope]:7},BAT_HALL,28],
  ];
  for(const [flags,id,floor] of cases) {
    const s=newSave();s.room=s.saveId=TRAIL_ROPE_ROOM;
    s.flags={...flags};s.coins=173;s.collected=['letter:legacy'];s.dropped={room:'c_roof',x:32,y:111,amount:12};
    const j=fixture(s,TRAIL_ROPE_ROOM);
    j.tick(10);
    expect([j.p.def.id,foot(j),s.flags,s.coins,s.collected,s.dropped],j.status())
      .toEqual([id,floor,flags,173,['letter:legacy'],{room:'c_roof',x:32,y:111,amount:12}]);
    if(id!==TRAIL_ROPE_ROOM){
      const written=deserialize(j.recorded.at(-1)!);
      expect(written?.room).toBe(id);
      expect(written?.flags).toEqual(flags);
    }
  }
});
