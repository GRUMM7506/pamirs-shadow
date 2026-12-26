import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_RIVER_ROAD_ROOM as road,RIM_RIVER_ROAD_RECEIPT as receipt,RIM_RIVER_ROAD_GATE as gate} from '../src/world/river-rim-road-route';
import {TUGAI_MOOR_ROOM as moor} from '../src/world/moor-route';
import {TUGAI_NET_ROOM} from '../src/world/net-route';
import {TUGAI_COTTON_ROOM} from '../src/world/cotton-route';
import {SPOOR_ROOM} from '../src/world/spoor-route';
import {COTTON_PASS} from '../src/story/expedition-tugai-cotton-route';
import {RimRiverRoadTrial} from '../src/game/entities/rim-river-road-trial';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {riverRoadController,riverRoadDryController} from '../src/world/river-road-input';
import {riverRoadAllows,riverRoadLinked} from '../src/story/expedition-river-road-route';
import {QUIET_WATER_ID} from '../src/game/amulets';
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
function slot(room=road):Save{const s=newSave();s.room=room;s.saveId='v_camp';s.coins=71;s.abilities=['double','swim'];s.bosses=['boar'];s.visited=['v_camp','t_willow',SPOOR_ROOM,TUGAI_NET_ROOM,TUGAI_COTTON_ROOM,moor,...(room===road?[road]:[])];s.flags={older:1,[COTTON_PASS]:1};s.collected=['older-item'];return s;}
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

function actor(j:Run){const a=j.p.riverRoadTrial;if(!(a instanceof RimRiverRoadTrial))throw Error('missing actor '+j.status());return a;}
function driver(j:Run){return riverRoadController({player:j.p.player,actor:actor(j),map:j.p.map,step:m=>{j.input.feed(m);j.p.update();return j.p.def.id===road&&j.p.hp===5;}});}
function dry(j:Run){return riverRoadDryController({player:j.p.player,step:m=>{j.input.feed(m);j.p.update();return j.p.def.id===road&&j.p.hp===5;}});}
function control(j:Run){j.jump(14.5,31);j.jump(14.5,28);j.jump(14.5,25);j.fine(18.5,25);}
function oldUpper(j:Run){expect(j.p.def.id).toBe(moor);j.fine(43.5,45);j.until(()=>j.x()<=33.5,130,'left');j.until(()=>j.ground(46),100);j.jump(31.5,44);j.jump(28.5,42);j.fine(27.5,42);j.until(()=>j.x()<=22.5,100,'left');j.until(()=>j.ground(46),100);j.until(()=>j.x()<=12.5,250,'left');j.tick(10);j.jump(9.5,45);j.fine(6.5,45);for(const f of [42,39,36,33,30,27,24,21,18,15,12,11]){if(f===30)j.fine(9.5,33);if(f===18)j.fine(6.5,21);j.jump(f===30||f===12?9.5:6.5,f);}j.fine(14.5,11);}
function roof(j:Run){for(const f of [9,6,3])j.jump(14.5,f);}
function enter(j:Run){oldUpper(j);roof(j);j.tick(3);j.until(()=>j.p.def.id===road,100,'jump');j.until(()=>[25,28,31,33].some(j.ground),100);if(j.ground(25))j.drop(28);if(j.ground(28))j.drop(31);j.fine(17.5,33);control(j);}
function leave(j:Run,fromHigh:boolean){if(fromHigh)expect(dry(j).retreat(),j.status()).toBe(true);j.jump(14.5,31);j.tick(2);j.until(()=>j.p.def.id===moor,100,'down','jump');j.until(()=>j.ground(3),100);const g=j.p.ents.find(e=>e instanceof Gate&&e.flag===gate);expect(g).toBeInstanceOf(Gate);j.until(()=>(g as Gate).solid.active,100);for(const f of [6,9,11])j.drop(f);j.fine(14.5,11);}
test('actual old Moor entry, native two submerged root crossings, low air and true refill, dry supported read with Swim only, no coin/fare/quest mutation and free no-kit retreat',()=>{
 bytes.clear();const j=run(slot(moor),0);expect(riverRoadLinked(getRoom(road),getRoom(moor))).toBe(true);enter(j);j.s.abilities=['swim'];const a=actor(j),c=driver(j),old={...j.s.flags},st=()=>JSON.stringify([j.status(),a.phase,a.firstWitness,a.airRecovery,a.secondWitness,a.surfaceWitness,a.bankWitness,j.p.player.air]);expect(c.first(true),st()).toBe(true);expect(a.firstWitness).toBe(true);expect(a.airRecovery).toBeGreaterThanOrEqual(12);expect(j.p.player.air).toBe(600);expect(c.second(),st()).toBe(true);expect(a.secondWitness).toBe(true);expect(c.bank(),st()).toBe(true);expect(a.surfaceWitness).toBe(true);expect(a.bankWitness).toBe(true);expect(j.s.flags[receipt]).toBeUndefined();const n=j.writes.length;expect(c.read(),st()).toBe(true);expect(j.s.flags).toEqual({...old,[receipt]:1});expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.flags[receipt]).toBe(1);expect(j.s.coins).toBe(71);expect(j.s.collected).toEqual(['older-item']);j.tick(3);j.tick(1,'up');expect(j.writes.length).toBe(n+1);j.s.abilities=[];j.s.bosses=[];leave(j,true);expect(gateOpen(j.p,gate,[13,0])).toBe(false);expect(j.p.hp).toBe(5);
},100000);
test('genuine owned Quiet Water changes only native drain, same actual double-dive and preview read no durable write',()=>{
 const s=slot();s.amulets=[QUIET_WATER_ID];s.equipped=[QUIET_WATER_ID];const j=run(s,2,true);control(j);j.s.abilities=['swim'];const a=actor(j),c=driver(j),before=bytes.get('expedition4:pamir_shadow_slot_2');expect(j.p.quietWaterAir).toBe(true);expect(c.first(),j.status()).toBe(true);expect(a.pocketWitness).toBe(true);expect(c.second(),j.status()).toBe(true);expect(c.bank(),j.status()).toBe(true);const n=j.writes.length;expect(c.read(),j.status()).toBe(true);expect(a.earned).toBe(true);expect(j.s.flags[receipt]).toBeUndefined();expect(j.s.coins).toBe(71);expect(j.writes.length).toBe(n);expect(bytes.get('expedition4:pamir_shadow_slot_2')).toBe(before);
},100000);
test('no actual root evidence, dry service bypass cannot grant approach, malformed archive fails',()=>{
 const j=run(slot());expect(j.p.def.id).toBe(road);for(const f of [31,28,25])j.jump(14.5,f);j.jump(9.5,23);for(const f of [20,17,14,11])j.jump(9.5,f);j.fine(51.5,11);for(const f of [13,16,19,22])j.drop(f);j.fine(55.5,22);j.tick(1,'up');expect(actor(j).earned).toBe(false);expect(j.s.flags[receipt]).toBeUndefined();expect(j.s.coins).toBe(71);const fake=slot();fake.visited=[road,moor];expect(run(fake).p.def.id).not.toBe(road);
 const cold=slot();cold.abilities=['double'];expect(riverRoadAllows(cold)).toBe(false);
},100000);
