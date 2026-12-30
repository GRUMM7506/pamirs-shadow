import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_SHIFT_ROAD_ROOM as road,RIM_SHIFT_ROAD_RECEIPT} from '../src/world/shift-rim-road-route';
import {FANN_TOOLS_ROOM as tools} from '../src/world/fann-tools';
import {FANN_SUMP_ROOM as sump} from '../src/world/fann-sump';
import {FANN_BELLOWS_ROOM as bellows} from '../src/world/fann-bellows';
import {FANN_ECHO_FLAG as echo} from '../src/world/fann-echo';
import {RIM_SHIFT_END_ROOM as end,RIM_SHIFT_END_GATE,RIM_SHIFT_END_RECEIPT} from '../src/world/shift-rim-end-route';
import {RimShiftGul} from '../src/game/entities/rim-shift-gul';
import {SHIFT_LANTERN_KEY,shiftEndLinked,shiftEndHasLantern} from '../src/story/expedition-shift-end-route';

import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {gateOpen} from '../src/game/entities/mech';
import {runShiftEndInput} from '../src/world/shift-end-input';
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
function slot(room=road):Save{const s=newSave();s.room=room;s.saveId='l_cave';s.coins=61;s.abilities=['light','swim','double'];s.bosses=['dark'];s.visited=['l_cave','r_sogd_names',bellows,sump,tools,road,...(room===end?[end]:[])];s.flags={[SOGD_PUBLIC]:1,[echo]:1,[RIM_SHIFT_ROAD_RECEIPT]:1,'hint:heal':1};s.collected=['older-item'];return s;}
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


