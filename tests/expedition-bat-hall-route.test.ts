import { FANN_TRAIL } from '../src/world/fann-trail';
import { trailMarks } from '../src/world/expedition-trail-marks';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { Bat } from '../src/game/entities/enemies';
import { deserialize,newSave,serialize } from '../src/game/save';
import { BAT_HALL,BAT_CRYSTAL_GATE,BAT_PURSE,batHall } from '../src/world/expedition-bat-hall';
import { caveMouth } from '../src/world/expedition-cave-mouth';
import { crystalWalk } from '../src/world/expedition-crystal';
import { maze } from '../src/world/expedition-maze';
import { Gate } from '../src/game/entities/mech';
import { CoinCache } from '../src/game/entities/items';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,checkRoomShape } from '../src/world/room';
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
function fixture(save=newSave(),room=BAT_HALL,px=6.5,py=10.375,checkpoint=true){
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
function fromMouth(s=newSave()){
  s.flags[SOGD_PUBLIC]=1;
  const j=fixture(s,caveMouth.id);
  align(j,62.4);
  jump(j,64.2,9);
  align(j,96.2);
  expect(foot(j),j.status()).toBe(11);
  for(const y of [14,17,20,23,26,28])drop(j,y);
  align(j,104.55);
  expect(foot(j),j.status()).toBe(28);
  j.tick(16,'down');
  j.until(()=>j.p.def.id===BAT_HALL,65);
  j.tick(20);
  expect([foot(j),j.p.hp,s.deaths],j.status()).toEqual([3,5,0]);
  return j;
}
function hallFloor(j:Walker){
  drop(j,6);drop(j,9);drop(j,11);
}
function roofReturn(j:Walker){
  align(j,164.5);
  jump(j,164.5,9);jump(j,164.5,6);jump(j,164.5,3);
  j.tick(2);
  j.until(()=>j.p.def.id===caveMouth.id,34,'jump');
  j.tick(26);
  expect([foot(j),j.p.hp,j.p.save.deaths],j.status()).toEqual([28,5,0]);
}
test('Bat Hall retains three earlier pairs and a separate west scheme gate',()=>{
  expect(checkRoomShape(batHall)).toEqual([]);
  expect([batHall.x,batHall.y,batHall.footprint]).toEqual([-21,12,['001111','111001']]);
  const routes=[
    [batHall,caveMouth,5,-1,3,false], [caveMouth,batHall,3,2,3,false],
    [batHall,maze,6,1,4,false], [maze,batHall,-1,0,4,false],
    [batHall,crystalWalk,6,0,4,true], [crystalWalk,batHall,-1,2,4,true],
  ] as const;
  for(const [a,b,i,j,n,guarded] of routes){
    const mouths=previewOpenings(a,b,i,j);
    expect(mouths,a.id+' → '+b.id).toHaveLength(n);
    for(const m of mouths)expect(m.gates).toEqual(guarded?[BAT_CRYSTAL_GATE]:[]);
  }
  for(const mouths of [previewOpenings(batHall,trailMarks,-1,1),previewOpenings(trailMarks,batHall,3,0)]){
    expect(mouths).toHaveLength(4);
    expect(mouths.every(m=>m.gates.length===1&&m.gates[0]===FANN_TRAIL.quest)).toBe(true);
  }
  for(const b of boundaries(batHall))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    const open=x===179&&((y>=6&&y<=10)||(y>=23&&y<=27))||y===0&&x>=163&&x<=166||x===0&&y>=23&&y<=27;
    expect(batHall.rows[y][x],x+','+y).toBe(open?'.':'#');
  }
});
test('real Cave Mouth samovar to new shaft and native reciprocal landing with no abilities',()=>{
  const j=fromMouth();hallFloor(j);
  roofReturn(j);
  expect([j.p.save.abilities,j.p.save.collected,j.wetFrames()],j.status()).toEqual([[],[],0]);
});
test('d244 is the lower grounded Maze lane and works independently of the upper grille',()=>{
  const j=fromMouth();hallFloor(j);align(j,156.8);
  for(const y of [14,17,20,23,26,28])drop(j,y);
  j.until(()=>j.p.def.id===maze.id,250,'right');
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  j.until(()=>j.x()>4,50,'right');
  j.until(()=>j.p.def.id===BAT_HALL,70,'left');
  expect([foot(j),j.p.hp],j.status()).toEqual([28,5]);
  align(j,156.8);
  for(const y of [26,23,20,17,14,11])jump(j,156.8,y);
  roofReturn(j);
});
test('e677/e678 need both proofs on each actual upper face, with physical Crystal collar and real return',()=>{
  for(const opt of [{double:false,echo:true},{double:true,echo:false},{double:true,echo:true}]){
    const s=newSave();
    if(opt.double)s.abilities=['double'];
    if(opt.echo)s.flags.fann_echo_addressed=1;
    const open=opt.double&&opt.echo;
    const j=fixture(s,BAT_HALL,172.5,10.375,false);
    j.tick(85,'right');
    expect(j.p.def.id,j.status()).toBe(open?crystalWalk.id:BAT_HALL);
    if(open)expect(foot(j),j.status()).toBe(45);
    else expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===BAT_CRYSTAL_GATE&&e.solid.active)).toBe(true);
    const c=fixture(s,crystalWalk.id,6.5,44.375,false);
    c.tick(65,'left');
    expect(c.p.def.id,c.status()).toBe(open?BAT_HALL:crystalWalk.id);
    if(open)expect(foot(c),c.status()).toBe(11);
    else expect(c.p.ents.some(e=>e instanceof Gate&&e.flag===BAT_CRYSTAL_GATE&&e.solid.active)).toBe(true);
  }
});
function towardVadim(j:Walker){
  walk(j,129.55);
  expect(j.p.ents.some(e=>e instanceof Bat&&e.state===1)).toBe(true);
  j.tick(11,'left','jump');j.tick(31,'left');
  expect(foot(j),j.status()).toBe(11);
  walk(j,76.65);j.tick(3);
  expect(j.p.hp,j.status()).toBe(5);
  for(const y of [14,17,20,23,26,28])drop(j,y);
  align(j,31.5);
  j.tick(250);
  expect([foot(j),j.p.hp,j.p.save.abilities,j.p.save.flags['q:fann_trail']],j.status()).toEqual([28,5,[],undefined]);
  expect(j.p.ents.filter(e=>e instanceof Bat&&!e.dead)).toHaveLength(3);
  expect(j.p.save.collected).not.toContain(BAT_PURSE);
}
test('native No-Light trip from Cave Mouth passes three live roosts to the genuinely quiet refuge',()=>{
  const j=fromMouth();hallFloor(j);towardVadim(j);
  expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===FANN_TRAIL.quest&&e.solid.active)).toBe(true);
  align(j,76.35);
  for(const y of [26,23,20,17,14,11])jump(j,76.35,y);
  walk(j,124.65);
  j.tick(12,'right','jump');j.tick(35,'right');
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  roofReturn(j);
});
test('native Maze ingress leads to Vadim and the old +5 behind an intentional drop, without awarding a Mine letter',()=>{
  const s=newSave();s.flags[SOGD_PUBLIC]=1;
  const j=fixture(s,maze.id,6.5,10.375,false);
  j.until(()=>j.p.def.id===BAT_HALL,100,'left');
  align(j,156.8);
  for(const y of [26,23,20,17,14,11])jump(j,156.8,y);
  towardVadim(j);
  align(j,14.6);expect(foot(j),j.status()).toBe(28);
  j.tick(16,'down');j.tick(25);expect(foot(j),j.status()).toBe(31);
  expect([...s.collected,s.coins],j.status()).toEqual([0]);
  align(j,9.5);
  j.tick(1,'attack');j.tick(30);
  expect([s.coins,s.collected,s.flags['qi:let_spelunker']],j.status()).toEqual([5,[BAT_PURSE],undefined]);
  const old=deserialize(j.recorded.at(-1)!);
  expect(old.collected).toEqual([BAT_PURSE]);
  align(j,16.4);jump(j,20.1,28);
  expect([j.p.hp,s.deaths],j.status()).toEqual([5,0]);
  const resumed=fixture(old,BAT_HALL);
  expect([old.coins,old.collected,resumed.p.ents.some(e=>e instanceof CoinCache&&e.key===BAT_PURSE)]).toEqual([5,[BAT_PURSE],false]);
});

