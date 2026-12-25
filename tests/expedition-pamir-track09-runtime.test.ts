import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,MovingPlatform} from '../src/game/entities/mech';
import {PamirTrackLee} from '../src/game/entities/pamir-track-lee';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {PAMIR_TRACK09_ROOM as track,PAMIR_TRACK09_GATE,PAMIR_TRACK09_LAYOUT as L,pamirTrack09Wind,pamirTrack09Lee} from '../src/world/pamir-track09-route';
import {PAMIR_TRACK08_ROOM as eight} from '../src/world/pamir-track08-route';
import {PAMIR_TRACK07_ROOM as seven} from '../src/world/pamir-track07-route';
import {PAMIR_TRACK06_ROOM as six} from '../src/world/pamir-track06-route';
import {PAMIR_TRACK05_ROOM as five} from '../src/world/pamir-track05-route';
import {PAMIR_TRACK04_ROOM as four} from '../src/world/pamir-track04-route';
import {PAMIR_TRACK03_ROOM as three} from '../src/world/pamir-track03-route';
import {PAMIR_TRACK02_ROOM as two} from '../src/world/pamir-track02-route';
import {PAMIR_TRACK_ROOM as one} from '../src/world/pamir-track-route';
import {WATCH_REAR_ROOM as rear} from '../src/world/expedition-watch-rear';
import {SNOW_BOWL_ROOM} from '../src/world/expedition-snow-bowl';
import {OBSERVATORY_BEACON_ROOM} from '../src/world/observatory-beacon-route';
import {OBSERVATORY as O} from '../src/world/observatory';
import {trackNineLinked,trackNineCrossing,trackNineGateProof,trackNineCheckpoint} from '../src/story/expedition-pamir-track-nine-route';
import {TRACK_LEE_WORDS} from '../src/story/expedition-pamir-track-nine';
import {getRoom} from '../src/world/world';
import {hasGlyph} from '../src/gfx/font';
import {buildHeroSprites} from '../src/gfx/hero';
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
type Save=ReturnType<typeof newSave>;


function slot(beacon=false):Save{
 const s=newSave();s.room=eight;s.saveId='c_roof';s.visited=['c_roof',rear,one,two,three,four,five,six,seven,eight];s.difficulty='normal';
 s.abilities=beacon?['hook','double']:['wall','swim','double','hook'];
 s.bosses=beacon?['leopard']:['dark','leopard'];s.coins=77;s.collected=['old'];
 s.flags=beacon?{[O.shutter]:1}:{'sogd_public:open':1,'design:lift':1,'design:west':1,'design:net':1};
 return s;
}
function run(s=slot(),lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(deserialize(serialize(s)))});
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
  return {p,s,writes,x,feet,status,tick,until,stand,walk,down,up,climb};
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







