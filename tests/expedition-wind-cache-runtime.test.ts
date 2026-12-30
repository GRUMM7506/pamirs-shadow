import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {PAMIR_TRACK07_ROOM as prior} from '../src/world/pamir-track07-route';
import {PAMIR_TRACK06_ROOM as six} from '../src/world/pamir-track06-route';
import {PAMIR_TRACK05_ROOM as five} from '../src/world/pamir-track05-route';
import {PAMIR_TRACK04_ROOM as four} from '../src/world/pamir-track04-route';
import {PAMIR_TRACK03_ROOM as three} from '../src/world/pamir-track03-route';
import {PAMIR_TRACK02_ROOM as two} from '../src/world/pamir-track02-route';
import {PAMIR_TRACK_ROOM as one} from '../src/world/pamir-track-route';
import {WATCH_REAR_ROOM as rear} from '../src/world/expedition-watch-rear';
import {RimWindCacheSeam,RimWindCacheClaim} from '../src/game/entities/rim-wind-cache';
import {RIM_WIND_ROAD_ROOM as road,RIM_WIND_ROAD_RECEIPT as approach} from '../src/world/wind-rim-road-route';
import {RIM_WIND_CACHE_ROOM as cache,RIM_WIND_CACHE_GATE as gate,RIM_WIND_CACHE_RECEIPT as receipt,RIM_WIND_CACHE_LAYOUT as L} from '../src/world/wind-rim-cache-route';
import {windCacheLinked,windCacheDiscovered,windCachePassKey,windCachePaid,windCacheHasPatch,WIND_CACHE_PATCH_KEY} from '../src/story/expedition-wind-cache-route';
import {windCacheController} from '../src/world/wind-cache-input';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {mask} from './helpers';
import {getRoom} from '../src/world/world';
import {known,roomInfos} from '../src/ui/worldmap';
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
function slot(room=road):Save{const s=newSave();s.room=room;s.saveId='c_roof';s.visited=['c_roof',rear,one,two,three,four,five,six,prior,road,...(room===cache?[cache]:[])];s.difficulty='normal';s.coins=77;s.abilities=['wall','swim','double','hook'];s.bosses=['dark','leopard'];s.flags={'sogd_public:open':1,'design:lift':1,'design:west':1,'design:net':1};s.collected=['older-item'];return s;}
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