test('Crystal old upper berth connects physically through its protected ledge to the newly gated lower collar',()=>{
  const s=newSave();s.abilities=['double'];s.flags.fann_echo_addressed=1;s.flags[SOGD_PUBLIC]=1;
  const j=fixture(s,crystalWalk.id);
  expect([foot(j),j.x()],j.status()).toEqual([28,6.5]);
  align(j,16.5);
  for(const y of [31,34,37,40,43,46])drop(j,y);
  align(j,13.55);
  jump(j,11.8,45);
  j.until(()=>j.p.def.id===BAT_HALL,100,'left');
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  j.tick(30,'left');j.until(()=>j.p.def.id===crystalWalk.id,100,'right');
  expect(foot(j),j.status()).toBe(45);
  align(j,16.3);
  expect(foot(j),j.status()).toBe(46);
  expect(j.p.hp,j.status()).toBe(5);
});

test('upper western abutment stays walkable when a capable player presses into the rock edge',()=>{
  const s=newSave();
  s.abilities=['dash','pogo','wall','swim','light'];
  s.flags[SOGD_PUBLIC]=1;
  // Begin on the real upper board before the old one-tile shaft, not
  // inside it. Every subsequent move is actual Player/Input.
  const j=fixture(s,BAT_HALL,66.5,10.375,false);
  j.tick(65,'left');
  expect([j.p.def.id,foot(j),j.p.player.onGround],j.status()).toEqual([BAT_HALL,11,true]);
  expect(j.x(),j.status()).toBeLessThan(62);
  j.tick(24,'left','jump');j.tick(25);
  expect(foot(j),j.status()).toBe(11);
  walk(j,70.5);
  expect([foot(j),j.p.hp,s.deaths],j.status()).toEqual([11,5,0]);
});
