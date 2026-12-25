import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {VarzobLinenTrial,VarzobLinenSheetCue} from '../src/game/entities/varzob-linen-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize,writeSlot,loadSlot,slotSnapshot,ngPlusSave} from '../src/game/save';
import {VARZOB_LINEN_ROOM as linen,VARZOB_LINEN_LAYOUT as L,VARZOB_LINEN_ENTRY_GATE,VARZOB_LINEN_EXIT_GATE} from '../src/world/linen-route';
import {MILL_DRYING_ROOM as drying} from '../src/world/expedition-mill-drying';
import {MILL_ROOF_ROOM as roof} from '../src/world/expedition-mill-roof';
import {MILL_DRIVE_ROOM as drive} from '../src/world/expedition-mill-drive';
import {linenAllows,linenDiscovered,linenLinked,linenCrossing,linenGateProof,linenCheckpoint,linenRoofResume,LINEN_DISCOVERY} from '../src/story/expedition-linen-route';
import {replayLinen} from '../src/world/linen-replay';
import {runLinenInput} from '../src/world/linen-input';
import {parseRoom} from '../src/world/room';
import {getRoom} from '../src/world/world';
import {known,roomInfos} from '../src/ui/worldmap';
import {buildHeroSprites} from '../src/gfx/hero';
import {hasGlyph} from '../src/gfx/font';
import {LINEN_WORDS} from '../src/story/expedition-linen';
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


