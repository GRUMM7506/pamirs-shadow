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


import {Lamb,Sheep} from '../src/game/entities/flock';
import {ASHT_TRAIL_LAMB,ASHT_TRAIL_SECRET} from '../src/world/asht-trail-route';

function enter(j:Walker){
  j.until(()=>j.p.def.id==='a_trail',110,'left');
  expect([foot(j),j.p.hp],j.status()).toEqual([28,5]);
}
test('ordinary dry Pier walk hides the trail; deliberate ungated entry records its real old receipt and returns',()=>{
  const s=newSave(),j=fixture(s,'l_pier',37.5,10.375,false);j.tick(10);
  j.tick(24,'right');j.tick(12);
  expect([j.p.def.id,s.visited.includes('a_trail'),s.collected,s.flags[ASHT_TRAIL_LAMB]],j.status()).toEqual(['l_pier',false,[],undefined]);
  enter(j);
  expect(s.collected).toEqual([]);
  j.until(()=>s.collected.includes(ASHT_TRAIL_SECRET),90,'left');j.tick(8);
  expect(s.flags[ASHT_TRAIL_LAMB]).toBeUndefined();
  j.until(()=>j.p.def.id==='l_pier',100,'right');j.tick(8);
  expect([foot(j),j.p.hp,s.abilities],j.status()).toEqual([11,5,[]]);
  expect(s.collected).toEqual([ASHT_TRAIL_SECRET]);
},25000);

test('native terraces route to a grounded lamb, then return without abilities, payment or quests',()=>{
  const s=newSave();s.coins=50;
  const j=fixture(s,'l_pier',37.5,10.375,false);j.tick(10);
  enter(j);
  for(const [x,f] of [[161.5,31],[148.5,34],[141.5,37],[133.5,40],[126.5,43]] as const){
    walk(j,x);j.tick(22);
    if(foot(j)<f){j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.player.onGround&&foot(j)===f,70);}
    expect(foot(j),j.status()).toBe(f);
  }
  const lamb=j.p.ents.find(e=>e instanceof Lamb)!;
  expect(j.p.ents.filter(e=>e instanceof Sheep)).toHaveLength(2);
  walk(j,119.5);j.tick(6);
  expect(s.flags[ASHT_TRAIL_LAMB]).toBeUndefined();
  j.until(()=>s.flags[ASHT_TRAIL_LAMB]===1,35,'left');
  const initialX=lamb.x;
  j.tick(38);
  expect(lamb.x).toBeGreaterThan(initialX);
  expect(lamb.y+lamb.h).toBeLessThanOrEqual(43*TILE);
  expect(j.p.map.solidRect(lamb.x,lamb.y,lamb.w,lamb.h)).toBe(false);
  j.tick(45);
  expect(lamb.dead).toBe(true);
  expect([s.coins,s.flags['q:asht_water'],j.p.hp,s.abilities]).toEqual([50,undefined,5,[]]);
  for(const [from,to,f] of [[127.5,131.5,40],[136.5,138.5,37],[143.5,145.5,34],[148.5,151.5,31],[161.5,165.5,28]] as const){
    align(j,from);jump(j,to,f);
  }
  j.until(()=>j.p.def.id==='l_pier',135,'right');j.tick(8);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
},25000);

test('both authored false faces are dry, hide previews and never show a map secret hint',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const {roomInfos}=await import('../src/ui/worldmap');
  const {T}=await import('../src/engine/tilemap');
  const trail=EXPEDITION.find(r=>r.id==='a_trail')!,pier=EXPEDITION.find(r=>r.id==='l_pier')!;
  expect([trail.x,trail.y,trail.footprint,trail.secret]).toEqual([-19,-11,['110000','111111','100110'],true]);
  const {map,ents}=parseRoom(trail), pm=parseRoom(pier).map;
  for(const b of boundaries(trail))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),x+','+y).toBe(y>=23&&y<=27&&x===179?T.FAKE:y>=23&&y<=27&&x===0?T.EMPTY:T.SOLID);
  }
  expect(ents.filter(x=>x.type==='lamb')).toMatchObject([{id:'trail',x:116,y:42}]);
  expect(ents.filter(x=>x.type==='secret')).toMatchObject([{key:ASHT_TRAIL_SECRET,x:175,y:23,w:5,h:5,concealSense:true}]);
  expect(ents.some(e=>e.type==='gate'||e.type==='save'||e.type==='npc')).toBe(false);
  for(let y=6;y<=10;y++)expect(pm.get(30,y)).toBe(T.FAKE);
  expect([pm.get(30,5),pm.get(30,11),map.get(179,22),map.get(179,28)]).toEqual([T.SOLID,T.SOLID,T.SOLID,T.SOLID]);
  expect(previewOpenings(pier,trail,0,0)).toEqual([]);
  expect(previewOpenings(trail,pier,6,1)).toEqual([]);
  const from=roomInfos().get(pier.id)!,back=roomInfos().get(trail.id)!;
  expect(from.doors.some(d=>d.to===trail.id)).toBe(false);
  expect(back.doors.some(d=>d.to===pier.id)).toBe(false);
  const discovered=from.hidden.find(d=>d.to===trail.id)?.key;
  expect(discovered).toBeTypeOf('string');
  expect(discovered).toBe(back.hidden.find(d=>d.to===pier.id)?.key);
  expect(back.hintedSecrets).toEqual([]);
  expect(back.doors.filter(d=>d.to==='a_pasture')).toHaveLength(1);
});


test('legacy Continue preserves completed receipts, and unverified address returns to the proper Pier',()=>{
  for(const known of [false,true]){
    const s=newSave();s.room=s.saveId='a_trail';s.coins=79;
    s.flags['q:asht_water']=2;s.flags.a_water_flowing=1;
    if(known){s.flags[ASHT_TRAIL_LAMB]=1;s.collected=[ASHT_TRAIL_SECRET];}
    const j=fixture(deserialize(serialize(s)),'a_trail');j.tick(12);
    expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual(known?['a_trail',28,5]:['l_pier',11,5]);
    expect(j.p.save).toMatchObject({coins:79,flags:s.flags,abilities:[],collected:s.collected});
    expect(j.p.ents.some(e=>e instanceof Lamb)).toBe(false);
    if(known){
      j.until(()=>j.p.def.id==='l_pier',110,'right');j.tick(8);
      enter(j);j.tick(42,'left');
      expect(j.p.ents.some(e=>e instanceof Lamb)).toBe(false);
      expect([j.p.save.flags[ASHT_TRAIL_LAMB],j.p.save.coins,j.p.save.collected],j.status()).toEqual([1,79,[ASHT_TRAIL_SECRET]]);
    }
  }
},25000);

test('Trail flock west now has the ordinary dry Pasture path, even in a legacy Dash save',()=>{
  const s=newSave();s.abilities=['dash'];s.flags[ASHT_TRAIL_LAMB]=1;
  const j=fixture(s,'a_trail',8.5,27.375,false);j.tick(10);j.tick(1,'left','dash');
  j.until(()=>j.p.def.id==='a_pasture',110,'left');
  expect([j.p.def.id,foot(j),j.p.hp,j.p.save.collected],j.status()).toEqual(['a_pasture',28,5,[]]);
  j.until(()=>j.p.def.id==='a_trail',100,'right');
  expect(foot(j),j.status()).toBe(28);
});
