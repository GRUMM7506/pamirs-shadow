import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Eagle } from '../src/game/entities/enemies';
import { FlagSpot } from '../src/game/entities/quest';
import { CoinCache } from '../src/game/entities/items';
import { Gate } from '../src/game/entities/mech';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { questsForJournal } from '../src/game/quests';
import { EXPEDITION } from '../src/world/expedition';
import { makeEagleNest,EAGLE_NEST_ROOM as nestId,EAGLE_NEST_WALL as need,EAGLE_NEST_LAYOUT as a,EAGLE_NEST_COINS as coins,EAGLE_NEST_PURSE as purse,EAGLE_NEST_SECRET as secret } from '../src/world/expedition-eagle-nest';
import {LOW_ROOM,LOW_EAGLE_GATE} from '../src/world/low-route';
import {nestLedgeLinked,nestLedgeCrossing} from '../src/story/expedition-nest-ledge-checkpoint';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { VARZOB } from '../src/world/rooms/varzob';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

const ledgeId='v_ledge',cragsId='v_top';
const low=EXPEDITION.find(r=>r.id===LOW_ROOM)!;
const nest=EXPEDITION.find(r=>r.id===nestId)!,ledge=EXPEDITION.find(r=>r.id===ledgeId)!,crags=EXPEDITION.find(r=>r.id===cragsId)!;