function trial(j:Run):PamirTrackLee{
 const a=j.p.ents.find(e=>e instanceof PamirTrackLee);
 if(!(a instanceof PamirTrackLee))throw Error('missing trial '+j.status());
 return a;
}
function carriage(j:Run):MovingPlatform{
 const b=j.p.ents.find(e=>e instanceof MovingPlatform);
 if(!(b instanceof MovingPlatform))throw Error('missing carriage '+j.status());
 return b;
}
function live(){
 return {rear:getRoom(rear),track:getRoom(one),bowl:getRoom(SNOW_BOWL_ROOM),beacon:getRoom(OBSERVATORY_BEACON_ROOM)};
}
test('exact true internal side pair, both old roots and real ownership',()=>{
 const s=slot(),n=live(),a=getRoom(eight),b=getRoom(track);
 if(!a||!b)throw Error('rooms absent');
 expect(trackNineLinked(a,b)).toBe(true);expect(trackNineCrossing(a,b,'l',-1,8)).toBe(true);expect(trackNineCrossing(b,a,'r',30,42)).toBe(true);
 expect(trackNineCrossing(b,a,'r',30,39)).toBe(false);expect(trackNineLinked(a,{...b,rows:b.rows.map((r,i)=>i===45?r.slice(0,29)+'.'+r.slice(30):r)})).toBe(false);
 const check=(s:Save)=>trackNineCheckpoint(s,n,getRoom(two),getRoom(three),getRoom(four),getRoom(five),getRoom(six),getRoom(seven),a,b);
 expect(check(s)).toBe(eight);s.visited.push(track);expect(check(s)).toBe(track);
 const alt=slot(true);alt.visited.push(track);expect(check(alt)).toBe(track);
 expect(check({...alt,visited:[one,two,three,four,five,six,seven,eight,track]})).not.toBe(track);
 for(const missing of [one,two,three,four,five,six,seven,eight])expect(check({...alt,visited:alt.visited.filter(id=>id!==missing)})).not.toBe(track);
 s.abilities=['double'];s.flags['ab:hook']=1;expect(trackNineGateProof(a,PAMIR_TRACK09_GATE,s,[0,6],a,b)).toBe(false);
 s.abilities=['hook'];s.bosses=['dark'];for(const bad of ['1',0,-1,Infinity,NaN,false]){
   s.flags['boss:leopard']=bad as number;expect(trackNineGateProof(b,PAMIR_TRACK09_GATE,s,[29,40],a,b)).toBe(false);
 }
 s.flags['boss:leopard']=true as unknown as number;expect(trackNineGateProof(b,PAMIR_TRACK09_GATE,s,[29,40],a,b)).toBe(true);
 for(const w of Object.values(TRACK_LEE_WORDS))for(const line of Object.values(w))for(const ch of line)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
},85000);
function oldDeck(j:Run):MovingPlatform{
 const b=j.p.ents.find(e=>e instanceof MovingPlatform);
 if(!(b instanceof MovingPlatform))throw Error('missing old bridge');
 return b;
}
function priorMouth(j:Run){
 j.stand(eight,28);fine(j,109.5,28);j.climb(107.5,25);fine(j,100.5,25);fine(j,97.5,28);fine(j,79.5,28);
 fine(j,76.5,30);j.down(eight,32);fine(j,63.5,32);j.climb(63.5,29);
 const d=oldDeck(j);j.until(()=>d.x>=69*TILE&&d.solid.dx>0,250);j.climb(63.5,27);
 j.tick(2);j.until(()=>j.feet()<=24.95,45,'jump');j.until(()=>j.x()<=59.5,60,'left','jump');j.stand(eight,25);
 fine(j,55.5,28);fine(j,42.5,28);j.climb(40.5,25);fine(j,31.5,25);fine(j,28.5,28);fine(j,15.5,28);
 for(const f of [26,23,20,17,14,11])j.climb(15.5,f);fine(j,7.5,11);fine(j,2.5,11);
}
function enter(j:Run){
 j.until(()=>j.p.def.id===track,90,'left');j.tick(10);j.stand(track,45);
}
function control(j:Run){
 fine(j,26.5,45);fine(j,20.5,45);j.climb(16.5,44);
 for(const f of L.shaft.treads.slice(0,-1).reverse())j.climb(15.5,f);
 fine(j,27.5,11);j.down(track,13);j.down(track,16);
 fine(j,44.5,16);j.climb(47.5,15);fine(j,51.5,16);fine(j,86.5,16);j.climb(86.5,13);j.climb(86.5,11);
 j.until(()=>j.x()<=79.2,450,'left');j.until(()=>j.p.player.body.vx>=0,90,'right');j.tick(2);
 console.log('actual control stance',j.status(),j.p.player.body.vx,'global',j.p.time,'carriage',carriage(j).t);
 j.stand(track,11);
}
function waitAtControl(j:Run){
 const a=trial(j),b=carriage(j),target=76.5*TILE;
 for(let i=0;i<1500;i++){
   const q=j.p.player,wind=a.windSample?.effective??0,error=target-q.cx,goal=Math.max(-2.3,Math.min(2.3,error*.09-wind*2.2));
   if(b.t%560<=30&&Math.abs(error)<4&&Math.abs(q.body.vx)<.45&&pamirTrack09Lee(q.cx,q.cy,b.solid.x)){console.log('actual joint launch',j.status(),j.p.time,b.t,q.body.vx);return;}
   const v=q.body.vx;j.tick(1,...(v<goal-.055?['right'] as const:v>goal+.055?['left'] as const:[]));
 }throw Error('cannot hold real control '+j.status()+' '+b.t);
}
function returnEast(j:Run){
 j.until(()=>j.x()>=86,300,'right');fine(j,87.5,11);j.down(track,13);j.down(track,16);
 fine(j,51.5,16);j.climb(48.5,15);fine(j,44.5,16);fine(j,27.5,16);j.climb(27.5,13);j.climb(27.5,11);
 fine(j,15.5,11);for(const f of L.shaft.treads.slice(1))j.down(track,f);fine(j,26.5,45);
}
function recovered(j:Run){
 j.tick(20,'right');j.until(()=>j.x()>=47.25,90,'right');
 j.tick(1,'right','jump');j.until(()=>j.x()>=47.85,50,'right','jump');j.until(()=>j.p.player.body.vx<=0,60,'left','jump');
 j.until(()=>j.p.player.onGround&&j.feet()===13,100,'jump');j.tick(1);j.until(()=>j.feet()<=10.95,45,'jump');
 j.until(()=>j.x()>=51.5,55,'right','jump');j.stand(track,11);
 j.until(()=>j.x()>=73,250,'right');j.until(()=>j.p.player.body.vx<=0,70,'left');j.tick(3);j.stand(track,11);
}
function brake(j:Run){
 const a=trial(j);j.up();expect(a.phase).toBe('armed');
 j.until(()=>j.x()<56,600,'left');const start=j.x();
 j.until(()=>j.p.player.body.vx>=0,80,'right');for(let i=0;i<20&&!a.earned;i++){j.tick(1);const x=a.windSample!;if(i<6)console.log('neutral brake',i,j.p.player.cx-x.x,j.p.player.body.vx,x.effective,x.axis,a.phase);}
 console.log('actual lee brake',j.status(),a.phase,a.protectedDistance,a.protectedTicks,a.brakeWitness,'start',start);
}
test('actual prior08 dry bypass to new09 and return; live wind sample from actual native carriage',()=>{
 const s=slot(),j=run(s);s.abilities=['hook'];priorMouth(j);enter(j);control(j);
 const a=trial(j),b=carriage(j),ox=b.solid.x,px=j.p.player.cx,py=j.p.player.cy;
 const hero=vi.spyOn(j.p.heroView,'update'),wind=vi.spyOn(j.p,'wind'),capture=vi.spyOn(a,'sampleWind');
 j.tick(1);const sample=a.windSample;
 expect(hero).toHaveBeenCalledTimes(1);expect(wind.mock.calls.length).toBeGreaterThanOrEqual(2);expect(capture).toHaveBeenCalledTimes(1);
 expect(sample).toMatchObject({x:px,y:py,time:j.p.time,carriageX:ox});
 expect(j.p.wind()).toBe(sample?.effective);expect(j.p.wind()).toBe(sample?.effective);expect(a.windSample).toEqual(sample);
 expect(capture).toHaveBeenCalledTimes(1);hero.mockRestore();wind.mockRestore();capture.mockRestore();
 expect(sample?.carriageX).toBe(ox);expect(sample?.effective).toBeCloseTo(pamirTrack09Wind(sample!.x,sample!.y,sample!.time,ox));
 expect(sample?.grounded).toBe(true);expect(a.earned).toBe(false);waitAtControl(j);brake(j);expect(a.earned).toBe(true);expect(a.protectedDistance).toBeGreaterThanOrEqual(192);j.up();returnEast(j);j.until(()=>j.p.def.id===eight,100,'right');j.tick(10);j.stand(eight,11);
},85000);
function diagnostic(x:number,boots=false,phase=0){
 const s=slot(true);s.visited.push(track);s.room=track;s.abilities=['hook'];if(boots)s.equipped=['anchor'];
 const j=run(s);j.tick(phase);j.p.player.place(x*TILE-j.p.player.body.w/2,11*TILE-j.p.player.body.h);j.tick(3);j.stand(track,11);return j;
}
test('isolated causal diagnostic actual Play same phase and equal Left60: lee vs exposed displacement and boots',()=>{
 const a=diagnostic(76.5),b=diagnostic(69.5),c=diagnostic(69.5,true);
 expect(a.p.time).toBe(b.p.time);expect(a.p.time).toBe(c.p.time);expect(carriage(a).t).toBe(carriage(b).t);
 const ax=a.p.player.cx,bx=b.p.player.cx,cx=c.p.player.cx;
 let leeA=0,leeB=0,leeC=0;
 for(let i=0;i<60;i++){
   for(const [j,which] of [[a,0],[b,1],[c,2]] as const){
     const ox=carriage(j).solid.x,px=j.p.player.cx,py=j.p.player.cy;j.tick(1,'left');const sample=trial(j).windSample!;
     expect(sample).toMatchObject({x:px,y:py,time:j.p.time});expect(j.p.wind()).toBe(sample.effective);expect(trial(j).windSample).toEqual(sample);
     expect(sample.carriageX).toBe(ox);expect(sample.effective).toBeCloseTo(pamirTrack09Wind(sample.x,sample.y,sample.time,sample.carriageX)*sample.boots);
     if(pamirTrack09Lee(sample.x,sample.y,sample.carriageX)){if(which===0)leeA++;else if(which===1)leeB++;else leeC++;}
   }
 }
 console.log('equal native displacement',ax-a.p.player.cx,bx-b.p.player.cx,cx-c.p.player.cx,leeA,leeB,leeC);
 expect(carriage(a).solid.x).toBe(carriage(b).solid.x);expect(carriage(a).t).toBe(carriage(b).t);expect(a.p.player.body.vx).toBeCloseTo(b.p.player.body.vx);
 expect(ax-a.p.player.cx).toBeGreaterThan((bx-b.p.player.cx)+40);expect(leeA).toBeGreaterThan(0);expect(leeB).toBe(0);expect(leeC).toBe(0);expect(cx-c.p.player.cx).toBeGreaterThan(bx-b.p.player.cx);
 expect(trial(c).earned).toBe(false);
},85000);
test('isolated real positive and negative braking diagnostic from legitimate archive, not direct route evidence',()=>{
 const j=diagnostic(76.5),a=trial(j),p=j.p,toast=vi.spyOn(p,'toastMsg');
 const before={coins:j.s.coins,flags:{...j.s.flags},collected:[...j.s.collected],light:p.light},count=j.writes.length;
 brake(j);expect(a.earned).toBe(true);expect(a.protectedDistance).toBeGreaterThanOrEqual(192);expect(a.brakeWitness).toBe(true);
 j.up();expect(toast).toHaveBeenCalledWith(TRACK_LEE_WORDS.en.done,expect.anything());
 expect({coins:j.s.coins,flags:j.s.flags,collected:j.s.collected,light:p.light}).toEqual(before);expect(j.writes.length).toBe(count);
 const wrong=diagnostic(76.5,false,60);brake(wrong);expect(trial(wrong).earned).toBe(false);expect(trial(wrong).protectedDistance).toBeLessThan(192);
 const boots=diagnostic(76.5,true,60);brake(boots);expect(trial(boots).earned).toBe(false);expect(trial(boots).protectedDistance).toBeLessThan(192);
 const bad=diagnostic(76.5);bad.tick(1,'up');expect(trial(bad).phase).toBe('armed');bad.until(()=>bad.p.player.onGround&&bad.feet()===15,550,'left');
 expect(trial(bad).earned).toBe(false);expect(bad.p.hp).toBe(5);
 const start=bad.p.roomTime;recovered(bad);console.log('overshoot recovery',bad.p.roomTime-start,bad.status());expect(bad.p.hp).toBe(5);expect(bad.p.roomTime-start).toBeLessThan(240);
},85000);
test('malformed or revoked existing trail proof never earns local mark, but the actual wind and walking stay active',()=>{
 for(const missing of ['hook','leopard'] as const){
   const j=diagnostic(76.5),a=trial(j);
   if(missing==='hook'){j.s.abilities=[];j.s.flags['ab:hook']=1;}
   else{j.s.bosses=[];j.s.flags['boss:leopard']='1' as unknown as number;}
   j.up();expect(a.phase).toBe('idle');j.until(()=>j.x()<56,600,'left');j.until(()=>j.p.player.body.vx>=0,80,'right');j.tick(8);
   expect(a.earned).toBe(false);expect(a.protectedDistance).toBe(0);expect(a.windSample?.effective).toBeGreaterThan(0);expect(j.feet()).toBe(11);
 }
 const j=diagnostic(76.5),a=trial(j);j.up();expect(a.phase).toBe('armed');j.tick(60,'left');expect(a.protectedDistance).toBeGreaterThan(0);
 j.s.abilities=[];j.s.flags['ab:hook']=1;j.tick(1,'left');expect(a.phase).toBe('idle');expect(a.protectedDistance).toBe(0);
},85000);
test('actual cold internal faces and archive fallback',()=>{
 const s=slot(true),j=run(s),p=j.p;s.abilities=['hook'];priorMouth(j);
 const left=gate(j,0,6);expect(left.solid.active).toBe(false);s.abilities=[];s.flags['ab:hook']=1;j.tick(4);expect(left.solid.active).toBe(true);
 j.tick(55,'left');j.stand(eight,11);expect(j.x()).toBeGreaterThan(0);
 s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;j.tick(4);expect(left.solid.active).toBe(true);
 s.bosses=['leopard'];j.tick(34);expect(left.solid.active).toBe(false);j.until(()=>p.player.x<TILE&&p.player.x+p.player.body.w>0,60,'left');
 s.abilities=[];j.tick(1);expect(left.solid.active).toBe(false);s.abilities=['hook'];enter(j);fine(j,26.5,45);
 const right=gate(j,29,40);s.bosses=[];j.tick(4);expect(right.solid.active).toBe(true);j.tick(60,'right');j.stand(track,45);expect(j.x()).toBeLessThan(29);
 s.bosses=['leopard'];j.tick(34);expect(right.solid.active).toBe(false);j.until(()=>p.player.x+p.player.body.w>29*TILE&&p.player.x<30*TILE,60,'right');
 s.abilities=[];j.tick(1);expect(right.solid.active).toBe(false);s.abilities=['hook'];j.until(()=>p.def.id===eight,100,'right');j.tick(12);j.stand(eight,11);
 const raw=deserialize(serialize(s));raw.abilities=['hook','double'];raw.room=track;const ok=run(raw);ok.stand(track,45);expect(ok.x()).toBe(26.5);
 const bad=deserialize(serialize(raw));bad.visited=bad.visited.filter(id=>id!==track);const fallback=run(bad);fallback.stand(eight,28);expect(fallback.x()).toBe(113.5);
},85000);
