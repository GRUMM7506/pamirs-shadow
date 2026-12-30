import {afterEach,expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {FannPaperTrial} from '../src/game/entities/fann-paper-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize,loadSlot,ngPlusSave} from '../src/game/save';
import {FANN_PAPER_ROOM as paper,FANN_PAPER_ENTRY_GATE,FANN_PAPER_EXIT_GATE,FANN_PAPER_LAYOUT as L} from '../src/world/paper-route';
import {CAVE_MOUTH_ROOM as cave} from '../src/world/cave-mouth';
import {HISOR_OPEN_LEDGER_ROOM as ledger} from '../src/world/expedition-hisor-ledger';
import {PAPER_DISCOVERY,paperAllows,paperDiscovered,paperLinked,paperCheckpoint} from '../src/story/expedition-paper-route';
import {runPaperInput} from '../src/world/paper-input';
import {HISOR_GUARDIANS} from '../src/game/save';
import {getRoom} from '../src/world/world';
import {known} from '../src/ui/worldmap';
import {buildHeroSprites,setHeroSkin} from '../src/gfx/hero';
import {hasGlyph} from '../src/gfx/font';
import {PAPER_WORDS} from '../src/story/expedition-paper';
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
function slot(room=cave,receipt?:unknown):Save{
 const s=newSave();s.room=room;s.saveId=cave;s.visited=[cave,'h_gate','h_watch_change','h_open_ledger'];if(room===paper)s.visited.push(paper);
 s.abilities=[];s.bosses=[...HISOR_GUARDIANS];s.coins=71;s.collected=['old'];s.frescoes=['ruins_hall_a'];s.flags={'sogd_public:open':1,hisor_trace_read:1,hisor_watch_kept:1,h_ledger_witnessed:1,'hall:open':1};
 if(receipt!==undefined)s.flags[PAPER_DISCOVERY]=receipt as number;return s;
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












function actor(j:Run):FannPaperTrial{const a=j.p.ents.find(e=>e instanceof FannPaperTrial);if(!(a instanceof FannPaperTrial))throw Error('missing paper lamp '+j.status());return a;}
function mouth(j:Run){j.stand(cave,11);fine(j,61.5,11);j.climb(64.5,9);j.until(()=>j.x()>=73.5,100,'right');j.stand(cave,11);fine(j,74.5,11);for(const f of [8,6,3])j.climb(74.5,f);}
function enter(j:Run){mouth(j);j.tick(2);j.until(()=>j.p.def.id===paper,120,'jump');j.tick(10);j.stand(paper,32);}
function lamp(j:Run){fine(j,14.5,32);for(const f of [29,26,23,20,17,14,11])j.climb(14.5,f);fine(j,24.5,11);}
function lower(j:Run){fine(j,14.5,11);for(const f of [14,17,20,23,26,29])j.down(paper,f);fine(j,23.5,29);}
function upper(j:Run){fine(j,14.5,29);for(const f of [26,23,20,17,14,11])j.climb(14.5,f);}
function realInput(j:Run){const p=j.p,a=actor(j);return runPaperInput({player:p.player,actor:a,step:m=>{j.input.feed(m);p.update();return p.hp===5&&p.def.id===paper;}});}
function toLedger(j:Run){upper(j);j.until(()=>j.p.def.id===ledger,450,'right');j.tick(10);j.stand(ledger,11);j.until(()=>j.x()>=19.5,180,'right');j.stand(ledger,13);fine(j,20.5,13);j.tick(2);j.until(()=>j.feet()<=10.95,50,'jump');j.until(()=>j.x()>=22.5,50,'right','jump');j.stand(ledger,11);fine(j,29.5,11);}
function fromLedger(j:Run){j.until(()=>j.x()<=19.5,100,'left');j.stand(ledger,13);fine(j,17.5,13);j.tick(2);j.until(()=>j.feet()<=10.95,50,'jump');j.until(()=>j.x()<=15.5,50,'left','jump');j.stand(ledger,11);fine(j,7.5,11);j.until(()=>j.p.def.id===paper,100,'left');j.tick(10);j.stand(paper,11);}
function backCave(j:Run){fine(j,14.5,11);for(const f of [14,17,20,23,26,29,32])j.down(paper,f);j.tick(2);j.until(()=>j.p.def.id===cave,70,'down','jump');j.tick(10);j.stand(cave,3);for(const f of [6,8,11])j.down(cave,f);fine(j,72.5,11);j.tick(2);j.until(()=>j.feet()<=8.95,60,'jump');j.until(()=>j.x()<=69.5,60,'left','jump');j.stand(cave,9);j.until(()=>j.x()<=61.5,120,'left');j.stand(cave,11);fine(j,24.5,11);}
test('actual no-kit ordinary Cave -> Paper receipt, lower latch save immediately, Ledger and Cave return unchanged',()=>{
 const s=slot(),j=run(s,'en',0);
 expect(known(j.p,getRoom(paper)!)).toBeNull();enter(j);expect(known(j.p,getRoom(paper)!)).toBe('visited');lamp(j);j.p.light=0;j.writes.length=0;expect(realInput(j)).toBe(true);
 expect(actor(j).earned).toBe(true);expect(s.flags[PAPER_DISCOVERY]).toBe(1);
 expect(j.writes.filter(w=>w.flags[PAPER_DISCOVERY]===1)).toHaveLength(1);
 expect(loadSlot(0)?.flags[PAPER_DISCOVERY]).toBe(1);expect(loadSlot(0)?.saveId).toBe(cave);
 expect([s.coins,s.collected,s.abilities,s.frescoes,s.flags.h_ledger_witnessed]).toEqual([71,['old'],[],['ruins_hall_a'],1]);
 j.up();expect(j.writes.filter(w=>w.flags[PAPER_DISCOVERY]===1)).toHaveLength(1);
 toLedger(j);delete s.flags.h_ledger_witnessed;fromLedger(j);expect(gateOpen(j.p,FANN_PAPER_ENTRY_GATE)).toBe(false);expect(gateOpen(j.p,FANN_PAPER_EXIT_GATE)).toBe(true);s.flags.h_ledger_witnessed=1;j.tick(30);backCave(j);expect(j.p.hp).toBe(5);
});
test('wrong detent, held Up, direct lift and lower latch deny; real local reattempt succeeds in preview, no receipt',()=>{
 const s=slot(),j=run(s,'en',-1,true);enter(j);lamp(j);const a=actor(j);
 fine(j,41.5,11);j.up();expect(a.carryWitness).toBe(false);
 fine(j,24.5,11);j.tick(1,'up');j.tick(30,'up');expect([a.detent,a.alignedWitness]).toEqual([1,true]);
 j.up();expect([a.detent,a.alignedWitness]).toEqual([2,false]);
 fine(j,41.5,11);j.up();expect(a.carryWitness).toBe(false);lower(j);j.up();expect(a.earned).toBe(false);
 upper(j);fine(j,24.5,11);j.up();expect(a.detent).toBe(0);expect(realInput(j)).toBe(true);expect(s.flags[PAPER_DISCOVERY]).toBeUndefined();
});
test('actual Star without owned Light earns from normal local beam; saved numeric receipt prevents repeat',()=>{
 const s=slot(),j=run(s,'en',0);setHeroSkin('star');expect(j.p.perk('starjump')).toBe(true);enter(j);lamp(j);expect(realInput(j)).toBe(true);expect(s.flags[PAPER_DISCOVERY]).toBe(1);
 const before=j.writes.length;j.up();expect(j.writes).toHaveLength(before);expect(s.abilities).toEqual([]);
 const stored=loadSlot(0);expect(stored?.flags[PAPER_DISCOVERY]).toBe(1);const k=run(stored!);enter(k);lamp(k);lower(k);expect(actor(k).latchProgress).toBe(1);const writes=k.writes.length;k.up();expect(k.writes).toHaveLength(writes);
});
test('strict independent keys and numeric discovery, old lawful roots and malformed archive',()=>{
 const n={paper:getRoom(paper),cave:getRoom(cave),ledger:getRoom(ledger)};
 expect(paperLinked(n.paper,n.cave,'cave')).toBe(true);expect(paperLinked(n.paper,n.ledger,'ledger')).toBe(true);
 const s=slot(paper);expect(paperCheckpoint(s,n)).toBe(paper);
 for(const key of ['hisor_watch_kept','h_ledger_witnessed'])for(const wrong of [0,-1,true,'1',NaN,Infinity]){
  const t=structuredClone(s);t.flags[key]=wrong as number;expect(paperAllows('cave',t)).toBe(false);
 }
 const noBoss=structuredClone(s);noBoss.bosses=noBoss.bosses.filter(x=>x!=='leopard');noBoss.flags['boss:leopard']='1' as unknown as number;expect(paperAllows('cave',noBoss)).toBe(false);
 noBoss.flags['boss:leopard']=1;expect(paperAllows('cave',noBoss)).toBe(true);
 for(const wrong of [0,2,-1,true,'1',NaN,Infinity]){const t=slot(paper,wrong);expect(paperDiscovered(t)).toBe(false);expect(paperAllows('ledger',t)).toBe(false);}
 const other=slot(paper,1);other.visited=[paper,ledger];delete other.flags.h_ledger_witnessed;expect(paperCheckpoint(other,n)).toBe(paper);
 expect(paperAllows('cave',other)).toBe(false);expect(paperAllows('ledger',other)).toBe(true);other.visited=[paper];expect(paperCheckpoint(other,n)).not.toBe(paper);
 const ng=ngPlusSave(s);expect(paperDiscovered(ng)).toBe(false);
});
test('live cold exact entry gate closes and reopens only after actual proof and physical animation',()=>{
 const j=run(slot());mouth(j);const g=gate(j,L.cave[0],L.cave[2]);delete j.s.flags.h_ledger_witnessed;j.tick(30);expect(gateOpen(j.p,FANN_PAPER_ENTRY_GATE)).toBe(false);
 j.tick(22,'jump');j.tick(40);j.stand(cave,3);expect(j.p.def.id).toBe(cave);j.s.flags.h_ledger_witnessed=1;j.tick(30);expect(gateOpen(j.p,FANN_PAPER_ENTRY_GATE)).toBe(true);
 j.until(()=>!g.solid.active,40);j.tick(2);j.until(()=>j.p.def.id===paper,100,'jump');j.tick(10);j.stand(paper,32);
 expect(gateOpen(j.p,FANN_PAPER_EXIT_GATE)).toBe(false);
});
test('local RU/TG/EN glyphs',()=>{for(const words of Object.values(PAPER_WORDS))for(const v of Object.values(words))for(const c of v)expect(hasGlyph(c),c).toBe(true);});
