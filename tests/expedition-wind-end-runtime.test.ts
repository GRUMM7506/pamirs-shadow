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
import {RimWindEndTrial,WindEndSavePoint} from '../src/game/entities/rim-wind-end';
import {RIM_WIND_ROAD_ROOM as road,RIM_WIND_ROAD_RECEIPT as approach} from '../src/world/wind-rim-road-route';
import {RIM_WIND_END_ROOM as end,RIM_WIND_END_GATE as gate,RIM_WIND_END_RECEIPT as receipt} from '../src/world/wind-rim-end-route';
import {windEndPaid,windEndLinked,windEndTravelReady} from '../src/story/expedition-wind-end-route';
import {windEndController} from '../src/world/wind-end-input';
import {travelStops} from '../src/ui/worldmap';
import {gateOpen} from '../src/game/entities/mech';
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
function slot(room=road):Save{const s=newSave();s.room=room;s.saveId='c_roof';s.visited=['c_roof',rear,one,two,three,four,five,six,prior,road,...(room===end?[end]:[])];s.difficulty='normal';s.coins=77;s.abilities=['wall','swim','double','hook'];s.bosses=['dark','leopard'];s.flags={'sogd_public:open':1,'design:lift':1,'design:west':1,'design:net':1,[approach]:1};s.collected=['older-item'];return s;}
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