function fixture(save=newSave(),room=ledgeId,px=13.8,floor=31){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const events=vi.spyOn(p,'event');
  p.loadRoom(room,{x:px*TILE-p.player.body.w/2,y:floor*TILE-p.player.body.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const x=()=>p.player.cx/TILE,f=()=>p.player.bottom/TILE;
  const status=()=>p.def.id+' x='+x()+' feet='+f()+' vy='+p.player.body.vy;
  const stand=(id:string,feet:number)=>{
    for(let i=0;i<18&&!p.player.onGround;i++)tick(1);
    expect([p.def.id,f(),p.player.onGround,p.player.inWater,p.hp],status()).toEqual([id,feet,true,false,5]);
  };
  const walk=(to:number,tol=.3)=>{
    for(let i=0;i<58;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(64,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(9);
    }
    throw Error('walk '+to+' from '+status());
  };
  const seam=(dest:string,dir:Action,n=110)=>{
    for(let i=0;i<n&&p.def.id!==dest;i++)tick(1,dir);
    expect(p.def.id,status()).toBe(dest);tick(7);
  };
  const gate=()=>p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===need)!;
  const bird=()=>p.ents.find((e):e is Eagle=>e instanceof Eagle)!;
  const jump=()=>{tick(33,'jump');tick(16);};
  const drop=()=>{tick(1,'down','jump');tick(25);};
  tick(8);
  return {p,tick,x,f,walk,stand,seam,recorded,gate,bird,events,jump,drop,status};
}

test('097 old reciprocal seams and linked Low roof match atlas; historical unlinked roof remains solid',()=>{
  expect(checkRoomShape(nest)).toEqual([]);
  expect([nest.x,nest.y,nest.w,nest.h,nest.footprint]).toEqual([7,-8,3,3,['111','100','100']]);
  expect(previewOpenings(ledge,nest,0,0).map(o=>o.gates)).toEqual(Array.from({length:5},()=>[need]));
  expect(previewOpenings(nest,ledge,0,3).map(o=>o.gates)).toEqual(Array.from({length:5},()=>[need]));
  expect(previewOpenings(crags,nest,2,2).map(o=>o.gates)).toEqual(Array.from({length:4},()=>[]));
  expect(previewOpenings(nest,crags,-1,1).map(o=>o.gates)).toEqual(Array.from({length:4},()=>[]));
  const {map,ents}=parseRoom(nest);
  const oldHoles=[...[23,24,25,26,27].map(y=>[0,y]),...[12,13,14,15,16,17].map(x=>[x,50])];
  const holes=(room:typeof nest)=>{
    const m=parseRoom(room).map,out:number[][]=[];
    for(const b of boundaries(room))for(let i=0;i<b.length;i++){
      const x=b.x+Number(Boolean(b.dy))*i,y=b.y+Number(Boolean(b.dx))*i;
      if(m.get(x,y)!==T.SOLID)out.push([x,y]);
    }
    return out.sort();
  };
  const historical=makeEagleNest(false);
  expect(holes(historical)).toEqual(oldHoles.slice().sort());
  expect(historical.rows[0]!.slice(13,17)).toBe('####');
  expect(historical.ents?.some(e=>e.flag===LOW_EAGLE_GATE)).toBe(false);
  expect(holes(nest)).toEqual([...oldHoles,...[13,14,15,16].map(x=>[x,0])].sort());
  expect(nestLedgeLinked(low,nest,'eagle')).toBe(true);
  expect(nestLedgeLinked(low,historical,'eagle')).toBe(false);
  expect(nestLedgeCrossing(nest,low,'eagle','u',14)).toBe(true);
  expect(nestLedgeCrossing(low,nest,'eagle','d',14)).toBe(true);
  expect(previewOpenings(nest,low,0,-1).map(o=>o.gates)).toEqual(Array.from({length:3},()=>[LOW_EAGLE_GATE]));
  expect(previewOpenings(low,nest,0,8).map(o=>o.gates)).toEqual(Array.from({length:3},()=>[LOW_EAGLE_GATE]));
  expect(ents.filter(e=>e.type==='gate'&&e.flag===LOW_EAGLE_GATE)).toEqual([{type:'gate',x:13,y:0,w:4,h:1,flag:LOW_EAGLE_GATE,style:'shutter'}]);
  expect(ents.filter(e=>e.type==='enemy')).toEqual([{type:'enemy',kind:'eagle',x:a.eagle[0],y:a.eagle[1]}]);
  expect(ents.filter(e=>e.type==='flagspot')).toEqual([{type:'flagspot',x:75,y:9,id:'eagle',silentWithoutQuest:true}]);
  expect(ents.some(e=>e.type==='save'||e.type==='shrine')).toBe(false);
  const old=parseRoom(VARZOB.find(r=>r.id===nestId)!);
  expect(old.ents.filter(e=>e.type==='coins').map(e=>`coins:v_eagle:${e.x},${e.y}`).sort()).toEqual([coins,purse].sort());
  expect([map.get(a.purse[0],a.purse[1]-1),map.get(a.purse[0],a.purse[1]),map.get(a.purse[0],a.purse[1]+1)]).toEqual([T.FAKE,T.FAKE,T.SOLID]);
  const open=new Set(nest.rows.flatMap((row,y)=>Array.from(row,(ch,x)=>'.=?'.includes(ch)?y*90+x:-1).filter(n=>n>=0)));
  const queue=[23*90];
  for(let i=0;i<queue.length;i++){
    const k=queue[i]!;if(open.delete(k))queue.push(k-1,k+1,k-90,k+90);
  }
  expect(open.size,'one useful room without disconnected fake corridors').toBe(0);
});

test('097 the existing f31 to f28 Bridge jump stays intact before Wall Grip',()=>{
  const s=newSave();s.flags.v_river_crossing=1;
  const j=fixture(s,ledgeId,10.6,31);
  j.stand(ledgeId,31);j.tick(10,'jump');j.tick(32,'left','jump');j.tick(12);
  j.stand(ledgeId,28);
  j.seam('v_bridge','left');
  expect([s.abilities,s.deaths,j.p.hp]).toEqual([[],0,5]);
});

test('097 real Ledge wall jump and safe return through the same Wall hatch',()=>{
  const s=newSave();s.abilities=['wall'];
  const j=fixture(s);j.stand(ledgeId,31);j.jump();j.stand(ledgeId,28);j.jump();j.stand(ledgeId,25);
  // One ordinary hop cannot reach the tall next tread, even with Wall Grip owned.
  j.jump();j.stand(ledgeId,25);
  j.walk(12.2,.14);j.tick(12,'left','jump');expect(j.p.player.wallDir).toBe(-1);
  j.tick(1,'left');j.tick(18,'right','jump');j.tick(18);
  expect(j.events.mock.calls.some(args=>args[0]==='walljump')).toBe(true);
  if(j.p.def.id===ledgeId){j.stand(ledgeId,19);j.walk(14.5);j.seam(nestId,'jump');}
  j.stand(nestId,46);expect(j.gate().isOpen(j.p)).toBe(true);
  j.walk(14.5);j.seam(ledgeId,'down');j.stand(ledgeId,19);
  expect([s.coins,s.deaths,s.abilities]).toEqual([0,0,['wall']]);
});

test('097 fake Wall aliases cannot open the inset; unskilled Crags approach reaches and leaves via the true ungated west mouth',()=>{
  const s=newSave();s.flags[need]=1;
  const below=fixture(s,ledgeId,14.5,19);expect(below.gate().isOpen(below.p)).toBe(false);
  below.jump();below.stand(ledgeId,19);
  const j=fixture(s,cragsId,57,45);j.seam(nestId,'right');j.stand(nestId,28);
  j.walk(14.5);
  for(const f of [31,34,37,40,43,46]){j.drop();j.stand(nestId,f);}
  expect(j.gate().isOpen(j.p)).toBe(false);
  j.tick(50,'down');j.tick(8);j.stand(nestId,49);
  for(const f of [46,43,40,37,34,31,28]){j.jump();j.stand(nestId,f);}
  j.seam(cragsId,'left',180);j.stand(cragsId,45);
  expect([s.abilities,s.deaths,s.flags['qi:flag_eagle'],s.coins]).toEqual([[],0,undefined,0]);
});

test('097 real Crags walk reaches linked roof; cold owned Swim or beacon denial and true reciprocal Low hatch',()=>{
  for(const owned of [false,true]){
    const s=newSave();s.abilities=owned?['swim']:[];s.flags.v_upper_lantern=owned?0:1;s.flags['ab:swim']=1;
    const j=fixture(s,nestId,14.5,3);
    const gate=j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===LOW_EAGLE_GATE)!;
    expect(gate.isOpen(j.p)).toBe(false);
    j.jump();j.stand(nestId,3);
  }
  const s=newSave();s.abilities=['swim'];s.flags.v_upper_lantern=1;
  const j=fixture(s,cragsId,57,45);j.seam(nestId,'right');j.stand(nestId,28);
  j.walk(14.5,.2);for(const f of [25,22,19,16,13,10,8,6,3]){j.jump();j.stand(nestId,f);}
  const gate=j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===LOW_EAGLE_GATE)!;
  expect(gate.isOpen(j.p)).toBe(true);
  j.seam(LOW_ROOM,'jump',90);j.stand(LOW_ROOM,133);
  j.walk(14.5,.2);j.tick(2);j.tick(1,'down','jump');j.seam(nestId,'down',100);j.stand(nestId,3);
  for(const f of [6,8,10,13,16,19,22,25,28]){j.drop();j.stand(nestId,f);}
  j.seam(cragsId,'left',210);j.stand(cragsId,45);
  expect([s.abilities,s.deaths,j.p.hp,s.coins,s.collected]).toEqual([['swim'],0,5,0,[]]);
});

