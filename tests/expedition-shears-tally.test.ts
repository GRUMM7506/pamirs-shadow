import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {CoinCache,Sign,LightBolt} from '../src/game/entities/items';
import {deserialize,newSave,serialize} from '../src/game/save';
import {getRoom} from '../src/world/world';
import {SHEARS_TALLY as A,makeShears,hasShearsTally,shearsTallyMounted} from '../src/world/expedition-shears';
import {spawnEntity} from '../src/game/spawn';
import type {EntDef} from '../src/world/room';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
 const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
   set:()=>true,apply:()=>sink,construct:()=>sink as object});
 (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
 (globalThis as {document?:unknown}).document??=sink;
 (globalThis as {ImageData?:unknown}).ImageData??=class{readonly data:Uint8ClampedArray;
   constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}};
});
function setup(s=newSave()){
 s.flags['design:west']=1;s.room='a_shears';s.saveId='a_shears';
 const input=new Input(),game={input,settings:{lang:'en',shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
  fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
 const p=new Play(game,s,-1),writes:string[]=[];
 Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(serialize(s))});
 vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
 // Isolated native fixture starts at the old dry rack. Actual route from the
 // title checkpoint is separately tested by the Chromium course.
 p.loadRoom('a_shears',{x:86.5*TILE-p.player.body.w/2,y:44*TILE-p.player.body.h});
 const tick=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
 const x=()=>p.player.cx/TILE,f=()=>p.player.bottom/TILE;
 const state=()=>[x(),f(),p.hp,p.player.state,p.attack?.dir,p.player.onGround,p.save.coins,p.save.collected];
 const until=(ok:()=>boolean,n:number,...actions:Action[])=>{for(let i=0;i<n&&!ok();i++)tick(1,...actions);expect(ok(),JSON.stringify(state())).toBe(true);};
 const closed=()=>[A.top,A.top+1,A.bottom].every(y=>p.map.get(A.wall,y)===T.BREAK);
 const walk=(to:number)=>{const dir=x()<to?'right':'left';until(()=>dir==='right'?x()>=to:x()<=to,180,dir);tick(8);};
 tick(8);return {p,s,writes,tick,x,f,state,until,closed,walk};
}
test('the shelf is only in the owned old rack version; no new flags, gate or boundary',()=>{
 const modern=getRoom('a_shears')!;
 expect(hasShearsTally(modern)).toBe(true);expect(hasShearsTally(makeShears(true,true,false))).toBe(false);
 expect(modern.ents?.find(e=>e.key===A.key)).toMatchObject({type:'coins',purse:true,amount:30});
 expect(modern.rows[A.floor]?.slice(A.left,A.wall+1)).toBe('#######');
 expect(modern.ents?.find(e=>e.flag==='design:west')).toMatchObject({x:103,y:50,w:4});
});
test('true airborne side strike frees a high joint, standing blows fail, normal jump reaches the purse once and returns; old flags preserved',()=>{
 const s=newSave();s.coins=73;s.abilities=[];s.flags.a_shears_settled=1;s.collected=['coins:a_salt:53,7'];
 const j=setup(s);expect(j.f()).toBe(44);j.walk(82.4);
 j.tick(2,'attack','left');j.tick(25);expect(j.closed()).toBe(true);
 j.tick(1,'attack','up');j.tick(25);expect(j.closed()).toBe(true);
 const prize=j.p.ents.find(e=>e instanceof CoinCache&&e.key===A.key) as CoinCache;
 const note=j.p.ents.find(e=>e instanceof Sign&&e.x===A.note[0]*TILE+1&&e.y===A.note[1]*TILE) as Sign;
 expect(prize.onHit(j.p)).toBe(false);expect(note.isVisible(j.p)).toBe(false);
 expect(j.s.coins).toBe(73);
 // Jump on the ordinary lower rack and cut left only after rising to the shelf.
 j.tick(8,'jump','left');
 j.until(()=>j.f()<42.2,30,'jump','left');
 j.tick(1,'attack','jump','left');
 j.until(()=>!j.closed(),20,'jump','left');
 const onlyBroken=setup(deserialize(j.writes.at(-1)!));
 expect(onlyBroken.closed()).toBe(false);
 expect(onlyBroken.s.coins).toBe(73);
 expect(onlyBroken.p.ents.some(e=>e instanceof CoinCache&&e.key===A.key)).toBe(true);
 j.until(()=>j.x()<80.4,70,'left');
 j.until(()=>j.p.player.onGround&&j.f()===A.floor,80);
 j.until(()=>note.isVisible(j.p),25,'left');
 j.walk(76.3);expect(j.s.coins).toBe(103);expect(j.s.collected.filter(k=>k===A.key)).toHaveLength(1);
 expect(j.s.flags).toMatchObject({'design:west':1,a_shears_settled:1});
 j.walk(87.5);j.until(()=>j.p.player.onGround&&j.f()===44,90);
 expect(j.p.hp).toBe(5);expect(j.s.deaths).toBe(0);
 const re=setup(deserialize(j.writes.at(-1)!));
 expect(re.closed()).toBe(false);
 expect(re.p.ents.some(e=>e instanceof CoinCache&&e.key===A.key)).toBe(false);
 expect(re.s.coins).toBe(103);
 expect(re.s.collected.filter(k=>k===A.key)).toHaveLength(1);
});
test('noncanonical historical wall suffix cannot open the new secret',()=>{
 const s=newSave();s.collected=[`wall:a_shears:unrelated:${A.wall},${A.top}`];
 const j=setup(s);expect(j.closed()).toBe(true);
});