function actor(j:Run){const a=j.p.windCacheSeam;if(!(a instanceof RimWindCacheSeam))throw Error('missing seam '+j.status());return a;}
function gateEntity(j:Run){const g=j.p.ents.find(e=>e instanceof Gate&&e.flag===gate&&e.y===0);if(!(g instanceof Gate))throw Error('missing gate '+j.status());return g;}
function atControl(j:Run){expect(j.p.def.id).toBe(road);j.fine(12.5,11);for(const f of [14,17,20,22,24])j.drop(f);j.fine(16.5,24);j.until(()=>j.x()>=23.5,140,'right');j.until(()=>j.ground(29),100);j.fine(42.5,29);j.jump(45.5,26);for(const f of [23,20,17,14,11])j.jump(45.5,f);j.fine(53.5,11);}
function driver(j:Run){return windCacheController({player:j.p.player,step:m=>{j.input.feed(m);j.p.update();return j.p.hp===5;}});}
function enter(j:Run){const oldReceipt=j.s.flags[receipt],oldDiscovery=windCacheDiscovered(j.s),oldCoins=j.s.coins,a=actor(j),c=driver(j);expect(c.ring(a),JSON.stringify([j.status(),a.phase,a.hookWitness,a.hookReleased,a.landingWitness])).toBe(true);expect(a.gateReady).toBe(true);expect(j.s.flags[receipt]).toBe(oldReceipt);expect(windCacheDiscovered(j.s)).toBe(oldDiscovery);expect(j.s.coins).toBe(oldCoins);j.until(()=>!gateEntity(j).solid.active,100);j.jump(43.5,3);j.tick(2);j.until(()=>j.p.def.id===cache,100,'jump');j.until(()=>L.shaftTreads.some(f=>j.ground(f))||j.ground(L.shoulder[2]),100);const floors=[...L.shaftTreads].reverse();let i=floors.findIndex(f=>j.ground(f)&&j.x()>=L.shaft[0]&&j.x()<L.shaft[1]+1);if(i<0){expect(j.ground(33)).toBe(true);expect(j.x()).toBeGreaterThanOrEqual(17);expect(j.x()).toBeLessThan(21);j.jump(14.5,31);i=0;}for(const f of floors.slice(i+1))j.jump(14.5,f);j.fine(43.5,11);expect(j.s.flags[receipt]).toBe(oldReceipt);expect(j.s.coins).toBe(oldCoins);expect(windCacheDiscovered(j.s)).toBe(true);}
function leave(j:Run){j.fine(14.5,11);for(const f of [13,16,19,22,25,28,31])j.drop(f);j.tick(2);j.until(()=>j.p.def.id===road,100,'down','jump');j.until(()=>j.ground(3)||j.ground(5),100);j.until(()=>gateEntity(j).solid.active,100);if(j.ground(3))j.drop(5);j.drop(11);j.fine(53.5,11);expect(gateOpen(j.p,gate,[43,0])).toBe(false);}
test('actual old Road archive without prior trial or rest, third native released ring and true shelf unlock, hidden passage and fresh one-time patch plus 60, free no-kit escape',()=>{
 bytes.clear();const j=run(slot(),0);expect(windCacheLinked(getRoom(cache),getRoom(road))).toBe(true);atControl(j);const a=actor(j);expect(j.s.flags[approach]).toBeUndefined();expect(j.p.anchors()).toHaveLength(3);expect(a.gateReady).toBe(false);expect(gateEntity(j).solid.active).toBe(true);expect(known(j.p,getRoom(cache)!)).toBeNull();expect(roomInfos().get(road)?.hidden.some(d=>d.key===windCachePassKey()&&d.to===cache)).toBe(true);expect(roomInfos().get(cache)?.hidden.some(d=>d.key===windCachePassKey()&&d.to===road)).toBe(true);expect(roomInfos().get(road)?.doors.some(d=>d.to===cache)).toBe(false);expect(roomInfos().get(cache)?.doors.some(d=>d.to===road)).toBe(false);expect(windCachePassKey()).toBe('pass:rim_wind_cache|rim_wind_road@y-5,1155');
 j.s.visited.push(cache);j.s.flags[windCachePassKey()]=true as unknown as number;expect(known(j.p,getRoom(cache)!)).toBeNull();Reflect.deleteProperty(j.s.flags,windCachePassKey());j.s.flags['pass:rim_wind_cache|rim_wind_road@y-5,1154.5']=1;expect(known(j.p,getRoom(cache)!)).toBeNull();Reflect.deleteProperty(j.s.flags,'pass:rim_wind_cache|rim_wind_road@y-5,1154.5');j.s.visited=j.s.visited.filter(v=>v!==cache);
 enter(j);const claim=j.p.ents.find(e=>e instanceof RimWindCacheClaim);expect(claim).toMatchObject({entered:true,earned:false});expect(windCacheDiscovered(j.s)).toBe(true);expect(known(j.p,getRoom(cache)!)).toBe('visited');expect(j.s.coins).toBe(77);expect(windCachePaid(j.s)).toBe(false);expect(windCacheHasPatch(j.s)).toBe(false);expect(j.s.flags[approach]).toBeUndefined();
 const n=j.writes.length,old=[...j.s.collected];j.s.flags[receipt]=1;j.tick(1,'up');expect(j.p.toast?.text).toBe('An old sack sheltered beneath the snow.');expect(windCacheHasPatch(j.s)).toBe(false);expect(j.s.coins).toBe(77);expect(j.s.collected).toEqual(old);expect(j.writes.length).toBe(n);Reflect.deleteProperty(j.s.flags,receipt);j.tick(3);j.tick(1,'up');expect(claim).toMatchObject({earned:true});expect(j.s.coins).toBe(137);expect(windCacheHasPatch(j.s)).toBe(true);expect(j.s.collected).toEqual([...old,WIND_CACHE_PATCH_KEY]);expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.flags[receipt]).toBe(1);expect(loadSlot(0)?.collected).toContain(WIND_CACHE_PATCH_KEY);expect(j.s.flags[approach]).toBeUndefined();j.tick(3);j.tick(1,'up');expect(j.writes.length).toBe(n+1);expect(j.s.coins).toBe(137);j.s.abilities=[];j.s.bosses=[];Reflect.deleteProperty(j.s.flags,'boss:leopard');leave(j);expect(j.p.hp).toBe(5);j.s.abilities=['hook'];j.s.bosses=['leopard'];enter(j);const repeat=j.writes.length;j.tick(1,'up');expect(j.writes.length).toBe(repeat);expect(j.s.coins).toBe(137);expect(j.s.collected.filter(k=>k===WIND_CACHE_PATCH_KEY)).toHaveLength(1);
},100000);
test('disposable genuine native route yields local patch only and never updates ordinary save',()=>{
 const j=run(slot(),2,true);atControl(j);const before=bytes.get('expedition4:pamir_shadow_slot_2'),n=j.writes.length;enter(j);const claim=j.p.ents.find(e=>e instanceof RimWindCacheClaim);j.tick(1,'up');expect(claim).toMatchObject({entered:true,earned:true});expect(j.s.coins).toBe(77);expect(windCachePaid(j.s)).toBe(false);expect(windCacheHasPatch(j.s)).toBe(false);expect(j.s.collected).toEqual(['older-item']);expect(j.writes.length).toBe(n);expect(bytes.get('expedition4:pamir_shadow_slot_2')).toBe(before);
},100000);
test('cold own Hook or canonical Leopard independently, no fresh inspection cannot arm native third ring; malformed archive does not fabricate paid patch',()=>{
 const j=run(slot());atControl(j);const a=actor(j);const cold=()=>{j.tick(2);j.tick(1,'up');expect(a.gateReady).toBe(false);expect(a.phase).toBe('idle');expect(gateOpen(j.p,gate,[43,0])).toBe(false);};j.s.abilities=[];cold();j.s.abilities=['hook'];j.s.bosses=[];j.s.flags['boss:leopard']='1' as unknown as number;cold();j.s.bosses=['leopard'];expect(a.phase).toBe('idle');expect(gateEntity(j).solid.active).toBe(true);
 const valid=slot(cache);valid.flags[windCachePassKey()]=1;valid.flags[receipt]=1;valid.collected.push(WIND_CACHE_PATCH_KEY);expect(run(valid).p.def.id).toBe(cache);expect(windCacheHasPatch(valid)).toBe(true);
 for(const bad of [true,2,'1']){const altered=slot(cache);altered.flags[windCachePassKey()]=1;altered.flags[receipt]=bad as number;altered.collected.push(WIND_CACHE_PATCH_KEY);expect(run(altered).p.def.id).toBe(road);expect(windCacheHasPatch(altered)).toBe(false);}
 const rawOnly=slot(cache);rawOnly.flags[windCachePassKey()]=1;rawOnly.flags[receipt]=1;expect(run(rawOnly).p.def.id).toBe(road);expect(windCacheHasPatch(rawOnly)).toBe(false);
},100000);
