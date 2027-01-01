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


import {Fish} from '../src/game/entities/enemies';
import {CoinCache,Upgrade} from '../src/game/entities/items';
import {TUGAI_OXBOW_COINS,TUGAI_OXBOW_SECRET,TUGAI_OXBOW_VESSEL} from '../src/world/tugai-oxbow-route';

function drop(j:Walker,floor:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===floor,68);
}
function approach(j:Walker){
  align(j,37.5);
  for(const f of [31,34,37,40,43])drop(j,f);
  align(j,44.5);
  drop(j,46);drop(j,49);
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id==='t_oxbow',65);j.tick(15);
  expect([foot(j),j.p.hp],j.status()).toEqual([2,5]);
}
function downBank(j:Walker){for(const f of [5,8,11,14,17,20,23])drop(j,f);walk(j,22.5);j.tick(18);}
function upBank(j:Walker){
  align(j,14.5);for(const f of [23,20,17,14,11,8,5,2])jump(j,14.5,f);
}
test('out-and-back dry path in a real ungated native seam, ordinary jumps only',()=>{
  const s=newSave(),j=fixture(s,'t_poplars',42.5,27.375,false);j.tick(12);
  approach(j);downBank(j);
  expect([foot(j),j.p.hp],j.status()).toEqual([26,5]);
  walk(j,60.5);j.tick(12);
  expect([foot(j),s.collected,s.coins],j.status()).toEqual([26,[],0]);
  upBank(j);j.tick(2);j.until(()=>j.p.def.id==='t_poplars',55,'jump');j.tick(20);
  expect([foot(j),j.p.hp],j.status()).toEqual([49,5]);
  for(const f of [46,43])if(foot(j)>f)jump(j,44.5,f);
  align(j,37.5);for(const f of [40,37,34,31,28])jump(j,37.5,f);
  expect([foot(j),s.collected,j.p.hp],j.status()).toEqual([28,[],5]);
},25000);

test('wet route and old air island vessel',()=>{
  const s=newSave();s.abilities=['swim'];
  const j=fixture(s,'t_poplars',42.5,27.375,false);j.tick(10);approach(j);downBank(j);
  const fish=j.p.ents.find(e=>e instanceof Fish)!;
  j.tick(70);expect(fish.windup).toBe(0);
  const item=j.p.ents.find(e=>e instanceof Upgrade)!;
  const glow=vi.spyOn(j.p.lightLayer,'add');item.lights(j.p);expect(glow).not.toHaveBeenCalled();
  align(j,39.5);
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.player.inWater,35);
  j.until(()=>fish.windup>0,65,'right');
  expect(fish.windup).toBe(22);
  j.until(()=>j.x()>45.5,120,'right','up');
  j.tick(20);
  expect([foot(j),j.p.player.inWater,j.p.hp,j.p.player.air],j.status()).toEqual([30,false,5,600]);
  walk(j,48.5);j.tick(20);
  expect(s.collected).toEqual([TUGAI_OXBOW_VESSEL]);
  expect(s.lightMax).toBe(newSave().lightMax+1);
  j.until(()=>j.x()>=54.9,70,'right','up');
  j.tick(4);j.tick(10,'up','jump');j.tick(2);
  j.tick(25,'up','jump');
  j.until(()=>!j.p.player.inWater&&foot(j)===26,65);
  expect(j.p.hp).toBe(5);
},25000);

test('lower real dry route and hidden coin cache',()=>{
  const s=newSave(),j=fixture(s,'t_poplars',42.5,27.375,false);j.tick(10);approach(j);downBank(j);
  walk(j,64.5);j.tick(20);
  expect(foot(j),j.status()).toBe(28);
  walk(j,76.5);j.tick(20);
  expect(foot(j),j.status()).toBe(30);
  walk(j,97.5);j.tick(20);
  expect(foot(j),j.status()).toBe(31);
  for(const f of [34,37,40,43,46]){
    align(j,101.5);if(foot(j)<f)drop(j,f);
  }
  const purse=j.p.ents.find(e=>e instanceof CoinCache)!;
  const glow=vi.spyOn(j.p.lightLayer,'add');purse.lights(j.p);purse.onHit(j.p);
  expect(glow).not.toHaveBeenCalled();expect(s.coins).toBe(0);
  walk(j,112.5);j.tick(20);
  expect([s.coins,s.collected.includes(TUGAI_OXBOW_COINS),s.collected.includes(TUGAI_OXBOW_SECRET),s.collected.includes(TUGAI_OXBOW_VESSEL)],j.status()).toEqual([40,true,true,false]);
  align(j,106.5);
  for(const [x,f] of [[105.5,46],[104.5,43],[103.5,40],[102.5,37],[101.5,34],[100.5,31]] as const)if(foot(j)>f)jump(j,x,f);
  expect([foot(j),j.p.hp],j.status()).toEqual([31,5]);
  align(j,94.5);jump(j,90.5,30);
  align(j,74.5);jump(j,71.5,28);
  align(j,64.5);jump(j,60.5,26);
  upBank(j);j.tick(2);j.until(()=>j.p.def.id==='t_poplars',55,'jump');
  const recovered=fixture(deserialize(serialize(s)),'t_oxbow',112.5,46.375,false);recovered.tick(20);
  expect(recovered.p.ents.some(e=>e instanceof CoinCache)).toBe(false);
  expect(recovered.p.save.coins).toBe(40);
},25000);


