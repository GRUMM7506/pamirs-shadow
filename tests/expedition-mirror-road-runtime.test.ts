import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_MIRROR_ROAD_ROOM as road,RIM_MIRROR_ROAD_RECEIPT,RIM_MIRROR_ROAD_GATE} from '../src/world/mirror-road-route';
import {LAKE_CHIME_ROOM as chime} from '../src/world/lake-chime-route';
const end=road;
import {BIRD_ROOM} from '../src/world/bird-route';
import {LAKE_THREADS_ROOM} from '../src/world/expedition-lake-threads';
import {UPPER_PIER_ROOM} from '../src/world/expedition-upper-pier';
import {FANN_SALT_LIFT_BRAKE} from '../src/world/fann-salt-lift';
import {WATER_GAUGE_WEST} from '../src/world/expedition-water-gauge';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {RimMirrorRoadTrial} from '../src/game/entities/rim-mirror-road-trial';
import {Current} from '../src/game/entities/mech';
import {gateOpen} from '../src/game/entities/mech';
import {mirrorRoadController} from '../src/world/mirror-road-input';
import {mirrorRoadAllows,mirrorRoadLinked} from '../src/story/expedition-mirror-road-route';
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
function slot(room=end):Save{const s=newSave();s.room=room;s.saveId=chime;s.coins=44;s.abilities=['swim','double'];s.bosses=['dark','nahang'];s.visited=[UPPER_PIER_ROOM,LAKE_THREADS_ROOM,BIRD_ROOM,chime,...(room===road?[road]:[])];s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,[WATER_GAUGE_WEST]:1,'design:net':1,'boss:dark':1};return s;}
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

function actor(j:Run){const a=j.p.ents.find(e=>e instanceof RimMirrorRoadTrial);if(!(a instanceof RimMirrorRoadTrial))throw Error('missing actor '+j.status());return a;}
function control(j:Run){j.fine(19.5,25);}
function driver(j:Run){const a=actor(j),c=j.p.ents.find(e=>e instanceof Current) as Current;return mirrorRoadController({player:j.p.player,actor:a,map:j.p.map,phaseTick:()=>c.t,step:(m:number)=>{j.input.feed(m);j.p.update();return j.p.def.id===road&&j.p.hp===5;}});}
function fromChime(j:Run){
 j.fine(104.5,47);for(const f of [44,41,38,35,32,29,26,23,20,17,14,11]){if(f===35)j.fine(108.5,38);if(f===23)j.fine(102.5,26);j.jump(f===35||f===32?108.5:f===23?102.5:104.5,f);}
 j.until(()=>j.x()<=77.5,240,'left');j.until(()=>j.ground(13),90);j.until(()=>j.x()<=73.5,100,'left');j.until(()=>j.ground(15),100);j.until(()=>j.x()<=64.5,220,'left');j.jump(62.5,13);j.jump(59.5,11);j.fine(57.5,11);
 j.until(()=>j.x()<=50.5,100,'left');j.until(()=>j.ground(15),100);j.until(()=>j.x()<=40.5,220,'left');j.jump(38.5,13);j.jump(34.5,11);j.fine(14.5,11);
 for(const f of [8,6,3])j.jump(14.5,f);j.tick(2);j.until(()=>j.p.def.id===road,90,'jump');j.until(()=>j.ground(32),100);j.fine(14.5,32);j.jump(14.5,29);j.jump(14.5,26);j.jump(19.5,25);control(j);
}
function leave(j:Run){j.fine(54.5,21);j.jump(54.5,18);j.jump(54.5,15);j.fine(14.5,15);for(const f of [18,21,23,26])j.drop(f);j.jump(19.5,25);j.until(()=>j.x()<=14.5,100,'left');j.until(()=>j.ground(26),100);j.drop(29);j.drop(32);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===chime,100);j.until(()=>j.ground(3),100);j.drop(6);j.drop(8);j.drop(11);j.fine(9.5,11);}
test('actual old Chime entry, submerged air recovery, true reverse, delayed Double and one genuine ordinary save; no-kit free retreat',()=>{
 bytes.clear();const j=run(slot(chime),0);expect(j.p.def.id).toBe(chime);expect(mirrorRoadLinked(getRoom(road),getRoom(chime))).toBe(true);fromChime(j);const a=actor(j),c=driver(j),st=()=>[j.status(),a.phase,a.submergedTicks,a.reverseDistance,a.pocketWitness,a.surfaceWitness,a.doubleWitness];
 expect(c.pocket(true),JSON.stringify(st())).toBe(true);expect(j.p.player.air).toBe(600);expect(c.cross(),JSON.stringify(st())).toBe(true);expect(a.reverseDistance).toBeGreaterThanOrEqual(80);expect(c.jump(),JSON.stringify(st())).toBe(true);expect(a.doubleWitness).toBe(true);const n=j.writes.length;expect(c.read(),JSON.stringify(st())).toBe(true);expect(j.s.flags[RIM_MIRROR_ROAD_RECEIPT]).toBe(1);expect(loadSlot(0)?.flags[RIM_MIRROR_ROAD_RECEIPT]).toBe(1);expect(j.writes.length).toBe(n+1);expect(j.s.coins).toBe(44);j.tick(2);j.tick(1,'up');expect(j.writes.length).toBe(n+1);j.s.abilities=[];leave(j);expect(gateOpen(j.p,RIM_MIRROR_ROAD_GATE,[13,0])).toBe(false);expect(j.p.hp).toBe(5);
},85000);
test('actual early Double misses, safe pocket retry, correct full local witness in preview writes nothing',()=>{const j=run(slot(),2,true);control(j);const a=actor(j),c=driver(j);expect(c.pocket()).toBe(true);expect(c.cross()).toBe(true);expect(c.jump('early')).toBe(true);expect(a.earned).toBe(false);expect(c.retry()).toBe(true);expect(c.cross()).toBe(true);expect(c.jump()).toBe(true);expect(c.read()).toBe(true);expect(j.writes).toEqual([]);expect(j.s.flags[RIM_MIRROR_ROAD_RECEIPT]).toBeUndefined();},85000);
test('strict raw and actual owned combination and unrooted mirror address reject',()=>{const s=slot();expect(mirrorRoadAllows(s)).toBe(true);s.bosses=[];s.flags['boss:nahang']='1' as unknown as number;expect(mirrorRoadAllows(s)).toBe(false);s.flags['boss:nahang']=1;expect(mirrorRoadAllows(s)).toBe(true);s.abilities='swim,double' as unknown as Save['abilities'];expect(mirrorRoadAllows(s)).toBe(false);const f=slot();f.visited=[road,chime];expect(run(f).p.def.id).not.toBe(road);});
