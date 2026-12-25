import {afterEach,expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {FannGlassTrial} from '../src/game/entities/fann-glass-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize,writeSlot,loadSlot,slotSnapshot,ngPlusSave} from '../src/game/save';
import {FANN_GLASS_ROOM as glass,FANN_GLASS_ENTRY_GATE} from '../src/world/glass-route';
import {POOL_ROOM as pool} from '../src/world/expedition-underground-pool';
import {GLOW_ROOM as glow} from '../src/world/expedition-glow';
import {GLASS_DISCOVERY,glassAllows,glassDiscovered,glassLinked,glassCheckpoint} from '../src/story/expedition-glass-route';
import {runGlassInput} from '../src/world/glass-input';
import {T} from '../src/engine/tilemap';
import {getRoom} from '../src/world/world';
import {known} from '../src/ui/worldmap';
import {buildHeroSprites,setHeroSkin} from '../src/gfx/hero';
import {hasGlyph} from '../src/gfx/font';
import {GLASS_WORDS} from '../src/story/expedition-glass';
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
function slot(room=pool,receipt?:unknown):Save{
 const s=newSave();s.room=room;s.saveId='r_sogd_names';s.visited=['r_sogd_names','k_crystal','k_drip',pool];if(room!==pool)s.visited.push(glass);if(room===glow)s.visited.push(glow);
 s.abilities=['swim','double'];s.coins=71;s.collected=['old'];s.frescoes=['ruins_hall_a'];s.flags={'sogd_public:open':1,'map:caves':1};
 if(receipt!==undefined)s.flags[GLASS_DISCOVERY]=receipt as number;return s;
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











function actor(j:Run):FannGlassTrial{const a=j.p.ents.find(e=>e instanceof FannGlassTrial);if(!(a instanceof FannGlassTrial))throw Error('missing trace '+j.status());return a;}
function oldMouth(j:Run){j.stand(pool,11);fine(j,20.2,11);j.climb(25.5,11);fine(j,44.5,11);j.down(pool,13);j.down(pool,15);}
function enterGlass(j:Run){j.tick(2);j.until(()=>j.p.def.id===glass,75,'down','jump');j.tick(15);j.stand(glass,3);for(const f of [6,8,11])j.down(glass,f);}
function lowerControl(j:Run){fine(j,55.5,11);for(const f of [14,17,20,22])j.down(glass,f);fine(j,28.5,22);for(const f of [25,27,29])j.down(glass,f);fine(j,31.5,29);}
function lowerGlow(j:Run,fromRead=false){
 if(fromRead){j.climb(48.5,22);fine(j,14.5,22);}
 else{fine(j,55.5,11);for(const f of [14,17,20,22])j.down(glass,f);fine(j,14.5,22);}
 for(const f of [25,28,31])j.down(glass,f);j.tick(2);j.until(()=>j.p.def.id===glow,75,'down','jump');j.tick(15);j.stand(glow,3);for(const f of [6,8,11])j.down(glow,f);fine(j,79.5,11);
}
function glowReturn(j:Run){fine(j,74.5,11);for(const f of [8,6,3])j.climb(74.5,f);j.tick(2);j.until(()=>j.p.def.id===glass,75,'jump');j.tick(15);j.stand(glass,31);}
function glassUp(j:Run){fine(j,14.5,31);for(const f of [28,25,22])j.climb(14.5,f);fine(j,55.5,22);for(const f of [20,17,14,11])j.climb(55.5,f);fine(j,44.5,11);for(const f of [8,6,3])j.climb(44.5,f);}
function poolReturn(j:Run){j.tick(2);j.until(()=>j.p.def.id===pool,75,'jump');j.tick(15);j.stand(pool,11);fine(j,25.5,11);j.climb(20.5,11);fine(j,5.5,11);}
function previewCount(j:Run,to:string){
 const a=(j.p as unknown as {adjacent:{cells:{room:{id:string}}[];eligible:(cell:unknown,visited:readonly string[],open:(flag:string)=>boolean,x:number,y:number)=>unknown[]}}).adjacent;
 const cell=a.cells.find(c=>c.room.id===to);return cell?a.eligible(cell,j.s.visited,f=>gateOpen(j.p,f),j.p.player.cx,j.p.player.cy).length:0;
}
function realInput(j:Run){const p=j.p,a=actor(j);return runGlassInput({player:p.player,actor:a,map:p.map,step:m=>{j.input.feed(m);p.update();return p.hp===5&&p.def.id===glass;}});}
function dive(j:Run,low=false,stroke=false){
 const p=j.p,q=p.player,cy=()=>q.cy/TILE,head=()=>p.map.at(q.cx,q.y+2)!==T.WATER,a=actor(j);
 j.until(()=>j.x()>=40.2,160,'right');j.until(()=>cy()>=30.6,100,'down');j.tick(8,'down');
 if(stroke){const e=vi.spyOn(p,'event');j.tick(1,'jump');expect(e.mock.calls.some(c=>c[0]==='jump'||c[0]==='djump')).toBe(false);expect(a.surfaceWitness).toBe(false);e.mockRestore();}
 for(let i=0;i<200;i++){if(Math.abs(j.x()-40.75)<.15&&Math.abs(q.body.vx)<.2)break;j.tick(1,'down',...j.x()<40.6?['right' as const]:j.x()>40.9?['left' as const]:[]);}
 expect(Math.abs(j.x()-40.75)).toBeLessThan(.15);expect(head()).toBe(false);expect(q.air).toBeLessThan(600);
 if(low)j.until(()=>q.air<=60,700,'down');
 let min=q.air;for(let i=0;i<100&&!(q.inWater&&head()&&j.feet()<=29.5625);i++){j.tick(1,'up');min=Math.min(min,q.air);}
 expect(q.inWater&&head()&&j.feet()<=29.5625,j.status()).toBe(true);j.tick(1,'right');expect([q.inWater,head()]).toEqual([true,true]);
 if(low){expect(min).toBeGreaterThan(0);console.info('actual air nadir',min,j.status());}
 j.tick(1,'right','jump');
}
function clearLip(j:Run){j.until(()=>j.x()>=42.3125,50,'right','jump');j.tick(1,'right');expect(j.p.player.x).toBeGreaterThanOrEqual(42*TILE);expect(j.p.player.inWater).toBe(false);}
function dryRead(j:Run){j.until(()=>j.p.player.onGround&&j.feet()===25,90,'right','jump');fine(j,48.5,25);j.stand(glass,25);}
function recover(j:Run){
 const p=j.p,q=p.player,t=p.roomTime;j.until(()=>q.inWater,100);j.until(()=>j.x()<=34.5,160,'left','up');j.until(()=>q.inWater&&p.map.at(q.cx,q.y+2)!==T.WATER,100,'up');
 j.tick(1,'left','jump');j.until(()=>j.x()<=32.5,80,'left','jump');j.stand(glass,29);fine(j,31.5,29);
 console.info('actual wet retry',p.roomTime-t,j.status());expect(p.roomTime-t).toBeLessThan(240);
}
test('actual old Pool→real submerged surface jump and delayed owned Double→Glow→Glass→Pool, exact immediate raw receipt independent wing tracing',()=>{
 const s=slot(),j=run(s,'en',0),p=j.p;writeSlot(0,s);
 expect(known(p,getRoom(glass)!)).toBeNull();expect(previewCount(j,glass)).toBe(0);oldMouth(j);enterGlass(j);
 expect(known(p,getRoom(glass)!)).toBe('visited');expect(glassDiscovered(s)).toBe(false);expect(previewCount(j,pool)).toBeGreaterThan(0);expect(previewCount(j,glow)).toBe(0);
 lowerControl(j);const a=actor(j),before=j.writes.length,priorFlags={...s.flags};
 expect(realInput(j),j.status()).toBe(true);expect([a.earned,a.submergedWitness,a.surfaceWitness,a.clearanceWitness,a.doubleWitness]).toEqual([true,true,true,true,true]);
 expect([glassDiscovered(s),loadSlot(0)?.flags[GLASS_DISCOVERY],j.writes.length-before]).toEqual([true,1,1]);expect(slotSnapshot(0)).toBeTruthy();
 expect([s.saveId,s.coins,s.collected,s.frescoes]).toEqual(['r_sogd_names',71,['old'],['ruins_hall_a']]);expect(s.flags).toMatchObject(priorFlags);j.tick(65,'up');expect(j.writes.length-before).toBe(1);
 lowerGlow(j,true);expect(previewCount(j,glass)).toBeGreaterThan(0);expect(s.frescoes).toEqual(['ruins_hall_a']);glowReturn(j);expect(actor(j).earned).toBe(false);glassUp(j);poolReturn(j);expect(s.coins).toBe(71);expect(s.collected).toEqual(['old']);
},85000);
test('actual underwater stroke is not a surface event, early and late Double fail physically, safe retained retry and low-air recovery',()=>{
 const s=slot(glass,'1'),j=run(s,'en',2),p=j.p,a=actor(j);writeSlot(2,s);j.stand(glass,11);lowerControl(j);
 dive(j,false,true);expect(a.surfaceWitness).toBe(true);j.until(()=>!p.player.inWater&&j.x()>=41,50,'right','jump');j.tick(1,'right');expect(p.player.x).toBeLessThan(42*TILE);
 j.tick(1,'right','jump');expect(a.doubleWitness).toBe(false);expect(a.phase).toBe('miss');j.tick(17,'right','jump');recover(j);
 dive(j);clearLip(j);j.until(()=>j.feet()>=28.75,40,'right');j.tick(1,'right','jump');j.tick(24,'right','jump');expect(j.feet()).not.toBe(25);recover(j);
 dive(j,true);expect(a.surfaceWitness).toBe(true);clearLip(j);expect(a.clearanceWitness).toBe(true);j.tick(1,'right','jump');expect(a.doubleWitness).toBe(true);dryRead(j);expect(a.phase).toBe('landed');expect(s.flags[GLASS_DISCOVERY]).toBe('1');
 const before=j.writes.length;j.up();expect([a.earned,s.flags[GLASS_DISCOVERY],loadSlot(2)?.flags[GLASS_DISCOVERY],j.writes.length-before]).toEqual([true,1,1,1]);
 expect(p.player.air).toBe(600);expect(p.hp).toBe(5);
},85000);
test('actual direct shelf via dry bypass, preview real proof no receipt, Star fallback without owned Double cannot enter or earn',()=>{
 const j=run(slot(glass),'en',-1,true);j.stand(glass,11);fine(j,55.5,11);for(const f of [14,17,20,22])j.down(glass,f);
 fine(j,48.5,22);j.down(glass,25);fine(j,48.5,25);j.up();expect(actor(j).earned).toBe(false);expect(glassDiscovered(j.s)).toBe(false);
 const k=run(slot(glass),'en',-1,true);k.stand(glass,11);lowerControl(k);expect(realInput(k)).toBe(true);expect(actor(k).earned).toBe(true);expect(glassDiscovered(k.s)).toBe(false);expect(k.writes.length).toBe(0);
 setHeroSkin('star');const cold=slot(pool);cold.abilities=['swim'];const c=run(cold);oldMouth(c);expect(c.p.perk('starjump')).toBe(true);expect(gateOpen(c.p,FANN_GLASS_ENTRY_GATE,[43,16])).toBe(false);
 c.tick(25,'down','jump');c.stand(pool,16);expect(c.p.def.id).toBe(pool);
});
test('strict owned pair, raw numeric receipt, independent real Grotto archive no abilities',()=>{
 const g=getRoom(glass)!,po=getRoom(pool)!,gl=getRoom(glow)!,n={glass:g,pool:po,glow:gl};
 expect(glassLinked(g,po,'pool')).toBe(true);expect(glassLinked(g,gl,'glow')).toBe(true);
 const valid=slot(glass,1);expect(glassCheckpoint(valid,n)).toBe(glass);
 const other=slot(glass,1);other.abilities=[];other.visited=[glow,glass];expect(glassCheckpoint(other,n)).toBe(glass);
 for(const kit of [['swim'],['double'],[]] as Save['abilities'][]){const bad=slot(glass);bad.abilities=kit;expect(glassAllows('pool',bad)).toBe(false);expect(glassCheckpoint(bad,n)).toBe(pool);}
 for(const raw of [true,'1',2,-1,Infinity,null]){const bad=slot(glass,raw);bad.abilities=[];bad.visited=[glow,glass];expect(glassAllows('glow',bad)).toBe(false);expect(glassCheckpoint(bad,n)).toBe(glow);}
 other.visited=[glass];expect(glassCheckpoint(other,n)).not.toBe(glass);expect(glassDiscovered(ngPlusSave(valid))).toBe(false);
});
test('actual physical cold and true overlap AABB at new roof, then clear/reopen',()=>{
 const s=slot(glass,1),j=run(s),p=j.p;j.stand(glass,11);fine(j,44.5,11);for(const f of [8,6,3])j.climb(44.5,f);
 const roofGate=gate(j,43,0);s.abilities=['swim'];j.tick(4);expect(roofGate.solid.active).toBe(true);j.tick(35,'jump');j.stand(glass,3);
 s.abilities=['swim','double'];j.tick(45);expect(roofGate.solid.active).toBe(false);
 j.until(()=>p.player.y<TILE&&p.player.bottom>0,35,'jump');s.abilities=['double'];j.tick(1,'jump');expect(roofGate.solid.active).toBe(false);expect(p.def.id).toBe(glass);
 j.stand(glass,3);j.tick(4);expect(roofGate.solid.active).toBe(true);s.abilities=['double','swim'];j.tick(45);expect(roofGate.solid.active).toBe(false);
});
test('real independent Grotto archive without skills uses dry bypass and receipt-only return; Pool gate remains cold',()=>{
 const s=slot(glass,1);s.abilities=[];s.visited=[glow,glass];const j=run(s),p=j.p;j.stand(glass,11);
 expect(gateOpen(p,FANN_GLASS_ENTRY_GATE,[43,0])).toBe(false);fine(j,44.5,11);for(const f of [8,6,3])j.climb(44.5,f);j.tick(35,'jump');j.stand(glass,3);
 j.tick(10);fine(j,44.5,3);for(const f of [6,8,11])j.down(glass,f);lowerGlow(j);glowReturn(j);expect(p.hp).toBe(5);expect(p.player.air).toBe(600);expect(s.abilities).toEqual([]);expect(s.frescoes).toEqual(['ruins_hall_a']);
});
test('all localized new tracing uses actual bitmap glyphs',()=>{for(const lang of ['ru','tg','en'] as const)for(const s of Object.values(GLASS_WORDS[lang]))for(const c of s)expect(hasGlyph(c),c).toBe(true);});

test('actual Star extra air jump is not a second owned Double and cancels even a previously true proof',()=>{
 const s=slot(glass),j=run(s,'en',-1,true),p=j.p;j.stand(glass,11);lowerControl(j);setHeroSkin('star');const a=actor(j);
 const events=vi.spyOn(p,'event');dive(j);expect(a.surfaceWitness).toBe(true);clearLip(j);expect(a.clearanceWitness).toBe(true);
 j.tick(1,'right','jump');expect(a.doubleWitness).toBe(true);expect(p.player.doubleAvail).toBe(false);expect(p.player.starAvail).toBe(true);
 j.tick(4,'right','jump');j.tick(1,'right');j.tick(1,'right','jump');
 expect(events.mock.calls.filter(c=>c[0]==='djump').length).toBe(2);expect(p.player.starAvail).toBe(false);expect(a.phase).toBe('miss');expect(a.earned).toBe(false);
 expect(glassDiscovered(s)).toBe(false);events.mockRestore();
});