function slot(room=drying,receipt?:unknown):Save{
 const s=newSave();s.room=room;s.saveId='v_camp';s.visited=['v_camp',drive,drying];if(room!==drying)s.visited.push(linen);if(room===roof)s.visited.push(roof);
 s.abilities=['double'];s.coins=71;s.collected=['old'];s.flags={mill_clutch:1,mill_brake:1,'q:mill_flour':2,'map:varzob':1};if(receipt!==undefined)s.flags[LINEN_DISCOVERY]=receipt as number;return s;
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







function actor(j:Run):VarzobLinenTrial{
 const a=j.p.ents.find(e=>e instanceof VarzobLinenTrial);if(!(a instanceof VarzobLinenTrial))throw Error('missing cloth '+j.status());return a;
}
function grounding(j:Run,f:number){return j.p.player.onGround&&j.p.player.body.vy>=0&&j.feet()===f;}
function oldMouth(j:Run){
 j.stand(drying,28);j.until(()=>j.x()>=12.25,150,'right');j.tick(30);j.stand(drying,34);fine(j,13.5,34);
 for(const f of [31,28,25,22,20])j.climb(14.5,f);
}
function enterLinen(j:Run){j.tick(1);j.until(()=>j.p.def.id===linen,65,'jump');j.tick(10);j.stand(linen,31);}
function pickup(j:Run){
 fine(j,54.5,31);fine(j,49.5,31);j.climb(49.5,29);j.tick(2);j.until(()=>j.feet()<=26.95,45,'jump');j.until(()=>j.x()<=45.5,70,'left','jump');j.stand(linen,27);fine(j,44.5,27);
}
function upper(j:Run,fromRead=false){
 if(fromRead){fine(j,18.5,16);j.climb(15.5,15);fine(j,14.5,15);for(const f of [12,9,6,3])j.climb(14.5,f);return;}
 fine(j,14.5,31);for(const f of [...L.shaft.treads].reverse())j.climb(14.5,f);
}
function exitRoof(j:Run){j.tick(1);j.until(()=>j.p.def.id===roof,70,'jump');j.tick(10);j.stand(roof,32);}
function enterFromRoof(j:Run){fine(j,134.5,32);j.tick(1);j.until(()=>j.p.def.id===linen,70,'down','jump');j.tick(10);j.stand(linen,3);}
function returnDrying(j:Run){for(const f of L.shaft.treads.slice(1))j.down(linen,f);j.down(linen,31);fine(j,14.5,31);j.until(()=>j.x()>=43.5,300,'right');fine(j,44.5,31);j.tick(1);j.until(()=>j.p.def.id===drying,80,'down','jump');j.tick(10);j.stand(drying,20);}
function previewCount(j:Run,to:string){
 const a=(j.p as unknown as {adjacent:{cells:{room:{id:string}}[];eligible:(cell:unknown,visited:readonly string[],open:(flag:string)=>boolean,x:number,y:number)=>unknown[]}}).adjacent;
 const cell=a.cells.find(c=>c.room.id===to);return cell?a.eligible(cell,j.s.visited,f=>gateOpen(j.p,f),j.p.player.cx,j.p.player.cy).length:0;
}
function neighbors(){return {linen:getRoom(linen),drying:getRoom(drying),roof:getRoom(roof),drive:getRoom(drive)};}
function solve(j:Run){
 const a=actor(j),count=j.writes.length,q=j.p.player;let state='';
 const ok=runLinenInput({player:q,actor:a,step:m=>{j.input.feed(m);j.p.update();if(a.phase!==state){state=a.phase;console.log('native linen',state,j.status(),a.nearSolid.x/TILE,a.nearSolid.y/TILE,a.farSolid.y/TILE);}return j.p.hp===5&&j.p.def.id===linen;}});
 expect(ok,j.status()+' '+a.phase).toBe(true);expect(a.earned&&a.loaded&&a.clapWitness&&a.farWitness&&a.doubleWitness).toBe(true);
 return count;
}

test('exact hidden physical pairs and strict raw branch proof, valid actual prior Drying archives only',()=>{
 const n=neighbors(),a=n.linen!,b=n.drying!,c=n.roof!;const s=slot(linen);
 expect(a.secret).toBe(true);expect(linenLinked(a,b,'drying')).toBe(true);expect(linenLinked(a,c,'roof')).toBe(true);
 for(const [from,to,branch,dir,x,y] of [[b,a,'drying','u',14,16],[a,b,'drying','d',44,34],[a,c,'roof','u',14,-1],[c,a,'roof','d',134,34]] as const){expect(linenCrossing(from,to,branch,dir,x,y)).toBe(true);expect(linenCrossing(from,to,branch,dir,x+4,y)).toBe(false);}
 expect(linenAllows('drying',s)).toBe(true);expect(linenAllows('roof',s)).toBe(false);expect(linenCheckpoint(s,n)).toBe(linen);expect(linenLinked({...a,secret:false},b,'drying')).toBe(false);
 for(const value of [0,-1,'1',Infinity,NaN] as const){const bad=slot(linen);bad.flags.mill_clutch=value as number;expect(linenGateProof(b,VARZOB_LINEN_ENTRY_GATE,bad,[13,17],a,b,c)).toBe(false);bad.flags.mill_clutch=1;bad.flags.mill_brake=value as number;expect(linenAllows('drying',bad)).toBe(false);}
 for(const value of [0,-1,'1',true,2,Infinity,NaN] as const){s.flags[LINEN_DISCOVERY]=value as number;expect(linenGateProof(c,VARZOB_LINEN_EXIT_GATE,s,[133,33],a,b,c)).toBe(false);}
 const earned=slot(roof,1);expect(linenRoofResume(earned,n)).toEqual(L.roofSafe);expect(linenRoofResume({...earned,visited:[roof,linen]},n)).toBeUndefined();expect(linenRoofResume({...earned,flags:{...earned.flags,[LINEN_DISCOVERY]:2}},n)).toBeUndefined();expect(linenDiscovered(ngPlusSave(earned))).toBe(false);
 expect(roomInfos().get(linen)?.save).toBe(false);
});
test('actual Drying entry→loaded cloth and two native moving supports→immediate map receipt→Double-only Roof and actual return',()=>{
 const s=slot();writeSlot(0,s);const j=run(s,'en',0);expect(known(j.p,getRoom(linen)!)).toBeNull();expect(j.p.ents.filter(e=>e instanceof VarzobLinenSheetCue)).toHaveLength(1);
 oldMouth(j);expect(previewCount(j,linen)).toBe(0);enterLinen(j);expect(known(j.p,getRoom(linen)!)).toBe('visited');expect(linenDiscovered(s)).toBe(false);expect(loadSlot(0)?.flags[LINEN_DISCOVERY]).toBeUndefined();pickup(j);
 const before=slotSnapshot(0).save,coins=s.coins,collected=[...s.collected],saveId=s.saveId,light=j.p.light,count=solve(j);
 expect(linenDiscovered(s)).toBe(true);expect(loadSlot(0)?.flags[LINEN_DISCOVERY]).toBe(1);expect(slotSnapshot(0).save).not.toBe(before);expect(j.writes.length).toBe(count+1);j.up();expect(j.writes.length).toBe(count+1);
 upper(j,true);expect(previewCount(j,roof)).toBe(0);exitRoof(j);expect(j.p.save.abilities).toEqual(['double']);expect(j.p.ents.filter((e):e is Gate=>e instanceof Gate&&e.flag==='all:ab:wall,ab:swim').every(e=>!e.isOpen(j.p))).toBe(true);
 const imported=deserialize(serialize(s));imported.room=roof;writeSlot(1,imported);const resume=run(loadSlot(1)!,'en',1);resume.stand(roof,32);expect(resume.x()).toBe(138.5);expect(resume.s.saveId).toBe(saveId);
 enterFromRoof(j);expect(previewCount(j,roof)).toBeGreaterThan(0);returnDrying(j);expect(previewCount(j,linen)).toBeGreaterThan(0);expect([s.flags[LINEN_DISCOVERY],s.coins,s.collected,s.saveId,j.p.light]).toEqual([1,coins,collected,saveId,light]);
},85000);
test('production replay only genuine load/phase/actual Double, rejects missing ability/mutated supports and mount',()=>{
 const d=getRoom(linen)!;expect(replayLinen(d,parseRoom(d).map,new Set(['double']))).toBe(true);expect(replayLinen(d,parseRoom(d).map,new Set())).toBe(false);
 for(const [x,y] of [[L.launch[0],L.launch[2]],[L.ledge[0],L.ledge[2]],[L.near[0],L.near[2]],[L.far[0],L.far[2]]] as const){const ch=d.rows[y]?.[x]==='.'?'#':'.';const bad={...d,rows:d.rows.map((r,i)=>i===y?r.slice(0,x)+ch+r.slice(x+1):r)};expect(replayLinen(bad,parseRoom(bad).map,new Set(['double']))).toBe(false);}
 const bad={...d,ents:d.ents?.filter(e=>e.type!=='varzobLinenTrial')};expect(replayLinen(bad,parseRoom(bad).map,new Set(['double']))).toBe(false);
});

function diagnostic(room=linen,receipt?:unknown,slotId=-1,preview=false){
 const s=slot(room,receipt);if(slotId>=0)writeSlot(slotId,s);const j=run(s,'en',slotId,preview);j.stand(room,room===linen?31:32);return j;
}
function toGround(j:Run,target:number,ok:()=>boolean){
 for(let i=0;i<240;i++){
  const close=Math.abs(j.x()-target)<.15;if(close&&ok()){j.tick(4);return;}
  j.tick(1,...(close?[]:[j.x()<target?'right' as const:'left' as const]));
 }throw Error('fine dynamic '+target+' '+j.status());
}
function jumpDynamic(j:Run,target:number,ok:()=>boolean){
 j.tick(2);for(let i=0;i<100;i++){
  const close=Math.abs(j.x()-target)<.15;if(i>0&&close&&ok()){j.tick(4);return;}
  const keys:Action[]=close?[]:[j.x()<target?'right':'left'];if(i<24)keys.push('jump');j.tick(1,...keys);
 }throw Error('jump dynamic '+target+' '+j.status());
}
function onCloth(j:Run,which:'near'|'far'){
 const a=actor(j),s=which==='near'?a.nearSolid:a.farSolid,q=j.p.player;
 return q.onGround&&q.body.vy>=0&&q.bottom===s.y&&q.x+q.body.w>s.x&&q.x<s.x+s.w;
}
function load(j:Run,wait=true){
 const a=actor(j);j.up();expect(a.phase).toBe('held');expect(a.loaded).toBe(false);fine(j,41.5,27);jumpDynamic(j,36.5,()=>onCloth(j,'near'));j.up();expect(a.loaded).toBe(true);
 if(wait){j.until(()=>a.phase==='ready',100);expect(a.clapWitness).toBe(true);expect(a.nearSolid.x).toBe(30*TILE);expect(a.nearSolid.y).toBe(24*TILE);}
}
function boardFar(j:Run){const a=actor(j);toGround(j,30.5,()=>onCloth(j,'near'));jumpDynamic(j,26.5,()=>onCloth(j,'far'));expect(a.phase).toBe('far');toGround(j,24.5,()=>onCloth(j,'far'));}
function crestDouble(j:Run,early=21){const a=actor(j);j.until(()=>a.farPhase==='crest'&&onCloth(j,'far'),150);j.tick(1,'jump');j.tick(early,'jump');j.tick(1);j.tick(1,'jump');
 if(early===21){expect(a.doubleWitness).toBe(true);j.until(()=>j.feet()<=15.95,35,'jump');j.until(()=>j.x()<=20.5,65,'left','jump');j.until(()=>grounding(j,16),90,'jump');fine(j,20.5,16);expect(a.phase).toBe('landed');}}

test('actual direct maintenance shelf and fresh Up cannot grant a discovery or slot write',()=>{
 const j=diagnostic(linen,undefined,2),a=actor(j);fine(j,14.5,31);for(const f of [30,27,24,21,18,15])j.climb(14.5,f);fine(j,16.5,15);j.climb(20.5,16);fine(j,20.5,16);
 const count=j.writes.length,before=slotSnapshot(2).save;j.up();expect(a.phase).toBe('idle');expect(linenDiscovered(j.s)).toBe(false);expect(j.writes.length).toBe(count);expect(slotSnapshot(2).save).toBe(before);
},85000);
test('unowned or malformed local proof does not pick up, preview genuine completion never writes durable receipt',()=>{
 const j=diagnostic();pickup(j);const a=actor(j);j.s.abilities=[];j.s.flags['ab:double']=1;j.up();expect(a.phase).toBe('idle');j.s.abilities=['double'];j.s.flags.mill_brake='1' as unknown as number;j.up();expect(a.phase).toBe('idle');
 const preview=diagnostic(linen,undefined,-1,true);pickup(preview);const count=solve(preview);expect(actor(preview).earned).toBe(true);expect(linenDiscovered(preview.s)).toBe(false);expect(preview.writes.length).toBe(count);
},85000);
test('actual malformed imported receipt remains cold until true loaded read, only exact numeric1 after genuine action',()=>{
 const j=diagnostic(linen,'1',2),a=actor(j);pickup(j);expect(a.earned).toBe(false);const count=solve(j);expect(linenDiscovered(j.s)).toBe(true);expect(loadSlot(2)?.flags[LINEN_DISCOVERY]).toBe(1);expect(j.writes.length).toBe(count+1);
},85000);
test('actual cold Drying hatch, Linen roof closed before task and forged gate proof, true overlap anti-pinch',()=>{
 const s=slot(),j=run(s);oldMouth(j);const entry=gate(j,13,17);
 for(const missing of ['mill_clutch','mill_brake'] as const){s.flags[missing]='1' as unknown as number;j.tick(4);expect(entry.solid.active).toBe(true);j.tick(40,'jump');j.stand(drying,20);s.flags[missing]=1;j.tick(40);}
 s.abilities=[];s.flags['ab:double']=1;j.tick(4);expect(entry.solid.active).toBe(true);s.abilities=['double'];j.tick(45);expect(entry.solid.active).toBe(false);enterLinen(j);upper(j);
 const exit=gate(j,13,0);for(const malformed of [0,-1,2,true,'1',Infinity,NaN] as const){s.flags[LINEN_DISCOVERY]=malformed as number;j.tick(4);expect(exit.solid.active).toBe(true);expect(gateOpen(j.p,VARZOB_LINEN_EXIT_GATE)).toBe(false);}
 j.tick(40,'jump');j.stand(linen,3);s.flags[LINEN_DISCOVERY]=1;j.tick(45);expect(exit.solid.active).toBe(false);
 j.until(()=>j.p.player.y<TILE&&j.p.player.bottom>0,35,'jump');s.flags[LINEN_DISCOVERY]=2;j.tick(1,'jump');expect(exit.solid.active).toBe(false);expect(j.p.def.id).toBe(linen);j.stand(linen,3);j.tick(4);expect(exit.solid.active).toBe(true);
 s.flags[LINEN_DISCOVERY]=1;j.tick(45);exitRoof(j);const roofExit=gate(j,133,33);s.flags[LINEN_DISCOVERY]=0;j.tick(4);expect(roofExit.solid.active).toBe(true);j.tick(30,'down','jump');j.stand(roof,33);expect(j.p.def.id).toBe(roof);
 s.flags[LINEN_DISCOVERY]=1;j.tick(45);if(j.p.def.id!==linen)enterFromRoof(j);else j.stand(linen,3);
},85000);

function recoverLoaded(j:Run){
 const a=actor(j),t=j.p.roomTime;
 if(j.feet()!==31){for(let i=0;i<90&&!grounding(j,31);i++)j.tick(1,'down','jump');}
 j.stand(linen,31);fine(j,28.5,31);j.climb(28.5,28);j.climb(28.5,26);jumpDynamic(j,31.5,()=>onCloth(j,'near'));toGround(j,31.5,()=>onCloth(j,'near'));
 console.log('loaded actual recovery',j.p.roomTime-t,j.status(),a.phase);expect(j.p.roomTime-t).toBeLessThan(240);expect(a.loaded).toBe(true);
}
test('actual departure before flap cannot advance; true local re-clap then low far trough miss and retained load retry',()=>{
 const j=diagnostic(),a=actor(j);pickup(j);load(j,false);j.until(()=>j.x()>=39.5,80,'right');j.tick(35);if(j.feet()===29)j.down(linen,31);j.stand(linen,31);
 j.until(()=>a.nearStage==='settled',100);expect(a.phase).toBe('miss');expect(a.clapWitness).toBe(false);expect(a.loaded).toBe(true);recoverLoaded(j);j.up();expect(a.phase).toBe('loaded');j.until(()=>a.phase==='ready',100);expect(a.clapWitness).toBe(true);
 boardFar(j);j.until(()=>a.farPhase==='trough'&&onCloth(j,'far'),150);j.tick(1,'jump');j.tick(21,'jump');j.tick(1);j.tick(1,'jump');expect(a.phase).toBe('miss');
 j.until(()=>j.x()<=22.5,65,'left','jump');j.until(()=>grounding(j,31),110);expect(linenDiscovered(j.s)).toBe(false);expect(a.loaded&&a.clapWitness).toBe(true);recoverLoaded(j);j.up();expect(a.phase).toBe('ready');boardFar(j);
 crestDouble(j,8);expect(a.phase).toBe('miss');j.until(()=>j.x()<=22.5,65,'left','jump');j.until(()=>grounding(j,31),110);recoverLoaded(j);j.up();expect(a.phase).toBe('ready');boardFar(j);crestDouble(j);j.up();expect(a.earned).toBe(true);expect(linenDiscovered(j.s)).toBe(false);
},85000);

test('actual room exit and Continue reset unfinished loaded cloth without inventing discovery',()=>{
 const j=diagnostic(),a=actor(j);pickup(j);load(j);expect(a.loaded&&a.clapWitness).toBe(true);const raw=deserialize(serialize(j.s));raw.room=linen;const resumed=run(raw);resumed.stand(linen,31);expect(actor(resumed).loaded).toBe(false);expect(linenDiscovered(raw)).toBe(false);
 j.until(()=>j.x()>=35.5,80,'right');j.tick(35);j.stand(linen,31);fine(j,44.5,31);j.tick(1);j.until(()=>j.p.def.id===drying,80,'down','jump');j.tick(10);j.stand(drying,20);enterLinen(j);
 expect(actor(j)).not.toBe(a);expect(actor(j).loaded).toBe(false);expect(actor(j).phase).toBe('idle');expect(linenDiscovered(j.s)).toBe(false);
},85000);

// Use the actual bitmap font, not browser Unicode fallback, in every prompt.
test('every localized linen prompt uses a real game glyph',()=>{
 for(const lang of ['ru','tg','en'] as const)for(const phrase of Object.values(LINEN_WORDS[lang]))
  for(const ch of phrase)expect(hasGlyph(ch),`${lang}: ${ch} in ${phrase}`).toBe(true);
});