test('097 safe wait and readable native eagle windup; retreat preserves health without killing the bird',()=>{
  const j=fixture(newSave(),nestId,38.5,10);j.stand(nestId,10);j.tick(150);
  expect(j.bird().state).toBe(0);expect(j.p.hp).toBe(5);
  j.walk(48.2);j.stand(nestId,12);
  for(let i=0;i<230&&j.bird().state!==1;i++)j.tick(1);
  expect(j.bird().state).toBe(1);expect(j.bird().windup).toBeGreaterThan(14);
  for(let i=0;i<30&&j.bird().state!==2;i++)j.tick(1);
  expect(j.bird().state).toBe(2);
  j.walk(42.2);j.tick(65);
  expect(j.p.hp).toBe(5);expect(j.bird().dead).toBe(false);
});

test('097 live Crags round trip also reaches the lookout, cairn, and optional cache without Wall',()=>{
  const s=newSave();s.abilities=['dash'];s.flags['q:flags']=1;
  const j=fixture(s,cragsId,57,45);j.seam(nestId,'right');j.stand(nestId,28);
  j.walk(15.5);
  for(const f of [25,22,19,16,13,10]){j.jump();j.stand(nestId,f);}
  j.walk(38.5);j.stand(nestId,10);j.tick(100);
  expect(j.bird().state).toBe(0);
  const cross=(dir:'left'|'right',to:number)=>{
    const fits=()=>dir==='right'?j.x()>=to:j.x()<=to;
    let dodged=false;
    for(let i=0;i<550&&!fits();i++){
      const x=j.x(),f=j.f();
      const lip=dir==='right'?((x>59&&x<60&&f===13)||(x>67&&x<68&&f===12))
        :((x>52&&x<53&&f===13)||(x>40&&x<41&&f===12));
      if(lip&&j.p.player.onGround){j.tick(17,dir,'jump');continue;}
      if(!dodged&&j.bird().state===2&&j.p.player.dashAvail){
        j.tick(1,dir,'dash');j.tick(14,dir);dodged=true;continue;
      }
      j.tick(1,dir);
    }
    expect(fits(),dir+' '+j.status()).toBe(true);
    j.tick(10);
  };
  cross('right',72);
  j.stand(nestId,10);expect(j.bird().dead).toBe(false);
  j.walk(76.5);expect(s.flags['qi:flag_eagle']).toBe(1);
  expect(s.coins).toBe(0);j.walk(78.5);expect(s.coins).toBe(5);
  j.walk(86.5);expect(s.coins).toBe(35);expect(s.collected).toEqual(expect.arrayContaining([coins,purse,secret]));
  cross('left',38.2);j.stand(nestId,10);
  j.walk(15.5);
  for(const f of [13,16,19,22,25,28]){j.drop();j.stand(nestId,f);}
  j.seam(cragsId,'left',210);j.stand(cragsId,45);
  expect([s.abilities,s.deaths,j.p.hp]).toEqual([['dash'],0,5]);
});