test('broken but unclaimed old tally: real airborne cast from OUTSIDE crosses the reward without paying; note stays hidden',()=>{
 const old=newSave();old.coins=73;old.abilities=['light'];old.collected=['coins:a_salt:53,7',`wall:a_shears:${A.wall},${A.top}`];
 const j=setup(deserialize(serialize(old)));
 expect(j.closed()).toBe(false);expect(j.s.coins).toBe(73);
 const prize=j.p.ents.find(e=>e instanceof CoinCache&&e.key===A.key) as CoinCache;
 const note=j.p.ents.find(e=>e instanceof Sign&&e.x===A.note[0]*TILE+1&&e.y===A.note[1]*TILE) as Sign;
 expect(prize).toBeInstanceOf(CoinCache);expect(note).toBeInstanceOf(Sign);
 j.walk(82.5);expect(prize.onHit(j.p)).toBe(false);expect(note.isVisible(j.p)).toBe(false);
 const light=j.p.light;
 j.tick(1,'left','jump');j.tick(1,'jump');
 // The character jumps beside the opening without horizontal movement.
 j.until(()=>j.p.player.cy<=prize.cy+6,32,'jump');
 j.tick(1,'jump','cast');
 const bolt=j.p.ents.find(e=>e instanceof LightBolt) as LightBolt;
 expect(bolt).toBeInstanceOf(LightBolt);expect(j.p.light).toBeLessThan(light);
 expect(bolt.dir).toBe(-1);
 expect(Math.abs(bolt.cy-prize.cy)).toBeLessThan(8);
 // The actual spell must travel far enough that its AABB crosses the purse.
 let crossed=false;
 for(let i=0;i<50&&!bolt.dead;i++){
   if(bolt.x<prize.x+prize.w&&bolt.x+bolt.w>prize.x&&bolt.y<prize.y+prize.h&&bolt.y+bolt.h>prize.y)crossed=true;
   j.tick(1);expect(j.p.player.x>= (A.wall+1)*TILE).toBe(true);
   expect(note.isVisible(j.p)).toBe(false);
 }
 expect(crossed).toBe(true);
 expect(prize.dead).toBe(false);expect(j.s.coins).toBe(73);expect(j.s.collected).not.toContain(A.key);
 expect(j.writes).toHaveLength(0);
});

test('duplicate, missing, moved or altered authored tally component prevents both mounts',()=>{
 const j=setup(),original=j.p.def;
 const prize=original.ents!.find(e=>e.key===A.key)!;
 const note=original.ents!.find(e=>e.shearsTallyInside===true)!;
 const solids=[...j.p.map.solids];
 const cases:EntDef[][]=[
   [...original.ents!,{...prize}],[...original.ents!,{...note}],
   original.ents!.filter(e=>e!==note),original.ents!.filter(e=>e!==prize),
   original.ents!.map(e=>e===prize?{...e,amount:31}:e),
   original.ents!.map(e=>e===note?{...e,x:A.note[0]+1}:e),
 ];
 for(const ents of cases){
   const def={...original,ents};
   const host={...j.p,def} as Play;
   expect(shearsTallyMounted(def)).toBe(false);
   expect(spawnEntity(prize,host)).toBeNull();
   expect(spawnEntity(note,host)).toBeNull();
   expect(j.p.map.solids).toEqual(solids);
 }
});
