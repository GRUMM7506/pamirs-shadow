import {afterEach,expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {PamirMailbagTrial} from '../src/game/entities/pamir-mailbag-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize,writeSlot,loadSlot,ngPlusSave} from '../src/game/save';
import {PAMIR_MAILBAG_ROOM as mailbag,PAMIR_MAILBAG_ENTRY_GATE,PAMIR_MAILBAG_EXIT_GATE} from '../src/world/mailbag-route';
import {WATCH_BOARD_ROOM as board} from '../src/world/expedition-watch-board';
import {PAMIR_SCREE_ROOM as scree} from '../src/world/expedition-pamir-scree';
import {MAILBAG_DISCOVERY,mailbagAllows,mailbagDiscovered,mailbagLinked,mailbagCheckpoint} from '../src/story/expedition-mailbag-route';
import {runMailbagInput} from '../src/world/mailbag-input';
import {getRoom} from '../src/world/world';
import {known} from '../src/ui/worldmap';
import {buildHeroSprites,setHeroSkin} from '../src/gfx/hero';
import {hasGlyph} from '../src/gfx/font';
import {MAILBAG_WORDS} from '../src/story/expedition-mailbag';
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
function slot(room=board,receipt?:unknown):Save{
 const s=newSave();s.room=room;s.saveId='p_watch_board';s.visited=['p_back','p_turn',board];if(room!==board)s.visited.push(mailbag);if(room===scree)s.visited.push(scree);
 s.abilities=['hook'];s.bosses=['dark','leopard'];s.coins=71;s.collected=['old'];s.frescoes=['ruins_hall_a'];s.flags={p_watch_route_ready:1,p_watch_route_clear:1,pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1,p_watch_saddle_done:1,'design:bag':1,'design:rear':1};
 if(receipt!==undefined)s.flags[MAILBAG_DISCOVERY]=receipt as number;return s;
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











function actor(j:Run):PamirMailbagTrial{const a=j.p.ents.find(e=>e instanceof PamirMailbagTrial);if(!(a instanceof PamirMailbagTrial))throw Error('missing postal trial '+j.status());return a;}
function boardMouth(j:Run){j.stand(board,28);fine(j,52.5,28);for(const f of [31,34,37,40,43,45])j.down(board,f);}
function enter(j:Run){j.until(()=>j.p.def.id===mailbag,100,'right');j.tick(10);j.stand(mailbag,11);}
function lower(j:Run){fine(j,12.5,11);for(const f of [14,17,20,23,26,28])j.down(mailbag,f);fine(j,24.5,28);}
function realInput(j:Run){const p=j.p,a=actor(j);return runMailbagInput({player:p.player,actor:a,step:m=>{j.input.feed(m);p.update();return p.hp===5&&p.def.id===mailbag;},aim:()=>p.player.aimAnchor(p)});}
function launch(j:Run){
 const p=j.p,a=actor(j);j.up();expect(a.phase).toBe('ready');
 for(let i=0;i<220;i++){if(Math.abs(j.x()-26.125)<.13&&Math.abs(p.player.body.vx)<.4){j.tick(3);break;}j.tick(1,...(Math.abs(j.x()-26.125)<.13?[]:[j.x()<26.125?'right' as const:'left' as const]));}
 expect(Math.abs(j.x()-26.125)).toBeLessThan(.22);j.tick(1,'right','jump');
 j.until(()=>p.player.aimAnchor(p)!==null&&!p.player.onGround,65,'right','jump');
 j.tick(1,'right','dash');expect(p.player.state).toBe('hook');expect(a.hookWitness).toBe(true);
}
function pop(j:Run){j.until(()=>j.p.player.state==='normal',70,'right');}
function fall(j:Run){j.until(()=>j.p.player.onGround&&j.p.player.body.vy>=0,100,'right');expect([29,32]).toContain(j.feet());}
function catchLeft(j:Run){if(j.feet()===29||j.feet()===27){j.until(()=>j.x()<=38.5,180,'left');j.stand(mailbag,32);}}
function recover(j:Run){
 const p=j.p,t=p.roomTime,fromFar=j.feet()===27;catchLeft(j);const catchTime=p.roomTime;fine(j,27.5,32);j.climb(27.5,30);
 for(let i=0;i<100;i++){if(j.x()>=27.5&&j.x()<=27.75&&Math.abs(p.player.body.vx)<.12)break;j.tick(1,...(j.x()<27.5?['right' as const]:j.x()>27.75?['left' as const]:[]));}
 j.tick(2);j.until(()=>j.feet()<=27.95,45,'jump');j.until(()=>j.x()<=26.5,70,'left','jump');j.stand(mailbag,28);fine(j,24.5,28);
 console.info('actual postal retry',p.roomTime-t,'from lower catch',p.roomTime-catchTime,j.status());expect(p.roomTime-catchTime).toBeLessThan(240);if(!fromFar)expect(p.roomTime-t).toBeLessThan(240);
}
function directFar(j:Run){fine(j,26.5,28);j.until(()=>j.x()>=32.5,150,'right');j.stand(mailbag,32);fine(j,42.5,32);j.climb(42.5,29);fine(j,42.5,29);j.tick(2);j.until(()=>j.feet()<=26.95,45,'jump');j.until(()=>j.x()>=43.5,70,'right','jump');j.stand(mailbag,27);fine(j,48.5,27);}
function toScree(j:Run){
 catchLeft(j);fine(j,44.5,32);j.tick(2);j.until(()=>j.p.def.id===scree,75,'down','jump');j.tick(10);j.stand(scree,3);for(const f of [6,8,10,13])j.down(scree,f);fine(j,19.5,13);
}
function fromScree(j:Run){fine(j,14.5,13);for(const f of [10,8,6,3])j.climb(14.5,f);j.tick(2);j.until(()=>j.p.def.id===mailbag,75,'jump');j.tick(15);j.stand(mailbag,32);}
function backBoard(j:Run){recover(j);fine(j,12.5,28);for(const f of [26,23,20,17,14,11])j.climb(12.5,f);j.until(()=>j.p.def.id===board,150,'left');j.tick(10);j.stand(board,45);fine(j,52.5,45);for(const f of [43,40,37,34,31,28])j.climb(52.5,f);fine(j,55.5,28);}
test('genuine old Board→Mailbag native Hook, distinct airborne clasp, physical receiving bridge and exact immediate receipt→Scree→Mailbag→Board HP5',()=>{
 const s=slot(),j=run(s,'en',0),p=j.p;writeSlot(0,s);expect(known(p,getRoom(mailbag)!)).toBeNull();boardMouth(j);enter(j);expect(known(p,getRoom(mailbag)!)).toBe('visited');lower(j);
 const a=actor(j),before=j.writes.length,flags={...s.flags};expect(realInput(j),j.status()).toBe(true);expect([a.earned,a.launchWitness,a.hookWitness,a.popWitness,a.releaseWitness,a.bridgeWitness,a.landingWitness,a.bridge.active]).toEqual(Array(8).fill(true));
 expect([mailbagDiscovered(s),loadSlot(0)?.flags[MAILBAG_DISCOVERY],j.writes.length-before]).toEqual([true,1,1]);expect([s.saveId,s.coins,s.collected,s.frescoes]).toEqual(['p_watch_board',71,['old'],['ruins_hall_a']]);expect(s.flags).toMatchObject(flags);j.tick(60,'up');expect(j.writes.length-before).toBe(1);
 toScree(j);fromScree(j);expect(actor(j).earned).toBe(false);expect(actor(j).bridge.active).toBe(true);backBoard(j);expect(p.hp).toBe(5);expect(s.flags).toMatchObject(flags);
},85000);
test('fresh Up too early attached, held across pop, late after clasp, real misses and retry; direct far bypass denied, true preview release does not save',()=>{
 const s=slot(mailbag,'1'),j=run(s,'en',-1,true),a=actor(j);j.stand(mailbag,11);lower(j);
 launch(j);j.tick(1,'right','up');expect(a.phase).toBe('miss');pop(j);fall(j);expect(a.bridge.active).toBe(false);recover(j);
 launch(j);j.tick(1,'right','up');j.until(()=>j.p.player.state==='normal',70,'right','up');j.tick(18,'right','up');fall(j);expect(a.releaseWitness).toBe(false);recover(j);
 launch(j);pop(j);expect(a.popWitness).toBe(true);j.tick(22,'right');j.tick(1,'right','up');expect(a.phase).toBe('miss');fall(j);expect(a.bridge.active).toBe(false);recover(j);
 directFar(j);j.up();expect(a.earned).toBe(false);expect(mailbagDiscovered(s)).toBe(false);recover(j);
 expect(realInput(j),j.status()).toBe(true);expect(a.earned).toBe(true);expect(s.flags[MAILBAG_DISCOVERY]).toBe('1');expect(j.writes.length).toBe(0);
},85000);
test('actual no-owned Hook Star cold entry; lawful numeric receipt-only live Scree reciprocal no kit, earned bridge visible and real',()=>{
 const s=slot(board),j=run(s);boardMouth(j);j.s.abilities=[];setHeroSkin('star');expect(j.p.perk('starjump')).toBe(true);expect(gateOpen(j.p,PAMIR_MAILBAG_ENTRY_GATE,[59,40])).toBe(false);j.tick(60,'right');j.stand(board,45);expect(j.p.def.id).toBe(board);
 setHeroSkin('courier');const k=run(slot(mailbag,1));k.stand(mailbag,11);lower(k);k.s.abilities=[];k.s.bosses=['dark'];k.s.flags['boss:leopard']=0;
 expect(gateOpen(k.p,PAMIR_MAILBAG_EXIT_GATE,[43,33])).toBe(true);fine(k,26.5,28);k.until(()=>k.x()>=32.5,150,'right');k.stand(mailbag,32);toScree(k);fromScree(k);expect(actor(k).bridge.active).toBe(true);recover(k);expect(k.p.hp).toBe(5);expect(k.s.abilities).toEqual([]);
},85000);
test('strict exact raw receipt and owned array + canonical Leopard, independent old Scree and Board valid roots',()=>{
 const n={mailbag:getRoom(mailbag)!,board:getRoom(board)!,scree:getRoom(scree)!};
 expect(mailbagLinked(n.mailbag,n.board,'board')).toBe(true);expect(mailbagLinked(n.mailbag,n.scree,'scree')).toBe(true);
 const s=slot(mailbag,1);expect(mailbagCheckpoint(s,n)).toBe(mailbag);
 for(const kit of ['hook',null,undefined,{includes:()=>true}]){const bad=slot(mailbag);bad.abilities=kit as unknown as Save['abilities'];expect(mailbagAllows('board',bad)).toBe(false);expect(mailbagCheckpoint(bad,n)).not.toBe(mailbag);}
 for(const raw of [true,'1',2,-1,Infinity,null]){const bad=slot(mailbag,raw);expect(mailbagAllows('scree',bad)).toBe(false);}
 for(const raw of ['1',Infinity,-1,0]){const bad=slot(mailbag);bad.bosses=['dark'];bad.flags['boss:leopard']=raw as number;expect(mailbagAllows('board',bad)).toBe(false);}
 const other=slot(mailbag,1);other.visited=[scree,mailbag];expect(mailbagCheckpoint(other,n)).toBe(mailbag);other.flags[MAILBAG_DISCOVERY]=2;expect(mailbagCheckpoint(other,n)).toBe(scree);
 other.visited=[mailbag];expect(mailbagCheckpoint(other,n)).not.toBe(mailbag);expect(mailbagDiscovered(ngPlusSave(s))).toBe(false);
});
test('all localized postal label and authored western sign use native bitmap glyphs',()=>{
 for(const lang of ['ru','tg','en'] as const)for(const s of Object.values(MAILBAG_WORDS[lang]))for(const c of s)expect(hasGlyph(c),c).toBe(true);
 const sign=getRoom(mailbag)?.ents?.find(e=>e.type==='sign'&&e.x===7&&e.y===27);
 expect(sign).toBeDefined();
 for(const field of ['text','textTg','textEn'] as const){const copy=sign?.[field];expect(typeof copy).toBe('string');for(const c of String(copy))expect(hasGlyph(c),field+': '+c).toBe(true);}
});
test('actual strict side and bottom hatch AABB close when clear, overlap waits, exact receipt allows genuine reopen',()=>{
 const s=slot(mailbag,1),j=run(s),p=j.p;j.stand(mailbag,11);fine(j,5.5,11);const west=gate(j,0,6);j.tick(45);expect(west.solid.active).toBe(false);
 s.abilities=[];j.tick(4);expect(west.solid.active).toBe(true);j.tick(50,'left');j.stand(mailbag,11);expect(p.def.id).toBe(mailbag);
 s.abilities=['hook'];j.tick(45);expect(west.solid.active).toBe(false);j.until(()=>p.player.x<TILE&&p.player.cx>0,35,'left');s.abilities=[];j.tick(1);expect(west.solid.active).toBe(false);expect(p.def.id).toBe(mailbag);
 j.until(()=>p.player.x>=TILE,35,'right');j.tick(4);expect(west.solid.active).toBe(true);s.abilities=['hook'];j.tick(45);expect(west.solid.active).toBe(false);
 lower(j);fine(j,26.5,28);j.until(()=>j.x()>=32.5,150,'right');j.stand(mailbag,32);fine(j,44.5,32);
 const bottom=gate(j,43,33);s.flags[MAILBAG_DISCOVERY]='1' as unknown as number;j.tick(4);expect(bottom.solid.active).toBe(true);j.down(mailbag,33);j.climb(44.5,32);
 s.flags[MAILBAG_DISCOVERY]=1;j.tick(45);expect(bottom.solid.active).toBe(false);j.tick(2);j.until(()=>p.player.bottom>33*TILE&&p.player.y<34*TILE,30,'down','jump');s.flags[MAILBAG_DISCOVERY]=2;j.tick(1);expect(bottom.solid.active).toBe(false);expect(p.def.id).toBe(mailbag);
 // The strict crossing rollback cannot send a malformed receipt outward.
 // Restore the real receipt while still overlapped, then genuine descent.
 s.flags[MAILBAG_DISCOVERY]=1;j.tick(45);if(p.def.id===mailbag){j.tick(2);j.until(()=>p.def.id===scree,75,'down','jump');}
 j.tick(15);j.stand(scree,3);expect(p.hp).toBe(5);
},85000);
