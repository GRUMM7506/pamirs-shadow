import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_KILN_ROAD_ROOM as road,RIM_KILN_ROAD_RECEIPT} from '../src/world/kiln-rim-road-route';
import {RIM_KILN_END_ROOM as endRoom,RIM_KILN_END_GATE,RIM_KILN_END_RECEIPT} from '../src/world/kiln-rim-end-route';
import {KILN_ROOM as kiln} from '../src/world/kiln-route';
const end=endRoom;
import {WATER_GAUGE_ROOM} from '../src/world/expedition-water-gauge';
import {FANN_SALT_LIFT_BRAKE} from '../src/world/fann-salt-lift';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {RimKilnEndTrial} from '../src/game/entities/rim-kiln-end-trial';
import {AMULETS,amuletCatalog,ownedAmuletCount,usedSlots,WARM_CLAY_ID,QUIET_WATER_ID} from '../src/game/amulets';
import {setHeroSkin} from '../src/gfx/hero';
import {AmuletView} from '../src/ui/amuletsview';
import {beginTapFrame,dropTaps,hitTap,tapItems,tapPlan} from '../src/ui/taps';
import {setLang,t} from '../src/ui/i18n';
import {hasGlyph,textWidth,wrapText} from '../src/gfx/font';
import {gateOpen} from '../src/game/entities/mech';
import {kilnEndController} from '../src/world/kiln-end-input';
import {kilnEndLinked} from '../src/story/expedition-kiln-end-route';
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
function slot(room=end):Save{const s=newSave();s.room=room;s.saveId='c_roof';s.coins=61;s.abilities=['light','swim','double'];s.bosses=['dark','bronze'];s.visited=['c_roof',WATER_GAUGE_ROOM,kiln,road,...(room===endRoom?[endRoom]:[])];s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,'q:asht_water':2,'hint:heal':1,[RIM_KILN_ROAD_RECEIPT]:1};return s;}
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



