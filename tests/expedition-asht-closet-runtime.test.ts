import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {AshtClosetTrial} from '../src/game/entities/asht-closet-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize,writeSlot,loadSlot,slotSnapshot,ngPlusSave} from '../src/game/save';
import {ASHT_CLOSET_ROOM as closet,ASHT_CLOSET_LAYOUT as L,ASHT_CLOSET_EXIT_GATE} from '../src/world/asht-closet-route';
import {STAIRS_ROOM as stairs} from '../src/world/expedition-home-stairs';
import {ASHT_SALT_ROOM as salt} from '../src/world/asht-salt-route';
import {closetAllows,closetDiscovered,closetLinked,closetCheckpoint,CLOSET_DISCOVERY} from '../src/story/expedition-asht-closet-route';
import {runClosetInput} from '../src/world/asht-closet-input';
import {pickTalk} from '../src/game/entities/npcs';
import {getRoom} from '../src/world/world';
import {known} from '../src/ui/worldmap';
import {buildHeroSprites} from '../src/gfx/hero';
import {hasGlyph} from '../src/gfx/font';
import {CLOSET_UMED_LINES} from '../src/story/expedition-asht-closet';
import {CLOSET_WORDS} from '../src/story/expedition-asht-closet';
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


function slot(room=stairs,receipt?:unknown):Save{
 const s=newSave();s.room=room;s.saveId='l_cave';s.visited=['l_cave','l_home_kitchen',stairs];if(room!==stairs)s.visited.push(closet);if(room===salt)s.visited.push(salt);
 s.abilities=['light','swim'];s.coins=71;s.collected=['old'];s.flags={l_home_kitchen_seen:1,'q:flooded_home':1,'talk:u1':1,'q:asht_water':2};if(receipt!==undefined)s.flags[CLOSET_DISCOVERY]=receipt as number;return s;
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








function actor(j:Run):AshtClosetTrial{
 const a=j.p.ents.find(e=>e instanceof AshtClosetTrial);if(!(a instanceof AshtClosetTrial))throw Error('missing chest '+j.status());return a;
}
function oldMouth(j:Run){
 j.stand(stairs,8);j.until(()=>j.x()<=49.5,100,'left');j.until(()=>j.p.player.cy/TILE>=9.6,100,'down');j.until(()=>j.x()<=21.5,350,'left');
 j.until(()=>j.p.player.cy/TILE<=6.8,120,'up');j.until(()=>j.x()<=19.5,100,'left','up');j.until(()=>j.p.player.onGround&&j.feet()===8&&!j.p.player.inWater,100);
 j.walk(12.5);j.stand(stairs,11);fine(j,15.5,11);for(const f of [8,6])j.climb(15.5,f);j.climb(14.5,3);
}
function enterCloset(j:Run){j.tick(2);j.until(()=>j.p.def.id===closet,100,'jump');j.tick(25);j.stand(closet,31);}
function riseShore(j:Run){fine(j,54.5,31);j.climb(54.5,28);j.climb(54.5,26);j.tick(2);j.until(()=>j.feet()<=23.95,45,'jump');j.until(()=>j.x()<=50.5,65,'left','jump');j.stand(closet,24);fine(j,51.5,24);}
function riseChest(j:Run){fine(j,23.5,24);j.climb(22.5,21);fine(j,20.5,21);}
function upper(j:Run){fine(j,14.5,21);for(const f of [18,15,12,9,6,3])j.climb(14.5,f);}
function descendToStairs(j:Run){for(const f of [6,9,12,15,18,21])j.down(closet,f);j.climb(20.5,21);j.until(()=>j.x()>=24.5,100,'right');j.stand(closet,24);
 j.until(()=>j.x()>=55.5,350,'right');j.stand(closet,26);j.down(closet,28);j.down(closet,31);fine(j,44.5,31);j.tick(2);j.until(()=>j.p.def.id===stairs,100,'down','jump');j.tick(30);j.stand(stairs,3);}
function previewCount(j:Run,to:string){
 const a=(j.p as unknown as {adjacent:{cells:{room:{id:string}}[];eligible:(cell:unknown,visited:readonly string[],open:(flag:string)=>boolean,x:number,y:number)=>unknown[]}}).adjacent;
 const cell=a.cells.find(c=>c.room.id===to);return cell?a.eligible(cell,j.s.visited,f=>gateOpen(j.p,f),j.p.player.cx,j.p.player.cy).length:0;
}
test('actual old wet stairs→hidden room→real Charog+breath+chest→Salt→reverse, one raw immediate save',()=>{
 const s=slot();writeSlot(0,s);const j=run(s,'en',0),p=j.p;
 expect(known(j.p,getRoom(closet)!)).toBeNull();
 expect(previewCount(j,closet)).toBe(0);
 oldMouth(j);enterCloset(j);expect(s.visited).toContain(closet);expect(closetDiscovered(s)).toBe(false);
 expect(previewCount(j,stairs)).toBeGreaterThan(0);expect(previewCount(j,salt)).toBe(0);
 riseShore(j);const a=actor(j),writes=j.writes.length;
 expect(runClosetInput({player:p.player,actor:a,map:p.map,step:m=>{j.input.feed(m);p.update();return p.hp===5&&p.def.id===closet;}}),j.status()).toBe(true);
 expect([a.hingeWitness,a.submergedWitness,a.bubbleWitness,a.earned]).toEqual([true,true,true,true]);
 expect(j.writes.length-writes).toBe(1);expect(loadSlot(0)?.flags[CLOSET_DISCOVERY]).toBe(1);
 expect([s.saveId,s.coins,s.collected]).toEqual(['l_cave',71,['old']]);expect(slotSnapshot(0)).toBeTruthy();j.tick(100,'up');expect(j.writes.length-writes).toBe(1);
 upper(j);j.tick(2);j.until(()=>p.def.id===salt,100,'jump');j.tick(30);j.stand(salt,49);fine(j,18.5,49);
 expect(previewCount(j,closet)).toBeGreaterThan(0);
 // The actual service shaft avoids the old live wolf and preserves the
 // hidden purse and vessel below their original hard floor.
 fine(j,5.5,49);for(const f of [...L.saltShaft.treads].reverse())j.climb(5.5,f);
 fine(j,8.5,31);expect(p.hp).toBe(5);expect(s.collected).toEqual(['old']);
 fine(j,5.5,31);for(const f of [...L.saltShaft.treads.slice(1),49])j.down(salt,f);
 fine(j,14.5,49);j.tick(2);j.until(()=>p.def.id===closet,100,'down','jump');j.tick(30);j.stand(closet,3);expect(actor(j).earned).toBe(false);expect(closetDiscovered(s)).toBe(true);descendToStairs(j);
 expect(s.flags[CLOSET_DISCOVERY]).toBe(1);expect(s.collected).toEqual(['old']);
});
test('direct real dry chest does not earn, Light-only safe dry route and false lighting does not count',()=>{
 const s=slot();const j=run(s,'en',-1,true);oldMouth(j);s.abilities=['light'];enterCloset(j);
 j.stand(closet,31);riseShore(j);const a=actor(j);j.tick(40,'light');expect(a.hingeWitness).toBe(false);
 j.tick(1,'left');j.tick(6);j.tick(26,'light');expect(a.hingeWitness).toBe(true);
 riseChest(j);j.up();expect(a.earned).toBe(false);expect(closetDiscovered(s)).toBe(false);expect(j.p.player.air).toBe(600);
});
test('strict gate proof and old rooted archival fallback; malformed receipt cannot open',()=>{
 const c=getRoom(closet)!,st=getRoom(stairs)!,sa=getRoom(salt)!;
 expect(closetLinked(c,st,'stairs')).toBe(true);expect(closetLinked(c,sa,'salt')).toBe(true);
 const n={closet:c,stairs:st,salt:sa};
 const s=slot(closet,1);expect(closetCheckpoint(s,n)).toBe(closet);
 for(const raw of [true,'1',2,-1,Infinity,null]){const bad=slot(closet,raw);expect(closetAllows('salt',bad)).toBe(false);}
 for(const raw of [0,'1',-1,Infinity]){const bad=slot(closet);bad.flags.l_home_kitchen_seen=raw as number;expect(closetAllows('stairs',bad)).toBe(false);expect(closetCheckpoint(bad,n)).toBe('l_cave');}
 const bad=slot(closet);bad.visited=[closet];expect(closetCheckpoint(bad,n)).toBe('l_cave');expect(closetAllows('stairs',bad)).toBe(true);
 expect(closetDiscovered(ngPlusSave(s))).toBe(false);
});
test('actual low oxygen restores in real bell; partial proof resets and final chest remains explicit',()=>{
 const s=slot(closet,'1');const j=run(s,'en',2),p=j.p;writeSlot(2,s);
 j.stand(closet,31);riseShore(j);const a=actor(j);
 j.tick(1,'left');j.tick(6);j.tick(12,'light');j.tick(3);expect(a.hingeWitness).toBe(false);j.tick(26,'light');expect(a.hingeWitness).toBe(true);
 j.until(()=>j.x()>=55.5,120,'right');j.stand(closet,26);j.down(closet,28);j.down(closet,31);fine(j,42.5,31);
 j.until(()=>j.x()<=39.5,100,'left','down');const cy=()=>p.player.cy/TILE;
 function swim(right:boolean,to:number){
  for(let i=0;i<350&&(right?j.x()<to:j.x()>to);i++){
   j.tick(1,right?'right':'left',...(cy()<28.4?['down' as const]:cy()>29.3?['up' as const]:[]));
  }expect(right?j.x()>=to:j.x()<=to,j.status()).toBe(true);
 }
 swim(false,20.5);j.tick(1);j.until(()=>p.player.air<=60,700,'down');expect(a.submergedWitness).toBe(true);
 let low=p.player.air;
 for(let i=0;i<200&&p.player.air<600;i++){j.tick(1,'up');low=Math.min(low,p.player.air);}
 expect(low).toBeGreaterThan(0);expect([p.player.air,a.bubbleWitness,p.hp]).toEqual([600,true,5]);
 j.until(()=>cy()>=28.4,100,'down');swim(true,41.5);j.stand(closet,31);riseShore(j);riseChest(j);
 expect(s.flags[CLOSET_DISCOVERY]).toBe('1');const writes=j.writes.length;j.up();
 expect([a.earned,s.flags[CLOSET_DISCOVERY],j.writes.length-writes,loadSlot(2)?.flags[CLOSET_DISCOVERY]]).toEqual([true,1,1,1]);
 const resumed=run(loadSlot(2)!,'en',2);expect(resumed.s.flags[CLOSET_DISCOVERY]).toBe(1);
 console.info('actual low oxygen',low);
});
test('native physical cold gates and actual AABB overlap closure',()=>{
 const s=slot(closet,1),j=run(s,'en',-1),p=j.p;
 j.stand(closet,31);expect(gate(j,43,33).solid.active).toBe(false);
 s.abilities=['swim'];j.tick(40);expect(gate(j,43,33).solid.active).toBe(true);
 s.abilities=['swim','light'];j.tick(40);expect(gate(j,43,33).solid.active).toBe(false);
 // The roof is far above the body, even if X is aligned. Closing must
 // be based on true AABB, not the old X-only anti-pinch condition.
 riseShore(j);riseChest(j);upper(j);s.flags[CLOSET_DISCOVERY]='1' as unknown as number;j.tick(40);
 expect(gate(j,13,0).solid.active).toBe(true);expect(gateOpen(p,ASHT_CLOSET_EXIT_GATE)).toBe(false);
 j.tick(40,'jump');j.stand(closet,3);
 s.flags[CLOSET_DISCOVERY]=1;j.tick(45);expect(gate(j,13,0).solid.active).toBe(false);
 j.until(()=>p.player.y<TILE&&p.player.bottom>0,35,'jump');
 s.flags[CLOSET_DISCOVERY]=2;j.tick(1,'jump');expect(gate(j,13,0).solid.active).toBe(false);expect(p.def.id).toBe(closet);
 j.stand(closet,3);j.tick(4);expect(gate(j,13,0).solid.active).toBe(true);
});
test.each(['ru','tg','en'] as const)('Umed optional scarf dialogue leaves all older priorities and rewards, %s',lang=>{
 const s=slot('a_camp',1);s.visited.push('a_camp');const j=run(s,lang);
 expect(j.p.def.id).toBe('a_camp');const old=serialize(s);
 expect(pickTalk(j.p,'umed')).toMatchObject({key:null,lines:CLOSET_UMED_LINES[lang]});
 expect(pickTalk(j.p,'umed').gift).toBeUndefined();expect(serialize(s)).toBe(old);
 s.flags['talk:u1']=0;expect(pickTalk(j.p,'umed').key).toBe('talk:u1');
 s.flags['talk:u1']=1;s.flags['q:asht_water']=1;s.flags.a_water_flowing=1;
 expect(pickTalk(j.p,'umed').key).toBe('talk:q_asht_water_done');expect(pickTalk(j.p,'umed').gift).toBeDefined();
 for(const str of Object.values(CLOSET_WORDS[lang]))for(const c of str)expect(hasGlyph(c),c).toBe(true);
 for(const [,str] of CLOSET_UMED_LINES[lang])for(const c of str)expect(hasGlyph(c),c).toBe(true);
});
