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



import {Lamb,Ram} from '../src/game/entities/flock';
import {CoinCache} from '../src/game/entities/items';
import {ASHT_PASTURE_LAMB,ASHT_PASTURE_PURSE} from '../src/world/asht-pasture-route';
import {ASHT_TRAIL_LAMB,ASHT_TRAIL_SECRET} from '../src/world/asht-trail-route';

function trailWest(j:Walker){
  for(const [from,to,f] of [[109.5,106.5,40],[105.5,102.5,37],[101.5,98.5,34],[97.5,94.5,31],[93.5,90.5,28]] as const){
    align(j,from);jump(j,to,f);
  }
  align(j,72.5);jump(j,69.5,26);
  align(j,37);jump(j,33.5,31);
  align(j,19.5);jump(j,15.5,28);
  j.until(()=>j.p.def.id==='a_pasture',185,'left');j.tick(4);
}
test('ordinary real Trail footpath enters Pasture and returns to the same Trail flock without abilities or rewards',()=>{
  const s=newSave(),j=fixture(s,'a_trail',112.5,42.375,false);j.tick(10);
  trailWest(j);
  expect([foot(j),j.p.hp,s.abilities,s.collected]).toEqual([28,5,[],[]]);
  expect((j.p.ents.find(e=>e instanceof Ram) as Ram).state).toBe(0);
  j.until(()=>j.p.def.id==='a_trail',80,'right');j.tick(4);
  align(j,33.5);jump(j,37.5,29);
  align(j,52.5);jump(j,55.5,26);
  align(j,113.5);
  expect([foot(j),j.p.hp,s.flags[ASHT_TRAIL_LAMB],s.flags[ASHT_PASTURE_LAMB],s.collected]).toEqual([43,5,undefined,undefined,[]]);
  j.until(()=>s.flags[ASHT_TRAIL_LAMB]===1,60,'right');
  expect([s.flags[ASHT_TRAIL_LAMB],s.flags[ASHT_PASTURE_LAMB],s.collected]).toEqual([1,undefined,[]]);
},45000);

test('the receiving stone stays outside the tell; the hoof scrape precedes a real charge under the turf rise',()=>{
  const s=newSave(),j=fixture(s,'a_trail',7.5,27.375,false);j.tick(10);
  j.until(()=>j.p.def.id==='a_pasture',130,'left');j.tick(4);
  const ram=j.p.ents.find(e=>e instanceof Ram) as Ram;
  align(j,114.5);j.tick(65);
  expect([ram.state,foot(j),j.p.hp]).toEqual([0,28,5]);
  align(j,94.5);
  j.until(()=>ram.state===1,200);
  expect([ram.state,foot(j)],j.status()).toEqual([1,31]); expect(ram.windup).toBeGreaterThan(10);
  jump(j,92.5,28);
  const chargeX=ram.cx;
  j.until(()=>ram.state===2,40);
  j.tick(12);
  expect(ram.cx, j.status()).toBeGreaterThan(chargeX+8);
  expect([foot(j),j.p.hp,s.collected]).toEqual([28,5,[]]);
  j.until(()=>ram.state===3||ram.state===4,130);
  walk(j,79);j.tick(12);
  jump(j,74.5,28);
  align(j,56);
  expect(s.flags[ASHT_PASTURE_LAMB]).toBeUndefined();
  const lamb=j.p.ents.find(e=>e instanceof Lamb)!;
  j.until(()=>s.flags[ASHT_PASTURE_LAMB]===1,55,'left');
  const before=lamb.cx;
  j.tick(39);
  expect(lamb.cx).toBeGreaterThan(before);
  expect(lamb.y+lamb.h).toBeLessThanOrEqual(28*TILE);
  expect(j.p.map.solidRect(lamb.x,lamb.y,lamb.w,lamb.h)).toBe(false);
  expect([j.p.hp,s.abilities,s.coins,s.flags[ASHT_TRAIL_LAMB],s.flags['q:asht_water'],s.flags.a_water_flowing]).toEqual([5,[],0,undefined,undefined,undefined]);
},15000);

