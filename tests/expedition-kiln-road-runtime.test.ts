import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_KILN_ROAD_ROOM as road,RIM_KILN_ROAD_RECEIPT,RIM_KILN_ROAD_GATE} from '../src/world/kiln-rim-road-route';
import {KILN_ROOM as kiln} from '../src/world/kiln-route';
const end=road;
import {WATER_GAUGE_ROOM} from '../src/world/expedition-water-gauge';
import {FANN_SALT_LIFT_BRAKE} from '../src/world/fann-salt-lift';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {RimKilnRoadTrial} from '../src/game/entities/rim-kiln-road-trial';
import {gateOpen} from '../src/game/entities/mech';
import {kilnRoadController} from '../src/world/kiln-road-input';
import {kilnRoadAllows,kilnRoadLinked} from '../src/story/expedition-kiln-road-route';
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
function slot(room=end):Save{const s=newSave();s.room=room;s.saveId='c_roof';s.coins=61;s.abilities=['light','swim','double'];s.bosses=['dark','bronze'];s.visited=['c_roof',WATER_GAUGE_ROOM,kiln,...(room===road?[road]:[])];s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,'q:asht_water':2,'hint:heal':1};return s;}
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


function actor(j:Run){const a=j.p.ents.find(e=>e instanceof RimKilnRoadTrial);if(!(a instanceof RimKilnRoadTrial))throw Error('missing actor '+j.status());return a;}
function control(j:Run){j.fine(30.5,27);j.s.abilities=['light'];}
function driver(j:Run){return kilnRoadController({player:j.p.player,actor:actor(j),step:(m:number)=>{j.input.feed(m);j.p.update();return j.p.def.id===road&&j.p.hp===5;}});}
function enter(j:Run){j.until(()=>j.x()<=15,620,'left');j.fine(14.5,11);for(const f of [8,6,3])j.jump(14.5,f);j.tick(2);j.until(()=>j.p.def.id===road,100,'jump');j.until(()=>j.ground(32),100);j.fine(14.5,32);j.jump(14.5,29);j.jump(14.5,26);control(j);}
function leave(j:Run){j.fine(51.5,15);j.until(()=>j.x()>=55.5,100,'right');j.until(()=>j.ground(15),90);j.fine(55.5,15);for(const f of [18,21,24,27,30])j.drop(f);j.until(()=>j.x()<=14.5,350,'left');j.until(()=>j.ground(32),90);j.fine(14.5,32);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===kiln,100);j.until(()=>j.ground(3),90);for(const f of [6,8,11])j.drop(f);j.fine(18.5,11);}
test('actual old Kiln to Road, zero-light genuine Crystal, wrong smooth panel, real two independent lights and lifts, one receipt, no-kit free retreat',()=>{
 bytes.clear();const j=run(slot(kiln),0);expect(j.p.def.id).toBe(kiln);expect(kilnRoadLinked(getRoom(road),getRoom(kiln))).toBe(true);enter(j);const a=actor(j),c=driver(j);
 j.p.light=0;j.tick(30,'light');expect(a.vent1Lit).toBe(false);j.fine(21.5,27);j.tick(1,'right');j.tick(4);j.tick(1,'attack');j.tick(12);expect(j.p.light).toBeGreaterThan(0);
 j.fine(25.5,27);j.tick(25,'light');expect(a.vent1Lit).toBe(false);expect(a.vent2Lit).toBe(false);control(j);
 expect(c.light1(),JSON.stringify([j.status(),a.ventProgress,j.p.light])).toBe(true);expect(c.first()).toBe(true);expect(a.stage).toBe(1);expect(c.light2()).toBe(true);expect(c.second()).toBe(true);expect(a.stage).toBe(2);const n=j.writes.length;expect(c.read()).toBe(true);expect(j.s.flags[RIM_KILN_ROAD_RECEIPT]).toBe(1);expect(j.s.coins).toBe(61);expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.flags[RIM_KILN_ROAD_RECEIPT]).toBe(1);j.tick(2);j.tick(1,'up');expect(j.writes.length).toBe(n+1);j.s.abilities=[];leave(j);expect(gateOpen(j.p,RIM_KILN_ROAD_GATE,[13,0])).toBe(false);expect(j.p.hp).toBe(5);
},85000);
test('actual premature step-off falls f29, retained lit vent enables real quick retry; preview true proof never durable',()=>{const j=run(slot(),1,true);control(j);const a=actor(j),c=driver(j);expect(c.light1()).toBe(true);j.until(()=>j.x()>=32.5,100,'right');j.until(()=>j.ground(29),110,'right');expect(a.stage).toBe(0);j.fine(33.5,29);j.jump(31.5,27);control(j);expect(a.vent1Lit).toBe(true);expect(c.first()).toBe(true);expect(c.light2()).toBe(true);expect(c.second()).toBe(true);expect(c.read()).toBe(true);expect(j.writes).toEqual([]);expect(j.s.flags[RIM_KILN_ROAD_RECEIPT]).toBeUndefined();},85000);
test('paid reload actually relights both vents, real physical draft remains and no duplicate receipt',()=>{const s=slot();s.flags[RIM_KILN_ROAD_RECEIPT]=1;const j=run(s,0);control(j);const a=actor(j),c=driver(j),n=j.writes.length;expect(a.vent1Lit).toBe(false);expect(c.light1()).toBe(true);expect(c.first()).toBe(true);expect(c.light2()).toBe(true);expect(c.second()).toBe(true);j.fine(51.5,15);j.tick(1,'up');expect(j.writes.length).toBe(n);expect(s.flags[RIM_KILN_ROAD_RECEIPT]).toBe(1);});
test('strict raw Bronze and actual Light array, direct high service bypass does not earn',()=>{const s=slot();expect(kilnRoadAllows(s)).toBe(true);s.bosses=[];s.flags['boss:bronze']='1' as unknown as number;expect(kilnRoadAllows(s)).toBe(false);s.flags['boss:bronze']=1;expect(kilnRoadAllows(s)).toBe(true);s.abilities='light' as unknown as Save['abilities'];expect(kilnRoadAllows(s)).toBe(false);
 const j=run(slot());control(j);j.until(()=>j.x()>=36.5,120,'right');j.until(()=>j.ground(29),100);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.ground(31),100);j.fine(53.5,31);j.jump(55.5,30);for(const f of [27,24,21,18,15])j.jump(55.5,f);j.fine(51.5,15);j.tick(1,'up');expect(actor(j).earned).toBe(false);expect(j.s.flags[RIM_KILN_ROAD_RECEIPT]).toBeUndefined();
});
