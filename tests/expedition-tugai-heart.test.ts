import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {deserialize,newSave,serialize} from '../src/game/save';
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
function fixture(save=newSave(),room='t_poplars',px=6.5,py=10.375,checkpoint=true){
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


import {Albasty} from '../src/game/entities/bosses2';
import {Gate} from '../src/game/entities/mech';
import {CoinCache,Upgrade} from '../src/game/entities/items';
import {TUGAI_HEART_COINS,TUGAI_HEART_VESSEL} from '../src/world/tugai-heart-route';

function seam(s=newSave()){
  const j=fixture(s,'t_oxbow',76.5,29.375,false);j.tick(10);
  align(j,88.5);
  expect([foot(j),j.p.hp],j.status()).toEqual([30,5]);
  jump(j,93.5,28);
  j.until(()=>j.p.def.id==='t_heart',270,'right');j.tick(14);
  expect([foot(j),j.p.hp,j.p.lockedDoors],j.status()).toEqual([11,5,false]);
  return j;
}
test('Oxbow elevated shelf reaches Heart and returns before Albasty wakes',()=>{
  for(const dash of [false,true]){
    const s=newSave();if(dash)s.abilities=['dash'];
    const j=seam(s);
    const boss=j.p.ents.find(e=>e instanceof Albasty)!;
    walk(j,43.5);j.tick(36);
    expect([foot(j),boss.awake,boss.touchDamage,j.p.hp],j.status()).toEqual([11,false,0,5]);
    if(dash){j.tick(1,'left','dash');expect(j.p.player.state).toBe('dash');}
    j.until(()=>j.p.def.id==='t_oxbow',350,'left');j.tick(8);
    expect([foot(j),j.p.hp,s.collected],j.status()).toEqual([28,5,[]]);
    walk(j,86.5);j.tick(25);
    expect([foot(j),j.p.hp],j.status()).toEqual([30,5]);
  }
},25000);

function wake(j:Walker){
  const b=j.p.ents.find(e=>e instanceof Albasty)!;
  j.until(()=>b.awake,520,'right');j.tick(3);
  expect([foot(j),j.p.lockedDoors,j.p.hp],j.status()).toEqual([15,true,5]);
  return b;
}
test('actual red lunge can be passed above native pool followed by grounded sword counter',()=>{
  const j=seam(),b=wake(j);
  align(j,62.5);jump(j,65.5,12);
  j.until(()=>b.state===1&&b.windup>0,500);
  expect(b.windup).toBe(34);
  j.until(()=>b.state===6,230);
  expect([foot(j),j.p.hp],j.status()).toEqual([12,5]);
  const hp=b.hp;
  j.until(()=>Math.abs(j.x()-b.cx/TILE)<1.8&&foot(j)===15,120,'left');
  for(let n=0;n<70&&b.hp===hp;n++){
    const d=b.cx/TILE-j.x(),dir=d>=0?'right':'left';
    const actions:Action[]=[];
    if(Math.abs(d)>1.45||Math.abs(d)>.75&&Math.sign(d)!==j.p.player.facing)actions.push(dir);
    if(Math.abs(d)<2.2&&n%9===0)actions.push('attack');
    j.tick(1,...actions);
  }
  expect(b.hp,j.status()).toBeLessThan(hp);
},25000);

test('minimal kit genuinely defeats Albasty, explores the old receipts and returns',()=>{
  const s=newSave(),j=seam(s),b=wake(j);
  let elapsed=0;
  const face=(d:number):Action=>d>=0?'right':'left';
  for(;elapsed<15000&&s.flags['boss:albasty']!==1&&j.p.hp>0;elapsed++){
    const a:Action[]=[],d=b.cx/TILE-j.x();
    // Stay on the stone outside the active arc. Attack only the low,
    // grounded recovery and give time after the reactive wind-up.
    if(b.state===6&&b.dyingT===0&&b.retortT===0){
      if(Math.abs(d)>1.45||(Math.abs(d)>.75&&Math.sign(d)!==j.p.player.facing))a.push(face(d));
      if(Math.abs(d)<2.2&&foot(j)>=14.9&&elapsed%9===0)a.push('attack');
    }else if(b.dyingT===0){
      const side=j.x()<77?57.5:95;
      if(Math.abs(j.x()-side)>.35)a.push(face(side-j.x()));
    }
    j.tick(1,...a);
  }
  expect(b.phase).toBe(3);
  expect(s.flags['boss:albasty'],j.status()).toBe(1);
  expect([s.bosses,j.p.lockedDoors,s.abilities],j.status()).toEqual([['albasty'],false,[]]);
  align(j,67.5);jump(j,71.5,14);
  walk(j,125.5,620);j.tick(18);
  expect([foot(j),j.p.hp],j.status()).toEqual([15,5]);
  for(const f of [18,21,24,27]){
    j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.player.onGround&&foot(j)===f,60);
  }
  walk(j,134.5);j.tick(18);
  expect([foot(j),j.p.hp,s.collected.includes(TUGAI_HEART_COINS),s.collected.includes(TUGAI_HEART_VESSEL)],j.status()).toEqual([29,5,true,true]);
  align(j,127.5);for(const f of [27,24,21,18,15])jump(j,127.5,f);
  walk(j,79.5,400);j.tick(16);
  jump(j,74.5,14);
  align(j,59.5);jump(j,52.5,13);align(j,51.5);jump(j,46.5,11);
  j.until(()=>j.p.def.id==='t_oxbow',430,'left');j.tick(8);
  expect([foot(j),j.p.hp],j.status()).toEqual([28,5]);
},35000);

