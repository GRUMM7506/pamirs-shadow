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


import {T} from '../src/engine/tilemap';
import {Hopper} from '../src/game/entities/enemies';
import {CoinCache,Upgrade} from '../src/game/entities/items';
import {TUGAI_DEN_HEART} from '../src/world/tugai-den-route';
import {TUGAI_POPLAR_PURSES} from '../src/world/tugai-poplar-route';

function drop(j:Walker,floor:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===floor,68);
}
function enterGrove(j:Walker){
  align(j,141.5);
  for(const f of [31,34,37,40,43])drop(j,f);
  align(j,142.5);
  for(const f of [46,49,52,55,58])drop(j,f);
  walk(j,134.5);j.tick(22);
  expect([foot(j),j.p.hp],j.status()).toEqual([61,5]);
  align(j,104.5);
  j.until(()=>j.p.player.onGround&&foot(j)===64,45);
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id==='t_poplars',75);j.tick(24);
}
function exitGrove(j:Walker){
  align(j,74.5);
  for(const f of [5,2])if(foot(j)>f)jump(j,74.5,f);
  j.tick(1);
  j.until(()=>j.p.def.id==='t_reeds',45,'jump');j.tick(25);
}
test('native ordinary descent from the actual Reed Sea bank and dry return',()=>{
  const s=newSave();
  const j=fixture(s,'t_camp',24.5,10.375,false);j.tick(10);
  j.until(()=>j.p.def.id==='t_reeds',250,'left');j.tick(10);
  expect(foot(j)).toBe(28);
  enterGrove(j);
  expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual(['t_poplars',2,5]);
  expect(s.collected).toEqual([]);
  exitGrove(j);
  expect(j.p.def.id,j.status()).toBe('t_reeds');
  if(foot(j)>61){align(j,104.5);jump(j,108.5,61);}
  expect(foot(j),j.status()).toBe(61);
  align(j,142.5);
  for(const f of [58,55,52,49,46,43,40,37,34,31,28])jump(j,142.5,f);
  j.until(()=>j.p.def.id==='t_camp',90,'right');j.tick(8);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  expect(s.collected).toEqual([]);
},35000);

test('shallow mud is physically wet and ordinary movement returns to the dry bank',()=>{
  const j=fixture(newSave(),'t_poplars',45.5,30.375,false);j.tick(12);
  expect([foot(j),j.p.player.inWater,j.p.hp],j.status()).toEqual([32,true,5]);
  expect(j.p.player.air).toBe(600);
  align(j,52.5);jump(j,54.5,30);jump(j,56.5,28);
  expect([j.p.player.inWater,j.p.hp],j.status()).toEqual([false,5]);
},30000);

test('voluntary search reveals only the two historic +5 purses; old keys preserve partial receipts',()=>{
  for(const prior of [false,true]){
    const s=newSave();s.coins=50;
    if(prior)s.collected=[TUGAI_POPLAR_PURSES[0].key];
    const j=fixture(s,'t_poplars',33.5,27.375,false);j.tick(12);
    const loot=j.p.ents.filter(e=>e instanceof CoinCache);
    expect(loot).toHaveLength(prior?1:2);
    const lights=vi.spyOn(j.p.lightLayer,'add');
    for(const p of loot){p.lights(j.p);p.onHit(j.p);}
    expect(lights).not.toHaveBeenCalled();
    expect(s.coins).toBe(50);
    walk(j,16.5);j.tick(18);
    expect(s.coins,j.status()).toBe(prior?55:60);
    expect(s.collected.filter(k=>TUGAI_POPLAR_PURSES.some(p=>p.key===k))).toEqual(TUGAI_POPLAR_PURSES.map(p=>p.key));
    const r=fixture(deserialize(serialize(s)),'t_poplars',16.5,27.375,false);r.tick(14);
    expect(r.p.ents.filter(e=>e instanceof CoinCache)).toHaveLength(0);
    expect(r.p.save.coins).toBe(s.coins);
    // Walk the old shelf all the way back, including the mouth of the new
    // shaft. Only deliberate Down may leave this level.
    const feet:number[]=[];
    for(let i=0;i<220&&j.x()<40.5;i++){
      j.tick(1,'right');feet.push(foot(j));
    }
    expect(j.x(),j.status()).toBeGreaterThanOrEqual(40.5);
    expect([...new Set(feet)],j.status()).toEqual([28]);
    expect([j.p.hp,j.p.player.inWater],j.status()).toEqual([5,false]);
  }
},25000);

