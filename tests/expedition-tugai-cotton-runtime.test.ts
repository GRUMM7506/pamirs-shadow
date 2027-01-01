import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {hasGlyph} from '../src/gfx/font';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {TugaiNetTrial} from '../src/game/entities/tugai-net-trial';
import {TugaiCottonTrial} from '../src/game/entities/tugai-cotton-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {TUGAI_NET_LAYOUT as L,TUGAI_NET_ROOM} from '../src/world/net-route';
import {TUGAI_COTTON_LAYOUT as C,TUGAI_COTTON_ROOM,TUGAI_COTTON_GATE} from '../src/world/cotton-route';
import {SPOOR_ROOM} from '../src/world/spoor-route';
import {WAVES_ROOM} from '../src/world/waves-route';
import {NET_DRY_TICKS} from '../src/story/expedition-tugai-net';
import {COTTON_PASS,cottonPassEarned,cottonCheckpoint,cottonCrossing,cottonGateProof,cottonLinked} from '../src/story/expedition-tugai-cotton-route';
import {COTTON_WORDS} from '../src/story/expedition-tugai-cotton';
import {getRoom} from '../src/world/world';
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
type Save=ReturnType<typeof newSave>;
function slot():Save{
  const s=newSave();s.room=net;s.saveId='v_camp';s.visited=['v_camp','t_willow',SPOOR_ROOM,net];
  s.abilities=['double'];s.bosses=[];s.flags={older:1};s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
}
function run(s=slot(),lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});p.enter();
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
      if(i>0&&p.player.onGround&&feet()===f&&close()){tick(8);return;}
      const keys:Action[]=close()?[]:[x()<target?'right':'left'];
      if(doubleAt?i<doubleAt-1||(i>=doubleAt&&i<doubleAt+19):i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(x())],status()).toEqual([f,Math.round(target)]);
  };
  return {p,s,writes,x,feet,status,tick,until,stand,walk,down,up,climb};
}
type Run=ReturnType<typeof run>;
const net=TUGAI_NET_ROOM,cotton=TUGAI_COTTON_ROOM;
function netActor(j:Run):TugaiNetTrial{
  const e=j.p.ents.find(a=>a instanceof TugaiNetTrial);
  if(!(e instanceof TugaiNetTrial))throw Error('missing net actor '+j.status());
  return e;
}
function gate(j:Run,x:number,y:number):Gate{
  const e=j.p.ents.find(a=>a instanceof Gate&&a.x===x*TILE&&a.y===y*TILE);
  if(!(e instanceof Gate))throw Error('missing gate '+j.status());
  return e;
}
function fine(j:Run,target:number,f:number){
  for(let i=0;i<150;i++){
    if(Math.abs(j.x()-target)<.15&&j.p.player.onGround&&j.feet()===f){j.tick(4);return;}
    j.tick(1,...(Math.abs(j.x()-target)<.15?[]:[j.x()<target?'right' as const:'left' as const]));
  }
  throw Error('fine '+target+'/'+f+' '+j.status());
}
function ascendRight(j:Run){fine(j,106.5,28);for(const f of L.rightShaft.treads.slice(0,-1).reverse())j.climb(106.5,f);}
function bale(j:Run):TugaiCottonTrial{
  const a=j.p.ents.find(e=>e instanceof TugaiCottonTrial);
  if(!(a instanceof TugaiCottonTrial))throw Error('missing bale '+j.status());
  return a;
}
function fromNet(j:Run,cold=false){
  j.stand(net,28);ascendRight(j);fine(j,85.5,10);
  const a=netActor(j);j.up();j.until(()=>a.phase==='firm',NET_DRY_TICKS+3);fine(j,82.5,10);
  j.climb(78.5,8);fine(j,76.5,8);j.climb(71.5,6);fine(j,69.5,6);
  j.climb(64.5,8);fine(j,62.5,8);j.climb(57.5,10);
  // No optional Net payout, simply pass through the real three supports.
  j.walk(44.5);fine(j,44.5,10);for(const f of L.leftShaft.treads.slice(1).filter(f=>f<=43))j.down(net,f);
  fine(j,40.5,45);j.walk(35.5);j.stand(net,45);
  j.walk(25.5);fine(j,25.5,45);for(const f of [...C.netRigging.treads.slice(1),60])j.down(net,f);
  j.walk(5.5);fine(j,5.5,60);for(const f of [...C.netRigging.treads].reverse())j.climb(5.5,f);
  if(cold){
    j.s.abilities=[];j.s.flags[TUGAI_COTTON_GATE]=1;j.tick(40);
    expect(gate(j,0,40).isOpen(j.p)).toBe(false);j.tick(80,'left');j.stand(net,45);expect(j.x()).toBeGreaterThan(0);
    j.s.abilities=['double'];j.tick(40);
  }
  j.until(()=>j.p.def.id===cotton,140,'left');j.tick(10);j.stand(cotton,11);
}
function startRoll(j:Run){
  j.walk(49.5);j.stand(cotton,11);const a=bale(j);
  expect(a.phase).toBe('idle');j.up();expect(a.phase).toBe('rolling');return a;
}
function rapidRun(j:Run){
  const t=j.p.roomTime;
  j.until(()=>j.x()<=6.5,400,'left');j.until(()=>j.p.player.onGround&&j.feet()===22,90);
  console.log('hero turn',j.p.roomTime-t,j.status(),'bale',bale(j).baleX/TILE,bale(j).baleY/TILE,bale(j).phase);
  j.until(()=>j.x()>=46.5,450,'right');j.tick(10);j.stand(cotton,43);
  console.log('hero catch',j.p.roomTime-t,j.status(),'bale',bale(j).baleX/TILE,bale(j).baleY/TILE,bale(j).phase);
  j.walk(46.5);j.stand(cotton,43);
}
function fromCatchToShelf(j:Run){
  j.walk(43.5);fine(j,43.5,43);j.climb(41.5,40);j.walk(39.5);j.stand(cotton,40);
}
function shortRoll(j:Run,capture=true){
  fromCatchToShelf(j);
  const a=bale(j);expect(a.localRetry).toBe(true);expect(a.phase).toBe('idle');
  j.up();expect(a.phase).toBe('rolling');const t=j.p.roomTime;
  j.until(()=>j.x()>=45.8,120,'right');
  j.until(()=>j.p.player.onGround&&j.feet()===43&&Math.abs(j.p.player.body.vx)<=.72,35);
  console.log('short ready',j.p.roomTime-t,j.status(),'bale',a.baleX/TILE,a.baleY/TILE,a.phase,a.catchable(j.p));
  j.until(()=>a.catchable(j.p),120);if(capture){j.up();expect(a.phase).toBe('caught');}
}
function ascendCotton(j:Run){
  for(const [x,f,from,oldF] of [
    [41.5,40,43.5,43],[34.5,39,36.5,40],[28.5,37,30.5,39],[25.5,34,27.5,37],
    [22.5,31,24.5,34],[17.5,28,19.5,31],[12.5,25,14.5,28],[7.5,22,9.5,25],
    [9.5,19,7.5,22],[15.5,17,14.5,19],[23.5,15,22.5,17],[31.5,13,30.5,15],[39.5,11,38.5,13],
  ] as const){
    j.walk(from);fine(j,from,oldF);
    if(f===19){j.tick(2);j.until(()=>j.feet()<=18.95,35,'jump');j.until(()=>j.x()>=9.5,55,'right','jump');j.tick(15);j.stand(cotton,19);}
    else j.climb(x,f);
  }
  j.walk(49.5);j.stand(cotton,11);
}
test('actual old Net entrance and native roll race, optional single receipt and both real return/reload routes',()=>{
  const j=run();fromNet(j,true);const a=startRoll(j);
  const initial={...j.s.flags};
  rapidRun(j);j.until(()=>a.catchable(j.p),600);
  console.log('catch window',a.baleX/TILE,a.baleY/TILE,j.status(),j.p.roomTime);
  j.up();expect(a.phase).toBe('caught');j.until(()=>a.phase==='settled',220,'up');
  expect(a.earned).toBe(true);expect(a.baleX/TILE).toBe(39.5);expect((a.baleY+11)/TILE).toBe(40);expect(a.progress).toBe(1);
  expect(j.s.flags).toEqual({...initial,[COTTON_PASS]:1});expect(j.s.coins).toBe(71);expect(j.writes).toHaveLength(1);
  expect(j.writes[0]?.flags[COTTON_PASS]).toBe(1);expect(j.writes[0]?.visited).toContain(cotton);
  j.up();expect(j.p.toast?.text).toBe(COTTON_WORDS.en.done);j.tick(80,'up');expect(j.writes).toHaveLength(1);
  ascendCotton(j);
  // Real cold physical Cotton door cannot be opened with a raw ability flag.
  j.s.abilities=[];j.tick(40);expect(gate(j,59,6).isOpen(j.p)).toBe(false);j.tick(100,'right');j.stand(cotton,11);
  expect(j.x()).toBeLessThan(59);j.s.abilities=['double'];j.tick(40);
  j.until(()=>j.p.def.id===net,120,'right');j.tick(10);j.stand(net,45);
  j.until(()=>j.p.def.id===cotton,120,'left');j.tick(10);j.stand(cotton,11);
  expect(bale(j).phase).toBe('settled');expect(bale(j).earned).toBe(true);expect(j.writes).toHaveLength(1);
  const reloaded=run(deserialize(serialize(j.writes[0]!)));
  fromNet(reloaded);expect(bale(reloaded).phase).toBe('settled');expect(bale(reloaded).earned).toBe(true);
  expect(reloaded.s.coins).toBe(71);expect(reloaded.writes).toHaveLength(0);
},120000);
test('early held Up cannot catch automatically, late wet miss and interrupted haul physically retrieve; short retry earns once',()=>{
  const j=run();fromNet(j);const a=startRoll(j);rapidRun(j);
  expect(a.catchable(j.p)).toBe(false);j.tick(1,'up');
  expect(j.p.toast?.text).toBe(COTTON_WORDS.en.early);
  j.until(()=>a.catchable(j.p),180,'up');expect(a.phase).toBe('rolling');
  j.until(()=>a.baleX/TILE>=49.25,90,'up');expect(a.phase).toBe('rolling');
  j.up();expect(j.p.toast?.text).toBe(COTTON_WORDS.en.late);
  j.until(()=>a.phase==='retrieving',140);
  expect(j.p.map.at(a.baleX,a.baleY+9)).toBe(T.WATER);
  const wetX=a.baleX,wetY=a.baleY,t=j.p.roomTime;
  j.tick(8);expect(a.baleY).toBeLessThan(wetY);expect(a.baleX).toBe(wetX);
  j.until(()=>a.phase==='idle',160);expect(a.localRetry).toBe(true);expect(a.baleX/TILE).toBe(39.5);
  expect((a.baleY+11)/TILE).toBe(40);expect(j.s.flags[COTTON_PASS]).toBeUndefined();expect(j.writes).toHaveLength(0);
  console.log('wet crane return ticks',j.p.roomTime-t);
  // Actual attempted interaction during a jump over the correct catch
  // position cannot arrest the bale. No location or physics setters.
  shortRoll(j,false);j.until(()=>!j.p.player.onGround,8,'jump');j.tick(1,'up');
  expect(a.phase).toBe('rolling');expect(a.earned).toBe(false);
  j.tick(30);j.until(()=>a.phase==='retrieving',140);j.until(()=>a.phase==='idle',160);
  j.stand(cotton,43);j.until(()=>j.x()>=53.5,100,'right');
  j.until(()=>j.p.player.onGround&&j.feet()===46&&j.p.player.inWater,80);
  j.up();expect(a.phase).toBe('idle');expect(a.earned).toBe(false);expect(j.writes).toHaveLength(0);
  j.climb(50.5,44);j.climb(48.5,43);j.stand(cotton,43);
  shortRoll(j);j.tick(25,'up');expect(a.phase).toBe('pulling');expect(a.progress).toBeGreaterThan(0);expect(a.progress).toBeLessThan(1);
  j.tick(1);expect(a.phase).toBe('retrieving');expect(j.s.flags[COTTON_PASS]).toBeUndefined();
  j.until(()=>a.phase==='idle',160);expect(j.writes).toHaveLength(0);
  shortRoll(j);j.until(()=>a.phase==='settled',220,'up');
  expect(a.earned).toBe(true);expect(j.writes).toHaveLength(1);expect(j.s.coins).toBe(71);
  expect(j.p.hp).toBe(5);expect(j.p.player.air).toBe(600);
},120000);
test('real archive root and strict reciprocal link, malformed/no-visit receipt never auto-grants',()=>{
  const c=getRoom(cotton)!,n=getRoom(net)!,sp=getRoom(SPOOR_ROOM)!,w=getRoom(WAVES_ROOM)!,wi=getRoom('t_willow')!;
  const old={nest:getRoom('t_nest'),oxbow:getRoom('t_oxbow'),split:getRoom('t_split'),reed:getRoom('t_reed'),basket:getRoom('t_basket')};
  const s=slot();s.room=cotton;s.visited.push(cotton);
  expect(cottonLinked(c,n)).toBe(true);expect(cottonCrossing(n,c,'l',0,42)).toBe(true);
  expect(cottonCrossing(n,c,'l',0,39)).toBe(false);
  expect(cottonCheckpoint(s,c,n,sp,w,wi,old)).toBe(cotton);
  const missing={...n,ents:n.ents?.filter(e=>!(e.type==='gate'&&e.x===0&&e.y===40))};
  expect(cottonLinked(c,missing)).toBe(false);
  expect(cottonGateProof(c,TUGAI_COTTON_GATE,s,[59,6],c,missing)).toBe(false);
  for(const bad of [true,'1',2,-1,0,NaN]){
    s.flags[COTTON_PASS]=bad as number;expect(cottonPassEarned(s)).toBe(false);
  }
  s.flags[COTTON_PASS]=1;expect(cottonPassEarned(s)).toBe(true);
  const valid=run(s);valid.stand(cotton,11);expect(bale(valid).earned).toBe(true);expect(valid.writes).toHaveLength(0);
  const forged=slot();forged.flags[COTTON_PASS]=1;
  const j=run(forged);fromNet(j);expect(bale(j).phase).toBe('idle');expect(bale(j).earned).toBe(false);
  expect(j.s.flags[COTTON_PASS]).toBeUndefined();expect(j.writes).toHaveLength(0);
  const invalid=slot();invalid.room=cotton;invalid.visited=['v_camp',cotton];invalid.abilities=[];invalid.flags[TUGAI_COTTON_GATE]=1;
  const fallback=run(invalid);expect(fallback.p.def.id).toBe('v_camp');expect(fallback.writes).toHaveLength(1);
  for(const words of Object.values(COTTON_WORDS))for(const line of Object.values(words))
    for(const ch of line.replace('{up}','').replace(/ /g,''))expect(hasGlyph(ch),ch).toBe(true);
},120000);
