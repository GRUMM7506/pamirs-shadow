import './helpers/quiet-passages';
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
import {RimCourtRoadTrial} from '../src/game/entities/rim-court-road';
import {RIM_COURT_ROAD_ROOM as road,RIM_COURT_ROAD_GATE as gate,RIM_COURT_ROAD_RECEIPT as receipt} from '../src/world/court-rim-road-route';
import {courtRoadController} from '../src/world/court-road-input';
import {courtRoadLinked,courtRoadEarned,courtRoadAllows} from '../src/story/expedition-court-road-route';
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
function slot(room=watch):Save{const s=newSave();s.room=room;s.saveId='h_gate';s.visited=['c_alley','h_gate','h_seal_test',watch,'h_wall','h_tower','h_open_ledger','h_hall','h_dungeon','h_throne',...(room===road?[road]:[])];s.difficulty='normal';s.coins=81;s.abilities=['hook'];s.bosses=[...HISOR_GUARDIANS,'shadow'];s.flags={[HISOR_SEAL_TRIAL_READ]:1,[HISOR_WATCH_CHANGE_KEPT]:1,[HISOR_LEDGER.done]:1,[HISOR_HALL_OPEN]:1,[HISOR_THRONE_READY]:1,[HISOR_THRONE_HATCH]:1};s.collected=['older-item'];return s;}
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




function actor(j:Run){const a=j.p.courtRoadTrial;if(!(a instanceof RimCourtRoadTrial))throw Error('missing trial '+j.status());return a;}
function driver(j:Run){return courtRoadController({player:j.p.player,step:m=>{j.input.feed(m);j.p.update();return j.p.hp===5;}});}
function oldApron(j:Run){expect(j.p.def.id).toBe(watch);const walk=(target:number)=>{for(let i=0;i<86;i++){const d=target-j.x();if(Math.abs(d)<=.2)return;j.tick(Math.max(1,Math.min(55,Math.floor((Math.abs(d)-.2)*7))),d>0?'right':'left');j.tick(8);}throw Error('old walk '+target+' '+j.status());};const hop=(t=29)=>{j.tick(t,'left','jump');j.tick(25);};walk(116.8);hop();expect(j.ground(11)).toBe(true);walk(109.7);hop();expect(j.ground(11)).toBe(true);walk(48.6);expect(j.ground(16)).toBe(true);hop(26);expect(j.ground(13)).toBe(true);walk(20.5);j.fine(18.5,13);}
function toRoof(j:Run){j.jump(14.5,11);for(const f of [9,6,3])j.jump(14.5,f);}
function enter(j:Run){oldApron(j);toRoof(j);j.tick(2);j.until(()=>j.p.def.id===road,100,'jump');j.until(()=>[28,31,33].some(f=>j.ground(f)),100);if(j.ground(28))j.drop(31);if(j.ground(31)){j.until(()=>j.x()>=17.5,100,'right');j.until(()=>j.ground(33),100);}j.fine(18.5,33);j.jump(14.5,31);j.jump(14.5,28);j.fine(18.5,28);}
function leave(j:Run){j.until(()=>j.x()>=25.5,100,'right');j.until(()=>j.ground(24)||j.ground(33),100);if(j.ground(24)){j.until(()=>j.x()<=26.5,100,'left');j.until(()=>j.ground(33),100);}j.fine(18.5,33);j.jump(14.5,31);j.tick(2);j.until(()=>j.p.def.id===watch,100,'down','jump');j.until(()=>j.ground(3),100);const g=j.p.ents.find(e=>e instanceof Gate&&e.flag===gate);expect(g).toBeInstanceOf(Gate);j.until(()=>(g as Gate).solid.active,100);for(const f of [6,9,11])j.drop(f);j.until(()=>j.x()>=18.5,100,'right');j.until(()=>j.ground(13),100);j.fine(18.5,13);}
test('actual lawful old Watch apron, genuine right hook and released pop, stable independent stone stop then genuine left hook and fresh read, raw1 once, no story mutation or payout, free no-kit return',()=>{
 bytes.clear();const j=run(slot(),0);expect(courtRoadLinked(getRoom(road),getRoom(watch))).toBe(true);const flags={...j.s.flags};enter(j);const a=actor(j),c=driver(j);expect(a.phase).toBe('idle');expect(j.p.anchors().filter(v=>v.active)).toEqual([]);expect(c.first(a),JSON.stringify([j.status(),a.phase,a.firstWitness,a.firstReleased,a.middleStopped])).toBe(true);expect(a.middleStopped).toBe(true);expect(a.secondWitness).toBe(false);expect(j.s.flags[receipt]).toBeUndefined();expect(c.second(a),JSON.stringify([j.status(),a.phase,a.secondWitness,a.secondReleased])).toBe(true);expect(j.s.flags[receipt]).toBeUndefined();const n=j.writes.length;expect(c.read(a)).toBe(true);expect(j.s.flags[receipt]).toBe(1);expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.flags[receipt]).toBe(1);expect(j.s.flags).toEqual({...flags,...Object.fromEntries(Object.entries(j.s.flags).filter(([k])=>k.startsWith('pass:')||k.startsWith('hint:'))),[receipt]:1});expect(j.s.coins).toBe(81);expect(j.s.collected).toEqual(['older-item']);expect(j.s.ending).toBeNull();j.tick(2);j.tick(1,'up');expect(j.writes.length).toBe(n+1);j.s.abilities=[];j.s.flags[HISOR_THRONE_HATCH]=0;leave(j);expect(j.p.hp).toBe(5);expect(gateOpen(j.p,gate,[13,0])).toBe(false);
},100000);
test('true local preview two rings produce only ephemeral read, no monetary or finale mutation and no slot write',()=>{
 const j=run(slot(),2,true);enter(j);const before=bytes.get('expedition4:pamir_shadow_slot_2'),n=j.writes.length,a=actor(j),c=driver(j);expect(c.first(a)).toBe(true);expect(c.second(a)).toBe(true);expect(c.read(a)).toBe(true);expect(a.earned).toBe(true);expect(courtRoadEarned(j.s)).toBe(false);expect(j.s.coins).toBe(81);expect(j.s.ending).toBeNull();expect(j.writes.length).toBe(n);expect(bytes.get('expedition4:pamir_shadow_slot_2')).toBe(before);
},100000);
test('old Watch and Shadow/keeper READY cannot open absent or malformed hatch, own Hook required independently, no fabricated old story flag; archive old Watch fallback',()=>{
 const s=slot();Reflect.deleteProperty(s.flags,HISOR_THRONE_HATCH);const j=run(s);oldApron(j);toRoof(j);j.tick(2);j.tick(80,'jump');expect(j.p.def.id).toBe(watch);expect(j.s.flags[HISOR_THRONE_HATCH]).toBeUndefined();expect(gateOpen(j.p,gate,[13,0])).toBe(false);
 for(const v of [true,2,'1']){j.s.flags[HISOR_THRONE_HATCH]=v as number;expect(courtRoadAllows(j.s)).toBe(false);expect(gateOpen(j.p,gate,[13,0])).toBe(false);}j.s.flags[HISOR_THRONE_HATCH]=1;j.s.abilities=[];expect(gateOpen(j.p,gate,[13,0])).toBe(false);expect(j.s.ending).toBeNull();
 const old=slot(road);expect(run(old).p.def.id).toBe(road);old.flags[HISOR_THRONE_HATCH]=2;expect(run(old).p.def.id).toBe(watch);const naked=slot(road);naked.visited=[road];expect(run(naked).p.def.id).not.toBe(road);
},100000);

