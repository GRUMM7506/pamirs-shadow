import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_SHIFT_ROAD_ROOM as road} from '../src/world/shift-rim-road-route';
import {FANN_TOOLS_ROOM as tools} from '../src/world/fann-tools';
import {FANN_SUMP_ROOM as sump} from '../src/world/fann-sump';
import {FANN_BELLOWS_ROOM as bellows} from '../src/world/fann-bellows';
import {FANN_ECHO_FLAG as echo} from '../src/world/fann-echo';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {RimShiftCacheSeam,RimShiftCacheClaim} from '../src/game/entities/rim-shift-cache';
import {RIM_SHIFT_CACHE_ROOM as cache,RIM_SHIFT_CACHE_GATE as gate,RIM_SHIFT_CACHE_RECEIPT as receipt} from '../src/world/shift-rim-cache-route';
import {shiftCacheDiscovered,shiftCachePassKey} from '../src/story/expedition-shift-cache-route';
import {shiftCacheController} from '../src/world/shift-cache-input';
import {gateOpen} from '../src/game/entities/mech';
import {mask} from './helpers';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {fitToast} from '../src/ui/toastfit';
import {known,roomInfos} from '../src/ui/worldmap';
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
function slot(room=road):Save{const s=newSave();s.room=room;s.saveId='l_cave';s.coins=61;s.abilities=['light','swim','double'];s.bosses=['dark'];s.visited=['l_cave','r_sogd_names',bellows,sump,tools,...(room===road?[road]:room===cache?[road,cache]:[])];s.flags={[SOGD_PUBLIC]:1,[echo]:1,'hint:heal':1};s.collected=['older-item'];return s;}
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



