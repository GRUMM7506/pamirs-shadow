import {VAULT_GATE,VAULT_ROOM,VAULT_WORKSHOP_OPEN} from '../src/world/vault-route';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {LineSighting} from '../src/game/entities/line-sighting';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {LINE_EXPOSURE,LINE_SHADOW_TRACE,LINE_WORDS,lineTraceKnown} from '../src/story/expedition-line';
import {lineAllows,lineCheckpointFallback,lineCheckpointReady,lineCrossing,lineGateProof,lineLinked} from '../src/story/expedition-line-route';
import {DialogModal} from '../src/ui/dialog';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {YARD} from '../src/world/expedition-yard';
import {HOME} from '../src/world/flooded-home';
import {LINE_HOME_GATE,LINE_LAYOUT as L,LINE_RAIL_GATE,LINE_ROOM,LINE_YARD_GATE} from '../src/world/line-route';
import {THRESHOLD} from '../src/world/panjakent-threshold';
import {SOGD_RAIL,SOGD_SHUTTERS} from '../src/world/sogd-shutters';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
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

function slot(){
  const s=newSave();s.room=s.saveId=LINE_ROOM;
  s.visited=['c_roof','r_threshold_yard',LINE_ROOM];
  s.flags={[THRESHOLD.witnessed]:1};s.coins=37;
  return s;
}

function run(s=slot(),lang:Lang='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(serialize(s))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const tick=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const place=(cx:number,floor:number)=>{
    p.player.place(cx*TILE-p.player.body.w/2,floor*TILE-p.player.body.h);
    p.player.body.vx=p.player.body.vy=0;
    tick(4);
  };
  const at=(id:string,[x,y]:readonly [number,number])=>{p.loadRoom(id,{x:(x+.5)*TILE-p.player.body.w/2,y:(y+1)*TILE-p.player.body.h});tick(8);};
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  const until=(done:()=>boolean,max:number,...buttons:Action[])=>{
    for(let t=0;t<max&&!done();t++)tick(1,...buttons);
    expect(done(),p.def.id+': x='+p.player.cx/TILE+' f='+p.player.bottom/TILE).toBe(true);
  };
  return {p,tick,place,at,up,until,writes};
}

const YARD_ROOM='r_threshold_yard',HOME_ROOM='l_home_stairs';

function actor(p:Play):LineSighting{
  const table=p.ents.find(e=>e instanceof LineSighting);
  if(!(table instanceof LineSighting))throw new Error('missing live charcoal station');
  return table;
}

