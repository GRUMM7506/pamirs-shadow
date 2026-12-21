import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {deserialize,newSave,serialize} from '../src/game/save';
import {Play} from '../src/game/play';
import {mask} from './helpers';
import {GLACIER_LAYOUT} from '../src/world/expedition-pamir-glacier';
import {GLACIER_LEDGE_GATE,GLACIER_SHRINE_GATE} from '../src/world/pamir-glacier-route';
import {GLACIER_HEART} from '../src/world/expedition-glacier-heart';
import {Gate} from '../src/game/entities/mech';
import {Eagle,Wolf} from '../src/game/entities/enemies';
import {EXPEDITION} from '../src/world/expedition';
import {pamirGlacier} from '../src/world/expedition-pamir-glacier';
import {pamirIce} from '../src/world/expedition-pamir-ice';
import {T} from '../src/engine/tilemap';
import {boundaries,checkRoomShape,parseRoom} from '../src/world/room';
import {previewOpenings} from '../src/world/preview-passages';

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
function fixture(save=newSave(),room='p_glacier',px=6.5,py=10.375,checkpoint=true){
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


function drop(j:Walker,floor:number,frames=50) {
  j.tick(2);
  j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===floor,frames);
}




const footTarget:Array<[number,number]>=[
  [44.5,96],[43.5,93],[42.5,90],[42.5,87],[43.5,84],[45.5,81],[45.5,78],
  [46.5,75],[45.5,72],[44.5,69],[43.5,66],[42.5,63],[42.5,60],[43.5,57],
  [43.5,54],[44.5,51],[44.5,48],[44.5,45],[44.5,42],[42.5,39],
  [33.5,37],[24.5,34],[23.5,31],[23.0,28],[20.5,25],[18.5,22],
  [18.5,19],[18.5,17],[18.5,14],[18.5,11],
];
function ice(s=newSave()){
  const j=fixture(s,'p_ice',101.5,29.3125,false);j.tick(10);return j;
}
function enter(j:Walker){
  align(j,119.5);
  jump(j,123.5,29);align(j,134.5);
  for(const f of [27,24,21])jump(j,134.5,f);
  j.tick(2);j.until(()=>j.p.def.id==='p_glacier',40,'jump');j.tick(28);
  expect([foot(j),j.p.hp],j.status()).toEqual([99,5]);
}
function leave(j:Walker){
  align(j,44.5);
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id==='p_ice',48);j.tick(26);
  expect([foot(j),j.p.hp],j.status()).toEqual([19,5]);
}
function fullClimb(j:Walker){
  for(const [x,f] of footTarget){
    // Approach crossover, then ascend; don't assume horizontal maximum at apex.
    if(f===37)align(j,33.5);
    if(f===34)align(j,24.5);
    jump(j,x,f);
  }
}
test('the active old Ice ledge links through its inset upper face to a safe ordinary Glacier return',()=>{
  const j=ice();enter(j);leave(j);
  for(const f of [21,24,27,30])drop(j,f);
  exitNewRib(j);
  expect([j.p.def.id,j.p.hp],j.status()).toEqual(['p_ice',5]);
});
function exitNewRib(j:Walker){
  align(j,127.5);
  jump(j,122.5,29);
  align(j,108.65);
}
test('from the actual Ice side ordinary gear reaches the top without touching the optional shard or wolf',()=>{
  const j=ice();enter(j);fullClimb(j);
  expect([foot(j),j.p.hp,j.p.save.collected],j.status()).toEqual([11,5,[]]);
  const down:Array<[number,number]>=[
    [18.5,14],[18.5,17],[18.5,19],[18.5,22],[18.5,25],[20.5,28],
    [22.5,31],[23.5,34],[24.5,37],[33.5,39],[42.5,42],
    [44.5,45],[44.5,48],[44.5,51],[44.5,54],[43.5,57],[43.5,60],
    [42.5,63],[42.5,66],[43.5,69],[44.5,72],[46.5,75],[46.5,78],
    [45.5,81],[45.5,84],[43.5,87],[42.5,90],[43.5,93],[44.5,96],[44.5,99],
  ];
  for(const [x,f] of down){align(j,x);drop(j,f);}
  leave(j);
  expect(j.p.save.abilities,j.status()).toEqual([]);
});


