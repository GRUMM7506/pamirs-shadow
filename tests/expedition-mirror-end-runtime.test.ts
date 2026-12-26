import {buildHeroSprites} from '../src/gfx/hero';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,loadSlot,deserialize,serialize} from '../src/game/save';
import {RIM_MIRROR_ROAD_ROOM as road,RIM_MIRROR_ROAD_RECEIPT} from '../src/world/mirror-road-route';
import {LAKE_CHIME_ROOM as chime} from '../src/world/lake-chime-route';
const end=lens;
import {BIRD_ROOM} from '../src/world/bird-route';
import {LAKE_THREADS_ROOM} from '../src/world/expedition-lake-threads';
import {UPPER_PIER_ROOM} from '../src/world/expedition-upper-pier';
import {FANN_SALT_LIFT_BRAKE} from '../src/world/fann-salt-lift';
import {WATER_GAUGE_WEST} from '../src/world/expedition-water-gauge';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';

import {RimMirrorEndTrial} from '../src/game/entities/rim-mirror-end-trial';
import {RIM_MIRROR_END_ROOM as lens,RIM_MIRROR_END_RECEIPT,RIM_MIRROR_END_GATE} from '../src/world/mirror-end-route';
import {runMirrorEndInput} from '../src/world/mirror-end-input';
import {QUIET_WATER_ID,AMULETS,amuletCatalog,usedSlots,ownedAmuletCount} from '../src/game/amulets';
import {ngPlusSave} from '../src/game/save';
import {AmuletView} from '../src/ui/amuletsview';
import {gateOpen} from '../src/game/entities/mech';

import {mirrorEndLinked} from '../src/story/expedition-mirror-end-route';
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
function slot(room=end):Save{const s=newSave();s.room=room;s.saveId=chime;s.coins=44;s.abilities=['swim','double'];s.bosses=['dark','nahang'];s.visited=[UPPER_PIER_ROOM,LAKE_THREADS_ROOM,BIRD_ROOM,chime,road,...(room===lens?[lens]:[])];s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,[WATER_GAUGE_WEST]:1,'design:net':1,'boss:dark':1,[RIM_MIRROR_ROAD_RECEIPT]:1};return s;}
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