test('deliberate lower drift reaches the unmarked +5; old keys do not reissue and the dry shaft returns',()=>{
  const s=newSave();s.coins=71;
  const j=fixture(s,'a_trail',6.5,27.375,false);j.tick(10);
  j.until(()=>j.p.def.id==='a_pasture',120,'left');j.tick(4);
  const c=j.p.ents.find(e=>e instanceof CoinCache) as CoinCache;
  const draw=vi.fn(), light=vi.spyOn(j.p.lightLayer,'add');
  c.render({drawImage:draw} as unknown as CanvasRenderingContext2D,j.p,0,0); c.lights(j.p);
  expect(draw).not.toHaveBeenCalled();expect(light).not.toHaveBeenCalled();
  expect(c.onHit(j.p)).toBe(false);
  align(j,105.5);
  expect(foot(j),j.status()).toBe(31);
  for(const f of [34,37,40,43,46]){
    j.tick(2);j.tick(1,'down','jump');
    j.until(()=>j.p.player.onGround&&foot(j)===f,60);
  }
  expect(s.collected).toEqual([]);
  j.until(()=>s.collected.includes(ASHT_PASTURE_PURSE),95,'left');
  expect([s.coins,s.flags[ASHT_PASTURE_LAMB],j.p.hp]).toEqual([76,undefined,5]);
  align(j,104.5);
  for(const f of [43,40,37,34,31]){
    jump(j,104.5,f);
  }
  align(j,107.5);jump(j,110.5,28);
  j.until(()=>j.p.def.id==='a_trail',120,'right');
  j.until(()=>j.p.def.id==='a_pasture',120,'left');
  expect(j.p.ents.some(e=>e instanceof CoinCache)).toBe(false);
  expect([s.coins,s.collected]).toEqual([76,[ASHT_PASTURE_PURSE]]);
  s.room=s.saveId='a_pasture';
  const loaded=fixture(deserialize(serialize(s)),'a_pasture');loaded.tick(10);
  expect([loaded.p.def.id,foot(loaded),loaded.p.save.coins]).toEqual(['a_pasture',28,76]);
  expect(loaded.p.ents.some(e=>e instanceof CoinCache)).toBe(false);
},45000);

test('registry has only exact Trail, Camp and Orchard mouths and all future perimeters stay solid',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const {roomInfos}=await import('../src/ui/worldmap');
  const {T}=await import('../src/engine/tilemap');
  const pasture=EXPEDITION.find(r=>r.id==='a_pasture')!,trail=EXPEDITION.find(r=>r.id==='a_trail')!;
  expect([pasture.x,pasture.y,pasture.footprint,pasture.secret]).toEqual([-23,-11,['1100','0111','0001'],true]);
  const {map,ents}=parseRoom(pasture),tm=parseRoom(trail).map;
  for(const b of boundaries(pasture))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe((x===119&&y>=23&&y<=27||x===0&&y>=6&&y<=10||y===0&&x>=43&&x<=46)?T.EMPTY:T.SOLID);
    if(x===119&&y>=23&&y<=27)expect(tm.get(0,y)).toBe(T.EMPTY);
  }
  const cm=parseRoom(EXPEDITION.find(r=>r.id==='a_camp')!).map;
  for(let y=6;y<=10;y++)expect(cm.get(59,y)).toBe(T.EMPTY);
  const om=parseRoom(EXPEDITION.find(r=>r.id==='a_orchard')!).map;
  for(let x=43;x<=46;x++)expect(om.get(x-30,50)).toBe(T.EMPTY);
  expect(ents.some(e=>e.type==='gate'||e.type==='secret'||e.type==='whisper'||e.type==='npc')).toBe(false);
  const i=roomInfos().get(pasture.id)!;
  expect(i.doors.map(d=>[d.to,d.side]).sort()).toEqual([['a_camp','l'],['a_orchard','u'],['a_trail','r']]);
  expect(i.hidden).toEqual([]);expect(i.hintedSecrets).toEqual([]);
});

test('unproven Continue comes back through the genuine old route; prior lamb/purse receipts stay independent',()=>{
  for(const slot of ['empty','trail','pasture'] as const){
    const s=newSave();s.room=s.saveId='a_pasture';s.coins=62;
    s.flags['q:asht_water']=2;
    if(slot==='trail')s.collected=[ASHT_TRAIL_SECRET];
    if(slot==='pasture'){s.collected=[ASHT_PASTURE_PURSE];s.flags[ASHT_PASTURE_LAMB]=1;}
    const j=fixture(deserialize(serialize(s)),'a_pasture');j.tick(12);
    expect([j.p.def.id,foot(j),j.p.hp]).toEqual(slot==='empty'?['l_pier',11,5]:slot==='trail'?['a_trail',28,5]:['a_pasture',28,5]);
    expect(j.p.save).toMatchObject({coins:62,flags:s.flags,abilities:[],collected:s.collected});
    expect(j.p.ents.some(e=>e instanceof Lamb)).toBe(slot==='trail');
    if(slot==='pasture')expect(j.p.ents.some(e=>e instanceof CoinCache)).toBe(false);
  }
});
