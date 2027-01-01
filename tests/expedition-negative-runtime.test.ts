import './helpers/quiet-passages';
import {afterEach,expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {UnderNegativeTrial} from '../src/game/entities/under-negative-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize,writeSlot,loadSlot,ngPlusSave} from '../src/game/save';
import {UNDER_NEGATIVE_ROOM as negative,UNDER_NEGATIVE_ENTRY_GATE,UNDER_NEGATIVE_EXIT_GATE} from '../src/world/negative-route';
import {FANN_AIR_ROOM as air} from '../src/world/fann-air-pockets';
import {FRAME_ROOM as frame} from '../src/world/frame-route';
import {NEGATIVE_DISCOVERY,negativeAllows,negativeDiscovered,negativeLinked,negativeCheckpoint} from '../src/story/expedition-negative-route';
import {runNegativeInput} from '../src/world/negative-input';
import {getRoom} from '../src/world/world';
import {known} from '../src/ui/worldmap';
import {buildHeroSprites,setHeroSkin} from '../src/gfx/hero';
import {hasGlyph} from '../src/gfx/font';
import {NEGATIVE_WORDS} from '../src/story/expedition-negative';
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
function slot(room=air,receipt?:unknown):Save{
 const s=newSave();s.room=room;s.saveId='r_sogd_names';s.visited=['r_sogd_names','k_fann_return','k_fann_drain',air];if(room!==air)s.visited.push(negative);if(room===frame)s.visited.push(frame);
 s.abilities=['double'];s.coins=71;s.collected=['old'];s.frescoes=['ruins_hall_a'];s.flags={'sogd_public:open':1,'fann_echo_addressed':1,'k_fann_drain_latch':1,'map:caves':1};
 if(receipt!==undefined)s.flags[NEGATIVE_DISCOVERY]=receipt as number;return s;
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











function actor(j:Run):UnderNegativeTrial{const a=j.p.ents.find(e=>e instanceof UnderNegativeTrial);if(!(a instanceof UnderNegativeTrial))throw Error('missing negative '+j.status());return a;}
function airEast(j:Run){
 j.stand(air,11);
 for(const [x,f] of [[22.2,11],[25.4,9],[48.35,11],[51.3,10],[71.1,11],[74.45,9],[85.3,11],[115.25,11]]!){if(f===11)fine(j,x!,f);else j.climb(x!,f!);}
}
function enter(j:Run){
 j.until(()=>j.p.def.id===negative,70,'right');j.tick(10);j.stand(negative,28);fine(j,5.5,28);
}
function upper(j:Run){fine(j,10.5,28);for(const f of [26,23,20,17,14,11])j.climb(10.5,f);fine(j,20.5,11);}
function lower(j:Run){fine(j,10.5,11);for(const f of [14,17,20,23,26,28])j.down(negative,f);}
function realInput(j:Run){const p=j.p,a=actor(j);return runNegativeInput({player:p.player,actor:a,step:m=>{j.input.feed(m);p.update();return p.hp===5&&p.def.id===negative;}});}
function recover(j:Run,right=false){
 const p=j.p,t=p.roomTime;xcatch(j);fine(j,right?32.5:24.5,16);j.climb(right?32.5:24.5,14);
 j.tick(2);j.until(()=>j.feet()<=10.95,40,'jump');j.until(()=>right?j.x()>=34.5:j.x()<=22.5,40,right?'right':'left','jump');j.stand(negative,11);
 console.info('actual recovery',p.roomTime-t,j.status());expect(p.roomTime-t).toBeLessThan(240);
}
function xcatch(j:Run){j.until(()=>j.p.player.onGround&&j.feet()===16,160);j.stand(negative,16);}
function toFrame(j:Run){j.until(()=>j.p.def.id===frame,250,'right');j.tick(10);j.stand(frame,11);fine(j,40.5,11);}
function returnFrame(j:Run){j.until(()=>j.p.def.id===negative,100,'left');j.tick(10);j.stand(negative,11);}
function backToAir(j:Run){lower(j);j.until(()=>j.p.def.id===air,100,'left');j.tick(10);j.stand(air,11);}
test('actual old Air→Negative shutter/reverse timing/native support→Frame→Negative→Air, immediate ordinary receipt and no Hall history',()=>{
 const s=slot(),j=run(s,'en',0),p=j.p;writeSlot(0,s);expect(known(p,getRoom(negative)!)).toBeNull();
 airEast(j);enter(j);expect(known(p,getRoom(negative)!)).toBe('visited');upper(j);const a=actor(j),before=j.writes.length,flags={...s.flags};
 expect(realInput(j),j.status()).toBe(true);
 expect([a.earned,a.boardedWitness,a.reversedWitness,a.landingWitness,a.deck.active]).toEqual([true,true,true,true,false]);
 expect([negativeDiscovered(s),loadSlot(0)?.flags[NEGATIVE_DISCOVERY],j.writes.length-before]).toEqual([true,1,1]);
 expect([s.saveId,s.coins,s.collected,s.frescoes]).toEqual(['r_sogd_names',71,['old'],['ruins_hall_a']]);expect(s.flags).toMatchObject(flags);j.tick(65,'up');expect(j.writes.length-before).toBe(1);
 toFrame(j);expect(s.visited.includes('x_hall')).toBe(false);returnFrame(j);expect(actor(j).earned).toBe(false);
 j.until(()=>j.x()<=28.5,240,'left');xcatch(j);recover(j);fine(j,20.5,11);backToAir(j);expect(p.hp).toBe(5);expect(s.coins).toBe(71);
},85000);
test('early and late inactive physical drops safe, direct far read denies, retained owned Star completes same sequence',()=>{
 const s=slot(negative,'1'),j=run(s,'en',-1,true),p=j.p,a=actor(j);j.stand(negative,28);upper(j);
 j.tick(1,'up');expect(a.phase).toBe('forward');j.until(()=>j.x()>=28.5,100,'right');xcatch(j);expect(a.deck.active).toBe(false);expect(a.earned).toBe(false);recover(j);fine(j,20.5,11);
 j.up();j.until(()=>a.phase==='active',80);expect(a.deck.active).toBe(true);j.until(()=>!a.deck.active,160);expect(a.phase).toBe('miss');
 j.until(()=>j.x()>=28.5,100,'right');xcatch(j);recover(j,true);fine(j,38.5,11);j.up();expect(a.earned).toBe(false);expect(negativeDiscovered(s)).toBe(false);
 j.until(()=>j.x()<=28.5,100,'left');xcatch(j);recover(j);fine(j,20.5,11);setHeroSkin('star');
 expect(p.perk('starjump')).toBe(true);expect(realInput(j),j.status()).toBe(true);expect(a.earned).toBe(true);expect(s.flags[NEGATIVE_DISCOVERY]).toBe('1');expect(j.writes.length).toBe(0);
},85000);
test('actual held Light blocks local shutter even zero charge; Star without owned Double cold',()=>{
 const j=run(slot(negative),'en',-1,true);j.stand(negative,28);upper(j);j.tick(1,'up','light');expect(actor(j).phase).toBe('idle');j.tick(75,'up','light');expect(actor(j).deck.active).toBe(false);j.tick(1);j.tick(1,'up');expect(actor(j).phase).toBe('forward');
 j.tick(1,'light');expect(actor(j).phase).toBe('miss');expect(actor(j).deck.active).toBe(false);expect(actor(j).progress).toBe(0);
 j.tick(6);expect(actor(j).progress).toBe(.5);j.tick(6);expect(actor(j).progress).toBe(1);j.up();expect(actor(j).phase).toBe('forward');
 setHeroSkin('star');const s=slot(air);s.abilities=[];const k=run(s);airEast(k);expect(gateOpen(k.p,UNDER_NEGATIVE_ENTRY_GATE,[119,6])).toBe(false);k.tick(60,'right');k.stand(air,11);expect(k.p.def.id).toBe(air);
},85000);
test('strict numeric receipt and exact latch ownership, rooted archive and old Frame independent policy',()=>{
 const n={negative:getRoom(negative)!,air:getRoom(air)!,frame:getRoom(frame)!,hall:getRoom('x_hall'),drop:getRoom('x_drop'),roots:getRoom('k_root')};
 expect(negativeLinked(n.negative,n.air,'air')).toBe(true);expect(negativeLinked(n.negative,n.frame,'frame')).toBe(true);
 const s=slot(negative,1);expect(negativeCheckpoint(s,n)).toBe(negative);
 for(const bad of [true,'1',NaN,Infinity,-1,0]){const c=slot(negative);c.flags.k_fann_drain_latch=bad as number;expect(negativeAllows('air',c)).toBe(false);expect(negativeCheckpoint(c,n)).toBe(air);}
 for(const kit of ['double',null,undefined,{includes:()=>true}]){const c=slot(negative);c.abilities=kit as unknown as Save['abilities'];expect(negativeAllows('air',c)).toBe(false);expect(negativeCheckpoint(c,n)).toBe(air);}
 for(const raw of [true,'1',2,-1,Infinity,null]){const c=slot(negative,raw);expect(negativeAllows('frame',c)).toBe(false);}
 const absent=slot(negative);absent.visited=[negative];expect(negativeCheckpoint(absent,n)).not.toBe(negative);expect(negativeDiscovered(ngPlusSave(s))).toBe(false);
 const old=slot(negative,1);old.flags={ [NEGATIVE_DISCOVERY]:1 };old.visited=['x_hall',frame,negative];
 expect(negativeCheckpoint(old,n)).toBe(negative);old.visited=[frame,negative];expect(negativeCheckpoint(old,n)).not.toBe(negative);old.visited=['x_hall',frame,negative];old.flags[NEGATIVE_DISCOVERY]=2;expect(negativeCheckpoint(old,n)).toBe(frame);
 s.flags.k_fann_drain_latch=9;expect(negativeAllows('air',s)).toBe(true);s.abilities=[];expect(negativeAllows('air',s)).toBe(false);expect(negativeAllows('frame',s)).toBe(true);
});
test('lawful imported old Frame root resumes exact old start and receipt-only live return even after isolated removal of abilities',()=>{
 const s=slot(frame,1);s.visited=['x_hall',frame];s.saveId='x_hall';s.flags={[NEGATIVE_DISCOVERY]:1};
 const j=run(s);j.stand(frame,11);expect(j.x()).toBeCloseTo(80.5,0);fine(j,40.5,11);
 expect(gateOpen(j.p,UNDER_NEGATIVE_EXIT_GATE,[30,6])).toBe(true);s.abilities=[];expect(gateOpen(j.p,UNDER_NEGATIVE_EXIT_GATE,[30,6])).toBe(true);
 returnFrame(j);expect(known(j.p,getRoom(negative)!)).toBe('visited');fine(j,54.5,11);toFrame(j);
 expect(s.saveId).toBe('x_hall');expect(s.abilities).toEqual([]);expect(s.flags[NEGATIVE_DISCOVERY]).toBe(1);expect(j.p.hp).toBe(5);
});
test('actual side anti-pinch closes when clear, true overlap waits, strict reopen',()=>{
 const s=slot(negative,1),j=run(s),p=j.p;j.stand(negative,28);fine(j,5.5,28);const g=gate(j,0,23);j.tick(45);expect(g.solid.active).toBe(false);
 s.flags.k_fann_drain_latch=0;j.tick(4);expect(g.solid.active).toBe(true);j.tick(45,'left');expect(p.def.id).toBe(negative);
 s.flags.k_fann_drain_latch=1;j.tick(45);expect(g.solid.active).toBe(false);
 j.until(()=>p.player.x<TILE&&p.player.cx>0,30,'left');s.flags.k_fann_drain_latch=0;j.tick(1);expect(g.solid.active).toBe(false);expect(p.def.id).toBe(negative);
 j.until(()=>p.player.x>=TILE,35,'right');j.tick(4);expect(g.solid.active).toBe(true);s.flags.k_fann_drain_latch=1;j.tick(45);expect(g.solid.active).toBe(false);
});
test('all localized note text uses actual bitmap glyphs',()=>{for(const lang of ['ru','tg','en'] as const)for(const s of Object.values(NEGATIVE_WORDS[lang]))for(const c of s)expect(hasGlyph(c),c).toBe(true);});
