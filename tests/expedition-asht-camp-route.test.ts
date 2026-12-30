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




import {LambPen} from '../src/game/entities/flock';
import {SavePoint} from '../src/game/entities/items';
import {AshtWater} from '../src/game/entities/asht-water';
import {Npc} from '../src/game/entities/npcs';

function westToCamp(j:Walker){
  align(j,49.5);jump(j,45.5,25);
  jump(j,43.5,22);
  align(j,45.5);jump(j,47.5,19);
  jump(j,44.5,16);jump(j,45.5,13);jump(j,40.5,11);
  j.until(()=>j.p.def.id==='a_camp',500,'left');j.tick(5);
}
function fallTo(j:Walker,f:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,75);
}
test('genuine no-kit Pasture staircase reaches Camp; real Ram death returns to its grounded checkpoint',()=>{
  const s=newSave(),j=fixture(s,'a_pasture',51.5,27.375,false);j.tick(10);
  westToCamp(j);
  expect([foot(j),j.p.hp,s.abilities,s.collected]).toEqual([11,5,[],[]]);
  expect(j.p.ents.filter(e=>e instanceof SavePoint)).toHaveLength(1);
  expect(j.p.ents.filter(e=>e instanceof Npc)).toHaveLength(1);
  expect(j.p.ents.filter(e=>e instanceof LambPen)).toHaveLength(1);
  expect(j.p.ents.filter(e=>e instanceof AshtWater)).toHaveLength(1);
  align(j,40.5);j.tick(1,'up');
  expect(j.p.player.state).toBe('sit');
  expect([s.room,s.saveId,s.flags['q:asht_water'],s.flags['lambs:reward'],s.coins]).toEqual(['a_camp','a_camp',undefined,undefined,0]);
  const persisted=deserialize(j.recorded.at(-1)!);
  const restored=fixture(persisted,'a_camp');restored.tick(10);
  expect([restored.p.def.id,foot(restored),restored.p.hp,restored.p.save.flags]).toEqual(['a_camp',11,5,s.flags]);
  j.until(()=>j.p.def.id==='a_pasture',240,'right');j.tick(6);
  align(j,45.5);
  expect(foot(j),j.status()).toBe(13);
  for(const f of [16,19,22,25])fallTo(j,f);
  walk(j,51.5);j.tick(8);
  expect([foot(j),j.p.hp,s.abilities,s.collected]).toEqual([28,5,[],[]]);
  j.p.hp=1; // wounded setup, then contact, death timer and Continue are native
  j.until(()=>j.p.deathT>0,500,'right');
  expect([j.p.def.id,s.deaths,s.flags['q:asht_water']]).toEqual(['a_pasture',1,undefined]);
  j.until(()=>j.p.def.id==='a_camp',100);
  j.tick(8);
  expect([foot(j),j.p.hp,j.p.player.onGround,s.saveId]).toEqual([11,5,true,'a_camp']);
},30000);

test('deliberate pen stairs lead to grounded props with ordinary return; walk and Dash cross the ungated Salt seam in the live map',()=>{
  const s=newSave();s.room=s.saveId='a_camp';
  s.abilities=['dash'];
  const j=fixture(s,'a_camp');j.tick(10);
  align(j,23.5);
  expect(foot(j),j.status()).toBe(14);
  fallTo(j,17);fallTo(j,20);
  align(j,14.5);
  expect([foot(j),j.p.hp,s.coins,s.flags['q:asht_water']]).toEqual([20,5,0,undefined]);
  align(j,18.5);jump(j,20.5,17);
  align(j,23.5);jump(j,24.5,14);jump(j,27.5,11);
  align(j,26.5);jump(j,20.5,11);
  align(j,6.5);j.tick(1,'left','dash');
  j.until(()=>j.p.def.id==='a_salt',140,'left');j.tick(6);
  expect([foot(j),j.p.hp,s.visited.includes('a_salt')],j.status()).toEqual([28,5,true]);
  j.until(()=>j.p.def.id==='a_camp',110,'right');
  expect(foot(j),j.status()).toBe(11);
},30000);

test('exact Camp footprint carries only its two reciprocal openings, dry grounded pen and checkpoint; no invented gate, reward or enemy',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const {roomInfos}=await import('../src/ui/worldmap');
  const {T}=await import('../src/engine/tilemap');
  const camp=EXPEDITION.find(r=>r.id==='a_camp')!,pasture=EXPEDITION.find(r=>r.id==='a_pasture')!;
  expect([camp.x,camp.y,camp.footprint,camp.secret]).toEqual([-25,-11,['11','10'],true]);
  const {map,ents}=parseRoom(camp),pm=parseRoom(pasture).map,sm=parseRoom(EXPEDITION.find(r=>r.id==='a_salt')!).map;
  for(const b of boundaries(camp))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe((x===59||x===0)&&y>=6&&y<=10?T.EMPTY:T.SOLID);
    if((x===59||x===0)&&y>=6&&y<=10)expect(x===59?pm.get(0,y):sm.get(89,y+17)).toBe(T.EMPTY);
  }
  for(const e of ents){
    expect([map.get(e.x,e.y-1),map.get(e.x,e.y),map.get(e.x,e.y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
    if(e.type==='pen')for(let x=e.x;x<=e.x+Number(e.w);x++)
      expect([map.get(x,e.y-1),map.get(x,e.y),map.get(x,e.y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  }
  expect(ents.map(e=>e.type).sort()).toEqual(['ashtWater','npc','pen','save','start']);
  const i=roomInfos().get(camp.id)!;
  expect(i.doors.map(d=>[d.to,d.side]).sort()).toEqual([['a_pasture','r'],['a_salt','l']]);
  expect(i.hintedSecrets).toEqual([]);expect(i.hidden).toEqual([]);
});