test('right pool holds real low air, then the other bank can enter the refuge',()=>{
  const s=newSave();s.abilities=['swim'];
  const j=fixture(s,'t_poplars',42.5,27.375,false);j.tick(10);approach(j);downBank(j);
  align(j,54.5);j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.air<500,180,'down');
  expect(j.p.player.inWater).toBe(true);
  j.until(()=>foot(j)<30,85,'up');
  j.until(()=>j.x()<51.4,85,'left');
  j.until(()=>foot(j)>=29.4,50,'down');
  j.until(()=>j.x()<49.9,85,'left');j.tick(35);
  expect([foot(j),j.p.player.inWater,j.p.player.air,j.p.hp],j.status()).toEqual([30,false,600,5]);
  walk(j,48.5);j.tick(18);
  expect(s.collected).toEqual([TUGAI_OXBOW_VESSEL]);
  // The optional bay joins the same dry lane after resurfacing.
  j.until(()=>j.x()>=54.9,70,'right','up');
  j.tick(4);j.tick(10,'up','jump');j.tick(2);j.tick(25,'up','jump');
  j.until(()=>!j.p.player.inWater&&foot(j)===26,65);
  expect([j.p.hp,j.p.player.air],j.status()).toEqual([5,600]);
});

test('the live three Oxbow seams are exact and Willow only opens with genuine Double',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const {makeTugaiOxbow}=await import('../src/world/expedition-tugai-oxbow');
  const {roomInfos}=await import('../src/ui/worldmap');
  const {T}=await import('../src/engine/tilemap');
  const r=EXPEDITION.find(e=>e.id==='t_oxbow')!;
  expect([r.x,r.y,r.footprint]).toEqual([11,12,['1000','1111','0001']]);
  const {map}=parseRoom(r),closed=parseRoom(makeTugaiOxbow(true,true)).map;
  for(const b of boundaries(r))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    const existing=(y===0&&x>=13&&x<=16)||(x===119&&y>=23&&y<=27);
    const willow=y===50&&x>=103&&x<=106;
    expect(map.get(x,y),[x,y].join()).toBe(existing||willow?T.EMPTY:T.SOLID);
    expect(closed.get(x,y),[x,y].join()).toBe(existing?T.EMPTY:T.SOLID);
  }
  expect(roomInfos().get(r.id)?.hintedSecrets).toEqual([]);
  for(const full of [false,true]){
    const s=newSave();
    if(full)s.abilities=['double'];
    const w=fixture(s,'t_oxbow',104.5,45.375,false);w.tick(14);
    w.until(()=>w.p.player.onGround&&foot(w)===48,100,'down');w.tick(3);
    w.until(()=>full?w.p.def.id==='t_willow':w.p.player.onGround&&foot(w)===50,90,'down');
    expect(w.p.def.id).toBe(full?'t_willow':r.id);
    expect([w.p.hp,w.p.save.collected,w.p.save.flags['boss:albasty']]).toEqual([5,[],undefined]);
  }
});


test('archival Oxbow receipts survive safe Continue without resupplying items',async()=>{
  const {reedSeaCheckpoint}=await import('../src/world/expedition-reed-sea');
  for(const valid of [false,true]){
    const s=newSave();s.room=s.saveId='t_oxbow';s.coins=91;s.lightMax=7;
    s.collected=[TUGAI_OXBOW_COINS,TUGAI_OXBOW_SECRET,TUGAI_OXBOW_VESSEL];
    if(valid)s.flags['q:tugai_survey']=1;
    const j=fixture(deserialize(serialize(s)),'t_oxbow');j.tick(14);
    expect(j.p.def.id,j.status()).toBe(valid?'t_oxbow':reedSeaCheckpoint(s));
    if(valid){
      expect([foot(j),j.p.hp],j.status()).toEqual([5,5]);
      expect(j.p.ents.some(e=>e instanceof CoinCache||e instanceof Upgrade)).toBe(false);
    }
    expect(j.p.save).toMatchObject({coins:91,lightMax:7,flags:s.flags,abilities:[],collected:s.collected});
  }
});

test('real depleted air returns a wounded swimmer to the genuine Grove checkpoint',()=>{
  const s=newSave();s.abilities=['swim'];s.room=s.saveId='t_poplars';s.flags['q:tugai_survey']=1;
  const j=fixture(s,'t_poplars',42.5,27.375,false);j.tick(10);approach(j);downBank(j);
  align(j,54.5);j.p.hp=1; // wounded fixture; never call damage, death or room transfer
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id==='t_poplars'&&j.p.hp===5,1300,'down');
  j.tick(15);
  expect([s.deaths,s.collected,foot(j),j.p.player.air],j.status()).toEqual([1,[],5,600]);
},20000);