test('Hopper gives a true windup before the leap, and backing on the dry root stays safe',()=>{
  const j=fixture(newSave(),'t_poplars',40.5,25.375,false);j.tick(70);
  const hopper=j.p.ents.find(e=>e instanceof Hopper)!;
  expect(hopper.windup).toBe(0);
  j.until(()=>hopper.windup===24,48,'right');
  expect(j.p.hp).toBe(5);
  walk(j,40.5);j.tick(52);
  expect([j.p.hp,hopper.dead],j.status()).toEqual([5,false]);
  expect(hopper.cx/TILE).toBeGreaterThanOrEqual(43);
},25000);

test('the new Den seam accepts native walking and Dash without disturbing the old purses',()=>{
  for(const dash of [false,true]){
    const s=newSave();
    if(dash)s.abilities=['dash'];
    const j=fixture(s,'t_poplars',11.5,22.375,false);j.tick(8);
    expect(foot(j),j.status()).toBe(23);
    align(j,5.5);
    expect(foot(j),j.status()).toBe(25);
    drop(j,28);
    if(dash){j.tick(2);j.tick(1,'left','dash');expect(j.p.player.state).toBe('dash');}
    j.until(()=>j.p.def.id==='t_den',95,'left');j.tick(18);
    expect([foot(j),j.p.hp,j.p.lockedDoors],j.status()).toEqual([11,5,false]);
    j.until(()=>j.p.def.id==='t_poplars',120,'right');j.tick(10);
    expect([foot(j),j.p.hp,s.collected,s.coins],j.status()).toEqual([28,5,[],0]);
  }
},25000);

test('the old Boar receipt lets a real walker reach the supported shard inside cover only',()=>{
  const s=newSave();s.bosses=['boar'];
  const j=fixture(s,'t_poplars',6.5,27.375,false);j.tick(10);
  j.until(()=>j.p.def.id==='t_den',95,'left');j.tick(12);
  const item=j.p.ents.find((e):e is Upgrade=>e instanceof Upgrade)!;
  expect(item.key).toBe(TUGAI_DEN_HEART);
  const glow=vi.spyOn(j.p.lightLayer,'add');
  item.lights(j.p);
  expect(glow).not.toHaveBeenCalled();
  expect(s.heartShards).toBe(0);
  walk(j,15.5,650);j.tick(25);
  expect([foot(j),j.p.hp,s.heartShards,s.collected],j.status()).toEqual([15,5,1,[TUGAI_DEN_HEART]]);
},25000);

test('the Den path goes above, not through, the original cache wall',()=>{
  const s=newSave();s.abilities=['dash'];
  const j=fixture(s,'t_poplars',24.5,27.375,false);j.tick(10);
  j.tick(130,'left');j.tick(3);j.tick(1,'left','dash');j.tick(52,'left');
  expect([j.p.def.id,j.p.hp,j.p.map.get(10,25)],j.status()).toEqual(['t_poplars',5,T.SOLID]);
},25000);

