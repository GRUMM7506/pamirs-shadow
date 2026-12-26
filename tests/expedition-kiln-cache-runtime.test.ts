import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_KILN_ROAD_ROOM as road} from '../src/world/kiln-rim-road-route';
import {KILN_ROOM as kiln} from '../src/world/kiln-route';
const end=road;
import {WATER_GAUGE_ROOM} from '../src/world/expedition-water-gauge';
import {FANN_SALT_LIFT_BRAKE} from '../src/world/fann-salt-lift';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {RimKilnCacheTrial} from '../src/game/entities/rim-kiln-cache-trial';
import {RIM_KILN_CACHE_ROOM as cache,RIM_KILN_CACHE_GATE,RIM_KILN_CACHE_RECEIPT} from '../src/world/kiln-rim-cache-route';
import {gateOpen} from '../src/game/entities/mech';
import {kilnCacheController} from '../src/world/kiln-cache-input';
import {kilnCacheLinked,kilnCacheDiscovered,kilnCachePassKey} from '../src/story/expedition-kiln-cache-route';
import {known,roomInfos} from '../src/ui/worldmap';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
 const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});
 (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
 (globalThis as {document?:unknown}).document??=sink;
 (globalThis as {ImageData?:unknown}).ImageData??=class{readonly data:Uint8ClampedArray;constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}};
});
buildHeroSprites();
const bytes=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>bytes.get(k)??null,setItem:(k:string,v:string)=>bytes.set(k,v),removeItem:(k:string)=>bytes.delete(k)});
type Save=ReturnType<typeof newSave>;
function slot(room=end):Save{const s=newSave();s.room=room;s.saveId='c_roof';s.coins=61;s.abilities=['light','swim','double'];s.bosses=['dark','bronze'];s.visited=['c_roof',WATER_GAUGE_ROOM,kiln,...(room===road?[road]:[])];s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,'q:asht_water':2,'hint:heal':1};return s;}
function run(s=slot(),slotId=-1,preview=false){
 const input=new Input(),game={input,settings:{lang:'en',shake:false,vibrate:false,flashes:false},setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
 const p=new Play(game,s,slotId,preview),writes:Save[]=[];Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{}});
 const save=p.autosave.bind(p);vi.spyOn(p,'autosave').mockImplementation(()=>{writes.push(deserialize(serialize(s)));save();});p.enter();
 const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE,status=()=>JSON.stringify([p.def.id,x(),feet(),p.player.onGround,p.hp,p.player.body.vx,p.player.body.vy]);
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
 const until=(ok:()=>boolean,n:number,...keys:Action[])=>{for(let i=0;i<n&&!ok();i++)tick(1,...keys);expect(ok(),status()).toBe(true);};
 const ground=(f:number)=>p.player.onGround&&p.player.body.vy>=0&&feet()===f;
 const fine=(target:number,f:number)=>{for(let i=0;i<600;i++){if(Math.abs(x()-target)<.125&&ground(f)&&Math.abs(p.player.body.vx)<.7){tick(3);return;}tick(1,...(Math.abs(x()-target)<.125?[]:[x()<target?'right' as const:'left' as const]));}throw Error('fine '+target+'/'+f+' '+status());};
 const jump=(target:number,f:number)=>{tick(2);for(let i=0;i<110;i++){if(i>0&&ground(f)&&Math.abs(x()-target)<.26){tick(5);return;}const k:Action[]=Math.abs(x()-target)<.2?[]:[x()<target?'right':'left'];if(i<24)k.push('jump');tick(1,...k);}throw Error('jump '+status());};
 const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>ground(f),100);};
 tick(4);return {p,s,input,writes,x,feet,status,tick,until,ground,fine,jump,drop};
}
type Run=ReturnType<typeof run>;