test('six original Line shutters keep their exact proofs and the new Vault has a real guarded face',()=>{
  const line=getRoom(LINE_ROOM)!,yard=getRoom(YARD_ROOM)!,rail=getRoom(SOGD_RAIL)!,home=getRoom(HOME_ROOM)!;
  for(const [branch,other,away,toward,x,y] of [
    ['yard',yard,'r','l',149,25],
    ['rail',rail,'d','u',14,33],
    ['home',home,'u','d',74,0],
  ] as const){
    expect(lineLinked(line,other,branch),branch).toBe(true);
    expect(lineCrossing(line,other,branch,away,x,y),branch).toBe(true);
    const entry=branch==='home'?44:branch==='rail'?14:0;
    expect(lineCrossing(other,line,branch,toward,entry,8),branch).toBe(true);
    expect(lineCrossing(line,other,branch,toward,x,y),branch).toBe(false);
  }
  expect(lineCrossing(line,yard,'yard','r',149,28)).toBe(false);
  expect(lineCrossing(line,home,'home','u',77,0)).toBe(false);
  expect(line.rows[8]?.[L.vault[0]]).toBe('.');
  const [west,top,bottom]=L.vault;
  expect(line.ents?.find(e=>e.type==='gate'&&e.x===west&&e.y===top))
    .toMatchObject({flag:VAULT_GATE,w:1,h:bottom-top+1});
  expect(line.rows[top-1]?.[west]).toBe('#');
  expect(line.rows[bottom+1]?.[west]).toBe('#');
  expect(roomInfos().get(LINE_ROOM)?.doors.map(e=>e.to).sort()).toEqual([YARD_ROOM,SOGD_RAIL,HOME_ROOM,VAULT_ROOM].sort());
  expect(travelStops([LINE_ROOM]).some(e=>e.id===LINE_ROOM)).toBe(false);
  const r=run(), s=r.p.save;
  const old={[THRESHOLD.lifted]:1,[SOGD_RAIL]:1,[HOME.rubbing]:1,[LINE_SHADOW_TRACE]:1,temple:1};
  for(const [branch,flag,raw,first,second] of [
    ['yard',LINE_YARD_GATE,THRESHOLD.witnessed,[0,6],[149,23]],
    ['rail',LINE_RAIL_GATE,SOGD_SHUTTERS,[13,0],[13,33]],
    ['home',LINE_HOME_GATE,HOME.kitchen,[43,50],[73,0]],
  ] as const){
    const other=branch==='yard'?yard:branch==='rail'?rail:home;
    for(const [room,[x,y]] of [[other,first],[line,second]] as const){
      const pos=room===line?L.start:branch==='yard'?[1,10] as const:branch==='rail'?[14,2] as const:[44,47] as const;
      r.at(room.id,pos);
      const gate=r.p.ents.find(e=>e instanceof Gate&&e.flag===flag&&e.x===x*TILE&&e.y===y*TILE);
      if(!(gate instanceof Gate))throw new Error('missing mounted gate '+room.id+':'+x+','+y);
      s.flags={...old};s.bosses=[];
      expect(gate.isOpen(r.p)).toBe(false);
      for(const value of [0,-1,Infinity,'1']){
        s.flags={...old,[raw]:value as number};s.bosses=['bronze'];
        expect([lineAllows(branch,s),gate.isOpen(r.p)]).toEqual([false,false]);
      }
      s.bosses=[];s.flags={[raw]:true as unknown as number};
      expect(gate.isOpen(r.p)).toBe(branch!=='home');
      if(branch==='home'){
        s.flags['boss:bronze']=-1;
        expect(gate.isOpen(r.p)).toBe(false);
        s.bosses=['bronze'];
        expect(gate.isOpen(r.p)).toBe(true);
        s.flags=Object.fromEntries(Object.entries(s.flags).filter(([key])=>key!==raw));
        expect(gate.isOpen(r.p)).toBe(false);
      }
    }
  }
  r.at(LINE_ROOM,L.start);
  const vaultGate=r.p.ents.find(e=>e instanceof Gate&&e.flag===VAULT_GATE&&e.x===west*TILE&&e.y===top*TILE);
  if(!(vaultGate instanceof Gate))throw new Error('missing mounted western Vault threshold');
  s.flags={...old,[SOGD_SHUTTERS]:1,[HOME.kitchen]:1,[VAULT_WORKSHOP_OPEN]:1};s.bosses=['bronze'];
  expect(vaultGate.isOpen(r.p)).toBe(false);
  s.flags[THRESHOLD.witnessed]=1;
  expect(vaultGate.isOpen(r.p)).toBe(true);
  expect(lineGateProof(yard,THRESHOLD.witnessed,s)).toBeUndefined();
  expect(lineGateProof(rail,SOGD_RAIL,s)).toBeUndefined();
  const corrupt={...line,rows:line.rows.slice()};
  corrupt.rows[1]=corrupt.rows[1]!.slice(0,73)+'~'+corrupt.rows[1]!.slice(74);
  expect(lineLinked(corrupt,home,'home')).toBe(false);
},85000);

test('Continue only uses a known, physically returnable Line stand and never awards knowledge',()=>{
  const line=getRoom(LINE_ROOM)!,yard=getRoom(YARD_ROOM)!,rail=getRoom(SOGD_RAIL)!,home=getRoom(HOME_ROOM)!;
  const known=slot();
  expect(lineCheckpointReady(known,line,yard,rail,home)).toBe(true);
  const r=run(known);
  r.p.enter();r.tick(8);
  expect([r.p.def.id,r.p.player.onGround,r.p.player.bottom/TILE,actor(r.p).traces,lineTraceKnown(r.p.save)])
    .toEqual([LINE_ROOM,true,L.start[1]+1,0,false]);
  expect(lineCheckpointReady({...known,visited:[YARD_ROOM]},line,yard,rail,home)).toBe(false);
  expect(lineCheckpointReady(known,line)).toBe(false);
  const railOnly={...known,flags:{[SOGD_SHUTTERS]:1}};
  expect(lineCheckpointReady(railOnly,line,yard,rail,home)).toBe(true);
  const incomplete={...known,visited:[LINE_ROOM],flags:{[LINE_SHADOW_TRACE]:1,[THRESHOLD.lifted]:1}};
  expect(lineCheckpointReady(incomplete,line,yard,rail,home)).toBe(false);
  expect(lineCheckpointFallback(incomplete,line,yard,rail,home)).toBe('c_roof');
  const stale=run(incomplete);stale.p.enter();stale.tick(8);
  expect([stale.p.def.id,stale.p.save.visited.includes(LINE_ROOM),stale.p.save.flags])
    .toEqual(['c_roof',true,{[LINE_SHADOW_TRACE]:1,[THRESHOLD.lifted]:1}]);
  expect(stale.p.save.coins).toBe(37);
  expect(stale.p.save.collected).not.toContain('coins:'+YARD.cache);
},85000);