function actor(j:Run){const a=j.p.ents.find(e=>e instanceof RimShiftCacheSeam);if(!(a instanceof RimShiftCacheSeam))throw Error('missing seam '+j.status());return a;}
function atControl(j:Run){expect(j.p.def.id).toBe(road);j.until(()=>j.x()>=64.5,400,'right');j.until(()=>j.ground(13),100);j.fine(80.5,13);}
function driver(j:Run){return shiftCacheController({player:j.p.player,step:m=>{j.input.feed(m);j.p.update();return j.p.hp===5;}});}
function descend(j:Run){const c=driver(j);expect(c.drop(13)).toBe(true);expect(c.drop(16)).toBe(true);j.until(()=>j.p.def.id===cache,100,'left');j.until(()=>j.ground(3),100);for(const f of [6,8,11])j.drop(f);j.until(()=>j.x()>=42.5,400,'right');j.until(()=>j.ground(13),100);j.fine(45.5,13);for(const f of [16,19,22,25,28,30])j.drop(f);j.fine(39.5,30);}
function leave(j:Run){j.fine(45.5,30);for(const f of [28,25,22,19,16,13])j.jump(45.5,f);j.fine(42.5,13);j.jump(40.5,11);j.fine(14.5,11);for(const f of [8,6,3])j.jump(14.5,f);j.tick(2);j.until(()=>j.p.def.id===road,100,'jump');j.until(()=>j.p.player.onGround,100);j.fine(78.5,16);j.jump(78.5,13);j.fine(80.5,13);expect(gateOpen(j.p,gate,[73,16])).toBe(false);}
test('actual old Road archive, authentic local echo, Light and native Double, actual passage and once-only crew sheet, no kit return',()=>{
 bytes.clear();const j=run(slot(),0);atControl(j);const a=actor(j),c=driver(j);expect(shiftCacheDiscovered(j.s)).toBe(false);expect(known(j.p,getRoom(cache)!)).toBeNull();expect(roomInfos().get(road)?.hidden.some(d=>d.key===shiftCachePassKey())).toBe(true);expect(roomInfos().get(road)?.doors.some(d=>d.to===cache)).toBe(false);
 j.s.visited.push(cache);j.s.flags[shiftCachePassKey()]=true as unknown as number;expect(known(j.p,getRoom(cache)!)).toBeNull();j.s.visited=j.s.visited.filter(v=>v!==cache);Reflect.deleteProperty(j.s.flags,shiftCachePassKey());
 expect(gateOpen(j.p,gate,[73,16])).toBe(false);
 expect(c.inspect(a),JSON.stringify([j.status(),a.phase,a.heardCount])).toBe(true);expect(c.high(a),JSON.stringify([j.status(),a.phase,a.doubleWitness])).toBe(true);expect(gateOpen(j.p,gate,[73,16])).toBe(true);
 descend(j);const claim=j.p.ents.find(e=>e instanceof RimShiftCacheClaim);expect(claim).toMatchObject({entered:true,earned:false});expect(shiftCacheDiscovered(j.s)).toBe(true);expect(known(j.p,getRoom(cache)!)).toBe('visited');expect(j.s.coins).toBe(61);expect(j.s.flags[receipt]).toBeUndefined();
 const n=j.writes.length,old=[...j.s.collected];j.tick(1,'up');expect(j.s.coins).toBe(111);expect(j.s.flags[receipt]).toBe(1);expect(j.s.collected).toEqual(old);expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.flags[receipt]).toBe(1);expect(j.p.toast?.text).toBe('Kabk, Khomush, Charoghak: home together. +50 coins.');
 const notes={ru:'Кабк, Хомӯш, Чароғак: домой все вместе.',tg:'Кабк, Хомӯш, Чароғак: ба хона ҳама якҷо.',en:'Kabk, Khomush, Charoghak: home together.'} as const;
 for(const lang of ['ru','tg','en'] as const){j.p.game.settings.lang=lang;j.tick(2);j.tick(1,'up');const note=j.p.toast?.text??'';expect(note).toBe(notes[lang]);expect([...note].every(hasGlyph)).toBe(true);for(const text of [note,note+' +50 '+({ru:'монет.',tg:'танга.',en:'coins.'} as const)[lang]]){expect([...text].every(hasGlyph)).toBe(true);for(const [l,r] of [[70,400],[220,360]]){const fit=fitToast(text,l!,r!);expect(fit.lines.join(' ')).toBe(text);expect(fit.lines.length).toBeLessThanOrEqual(2);expect(fit.lines.every(v=>textWidth(v)<=300)).toBe(true);}}}
 expect(j.writes.length).toBe(n+1);j.s.abilities=[];leave(j);expect(j.p.hp).toBe(5);
},100000);
test('no fresh tap, interrupted echo, zero held reserve, missing true Light, no actual Double; preview only after genuine movement',()=>{
 const j=run(slot(),1,true);atControl(j);const a=actor(j),c=driver(j);j.tick(1,'left');j.tick(4);j.tick(30,'light');expect(a.phase).toBe('idle');j.tick(1,'up');j.tick(6);expect(a.heardCount).toBe(1);j.tick(1,'right');expect(a.phase).toBe('idle');
 j.fine(80.5,13);j.tick(1,'left');j.tick(4);j.tick(1,'up');j.tick(25);expect(a.phase).toBe('quiet');j.p.light=0;j.tick(20,'light');expect(a.lightTicks).toBe(0);j.s.abilities=['double'];j.p.light=2;j.tick(20,'light');expect(a.phase).toBe('idle');j.s.abilities=['light','double','swim'];
 expect(c.inspect(a)).toBe(true);j.tick(1,'left','jump');j.until(()=>j.p.player.onGround,100,'left','jump');expect(a.gateReady).toBe(false);j.fine(80.5,13);expect(c.inspect(a)).toBe(true);expect(c.high(a)).toBe(true);descend(j);j.tick(1,'up');expect(j.p.ents.find(e=>e instanceof RimShiftCacheClaim)).toMatchObject({earned:true});expect(j.s.coins).toBe(61);expect(j.s.flags[receipt]).toBeUndefined();expect(j.writes).toEqual([]);
},100000);
test('lawful paid cache archive rereads without duplicate, unclaimed direct address falls back to old Road',()=>{
 const s=slot(cache);s.flags[shiftCachePassKey()]=1;s.flags[receipt]=1;const j=run(s,0);expect(j.p.def.id).toBe(cache);j.until(()=>j.x()>=42.5,400,'right');j.until(()=>j.ground(13),100);j.fine(45.5,13);for(const f of [16,19,22,25,28,30])j.drop(f);j.fine(39.5,30);const n=j.writes.length;j.tick(1,'up');expect(j.s.coins).toBe(61);expect(j.writes.length).toBe(n);
 const bad=slot(cache);bad.flags[shiftCachePassKey()]=1;expect(run(bad).p.def.id).toBe(road);
 for(const malformed of [true,'1',2,-1]){const forged=slot(cache);forged.flags[receipt]=1;forged.flags[shiftCachePassKey()]=malformed as unknown as number;expect(run(forged).p.def.id).toBe(road);}
},100000);
