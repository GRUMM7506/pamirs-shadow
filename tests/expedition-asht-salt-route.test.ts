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

function walk(j:Walker,target:number,n=650){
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
import {Lamb} from '../src/game/entities/flock';
import {Wolf} from '../src/game/entities/enemies';
import {CoinCache,Upgrade} from '../src/game/entities/items';
import {makeAshtSalt} from '../src/world/expedition-asht-salt';
import {ASHT_CLOSET_ROOM,ASHT_CLOSET_LAYOUT as CLOSET,ASHT_CLOSET_EXIT_GATE} from '../src/world/asht-closet-route';
import {previewOpenings} from '../src/world/preview-passages';
import {WOOL_LAYOUT,WOOL_ROOM,WOOL_WEST_GATE} from '../src/world/wool-route';
import {ASHT_SALT_LAMB,ASHT_SALT_PURSE,ASHT_SALT_VESSEL,ASHT_SALT_LAYOUT as A} from '../src/world/asht-salt-route';

function enter(j:Walker){
  const hp=j.p.hp;
  j.until(()=>j.p.def.id==='a_salt',120,'left');j.tick(4);
  expect([foot(j),j.p.hp,j.p.player.inWater],j.status()).toEqual([28,hp,false]);
}
function returnToCamp(j:Walker){j.until(()=>j.p.def.id==='a_camp',250,'right');j.tick(6);}
function west(j:Walker){
  for(const [x,to] of [[65.5,60.5],[54.5,48.5],[43.5,37.5],[31.5,27.5]] as const){
    align(j,x);jump(j,to,28);
    expect(j.p.player.inWater,j.status()).toBe(false);
  }
}
function east(j:Walker){
  for(const [x,to] of [[27.5,32.5],[37.5,43.5],[48.5,54.5],[60.5,65.5]] as const){
    align(j,x);jump(j,to,28);
    expect(j.p.player.inWater,j.status()).toBe(false);
  }
}
function drop(j:Walker,f:number){
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.player.onGround&&foot(j)===f,70);
}

test('native no-kit Camp and Salt dry crossing in both directions; flock and valve do not advance by visiting',()=>{
  const s=newSave(),j=fixture(s,'a_camp',6.5,10.375,false);j.tick(10);
  enter(j);align(j,72.5);j.tick(1,'up');
  expect(s.flags.a_water_flowing).toBeUndefined();
  west(j);east(j);returnToCamp(j);
  expect([foot(j),j.p.hp,s.abilities,s.collected,s.flags[ASHT_SALT_LAMB],s.flags['q:asht_water']]).toEqual([11,5,[],[],undefined,undefined]);
},25000);

test('ordinary steps and native Swim reach the actual wet pin coordinates, use the real trapped air and exit on the dry western bank',()=>{
  const s=newSave();s.abilities=['swim'];
  const j=fixture(s,'a_camp',6.5,10.375,false);j.tick(10);enter(j);
  align(j,65.5);jump(j,59.5,28);
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.swimming&&j.p.player.cy/TILE>38,200,'down');
  j.until(()=>j.x()<47.5,230,'left','down');
  j.tick(10,'down');
  j.until(()=>j.p.map.at(j.p.player.cx,j.p.player.y+2)===T.EMPTY&&foot(j)<37.3,95,'up');
  expect(j.p.map.at(j.p.player.cx,j.p.player.y+2)).toBe(T.EMPTY);
  expect(j.p.player.air).toBeLessThan(600);
  j.until(()=>j.p.player.air===600,130);
  j.until(()=>j.p.player.cy/TILE>39,140,'down');
  j.until(()=>j.x()<40.7,110,'left','down');
  j.until(()=>j.p.player.cy/TILE<41.4,55,'up');
  j.until(()=>j.x()<39.6,55,'left');
  expect(j.p.player.swimming,j.status()).toBe(true);
  expect(j.p.map.at(j.p.player.cx,j.p.player.y+2)).toBe(T.WATER);
  expect(Math.abs(j.p.player.cx-A.pin[0]*TILE)).toBeLessThan(22);
  expect(Math.abs(j.p.player.cy-A.pin[1]*TILE)).toBeLessThan(20);
  const submerged=j.p.player.air;
  j.until(()=>j.x()<30.2,140,'left');
  j.until(()=>j.p.player.y/TILE<31,180,'up');
  j.tick(1);
  j.until(()=>j.x()<27.5&&j.p.player.onGround,100,'up','jump','left');
  expect([foot(j),j.p.hp],j.status()).toEqual([31,5]);
  align(j,21.5);jump(j,25.5,28);
  expect(j.p.player.air).toBeGreaterThan(submerged);
  east(j);
  jump(j,59.5,28);j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.swimming&&j.p.player.cy/TILE>38,200,'down');
  j.until(()=>j.x()>60.5,60,'right');
  j.until(()=>j.p.player.y/TILE<31,175,'up');j.tick(1);
  j.until(()=>j.x()>62.5&&j.p.player.onGround,100,'up','jump','right');
  expect(j.p.hp,j.status()).toBe(5);
  if(foot(j)===31){align(j,63.5);jump(j,67.5,28);}
  expect(foot(j),j.status()).toBe(28);
  returnToCamp(j);
  expect(s.flags.a_water_flowing).toBeUndefined();
},25000);

