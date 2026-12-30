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
import {RimCourtEndTrial,COURT_END_REFLECTION_ANGLE,courtEndOpticsClear} from '../src/game/entities/rim-court-end';
import {RIM_COURT_ROAD_ROOM as road,RIM_COURT_ROAD_RECEIPT as approach} from '../src/world/court-rim-road-route';
import {RIM_COURT_END_ROOM as end,RIM_COURT_END_GATE as gate,RIM_COURT_END_RECEIPT as receipt} from '../src/world/court-rim-end-route';
import {courtEndController} from '../src/world/court-end-input';
import {courtEndLinked,courtEndPaid,courtEndHasCharm} from '../src/story/expedition-court-end-route';
import {COPPER_GLINT_ID} from '../src/game/amulets';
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
function slot(room=road):Save{const s=newSave();s.room=room;s.saveId='h_gate';s.visited=['c_alley','h_gate','h_seal_test',watch,'h_wall','h_tower','h_open_ledger','h_hall','h_dungeon','h_throne',road,...(room===end?[end]:[])];s.difficulty='normal';s.coins=81;s.abilities=['hook'];s.bosses=[...HISOR_GUARDIANS,'shadow'];s.flags={[HISOR_SEAL_TRIAL_READ]:1,[HISOR_WATCH_CHANGE_KEPT]:1,[HISOR_LEDGER.done]:1,[HISOR_HALL_OPEN]:1,[HISOR_THRONE_READY]:1,[HISOR_THRONE_HATCH]:1,[approach]:1};s.collected=['older-item'];return s;}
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