const loaded=(s:ReturnType<typeof newSave>,room:string,x:number,floor:number)=>{
  const j=fixture(deserialize(serialize(s)),room,x,floor-.6875,false);
  j.tick(10);return j;
};
function verified(shrine:'neither'|'ready'|'dark'|'raw'|'list',ledge:'neither'|'hook'|'leopard'|'raw'|'list'){
  const s=newSave();
  s.flags.p_watch_route_ready=shrine==='ready'||shrine==='raw'||shrine==='list'?1:0;
  if(shrine==='raw'||shrine==='dark')s.flags['boss:dark']=1;
  if(shrine==='list')s.bosses.push('dark');
  if(ledge==='raw'||ledge==='hook'||ledge==='list')s.abilities.push('hook');
  if(ledge==='raw'||ledge==='leopard')s.flags['boss:leopard']=1;
  if(ledge==='list')s.bosses.push('leopard');
  return s;
}
test('Shrine real threshold checks both proofs irrespective of historical Dark format or unrelated Hook history',()=>{
  for(const mode of ['neither','ready','dark','raw','list'] as const){
    const s=verified(mode,'raw');
    // Start on the existing shrine shaft top, not the new approach.
    const outer=loaded(s,'p_shrine',10.5,12);
    jump(outer,6.5,11);
    const inner=loaded(s,'p_glacier',56.5,11);
    const opened=mode==='raw'||mode==='list';
    if(!opened){
      for(const [j,dir,room] of [[outer,'left','p_shrine'],[inner,'right','p_glacier']] as const){
        j.tick(75,dir);
        expect(j.p.def.id,j.status()).toBe(room);
        expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===GLACIER_SHRINE_GATE&&e.solid.active),j.status()).toBe(true);
      }
    }else{
      outer.until(()=>outer.p.def.id==='p_glacier',80,'left');outer.tick(9);
      expect(foot(outer),outer.status()).toBe(11);
      outer.until(()=>outer.p.def.id==='p_shrine',70,'right');outer.tick(10);
      expect([foot(outer),outer.p.hp,outer.p.save.abilities],outer.status()).toEqual([11,5,['hook']]);
      inner.until(()=>inner.p.def.id==='p_shrine',70,'right');inner.tick(9);
      expect(foot(inner),inner.status()).toBe(11);
    }
  }
});
test('genuine Ledge east walk and Glacier west walk require actual Hook AND a recognized Leopard, including old list',()=>{
  for(const mode of ['neither','hook','leopard','raw','list'] as const){
    const s=verified('raw',mode);
    s.flags['ab:hook']=9;
    const from=loaded(s,'v_ledge',70.5,27); // floor of the pre-existing f27 traverse
    const back=loaded(s,'p_glacier',3.5,11);
    const open=mode==='raw'||mode==='list';
    if(!open){
      for(const [j,dir,room] of [[from,'right','v_ledge'],[back,'left','p_glacier']] as const){
        j.tick(160,dir);
        expect(j.p.def.id,j.status()).toBe(room);
        expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===GLACIER_LEDGE_GATE&&e.solid.active),j.status()).toBe(true);
      }
    }else{
      from.until(()=>from.p.def.id==='p_glacier',180,'right');from.tick(14);
      expect(foot(from),from.status()).toBe(11);
      from.until(()=>from.p.def.id==='v_ledge',75,'left');from.tick(12);
      expect([foot(from),from.p.hp],from.status()).toEqual([28,5]);
      back.until(()=>back.p.def.id==='v_ledge',80,'left');back.tick(9);
      expect(foot(back),back.status()).toBe(28);
    }
  }
});
test('the old +24 Ledge cache has the original physical isolated return even after the late sill',()=>{
  const j=loaded(verified('neither','neither'),'v_ledge',74.5,46);
  expect(j.p.save.collected).toEqual([]);
  j.tick(51,'right');j.tick(10);
  expect(j.p.save.collected).toContain('secret:v_ledge:drip-recess');
  expect(j.p.save.collected).toContain('coins:v_ledge:drip-recess');
  expect(j.p.save.coins).toBe(24);
  j.tick(58,'left');j.tick(18);
  expect(j.x(),j.status()).toBeLessThan(78);
  expect(j.p.hp,j.status()).toBe(5);
});