test('exact Camp, Wool and hidden Closet faces; unlinked variants stay sealed, brine and dry actors unchanged',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const salt=EXPEDITION.find(r=>r.id==='a_salt')!,camp=EXPEDITION.find(r=>r.id==='a_camp')!;
  expect([salt.x,salt.y,salt.footprint,salt.secret]).toEqual([-28,-12,['001','111','111'],true]);
  const wool=EXPEDITION.find(r=>r.id===WOOL_ROOM)!;
  const {map,ents}=parseRoom(salt),cm=parseRoom(camp).map,wm=parseRoom(wool).map;
  const old=parseRoom(makeAshtSalt(true)).map,oldWool=parseRoom(makeAshtSalt(true,true)).map;
  const closet=EXPEDITION.find(r=>r.id===ASHT_CLOSET_ROOM)!,closetMap=parseRoom(closet).map;
  const [cl,cr,cy]=CLOSET.salt,[rl,rr,ry]=CLOSET.roof;
  const [sl,sr,sy]=A.wool,[wl,wr,wy]=WOOL_LAYOUT.salt.wool;
  for(const b of boundaries(salt))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    const campside=x===89&&y>=23&&y<=27,roof=x>=sl&&x<=sr&&y===sy,hidden=x>=cl&&x<=cr&&y===cy;
    expect(old.get(x,y),x+','+y).toBe(campside?T.EMPTY:T.SOLID);
    expect(oldWool.get(x,y),x+','+y).toBe(campside||roof?T.EMPTY:T.SOLID);
    expect(map.get(x,y),x+','+y).toBe(campside||roof||hidden?T.EMPTY:T.SOLID);
    if(campside)expect(cm.get(0,y-17)).toBe(T.EMPTY);
    if(roof)expect(wm.get(wl+x-sl,wy)).toBe(T.EMPTY);
    if(hidden)expect(closetMap.get(rl+x-cl,ry)).toBe(T.EMPTY);
  }
  expect(map.get(A.pin[0],A.pin[1])).toBe(T.WATER);
  for(const [x,y] of [A.valve,A.lamb,A.sheep])expect([map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.SOLID]);
  for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++)if(map.get(x,y)===T.WATER){
    const [l,t,r,b]=A.water;expect(x>=l&&x<=r&&y>=t&&y<=b).toBe(true);
  }
  expect(ents.some(e=>e.type==='secret'||e.type==='whisper')).toBe(false);
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[cl,cy,cr-cl+1,1,ASHT_CLOSET_EXIT_GATE],[sl,sy,sr-sl+1,1,WOOL_WEST_GATE]]);
  expect(closet.secret).toBe(true);
  expect(closet.ents?.filter(e=>e.type==='gate'&&e.y===ry).map(e=>[e.x,e.w,e.h,e.flag])).toEqual([[rl,rr-rl+1,1,ASHT_CLOSET_EXIT_GATE]]);
  expect(previewOpenings(salt,closet,0,3)).toEqual([]);
  expect(previewOpenings(closet,salt,0,-1)).toEqual([]);
  expect(wool.ents?.filter(e=>e.type==='gate'&&e.y===wy).map(e=>[e.x,e.w,e.h,e.flag])).toEqual([[wl,wr-wl+1,1,WOOL_WEST_GATE]]);
  expect(ents.filter(e=>e.type==='ashtWater').map(e=>[e.part,e.x,e.y])).toEqual([['valve',...A.valve],['pin',...A.pin]]);
});

test('Salt roof opens for the canonical west proof, not restored fresh water or a stale negative west flag',()=>{
  for(const west of [-1,1]){
    const s=newSave();s.flags[WOOL_WEST_GATE]=west;s.flags.a_water_flowing=1;
    const j=fixture(s,'a_salt',74.5,2.375,false);j.tick(4);
    expect([foot(j),j.p.player.onGround]).toEqual([3,true]);
    if(west<0){
      j.tick(48,'jump');
      expect([j.p.def.id,foot(j),j.p.hp]).toEqual(['a_salt',3,5]);
      drop(j,6);
      expect(j.p.def.id).toBe('a_salt');
    }else{
      j.until(()=>j.p.def.id===WOOL_ROOM,42,'jump');j.tick(6);
      expect([foot(j),j.p.player.inWater,j.p.hp]).toEqual([14,false,5]);
      j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id==='a_salt',80);
      j.until(()=>j.p.player.onGround&&foot(j)===3,30);
      expect([foot(j),j.p.player.inWater,j.p.hp]).toEqual([3,false,5]);
    }
  }
},25000);

