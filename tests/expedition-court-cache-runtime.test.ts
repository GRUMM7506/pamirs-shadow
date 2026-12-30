import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {HISOR_WATCH_CHANGE_ROOM as watch,HISOR_WATCH_CHANGE_KEPT} from '../src/world/expedition-hisor-watch-change';
import {HISOR_SEAL_TRIAL_READ} from '../src/world/expedition-hisor-seal-test';
import {HISOR_GUARDIANS} from '../src/game/save';
import {HISOR_LEDGER} from '../src/world/hisor-ledger';
import {HISOR_HALL_OPEN} from '../src/world/expedition-hisor-hall';
import {HISOR_THRONE_READY,HISOR_THRONE_HATCH} from '../src/game/hisor-throne-ending';
import {RimCourtCacheSeam,RimCourtCacheClaim} from '../src/game/entities/rim-court-cache';
import {RIM_COURT_ROAD_ROOM as road} from '../src/world/court-rim-road-route';
import {RIM_COURT_CACHE_ROOM as cache,RIM_COURT_CACHE_GATE as gate,RIM_COURT_CACHE_RECEIPT as receipt} from '../src/world/court-rim-cache-route';
import {courtCacheController} from '../src/world/court-cache-input';
import {courtCacheLinked,courtCacheDiscovered,courtCachePassKey} from '../src/story/expedition-court-cache-route';
import {COURT_CACHE_SLIP_KEY,courtCacheHasSlip} from '../src/story/expedition-court-cache-reward';
import {known,roomInfos} from '../src/ui/worldmap';
import {T} from '../src/engine/tilemap';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {mask} from './helpers';
import {getRoom} from '../src/world/world';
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
// This is an already lawful old post-Throne save, not a newly minted hatch.
// The original actual keeper/lever authorization tests run independently.
function slot(room=road):Save{const s=newSave();s.room=room;s.saveId='h_gate';s.visited=['c_alley','h_gate','h_seal_test',watch,'h_wall','h_tower','h_open_ledger','h_hall','h_dungeon','h_throne',road,...(room===cache?[cache]:[])];s.difficulty='normal';s.coins=81;s.abilities=['hook','light'];s.bosses=[...HISOR_GUARDIANS,'shadow'];s.flags={[HISOR_SEAL_TRIAL_READ]:1,[HISOR_WATCH_CHANGE_KEPT]:1,[HISOR_LEDGER.done]:1,[HISOR_HALL_OPEN]:1,[HISOR_THRONE_READY]:1,[HISOR_THRONE_HATCH]:1};s.collected=['older-item'];return s;}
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