test('native wolf and eagle commit their old tells only around the exposed optional branches, with dry retreats',()=>{
  const wolfSide=loaded(newSave(),'p_glacier',33.5,39);
  for(const f of [43,46])drop(wolfSide,f);
  const wolf=wolfSide.p.ents.find((e):e is Wolf=>e instanceof Wolf)!;
  const wolfTransition=vi.spyOn(wolf,'setState');
  wolfSide.until(()=>wolf.state===1,120);
  expect(wolf.windup).toBeGreaterThan(0);
  jump(wolfSide,33.5,43);
  expect(wolfTransition.mock.calls).toContainEqual([2]);
  expect(wolfSide.p.hp,wolfSide.status()).toBe(5);

  const j=loaded(newSave(),'p_glacier',42.25,11);
  const eagle=j.p.ents.find((e):e is Eagle=>e instanceof Eagle)!;
  j.tick(90);
  expect(eagle.state).toBe(0);
  walk(j,43.35);
  j.until(()=>eagle.state===1,145);
  expect(eagle.windup).toBeGreaterThan(0);
  j.until(()=>j.x()<=42.0,24,'left');j.tick(52);
  expect([eagle.state,j.p.hp,foot(j)],j.status()).toEqual([0,5,11]);

  const exposed=loaded(newSave(),'p_glacier',46.35,11);
  const committed=exposed.p.ents.find((entity):entity is Eagle=>entity instanceof Eagle)!;
  exposed.until(()=>committed.state===1,150);
  expect(committed.windup).toBeGreaterThan(0);
  exposed.until(()=>committed.state===2,34);
  expect(committed.vy).toBeGreaterThan(0);
});
test('the optional shard is still the canonical item, reachable and returnable without Wings or duplicate pickup',()=>{
  const visitor=(s:ReturnType<typeof newSave>)=>loaded(s,'p_glacier',35,11);
  const acquire=(j:Walker)=>{
    align(j,36.75);
    drop(j,15);
    align(j,36.5);
    j.tick(15);
    align(j,33.5);
    jump(j,33.5,13);
    jump(j,33.5,11);
  };
  const j=visitor(newSave());
  align(j,38.4);
  expect(j.p.save.collected).not.toContain(GLACIER_HEART.key);
  acquire(j);
  expect([j.p.save.heartShards,j.p.hp],j.status()).toEqual([1,5]);
  expect(j.p.save.collected.filter(k=>k===GLACIER_HEART.key)).toHaveLength(1);
  const old=visitor(j.p.save);acquire(old);
  expect([old.p.save.heartShards,old.p.hp,old.recorded.length]).toEqual([1,5,0]);
});
test('legacy legitimate Shrine loop may acquire the standard Hook, but archived fake ability cannot stay',()=>{
  const ready=verified('list','neither');
  const j=loaded(ready,'p_glacier',56.5,11);
  j.until(()=>j.p.def.id==='p_shrine',75,'right');
  align(j,16.5);
  jump(j,20.75,11);
  align(j,31.5);j.tick(48);
  expect([j.p.save.abilities,j.p.hp],j.status()).toEqual([['hook'],5]);
  for(const [flag,ability,floor,id] of [[0,false,30,'v_camp'],[1,false,8,'p_kishlak'],[1,true,99,'p_glacier']] as const){
    const s=newSave();s.room=s.saveId='p_glacier';s.flags.v_river_crossing=flag;
    s.flags['ab:double']=8;s.flags['boss:dark']=-1;s.flags.p_watch_route_ready=2;
    s.coins=123;s.collected=[GLACIER_HEART.key];s.heartShards=1;
    s.dropped={room:'p_road',x:101,y:88,amount:12};
    if(ability)s.abilities=['double'];
    const j=fixture(deserialize(serialize(s)),'p_glacier');j.tick(10);
    expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual([id,floor,5]);
    expect(j.p.save).toMatchObject({coins:123,flags:s.flags,abilities:s.abilities,collected:[GLACIER_HEART.key],heartShards:1,dropped:s.dropped});
    if(!ability)expect(deserialize(j.recorded.at(-1)!)).toMatchObject({room:id,saveId:id,coins:123,flags:s.flags});
  }
});
test('all six exact boundary faces remain distinct and the unbuilt Camp stays physical bedrock',()=>{
  expect(checkRoomShape(pamirGlacier)).toEqual([]);
  const m=parseRoom(pamirGlacier).map;
  const [l,r,b]=GLACIER_LAYOUT.ice;
  for(const side of boundaries(pamirGlacier))for(let i=0;i<side.length;i++){
    const x=side.x+(side.dy?i:0),y=side.y+(side.dx?i:0);
    const open=y===b&&x>=l&&x<=r||(x===0||x===59)&&y>=6&&y<=10;
    expect(m.get(x,y),x+','+y).toBe(open?T.EMPTY:T.SOLID);
  }
  const shrine=EXPEDITION.find(r=>r.id==='p_shrine')!,ledge=EXPEDITION.find(r=>r.id==='v_ledge')!;
  for(const [a,b,x,y,n,gate] of [
    [pamirIce,pamirGlacier,4,0,3,null],[pamirGlacier,pamirIce,1,6,3,null],
    [shrine,pamirGlacier,-1,0,4,GLACIER_SHRINE_GATE],[pamirGlacier,shrine,2,0,4,GLACIER_SHRINE_GATE],
    [ledge,pamirGlacier,3,1,4,GLACIER_LEDGE_GATE],[pamirGlacier,ledge,-1,0,4,GLACIER_LEDGE_GATE],
  ] as const){
    const open=previewOpenings(a,b,x,y);
    expect(open).toHaveLength(n);
    expect(open.every(e=>e.verticalTravel===!gate&&e.gates.join(',')===(gate??''))).toBe(true);
  }
  const s=newSave();s.abilities=['dash','wall','double','light','swim','pogo','hook'];
  s.flags={'boss:leopard':1,'boss:dark':1,p_watch_route_ready:1,p_camp:9};
  const j=loaded(s,'p_glacier',14.5,11);
  j.tick(23,'jump');j.tick(1);j.tick(30,'jump');j.tick(25);
  expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual(['p_glacier',11,5]);
  expect(EXPEDITION.some(r=>r.id==='p_camp')).toBe(false);
});


test('both lawful no-Wings archived exits are physically reachable from the preserved Glacier spawn',()=>{
  for(const mode of ['shrine','ledge'] as const){
    const s=mode==='shrine'?verified('list','neither'):verified('neither','list');
    s.room=s.saveId='p_glacier';
    const j=fixture(deserialize(serialize(s)),'p_glacier');j.tick(12);
    expect([j.p.def.id,foot(j),j.p.save.abilities.includes('double')],j.status()).toEqual(['p_glacier',99,false]);
    align(j,44.5);fullClimb(j);
    if(mode==='shrine'){
      j.until(()=>j.p.def.id==='p_shrine',390,'right');j.tick(10);
      expect(foot(j),j.status()).toBe(11);
    }else{
      j.until(()=>j.p.def.id==='v_ledge',175,'left');j.tick(10);
      expect(foot(j),j.status()).toBe(28);
    }
    expect(j.p.hp,j.status()).toBeGreaterThan(0);
    expect(j.p.save.abilities.includes('double')).toBe(false);
  }
});
