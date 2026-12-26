import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_SHIFT_ROAD_ROOM as road,RIM_SHIFT_ROAD_GATE,RIM_SHIFT_ROAD_RECEIPT} from '../src/world/shift-rim-road-route';
import {FANN_TOOLS_ROOM as tools} from '../src/world/fann-tools';
import {FANN_SUMP_ROOM as sump} from '../src/world/fann-sump';
import {FANN_BELLOWS_ROOM as bellows} from '../src/world/fann-bellows';
import {FANN_ECHO_FLAG as echo} from '../src/world/fann-echo';
import {FannToolsSort} from '../src/game/entities/fann-tools-sort';
const end=tools;
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {RimShiftRoadTrial} from '../src/game/entities/rim-shift-road-trial';
import {gateOpen} from '../src/game/entities/mech';
import {shiftRoadController} from '../src/world/shift-road-input';
import {shiftRoadLinked} from '../src/story/expedition-shift-road-route';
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
function slot(room=end):Save{const s=newSave();s.room=room;s.saveId='l_cave';s.coins=61;s.abilities=['light','swim','double'];s.bosses=['dark'];s.visited=['l_cave','r_sogd_names',bellows,sump,tools,...(room===road?[road]:[])];s.flags={[SOGD_PUBLIC]:1,[echo]:1,'hint:heal':1};s.collected=['older-item'];return s;}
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