test('real focused Light and fresh Up produce two separate shadows, one saved dry reading and no old progress',()=>{
  const r=run();
  r.at(LINE_ROOM,L.station);
  r.up();
  let a=actor(r.p);
  expect(a.slit).toBe(0);
  r.tick(32,'light');
  expect([a.exposure,a.traces,r.writes.length]).toEqual([0,0,0]);
  r.p.save.abilities=['light'];
  r.p.light=0;
  r.tick(1);r.tick(35,'light');
  expect([a.exposure,a.traces,r.writes.length]).toEqual([0,0,0]);
  r.p.light=1;
  r.tick(1);r.tick(LINE_EXPOSURE-1,'light');
  expect(a.exposure).toBe(LINE_EXPOSURE-1);
  r.tick(1);
  expect([a.exposure,a.traces,r.writes.length]).toEqual([0,0,0]);
  // A real wall, placed between the supported stance and the left slit, stops the full beam.
  for(let y=22;y<=27;y++)r.p.map.set(92,y,T.SOLID);
  r.tick(31,'light');
  expect([a.exposure,a.traces,r.writes.length]).toEqual([0,0,0]);
  for(let y=22;y<=27;y++)r.p.map.set(92,y,T.EMPTY);
  r.tick(1);r.tick(LINE_EXPOSURE,'light');
  expect([a.traces,r.p.toast?.text,r.writes.length]).toEqual([1,LINE_WORDS.en.trace,0]);
  r.tick(35,'light');
  expect([a.traces,r.writes.length,lineTraceKnown(r.p.save)]).toEqual([1,0,false]);
  const interrupted=run(deserialize(serialize(r.p.save)));
  interrupted.p.enter();interrupted.tick(8);
  expect([interrupted.p.def.id,actor(interrupted.p).traces,lineTraceKnown(interrupted.p.save)]).toEqual([LINE_ROOM,0,false]);
  // Simultaneous held Light is explicitly not enough when moving the shutter; release it first.
  r.tick(1,'up','light');r.tick(32,'light');
  expect([a.slit,a.traces,r.writes.length]).toEqual([1,1,0]);
  r.tick(1);r.tick(5,'jump','light');r.tick(45); // false airborne streak
  expect([a.exposure,a.traces,r.writes.length]).toEqual([0,1,0]);
  r.place(L.station[0]+.5,28);
  r.tick(LINE_EXPOSURE,'light');r.tick(12,'light');
  expect([a.traces,lineTraceKnown(r.p.save),r.p.toast?.text,r.writes.length]).toEqual([3,true,LINE_WORDS.en.joined,1]);
  expect([r.p.save.flags,r.p.save.coins,r.p.save.collected]).toEqual([
    {[THRESHOLD.witnessed]:1,[LINE_SHADOW_TRACE]:1},37,[],
  ]);
  r.up();expect(r.writes.length).toBe(1);
  const saved=run(deserialize(r.writes[0]!),'tg');
  saved.p.enter();saved.tick(8);a=actor(saved.p);
  expect([a.traces,lineTraceKnown(saved.p.save)]).toEqual([0,true]);
  saved.place(L.slate[0]+.5,28);saved.up();
  const reading=saved.p.modal;
  if(!(reading instanceof DialogModal))throw new Error('no local reading after the real two-slit receipt');
  expect([reading.script[0]?.text,saved.writes.length]).toEqual([LINE_WORDS.tg.under,0]);
},85000);
