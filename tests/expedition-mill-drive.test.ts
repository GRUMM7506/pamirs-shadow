import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { pickTalk } from '../src/game/entities/npcs';
import { Lever } from '../src/game/entities/mech';
import { MillBrake } from '../src/game/entities/mill';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { questsForJournal } from '../src/game/quests';
import { EXPEDITION } from '../src/world/expedition';
import { MILL_COUNTERWEIGHT_ROOM as shaftId,MILL_COUNTERWEIGHT_CLUTCH,makeMillCounterweight } from '../src/world/expedition-mill-counterweight';
import { MILL_DRIVE_DRYING_GATE,makeMillDrive,MILL_DRIVE_LAYOUT as a,MILL_DRIVE_ROOM as driveId,MILL_DRIVE_BRAKE,MILL_DRIVE_RETURN } from '../src/world/expedition-mill-drive';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { VARZOB } from '../src/world/rooms/varzob';
import { previewOpenings } from '../src/world/preview-passages';
import { validateWorld } from '../src/world/validator';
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

const shaft=EXPEDITION.find(r=>r.id===shaftId)!,drive=EXPEDITION.find(r=>r.id===driveId)!;

function journey(save=newSave(),origin=shaftId,px=55.5,floor=11){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(origin,{x:px*TILE-p.player.body.w/2,y:floor*TILE-p.player.body.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const x=()=>p.player.cx/TILE,f=()=>p.player.bottom/TILE;
  const status=()=>p.def.id+' x='+x()+' feet='+f()+' vy='+p.player.body.vy;
  const stand=(room:string,feet:number)=>expect([p.def.id,f(),p.player.onGround,p.player.inWater,p.hp],status()).toEqual([room,feet,true,false,5]);
  const walk=(to:number,tol=.3)=>{
    for(let i=0;i<35;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(64,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(9);
    }
    throw Error('walk '+to+' from '+status());
  };
  const hop=(to:number,feet:number)=>{
    tick(15,'jump');
    for(let i=0;i<23&&Math.abs(to-x())>.26;i++)tick(1,'jump',to>x()?'right':'left');
    tick(35);stand(driveId,feet);
  };
  const seam=(dest:string,dir:'left'|'right',n=100)=>{
    for(let i=0;i<n&&p.def.id!==dest;i++)tick(1,dir);
    expect(p.def.id,status()).toBe(dest);tick(7);
  };
  const hitDown=()=>{
    walk(31.75);tick(15,'jump');
    for(let i=0;i<35&&!(p.player.body.vy>0&&f()>=9.0);i++)tick(1);
    expect(p.player.onGround,status()).toBe(false);tick(13,'down','attack');tick(38);
  };
  tick(8);
  return {p,save,recorded,tick,x,f,stand,walk,hop,seam,status,hitDown};
}
type J=ReturnType<typeof journey>;
function reachBrake(j:J){
  j.stand(shaftId,11);j.seam(driveId,'right');j.stand(driveId,11);
  j.walk(23.5);j.stand(driveId,13);j.hop(27.1,11);j.walk(31.75);j.stand(driveId,11);
}

test('094 keeps reciprocal d107/d109 and the new wheel grille, not a false future corridor',()=>{
  expect(checkRoomShape(drive)).toEqual([]);
  expect([drive.x,drive.y,drive.w,drive.h,drive.footprint]).toEqual([0,-18,4,2,['1111','0010']]);
  expect(previewOpenings(shaft,drive,2,0)).toHaveLength(4);
  expect(previewOpenings(drive,shaft,-1,0)).toHaveLength(4);
  expect(previewOpenings(shaft,drive,2,0).every(o=>!o.gates.length&&!o.verticalTravel)).toBe(true);
  for(const y of [6,7,8,9,10])expect([shaft.rows[y]?.[59],drive.rows[y]?.[0]]).toEqual(['.','.']);
  const {map,ents}=parseRoom(drive),holes=[];
  for(const b of boundaries(drive))for(let i=0;i<b.length;i++){
    const x=b.x+Number(Boolean(b.dy))*i,y=b.y+Number(Boolean(b.dx))*i;
    if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
  }
  expect(holes.sort()).toEqual([...([0,119].flatMap(x=>[6,7,8,9,10].map(y=>[x,y]))),...([73,74,75,76].map(x=>[x,33]))].sort());
  expect(ents.filter(e=>e.type==='gate')).toEqual([{type:'gate',x:119,y:6,h:5,style:'bars',flag:MILL_DRIVE_DRYING_GATE}]);
  expect(ents.filter(e=>['millDrive','millBrake','lever'].includes(e.type)).map(e=>[e.type,e.x,e.y])).toEqual([
    ['millDrive',...a.mechanism],['millBrake',...a.brake],['lever',...a.release],
  ]);
  expect(ents.some(e=>['save','coins','secret','platform','enemy','shrine'].includes(e.type))).toBe(false);
  const open=new Set(drive.rows.flatMap((row,y)=>Array.from(row, (ch,x)=>ch==='.'||ch==='='?y*120+x:-1).filter(n=>n>=0)));
  const q=[840];
  for(let i=0;i<q.length;i++){
    const n=q[i]!;
    if(open.delete(n))q.push(n-1,n+1,n-120,n+120);
  }
  expect(open.size,'all free tiles join the one visible industrial chamber').toBe(0);
  expect(VARZOB.find(r=>r.id===driveId)?.ents?.find(e=>e.type==='millBrake')?.needsClutch).toBeUndefined();
});

test('094 real Shaft route and game input: clutch + owned Pogo are required, while the dock stays ungated',()=>{
  const s=newSave();s.abilities=['pogo','double'];s.coins=19;
  const j=journey(s);reachBrake(j);
  const brake=j.p.ents.find(e=>e instanceof MillBrake)!;
  const hits=vi.spyOn(brake,'onHit');
  j.hitDown();
  expect(hits.mock.calls.some(args=>args[3]==='pogo')).toBe(true);
  expect(s.flags[MILL_DRIVE_BRAKE]).toBeUndefined();
  expect(j.p.toast?.text).toContain('Ремень провис');
  expect(j.recorded).toEqual([]);

  // Return by the exact same western mouth, then engage the Shaft lever
  // with a real downward hit. Neither a normal strike nor the room visit
  // can fabricate the earned clutch.
  j.walk(17.8);j.stand(driveId,13);j.tick(26,'left','jump');j.tick(22);j.stand(driveId,11);j.seam(shaftId,'left',170);
  j.stand(shaftId,11);j.walk(51.5);
  j.tick(15,'jump');
  for(let i=0;i<35&&!(j.p.player.body.vy>0&&j.f()>=9.05);i++)j.tick(1);
  j.tick(13,'down','attack');j.tick(38);
  expect(s.flags[MILL_COUNTERWEIGHT_CLUTCH]).toBe(1);
  j.seam(driveId,'right');j.stand(driveId,11);j.walk(23.5);j.hop(27.1,11);
  j.walk(30.5);j.tick(1,'right');j.tick(1,'attack');j.tick(32);
  expect(s.flags[MILL_DRIVE_BRAKE]).toBeUndefined();
  j.hitDown();
  expect(s.flags[MILL_DRIVE_BRAKE]).toBe(1);
  expect(j.p.toast?.text).toContain('Восточная решётка поднялась');
  expect(j.recorded.filter(raw=>deserialize(raw).flags[MILL_DRIVE_BRAKE]===1)).toHaveLength(1);
  j.hitDown();expect(j.recorded.filter(raw=>deserialize(raw).flags[MILL_DRIVE_BRAKE]===1)).toHaveLength(1);
  expect(s.flags[MILL_DRIVE_RETURN]).toBeUndefined();
  expect([s.coins,s.collected,s.deaths]).toEqual([19,[],0]);
});

test('094 dry lower station can be reached and left on either stair, and ready return gear cannot open unbuilt rooms',()=>{
  const s=newSave();s.abilities=['double'];s.flags[MILL_DRIVE_BRAKE]=1; // old brake-only slot
  const j=journey(s);reachBrake(j);
  expect(j.p.ents.find(e=>e instanceof MillBrake)?.needsClutch).toBe(true);
  expect(s.flags[MILL_COUNTERWEIGHT_CLUTCH]).toBeUndefined();
  j.walk(37.5);j.hop(41.15,10);j.walk(74.7);j.tick(10);j.stand(driveId,29);
  j.tick(1,'right');j.tick(1,'attack');j.tick(32);
  expect(j.p.ents.find((e):e is Lever=>e instanceof Lever&&e.flag===MILL_DRIVE_RETURN)?.on).toBe(true);
  expect(j.p.toast?.text).toBe('Тяга заведена.');
  expect(s.flags[MILL_DRIVE_RETURN]).toBe(1);
  expect(s.flags[MILL_DRIVE_BRAKE]).toBe(1);
  expect(s.flags[MILL_COUNTERWEIGHT_CLUTCH]).toBeUndefined();
  expect(j.recorded.filter(raw=>deserialize(raw).flags[MILL_DRIVE_RETURN]===1)).toHaveLength(1);
  // The loading boards now lead to the bag chute. This route stays on the deck.
  j.stand(driveId,29);
  j.walk(77.1);
  for(const [x,f] of [[79,27],[81,24],[83,21],[85,18],[87,15],[89,12],[91,10]])j.hop(x,f);
  j.walk(113);j.tick(70,'right');j.stand(driveId,11);
  expect(j.x()).toBeGreaterThan(118);
  expect(j.x()).toBeLessThan(119);
  j.walk(102.8);j.hop(99,10);j.walk(75.1);j.tick(10);j.stand(driveId,29);
  j.walk(72.9);
  for(const [x,f] of [[71,27],[69,25],[67,22],[65,19],[63,16],[61,13],[59,10]])j.hop(x,f);
  j.walk(17.8);j.tick(26,'left','jump');j.tick(22);j.stand(driveId,11);j.seam(shaftId,'left',170);j.stand(shaftId,11);
  const loaded=deserialize(j.recorded.at(-1)!);
  expect(loaded.flags).toMatchObject({[MILL_DRIVE_BRAKE]:1,[MILL_DRIVE_RETURN]:1});
  expect(loaded.flags[MILL_COUNTERWEIGHT_CLUTCH]).toBeUndefined();
  expect(s.flags['qi:mill_flour']).toBeUndefined();
});

test('094 raw Pogo aliases cannot brake; unsupported old address preserves already earned progress',()=>{
  const s=newSave();s.flags['ab:pogo']=1;s.flags[MILL_COUNTERWEIGHT_CLUTCH]=1;s.abilities=['double'];
  const j=journey(s);reachBrake(j);j.hitDown();
  expect(s.flags[MILL_DRIVE_BRAKE]).toBeUndefined();
  expect(s.flags['ab:pogo']).toBe(1);
  const old=newSave();old.room=driveId;old.saveId='old';old.coins=39;
  old.flags[MILL_DRIVE_BRAKE]=1;old.flags[MILL_DRIVE_RETURN]=1;old.flags['qi:mill_flour']=1;old.flags['ab:double']=1;
  const recovered=journey(old);recovered.p.loadRoom(driveId,'save');recovered.tick(8);
  expect([recovered.p.def.id,old.room,old.saveId,old.coins]).toEqual(['v_mill_store','v_mill_store','',39]);
  expect(old.flags).toMatchObject({[MILL_DRIVE_BRAKE]:1,[MILL_DRIVE_RETURN]:1,'qi:mill_flour':1,'ab:double':1});
  expect(old.abilities).toEqual([]);
});

test('094 journal says where unfinished work is; legacy sack and brake-only records are not reinterpreted',()=>{
  const s=newSave();s.flags['q:mill_flour']=1;
  const hint=()=>questsForJournal().find(q=>q.id==='mill_flour')!.hint(s);
  expect(hint()).toContain('Шахта противовеса');
  s.flags[MILL_DRIVE_BRAKE]=1;expect(hint()).toContain('Шахта противовеса');
  s.flags[MILL_DRIVE_BRAKE]=0;s.flags[MILL_COUNTERWEIGHT_CLUTCH]=1;expect(hint()).toContain('стопор');
  s.flags[MILL_DRIVE_BRAKE]=1;expect(hint()).toContain('решётка Привода открыта');
  s.flags['qi:mill_flour']=1;expect(hint()).toContain('Верни мешок');
});

test('094 Halim stays truthful before and after spinning up; the first-order gift and old sack turn-in remain',()=>{
  const s=newSave(),j=journey(s,'v_mill_store',18.5,23);
  const talk=()=>pickTalk(j.p,'halim');
  for(const [lang,closed] of [['ru','решётка закрыта'],['tg','панҷара баста аст'],['en','the grille is shut']] as const){
    j.p.game.settings.lang=lang;
    expect(talk().lines.map(l=>l[1]).join(' ')).toContain(closed);
    expect(talk()).toMatchObject({key:'talk:q_mill_start',gift:{quest:'mill_flour'}});
  }
  j.p.game.settings.lang='ru';
  expect(talk().lines.map(l=>l[1]).join(' ')).toContain('Шахта над лотком');
  s.flags['q:mill_flour']=1;
  expect(talk().lines).toHaveLength(1);
  expect(talk().gift).toBeUndefined();
  s.flags[MILL_COUNTERWEIGHT_CLUTCH]=1;s.flags[MILL_DRIVE_BRAKE]=1;
  expect(talk().lines.map(l=>l[1]).join(' ')).toContain('Восточная решётка поднялась');
  s.flags['qi:mill_flour']=1;
  expect(talk()).toMatchObject({key:'talk:q_mill_return',gift:{done:'mill_flour',coins:70}});
});

test('094 graph recognizes the ungated room and separate preparations, but keys require their real prerequisites',()=>{
  const closedBase=makeMillCounterweight(true);
  const source={...closedBase,rows:closedBase.rows.map((r,y)=>y===67?'#'.repeat(r.length):r),
    ents:closedBase.ents!.filter(e=>e.type!=='start')};
  for(const [pogo,clutch] of [[false,true],[true,false],[true,true]]){
    const local={...source,ents:[...source.ents.filter(e=>clutch||e.type!=='lever'),{type:'start',x:55,y:10},
      ...(pogo?[{type:'shrine',x:55,y:10,ability:'pogo'}]:[])]};
    const g=validateWorld([local,makeMillDrive()],{start:shaftId,final:driveId});
    expect(g.reachableRooms).toBe(2);expect(g.warnings).toEqual([]);
    expect(g.order.includes('flag:mill_return (v_mill_drive)')).toBe(true);
    expect(g.order.includes('flag:mill_clutch (v_mill_counterweight)')).toBe(pogo&&clutch);
    expect(g.order.includes('flag:mill_brake (v_mill_drive)')).toBe(pogo&&clutch);
    expect(g.errors).toEqual(pogo&&clutch?[]:clutch?['Ключ недостижим: flag:mill_clutch в v_mill_counterweight','Ключ недостижим: flag:mill_brake в v_mill_drive']:
      ['Ключ недостижим: flag:mill_brake в v_mill_drive']);
  }
});