function actor(j:Run){const a=j.p.ents.find(e=>e instanceof RimShiftGul);if(!(a instanceof RimShiftGul))throw Error('missing actor '+j.status());return a;}
function toOldHatch(j:Run){
 j.fine(49.5,11);for(const f of [14,17,20,23])j.drop(f);j.fine(56.5,23);for(const f of [26,29,31])j.drop(f);j.fine(14.5,31);
}
function enter(j:Run){
 expect(j.p.def.id).toBe(road);toOldHatch(j);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===end,100);j.until(()=>j.ground(3),90);
 descend(j);
}
function descend(j:Run){for(const f of [6,9,11])if(j.feet()<f)j.drop(f);j.fine(44.5,11);for(const f of [14,17,20,23,26,29,31])j.drop(f);j.fine(54.5,31);}
function leave(j:Run,warm=true){
 j.fine(44.5,31);for(const f of [29,26,23,20,17,14,11,9,6,3])j.jump(44.5,f);j.tick(2);j.until(()=>j.p.def.id===road,100,'jump');j.until(()=>j.ground(31),100);j.fine(18.5,31);
 expect(gateOpen(j.p,RIM_SHIFT_END_GATE,[13,33])).toBe(warm);
}
function driver(j:Run){
 return {player:j.p.player,actor:actor(j),attackReady:()=>j.p.attackCd<=0&&j.p.hitstop===0,step:(m:number)=>{j.input.feed(m);j.p.update();return j.p.def.id===end&&j.p.hp===5&&!j.p.map.solidRect(j.p.player.x,j.p.player.y,j.p.player.body.w,j.p.player.body.h);}};
}
test('actual receipt-only old Road seam to Gul, no-kit alternating tiers and real ordinary sword victory, fresh +90 and unique lantern save, free return',()=>{
 bytes.clear();const j=run(slot(),0);expect(shiftEndLinked(getRoom(end),getRoom(road))).toBe(true);enter(j);j.s.abilities=[];
 const a=actor(j);expect(a.active).toBe(false);expect(j.s.flags[RIM_SHIFT_END_RECEIPT]).toBeUndefined();
 const n=j.writes.length,tiers=new Set<string>(),floors=new Set<number>(),events=vi.spyOn(j.p,'event');
 const d=driver(j),tick=d.step;d.step=(m:number)=>{const ok=tick(m);tiers.add(a.warnedTier);if(j.p.player.onGround&&a.active)floors.add(j.feet());return ok;};
 expect(runShiftEndInput(d),JSON.stringify([j.status(),a.phase,a.warnedTier,a.waveCount,a.hp,a.actualHits,a.rockContacts])).toBe(true);
 expect(a.hp).toBe(0);expect(a.waveCount).toBeGreaterThanOrEqual(2);expect(a.actualHits).toBeGreaterThan(0);expect(a.rockContacts).toBe(0);expect(tiers).toEqual(new Set(['upper','lower']));expect(floors.has(28)).toBe(true);expect(floors.has(31)).toBe(true);expect(events.mock.calls.some(e=>e[0]==='djump')).toBe(false);events.mockRestore();
 expect(j.s.coins).toBe(151);expect(j.s.flags[RIM_SHIFT_END_RECEIPT]).toBe(1);expect(j.s.flags[RIM_SHIFT_ROAD_RECEIPT]).toBe(1);expect(j.s.flags[echo]).toBe(1);expect(j.s.collected).toEqual(['older-item',SHIFT_LANTERN_KEY]);expect(shiftEndHasLantern(j.s)).toBe(true);expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.coins).toBe(151);expect(loadSlot(0)?.collected).toEqual(j.s.collected);expect(j.s.frescoes).toEqual([]);
 j.tick(2);j.tick(1,'up');expect(j.writes.length).toBe(n+1);leave(j);expect(j.p.hp).toBe(5);
},100000);
test('actual wrong lower tier rock contact damages once, voluntary retreat clears live rockfall and no payout; real free exit',()=>{
 const j=run(slot());enter(j);j.s.abilities=[];const a=actor(j);j.tick(1,'up');j.until(()=>a.phase==='tell',130,'right');expect(a.warnedTier).toBe('lower');
 j.fine(63.5,31);j.until(()=>a.phase==='fall',100);expect(a.hp).toBe(a.maxHp);j.until(()=>j.p.hp<5,100);expect(j.p.hp).toBe(4);expect(a.rockContacts).toBe(1);expect(a.hp).toBe(a.maxHp);
 j.until(()=>j.x()<=54.5,300,'left');j.fine(54.5,31);expect(a.active).toBe(false);expect(a.rocks.length).toBe(0);expect(a.hp).toBe(a.maxHp);expect(j.s.coins).toBe(61);expect(j.s.flags[RIM_SHIFT_END_RECEIPT]).toBeUndefined();
 j.tick(1,'up');expect(a.active).toBe(true);j.tick(2);j.tick(1,'up');expect(a.active).toBe(false);j.s.flags[RIM_SHIFT_ROAD_RECEIPT]=0;leave(j,false);
},85000);
test('genuine Normal preview battle and collection witness but no persistent payout or token',()=>{
 const j=run(slot(),1,true);enter(j);j.s.abilities=[];const a=actor(j);expect(runShiftEndInput(driver(j)),JSON.stringify([j.status(),a.phase,a.warnedTier,a.hp])).toBe(true);
 expect(a.earned&&a.claimed).toBe(true);expect(j.s.coins).toBe(61);expect(j.s.collected).toEqual(['older-item']);expect(j.s.flags[RIM_SHIFT_END_RECEIPT]).toBeUndefined();expect(j.writes).toEqual([]);
},100000);
test('paid imported lawful archive read never mints duplicates, nonnumeric old receipt cold and dry',()=>{
 const s=slot(end);s.flags[RIM_SHIFT_END_RECEIPT]=1;s.collected.push(SHIFT_LANTERN_KEY);s.coins=151;
 const j=run(s,0);expect(j.p.def.id).toBe(end);descend(j);const a=actor(j),n=j.writes.length;j.fine(94.5,31);j.tick(1,'up');expect(a.active).toBe(false);expect(j.s.coins).toBe(151);expect(j.s.collected.filter(k=>k===SHIFT_LANTERN_KEY)).toHaveLength(1);expect(j.writes.length).toBe(n);
 const cold=slot();cold.flags[RIM_SHIFT_ROAD_RECEIPT]='1' as unknown as number;const k=run(cold);toOldHatch(k);k.drop(33);expect(k.p.def.id).toBe(road);k.jump(14.5,31);k.fine(18.5,31);
});
test('actual protected sword hit during warning is rejected, exposed ordinary sword damages, cautious edge evasion opens without a hidden tier gate',()=>{
 const j=run(slot());enter(j);j.s.abilities=[];const a=actor(j);j.tick(1,'up');j.until(()=>a.phase==='tell',130,'right');
 // First real warning lower. Retreat a short distance outside the actual falling
 // rectangles without leaving the arena; a sensible edge evasion still opens it.
 j.fine(59.5,31);j.until(()=>a.phase==='open',140);expect(a.waveCount).toBe(1);expect(a.rockContacts).toBe(0);expect(j.p.hp).toBe(5);
 // Move to the real boss and wait out the next warning. The upper tier is
 // warned, so the lower stance is safe. A native hitset witnesses the guarded hit.
 j.fine(73.75,31);j.until(()=>a.phase==='tell'&&a.warnedTier==='upper',250);
 j.tick(1,'right');j.tick(4);j.tick(1,'attack');
 j.until(()=>j.p.attack?.hit.has(a)===true,12);expect(a.hp).toBe(a.maxHp);expect(a.actualHits).toBe(0);
 j.until(()=>a.phase==='open',140);j.until(()=>j.p.attackCd<=0&&j.p.hitstop===0,45);j.fine(73.75,31);j.tick(1,'right');j.tick(4);j.tick(1,'attack');j.until(()=>a.actualHits>0,22);
 expect(a.hp).toBeLessThan(a.maxHp);expect(j.p.hp).toBe(5);expect(j.s.flags[RIM_SHIFT_END_RECEIPT]).toBeUndefined();
},85000);