test('closed arena stays sealed and a real hit retries from the Oxbow checkpoint',()=>{
  const s=newSave();s.room=s.saveId='t_oxbow';s.flags['q:tugai_survey']=1;
  const j=seam(s),b=wake(j);
  const retreat=j.p.ents.find(e=>e instanceof Gate&&e.flag==='boss:albasty') as Gate;
  const treasure=j.p.ents.find(e=>e instanceof Gate&&e.flag==='all:boss:albasty') as Gate;
  expect([retreat.solid.active,treasure.solid.active]).toEqual([true,true]);
  j.tick(40,'left','jump');
  expect(j.x(),j.status()).toBeGreaterThan(53);
  expect(j.p.def.id).toBe('t_heart');
  align(j,67.5);jump(j,73.5,14);
  j.p.hp=1; // wounded fixture; the real lunge must trigger damage and death
  j.until(()=>j.p.def.id==='t_oxbow'&&j.p.hp===5,900);
  j.tick(15);
  expect([b.awake,s.deaths,foot(j),j.p.lockedDoors,s.flags['boss:albasty'],s.bosses,s.collected],j.status()).toEqual([true,1,5,false,undefined,[],[]]);
},25000);

test('old independent receipts are not reissued; a recognized list-only win opens the real door',()=>{
  for(const oldKey of [TUGAI_HEART_COINS,TUGAI_HEART_VESSEL]){
    const s=newSave();s.bosses=['albasty'];s.flags['boss:albasty']=-1;s.collected=[oldKey];s.coins=55;s.lightMax=6;
    const j=seam(s);
    expect(j.p.ents.some(e=>e instanceof Albasty)).toBe(false);
    const gate=j.p.ents.find(e=>e instanceof Gate&&e.flag==='all:boss:albasty') as Gate;
    expect(gate.solid.active).toBe(false);
    const lights=vi.spyOn(j.p.lightLayer,'add');
    for(const item of j.p.ents.filter(e=>e instanceof CoinCache||e instanceof Upgrade))item.lights(j.p);
    expect(lights).not.toHaveBeenCalled();
    s.room=s.saveId='t_heart';
    const continued=fixture(deserialize(serialize(s)),'t_heart');continued.tick(14);
    expect([continued.p.def.id,foot(continued),continued.p.hp,continued.p.save.coins,continued.p.save.lightMax],continued.status())
      .toEqual(['t_heart',11,5,55,6]);
    expect(continued.p.save.collected).toEqual([oldKey]);
    continued.until(()=>continued.p.def.id==='t_oxbow',130,'left');
    expect(continued.p.hp).toBe(5);
    const restored=fixture(deserialize(serialize(s)),'t_heart',134.5,28.375,false);
    restored.tick(6);
    expect(restored.p.ents.filter(e=>e instanceof CoinCache||e instanceof Upgrade)).not.toContainEqual(expect.objectContaining({key:oldKey}));
    expect(restored.p.save.flags['boss:albasty']).toBe(-1);
    expect(restored.p.save.bosses).toEqual(['albasty']);
  }
},25000);

test('exact live east aperture has no ability requirement and Heart has no future hole',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const {T}=await import('../src/engine/tilemap');
  const heart=EXPEDITION.find(x=>x.id==='t_heart')!,oxbow=EXPEDITION.find(x=>x.id==='t_oxbow')!;
  expect([heart.x,heart.y,heart.footprint]).toEqual([15,13,['11111','00001']]);
  const {map}=parseRoom(heart);
  for(const b of boundaries(heart))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),x+','+y).toBe(x===0&&y>=6&&y<=10?T.EMPTY:T.SOLID);
  }
  for(const seams of [previewOpenings(oxbow,heart,4,1),previewOpenings(heart,oxbow,-1,0)]){
    expect(seams).toHaveLength(4);
    expect(seams.every(s=>!s.verticalTravel&&s.gates.length===0)).toBe(true);
  }
});