function actor(j:Run){const a=j.p.windEndTrial;if(!(a instanceof RimWindEndTrial))throw Error('missing trial '+j.status());return a;}
function samovar(j:Run){const s=j.p.ents.find(a=>a instanceof WindEndSavePoint);if(!(s instanceof WindEndSavePoint))throw Error('missing samovar '+j.status());return s;}
function oldRest(j:Run){expect(j.p.def.id).toBe(road);j.fine(12.5,11);for(const f of [14,17,20,22,24])j.drop(f);j.fine(16.5,24);j.until(()=>j.x()>=23.5,140,'right');j.until(()=>j.ground(29),100);j.fine(42.5,29);j.jump(45.5,26);j.drop(28);j.fine(52.5,28);}
function enter(j:Run){oldRest(j);j.until(()=>j.p.def.id===end,100,'right');j.until(()=>j.ground(45),100);j.fine(31.5,45);for(const f of [42,39,36,33,30,27])j.jump(31.5,f);j.fine(36.5,27);}
function driver(j:Run){return windEndController({player:j.p.player,actor:actor(j),step:m=>{j.input.feed(m);j.p.update();return j.p.def.id===end;}});}
function hasStop(j:Run){return travelStops(j.s.visited,j.s.flags,j.s.bosses,j.s.abilities).some(d=>d.id===end);}
function dryCatchReturn(j:Run){j.until(()=>j.x()<=44.5,100,'left');j.until(()=>j.ground(33),100);j.fine(38.5,33);j.jump(38.5,30);j.fine(38.5,30);j.tick(2);j.until(()=>j.feet()<=26.95,90,'jump');j.until(()=>j.x()<=36.5,90,'left','jump');j.until(()=>j.ground(27),100);j.fine(36.5,27);}
function leaveLaunch(j:Run){j.fine(31.5,27);for(const f of [30,33,36,39,42,45])j.drop(f);j.fine(8.5,45);j.until(()=>j.p.def.id===road,120,'left');j.fine(52.5,28);j.tick(40);}
function ladderBack(j:Run){j.fine(54.5,24);j.jump(56.5,23);j.fine(56.5,23);for(const f of [26,29,32,35,38,41,44,45])j.drop(f);j.fine(8.5,45);j.until(()=>j.p.def.id===road,120,'left');j.fine(52.5,28);}
test('actual old Road e763, last native Hook and true landing, distinct fresh physical ladder action then genuine native samovar rest; one durable receipt and strict travel',()=>{
 bytes.clear();const j=run(slot(),0);expect(windEndLinked(getRoom(end),getRoom(road))).toBe(true);enter(j);const a=actor(j),s=samovar(j),c=driver(j);expect(a.ladderDeployed).toBe(false);expect(hasStop(j)).toBe(false);
 expect(c.hook(),JSON.stringify([j.status(),a.phase,a.hookWitness,a.hookReleased])).toBe(true);expect(a.landingWitness).toBe(true);
 const n=j.writes.length;expect(j.s.flags[receipt]).toBeUndefined();j.tick(1,'up');expect(s.sitting).toBe(false);expect(j.writes.length).toBe(n);expect(hasStop(j)).toBe(false);
 expect(c.lowerLadder()).toBe(true);expect(a.steps.every(v=>v.active&&j.p.map.solids.includes(v))).toBe(true);expect(a.rested).toBe(false);expect(j.writes.length).toBe(n);expect(j.s.flags[receipt]).toBeUndefined();expect(hasStop(j)).toBe(false);
 j.p.hp=2;j.p.light=.2;j.p.player.air=42;const old=[...j.s.collected];expect(c.rest()).toBe(true);expect(s.sitting).toBe(true);expect(j.p.hp).toBe(j.p.maxHearts);expect(j.p.light).toBe(j.s.lightMax);expect(j.p.player.air).toBe(600);expect(j.s.coins).toBe(77);expect(j.s.collected).toEqual(old);
 expect(j.writes.length).toBe(n+1);expect(loadSlot(0)).toMatchObject({room:end,saveId:end,flags:{[receipt]:1,[approach]:1}});expect(hasStop(j)).toBe(true);expect(windEndTravelReady(j.s,getRoom)).toBe(true);
 const saved=loadSlot(0)!;const restored=run(saved,0);expect(restored.p.def.id).toBe(end);expect(actor(restored).ladderDeployed).toBe(true);expect(restored.ground(24)).toBe(true);expect(hasStop(restored)).toBe(true);
 restored.s.abilities=[];restored.s.flags[approach]=0;ladderBack(restored);expect(gateOpen(restored.p,gate,[59,23])).toBe(false);expect(restored.p.hp).toBe(5);
},100000);
test('actual premature and late ordinary misses, free physical upper retreat without ladder or rest, no genuine receipt or fast travel',()=>{
 const j=run(slot(),1);enter(j);const a=actor(j),c=driver(j);
 j.until(()=>j.x()>=40.2,100,'right');j.until(()=>j.ground(30)||j.ground(33),100);if(j.ground(33)){j.fine(38.5,33);j.jump(38.5,30);}
 j.fine(38.5,30);j.tick(2);j.until(()=>j.feet()<=26.95,90,'jump');j.until(()=>j.x()<=36.5,90,'left','jump');j.until(()=>j.ground(27),100);j.fine(36.5,27);
 expect(a.hookWitness).toBe(false);expect(c.hook()).toBe(true);expect(a.ladderDeployed).toBe(false);expect(hasStop(j)).toBe(false);const n=j.writes.length;
 j.s.abilities=[];j.s.flags[approach]=0;dryCatchReturn(j);leaveLaunch(j);expect(gateOpen(j.p,gate,[59,23])).toBe(false);expect(j.s.flags[receipt]).toBeUndefined();expect(j.writes.length).toBe(n);expect(j.p.hp).toBe(5);
},100000);
test('disposable genuine rest locally sits and restores resources without raw payoff or durable slot',()=>{
 const j=run(slot(),2,true);enter(j);const a=actor(j),c=driver(j);expect(c.hook()).toBe(true);expect(c.lowerLadder()).toBe(true);const before=bytes.get('expedition4:pamir_shadow_slot_2'),n=j.writes.length;j.p.hp=2;j.p.light=.2;expect(c.rest()).toBe(true);expect(a.rested).toBe(true);expect(samovar(j).sitting).toBe(true);expect(j.p.hp).toBe(5);expect(j.s.flags[receipt]).toBeUndefined();expect(hasStop(j)).toBe(false);expect(j.writes.length).toBe(n);expect(bytes.get('expedition4:pamir_shadow_slot_2')).toBe(before);
},100000);
test('cold malformed approach, strict paid archive and travel list deny fabricated visits or missing old provenance',()=>{
 const cold=run(slot());oldRest(cold);for(const v of [0,2,true,'1']){cold.s.flags[approach]=v as number;cold.tick(40);cold.tick(80,'right');expect(cold.p.def.id).toBe(road);expect(gateOpen(cold.p,gate,[59,23])).toBe(false);cold.fine(52.5,28);}
 for(const v of [0,2,true,'1']){const forged=slot(end);forged.flags[receipt]=v as number;expect(windEndPaid(forged)).toBe(false);expect(run(forged).p.def.id).toBe(road);}
 const saved=slot(end);saved.flags[receipt]=1;expect(run(saved).p.def.id).toBe(end);expect(windEndTravelReady(saved,getRoom)).toBe(true);saved.abilities=[];expect(windEndTravelReady(saved,getRoom)).toBe(false);expect(run(saved).p.def.id).not.toBe(end);
 const naked=slot(end);naked.flags[receipt]=1;naked.visited=[road,end];expect(windEndTravelReady(naked,getRoom)).toBe(false);expect(run(naked).p.def.id).not.toBe(end);
 const unearned=run(slot());unearned.s.visited.push(end);expect(hasStop(unearned)).toBe(false);unearned.p.travel(end);expect(unearned.p.def.id).toBe(road);
},100000);