function actor(j:Run){const a=j.p.ents.find(e=>e instanceof RimShiftRoadTrial);if(!(a instanceof RimShiftRoadTrial))throw Error('missing actor '+j.status());return a;}
function enter(j:Run){
 expect(j.p.def.id).toBe(tools);const a=j.p.ents.find(e=>e instanceof FannToolsSort) as FannToolsSort;expect(a.spots).toEqual([0,1]);
 j.fine(14.5,11);j.drop(14);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===road,100);j.until(()=>j.ground(3),90);
 for(const f of [6,8,11])j.drop(f);j.fine(49.5,11);for(const f of [14,17,20,23])j.drop(f);j.fine(46.5,23);
}
function leave(j:Run,fromFar=true){
 if(fromFar){j.until(()=>j.x()>=20.5,100,'right');j.until(()=>j.p.player.onGround,90);if(j.feet()===28)j.drop(31);j.fine(56.5,31);for(const f of [29,26,23])j.jump(56.5,f);}
 j.fine(49.5,23);for(const f of [20,17,14,11])j.jump(49.5,f);j.fine(44.5,11);for(const f of [8,6,3])j.jump(44.5,f);j.tick(2);j.until(()=>j.p.def.id===tools,100,'jump');j.until(()=>j.ground(14),90);j.jump(14.5,11);j.fine(18.5,11);
 expect(j.p.ents.find(e=>e instanceof FannToolsSort)).toMatchObject({spots:[0,1],solved:false});
}
function driver(j:Run){return shiftRoadController({player:j.p.player,actor:actor(j),step:(m:number)=>{j.input.feed(m);j.p.update();return j.p.def.id===road&&j.p.hp===5;}});}
function retry(j:Run,index:0|1|2){
 const edge=[44.5,34.5,23.5][index]!,target=[46.5,36.5,25.5][index]!;
 j.until(()=>j.ground(28),100);let n=0;const update=j.p.update.bind(j.p);const spy=vi.spyOn(j.p,'update').mockImplementation(()=>{n++;update();});
 try{j.fine(edge,28);j.jump(edge,26);
  if(index===0){j.tick(2);j.until(()=>j.feet()<=22.95,80,'jump');j.until(()=>j.x()>=46.5,90,'right','jump');j.until(()=>j.ground(23),90);j.fine(target,23);}else j.jump(target,23);
 }finally{spy.mockRestore();}
 expect(n).toBeLessThan(240);
}
test('actual old Tools entry, early real Double rotten catch and quick retry, second rotten retains only genuine first, third shortfall keeps earned prior beams, complete once and no-kit free return',()=>{
 bytes.clear();const j=run(slot(),0);expect(shiftRoadLinked(getRoom(road),getRoom(tools))).toBe(true);enter(j);const a=actor(j),c=driver(j);
 expect(c.inspect(0),JSON.stringify([j.status(),a.phase,a.heardCounts])).toBe(true);expect(a.heardCounts).toEqual([2,1,0,0]);
 j.tick(2);j.tick(5,'left','jump');j.tick(1,'left');j.tick(1,'left','jump');j.until(()=>j.ground(23),90,'left','jump');expect(j.x()).toBeGreaterThan(41.8);expect(a.stage).toBe(0);j.until(()=>!a.beams[1]!.solid.active,40);expect(a.phase).toBe('miss');retry(j,0);
 expect(c.inspect(0)).toBe(true);expect(c.first()).toBe(true);expect(a.stage).toBe(1);expect(c.inspect(1)).toBe(true);
 j.jump(32.5,23);expect(a.stage).toBe(1);j.until(()=>!a.beams[3]!.solid.active,40);retry(j,1);expect(a.stage).toBe(1);expect(c.inspect(1)).toBe(true);expect(c.second()).toBe(true);
 j.fine(25.5,23);j.jump(22.5,28);expect(a.stage).toBe(2);retry(j,2);expect(a.stage).toBe(2);expect(c.finish(),JSON.stringify([j.status(),a.phase,a.stage])).toBe(true);
 const n=j.writes.length,beforeCoins=j.s.coins,beforeCollected=[...j.s.collected];expect(c.read()).toBe(true);expect(j.writes.length).toBe(n+1);expect(j.s.flags[RIM_SHIFT_ROAD_RECEIPT]).toBe(1);expect(j.s.coins).toBe(beforeCoins);expect(j.s.collected).toEqual(beforeCollected);expect(j.s.flags[echo]).toBe(1);expect(loadSlot(0)?.flags[RIM_SHIFT_ROAD_RECEIPT]).toBe(1);
 j.tick(2);j.tick(1,'up');expect(j.writes.length).toBe(n+1);j.s.abilities=[];leave(j);expect(gateOpen(j.p,RIM_SHIFT_ROAD_GATE,[13,16])).toBe(false);expect(j.p.hp).toBe(5);
},100000);
test('actual interrupted echo, zero-light real Crystal recovery, unseen direct jump denies, successful disposable preview writes nothing',()=>{
 const j=run(slot(),1,true);enter(j);const a=actor(j),c=driver(j);j.tick(1,'left');j.tick(5);j.p.light=0;j.tick(30,'light');expect(a.holdTicks).toBe(0);
 j.fine(51.5,23);j.tick(1,'right');j.tick(4);j.tick(1,'attack');j.tick(12);expect(j.p.light).toBeGreaterThan(0);
 j.fine(46.5,23);j.tick(1,'left');j.tick(5);j.s.abilities=['double','swim'];j.tick(30,'light');expect(a.holdTicks).toBe(0);expect(a.heardCounts).toEqual([0,0,0,0]);j.s.abilities=['light','double','swim'];j.tick(2);j.tick(17,'light');expect(a.holdTicks).toBe(17);expect(a.heardCounts).toEqual([1,1,0,0]);j.tick(1);expect(a.holdTicks).toBe(0);expect(a.heardCounts).toEqual([0,0,0,0]);
 expect(c.leap(38.5,23)).toBe(true);expect(a.stage).toBe(0);j.fine(38.5,23);j.drop(31); // genuine deliberate drop from the unearned stable beam
 j.fine(56.5,31);for(const f of [29,26,23])j.jump(56.5,f);j.fine(46.5,23);
 expect(c.inspect(0)).toBe(true);expect(c.first()).toBe(true);expect(c.inspect(1)).toBe(true);expect(c.second()).toBe(true);expect(c.finish()).toBe(true);expect(c.read()).toBe(true);
 expect(j.writes).toEqual([]);expect(j.s.flags[RIM_SHIFT_ROAD_RECEIPT]).toBeUndefined();expect(j.s.coins).toBe(61);
},100000);
test('legacy paid lawful archive can repeat real echo and movement without duplicate; malformed raw does not pay automatically',()=>{
 const s=slot(road);s.flags[RIM_SHIFT_ROAD_RECEIPT]=1;const j=run(s,0);expect(j.p.def.id).toBe(road);
 j.fine(49.5,11);for(const f of [14,17,20,23])j.drop(f);j.fine(46.5,23);
 const c=driver(j),n=j.writes.length;expect(c.inspect(0)).toBe(true);expect(c.first()).toBe(true);expect(c.inspect(1)).toBe(true);expect(c.second()).toBe(true);expect(c.finish()).toBe(true);
 j.fine(13.5,23);j.tick(1,'up');expect(j.writes.length).toBe(n);expect(j.s.coins).toBe(61);
 const cold=slot();cold.flags[echo]='1' as unknown as number;const k=run(cold);expect(k.p.def.id).toBe(tools);k.fine(14.5,11);k.drop(14);k.drop(16);expect(k.p.def.id).toBe(tools);k.jump(14.5,14);k.jump(14.5,11);
},85000);
test('actual late fresh button is an ordinary jump after already landing on rotten, cannot counterfeit a double proof',()=>{
 const j=run(slot());enter(j);const a=actor(j),c=driver(j);expect(c.inspect(0)).toBe(true);
 const events=vi.spyOn(j.p,'event');j.tick(2);j.tick(37,'left','jump');
 expect(j.ground(23),j.status()).toBe(true);expect(a.stage).toBe(0);expect(a.phase).toBe('miss');
 j.tick(1,'left');j.tick(1,'left','jump');
 expect(events.mock.calls.some(e=>e[0]==='djump')).toBe(false);
 // A real extra ordinary jump may reach the sound beam, but no witness is earned.
 j.until(()=>j.p.player.onGround&&j.p.player.body.vy>=0,100,'left','jump');
 expect(a.stage).toBe(0);expect(a.earned).toBe(false);expect(j.s.flags[RIM_SHIFT_ROAD_RECEIPT]).toBeUndefined();expect(j.p.hp).toBe(5);
 events.mockRestore();
},85000);