test('legacy saved collection remains independent and continues on dry Salt or fallback Camp without adding progress',()=>{
  for(const found of [false,true]){
    const s=newSave();s.room=s.saveId='a_salt';s.coins=81;
    if(found){s.flags[ASHT_SALT_LAMB]=1;s.collected=[ASHT_SALT_PURSE,ASHT_SALT_VESSEL];}
    const j=fixture(deserialize(serialize(s)),'a_salt');j.tick(10);
    expect([j.p.def.id,foot(j),j.p.hp]).toEqual(found?['a_salt',28,5]:['a_camp',11,5]);
    expect(j.p.save).toMatchObject({flags:s.flags,coins:81,collected:s.collected,abilities:[]});
    expect(j.p.ents.some(e=>e instanceof Lamb||e instanceof Upgrade||e instanceof CoinCache)).toBe(false);
  }
});

test('the dry flock is independent; the real Wolf warns on the lower approach and the unmarked rewards are optional',()=>{
  const s=newSave(),j=fixture(s,'a_camp',6.5,10.375,false);j.tick(10);enter(j);west(j);
  align(j,24.5);jump(j,18.5,31);
  const lamb=j.p.ents.find(e=>e instanceof Lamb)!;
  align(j,13.5);
  expect([s.flags[ASHT_SALT_LAMB],s.flags['q:asht_water'],s.coins,s.collected]).toEqual([undefined,undefined,0,[]]);
  j.until(()=>s.flags[ASHT_SALT_LAMB]===1,50,'left');
  const rescueX=lamb.x;
  j.tick(38);
  expect(lamb.x).toBeGreaterThan(rescueX);
  expect(j.p.map.solidRect(lamb.x,lamb.y,lamb.w,lamb.h)).toBe(false);
  expect([s.flags['q:asht_water'],s.coins,s.collected]).toEqual([undefined,0,[]]);
  const c=j.p.ents.find(e=>e instanceof CoinCache) as CoinCache;
  expect(c.onHit(j.p)).toBe(false);
  const light=vi.spyOn(j.p.lightLayer,'add');c.lights(j.p);expect(light).not.toHaveBeenCalled();light.mockRestore();
  align(j,17.5);jump(j,22.5,31);
  for(const f of [34,37,40,43])drop(j,f);
  const wolf=j.p.ents.find(e=>e instanceof Wolf)!;
  j.until(()=>wolf.state===1&&wolf.windup>0,150);
  expect([foot(j),j.p.hp,s.collected],j.status()).toEqual([43,5,[]]);
  j.until(()=>wolf.state===2,55);
  expect(wolf.vy).toBeLessThan(0);
  j.until(()=>wolf.state===0,100);
  align(j,19.5);drop(j,46);
  j.until(()=>s.collected.includes(ASHT_SALT_VESSEL),100,'left');
  j.until(()=>s.collected.includes(ASHT_SALT_PURSE),140,'left');
  expect([s.flags['q:asht_water'],s.coins,s.collected,s.deaths]).toEqual([undefined,5,[ASHT_SALT_VESSEL,ASHT_SALT_PURSE],0]);
  expect(j.p.hp).toBeGreaterThanOrEqual(3);
  align(j,19.5);
  for(const f of [43,40,37,34])jump(j,20.5,f);
  jump(j,22.5,31);jump(j,25.5,28);east(j);returnToCamp(j);enter(j);
  expect(j.p.ents.some(e=>e instanceof Lamb||e instanceof Upgrade||e instanceof CoinCache)).toBe(false);
},25000);

test('a non-swimmer who deliberately misses the first board returns to a safe dry bank instead of remaining trapped',()=>{
  const s=newSave(),j=fixture(s,'a_camp',6.5,10.375,false);j.tick(10);enter(j);
  align(j,65.5);jump(j,59.5,28);
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.hp===4,220);
  j.until(()=>j.p.player.onGround&&!j.p.player.inWater&&j.p.player.state==='normal',180);
  expect([foot(j),s.deaths,s.collected,s.abilities]).toEqual([28,0,[],[]]);
  expect(j.x()).toBeGreaterThan(65);
  returnToCamp(j);
  expect(foot(j)).toBe(11);
});

test('no-kit visitor landing on the shallow air-pocket roof climbs back to the dry boards without damage',()=>{
  const s=newSave(),j=fixture(s,'a_camp',6.5,10.375,false);j.tick(10);enter(j);
  align(j,65.5);jump(j,60.5,28);align(j,54.5);jump(j,48.5,28);
  align(j,45.5);drop(j,32);
  expect([j.p.player.inWater,j.p.player.wading,j.p.player.swimming,j.p.hp]).toEqual([true,true,false,5]);
  jump(j,48.5,30);
  jump(j,46.5,28);
  expect([foot(j),j.p.hp,s.deaths,s.abilities,s.collected],j.status()).toEqual([28,5,0,[],[]]);
  align(j,48.5);jump(j,54.5,28);align(j,60.5);jump(j,65.5,28);returnToCamp(j);
  expect([foot(j),j.p.hp]).toEqual([11,5]);
});