function actor(j:Run){const a=j.p.courtEndTrial;if(!(a instanceof RimCourtEndTrial))throw Error('missing trial '+j.status());return a;}
function driver(j:Run){return courtEndController({player:j.p.player,step:m=>{j.input.feed(m);j.p.update();return j.p.hp===5;}});}
function oldVista(j:Run){expect(j.p.def.id).toBe(road);j.fine(17.5,33);j.jump(12.5,31);j.fine(11.5,31);for(const f of [29,26,23,20,17,14,11])j.jump(11.5,f);j.fine(45.5,11);}
function oldRoof(j:Run){j.jump(43.5,9);for(const f of [6,3])j.jump(43.5,f);}
function enter(j:Run){oldVista(j);oldRoof(j);j.tick(2);j.until(()=>j.p.def.id===end,100,'jump');j.until(()=>[28,31,33].some(f=>j.ground(f)),100);if(j.ground(28))j.drop(31);if(j.ground(31)){j.until(()=>j.x()>=77.5,100,'right');j.until(()=>j.ground(33),100);}j.fine(78.5,33);}
function launch(j:Run){j.jump(74.5,31);j.jump(74.5,28);j.fine(87.5,28);}
function leave(j:Run,fromHigh=false){if(fromHigh){j.fine(94.5,33);j.fine(78.5,33);}j.jump(74.5,31);j.tick(2);j.until(()=>j.p.def.id===road,100,'down','jump');j.until(()=>j.ground(3),100);const g=j.p.ents.find(e=>e instanceof Gate&&e.flag===gate);expect(g).toBeInstanceOf(Gate);j.until(()=>(g as Gate).solid.active,100);j.fine(43.5,3);for(const f of [6,9,11])j.drop(f);j.fine(45.5,11);}
test('actual old Road dry entry, real released hook physically turns mirror, actual supported shelf and two clear reflected segments, fresh amulet once without equip or coins, no old finale mutation',()=>{
 bytes.clear();const j=run(slot(),0);expect(courtEndLinked(getRoom(end),getRoom(road))).toBe(true);enter(j);launch(j);const a=actor(j),c=driver(j),old={...j.s.flags};expect(a.mirrorTurned).toBe(false);expect(a.revealed(j.p)).toBe(false);expect(courtEndOpticsClear(j.p,COURT_END_REFLECTION_ANGLE)).toBe(true);j.p.light=0;expect(j.s.abilities).toEqual(['hook']);expect(c.hook(a),JSON.stringify([j.status(),a.phase,a.hookWitness,a.hookReleased,a.landingWitness])).toBe(true);expect(a.mirrorTurned).toBe(true);expect(a.revealed(j.p)).toBe(true);expect(j.s.flags[receipt]).toBeUndefined();expect(j.s.amulets).toEqual([]);
 const n=j.writes.length;const prev=j.p.map.raw(101,22);j.p.map.set(101,22,T.SOLID);expect(a.revealed(j.p)).toBe(false);j.tick(1,'up');expect(a.earned).toBe(false);expect(j.s.flags[receipt]).toBeUndefined();expect(j.writes.length).toBe(n);j.p.map.set(101,22,prev);j.tick(3);expect(a.revealed(j.p)).toBe(true);expect(c.read(a)).toBe(true);expect(courtEndHasCharm(j.s)).toBe(true);expect(j.s.amulets).toEqual([COPPER_GLINT_ID]);expect(j.s.equipped).toEqual([]);expect(j.s.coins).toBe(81);expect(j.s.collected).toEqual(['older-item']);expect(j.s.ending).toBeNull();expect(j.s.flags).toEqual({...old,[receipt]:1});expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.amulets).toContain(COPPER_GLINT_ID);expect(loadSlot(0)?.flags[receipt]).toBe(1);j.tick(3);j.tick(1,'up');expect(j.writes.length).toBe(n+1);j.s.abilities=[];j.s.flags[approach]=0;leave(j,true);expect(j.p.hp).toBe(5);expect(gateOpen(j.p,gate,[43,0])).toBe(false);
},100000);
test('actual held release native upper shelf is physically reachable but no mirror or claim, and preview actual release is local only',()=>{
 const j=run(slot(),2,true);enter(j);launch(j);const a=actor(j);j.tick(1,'right','dash');expect(j.p.player.state).toBe('hook');expect(a.hookWitness).toBe(true);j.until(()=>j.p.player.state!=='hook',65,'right','dash');expect(a.hookReleased).toBe(false);expect(a.mirrorTurned).toBe(false);j.until(()=>j.x()>=96.5,100,'right');j.until(()=>j.ground(24),100);j.fine(107.5,24);j.tick(1,'up');expect(a.earned).toBe(false);expect(a.revealed(j.p)).toBe(false);expect(j.s.flags[receipt]).toBeUndefined();j.fine(94.5,33);j.fine(78.5,33);launch(j);const c=driver(j),n=j.writes.length,before=bytes.get('expedition4:pamir_shadow_slot_2');expect(c.hook(a)).toBe(true);expect(c.read(a)).toBe(true);expect(a.earned).toBe(true);expect(courtEndPaid(j.s)).toBe(false);expect(j.s.amulets).toEqual([]);expect(j.s.equipped).toEqual([]);expect(j.writes.length).toBe(n);expect(bytes.get('expedition4:pamir_shadow_slot_2')).toBe(before);
},100000);
test('raw prior approach strict and separate, no-kit true physical entry and free return, lawful archive never mints reward',()=>{
 const cold=slot();cold.flags[approach]=true as unknown as number;const j=run(cold);oldVista(j);oldRoof(j);j.tick(2);j.tick(80,'jump');expect(j.p.def.id).toBe(road);expect(gateOpen(j.p,gate,[43,0])).toBe(false);j.s.flags[approach]=1;j.s.abilities=[];j.until(()=>j.p.ents.some(e=>e instanceof Gate&&e.flag===gate&&!e.solid.active),100);j.tick(3);j.until(()=>j.p.def.id===end,100,'jump');j.until(()=>[28,31,33].some(f=>j.ground(f)),100);if(j.ground(28))j.drop(31);if(j.ground(31)){j.until(()=>j.x()>=77.5,100,'right');j.until(()=>j.ground(33),100);}j.fine(78.5,33);j.s.flags[approach]=0;leave(j);expect(j.p.hp).toBe(5);expect(j.s.amulets).toEqual([]);
 const paid=slot(end);paid.flags[receipt]=1;expect(run(paid).p.def.id).toBe(end);expect(courtEndHasCharm(paid)).toBe(false);expect(paid.amulets).toEqual([]);const bad=slot(end);bad.flags[approach]=2;expect(run(bad).p.def.id).toBe(road);const naked=slot(end);naked.visited=[end];expect(run(naked).p.def.id).not.toBe(end);
},100000);
test('actual inherited owned Copper Glint does not duplicate or unequip on genuine fresh proof',()=>{
 const s=slot();s.amulets=[COPPER_GLINT_ID];s.equipped=[COPPER_GLINT_ID];s.ngPlus=1;const j=run(s,1);enter(j);launch(j);const a=actor(j),c=driver(j);const n=j.writes.length;expect(c.hook(a)).toBe(true);expect(c.read(a)).toBe(true);expect(j.s.amulets).toEqual([COPPER_GLINT_ID]);expect(j.s.equipped).toEqual([COPPER_GLINT_ID]);expect(j.s.flags[receipt]).toBe(1);expect(j.writes.length).toBe(n+1);expect(j.s.coins).toBe(81);
},100000);