test('valid old Tugai quest checkpoint retains balance, receipts and safe footing, invalid address uses the Reed fallback',async()=>{
  const {reedSeaCheckpoint}=await import('../src/world/expedition-reed-sea');
  for(const valid of [false,true]){
    const s=newSave();s.room=s.saveId='t_poplars';s.coins=117;s.collected=[TUGAI_POPLAR_PURSES[1].key];
    if(valid)s.flags['q:tugai_survey']=1;
    const prior=reedSeaCheckpoint(s);
    const j=fixture(deserialize(serialize(s)),'t_poplars');j.tick(14);
    expect(j.p.def.id,j.status()).toBe(valid?'t_poplars':prior);
    if(valid)expect([foot(j),j.p.hp],j.status()).toEqual([5,5]);
    expect(j.p.save).toMatchObject({coins:117,collected:s.collected,flags:s.flags,abilities:[]});
  }
});

test('live grove has exact narrow map faces and preserves the precise reciprocal Reed geometry',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,checkRoomShape,parseRoom}=await import('../src/world/room');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const get=(id:string)=>EXPEDITION.find(r=>r.id===id);
  const d=get('t_poplars')!,reeds=get('t_reeds')!,den=get('t_den')!,oxbow=get('t_oxbow')!,{map,ents}=parseRoom(d);
  expect([d.x,d.y,d.footprint]).toEqual([10,9,['0111','1100','0111']]);
  expect(checkRoomShape(d)).toEqual([]);
  for(const b of boundaries(d))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),`${x},${y}`).toBe((x>=73&&x<=76&&y===0)||(x===119&&y>=6&&y<=10)||(x===0&&y>=23&&y<=27)||(y===50&&x>=43&&x<=46)?T.EMPTY:T.SOLID);
  }
  expect(ents.filter(e=>e.type==='enemy')).toMatchObject([{kind:'hopper',x:51,y:25}]);
  expect(ents.filter(e=>e.type==='coins').map(e=>e.key)).toEqual(TUGAI_POPLAR_PURSES.map(p=>p.key));
  expect(ents.some(e=>e.type==='secret'||e.type==='save')).toBe(false);
  for(const seam of [previewOpenings(d,oxbow,1,3),previewOpenings(oxbow,d,0,-1)]){
    expect(seam).toHaveLength(3);
    expect(seam.every(s=>s.verticalTravel&&s.gates.length===0)).toBe(true);
  }
  for(const seam of [previewOpenings(d,den,-1,1),previewOpenings(den,d,3,0)]){
    expect(seam).toHaveLength(4);
    expect(seam.every(s=>!s.verticalTravel&&s.gates.length===0)).toBe(true);
  }
  for(const seam of [previewOpenings(reeds,d,3,4),previewOpenings(d,reeds,2,-1)]){
    expect(seam).toHaveLength(3);
    expect(seam.every(s=>s.verticalTravel&&s.gates.length===0)).toBe(true);
  }
});

test('from the real north landing use the rooted dry shelf, optionally wade then recover on either bank',()=>{
  const j=fixture(newSave(),'t_poplars',74.5,1.375,false);j.tick(10);
  expect(foot(j),j.status()).toBe(2);
  drop(j,5);drop(j,8);
  for(const [x,f] of [[65.5,11],[51.5,14],[45.5,17]] as const){
    walk(j,x);j.tick(22);
    expect(foot(j),j.status()).toBe(f);
  }
  align(j,42.5);
  for(const f of [20,23,26])if(foot(j)<f)drop(j,f);
  expect([j.p.player.inWater,j.p.hp],j.status()).toEqual([false,5]);
  // Deliberate miss: the root still remains overhead when the hero enters the soft bed.
  walk(j,45.5);j.tick(1,'down','jump');j.until(()=>foot(j)===32&&j.p.player.onGround,45);
  expect([foot(j),j.p.player.inWater,j.p.hp],j.status()).toEqual([32,true,5]);
  align(j,52.5);jump(j,54.5,30);jump(j,56.5,28);
  expect(j.p.hp).toBe(5);
  // An intentional wade can also leave to the original side without Wings.
  const back=fixture(newSave(),'t_poplars',47.5,30.375,false);back.tick(14);
  align(back,44.7);jump(back,43.5,30);jump(back,40.5,28);
  expect([back.p.player.inWater,back.p.hp],back.status()).toEqual([false,5]);
},35000);
