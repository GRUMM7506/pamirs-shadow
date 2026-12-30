import {afterEach,expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {RuinsPalmTrial} from '../src/game/entities/ruins-palm-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize,writeSlot,loadSlot,slotSnapshot,ngPlusSave} from '../src/game/save';
import {RUINS_PALM_ROOM as palm,RUINS_PALM_ENTRY_GATE,RUINS_PALM_EXIT_GATE} from '../src/world/palm-route';
import {PALM_SHRINE_ROOM as shrine,PALM_DISCOVERY,palmAllows,palmDiscovered,palmLinked,palmCheckpoint} from '../src/story/expedition-palm-route';
import {FRESCO_HALL_ROOM as hall} from '../src/world/expedition-frescoes';
import {runPalmInput} from '../src/world/palm-input';
import {Fresco,FrescoModal} from '../src/game/entities/npcs';
import {T} from '../src/engine/tilemap';
import {FRESCO_IDS} from '../src/game/lore';
import {getRoom} from '../src/world/world';
import {known} from '../src/ui/worldmap';
import {buildHeroSprites,setHeroSkin} from '../src/gfx/hero';
import {hasGlyph} from '../src/gfx/font';
import {PALM_WORDS} from '../src/story/expedition-palm';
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
function slot(room=shrine,receipt?:unknown):Save{
 const s=newSave();s.room=room;s.saveId='r_threshold_yard';s.visited=['l_cave','r_threshold_yard','r_hall1',shrine];if(room!==shrine)s.visited.push(palm);if(room===hall)s.visited.push(hall);
 s.abilities=['light','swim'];s.bosses=['nahang'];s.coins=71;s.collected=['old'];s.frescoes=['ruins_hall_a'];s.flags={r_threshold_witnessed:1,r_threshold_lifted:1,'boss:nahang':1,'map:ruins':1};
 if(receipt!==undefined)s.flags[PALM_DISCOVERY]=receipt as number;return s;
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









function actor(j:Run):RuinsPalmTrial{const a=j.p.ents.find(e=>e instanceof RuinsPalmTrial);if(!(a instanceof RuinsPalmTrial))throw Error('missing palm '+j.status());return a;}
function enterPalm(j:Run){j.stand(shrine,11);j.until(()=>j.p.def.id===palm,120,'left');j.tick(15);j.stand(palm,28);}
function upper(j:Run){fine(j,54.5,28);fine(j,40.5,28);for(const f of [26,23,20,17,14,11])j.climb(40.5,f);fine(j,31.5,11);}
function finish(j:Run){fine(j,14.5,11);j.down(palm,14);j.tick(2);j.until(()=>j.p.def.id===hall,100,'down','jump');j.tick(20);j.stand(hall,3);}
function oldHallReturn(j:Run){fine(j,74.5,11);for(const f of [8,6,3])j.climb(74.5,f);j.tick(2);j.until(()=>j.p.def.id===palm,100,'jump');j.tick(18);j.stand(palm,14);j.climb(14.5,11);}
function returnShrine(j:Run){fine(j,40.5,11);for(const f of [14,17,20,23,26,28])j.down(palm,f);j.until(()=>j.p.def.id===shrine,160,'right');j.tick(15);j.stand(shrine,11);}
function previewCount(j:Run,to:string){
 const a=(j.p as unknown as {adjacent:{cells:{room:{id:string}}[];eligible:(cell:unknown,visited:readonly string[],open:(flag:string)=>boolean,x:number,y:number)=>unknown[]}}).adjacent;
 const cell=a.cells.find(c=>c.room.id===to);return cell?a.eligible(cell,j.s.visited,f=>gateOpen(j.p,f),j.p.player.cx,j.p.player.cy).length:0;
}
function realInput(j:Run){const p=j.p,a=actor(j);return runPalmInput({player:p.player,actor:a,step:m=>{j.input.feed(m);p.update();return p.hp===5&&p.def.id===palm;}});}
test('actual old lawful Shrine→Palm true fixed shadow→actual Hall and back, raw receipt exactly once, numbered fresco independent',()=>{
 const s=slot();writeSlot(0,s);const j=run(s,'en',0),p=j.p;
 expect(known(p,getRoom(palm)!)).toBeNull();expect(previewCount(j,palm)).toBe(0);
 enterPalm(j);expect(known(p,getRoom(palm)!)).toBe('visited');expect(palmDiscovered(s)).toBe(false);expect(previewCount(j,shrine)).toBeGreaterThan(0);expect(previewCount(j,hall)).toBe(0);
 upper(j);p.light=0;const a=actor(j),before=j.writes.length;
 expect(realInput(j),j.status()).toBe(true);
 expect([a.earned,a.beamWitness,a.stableTicks,p.light]).toEqual([true,true,8,0]);expect([palmDiscovered(s),loadSlot(0)?.flags[PALM_DISCOVERY],j.writes.length-before]).toEqual([true,1,1]);
 expect([s.saveId,s.coins,s.collected,s.frescoes]).toEqual(['r_threshold_yard',71,['old'],['ruins_hall_a']]);expect(slotSnapshot(0)).toBeTruthy();
 j.tick(60,'up');expect(j.writes.length-before).toBe(1);fine(j,9.5,11);j.up();expect(j.writes.length-before).toBe(1);
 finish(j);expect(previewCount(j,palm)).toBeGreaterThan(0);for(const f of [6,8,11])j.down(hall,f);fine(j,76.5,11);
 expect(p.ents.filter(e=>e instanceof Fresco).length).toBe(2);expect(s.frescoes).toEqual(['ruins_hall_a']);j.up();expect(p.modal).toBeInstanceOf(FrescoModal);expect(s.frescoes).toEqual(['ruins_hall_a','ruins_hall_b']);
 expect(FRESCO_IDS.length).toBe(9);j.tick(35);j.tick(1,'back');j.tick(3);expect(p.modal).toBeNull();
 oldHallReturn(j);expect(palmDiscovered(s)).toBe(true);expect(actor(j).earned).toBe(false);returnShrine(j);expect(s.coins).toBe(71);expect(s.frescoes).toEqual(['ruins_hall_a','ruins_hall_b']);
},85000);
test('actual direct shelf, wrong hand, zero-charge held Light, and rock obstruction deny; physical retry succeeds',()=>{
 const s=slot(palm,'1'),j=run(s,'en',2),p=j.p;writeSlot(2,s);j.stand(palm,28);upper(j);const a=actor(j);p.light=0;
 // Reaching exact shelf first without visiting the lit control is insufficient.
 fine(j,19.5,11);j.up();expect(a.earned).toBe(false);expect(palmDiscovered(s)).toBe(false);fine(j,31.5,11);j.up();expect(a.phase).toBe('beam');
 j.until(()=>j.x()<=19.95,180,'left','light');j.tick(20);expect(a.beamWitness).toBe(false);expect(a.earned).toBe(false);
 fine(j,31.5,11);j.up();j.until(()=>j.x()<=19.95,180,'left');j.tick(25);expect(a.phase).toBe('aligned');
 j.tick(1,'light','up');expect(a.earned).toBe(false);expect(a.projection(p)).toBeNull();j.tick(12);expect(a.phase).toBe('aligned');
 j.tick(1,'right');j.tick(10);expect(a.projection(p)).toBeNull();j.up();expect(a.earned).toBe(false);
 fine(j,21.5,11);j.until(()=>j.x()<=19.95,100,'left');j.tick(25);expect(a.phase).toBe('aligned');
 // A real opaque tile on the ray at y8, outside the walking body.
 p.map.set(24,8,T.SOLID);j.tick(12);expect(a.projection(p)).toBeNull();j.up();expect(a.earned).toBe(false);
 p.map.set(24,8,T.EMPTY);j.tick(12);expect(a.phase).toBe('aligned');const writes=j.writes.length;j.up();
 expect([a.earned,palmDiscovered(s),loadSlot(2)?.flags[PALM_DISCOVERY],j.writes.length-writes]).toEqual([true,true,1,1]);
});
test('actual Star skin with owned Light uses same physical sequence and passive aura is not proof, no-owned gates cold',()=>{
 setHeroSkin('star');const s=slot(palm),j=run(s,'en',-1,true),p=j.p;j.stand(palm,28);upper(j);p.light=0;j.tick(2);
 expect(p.perk('starjump')).toBe(true);expect(p.lighting).toBe(true);expect(actor(j).earned).toBe(false);
 expect(realInput(j),j.status()).toBe(true);expect(actor(j).earned).toBe(true);expect(palmDiscovered(s)).toBe(false);expect(j.writes.length).toBe(0);
 const cold=slot(shrine);cold.abilities=['swim'];const k=run(cold);k.stand(shrine,11);expect(k.p.lighting).toBe(true);expect(gateOpen(k.p,RUINS_PALM_ENTRY_GATE,[0,6])).toBe(false);
 k.tick(80,'left');expect(k.p.def.id).toBe(shrine);expect(gate(k,0,6).solid.active).toBe(true);
});
test('strict receipt, two genuine archive roots, old modes and no forged naked Hall proof',()=>{
 const d=getRoom(palm)!,s=getRoom(shrine)!,h=getRoom(hall)!;expect(palmLinked(d,s,'shrine')).toBe(true);expect(palmLinked(d,h,'hall')).toBe(true);
 const n={palm:d,shrine:s,hall:h},valid=slot(palm,1);expect(palmCheckpoint(valid,n)).toBe(palm);
 const independent=slot(palm,1);independent.abilities=['swim'];independent.visited=[hall,palm];expect(palmCheckpoint(independent,n)).toBe(palm);
 for(const raw of [true,'1',2,-1,Infinity,null]){const bad=slot(palm,raw);expect(palmAllows('hall',bad)).toBe(false);bad.abilities=['swim'];bad.visited=[hall,palm];expect(palmCheckpoint(bad,n)).toBe(hall);}
 const fake=slot(palm,1);fake.visited=[hall,palm];fake.flags.r_threshold_witnessed=0;expect(palmCheckpoint(fake,n)).toBe('r_threshold_yard');
 expect(palmDiscovered(ngPlusSave(valid))).toBe(false);
});
test('actual horizontal roof gate anti-pinch, cold malformed receipt, then true overlap and clear',()=>{
 const s=slot(palm,1),j=run(s),p=j.p;j.stand(palm,28);upper(j);fine(j,14.5,11);j.down(palm,14);
 const exit=gate(j,13,16);s.flags[PALM_DISCOVERY]='1' as unknown as number;j.tick(40);expect(exit.solid.active).toBe(true);expect(gateOpen(p,RUINS_PALM_EXIT_GATE)).toBe(false);
 j.tick(25,'down','jump');j.stand(palm,16);j.climb(14.5,14);s.flags[PALM_DISCOVERY]=1;j.tick(45);expect(exit.solid.active).toBe(false);
 j.tick(2);j.until(()=>p.player.y<17*TILE&&p.player.bottom>16*TILE,35,'down','jump');s.flags[PALM_DISCOVERY]=2;j.tick(1,'down','jump');expect(exit.solid.active).toBe(false);expect(p.def.id).toBe(palm);
});
test('all localized new sketch glyphs actual bitmap',()=>{for(const lang of ['ru','tg','en'] as const)for(const sentence of Object.values(PALM_WORDS[lang]))for(const c of sentence)expect(hasGlyph(c),c).toBe(true);});

test('independent lawful Hall archive without Light resumes dry, both discovery-only faces actually return and cold Hall roof denies',()=>{
 const s=slot(palm,1);s.visited=[hall,palm];s.abilities=['swim'];const j=run(s),p=j.p;
 j.stand(palm,28);expect(p.def.id).toBe(palm);expect(gateOpen(p,RUINS_PALM_ENTRY_GATE,[59,23])).toBe(false);
 j.tick(90,'right');expect(p.def.id).toBe(palm);expect(gate(j,59,23).solid.active).toBe(true);fine(j,54.5,28);
 upper(j);finish(j);expect(p.def.id).toBe(hall);expect(j.p.hp).toBe(5);
 const g=gate(j,73,0);s.flags[PALM_DISCOVERY]=2;j.tick(40);expect(g.solid.active).toBe(true);j.tick(45,'jump');j.stand(hall,3);
 s.flags[PALM_DISCOVERY]=1;j.tick(45);expect(g.solid.active).toBe(false);j.tick(2);j.until(()=>p.def.id===palm,100,'jump');j.tick(20);j.stand(palm,14);
 expect(actor(j).earned).toBe(false);expect(palmDiscovered(s)).toBe(true);expect(s.abilities).toEqual(['swim']);expect(s.frescoes).toEqual(['ruins_hall_a']);expect(j.p.hp).toBe(5);
});