test('097 Cairn has no inactive quest prompt, while real imported progress and both reward keys stay one-time',()=>{
  expect(questsForJournal().some(q=>q.id==='flags')).toBe(false);
  const inactive=fixture(newSave(),nestId,74.4,10);
  inactive.walk(75.55);inactive.stand(nestId,10);
  expect(inactive.p.save.flags['qi:flag_eagle']).toBeUndefined();
  expect(inactive.p.toast).toBeNull();

  const s=newSave();s.flags['q:flags']=1;s.coins=11;
  const j=fixture(s,nestId,74.4,10);j.walk(75.55);j.stand(nestId,10);
  const flag=j.p.ents.find(e=>e instanceof FlagSpot)!;expect(flag.planted(j.p)).toBe(true);
  expect(j.recorded.map(raw=>deserialize(raw).flags['qi:flag_eagle'])).toEqual([1]);
  j.walk(78.5);j.stand(nestId,10);
  expect([s.coins,s.collected,j.p.fakeAlpha]).toEqual([16,[coins],1]);
  j.walk(80.75);expect(j.p.fakeAlpha).toBe(1);
  j.walk(86.6);j.stand(nestId,10);
  expect(s.coins).toBe(46);
  expect(s.collected).toEqual(expect.arrayContaining([coins,secret,purse]));
  expect(j.p.fakeAlpha).toBeLessThan(.5);
  j.walk(75);j.stand(nestId,10);
  const loaded=deserialize(j.recorded.at(-1)!);
  const k=fixture(loaded,nestId,75.5,10);
  expect(k.p.ents.some(e=>e instanceof CoinCache)).toBe(false);
  k.walk(86.6);expect(loaded.coins).toBe(46);
});
