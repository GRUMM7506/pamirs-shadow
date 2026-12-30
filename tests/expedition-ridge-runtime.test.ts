import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_RIDGE_ROOM as road,RIM_RIDGE_APPROACH,RIM_RIDGE_GATE} from '../src/world/ridge-route';
import {AVALANCHE_RIBS_ROOM as ribs,avalancheRibsCheckpoint} from '../src/world/expedition-avalanche-ribs';
import {RimRidgeTrial} from '../src/game/entities/rim-ridge-trial';
import {gateOpen} from '../src/game/entities/mech';
import {runRidgeInput} from '../src/world/ridge-input';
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
function slot(room=road):Save{const s=newSave();s.room=room;s.saveId='v_camp';s.coins=44;s.abilities=['wall','swim','double'];s.bosses=['dark','dev'];s.visited=['v_camp','v_roof',ribs,...(room===road?[road]:[])];s.flags={'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1};return s;}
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
function actor(j:Run){const a=j.p.ents.find(e=>e instanceof RimRidgeTrial);if(!(a instanceof RimRidgeTrial))throw Error('no actor '+j.status());return a;}
function control(j:Run){j.fine(44.5,30);for(const f of [27,24,21,18,15])j.jump(44.5,f);j.fine(55.5,15);}
function driver(j:Run){return{player:j.p.player,actor:actor(j),step:(m:number)=>{j.input.feed(m);j.p.update();return j.p.def.id===road&&j.p.hp===5&&!j.p.map.solidRect(j.p.player.x,j.p.player.y,j.p.player.body.w,j.p.player.body.h);}};}
function leave(j:Run){j.fine(44.5,15);for(const f of [18,21,24,27,30,32])j.drop(f);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===ribs,100);j.until(()=>j.ground(3),90);for(const f of [6,9,12,15,17])j.drop(f);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.ground(19),100,'right');}
test('actual lawful Road restore, genuine Wall-only grips and supported gap, fresh raw1 ordinary save and no automatic reward',()=>{
 bytes.clear();const s=slot();expect(avalancheRibsCheckpoint(s)).toBe(ribs);const j=run(s,0);expect(j.p.def.id).toBe(road);control(j);s.abilities=['wall'];const a=actor(j);
 expect(runRidgeInput(driver(j)),JSON.stringify([j.status(),a.wallJumps,a.gripTicks,a.gapWitness])).toBe(true);
 expect(a.wallJumps).toBe(2);expect(s.flags[RIM_RIDGE_APPROACH]).toBe(1);expect(loadSlot(0)?.flags[RIM_RIDGE_APPROACH]).toBe(1);expect(s.coins).toBe(44);
 const writes=j.writes.length;j.tick(2);j.tick(1,'up');expect(j.writes.length).toBe(writes);
},85000);
test('actual no-kit safe free reverse before proof, AABB clear and physically cold after real return',()=>{
 const j=run();control(j);j.s.abilities=[];j.s.bosses=[];leave(j);expect(j.p.def.id).toBe(ribs);expect(j.p.hp).toBe(5);expect(gateOpen(j.p,RIM_RIDGE_GATE,[73,0])).toBe(false);expect(j.s.flags[RIM_RIDGE_APPROACH]).toBeUndefined();
},85000);
test('actual physical collapse on ordinary failed grab; disposable preview genuine route never writes',()=>{
 const j=run(slot(),1,true);control(j);const a=actor(j);
 j.s.abilities=[];j.tick(1,'jump');j.tick(24,'jump');j.until(()=>j.ground(13),100);j.until(()=>!a.crumb.active,30);j.until(()=>j.ground(15),100);expect(a.wallJumps).toBe(0);expect(a.earned).toBe(false);
 j.fine(55.5,15);j.s.abilities=['wall'];expect(runRidgeInput(driver(j)),j.status()).toBe(true);expect(j.s.flags[RIM_RIDGE_APPROACH]).toBeUndefined();expect(j.writes).toEqual([]);
},85000);

test('actual old Ribs lawful dry archive climbs the physical old terraces and enters reconstructed Road',()=>{
 const j=run(slot(ribs));expect(j.p.def.id).toBe(ribs);
 for(const [x,f,to] of [[26.5,28,27],[41.5,27,25],[55.5,25,23],[68.5,23,21],[73.6,21,19]] as const){j.fine(x,f);j.tick(1,'right','jump');j.tick(27,'right','jump');j.until(()=>j.ground(to),90);}
 j.fine(75.5,19);for(const f of [17,15,12,9,6,3])j.jump(74.5,f);
 j.tick(2);j.until(()=>j.p.def.id===road,80,'jump');j.until(()=>j.ground(30),90);control(j);expect(j.p.hp).toBe(5);
},85000);