// Do not inject a hook/landing or alter physics: native player has to make
// the invalid pull, land, and return on the same real lower supports.
function heldFirst(j:Run){const a=actor(j);j.fine(18.5,28);j.tick(1,'up');expect(a.phase).toBe('ready');j.tick(1,'right','dash');expect(j.p.player.state).toBe('hook');expect(a.firstWitness).toBe(true);j.until(()=>j.p.player.state!=='hook',65,'right','dash');expect(a.firstReleased).toBe(false);expect(a.middleWitness).toBe(false);expect(a.phase).toBe('miss');j.until(()=>j.x()>=28.5,100,'right');j.until(()=>j.ground(24),100);expect(j.s.flags[receipt]).toBeUndefined();}
function retryLaunch(j:Run){const t=j.p.time;j.fine(22.5,29);j.jump(19.5,28);j.fine(18.5,28);expect(j.p.time-t).toBeLessThan(240);expect(j.p.hp).toBe(5);}
test('fresh inspection and release required: genuine held lower hook fails, real dry recovery is short, wrong-direction upper press cannot latch, then fresh reversed native sequence succeeds',()=>{
 const j=run(slot(),1);enter(j);const a=actor(j),c=driver(j),n=j.writes.length,old={...j.s.flags};expect(j.p.anchors().filter(v=>v.active)).toEqual([]);j.tick(1,'right','dash');expect(j.p.player.state).not.toBe('hook');expect(a.phase).toBe('idle');j.fine(18.5,28);
 heldFirst(j);retryLaunch(j);expect(a.firstWitness).toBe(false);expect(c.first(a),JSON.stringify([j.status(),a.phase])).toBe(true);expect(a.middleStopped).toBe(true);j.tick(1,'right','dash');expect(j.p.player.state).not.toBe('hook');expect(a.secondWitness).toBe(false);expect(a.middleWitness).toBe(true);j.fine(31.5,24);expect(c.second(a)).toBe(true);expect(c.read(a)).toBe(true);expect(j.s.flags[receipt]).toBe(1);expect(j.writes.length).toBe(n+1);expect(j.s.flags[HISOR_THRONE_HATCH]).toBe(old[HISOR_THRONE_HATCH]);expect(j.s.flags[HISOR_THRONE_READY]).toBe(old[HISOR_THRONE_READY]);expect(j.s.ending).toBeNull();expect(j.s.coins).toBe(81);
},100000);
test('actual held upper native pop can physically reach the high ledge but cannot issue the approach receipt, even with extra owned abilities',()=>{
 const j=run(slot(),0);enter(j);const a=actor(j),c=driver(j);expect(c.first(a)).toBe(true);j.s.abilities=['hook','wall','double'];const n=j.writes.length;expect(a.middleStopped).toBe(true);j.tick(5,'left','jump');j.tick(1,'left','dash');expect(j.p.player.state).toBe('hook');expect(a.secondWitness).toBe(true);j.until(()=>j.p.player.state!=='hook',65,'left','dash');expect(a.secondReleased).toBe(false);expect(a.middleWitness).toBe(true);expect(a.phase).toBe('retry-middle');
 j.until(()=>j.x()<=22.5,100,'left');j.until(()=>j.ground(18),100);j.fine(21.5,18);j.tick(1,'up');expect(a.earned).toBe(false);expect(j.s.flags[receipt]).toBeUndefined();expect(j.writes.length).toBe(n);expect(j.s.flags[HISOR_THRONE_HATCH]).toBe(1);expect(j.s.ending).toBeNull();j.s.abilities=[];j.s.flags[HISOR_THRONE_HATCH]=0;leave(j);expect(j.p.hp).toBe(5);
},100000);