function seam(j:Run){const a=j.p.courtCacheSeam;if(!(a instanceof RimCourtCacheSeam))throw Error('missing cache seam '+j.status());return a;}
function localClaim(j:Run){const a=j.p.ents.find(e=>e instanceof RimCourtCacheClaim);if(!(a instanceof RimCourtCacheClaim))throw Error('missing cache claim '+j.status());return a;}
function driver(j:Run){return courtCacheController({player:j.p.player,step:m=>{j.input.feed(m);j.p.update();return j.p.hp===5;}});}
function control(j:Run){expect(j.p.def.id).toBe(road);j.fine(17.5,33);j.jump(12.5,31);j.fine(11.5,31);for(const f of [29,26,23,20,17,14,11])j.jump(11.5,f);j.fine(9.5,11);}
function cross(j:Run){j.drop(11);j.until(()=>j.p.def.id===cache,100,'left');j.until(()=>j.ground(28),100);}
function back(j:Run){const c=driver(j);expect(c.descend(),j.status()).toBe(true);j.s.abilities=[];j.s.flags[HISOR_THRONE_HATCH]=0;j.until(()=>j.p.def.id===road,100,'right');const g=j.p.ents.find(e=>e instanceof Gate&&e.flag===gate);expect(g).toBeInstanceOf(Gate);j.until(()=>(g as Gate).solid.active,100,'right');j.fine(9.5,11);expect(j.p.hp).toBe(5);}
test('actual lawful old Road to local third ring, released native pop then supported real Charog, physical secret discovery and separate +55 repair slip; no-kit true reverse',()=>{
 bytes.clear();const j=run(slot(),0);expect(courtCacheLinked(getRoom(cache),getRoom(road))).toBe(true);const key=courtCachePassKey(),old={...j.s.flags};
 expect(known(j.p,getRoom(cache)!)).toBeNull();for(const [a,b] of [[road,cache],[cache,road]]){const i=roomInfos().get(a!)!;expect(i.hidden.some(d=>d.to===b&&d.key===key)).toBe(true);expect(i.doors.some(d=>d.to===b)).toBe(false);}
 control(j);const a=seam(j),c=driver(j);expect(gateOpen(j.p,gate,[0,6])).toBe(false);expect(c.ring(a),JSON.stringify([j.status(),a.phase,a.hookWitness,a.hookReleased,a.landingWitness])).toBe(true);
 expect(a.gateReady).toBe(false);j.tick(25);expect(a.lightWitness).toBe(0);expect(j.s.flags[key]).toBeUndefined();expect(j.s.flags[receipt]).toBeUndefined();
 const oldRivet=j.p.map.raw(1,5);j.p.map.set(1,5,T.SOLID);j.tick(20,'light');expect(a.gateReady).toBe(false);j.p.map.set(1,5,oldRivet); // Mount mutation invalidates this actual attempt, require real retry.
 j.drop(11);j.fine(9.5,11);expect(c.ring(a),j.status()).toBe(true);expect(c.illuminate(a),j.status()).toBe(true);expect(a.gateReady).toBe(true);expect(j.s.flags[key]).toBeUndefined();expect(known(j.p,getRoom(cache)!)).toBeNull();
 cross(j);expect(courtCacheDiscovered(j.s)).toBe(true);expect(known(j.p,getRoom(cache)!)).toBe('visited');expect(j.s.flags[receipt]).toBeUndefined();expect(j.s.coins).toBe(81);expect(driver(j).climb(),j.status()).toBe(true);const claim=localClaim(j),n=j.writes.length;j.tick(1,'up');expect(claim.earned).toBe(true);expect(courtCacheHasSlip(j.s)).toBe(true);expect(j.s.coins).toBe(136);expect(j.s.collected).toEqual(['older-item',COURT_CACHE_SLIP_KEY]);expect(j.s.amulets).toEqual([]);expect(j.s.ending).toBeNull();expect(j.s.flags).toEqual({...old,[key]:1,[receipt]:1});expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.coins).toBe(136);expect(loadSlot(0)?.flags[receipt]).toBe(1);j.tick(3);j.tick(1,'up');expect(j.writes.length).toBe(n+1);back(j);
},100000);
test('ordinary direct walk denied, no Light/Star shortcut or fake pass; authentic preview cannot pay or modify slot',()=>{
 const j=run(slot(),2,true),key=courtCachePassKey();control(j);j.s.abilities=['hook'];const star=vi.spyOn(j.p,'perk').mockImplementation(k=>k==='starjump');j.tick(1,'up');expect(j.p.lighting).toBe(true);expect(seam(j).phase).toBe('idle');j.tick(100,'left');star.mockRestore();expect(j.p.def.id).toBe(road);expect(j.s.flags[key]).toBeUndefined();j.fine(9.5,11);j.s.abilities=['hook','light'];const a=seam(j),c=driver(j);expect(c.ring(a),j.status()).toBe(true);expect(c.illuminate(a),j.status()).toBe(true);const before=bytes.get('expedition4:pamir_shadow_slot_2');cross(j);expect(driver(j).climb(),j.status()).toBe(true);const n=j.writes.length;j.tick(1,'up');expect(localClaim(j).earned).toBe(true);expect(j.s.flags[receipt]).toBeUndefined();expect(j.s.coins).toBe(81);expect(j.s.collected).toEqual(['older-item']);expect(j.writes.length).toBe(n);expect(bytes.get('expedition4:pamir_shadow_slot_2')).toBe(before);
},100000);
test('strict raw archive and one-time slip, token-only/receipt-only cannot fabricate new claim',()=>{
 const s=slot(cache);s.flags[courtCachePassKey()]=1;s.flags[receipt]=1;s.collected.push(COURT_CACHE_SLIP_KEY);const j=run(s);expect(j.p.def.id).toBe(cache);expect(driver(j).climb(),j.status()).toBe(true);j.tick(1,'up');expect(j.s.coins).toBe(81);expect(j.s.collected.filter(k=>k===COURT_CACHE_SLIP_KEY)).toHaveLength(1);
 const bad=slot(cache);bad.flags[courtCachePassKey()]=1;bad.flags[receipt]=1;expect(run(bad).p.def.id).toBe(road);const fake=slot(cache);fake.flags[courtCachePassKey()]=true as unknown as number;fake.flags[receipt]=1;fake.collected.push(COURT_CACHE_SLIP_KEY);expect(run(fake).p.def.id).toBe(road);
},100000);
