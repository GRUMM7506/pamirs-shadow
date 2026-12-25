import {afterEach,expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {PamirCopperTrial} from '../src/game/entities/pamir-copper-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize,writeSlot,loadSlot,ngPlusSave} from '../src/game/save';
import {PAMIR_COPPER_ROOM as copper,PAMIR_COPPER_ENTRY_GATE,PAMIR_COPPER_EXIT_GATE,pamirCopperWind} from '../src/world/copper-route';
import {OBSERVATORY_SHUTTER_ROOM as shutter} from '../src/world/observatory-shutter-route';
import {RETURN_VANE_ROOM as vane} from '../src/world/expedition-return-vane';
import {OBSERVATORY} from '../src/world/observatory';
import {COPPER_DISCOVERY,copperAllows,copperDiscovered,copperTrialAllows,copperLinked,copperCheckpoint} from '../src/story/expedition-copper-route';
import {runCopperInput} from '../src/world/copper-input';
import {getRoom} from '../src/world/world';
import {known} from '../src/ui/worldmap';
import {buildHeroSprites,setHeroSkin} from '../src/gfx/hero';
import {hasGlyph} from '../src/gfx/font';
import {COPPER_WORDS} from '../src/story/expedition-copper';
import {mask} from './helpers';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});
buildHeroSprites();
const bytes=new Map<string,string>();
vi.stubGlobal('localStorage',{getItem:(k:string)=>bytes.get(k)??null,setItem:(k:string,v:string)=>bytes.set(k,v),removeItem:(k:string)=>bytes.delete(k)});
type Save=ReturnType<typeof newSave>;