function actor(j:Run){const a=j.p.ents.find(e=>e instanceof RimMirrorEndTrial);if(!(a instanceof RimMirrorEndTrial))throw Error('missing actor '+j.status());return a;}
function control(j:Run){if(j.x()>102.5){j.until(()=>j.x()<=104.5,100,'left');j.until(()=>j.ground(14),90);j.jump(100.5,13);}j.fine(67.5,13);}
function fromRoad(j:Run){j.fine(19.5,25);j.until(()=>j.x()<=14.5,110,'left');j.until(()=>j.ground(26),90);for(const f of [23,21,18,15])j.jump(14.5,f);j.fine(44.5,15);for(const f of [12,9,6,3])j.jump(44.5,f);j.tick(2);j.until(()=>j.p.def.id===lens,100,'jump');j.until(()=>j.ground(32),100);j.fine(104.5,32);for(const f of [29,26,23,20,17,14])j.jump(104.5,f);j.jump(100.5,13);control(j);}
function leave(j:Run){j.until(()=>j.x()>=104.5,330,'right');j.until(()=>j.ground(14),90);j.fine(104.5,14);for(const f of [17,20,23,26,29,32])j.drop(f);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===road,100);j.until(()=>j.ground(3),90);for(const f of [6,9,12,15])j.drop(f);j.fine(44.5,15);}
function driver(j:Run){const a=actor(j);return {player:j.p.player,actor:a,step:(m:number)=>{j.input.feed(m);j.p.update();return j.p.hp===5&&j.p.def.id===lens;}};}
test('actual Road receipt entry, native whole-body U-turn, fresh supported claim atomically persists one charm, free no kit return',()=>{
 bytes.clear();const j=run(slot(road),0);expect(mirrorEndLinked(getRoom(lens),getRoom(road))).toBe(true);fromRoad(j);const a=actor(j),n=j.writes.length;expect(runMirrorEndInput(driver(j)),JSON.stringify([j.status(),a.phase])).toBe(true);expect(a.doubleWitness).toBe(true);expect(j.s.flags[RIM_MIRROR_END_RECEIPT]).toBe(1);expect(j.s.amulets).toEqual([QUIET_WATER_ID]);expect(j.s.equipped).toEqual([]);expect(j.s.coins).toBe(44);expect(j.writes.length).toBe(n+1);expect(loadSlot(0)?.amulets).toEqual([QUIET_WATER_ID]);j.tick(2);j.tick(1,'up');expect(j.writes.length).toBe(n+1);j.s.abilities=[];j.s.flags[RIM_MIRROR_ROAD_RECEIPT]=0;j.until(()=>j.x()>=72.5,100,'right');j.until(()=>j.ground(13),100);leave(j);expect(gateOpen(j.p,RIM_MIRROR_END_GATE,[43,0])).toBe(false);expect(j.p.hp).toBe(5);
},85000);
test('real early Double misses and no payout, genuine preview proof no durable, old-owned NG+ cannot duplicate',()=>{
 const j=run(slot(),2,true);control(j);expect(runMirrorEndInput(driver(j),'early')).toBe(true);expect(actor(j).earned).toBe(false);j.until(()=>j.x()>=61.4,100,'right');j.tick(2);j.until(()=>j.x()>=64.5,100,'right','jump');j.until(()=>j.ground(13),100);control(j);expect(runMirrorEndInput(driver(j))).toBe(true);expect(j.writes).toEqual([]);expect(j.s.amulets).toEqual([]);
 const inherited=slot();inherited.ngPlus=1;inherited.amulets=[QUIET_WATER_ID];const k=run(inherited,1);control(k);expect(runMirrorEndInput(driver(k))).toBe(true);expect(k.s.amulets).toEqual([QUIET_WATER_ID]);expect(k.s.equipped).toEqual([]);expect(k.s.flags[RIM_MIRROR_END_RECEIPT]).toBe(1);
},85000);
test('mode-aware recognized catalog, true slot cost, and legacy shops/NG+ ownership unchanged',()=>{
 expect(AMULETS).toHaveLength(14);expect(amuletCatalog(true)).toHaveLength(16);expect(usedSlots([QUIET_WATER_ID],true)).toBe(1);expect(usedSlots([QUIET_WATER_ID])).toBe(0);const s=slot();s.amulets=[...AMULETS.map(a=>a.id),QUIET_WATER_ID,'unknown'];expect(ownedAmuletCount(s,true)).toBe(15);expect(ownedAmuletCount(s)).toBe(14);s.equipped=[QUIET_WATER_ID];expect(ngPlusSave(s).amulets).toContain(QUIET_WATER_ID);expect(ngPlusSave(s).equipped).toEqual([]);
});
function drown(owned:boolean,equipped:boolean){
 const s=slot(road);if(owned)s.amulets=[QUIET_WATER_ID];if(equipped)s.equipped=[QUIET_WATER_ID];const j=run(s);j.fine(19.5,25);expect(j.p.quietWaterAir).toBe(owned&&equipped);let count=0,drowned=false;const event=j.p.event.bind(j.p);vi.spyOn(j.p,'event').mockImplementation((e,x,y,dir)=>{if(e==='drown')drowned=true;event(e,x,y,dir);});
 const tick=(...keys:Action[])=>{j.tick(1,...keys);if(j.p.player.inWater&&j.p.map.at(j.p.player.cx,j.p.player.y+2)===T.WATER)count++;};
 while(j.x()<=22)tick('right');while(j.p.player.cy/TILE<=27)tick('down');while(j.x()<33.9)tick('right','down');
 for(let i=0;i<1000&&!drowned;i++)tick('down');expect(drowned).toBe(true);return count;
}
test('actual live same-input submerged endurance: 600 plain/owned-off/forged and 800 equipped, true ownership in registered old road',()=>{
 expect(drown(false,false)).toBe(600);expect(drown(true,false)).toBe(600);expect(drown(false,true)).toBe(600);const s=drown(true,true);expect(s).toBe(800);
},85000);
test('actual AmuletView equip under budget, over-budget gate, ordinary persistence retains true item',()=>{
 const s=slot();s.amulets=[QUIET_WATER_ID,'wick'];s.equipped=['wick'];s.slotsMax=2;
 const j=run(s,1);const view=new AmuletView(()=>{});view.sel=1;j.input.feed(mask('confirm'));view.update(j.p);expect(s.equipped).toEqual(['wick']);j.input.feed(0);view.update(j.p);view.sel=0;j.input.feed(mask('confirm'));view.update(j.p);expect(s.equipped).toEqual([]);j.input.feed(0);view.update(j.p);view.sel=1;j.input.feed(mask('confirm'));view.update(j.p);expect(s.equipped).toEqual([QUIET_WATER_ID]);j.p.autosave();expect(loadSlot(1)?.equipped).toEqual([QUIET_WATER_ID]);expect(j.p.quietWaterAir).toBe(true);
});
