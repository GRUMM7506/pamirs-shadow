import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_RIDGE_ROOM as road,RIM_RIDGE_APPROACH} from '../src/world/ridge-route';
import {RIM_RIDGE_END_ROOM as end,RIM_RIDGE_END_GATE,RIM_RIDGE_PAYOFF} from '../src/world/ridge-end-route';
import {AVALANCHE_RIBS_ROOM as ribs} from '../src/world/expedition-avalanche-ribs';
import {RimRidgeCapricorn} from '../src/game/entities/rim-ridge-boss';
import {gateOpen} from '../src/game/entities/mech';
import {runRidgeEndInput} from '../src/world/ridge-end-input';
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
function slot(room=end):Save{const s=newSave();s.room=room;s.saveId='v_camp';s.coins=44;s.abilities=['wall','swim','double'];s.bosses=['dark','dev'];s.visited=['v_camp','v_roof',ribs,road,...(room===end?[end]:[])];s.flags={'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1,[RIM_RIDGE_APPROACH]:1};return s;}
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
function actor(j:Run){const a=j.p.ents.find(e=>e instanceof RimRidgeCapricorn);if(!(a instanceof RimRidgeCapricorn))throw Error('no actor '+j.status());return a;}
function control(j:Run){j.fine(74.5,30);for(const f of [27,24,21,18,15,12])j.jump(74.5,f);j.fine(73.5,12);j.tick(2);j.until(()=>j.feet()<=10.95,45,'jump');j.until(()=>j.x()<=71.5,60,'left','jump');j.until(()=>j.ground(11),100);j.fine(68.5,11);}
function fromRoad(j:Run){
 j.fine(44.5,30);for(const f of [27,24,21,18,15])j.jump(44.5,f);j.fine(55.5,15);
 j.tick(1,'right','jump');j.until(()=>j.p.player.wallDir===1,80,'right','jump');j.tick(4,'right');j.tick(1,'left','jump');j.until(()=>j.p.player.wallDir===-1,80,'left','jump');j.tick(4,'left');j.tick(1,'right','jump');j.until(()=>j.ground(8)&&j.x()>=58,100,'right','jump');
 j.fine(61.5,8);j.until(()=>j.x()>=64.85,100,'right');j.tick(2,'right','jump');j.until(()=>j.ground(8)&&j.x()>=69,110,'right','jump');j.fine(74.5,8);
 j.jump(74.5,5);j.jump(74.5,3);j.tick(2);j.until(()=>j.p.def.id===end,80,'jump');j.until(()=>j.ground(30),100);control(j);
}
function driver(j:Run){return {player:j.p.player,actor:actor(j),attackReady:()=>j.p.attackCd<=0&&j.p.hitstop===0,step:(m:number)=>{j.input.feed(m);j.p.update();return j.p.def.id===end&&j.p.hp===5&&!j.p.map.solidRect(j.p.player.x,j.p.player.y,j.p.player.body.w,j.p.player.body.h);}};}
function up(j:Run){j.tick(2);j.tick(1,'up');j.tick(2);}
function leave(j:Run){j.until(()=>j.x()>=74.5,120,'right');j.until(()=>j.ground(12),100);j.fine(74.5,12);for(const f of [15,18,21,24,27,30,32])j.drop(f);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===road,100);j.until(()=>j.ground(3),100);j.drop(5);j.drop(8);j.fine(74.5,8);}
test('actual old Road upward passage, real no-kit normal sword dodge and four crack charges, no payout until fresh claim, +80 once and free return',()=>{
 bytes.clear();const j=run(slot(road),0);fromRoad(j);j.s.abilities=[];const a=actor(j),n=j.writes.length;
 expect(runRidgeEndInput(driver(j),false),JSON.stringify([j.status(),a.phase,a.hp,a.actualHits,a.crackCharges])).toBe(true);
 expect(a.hp).toBe(0);expect(a.actualHits).toBeGreaterThanOrEqual(12);expect(a.crackCharges).toBeGreaterThanOrEqual(3);expect(j.s.coins).toBe(44);expect(j.s.flags[RIM_RIDGE_PAYOFF]).toBeUndefined();
 j.fine(61.5,11);up(j);expect(a.claimed).toBe(true);expect(j.s.flags[RIM_RIDGE_PAYOFF]).toBe(1);expect(j.s.coins).toBe(124);expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.coins).toBe(124);
 up(j);expect(j.writes.length).toBe(n+1);expect(j.s.coins).toBe(124);j.s.flags[RIM_RIDGE_APPROACH]=0;leave(j);expect(gateOpen(j.p,RIM_RIDGE_END_GATE,[73,0])).toBe(false);expect(j.p.hp).toBe(5);
},85000);
test('actual held warning dodge and own descending Pogo from side shelf, extends opening, voluntary cancellation and no reward',()=>{
 const j=run();control(j);j.s.abilities=['pogo'];const a=actor(j);up(j);expect(a.active).toBe(true);
 // Initial eastward charge: true normal jump over body, then reach western shelf.
 let jumped=false,hold=0;
 for(let i=0;i<230&&j.x()>41.5;i++){
  if(a.phase==='scratch'&&a.chargeDirection===1&&a.timer>=22&&!jumped){jumped=true;hold=34;j.tick(1,'left','jump');}
  else j.tick(1,'left',...(hold-->0?['jump' as const]:[]));
 }
 j.fine(41.5,11);j.jump(41.5,8);j.until(()=>a.phase==='stagger',600);
 j.until(()=>j.x()>=43.5&&!j.p.player.onGround&&j.p.player.body.vy>0,80,'right');const spy=vi.spyOn(j.p,'event');
 j.tick(1,'right','down','attack');j.tick(1);expect(a.pogoHits).toBeGreaterThanOrEqual(1);expect(spy.mock.calls.some(([e])=>e==='pogo')).toBe(true);expect(j.p.hp).toBe(5);spy.mockRestore();
 j.until(()=>j.x()>=68.5,250,'right');j.until(()=>j.ground(11),100);j.fine(68.5,11);expect(a.active).toBe(false);expect(a.hp).toBe(a.maxHp);expect(j.s.flags[RIM_RIDGE_PAYOFF]).toBeUndefined();
 up(j);expect(a.active).toBe(true);up(j);expect(a.active).toBe(false);expect(j.s.coins).toBe(44);
},85000);
test('actual optional arena charge damages mistimed unjumped hero, retreat safely without claim',()=>{
 const j=run();control(j);j.s.abilities=[];const a=actor(j);up(j);
 j.until(()=>j.p.hp<5,180,'left');expect(j.p.hp).toBe(4);expect(a.earned).toBe(false);expect(j.s.flags[RIM_RIDGE_PAYOFF]).toBeUndefined();
 j.until(()=>j.x()>=68.5,250,'right');j.until(()=>j.ground(11),100);j.fine(68.5,11);expect(a.active).toBe(false);expect(j.s.coins).toBe(44);leave(j);expect(j.p.def.id).toBe(road);
},85000);
test('actual disposable preview victory is local only, paid raw receipt remains paid without duplicate, malformed approach fallback',()=>{
 const j=run(slot(),1,true);control(j);j.s.abilities=[];expect(runRidgeEndInput(driver(j)),j.status()).toBe(true);expect(actor(j).claimed).toBe(true);expect(j.writes).toEqual([]);expect(j.s.flags[RIM_RIDGE_PAYOFF]).toBeUndefined();expect(j.s.coins).toBe(44);
 const s=slot();s.flags[RIM_RIDGE_PAYOFF]=1;s.coins=124;const k=run(s,2);control(k);k.fine(61.5,11);const n=k.writes.length;up(k);expect(k.writes.length).toBe(n);expect(s.coins).toBe(124);
 const bad=slot();bad.flags[RIM_RIDGE_APPROACH]='1' as unknown as number;expect(run(bad).p.def.id).toBe(road);
},85000);
