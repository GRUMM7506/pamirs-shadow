import {afterEach,expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {TugaiWhisperTrial,WHISPER_QUIET_TICKS} from '../src/game/entities/tugai-whisper-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize,writeSlot,loadSlot,ngPlusSave} from '../src/game/save';
import {TUGAI_WHISPER_ROOM as whisper,TUGAI_WHISPER_ENTRY_GATE,TUGAI_WHISPER_EXIT_GATE,TUGAI_WHISPER_CAMP_GATE} from '../src/world/whisper-route';
import {REED_SEA_ROOM as reeds} from '../src/world/expedition-reed-sea';
import {TUGAI_CAMP_ROOM as camp} from '../src/world/expedition-tugai-camp';
import {TUGAI_SWAMP_ROOM as swamp} from '../src/world/tugai-swamp-route';
import {WHISPER_DISCOVERY,whisperAllows,whisperDiscovered,whisperLinked,whisperCheckpoint} from '../src/story/expedition-whisper-route';
import {runWhisperInput} from '../src/world/whisper-input';
import {getRoom} from '../src/world/world';
import {known} from '../src/ui/worldmap';
import {buildHeroSprites,setHeroSkin} from '../src/gfx/hero';
import {hasGlyph} from '../src/gfx/font';
import {WHISPER_WORDS} from '../src/story/expedition-whisper';
import {T} from '../src/engine/tilemap';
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
function slot(room=reeds,receipt?:unknown):Save{
 const s=newSave();s.room=room;s.saveId='t_camp';s.visited=['t_lookout',camp,reeds];if(room!==reeds)s.visited.push(whisper);if(room===swamp)s.visited.push(swamp);
 s.abilities=['double','swim'];s.bosses=['dark','leopard'];s.coins=71;s.collected=['old'];s.frescoes=['ruins_hall_a'];s.flags={'q:tugai_survey':1,t_survey_bridge:1,t_survey_reeds:1,t_survey_route:1};
 if(receipt!==undefined)s.flags[WHISPER_DISCOVERY]=receipt as number;return s;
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











function actor(j:Run):TugaiWhisperTrial{const a=j.p.ents.find(e=>e instanceof TugaiWhisperTrial);if(!(a instanceof TugaiWhisperTrial))throw Error('missing quiet root '+j.status());return a;}
function reedMouth(j:Run){j.stand(reeds,28);fine(j,141.5,28);for(const f of [31,34,37,40,43])j.down(reeds,f);fine(j,145.5,43);j.until(()=>j.x()>=147.5,80,'right');j.stand(reeds,45);}
function enter(j:Run){j.until(()=>j.p.def.id===whisper,100,'right');j.tick(10);j.stand(whisper,11);}
function realInput(j:Run){const p=j.p,a=actor(j);return runWhisperInput({player:p.player,actor:a,map:p.map,step:m=>{j.input.feed(m);p.update();return p.hp===5&&p.def.id===whisper;}});}
function farBank(j:Run){fine(j,30.5,11);j.climb(30.5,8);fine(j,31.5,8);j.climb(34.5,6);j.until(()=>j.x()>=51.5,180,'right');j.stand(whisper,8);fine(j,51.5,8);j.down(whisper,11);fine(j,50.5,11);}
function farDive(j:Run,wait=0){const p=j.p,q=p.player,head=()=>p.map.at(q.cx,q.y+2)!==T.WATER;
 j.until(()=>j.x()<=46.5,100,'left');j.until(()=>q.inWater&&!head()&&q.cy/TILE>=14.3,100,'down');j.tick(5,'down');expect(q.inWater&&!head()).toBe(true);if(wait)j.tick(wait,'down');
 j.until(()=>j.x()<=35,160,'down','left');expect(q.x+q.body.w).toBeLessThan(39*TILE);expect(q.inWater&&!head()).toBe(true);
}
function surface(j:Run){const p=j.p,q=p.player,head=()=>p.map.at(q.cx,q.y+2)!==T.WATER;let low=q.air;
 j.until(()=>j.x()<=34.5,90,'up','left');
 for(let i=0;i<100&&!(q.inWater&&head()&&j.feet()<=11.5625);i++){j.tick(1,'up');low=Math.min(low,q.air);}
 expect(q.inWater&&head()&&j.feet()<=11.5625,j.status()).toBe(true);
 j.tick(1,'left');j.until(()=>j.x()<=31.5,90,'left','jump');j.stand(whisper,8);j.down(whisper,11);fine(j,31.5,11);j.tick(8);expect(q.air).toBe(600);return low;
}
function toSwamp(j:Run){fine(j,14.5,11);for(const f of [14,17,20,23,26,29,32])j.down(whisper,f);j.tick(2);j.until(()=>j.p.def.id===swamp,80,'down','jump');j.tick(15);j.stand(swamp,3);for(const f of [6,8,11])j.down(swamp,f);fine(j,20.5,11);}
function fromSwamp(j:Run){fine(j,14.5,11);for(const f of [8,6,3])j.climb(14.5,f);j.tick(2);j.until(()=>j.p.def.id===whisper,75,'jump');j.tick(15);j.stand(whisper,32);for(const f of [29,26,23,20,17,14,11])j.climb(14.5,f);}
function toCamp(j:Run){fine(j,14.5,11);for(const f of [8,6,3])j.climb(14.5,f);j.tick(2);j.until(()=>j.p.def.id===camp,75,'jump');j.tick(15);j.stand(camp,11);fine(j,24.5,11);}
function fromCamp(j:Run){fine(j,14.5,11);for(const f of [13,15])j.down(camp,f);j.tick(2);j.until(()=>j.p.def.id===whisper,75,'down','jump');j.tick(15);j.stand(whisper,3);for(const f of [6,8,11])j.down(whisper,f);}
function backReeds(j:Run){j.until(()=>j.p.def.id===reeds,150,'left');j.tick(10);j.stand(reeds,45);fine(j,147.5,45);j.tick(2);j.until(()=>j.feet()<=42.95,45,'jump');j.until(()=>j.x()<=145.5,55,'left','jump');j.stand(reeds,43);fine(j,141.5,43);for(const f of [40,37,34,31,28])j.climb(141.5,f);fine(j,146.5,28);}
test('actual Reed Sea→quiet root→far deep dive→fresh fence receipt→Swamp→Camp→Reed Sea all six real thresholds HP5; old observations unchanged',()=>{
 const s=slot(),j=run(s,'en',0),p=j.p;writeSlot(0,s);expect(known(p,getRoom(whisper)!)).toBeNull();reedMouth(j);enter(j);expect(known(p,getRoom(whisper)!)).toBe('visited');fine(j,23.5,11);
 const a=actor(j),before=j.writes.length,flags={...s.flags};expect(realInput(j),j.status()).toBe(true);
 expect([a.earned,a.quietWitness,a.farWitness,a.underWitness,a.crossingWitness]).toEqual(Array(5).fill(true));expect(a.submergedTicks).toBeGreaterThan(8);
 expect([whisperDiscovered(s),loadSlot(0)?.flags[WHISPER_DISCOVERY],j.writes.length-before]).toEqual([true,1,1]);expect([s.saveId,s.coins,s.collected,s.frescoes]).toEqual(['t_camp',71,['old'],['ruins_hall_a']]);expect(s.flags).toMatchObject(flags);
 j.tick(65,'up');expect(j.writes.length-before).toBe(1);
 toSwamp(j);fromSwamp(j);expect(actor(j).earned).toBe(false);expect(actor(j).fenceProgress).toBe(1);
 toCamp(j);fromCamp(j);backReeds(j);expect(p.hp).toBe(5);expect(p.player.air).toBe(600);expect(s.flags).toMatchObject(flags);
},85000);
test('wrong root idle, actual movement interrupts quiet, direct fence denies; near-side dive never counts; real far dive low air then fresh read succeeds preview only',()=>{
 const s=slot(whisper,'1'),j=run(s,'en',-1,true),p=j.p,q=p.player,a=actor(j);j.stand(whisper,11);fine(j,20.5,11);j.tick(80);expect(a.quietTicks).toBe(0);
 fine(j,23.5,11);j.tick(16);expect(a.quietTicks).toBeGreaterThan(10);j.tick(1,'right');expect(a.quietTicks).toBe(0);fine(j,23.5,11);j.until(()=>a.quietWitness,WHISPER_QUIET_TICKS+20);
 fine(j,31.5,11);j.up();expect(a.earned).toBe(false);expect(a.farWitness).toBe(false);
 j.until(()=>j.x()>=34.5,90,'right');j.until(()=>q.inWater&&p.map.at(q.cx,q.y+2)===T.WATER&&q.cy/TILE>=12.3,90,'down');
 for(let i=0;i<100;i++)j.tick(1,'right',q.cy/TILE>12.2?'up':'down');
 expect(q.x+q.body.w).toBeLessThanOrEqual(39*TILE);expect(a.farWitness).toBe(false);
 j.until(()=>j.x()<=34.5,120,'left','up');surface(j);j.up();expect(a.earned).toBe(false);expect(a.quietWitness).toBe(false);
 fine(j,23.5,11);j.until(()=>a.quietWitness,WHISPER_QUIET_TICKS+20);farBank(j);farDive(j,400);expect(a.farWitness&&a.underWitness&&a.crossingWitness).toBe(true);
 const low=surface(j);console.info('actual low air at surface',low);expect(low).toBeGreaterThan(0);expect(low).toBeLessThan(70);j.up();expect(a.earned).toBe(true);expect(s.flags[WHISPER_DISCOVERY]).toBe('1');expect(j.writes.length).toBe(0);
},85000);
test('receipt-only Swamp live dry no-kit, Camp Swim-only independent of Double, Star cannot fake owned Double Sea gate',()=>{
 const s=slot(reeds),j=run(s);reedMouth(j);j.s.abilities=['swim'];setHeroSkin('star');expect(j.p.perk('starjump')).toBe(true);expect(gateOpen(j.p,TUGAI_WHISPER_ENTRY_GATE,[149,40])).toBe(false);j.tick(60,'right');j.stand(reeds,45);expect(j.p.def.id).toBe(reeds);
 setHeroSkin('courier');const k=run(slot(whisper,1));k.stand(whisper,11);k.s.abilities=[];expect(gateOpen(k.p,TUGAI_WHISPER_EXIT_GATE,[13,33])).toBe(true);expect(gateOpen(k.p,TUGAI_WHISPER_CAMP_GATE,[13,0])).toBe(false);toSwamp(k);fromSwamp(k);
 k.s.abilities=['swim'];expect(gateOpen(k.p,TUGAI_WHISPER_CAMP_GATE,[13,0])).toBe(true);expect(gateOpen(k.p,TUGAI_WHISPER_ENTRY_GATE,[0,6])).toBe(false);toCamp(k);fromCamp(k);expect(k.p.hp).toBe(5);expect(k.s.abilities).toEqual(['swim']);
},85000);
test('strict three raw contracts and old independent real archive roots, no manufactured observations',()=>{
 const n={whisper:getRoom(whisper)!,reeds:getRoom(reeds)!,swamp:getRoom(swamp)!,camp:getRoom(camp)!};
 for(const branch of ['reeds','swamp','camp'] as const)expect(whisperLinked(n.whisper,n[branch],branch)).toBe(true);
 const s=slot(whisper,1);expect(whisperCheckpoint(s,n)).toBe(whisper);
 for(const kit of ['swim',null,undefined,{includes:()=>true},['swim'],['double'],[]]){const bad=slot(whisper);bad.abilities=kit as Save['abilities'];expect(whisperAllows('reeds',bad)).toBe(false);expect(whisperCheckpoint(bad,n)).not.toBe(whisper);}
 for(const raw of [true,'1',2,-1,Infinity,null]){const bad=slot(whisper,raw);expect(whisperAllows('swamp',bad)).toBe(false);expect(whisperAllows('camp',bad)).toBe(false);}
 const old=slot(whisper,1);old.visited=[swamp,whisper];old.abilities=[];expect(whisperCheckpoint(old,n)).toBe(whisper);old.visited=[camp,whisper];old.abilities=['swim'];expect(whisperCheckpoint(old,n)).toBe(whisper);
 old.visited=[whisper];expect(whisperCheckpoint(old,n)).not.toBe(whisper);expect(whisperDiscovered(ngPlusSave(s))).toBe(false);
});
test('actual three strict hatches close when clear, physical overlap waits and valid receipt reopens',()=>{
 const s=slot(whisper,1),j=run(s),p=j.p;j.stand(whisper,11);fine(j,5.5,11);const west=gate(j,0,6);j.tick(45);expect(west.solid.active).toBe(false);
 s.abilities=['swim'];j.tick(4);expect(west.solid.active).toBe(true);j.tick(50,'left');j.stand(whisper,11);
 s.abilities=['swim','double'];j.tick(45);expect(west.solid.active).toBe(false);j.until(()=>p.player.x<TILE&&p.player.cx>0,35,'left');s.abilities=['swim'];j.tick(1);expect(west.solid.active).toBe(false);expect(p.def.id).toBe(whisper);j.until(()=>p.player.x>=TILE,35,'right');j.tick(4);expect(west.solid.active).toBe(true);
 fine(j,14.5,11);for(const f of [8,6,3])j.climb(14.5,f);const roof=gate(j,13,0);s.flags[WHISPER_DISCOVERY]='1' as unknown as number;j.tick(4);expect(roof.solid.active).toBe(true);j.tick(35,'jump');j.stand(whisper,3);
 s.flags[WHISPER_DISCOVERY]=1;j.tick(45);expect(roof.solid.active).toBe(false);j.until(()=>p.player.y<TILE&&p.player.bottom>0,35,'jump');s.abilities=[];j.tick(1,'jump');expect(roof.solid.active).toBe(false);expect(p.def.id).toBe(whisper);j.stand(whisper,3);j.tick(4);expect(roof.solid.active).toBe(true);
 fine(j,14.5,3);for(const f of [6,8,11,14,17,20,23,26,29,32])j.down(whisper,f);
 const bottom=gate(j,13,33);s.flags[WHISPER_DISCOVERY]=2;j.tick(4);expect(bottom.solid.active).toBe(true);j.down(whisper,33);j.climb(14.5,32);
 s.flags[WHISPER_DISCOVERY]=1;j.tick(45);expect(bottom.solid.active).toBe(false);j.until(()=>p.def.id===swamp,75,'down','jump');j.tick(15);j.stand(swamp,3);expect(p.hp).toBe(5);
},85000);
test('all localized quiet root and fence copy uses native bitmap glyphs',()=>{for(const lang of ['ru','tg','en'] as const)for(const s of Object.values(WHISPER_WORDS[lang]))for(const c of s)expect(hasGlyph(c),c).toBe(true);});
