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
import {RimWindRoadTrial} from '../src/game/entities/rim-wind-road';
import {RIM_WIND_ROAD_ROOM as road,RIM_WIND_ROAD_GATE as gate,RIM_WIND_ROAD_RECEIPT as receipt,RIM_WIND_ROAD_LAYOUT as L,rimWindRoadPhase,rimWindRoadWind} from '../src/world/wind-rim-road-route';
import {windRoadRingAvailable} from '../src/world/wind-road-wind';
import {windRoadController} from '../src/world/wind-road-input';
import {windRoadEarned,windRoadLinked} from '../src/story/expedition-wind-road-route';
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
function slot(room=prior):Save{const s=newSave();s.room=room;s.saveId='c_roof';s.visited=['c_roof',rear,one,two,three,four,five,six,prior,...(room===road?[road]:[])];s.difficulty='normal';s.coins=77;s.abilities=['wall','swim','double','hook'];s.bosses=['dark','leopard'];s.flags={'sogd_public:open':1,'design:lift':1,'design:west':1,'design:net':1};s.collected=['older-item'];return s;}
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




function actor(j:Run){const a=j.p.ents.find(e=>e instanceof RimWindRoadTrial);if(!(a instanceof RimWindRoadTrial))throw Error('missing trial '+j.status());return a;}
function enter(j:Run){expect(j.p.def.id).toBe(prior);j.s.abilities=['hook'];j.until(()=>j.p.def.id===road,120,'right');j.until(()=>j.ground(11),100);j.fine(12.5,11);for(const f of [14,17,20,22,24])j.drop(f);j.fine(16.5,24);}
function driver(j:Run){return windRoadController({player:j.p.player,actor:actor(j),time:()=>j.p.time,step:m=>{j.input.feed(m);j.p.update();return j.p.def.id===road&&j.p.hp===5;}});}
function waitPhase(j:Run,ring:0|1|2){j.until(()=>rimWindRoadPhase(j.p.time+1)===ring,340);}
function lowerRetry(j:Run){j.until(()=>j.ground(27),100);j.fine(19.5,27);j.tick(2);j.until(()=>j.feet()<=23.95,90,'jump');j.until(()=>j.x()<=16.5,95,'left','jump');j.until(()=>j.ground(24),100);j.fine(16.5,24);}
function upperRetry(j:Run){
 const started=j.p.time;
 // A real missed hook can briefly touch f22 then slide onto the lower catch.
 // Settle the input and recover using the actual occupied hard tread.
 j.until(()=>[22,24,27,29].some(f=>j.ground(f))&&Math.abs(j.p.player.body.vx)<.7,100);
 if(j.ground(29)){j.fine(30.5,29);j.jump(30.5,27);}
 if(j.ground(27)){j.fine(30.5,27);j.jump(30.5,24);}
 if(j.ground(24)){j.fine(30.5,24);j.jump(30.5,22);}
 j.fine(30.5,22);j.jump(28.5,21);
 expect(j.p.time-started).toBeLessThan(240);expect(j.p.hp).toBe(5);
}
function leaveLaunch(j:Run){j.fine(12.5,24);for(const f of [22,20,17,14,11])j.jump(12.5,f);j.until(()=>j.p.def.id===prior,150,'left');j.fine(82.5,11);expect(gateOpen(j.p,gate,[89,6])).toBe(false);}
test('actual old Track07 e761, two fresh native hook pulls in real phases and actual middle support, raw1 once with no old reward',()=>{
 bytes.clear();const j=run(slot(),0);expect(windRoadLinked(getRoom(road),getRoom(prior))).toBe(true);enter(j);const a=actor(j),c=driver(j);
 expect(j.p.anchors().filter(v=>v.active)).toEqual(j.p.anchors().filter(v=>windRoadRingAvailable(v.x,v.y,j.p.time)));
 expect(c.lower(),JSON.stringify([j.status(),a.phase,a.lowerWitness,a.lowerReleased,j.p.time])).toBe(true);expect(a.middleWitness).toBe(true);expect(j.p.wind()).toBe(0);expect(j.s.flags[receipt]).toBeUndefined();
 expect(c.upper(),JSON.stringify([j.status(),a.phase,a.upperWitness,a.upperReleased,j.p.time])).toBe(true);expect(a.upperReleased).toBe(true);expect(j.s.flags[receipt]).toBeUndefined();
 const n=j.writes.length,old=[...j.s.collected],before={...j.s.flags};expect(c.read()).toBe(true);expect(j.s.flags[receipt]).toBe(1);expect(j.s.coins).toBe(77);expect(j.s.collected).toEqual(old);expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.flags[receipt]).toBe(1);
 expect(j.s.flags).toMatchObject(before);j.tick(2);j.tick(1,'up');expect(j.writes.length).toBe(n+1);expect(j.p.hp).toBe(5);
},100000);
test('wrong phases physically exclude each native anchor, actual short lower and upper retries, previous genuine middle only; preview no writes',()=>{
 const j=run(slot(),1,true);enter(j);const a=actor(j),c=driver(j);j.tick(1,'up');waitPhase(j,2);j.tick(1,'right','dash');expect(j.p.player.state).not.toBe('hook');expect(a.lowerWitness).toBe(false);j.tick(25,'right');lowerRetry(j);
 expect(a.middleWitness).toBe(false);expect(c.lower()).toBe(true);waitPhase(j,1);j.tick(1,'right','dash');expect(j.p.player.state).not.toBe('hook');expect(a.upperWitness).toBe(false);j.until(()=>j.x()>=31.3,90,'right');upperRetry(j);expect(a.middleWitness).toBe(true);expect(a.phase).toBe('middle');expect(c.upper()).toBe(true);expect(c.read()).toBe(true);expect(j.s.flags[receipt]).toBeUndefined();expect(j.s.coins).toBe(77);expect(j.writes).toEqual([]);
},100000);
test('free no-kit reciprocal physical return, cold own Hook and canonical Leopard on old gate, strict raw proof',()=>{
 const j=run();enter(j);j.s.abilities=[];leaveLaunch(j);j.tick(75,'right');expect(j.p.def.id).toBe(prior);expect(gateOpen(j.p,gate,[89,6])).toBe(false);
 j.s.abilities=['hook'];j.s.bosses=[];j.s.flags['boss:leopard']='1' as unknown as number;j.tick(20);j.tick(65,'right');expect(j.p.def.id).toBe(prior);expect(gateOpen(j.p,gate,[89,6])).toBe(false);
 const valid=slot(road);valid.flags[receipt]=1;expect(run(valid).p.def.id).toBe(road);for(const v of [2,-1,true,'1']){valid.flags[receipt]=v as number;expect(windRoadEarned(valid)).toBe(false);}
 const forged=slot(road);forged.visited=forged.visited.filter(v=>v!==prior);expect(run(forged).p.def.id).not.toBe(road);
},100000);
test('native signed wind and availability phase true independent of reduced weight; no old area wind altered',()=>{
 const j=run();enter(j);for(const t of [0,78,110,190,280]){const phase=rimWindRoadPhase(t);const a=windRoadRingAvailable((L.first[0]+.5)*TILE,(L.first[1]+.5)*TILE,t),b=windRoadRingAvailable((L.second[0]+.5)*TILE,(L.second[1]+.5)*TILE,t);expect(a).toBe(phase===1);expect(b).toBe(phase===2);expect(a&&b).toBe(false);expect(rimWindRoadWind((L.first[0]+.5)*TILE,(L.first[1]+.5)*TILE,t)).toBeLessThan(0);expect(rimWindRoadWind((L.second[0]+.5)*TILE,(L.second[1]+.5)*TILE,t)).toBeGreaterThan(0);}
});