afterEach(()=>setHeroSkin('courier'));
function slot(room=shutter,receipt?:unknown):Save{
 const s=newSave();s.room=room;s.saveId='p_watch';s.visited=['p_star','p_star_eaves',shutter];if(room!==shutter)s.visited.push(copper);if(room===vane)s.visited.push(vane);
 s.abilities=['hook'];s.bosses=['dark','leopard'];s.coins=71;s.collected=['old'];s.frescoes=['ruins_hall_a'];s.flags={p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1,[OBSERVATORY.quest]:1,[OBSERVATORY.shutter]:1};
 if(receipt!==undefined)s.flags[COPPER_DISCOVERY]=receipt as number;return s;
}
function run(s=slot(),lang:'ru'|'tg'|'en'='en',slotId=-1,preview=false){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,slotId,preview),writes:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{}});
  const save=p.autosave.bind(p);vi.spyOn(p,'autosave').mockImplementation(()=>{writes.push(deserialize(serialize(s)));save();});
  p.enter();
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>JSON.stringify([p.def.id,x(),feet(),p.player.onGround,p.player.state,p.hp,p.player.inWater,p.player.swimming,p.player.air,p.player.cy/TILE,p.save.room,p.save.saveId]);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const until=(ok:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!ok();i++)tick(1,...keys);
    expect(ok(),status()).toBe(true);
  };
  const stand=(room:string,f:number)=>{
    until(()=>p.player.onGround&&feet()===f,90);
    expect([p.def.id,p.hp,p.player.inWater,p.map.solidRect(p.player.x,p.player.y,p.player.body.w,p.player.body.h)],status())
      .toEqual([room,5,false,false]);
  };
  const walk=(target:number,tol=.2)=>{
    const start=p.def.id;
    for(let i=0;i<55;i++){
      const d=target-x();if(Math.abs(d)<=tol&&Math.abs(p.player.body.vx)<.72)return;
      if(Math.abs(d)<=tol){tick(8);continue;}
      const prev=status();tick(Math.max(1,Math.min(70,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(9);
      if(p.def.id!==start)throw Error('walk room changed '+target+' '+prev+' => '+status()+' deaths='+p.save.deaths);
    }
    throw Error('walk '+target+' '+status());
  };
  const down=(room:string,f:number)=>{tick(2,'down','jump');tick(25);stand(room,f);};
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  const climb=(target:number,f:number,doubleAt=0)=>{
    tick(2);const close=()=>Math.abs(x()-target)<.21;
    for(let i=0;i<95;i++){
      if(i>0&&p.player.onGround&&feet()===f&&close()){tick(5);return;}
      const keys:Action[]=close()?[]:[x()<target?'right':'left'];
      if(doubleAt?i<doubleAt-1||(i>=doubleAt&&i<doubleAt+19):i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(x())],status()).toEqual([f,Math.round(target)]);
  };
  return {p,s,input,writes,x,feet,status,tick,until,stand,walk,down,up,climb};
}
type Run=ReturnType<typeof run>;
function gate(j:Run,x:number,y:number):Gate{
  const e=j.p.ents.find(a=>a instanceof Gate&&a.x===x*TILE&&a.y===y*TILE);
  if(!(e instanceof Gate))throw Error('missing gate '+x+'/'+y+' '+j.status());
  return e;
}
function fine(j:Run,target:number,f:number){
  for(let i=0;i<350;i++){
    if(Math.abs(j.x()-target)<.125&&j.p.player.onGround&&j.feet()===f){j.tick(4);return;}
    j.tick(1,...(Math.abs(j.x()-target)<.125?[]:[j.x()<target?'right' as const:'left' as const]));
  }
  throw Error('fine '+target+'/'+f+' '+j.status());
}











function actor(j:Run):PamirCopperTrial{const a=j.p.ents.find(e=>e instanceof PamirCopperTrial);if(!(a instanceof PamirCopperTrial))throw Error('missing copper '+j.status());return a;}
function shutterEntrance(j:Run){j.stand(shutter,28);expect(j.p.wind()).toBe(0);fine(j,10.5,28);expect(j.p.wind()).toBeLessThan(0);fine(j,14.5,28);j.down(shutter,31);expect(j.p.wind()).toBe(0);j.tick(2);j.until(()=>j.p.def.id===copper,75,'down','jump');j.tick(15);j.stand(copper,3);}
function lower(j:Run,fromRoof=false){if(fromRoof){fine(j,14.5,3);for(const f of [6,8,11])j.down(copper,f);}fine(j,14.5,11);for(const f of [14,17,20,23,26,28])j.down(copper,f);fine(j,24.5,28);}
function realInput(j:Run){const p=j.p,a=actor(j);return runCopperInput({player:p.player,actor:a,step:m=>{j.input.feed(m);p.update();return p.hp===5&&p.def.id===copper;},time:()=>p.time,aim:()=>p.player.aimAnchor(p)});}
function atPhase(j:Run,t:number){j.until(()=>{const a=(j.p.time*.02)%(Math.PI*2);return a>=t*.02&&a<t*.02+.025;},340);}
function stepHook(j:Run,t:number,withArm=true){
 const p=j.p,a=actor(j);if(withArm){j.up();expect(a.phase).toBe('ready');}
 // Actual settle at launch position while precise signed wind phase varies.
 for(let i=0;i<220;i++){if(Math.abs(j.x()-26.125)<.13&&Math.abs(p.player.body.vx)<.4){j.tick(3);break;}j.tick(1,...(Math.abs(j.x()-26.125)<.13?[]:[j.x()<26.125?'right' as const:'left' as const]));}
 expect(Math.abs(j.x()-26.125)).toBeLessThan(.22);atPhase(j,t);j.tick(1,'right','jump');
 j.until(()=>p.player.aimAnchor(p)!==null&&!p.player.onGround,65,'right','jump');
 const sample=pamirCopperWind(p.player.cx,p.player.cy,p.time+1);j.tick(1,'right','dash');expect(p.player.state).toBe('hook');j.until(()=>p.player.state==='normal',70,'right');j.until(()=>p.player.onGround&&p.player.body.vy>=0,100,'right');
 console.info('actual phase',t,sample,a.phase,j.status());return sample;
}
function recoverWest(j:Run){
 const p=j.p,t=p.roomTime;if(j.feet()===29){j.until(()=>j.x()<=38.5,150,'left');j.stand(copper,32);}
 if(j.feet()===32){fine(j,27.5,32);j.climb(27.5,30);}
 for(let i=0;i<100;i++){if(j.x()>=27.5&&j.x()<=27.75&&Math.abs(p.player.body.vx)<.12)break;j.tick(1,...(j.x()<27.5?['right' as const]:j.x()>27.75?['left' as const]:[]));}
 expect(j.x()).toBeGreaterThanOrEqual(27.5);j.tick(2);
 for(let i=0;i<45&&j.feet()>27.95;i++){j.tick(1,'jump',...(j.x()<27.5?['right' as const]:j.x()>27.75?['left' as const]:[]));}
 expect(j.feet(),j.status()).toBeLessThanOrEqual(27.95);
 j.until(()=>j.x()<=26.5,70,'left','jump');j.stand(copper,28);fine(j,24.5,28);
 console.info('actual recovery',p.roomTime-t,j.status());expect(p.roomTime-t).toBeLessThan(240);
}
function bypassFar(j:Run){
 fine(j,26.5,28);j.until(()=>j.x()>=32.5,150,'right');j.stand(copper,32);
 fine(j,41.5,32);j.climb(41.5,29);fine(j,41.5,29);j.tick(2);j.until(()=>j.feet()<=26.95,45,'jump');j.until(()=>j.x()>=42.5,70,'right','jump');j.stand(copper,27);fine(j,47.5,27);
}
function returnFromRead(j:Run){j.until(()=>j.x()<=38.5,180,'left');j.stand(copper,32);recoverWest(j);}
function toVane(j:Run){fine(j,14.5,28);j.down(copper,31);j.tick(2);j.until(()=>j.p.def.id===vane,75,'down','jump');j.tick(10);j.stand(vane,3);for(const f of [6,8,11])j.down(vane,f);fine(j,49.5,11);}
function fromVane(j:Run){fine(j,44.5,11);for(const f of [8,6,3])j.climb(44.5,f);j.tick(2);j.until(()=>j.p.def.id===copper,75,'jump');j.tick(15);j.stand(copper,31);}
function toShutter(j:Run){fine(j,14.5,31);for(const f of [28,26,23,20,17,14,11,8,6,3])j.climb(14.5,f);j.tick(2);j.until(()=>j.p.def.id===shutter,75,'jump');j.tick(20);if(j.feet()===31)j.climb(14.5,28);j.stand(shutter,28);}
test('actual lawful old Shutter→native reverse gust Hook→fresh read durable exact receipt→Vane→Copper→Shutter HP5 and old progress intact',()=>{
 const s=slot(),j=run(s,'en',0),p=j.p;writeSlot(0,s);expect(known(p,getRoom(copper)!)).toBeNull();shutterEntrance(j);expect(known(p,getRoom(copper)!)).toBe('visited');lower(j,true);
 const a=actor(j),before=j.writes.length,flags={...s.flags};expect(realInput(j),j.status()).toBe(true);
 expect([a.earned,a.launchWitness,a.hookWitness,a.popWitness,a.landingWitness]).toEqual([true,true,true,true,true]);expect(a.hookWind).toBeGreaterThan(.18);
 expect([copperDiscovered(s),loadSlot(0)?.flags[COPPER_DISCOVERY],j.writes.length-before]).toEqual([true,1,1]);expect([s.saveId,s.coins,s.collected,s.frescoes]).toEqual(['p_watch',71,['old'],['ruins_hall_a']]);expect(s.flags).toMatchObject(flags);
 j.tick(60,'up');expect(j.writes.length-before).toBe(1);returnFromRead(j);toVane(j);fromVane(j);expect(actor(j).earned).toBe(false);toShutter(j);expect(p.hp).toBe(5);expect(s.flags).toMatchObject(flags);
},85000);
test('actual late reversal native Hook falls to safety, adverse genuine Hook denied, direct high bypass denied, real reattempt succeeds in preview without save',()=>{
 const s=slot(copper,'1'),j=run(s,'en',-1,true),a=actor(j);j.stand(copper,11);lower(j);
 expect(stepHook(j,120)).toBeGreaterThan(0);expect([29,32]).toContain(j.feet());expect(a.phase).toBe('miss');recoverWest(j);
 expect(stepHook(j,180)).toBeLessThan(0);expect([29,32]).toContain(j.feet());expect(a.earned).toBe(false);recoverWest(j);
 bypassFar(j);j.up();expect(a.earned).toBe(false);expect(copperDiscovered(s)).toBe(false);returnFromRead(j);
 expect(realInput(j),j.status()).toBe(true);expect(a.earned).toBe(true);expect(s.flags[COPPER_DISCOVERY]).toBe('1');expect(j.writes.length).toBe(0);
},85000);
test('old Shutter gate ignores unowned Hook (real kit not required), local Star without owned Hook cannot earn; native safe reciprocal',()=>{
 const j=run(slot());j.s.abilities=[];expect(gateOpen(j.p,PAMIR_COPPER_ENTRY_GATE,[13,33])).toBe(true);setHeroSkin('star');expect(j.p.perk('starjump')).toBe(true);
 shutterEntrance(j);lower(j,true);j.tick(1,'up');expect(actor(j).phase).toBe('idle');expect(copperDiscovered(j.s)).toBe(false);
 fine(j,14.5,28);j.down(copper,31);expect(gateOpen(j.p,PAMIR_COPPER_EXIT_GATE,[13,33])).toBe(false);
 j.s.flags[COPPER_DISCOVERY]=1;j.tick(45);j.tick(2);j.until(()=>j.p.def.id===vane,75,'down','jump');j.tick(15);j.stand(vane,3);for(const f of [6,8,11])j.down(vane,f);fine(j,49.5,11);
 fromVane(j);toShutter(j);expect(j.p.hp).toBe(5);expect(j.s.abilities).toEqual([]);
},85000);
test('strict actual roots and raw gate proof, old lawful Vane independent of Leopard/shutter keys',()=>{
 const n={copper:getRoom(copper)!,shutter:getRoom(shutter)!,vane:getRoom(vane)!};
 expect(copperLinked(n.copper,n.shutter,'shutter')).toBe(true);expect(copperLinked(n.copper,n.vane,'vane')).toBe(true);
 const s=slot(copper,1);expect(copperCheckpoint(s,n)).toBe(copper);
 for(const raw of [true,'1',NaN,Infinity,-1,0]){const bad=slot(copper);bad.flags[OBSERVATORY.shutter]=raw as number;expect(copperAllows('shutter',bad)).toBe(false);expect(copperCheckpoint(bad,n)).not.toBe(copper);}
 for(const raw of [true,'1',2,-1,Infinity,null]){const bad=slot(copper,raw);expect(copperAllows('vane',bad)).toBe(false);}
 for(const raw of ['1',Infinity,-1,0]){const bad=slot(copper);bad.bosses=['dark'];bad.flags['boss:leopard']=raw as number;expect(copperAllows('shutter',bad)).toBe(false);}
 for(const kit of ['hook',null,undefined,{includes:()=>true}]){const bad=slot(copper);bad.abilities=kit as unknown as Save['abilities'];expect(copperTrialAllows(bad)).toBe(false);expect(copperAllows('shutter',bad)).toBe(true);expect(copperCheckpoint(bad,n)).not.toBe(copper);}
 const independent=slot(copper,1);independent.visited=[vane,copper];delete independent.flags.p_observatory_shutter;independent.bosses=['dark'];expect(copperCheckpoint(independent,n)).toBe(copper);expect(copperAllows('vane',independent)).toBe(true);
 independent.visited=[copper];expect(copperCheckpoint(independent,n)).not.toBe(copper);expect(copperDiscovered(ngPlusSave(s))).toBe(false);
});
test('actual horizontal hatch strict close below overlap and true AABB waits, reopens',()=>{
 const s=slot(copper,1),j=run(s),p=j.p;j.stand(copper,11);fine(j,14.5,11);for(const f of [8,6,3])j.climb(14.5,f);
 const g=gate(j,13,0);s.flags[OBSERVATORY.shutter]=0;j.tick(4);expect(g.solid.active).toBe(true);j.tick(35,'jump');j.stand(copper,3);
 s.flags[OBSERVATORY.shutter]=1;j.tick(45);expect(g.solid.active).toBe(false);j.until(()=>p.player.y<TILE&&p.player.bottom>0,35,'jump');s.flags[OBSERVATORY.shutter]='1' as unknown as number;j.tick(1,'jump');expect(g.solid.active).toBe(false);expect(p.def.id).toBe(copper);
 j.stand(copper,3);j.tick(4);expect(g.solid.active).toBe(true);s.flags[OBSERVATORY.shutter]=1;j.tick(45);expect(g.solid.active).toBe(false);
});
test('all localized frame text uses actual bitmap glyphs',()=>{for(const lang of ['ru','tg','en'] as const)for(const s of Object.values(COPPER_WORDS[lang]))for(const c of s)expect(hasGlyph(c),c).toBe(true);});
test('actual no-kit old Shutter and Copper five cold attempts; wait for physical opening before fresh roof jump',()=>{
 const j=run(slot()),p=j.p,q=p.player;
 j.stand(shutter,28);fine(j,14.5,28);j.down(shutter,31);
 // Diagnostic isolation after a lawful old Continue; all transitions use input.
 j.s.bosses=['dark'];j.s.flags['boss:leopard']=1;
 const faults=[['boss:leopard',0],['boss:leopard','1'],[OBSERVATORY.shutter,0],[OBSERVATORY.shutter,'1'],[OBSERVATORY.shutter,true]] as const;
 for(const [flag,bad] of faults){
  j.s.flags[flag]=bad as unknown as number;j.tick(10);const old=gate(j,13,33);expect(old.solid.active).toBe(true);
  j.down(shutter,33);j.tick(8);expect(p.def.id).toBe(shutter);j.climb(14.5,31);
  j.s.flags[flag]=1;j.tick(12);
 }
 j.s.abilities=[];j.until(()=>!gate(j,13,33).solid.active,45);j.tick(2);
 j.until(()=>p.def.id===copper,75,'down','jump');j.tick(14);j.stand(copper,3);fine(j,14.5,3);
 const roof=gate(j,13,0);
 for(const [flag,bad] of faults){
  j.s.flags[flag]=bad as unknown as number;j.tick(10);expect(roof.solid.active).toBe(true);
  j.tick(22,'jump');j.stand(copper,3);j.tick(8);j.s.flags[flag]=1;j.tick(12);
 }
 // Authorization alone is not instant disappearance of the physical hatch.
 j.tick(3);expect(gateOpen(p,PAMIR_COPPER_ENTRY_GATE,[13,0])).toBe(true);expect(roof.solid.active).toBe(true);
 let blocked=false;const events=vi.spyOn(p,'event');
 for(let i=0;i<120;i++){j.tick(1,'jump');if(i<8){console.info('premature reopened jump',i,j.status(),q.body.vy,roof.solid.active);if(roof.solid.active&&q.body.vy===0)blocked=true;}}
 expect(blocked).toBe(true);expect(p.def.id).toBe(copper);expect(roof.solid.active).toBe(false);expect(events.mock.calls.filter(e=>e[0]==='jump')).toHaveLength(1);
 j.tick(2);j.until(()=>p.def.id===shutter,75,'jump');j.tick(20);expect(p.hp).toBe(5);expect(j.s.abilities).toEqual([]);
 console.info('fresh physical reopened jump succeeds',j.status());
},85000);
