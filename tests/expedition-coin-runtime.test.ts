import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,MovingPlatform,gateOpen} from '../src/game/entities/mech';
import {RuinsCoinTrial} from '../src/game/entities/ruins-coin-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize,writeSlot,loadSlot,slotSnapshot,ngPlusSave} from '../src/game/save';
import {RUINS_COIN_ROOM as coin,RUINS_COIN_LAYOUT as L,RUINS_COIN_EXIT_GATE} from '../src/world/coin-route';
import {MEASURE_PIVOT as pivot,MEASURE} from '../src/world/market-measure';
import {FANN_SCALE_ROOM as scale,scaleCheckpoint} from '../src/world/fann-scale';
import {COIN_ENTRY_FLAGS,COIN_DISCOVERY,coinAllows,coinDiscovered,coinLinked,coinCheckpoint} from '../src/story/expedition-coin-route';
import {runCoinInput} from '../src/world/coin-input';
import {getRoom} from '../src/world/world';
import {known} from '../src/ui/worldmap';
import {buildHeroSprites} from '../src/gfx/hero';
import {hasGlyph} from '../src/gfx/font';
import {COIN_WORDS} from '../src/story/expedition-coin';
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


function slot(room=pivot,receipt?:unknown):Save{
 const s=newSave();s.room=room;s.saveId='r_measure_workshop';s.visited=['r_measure_workshop',pivot];if(room!==pivot)s.visited.push(coin);if(room===scale)s.visited.push(scale);
 s.abilities=[];s.coins=71;s.collected=['old'];s.frescoes=['ruins_hall_a'];s.flags={...Object.fromEntries(COIN_ENTRY_FLAGS.map(k=>[k,1])),[MEASURE.quest]:1,'map:ruins':1};
 if(receipt!==undefined)s.flags[COIN_DISCOVERY]=receipt as number;return s;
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










function actor(j:Run):RuinsCoinTrial{const a=j.p.ents.find(e=>e instanceof RuinsCoinTrial);if(!(a instanceof RuinsCoinTrial))throw Error('missing cage '+j.status());return a;}
function oldMouth(j:Run){
 j.stand(pivot,28);j.until(()=>j.x()<=22.5,400,'left');j.stand(pivot,38);fine(j,22.5,38);j.climb(21.5,35);for(const f of [32,29,26,23,20,17,14,11])j.climb(22.5,f);
}
function enterCoin(j:Run){j.until(()=>j.p.def.id===coin,200,'left');j.tick(15);j.stand(coin,28);}
function onCage(j:Run){const p=j.p.player,s=actor(j).cage;return p.onGround&&p.body.vy>=0&&p.bottom===s.y&&p.x+p.body.w>s.x&&p.x<s.x+s.w;}
function prepare(j:Run,load=true){
 const a=actor(j);fine(j,39.5,28);j.up();fine(j,44.5,28);j.up();expect(a.checked).toEqual([true,true]);
 fine(j,32.5,28);j.up();expect(a.phase).toBe('held');
 fine(j,29.5,28);j.climb(25.5,26);fine(j,24.5,26);expect(onCage(j)).toBe(true);
 if(load){j.up();expect(a.loaded).toBe(true);expect(a.phase).toBe('riding');}
}
function crest(j:Run){const a=actor(j);j.until(()=>a.cagePhase==='aligned',100);expect([a.alignedWitness,a.phase,onCage(j)]).toEqual([true,'riding',true]);console.info('actual cage crest',j.status(),a.carriedX,a.carriedY);expect(a.carriedX).toBeGreaterThanOrEqual(96);expect(a.carriedY).toBeGreaterThanOrEqual(64);}
function bound(j:Run){const a=actor(j);j.climb(11.5,18);expect(a.phase).toBe('landed');expect(a.launchWitness).toBe(true);fine(j,10.5,18);}
function exitScale(j:Run,ledge=true){
 if(ledge){fine(j,9.5,18);j.until(()=>j.x()<=5.5,100,'left');j.tick(20);expect(j.p.player.onGround).toBe(true);}
 else{fine(j,30.5,28);j.until(()=>j.x()<=24.5,100,'left');j.stand(coin,31);fine(j,5.5,31);}
 const start=j.feet();for(const f of [...L.shaft.treads].reverse().filter(f=>f<start))j.climb(5.5,f);
 j.until(()=>j.p.def.id===scale,100,'left');j.tick(15);j.stand(scale,113);
}
function returnPivot(j:Run){fine(j,5.5,11);for(const f of [14,17,20,23,26,29,31])j.down(coin,f);fine(j,27.5,31);j.climb(27.5,29);j.climb(31.5,28);
 j.until(()=>j.p.def.id===pivot,300,'right');j.tick(15);j.stand(pivot,11);fine(j,22.5,11);for(const f of [14,17,20,23,26,29,32])j.down(pivot,f);fine(j,21.5,32);j.down(pivot,35);j.down(pivot,38);
}
function previewCount(j:Run,to:string){
 const a=(j.p as unknown as {adjacent:{cells:{room:{id:string}}[];eligible:(cell:unknown,visited:readonly string[],open:(flag:string)=>boolean,x:number,y:number)=>unknown[]}}).adjacent;
 const cell=a.cells.find(c=>c.room.id===to);return cell?a.eligible(cell,j.s.visited,f=>gateOpen(j.p,f),j.p.player.cx,j.p.player.cy).length:0;
}
function realInput(j:Run){const p=j.p,a=actor(j);return runCoinInput({player:p.player,actor:a,step:m=>{j.input.feed(m);p.update();return p.hp===5&&p.def.id===coin;}});}
test('actual Pivot→Coin complete real loaded cage and fresh read→old Scale protected middle stop→Coin→Pivot, one immediate raw receipt',()=>{
 const s=slot();writeSlot(0,s);const j=run(s,'en',0),p=j.p;
 expect(known(p,getRoom(coin)!)).toBeNull();expect(previewCount(j,coin)).toBe(0);oldMouth(j);enterCoin(j);
 expect(known(p,getRoom(coin)!)).toBe('visited');expect(coinDiscovered(s)).toBe(false);expect(previewCount(j,pivot)).toBeGreaterThan(0);expect(previewCount(j,scale)).toBe(0);
 fine(j,39.5,28);const a=actor(j),before=j.writes.length,priorFlags={...s.flags};
 expect(realInput(j),j.status()).toBe(true);expect([a.earned,a.loaded,a.checked,a.alignedWitness,a.launchWitness]).toEqual([true,true,[true,true],true,true]);
 expect([coinDiscovered(s),loadSlot(0)?.flags[COIN_DISCOVERY],j.writes.length-before]).toEqual([true,1,1]);
 expect([s.saveId,s.coins,s.collected,s.frescoes]).toEqual(['r_measure_workshop',71,['old'],['ruins_hall_a']]);expect(slotSnapshot(0)).toBeTruthy();
 expect(s.flags).toMatchObject(priorFlags);expect(s.flags[MEASURE.pin]).toBeUndefined();expect(s.flags[MEASURE.verified]).toBeUndefined();
 j.tick(100,'up');expect(j.writes.length-before).toBe(1);expect(a.cagePhase).toBe('docked');
 exitScale(j);expect(previewCount(j,coin)).toBeGreaterThan(0);fine(j,25.5,113);expect(p.ents.filter(e=>e instanceof MovingPlatform).length).toBe(5);
 // The old cage has kept its own native trajectory and old lift state.
 const lift=p.ents.find(e=>e instanceof MovingPlatform&&e.ox===13*TILE);expect(lift).toBeInstanceOf(MovingPlatform);
 if(!(lift instanceof MovingPlatform))throw Error('old Scale cage absent');
 const t=lift.t;j.tick(10);expect(lift.t-t).toBe(10);
 j.until(()=>p.def.id===coin,100,'right');j.tick(15);j.stand(coin,11);expect(actor(j).cagePhase).toBe('docked');expect(actor(j).earned).toBe(false);
 returnPivot(j);expect(s.flags[COIN_DISCOVERY]).toBe(1);expect(s.collected).toEqual(['old']);expect(s.coins).toBe(71);
},85000);
function recovery(j:Run){
 const a=actor(j),t=j.p.roomTime;j.stand(coin,31);fine(j,26.5,31);j.climb(26.5,29);
 j.until(()=>a.cagePhase==='rest',150);j.climb(25.5,26);fine(j,24.5,26);
 expect(a.loaded).toBe(true);expect(onCage(j)).toBe(true);console.info('actual lower retry',j.p.roomTime-t);expect(j.p.roomTime-t).toBeLessThan(240);j.up();expect(a.phase).toBe('riding');
}
test('actual local two measures before pickup, early and late genuine cage misses, retained load and actual retry',()=>{
 const s=slot(coin,'1'),j=run(s,'en',2),a=actor(j);writeSlot(2,s);j.stand(coin,28);fine(j,32.5,28);j.up();expect(a.phase).toBe('idle');
 fine(j,39.5,28);j.tick(30,'up');expect(a.checked).toEqual([true,false]);fine(j,32.5,28);j.up();expect(a.phase).toBe('idle');prepare(j);
 j.until(()=>a.cage.y/TILE<=23,100);j.tick(1,'left','jump');expect(a.phase).toBe('miss');j.tick(22,'left','jump');j.until(()=>j.p.player.onGround&&j.feet()===31,100,'left');expect(coinDiscovered(s)).toBe(false);recovery(j);
 crest(j);j.until(()=>a.cagePhase==='falling'&&a.cage.y/TILE>=23,100);j.tick(1,'left','jump');j.tick(22,'left','jump');j.until(()=>j.p.player.onGround&&j.feet()===31,100,'left');expect(a.phase).toBe('miss');expect(coinDiscovered(s)).toBe(false);recovery(j);
 crest(j);bound(j);const before=j.writes.length;j.up();expect([a.earned,s.flags[COIN_DISCOVERY],loadSlot(2)?.flags[COIN_DISCOVERY],j.writes.length-before]).toEqual([true,1,1,1]);
},85000);
test('actual direct white shelf via safe shaft denies; disposable preview real solution never durable or changes old flags',()=>{
 const s=slot(coin),j=run(s,'en',-1,true),p=j.p;
 j.stand(coin,28);fine(j,30.5,28);j.until(()=>j.x()<=24.5,100,'left');j.stand(coin,31);fine(j,5.5,31);for(const f of [29,26,23,20,17])j.climb(5.5,f);
 j.until(()=>j.x()>=10.5,100,'right');j.stand(coin,18);fine(j,10.5,18);j.up();expect(actor(j).earned).toBe(false);expect(coinDiscovered(s)).toBe(false);
 const k=run(slot(coin),'en',-1,true);k.stand(coin,28);fine(k,39.5,28);expect(realInput(k)).toBe(true);expect(actor(k).earned).toBe(true);expect(coinDiscovered(k.s)).toBe(false);expect(k.writes.length).toBe(0);
 expect(p.hp).toBe(5);
});
test('strict four canonical flags and raw numeric receipt, independent old Scale authority',()=>{
 const c=getRoom(coin)!,pi=getRoom(pivot)!,sc=getRoom(scale)!,n={coin:c,pivot:pi,scale:sc,workshop:getRoom('r_measure_workshop')};
 expect(coinLinked(c,pi,'pivot')).toBe(true);expect(coinLinked(c,sc,'scale')).toBe(true);const good=slot(coin,1);expect(coinCheckpoint(good,n)).toBe(coin);
 for(const k of COIN_ENTRY_FLAGS)for(const raw of [0,'1',-1,Infinity]){const bad=slot(coin);bad.flags[k]=raw as number;expect(coinAllows('pivot',bad)).toBe(false);expect(coinCheckpoint(bad,n)).not.toBe(coin);}
 for(const raw of [true,'1',2,-1,Infinity,null])expect(coinAllows('scale',slot(coin,raw))).toBe(false);
 const other=slot(coin,1);other.visited=[scale,coin];other.abilities=['swim','double'];other.bosses=['dark'];other.flags={[COIN_DISCOVERY]:1,'sogd_public:open':1,'boss:dark':1,'design:lift':1};
 expect(scaleCheckpoint(other)).toBe(scale);expect(coinCheckpoint(other,n)).toBe(coin);expect(coinAllows('pivot',other)).toBe(false);expect(coinAllows('scale',other)).toBe(true);
 other.visited=[coin];expect(coinCheckpoint(other,n)).not.toBe(coin);expect(coinDiscovered(ngPlusSave(good))).toBe(false);
});
test('actual cold entry flags and raw Scale gate, true overlap side anti-pinch and clear',()=>{
 const s=slot(),j=run(s),p=j.p;oldMouth(j);const gate0=gate(j,0,6);
 for(const k of COIN_ENTRY_FLAGS){s.flags[k]='1' as unknown as number;j.tick(4);expect(gate0.solid.active).toBe(true);j.tick(65,'left');j.stand(pivot,11);s.flags[k]=1;j.tick(45);expect(gate0.solid.active).toBe(false);}
 j.until(()=>p.player.x<16&&p.player.x+p.player.body.w>0,100,'left');s.flags[COIN_ENTRY_FLAGS[0]]=0;j.tick(1,'left');expect(gate0.solid.active).toBe(false);expect(p.def.id).toBe(pivot);
 j.tick(30,'right');j.stand(pivot,11);expect(gate0.solid.active).toBe(true);
 s.flags[COIN_ENTRY_FLAGS[0]]=1;j.tick(45);enterCoin(j);fine(j,30.5,28);j.until(()=>j.x()<=24.5,100,'left');j.stand(coin,31);fine(j,5.5,31);for(const f of [29,26,23,20,17,14,11])j.climb(5.5,f);
 for(const raw of [true,'1',2,-1,Infinity]){s.flags[COIN_DISCOVERY]=raw as number;j.tick(5);expect(gate(j,0,6).solid.active).toBe(true);expect(gateOpen(p,RUINS_COIN_EXIT_GATE)).toBe(false);}
 j.tick(40,'left');j.stand(coin,11);expect(p.def.id).toBe(coin);
},85000);
test('all localized new text has real game bitmap glyphs',()=>{for(const lang of ['ru','tg','en'] as const)for(const s of Object.values(COIN_WORDS[lang]))for(const c of s)expect(hasGlyph(c),c).toBe(true);});

test('independent real Scale root resumes Coin dry with only exact discovery exit; absent old measures do not gate the Scale return',()=>{
 const s=slot(coin,1);s.visited=[scale,coin];s.abilities=['swim','double'];s.bosses=['dark'];s.flags={[COIN_DISCOVERY]:1,'sogd_public:open':1,'boss:dark':1,'design:lift':1};
 const j=run(s),p=j.p;j.stand(coin,28);expect(actor(j).cagePhase).toBe('docked');expect(coinAllows('pivot',s)).toBe(false);
 j.tick(90,'right');expect(p.def.id).toBe(coin);expect(gate(j,59,23).solid.active).toBe(true);
 exitScale(j,false);fine(j,25.5,113);expect(p.def.id).toBe(scale);expect(p.hp).toBe(5);
 const g=gate(j,29,108);s.flags[COIN_DISCOVERY]='1' as unknown as number;j.tick(4);expect(g.solid.active).toBe(true);j.tick(40,'right');j.stand(scale,113);expect(p.def.id).toBe(scale);
 s.flags[COIN_DISCOVERY]=1;j.tick(45);expect(g.solid.active).toBe(false);j.until(()=>p.def.id===coin,100,'right');j.tick(15);j.stand(coin,11);
 expect(actor(j).cagePhase).toBe('docked');expect(actor(j).earned).toBe(false);expect(s.flags[MEASURE.left]).toBeUndefined();expect(s.flags[MEASURE.right]).toBeUndefined();expect(s.abilities).toEqual(['swim','double']);expect(p.hp).toBe(5);
});

function oldMiddle(j:Run):MovingPlatform{
 const e=j.p.ents.find(e=>e instanceof MovingPlatform&&e.ox===13*TILE);
 if(!(e instanceof MovingPlatform))throw Error('old middle cage absent');
 return e;
}
function oldRider(j:Run,e:MovingPlatform):boolean{
 const q=j.p.player;return q.bottom===e.y&&q.onGround&&q.x+q.body.w>e.x&&q.x<e.x+e.w&&q.body.vy>=0;
}
function realOldBay(){
 const j=run(slot(pivot,1));oldMouth(j);enterCoin(j);exitScale(j,false);fine(j,25.5,113);fine(j,19.125,113);return j;
}
function stableOldLip(j:Run,x:number){
 for(let i=0;i<220;i++){
  if(Math.abs(j.x()-x)<=.0625&&Math.abs(j.p.player.body.vx)<.12&&j.p.player.onGround)return;
  j.tick(1,...Math.abs(j.x()-x)<=.0625?[]:[j.x()<x?'right' as const:'left' as const]);j.tick(4);
 }
 throw Error('old lip '+j.status());
}
function settleOldRider(j:Run,e:MovingPlatform,x:number){
 for(let i=0;i<140;i++){
  if(Math.abs(j.x()-x)<.15&&Math.abs(j.p.player.body.vx)<.72&&oldRider(j,e)){j.tick(4);expect(oldRider(j,e)).toBe(true);return;}
  j.tick(1,...Math.abs(j.x()-x)<.15?[]:[j.x()<x?'right' as const:'left' as const]);
 }
 throw Error('old rider '+j.status());
}
function oldBayDeparture(j:Run,e:MovingPlatform,dir:'down'|'up'){
 settleOldRider(j,e,17.5);
 j.until(()=>oldRider(j,e)&&(dir==='up'?e.solid.dy<0&&e.y/TILE<=116:e.solid.dy>0&&e.y/TILE>=110),1200);
 j.tick(1,'right','jump');j.until(()=>j.x()>=20.5,80,'right','jump');j.stand(scale,113);fine(j,25.5,113);
}
test('real old native Scale shared lip boards upward without precise phase, reaches original upper landing and returns through real middle bay',()=>{
 const j=realOldBay(),e=oldMiddle(j);stableOldLip(j,18);
 expect(j.x()).toBeGreaterThan(17.6875);expect(j.x()).toBeLessThan(18.3125);
 // The real body's left edge overlaps the old moving deck while its
 // right edge rests on the new one-way lip. Wait for the actual lift.
 j.until(()=>oldRider(j,e)&&e.solid.dy<0&&j.feet()<113,1200);
 j.until(()=>j.x()<=16.5,100,'left');j.tick(8);expect(oldRider(j,e)).toBe(true);
 j.until(()=>oldRider(j,e)&&e.y/TILE===75,1200);expect(j.p.hp).toBe(5);
 oldBayDeparture(j,e,'down');expect(j.p.hp).toBe(5);
 j.until(()=>j.p.def.id===coin,100,'right');j.tick(15);j.stand(coin,11);
},180000);
test('real wrong old Scale board phase lands safely on original lower floor, genuine old platform reboards and returns',()=>{
 const j=realOldBay(),e=oldMiddle(j);
 const delay=(243-e.t%1010+1010)%1010;j.tick(delay);
 j.until(()=>j.x()<=16.5,100,'left');j.until(()=>j.p.player.onGround&&j.feet()===160,180);
 expect(j.p.hp).toBe(5);expect(oldRider(j,e)).toBe(false);
 // Never synthesize platform timing or body position. Wait for the
 // real original lift at its lowest point, then ordinary Jump.
 j.until(()=>e.solid.dy>0&&e.y/TILE>=157.5,1200);j.tick(1,'jump');j.tick(23,'jump');j.until(()=>oldRider(j,e),100);
 expect(j.p.hp).toBe(5);j.until(()=>j.x()>=17.25,100,'right');j.tick(8);expect(oldRider(j,e)).toBe(true);
 j.until(()=>e.solid.dy<0&&e.y/TILE<=116,600);j.tick(1,'right','jump');j.until(()=>j.x()>=20.5,65,'right','jump');j.stand(scale,113);fine(j,25.5,113);
 j.until(()=>j.p.def.id===coin,100,'right');j.tick(15);j.stand(coin,11);expect(j.p.hp).toBe(5);expect(j.s.deaths).toBe(0);
},180000);