function actor(j:Run){const a=j.p.ents.find(e=>e instanceof RimKilnCacheTrial);if(!(a instanceof RimKilnCacheTrial))throw Error('missing actor '+j.status());return a;}
function enter(j:Run){
 j.fine(19.5,27);j.until(()=>j.x()<=14.5,110,'left');j.until(()=>j.ground(29),90);j.fine(14.5,29);
 for(const f of [26,23,20,17,14,11])j.jump(14.5,f);
 j.fine(9.5,11);j.until(()=>j.p.def.id===cache,130,'left');j.until(()=>j.ground(28),100);j.fine(55.5,28);
}
function up(j:Run){
 j.fine(41.5,28);j.jump(39.5,27);j.fine(31.5,27);j.jump(29.5,25);j.fine(22.5,25);for(const f of [23,20,17,14,11])j.jump(22.5,f);j.fine(17.5,11);
}
function leave(j:Run,dash=false){
 j.fine(17.5,11);j.fine(22.5,11);for(const f of [14,17,20,23,25])j.drop(f);
 j.until(()=>j.x()>=31.5,140,'right');j.until(()=>j.ground(27),100);j.until(()=>j.x()>=41.5,140,'right');j.until(()=>j.ground(28),100);
 if(dash){j.fine(57.5,28);j.tick(2);j.tick(1,'right','dash');}j.until(()=>j.p.def.id===road,220,'right');j.until(()=>j.ground(11),100);j.fine(9.5,11);
}
function driver(j:Run){return kilnCacheController({player:j.p.player,actor:actor(j),step:(m:number)=>{j.input.feed(m);j.p.update();return j.p.def.id===cache&&j.p.hp===5;}});}
test('actual old Road hidden entry, separate physical removals, claim +45 once and normal save, physical no-kit free return',()=>{
 bytes.clear();const j=run(slot(),0);expect(kilnCacheLinked(getRoom(cache),getRoom(road))).toBe(true);expect(known(j.p,getRoom(cache)!)).toBeNull();expect(roomInfos().get(road)?.hidden.some(d=>d.key===kilnCachePassKey())).toBe(true);
 enter(j);expect(kilnCacheDiscovered(j.s)).toBe(true);expect(j.s.flags[RIM_KILN_CACHE_RECEIPT]).toBeUndefined();up(j);
 const a=actor(j),c=driver(j);expect(a.slabs.every(s=>s.active)).toBe(true);expect(c.reveal(),JSON.stringify([j.status(),a.rays,a.holdTicks])).toBe(true);
 j.fine(11.5,11);j.tick(1,'up');expect(a.removedCount).toBe(1);j.tick(30,'up');expect(a.removedCount).toBe(1);j.tick(30,'left');expect(j.x()).toBeGreaterThan(10.9);
 j.fine(11.5,11);j.tick(2);j.tick(1,'up');expect(a.removedCount).toBe(2);
 const n=j.writes.length;expect(c.claim()).toBe(true);expect(j.s.coins).toBe(106);expect(j.s.flags[RIM_KILN_CACHE_RECEIPT]).toBe(1);expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.coins).toBe(106);
 j.tick(2);j.tick(1,'up');expect(j.writes.length).toBe(n+1);
 j.s.abilities=[];leave(j);expect(gateOpen(j.p,RIM_KILN_CACHE_GATE,[0,6])).toBe(false);expect(j.p.hp).toBe(5);
},85000);
test('actual dark, wrong close/front light, interruption and missing ownership do not reveal; real preview sequence cannot save',()=>{
 const j=run(slot(),1,true);enter(j);up(j);const a=actor(j),c=driver(j);
 j.fine(11.5,11);j.tick(1,'left');j.tick(30,'light');j.tick(1,'up');expect(a.removedCount).toBe(0);expect(a.revealed).toBe(false);
 j.fine(17.5,11);j.tick(1,'left');j.tick(5);j.p.light=0;j.tick(30,'light');expect(a.revealed).toBe(false);
 j.fine(22.5,11);for(const f of [14,17,20,23,25])j.drop(f);j.fine(25.5,25);j.tick(1,'right');j.tick(4);j.tick(1,'attack');j.tick(12);expect(j.p.light).toBeGreaterThan(0);j.fine(22.5,25);for(const f of [23,20,17,14,11])j.jump(22.5,f);j.fine(17.5,11);j.tick(1,'left');j.tick(5);j.tick(17,'light');expect(a.holdTicks).toBe(17);expect(a.revealed).toBe(false);j.tick(1);expect(a.holdTicks).toBe(0);
 j.s.abilities=[];j.tick(30,'light');expect(a.revealed).toBe(false);j.s.abilities=['light'];expect(c.reveal()).toBe(true);expect(c.remove()).toBe(true);expect(c.claim()).toBe(true);
 expect(j.writes).toEqual([]);expect(j.s.coins).toBe(61);expect(j.s.flags[RIM_KILN_CACHE_RECEIPT]).toBeUndefined();
},85000);
test('paid genuine old rooted archive reopens physical panels, repeat cannot pay; malformed pass falls back independently',()=>{
 const s=slot();s.room=cache;s.visited.push(cache);s.flags[kilnCachePassKey()]=1;s.flags[RIM_KILN_CACHE_RECEIPT]=1;s.coins=106;
 const j=run(s,0);expect(j.p.def.id).toBe(cache);expect(actor(j).removedCount).toBe(2);up(j);j.fine(7.5,11);const n=j.writes.length;j.tick(1,'up');expect(j.s.coins).toBe(106);expect(j.writes.length).toBe(n);
 j.s.abilities=['dash'];leave(j,true);expect(gateOpen(j.p,RIM_KILN_CACHE_GATE,[0,6])).toBe(false);expect(j.p.hp).toBe(5);j.s.abilities=['light','swim','double'];s.room=cache;s.flags[kilnCachePassKey()]=2;expect(run(s).p.def.id).toBe(road);
},85000);
