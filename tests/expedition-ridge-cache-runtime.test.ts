import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_RIDGE_ROOM as road,RIM_RIDGE_APPROACH} from '../src/world/ridge-route';
const end=cache;
import {AVALANCHE_RIBS_ROOM as ribs} from '../src/world/expedition-avalanche-ribs';
import {RimRidgeCacheSeam,RimRidgeCacheClaim} from '../src/game/entities/rim-ridge-cache';
import {RIM_RIDGE_CACHE_ROOM as cache,RIM_RIDGE_CACHE_GATE,RIM_RIDGE_CACHE_RECEIPT} from '../src/world/ridge-cache-route';
import {ridgeCacheLinked,ridgeCachePassKey,ridgeCacheDiscovered} from '../src/story/expedition-ridge-cache-route';
import {getRoom} from '../src/world/world';
import {known,roomInfos} from '../src/ui/worldmap';
import {gateOpen} from '../src/game/entities/mech';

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
function slot(room=road):Save{const s=newSave();s.room=room;s.saveId='v_camp';s.coins=44;s.abilities=['wall','swim','double'];s.bosses=['dark','dev'];s.visited=['v_camp','v_roof',ribs,road,...(room===end?[end]:[])];s.flags={'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1,[RIM_RIDGE_APPROACH]:1};return s;}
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

function start(j:Run){j.fine(44.5,30);for(const f of [27,24,21,18,15])j.jump(44.5,f);j.fine(34.5,15);}
function enter(j:Run,hold=4){j.tick(7,'jump');j.until(()=>j.p.player.wallDir===1,80,'right','jump');j.tick(hold,'right');const a=j.p.ridgeCacheSeam;expect(a?.gripTicks).toBeGreaterThanOrEqual(hold);j.tick(1,'left','jump');return a;}
function claim(j:Run){j.until(()=>j.ground(28),100);j.fine(42.5,28);j.tick(2);j.until(()=>j.feet()<=25.95,50,'jump');j.until(()=>j.x()<=39.5,80,'left','jump');j.until(()=>j.ground(26),100);j.fine(32.5,26);j.tick(2);j.until(()=>j.feet()<=23.95,50,'jump');j.until(()=>j.x()<=29.5,80,'left','jump');j.until(()=>j.ground(24),100);j.fine(22.5,24);for(const f of [23,20,17,14,11])j.jump(22.5,f);j.fine(12.5,11);}
function leave(j:Run){j.fine(22.5,11);for(const f of [14,17,20,23])j.drop(f);j.tick(1,'down','jump');j.until(()=>j.ground(24),100);j.until(()=>j.x()>=32.5,100,'right');j.until(()=>j.ground(26),100);j.until(()=>j.x()>=42.5,120,'right');j.until(()=>j.ground(28),100);j.fine(57.5,28);j.until(()=>j.p.def.id===road,100,'right');j.until(()=>j.x()>=38.5,130,'right');j.until(()=>j.ground(15),90);}
test('actual Ridge Cache hidden walljump, ordinary slot one +35 claim, no-kit free return',()=>{
 const j=run(slot(),0);expect(ridgeCacheLinked(getRoom(cache),getRoom(road))).toBe(true);expect(known(j.p,getRoom(cache)!)).toBeNull();expect(roomInfos().get(road)?.hidden.some(d=>d.key===ridgeCachePassKey())).toBe(true);
 start(j);expect(j.p.ridgeCacheSeam).toBeInstanceOf(RimRidgeCacheSeam);const a=enter(j);expect(a?.gateReady).toBe(true);j.until(()=>j.p.def.id===cache,65,'left','jump');expect(ridgeCacheDiscovered(j.s)).toBe(true);expect(j.s.coins).toBe(44);expect(j.s.flags[RIM_RIDGE_CACHE_RECEIPT]).toBeUndefined();
 claim(j);const b=j.p.ents.find(e=>e instanceof RimRidgeCacheClaim);expect(b?.entered).toBe(true);const n=j.writes.length;j.tick(1,'up');j.tick(2);expect(b?.earned).toBe(true);expect(j.s.flags[RIM_RIDGE_CACHE_RECEIPT]).toBe(1);expect(j.s.coins).toBe(79);expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.coins).toBe(79);j.tick(1,'up');j.tick(2);expect(j.s.coins).toBe(79);j.s.abilities=[];leave(j);expect(gateOpen(j.p,RIM_RIDGE_CACHE_GATE,[30,6])).toBe(false);expect(j.p.hp).toBe(5);
},85000);
test('short grip fails and a naked visited state stays hidden',()=>{const j=run();j.s.visited.push(cache);expect(known(j.p,getRoom(cache)!)).toBeNull();start(j);const a=enter(j,1);expect(a?.gateReady).toBe(false);j.tick(65,'left','jump');expect(j.p.def.id).toBe(road);expect(j.s.flags[RIM_RIDGE_CACHE_RECEIPT]).toBeUndefined();},85000);
import {replayRidgeCache,replayRidgeCacheReturn} from '../src/world/ridge-cache-replay';
test('native graph replay authentic outward and no-kit return; missing Wall and altered actual grip fail',()=>{
 const r=getRoom(road)!,c=getRoom(cache)!;
 expect(replayRidgeCache(r,c,new Set(['wall']))).toBe(true);expect(replayRidgeCacheReturn(c,r)).toBe(true);expect(replayRidgeCache(r,c,new Set())).toBe(false);
 const rows=r.rows.slice();rows[9]=rows[9]!.slice(0,35)+'.'+rows[9]!.slice(36);expect(replayRidgeCache({...r,rows},c,new Set(['wall']))).toBe(false);
});
test('strict cache archive, legacy gate separate, and real ordinary late grip cannot enter',()=>{
 const s=slot();s.visited.push(cache);s.flags[ridgeCachePassKey()]=1;s.room=cache;
 const a=run(s);expect(a.p.def.id).toBe(road);expect(gateOpen(a.p,'all:ab:wall,boss:dev')).toBe(true);
 start(a);a.tick(7,'jump');a.until(()=>a.p.player.wallDir===1,80,'right','jump');a.tick(70,'right');a.tick(1,'left','jump');a.tick(60,'left','jump');expect(a.p.def.id).toBe(road);expect(s.flags[RIM_RIDGE_CACHE_RECEIPT]).toBeUndefined();
 const paid=slot();paid.visited.push(cache);paid.flags[ridgeCachePassKey()]=1;paid.flags[RIM_RIDGE_CACHE_RECEIPT]=1;paid.room=cache;const b=run(paid);expect(b.p.def.id).toBe(cache);
 for(const bad of [true,'1',2,-1]){const forged=slot();forged.room=cache;forged.visited.push(cache);forged.flags[RIM_RIDGE_CACHE_RECEIPT]=1;forged.flags[ridgeCachePassKey()]=bad as unknown as number;expect(run(forged).p.def.id).toBe(road);}
});
test('genuine disposable preview visit remains local and never pays or writes ordinary save',()=>{
 const j=run(slot(),2,true);start(j);enter(j);j.until(()=>j.p.def.id===cache,65,'left','jump');claim(j);j.tick(1,'up');j.tick(2);expect(j.s.coins).toBe(44);expect(j.s.flags[RIM_RIDGE_CACHE_RECEIPT]).toBeUndefined();expect(j.writes).toEqual([]);
},85000);
