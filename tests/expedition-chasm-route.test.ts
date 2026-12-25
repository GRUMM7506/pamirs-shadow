import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { CrystalBug } from '../src/game/entities/enemies';
import { newSave,serialize } from '../src/game/save';
import { Play } from '../src/game/play';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { DRIP_ROOM } from '../src/world/expedition-drip';
import { undergroundPool, POOL_LAYOUT, POOL_ROOM } from '../src/world/expedition-underground-pool';
import { EXPEDITION } from '../src/world/expedition';
import { previewOpenings } from '../src/world/preview-passages';
import { CHASM_ROOM,chasmPass } from '../src/world/expedition-chasm';
import { GLOW_ROOM,glowGrotto } from '../src/world/expedition-glow';
import { mask } from './helpers';
import {FANN_GLASS_ENTRY_GATE,FANN_GLASS_EXIT_GATE} from '../src/world/glass-route';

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
function fixture(save=newSave(),room=DRIP_ROOM,px=6.5,py=10.375,checkpoint=true){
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
function roughWalk(j:Walker,target:number,n=1000){
  const dir=j.x()<target?'right':'left';
  const done=()=>dir==='right'?j.x()>=target:j.x()<=target;
  let stalled=0;
  for(let i=0;i<n&&!done();i++){
    if(stalled>=5&&j.p.player.onGround){
      j.tick(17,dir,'jump');j.tick(8,dir);stalled=0;
    }else{
      const x=j.x();j.tick(1,dir);
      stalled=j.p.player.onGround&&Math.abs(x-j.x())<.03?stalled+1:0;
    }
  }
  expect(done(),j.status()).toBe(true);
}
function enter(j:Walker){
  walk(j,110.8);j.tick(14,'right');
  expect(foot(j),j.status()).toBe(12);
  j.tick(19,'right','jump');j.tick(23);
  expect(foot(j),j.status()).toBe(11);
  j.until(()=>j.p.def.id===POOL_ROOM,90,'right');
  expect(foot(j),j.status()).toBe(11);
}
function overWest(j:Walker,dir:'left'|'right'){
  align(j,dir==='right'?20.28:24.75);
  j.tick(28,dir,'jump');j.tick(22);
  expect(foot(j),j.status()).toBe(11);
}
function overBug(j:Walker,dir:'left'|'right'){
  align(j,dir==='right'?53.2:73.6);
  j.tick(17,dir,'jump');j.tick(23);
  expect(foot(j),j.status()).toBe(10);
  if(dir==='left') {
    // The right-hand boards put us over a beetle which can aim upward.
    // Jump again to let its already-aimed volley pass below our boots.
    j.until(()=>j.x()<=66.15,35,'left','jump');
    j.tick(8,'right');j.tick(26);
    expect(foot(j),j.status()).toBe(10);
  } else walk(j,61.9);
  j.tick(26,dir,'jump');j.tick(23);
  expect(foot(j),j.status()).toBe(10);
  if(j.p.ents.some(e=>e instanceof CrystalBug&&!e.dead)){
    j.tick(24,dir,'jump');j.tick(21);
  }
}
function overFord(j:Walker,dir:'left'|'right'){
  align(j,dir==='right'?90.25:94.8);
  j.tick(28,dir,'jump');j.tick(22);
  expect(foot(j),j.status()).toBe(11);
}
function goEast(j:Walker,x=155.5){
  overWest(j,'right');overBug(j,'right');overFord(j,'right');
  roughWalk(j,x);j.tick(10);
  expect(foot(j),j.status()).toBe(11);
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






function fromDryPool(j:Walker){
  goEast(j,151.9);
  expect(j.p.player.inWater,j.status()).toBe(false);
  for (const f of [14,17,20,23,26,29,31,33])drop(j,f);
  j.until(()=>j.p.def.id===CHASM_ROOM,110,'right');j.tick(24);
  expect([foot(j),j.p.hp,j.wetFrames()],j.status()).toEqual([2,5,0]);
}
function crossUnderRib(j:Walker){
  align(j,104.45);
  for(const f of [5,8,11,14,17,20])drop(j,f);
  align(j,94.1);
  for(const f of [17,14])jump(j,94.1,f);
}
function crossWestSpan(j:Walker){
  align(j,79.6);jump(j,75.8,13);align(j,61.1);
  jump(j,58.1,12);
  align(j,52.25);jump(j,49.8,11);jump(j,45.2,9);
  align(j,39.2);jump(j,34.6,11);
  jump(j,29.2,11);jump(j,24.4,12);
  align(j,20);align(j,14.55);
  expect(foot(j),j.status()).toBe(13);
}
function descendGlow(j:Walker){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id===GLOW_ROOM,55);j.tick(18);
  expect([foot(j),j.p.hp],j.status()).toEqual([2,5]);
}
test('genuine Pool-to-Glow vertical crossing needs no power, no harm, and no water',()=>{
  const j=fixture(newSave(),DRIP_ROOM,104.75,11.375,false);
  enter(j);fromDryPool(j);crossUnderRib(j);crossWestSpan(j);descendGlow(j);
  for(const f of [5,8,11])drop(j,f);
  align(j,125.55);
  expect([foot(j),j.p.hp,j.wetFrames(),j.p.save.abilities,j.p.save.collected],j.status()).toEqual([11,5,0,[],[]]);
  const reopened=fromGlow(j);
  expect(reopened).toBeLessThan(60);
  crossEastSpan(j);turnEastOfRib(j);
  returnLake(j);
  expect([foot(j),j.p.hp,j.wetFrames(),j.p.save.abilities,j.p.save.collected],j.status()).toEqual([11,5,0,[],[]]);
});

function fromGlow(j:Walker){
  align(j,134.45);
  for(const f of [8,5,2])jump(j,134.45,f);
  j.tick(2);const frames=j.until(()=>j.p.def.id===CHASM_ROOM,45,'jump');j.tick(24);
  expect(foot(j),j.status()).toBe(13);
  return frames;
}
function crossEastSpan(j:Walker){
  align(j,20.2);jump(j,24.4,12);jump(j,29.2,11);align(j,34.6);jump(j,39.2,9);
  align(j,45.2);jump(j,49.8,11);jump(j,55.6,12);align(j,71.2);
  jump(j,75.8,13);align(j,94.1);
}
function turnEastOfRib(j:Walker){
  for(const f of [17,20])drop(j,f);
  align(j,104.45);
  for(const f of [17,14,11,8,5,2])jump(j,104.45,f);
}
function returnLake(j:Walker){
  j.tick(2);j.until(()=>j.p.def.id===POOL_ROOM,45,'jump');j.tick(28);
  expect(foot(j),j.status()).toBe(33);
  align(j,152.45);
  for(const f of [31,29,26,23,20,17,14,11])jump(j,152.45,f);
}
test('a controlled Dash toward the lower mouth keeps the real vertical reciprocal and side landing',()=>{
  const s=newSave();s.abilities=['dash'];
  const j=fixture(s,GLOW_ROOM,133.8,10.375,false);
  fromGlow(j);align(j,20.75);
  j.tick(1,'left','dash');
  expect(j.p.player.state,j.status()).toBe('dash');
  j.until(()=>j.x()<15.5,26,'left');j.tick(12);
  align(j,14.55);descendGlow(j);
  expect([j.p.hp,j.p.save.abilities,j.p.save.collected],j.status()).toEqual([5,['dash'],[]]);
});

test('only the two exact Chasm reciprocal mouths are open; live Glass is separate from the old routes',()=>{
  expect(checkRoomShape(chasmPass)).toEqual([]);
  expect([chasmPass.x,chasmPass.y,chasmPass.footprint]).toEqual([-4,13,['1111','0001']]);
  const livePool=EXPEDITION.find(r=>r.id===POOL_ROOM)!,liveGlow=EXPEDITION.find(r=>r.id===GLOW_ROOM)!,glass=EXPEDITION.find(r=>r.id==='k_glass')!;
  for(const mouths of [
    previewOpenings(undergroundPool,chasmPass,5,2),previewOpenings(chasmPass,undergroundPool,3,-1),
    previewOpenings(glowGrotto,chasmPass,4,-1),previewOpenings(chasmPass,glowGrotto,0,1),
    previewOpenings(livePool,chasmPass,5,2),previewOpenings(chasmPass,livePool,3,-1),
    previewOpenings(liveGlow,chasmPass,4,-1),previewOpenings(chasmPass,liveGlow,0,1),
  ]){
    expect(mouths).toHaveLength(3);
    expect(mouths.every(m=>m.verticalTravel&&m.gates.length===0)).toBe(true);
  }
  const {map,ents}=parseRoom(chasmPass);
  for(const b of boundaries(chasmPass))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe((y===0&&x>=103&&x<=106||y===16&&x>=13&&x<=16)?T.EMPTY:T.SOLID);
  }
  expect(glass.secret).toBe(true);
  expect(previewOpenings(livePool,glass,1,1)).toEqual([]);
  expect(previewOpenings(liveGlow,glass,2,-1)).toEqual([]);
  expect(livePool.ents?.filter(e=>e.flag===FANN_GLASS_ENTRY_GATE)).toEqual([{type:'gate',x:43,y:16,w:4,h:1,flag:FANN_GLASS_ENTRY_GATE,style:'stone'}]);
  expect(liveGlow.ents?.filter(e=>e.flag===FANN_GLASS_EXIT_GATE)).toEqual([{type:'gate',x:73,y:0,w:4,h:1,flag:FANN_GLASS_EXIT_GATE,style:'stone'}]);
  const pm=parseRoom(undergroundPool).map,gm=parseRoom(glowGrotto).map;
  for(let x=43;x<=46;x++)expect(pm.get(x,16)).toBe(T.SOLID);
  for(let x=73;x<=76;x++)expect(gm.get(x,0)).toBe(T.SOLID);
  expect([pm.get(167,31),pm.get(167,32)]).toEqual([T.SOLID,T.SOLID]);
  expect(POOL_LAYOUT.chasm).toEqual([163,166,33]);
  expect(ents.filter(e=>['enemy','coins','heart','fresco','gate','secret','npc'].includes(e.type))).toEqual([
    {type:'enemy',kind:'cbug',x:39,y:13,patrol:8},
  ]);
});
