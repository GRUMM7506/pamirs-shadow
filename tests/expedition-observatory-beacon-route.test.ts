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
function fixture(save=newSave(),room='p_star_beacon',px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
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


import { OBSERVATORY as O } from '../src/world/observatory';
import { Observatory } from '../src/game/entities/observatory';

const fullyReady=()=>{
  const s=newSave();
  s.abilities=['dash','pogo','wall','swim','light','double','hook'];
  s.flags={p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1,[O.quest]:1};
  s.bosses=['dark','leopard'];
  return s;
};
function go(j:Walker,id:string,dir:Action,n=420){
  j.until(()=>j.p.def.id===id,n,dir);j.tick(14);
}


test('held Charog lights the actual lens once from Gallery and dry return uses the same gate',()=>{
  const s=fullyReady();s.flags[O.shutter]=1;
  const j=fixture(s,'p_star_shutter',70.5,10.375,false);j.tick(12);
  go(j,'p_star_beacon','right');expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  align(j,23.5);
  const count=()=>j.recorded.filter(row=>deserialize(row)?.flags[O.beacon]===1).length;
  j.tick(29,'light');expect([s.flags[O.beacon],count()]).toEqual([undefined,0]);
  j.tick(1);j.tick(12,'light');expect(s.flags[O.beacon]).toBeUndefined();
  j.tick(1);
  j.tick(6,'light','jump');j.tick(40);
  expect(s.flags[O.beacon]).toBeUndefined();
  j.tick(29,'light');expect([s.flags[O.beacon],count()]).toEqual([undefined,0]);
  j.tick(1,'light');expect([s.flags[O.beacon],count(),s.coins,s.flags['done:observatory']]).toEqual([1,1,0,undefined]);
  j.tick(38,'light');expect(count()).toBe(1);
  go(j,'p_star_shutter','left');expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  expect([s.flags[O.beacon],s.coins]).toEqual([1,0]);
},30000);

test('independent old proof, real Light, dry short clear stance and held input are all required',()=>{
  for(const wrong of ['shutter','quest','ability','disabled-ray','away','blind','spacebar'] as const){
    const s=fullyReady();s.flags[O.shutter]=1;
    if(wrong==='shutter')s.flags[O.shutter]=-1;
    if(wrong==='quest')s.flags[O.quest]=-1;
    if(wrong==='ability'){s.abilities=s.abilities.filter(a=>a!=='light');s.flags['ab:light']=1;}
    const j=fixture(s,'p_star_beacon',wrong==='away'?20.5:23.5,10.375,false);j.tick(8);
    if(wrong==='disabled-ray')j.p.light=0;
    if(wrong==='blind'){
      const lens=j.p.ents.find(e=>e instanceof Observatory&&e.part==='beacon')!;
      const x=lens.cx-5;
      j.p.map.solids.push({x,y:10*TILE,w:2,h:15,active:true,oneWay:false,dx:0,dy:0});
    }
    if(wrong==='spacebar')j.tick(45);else j.tick(45,'light');
    expect(s.flags[O.beacon],wrong+': '+j.status()).toBeUndefined();
    expect(s.coins).toBe(0);
  }
},30000);

test('shutter and Leopard are separate checks on physical gates in both directions',()=>{
  for(const omitted of ['shutter','leopard',null]){
    const s=fullyReady();
    s.flags[O.shutter]=omitted==='shutter'?-1:1;
    if(omitted==='leopard'){s.bosses=['dark'];s.flags['boss:leopard']=-1;}
    const g=fixture(deserialize(serialize(s)),'p_star_shutter',85.5,10.375,false);g.tick(9);
    const r=fixture(deserialize(serialize(s)),'p_back',34.5,112.375,false);r.tick(9);
    const b=fixture(deserialize(serialize(s)),'p_star_beacon',55.5,27.375,false);b.tick(9);
    if(omitted==='shutter'){
      g.tick(130,'right');expect(g.p.def.id,g.status()).toBe('p_star_shutter');
      const rev=fixture(deserialize(serialize(s)),'p_star_beacon',4.5,10.375,false);rev.tick(80,'left');
      expect(rev.p.def.id,rev.status()).toBe('p_star_beacon');
    }else go(g,'p_star_beacon','right');
    if(omitted){
      r.tick(130,'left');b.tick(130,'right');
      expect([r.p.def.id,b.p.def.id]).toEqual(['p_back','p_star_beacon']);
    }else{
      go(r,'p_star_beacon','left');expect([foot(r),r.p.hp],r.status()).toEqual([28,5]);
      go(b,'p_back','right');expect([foot(b),b.p.hp],b.status()).toEqual([113,5]);
    }
    expect([s.flags[O.beacon],s.coins]).toEqual([undefined,0]);
  }
},35000);

test('ordinary route from old Rear branch ascends to the lens and descends again',()=>{
  const s=fullyReady();s.flags[O.shutter]=1;
  const j=fixture(s,'p_back',42.5,117.375,false);j.tick(8);
  expect(foot(j),j.status()).toBe(118);
  jump(j,42.5,116);jump(j,42.5,113);
  go(j,'p_star_beacon','left');expect(foot(j)).toBe(28);
  align(j,56.5);
  for(const [x,f] of [[54.5,26],[52.5,23],[50.5,20],[48.5,17],[45.5,14],[42.5,11]] as const)
    jump(j,x,f);
  align(j,25.5);expect(foot(j)).toBe(11);
  walk(j,44.5);j.tick(16);
  expect(foot(j),j.status()).toBe(14);
  for(const [x,f] of [[47.5,17],[50.5,20],[52.5,23],[54.5,26],[56.5,28]] as const){
    walk(j,x);j.tick(17);
    expect(foot(j),j.status()).toBe(f);
  }
  go(j,'p_back','right');
  expect([foot(j),j.p.hp],j.status()).toEqual([113,5]);
},35000);

test('an unreachable archive restores safely without writing new flags; older Leopard and shutter receipt are enough to keep returns',()=>{
  const old=newSave(); old.flags[O.shutter]=1;old.flags[O.beacon]=1;old.bosses=['leopard'];old.coins=89;
  for(const [room,floor] of [['p_star_beacon',11],['p_back',113]] as const){
    old.room=old.saveId=room;
    const j=fixture(deserialize(serialize(old)),room);j.tick(12);
    expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual([room,floor,5]);
    expect(j.p.save).toMatchObject({flags:old.flags,bosses:old.bosses,abilities:[],coins:89});
  }
  const invalid=newSave();invalid.room=invalid.saveId='p_star_beacon';invalid.flags[O.beacon]=1;
  const j=fixture(deserialize(serialize(invalid)),'p_star_beacon');j.tick(9);
  expect(j.p.def.id).not.toBe('p_star_beacon');
  expect(j.p.save.flags).toEqual(invalid.flags);
},30000);

test('authored Beacon is exactly two body-clear seams with reciprocal canonical gates',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {T}=await import('../src/engine/tilemap');
  const {boundaries,checkRoomShape,parseRoom}=await import('../src/world/room');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const {OBSERVATORY_BACK_GATE}=await import('../src/world/observatory-beacon-route');
  const {observatoryBeaconLinked}=await import('../src/world/observatory-shutter-route');
  const get=(id:string)=>EXPEDITION.find(r=>r.id===id);
  const d=get('p_star_beacon')!,g=get('p_star_shutter')!,r=get('p_back')!,{map,ents}=parseRoom(d);
  expect([d.x,d.y,d.footprint]).toEqual([23,-11,['11','01','00']]);
  expect(checkRoomShape(d)).toEqual([]);
  expect(ents.filter(e=>e.type==='observatory')).toMatchObject([{part:'beacon',x:24,y:10}]);
  expect(ents.some(e=>['coins','save','heart','secret','vessel'].includes(e.type))).toBe(false);
  expect([map.get(24,9),map.get(24,10),map.get(24,11)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  for(const b of boundaries(d))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    const active=(x===0&&y>=6&&y<=10)||(x===59&&y>=23&&y<=27);
    expect(map.get(x,y),`${x},${y}`).toBe(active?T.EMPTY:T.SOLID);
  }
  expect(get('p_watch_saddle')).toBeDefined(); // separate room; no Beacon edge opened
  // Optics is now a separate real authored route; neither of its
  // reciprocal mouths belongs to the Beacon's two openings above.
  const {opticsShaftLinked}=await import('../src/story/expedition-optics-shaft-checkpoint');
  const lens=get('p_lens');
  expect(lens?.footprint).toEqual(['11','01','01','01','01','01']);
  expect(opticsShaftLinked(lens,get('p_whistle'),'whistle')).toBe(true);
  expect(opticsShaftLinked(lens,get('p_star'),'star')).toBe(true);
  expect(observatoryBeaconLinked(g,d)).toBe(true);
  expect(d.ents?.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([O.shutter,OBSERVATORY_BACK_GATE]);
  for(const [from,to,i,j,need] of [
    [g,d,3,0,O.shutter],[d,g,-1,0,O.shutter],
    [d,r,2,1,OBSERVATORY_BACK_GATE],[r,d,0,6,OBSERVATORY_BACK_GATE],
  ] as const){
    const openings=previewOpenings(from,to,i,j);
    expect(openings).toHaveLength(4);
    expect(openings.every(o=>!o.verticalTravel&&o.gates.length===1&&o.gates[0]===need)).toBe(true);
  }
  expect(get('p_back')!.ents?.find(e=>e.type==='observatory'&&e.part==='marker')).toMatchObject({x:36,y:112});
});