function actor(j:Run){const a=j.p.ents.find(e=>e instanceof RimKilnEndTrial);if(!(a instanceof RimKilnEndTrial))throw Error('missing actor '+j.status());return a;}
function control(j:Run){if(j.x()>77.5){j.until(()=>j.x()<=74.5,110,'left');j.until(()=>j.ground(14),90);j.jump(70.5,13);}j.fine(45.5,13);j.s.abilities=['light'];}
function driver(j:Run){return kilnEndController({player:j.p.player,actor:actor(j),step:(m:number)=>{j.input.feed(m);j.p.update();return j.p.def.id===endRoom&&j.p.hp===5;}});}
function enter(j:Run){j.until(()=>j.x()<=14.5,110,'left');j.until(()=>j.ground(29),100);for(const f of [26,23,20,17,14,11])j.jump(14.5,f);j.fine(41.5,11);j.jump(43.5,8);j.fine(44.5,8);j.jump(44.5,6);j.jump(44.5,3);j.tick(2);j.until(()=>j.p.def.id===endRoom,100,'jump');j.until(()=>j.ground(32),100);j.fine(74.5,32);for(const f of [29,26,23,20,17,14])j.jump(74.5,f);j.jump(70.5,13);control(j);}
function leave(j:Run){if(j.ground(8)){j.fine(52.5,8);j.drop(13);}j.until(()=>j.x()>=74.5,250,'right');j.until(()=>j.ground(14),100);j.fine(74.5,14);for(const f of [17,20,23,26,29,32])j.drop(f);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===road,100);j.until(()=>j.ground(3),100);j.drop(6);j.drop(8);j.until(()=>j.x()<=41.5,100,'left');j.until(()=>j.ground(11),100);j.fine(41.5,11);}
test('actual old Road receipt entry, zero reserve Crystal, opposing visible rays individually fail, simultaneous18 opens physical niche and once atomically gives clay; free no kit return',()=>{
 bytes.clear();const j=run(slot(road),0);expect(kilnEndLinked(getRoom(endRoom),getRoom(road))).toBe(true);enter(j);const a=actor(j),c=driver(j);expect(a.cover.active).toBe(true);j.p.light=0;j.tick(22,'light');expect(a.holdTicks).toBe(0);j.fine(41.5,13);j.tick(1,'right');j.tick(4);j.tick(1,'attack');j.tick(12);expect(j.p.light).toBeGreaterThan(0);
 j.fine(43.5,13);j.tick(24,'light');expect(a.rays).toEqual([true,false]);j.fine(47.5,13);j.tick(24,'light');expect(a.rays).toEqual([false,true]);expect(a.cover.active).toBe(true);
 control(j);j.tick(10,'light');expect(a.holdTicks).toBe(10);j.tick(1);expect(a.holdTicks).toBe(0);j.tick(17,'light');expect(a.cover.active).toBe(true);j.tick(1,'light');expect(a.nicheOpen).toBe(true);const n=j.writes.length;expect(c.claim(),JSON.stringify([j.status(),a.nicheOpen])).toBe(true);expect(j.s.flags[RIM_KILN_END_RECEIPT]).toBe(1);expect(j.s.amulets).toEqual([WARM_CLAY_ID]);expect(j.s.equipped).toEqual([]);expect(j.s.coins).toBe(61);expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.amulets).toEqual([WARM_CLAY_ID]);j.tick(2);j.tick(1,'up');expect(j.writes.length).toBe(n+1);j.s.abilities=[];j.s.flags[RIM_KILN_ROAD_RECEIPT]=0;leave(j);expect(gateOpen(j.p,RIM_KILN_END_GATE,[43,0])).toBe(false);expect(j.p.hp).toBe(5);
},85000);
test('actual jump and closed niche physical gate cannot bypass; Star no-owned Light still cold, preview real proof local only',()=>{
 const j=run(slot(),1,true);control(j);const a=actor(j),c=driver(j);j.tick(1,'jump','light');j.until(()=>j.feet()<=10.3,50,'jump','light');expect(a.rays).toEqual([false,false]);j.until(()=>j.ground(10),100);j.jump(45.5,8);j.tick(40,'right');expect(j.x()).toBeLessThan(48);j.fine(45.5,8);j.drop(10);j.drop(13);control(j);
 j.s.abilities=[];setHeroSkin('star');try{j.tick(25,'light');expect(j.p.lighting).toBe(true);expect(a.cover.active).toBe(true);expect(a.holdTicks).toBe(0);}finally{setHeroSkin('courier');}
 j.s.abilities=['light'];expect(c.align()).toBe(true);expect(c.claim()).toBe(true);expect(j.writes).toEqual([]);expect(j.s.amulets).toEqual([]);
},85000);
test('paid owned reload physical cover opens, inherited old ownership requires real proof and no duplicate; raw1 without item does not mint',()=>{
 const paid=slot();paid.flags[RIM_KILN_END_RECEIPT]=1;paid.amulets=[WARM_CLAY_ID];const j=run(paid,0);control(j);expect(actor(j).nicheOpen).toBe(true);expect(paid.equipped).toEqual([]);
 const inherited=slot();inherited.ngPlus=1;inherited.amulets=[WARM_CLAY_ID];const k=run(inherited,2);control(k);expect(actor(k).nicheOpen).toBe(false);const c=driver(k);expect(c.align()).toBe(true);expect(c.claim()).toBe(true);expect(inherited.amulets).toEqual([WARM_CLAY_ID]);expect(inherited.flags[RIM_KILN_END_RECEIPT]).toBe(1);
 const malformed=slot();malformed.flags[RIM_KILN_END_RECEIPT]=1;const m=run(malformed,3);control(m);expect(actor(m).nicheOpen).toBe(false);const d=driver(m);expect(d.align()).toBe(true);d.jump(45.5,10);d.jump(45.5,8);d.fine(51.5,8);m.tick(1,'up');expect(malformed.amulets).toEqual([]);
},85000);
function lightDrain(own:string[],eq:string[]){const s=slot(road);s.amulets=own;s.equipped=eq;const j=run(s);j.p.light=1;let n=0;while(j.p.light>0&&n<1000){j.tick(1,'light');n++;}return {n,radius:j.p.lightRadius()};}
test('actual registered Play light-drain plain/off/forged401, clay556 and Wick834 strongest unchanged; Star passive identical',()=>{
 expect(lightDrain([],[])).toEqual({n:401,radius:150});expect(lightDrain([WARM_CLAY_ID],[])).toEqual({n:401,radius:150});expect(lightDrain([],[WARM_CLAY_ID])).toEqual({n:401,radius:150});expect(lightDrain([WARM_CLAY_ID],[WARM_CLAY_ID])).toEqual({n:556,radius:150});expect(lightDrain(['wick'],['wick'])).toEqual({n:834,radius:190});expect(lightDrain(['wick',WARM_CLAY_ID],['wick',WARM_CLAY_ID])).toEqual({n:834,radius:190});
 const regen=(gear:boolean)=>{const s=slot(road);if(gear){s.amulets=[WARM_CLAY_ID];s.equipped=[WARM_CLAY_ID];}const j=run(s);j.p.light=1;setHeroSkin('star');try{j.tick(100,'light');return j.p.light;}finally{setHeroSkin('courier');}};expect(regen(true)).toBeCloseTo(regen(false),10);expect(regen(true)).toBeGreaterThan(1);
},85000);
test('full 16-row AmuletView exact tap regions and localized labels; legacy 15 row geometry unchanged',()=>{
 const s=slot();s.amulets=amuletCatalog(true).filter(a=>a.id!=='copper_glint').map(a=>a.id);const j=run(s,0);const view=new AmuletView(()=>{});view.sel=0;const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});
 const ctx=sink as CanvasRenderingContext2D;
 for(const lang of ['ru','tg','en'] as const){setLang(lang);dropTaps();view.render(ctx,j.p);beginTapFrame();const rows=tapItems().filter(i=>i.ax===70);expect(rows).toHaveLength(16);for(let i=0;i<16;i++){const y=50+i*11,r=rows[i]!;expect([r.y0,r.y1,r.x0,r.x1]).toEqual([y,y+11,56,232]);for(const x of [70,226,232])for(const dy of [0,5,10]){const hit=hitTap(x,y+dy);expect(hit).toBe(r);expect(tapPlan(hit!,x)).toEqual([...Array.from({length:i},()=> 'down'),'confirm']);}if(i<15)expect(hitTap(226,y+11)).toBe(rows[i+1]);}
 for(const a of amuletCatalog(true).filter(a=>[QUIET_WATER_ID,WARM_CLAY_ID].includes(a.id))){const name=t(a.name),desc=t(a.desc);for(const c of name+desc)expect(hasGlyph(c),lang+' '+c).toBe(true);expect(textWidth(name)).toBeLessThan(150);expect(wrapText(desc,160).length).toBeLessThanOrEqual(3);}
 }
 const tap=hitTap(226,50+15*11+5)!;for(const key of tapPlan(tap,226)){j.input.feed(mask(key));view.update(j.p);j.input.feed(0);view.update(j.p);}expect(view.sel).toBe(15);expect(s.equipped).toEqual([WARM_CLAY_ID]);j.p.autosave();expect(loadSlot(0)?.equipped).toEqual([WARM_CLAY_ID]);
 s.amulets=s.amulets.filter(id=>id!==WARM_CLAY_ID);view.sel=0;dropTaps();view.render(ctx,j.p);beginTapFrame();const old=tapItems().filter(i=>i.ax===70);expect(old).toHaveLength(15);expect(old[0]?.ay).toBe(54);expect(old.every(i=>!i.preciseY)).toBe(true);setLang('ru');
 expect(AMULETS).toHaveLength(14);expect(amuletCatalog(true)).toHaveLength(17);expect(ownedAmuletCount(s,true)).toBe(15);expect(usedSlots([WARM_CLAY_ID],true)).toBe(1);
});
