import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_MIRROR_ROAD_ROOM as road} from '../src/world/mirror-road-route';
import {RIM_MIRROR_CACHE_ROOM as cache,RIM_MIRROR_CACHE_RECEIPT,RIM_MIRROR_CACHE_GATE} from '../src/world/mirror-cache-route';
import {LAKE_CHIME_ROOM as chime} from '../src/world/lake-chime-route';
const end=road;
import {BIRD_ROOM} from '../src/world/bird-route';
import {LAKE_THREADS_ROOM} from '../src/world/expedition-lake-threads';
import {UPPER_PIER_ROOM} from '../src/world/expedition-upper-pier';
import {FANN_SALT_LIFT_BRAKE} from '../src/world/fann-salt-lift';
import {WATER_GAUGE_WEST} from '../src/world/expedition-water-gauge';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {RimMirrorCacheTrial} from '../src/game/entities/rim-mirror-cache-trial';
import {Current} from '../src/game/entities/mech';
import {gateOpen} from '../src/game/entities/mech';
import {mirrorCacheController} from '../src/world/mirror-cache-input';
import {QUIET_WATER_ID} from '../src/game/amulets';
import {mirrorCacheLinked,mirrorCacheDiscovered,mirrorCachePassKey} from '../src/story/expedition-mirror-cache-route';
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
function slot(room=end):Save{const s=newSave();s.room=room;s.saveId=chime;s.coins=44;s.abilities=['swim','double'];s.bosses=['dark','nahang'];s.visited=[UPPER_PIER_ROOM,LAKE_THREADS_ROOM,BIRD_ROOM,chime,...(room===road?[road]:[])];s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,[WATER_GAUGE_WEST]:1,'design:net':1,'boss:dark':1};return s;}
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


function actor(j:Run){const a=j.p.ents.find(e=>e instanceof RimMirrorCacheTrial);if(!(a instanceof RimMirrorCacheTrial))throw Error('missing actor '+j.status());return a;}
function enter(j:Run){j.fine(19.5,25);j.until(()=>j.x()<=14.5,110,'left');j.until(()=>j.ground(26),90);for(const f of [23,21,18,15,12])j.jump(14.5,f);j.jump(9.5,11);j.until(()=>j.p.def.id===cache,120,'left');j.until(()=>j.ground(28),90);j.fine(45.5,28);}
function driver(j:Run){const a=actor(j),c=j.p.ents.find(e=>e instanceof Current) as Current;return mirrorCacheController({player:j.p.player,actor:a,map:j.p.map,phaseTick:()=>c.t,step:(m:number)=>{j.input.feed(m);j.p.update();return j.p.def.id===cache&&j.p.hp===5;}});}
function leave(j:Run){j.fine(17.5,27);j.jump(14.5,24);j.jump(14.5,21);j.fine(54.5,21);j.drop(24);j.drop(27);j.until(()=>j.p.def.id===road,130,'right');j.until(()=>j.ground(11),90);j.fine(9.5,11);}
function direct(j:Run){j.fine(57.5,28);j.jump(54.5,27);j.jump(54.5,24);j.jump(54.5,21);j.fine(14.5,21);j.drop(24);j.drop(26);j.fine(20.5,27);}
test('actual old Road hidden entrance, low-air opposing true swim and refill, once +40 maker mark ordinary save, no-kit free return',()=>{
 bytes.clear();const j=run(slot(),0);expect(mirrorCacheLinked(getRoom(cache),getRoom(road))).toBe(true);expect(known(j.p,getRoom(cache)!)).toBeNull();expect(roomInfos().get(road)?.hidden.some(d=>d.key===mirrorCachePassKey())).toBe(true);enter(j);expect(mirrorCacheDiscovered(j.s)).toBe(true);expect(j.s.coins).toBe(44);expect(j.s.flags[RIM_MIRROR_CACHE_RECEIPT]).toBeUndefined();
 const a=actor(j),c=driver(j);expect(c.dive(true,true),JSON.stringify([j.status(),a.phase,a.opposedDistance])).toBe(true);expect(a.refillWitness).toBe(true);expect(a.opposedDistance).toBeGreaterThanOrEqual(80);expect(j.p.player.air).toBe(600);const n=j.writes.length;expect(c.read()).toBe(true);expect(j.s.flags[RIM_MIRROR_CACHE_RECEIPT]).toBe(1);expect(j.s.coins).toBe(84);expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.coins).toBe(84);j.tick(2);j.tick(1,'up');expect(j.writes.length).toBe(n+1);j.s.abilities=[];leave(j);expect(gateOpen(j.p,RIM_MIRROR_CACHE_GATE,[0,6])).toBe(false);expect(j.p.hp).toBe(5);
},85000);
test('actual wrong-phase faster swim to same dry bank and ordinary dry bypass cannot earn maker mark',()=>{const j=run(slot());enter(j);const c=driver(j),a=actor(j);expect(c.dive(false)).toBe(true);expect(c.read()).toBe(false);expect(a.earned).toBe(false);leave(j);j.until(()=>j.p.def.id===cache,100,'left');j.until(()=>j.ground(28),90);direct(j);j.tick(1,'up');expect(actor(j).earned).toBe(false);expect(j.s.coins).toBe(44);expect(j.s.flags[RIM_MIRROR_CACHE_RECEIPT]).toBeUndefined();},85000);
test('actual owned-equipped Still Water full natural low-air route in disposable preview earns local witness only',()=>{const s=slot();s.amulets=[QUIET_WATER_ID];s.equipped=[QUIET_WATER_ID];const j=run(s,2,true);enter(j);expect(j.p.quietWaterAir).toBe(true);const a=actor(j),c=driver(j);expect(c.dive(true,true),JSON.stringify([j.status(),a.phase,a.opposedDistance])).toBe(true);expect(c.read()).toBe(true);expect(j.s.coins).toBe(44);expect(j.s.flags[RIM_MIRROR_CACHE_RECEIPT]).toBeUndefined();expect(j.writes).toEqual([]);},85000);
test('actual raw malformed discoveries do not reveal or restore, old Road independent root',()=>{const s=slot();s.visited.push(cache);s.flags[mirrorCachePassKey()]=2;const j=run(s);expect(known(j.p,getRoom(cache)!)).toBeNull();s.room=cache;s.flags[RIM_MIRROR_CACHE_RECEIPT]=1;expect(run(s).p.def.id).toBe(road);});
