import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Gate,Lever } from '../src/game/entities/mech';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { questsForJournal } from '../src/game/quests';
import { EXPEDITION } from '../src/world/expedition';
import { MILL_DRIVE_ROOM as driveId,MILL_DRIVE_RETURN as release,MILL_DRIVE_LAYOUT } from '../src/world/expedition-mill-drive';
import { MILL_SLUICE_ROOM as sluiceId,MILL_SLUICE_LAYOUT,MILL_SLUICE_GATE } from '../src/world/expedition-mill-sluice';
import { MILL_BAG_CHUTE_ROOM as bagId,millBagChuteLinked } from '../src/world/expedition-mill-bag-chute';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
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
const drive=EXPEDITION.find(r=>r.id===driveId)!,sluice=EXPEDITION.find(r=>r.id===sluiceId)!,bag=EXPEDITION.find(r=>r.id===bagId)!;

function fixture(save=newSave(),room=driveId,px=74.2,floor=29){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,{x:px*TILE-p.player.body.w/2,y:floor*TILE-p.player.body.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const x=()=>p.player.cx/TILE,f=()=>p.player.bottom/TILE;
  const status=()=>p.def.id+' x='+x()+' feet='+f()+' vy='+p.player.body.vy;
  const stand=(id:string,feet:number)=>{
    for(let i=0;i<16&&!p.player.onGround;i++)tick(1);
    expect([p.def.id,f(),p.player.onGround,p.player.inWater,p.hp],status()).toEqual([id,feet,true,false,5]);
  };
  const walk=(to:number,tol=.3)=>{
    for(let i=0;i<60;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(64,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(9);
    }
    throw Error('walk '+to+' from '+status());
  };
  const seam=(dest:string,dir:Action,n=110)=>{
    for(let i=0;i<n&&p.def.id!==dest;i++)tick(1,dir);
    expect(p.def.id,status()).toBe(dest);tick(7);
  };
  const gateHere=()=>p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===release)!;
  tick(8);
  return {p,tick,x,f,walk,stand,seam,recorded,gateHere,status};
}
type J=ReturnType<typeof fixture>;

function ascend(j:J){
  for(let i=0;i<75&&j.x()<42.7;i++){j.tick(16,'right','jump');j.tick(28);}
  expect(j.x(),j.status()).toBeGreaterThanOrEqual(42.7);
  j.stand(bagId,3);j.walk(44.5);
  j.seam(driveId,'jump',80);j.stand(driveId,29);
}

test('096 only the planned ungated vertical mouth and gated horizontal mouth are open, and earlier collars persist',()=>{
  expect(millBagChuteLinked(drive,bag,sluice)).toBe(true);
  expect(checkRoomShape(bag)).toEqual([]);
  expect([bag.x,bag.y,bag.w,bag.h,bag.footprint]).toEqual([1,-16,2,3,['11','10','10']]);
  expect(previewOpenings(drive,bag,2,2).map(o=>o.gates)).toEqual([[],[],[]]);
  expect(previewOpenings(bag,drive,1,-1).map(o=>o.gates)).toEqual([[],[],[]]);
  expect(previewOpenings(sluice,bag,2,0).map(o=>o.gates)).toEqual(Array.from({length:4},()=>[release]));
  expect(previewOpenings(bag,sluice,-1,2).map(o=>o.gates)).toEqual(Array.from({length:4},()=>[release]));
  const {map,ents}=parseRoom(bag),holes=[];
  for(const b of boundaries(bag))for(let i=0;i<b.length;i++){
    const x=b.x+Number(Boolean(b.dy))*i,y=b.y+Number(Boolean(b.dx))*i;
    if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
  }
  expect(holes.sort()).toEqual([...([43,44,45,46].map(x=>[x,0])),...([40,41,42,43,44].map(y=>[0,y]))].sort());
  expect(ents.filter(e=>e.type==='gate')).toEqual([{type:'gate',x:0,y:40,h:5,flag:release,style:'bars'}]);
  expect(ents.some(e=>['save','coins','shrine','enemy','secret','platform'].includes(e.type))).toBe(false);
  expect(drive.rows[29]?.slice(MILL_DRIVE_LAYOUT.chute[0],MILL_DRIVE_LAYOUT.chute[1]+1)).toBe('====');
  const [l,r,y]=MILL_SLUICE_LAYOUT.store,[hl,hr,hy]=MILL_SLUICE_LAYOUT.counterweightRoof;
  expect(sluice.rows[y]?.slice(l,r+1)).toBe('....');
  expect(sluice.rows[hy]?.slice(hl,hr+1)).toBe('....');
  expect(sluice.ents).toContainEqual({type:'gate',x:l,y,w:r-l+1,h:1,flag:MILL_SLUICE_GATE,style:'shutter'});
  const open=new Set(bag.rows.flatMap((row,y)=>Array.from(row,(ch,x)=>ch==='.'?y*60+x:-1).filter(n=>n>=0)));
  const q=[43];
  for(let i=0;i<q.length;i++){const n=q[i]!;if(open.delete(n))q.push(n-1,n+1,n-60,n+60);}
  expect(open.size,'dry chute has a single useful connected space').toBe(0);
});

test('096 before the lever, a real Down drop can always return by the same top mouth, with no Wall or Pogo',()=>{
  const s=newSave();s.abilities=['double'];s.flags['ab:mill_return']=1;
  const j=fixture(s);
  j.stand(driveId,29);j.seam(bagId,'down');j.stand(bagId,3);
  j.walk(1.8,.14);j.stand(bagId,45);expect(j.gateHere().isOpen(j.p)).toBe(false);
  j.tick(66,'left');j.stand(bagId,45);
  expect(s.flags[release]).toBeUndefined();
  ascend(j);
  expect(s.abilities).toEqual(['double']);expect([s.coins,s.deaths,j.recorded.length]).toEqual([0,0,0]);
  const k=fixture(s,sluiceId,55.5,11);
  expect(k.gateHere().isOpen(k.p)).toBe(false);
  k.tick(72,'right');k.stand(sluiceId,11);
});

test('096 the authentic lever opens both faces; real loop from Sluice, climb up, and quick dry return to Sluice',()=>{
  const s=newSave();s.abilities=['double'];
  const j=fixture(s);j.stand(driveId,29);
  j.tick(1,'right');j.tick(1,'attack');j.tick(21);
  expect(j.p.ents.find((e):e is Lever=>e instanceof Lever&&e.flag===release)?.on).toBe(true);
  expect(j.recorded.map(r=>deserialize(r).flags[release])).toEqual([1]);
  j.seam(bagId,'down');j.stand(bagId,3);j.walk(1.8,.15);j.stand(bagId,45);
  expect(j.gateHere().isOpen(j.p)).toBe(true);
  j.seam(sluiceId,'left');j.stand(sluiceId,11);expect(j.gateHere().isOpen(j.p)).toBe(true);
  j.seam(bagId,'right');j.stand(bagId,45);ascend(j);
  j.seam(bagId,'down');j.stand(bagId,3);j.walk(1.8,.15);j.seam(sluiceId,'left');j.stand(sluiceId,11);
  // Follow the real shoulder into the service column, which returns down
  // to ordinary Sluice: no climb, teleport or rail shortcut to Store.
  j.walk(40.5);j.stand(sluiceId,12);
  j.walk(28.5);j.stand(sluiceId,14);
  j.walk(27.7,.14);j.tick(25,'left','jump');j.tick(34);j.stand(sluiceId,11);
  j.walk(14.5);
  for(let i=0;i<380&&j.f()<38.9;i++)j.tick(1,'down');
  for(let i=0;i<180&&!(j.f()===39&&j.p.player.onGround);i++)j.tick(1);
  j.stand(sluiceId,39);expect([s.coins,s.deaths,s.abilities]).toEqual([0,0,['double']]);
});

test('096 journal distinguishes a prepared shortcut, and incompatible imported bag addresses do not lose flags or cargo',()=>{
  const s=newSave();s.flags['qi:mill_flour']=1;s.flags['q:mill_flour']=1;s.coins=18;
  const hint=()=>questsForJournal().find(q=>q.id==='mill_flour')!.hint(s);
  expect(hint()).not.toContain('спуск');
  s.flags[release]=1;expect(hint()).toContain('мешочный спуск');
  s.room=bagId;s.saveId='old';s.flags['ab:double']=1;
  const j=fixture(s);j.p.loadRoom(bagId,'save');j.tick(10);
  expect([j.p.def.id,s.room,s.saveId,s.coins]).toEqual(['v_mill_store','v_mill_store','',18]);
  expect(s.flags).toMatchObject({[release]:1,'qi:mill_flour':1,'q:mill_flour':1,'ab:double':1});
  expect(s.abilities).toEqual([]);
});

test('096 physical Bag is reachable from Drive before preparing the independent grille in the regional validator',()=>{
  const isolated={...drive,rows:drive.rows.map(r=>'#'+r.slice(1,-1)+'#'),
    ents:drive.ents!.filter(e=>e.type!=='start'&&e.type!=='gate'&&e.type!=='millBrake'&&e.type!=='lever')};
  const sealedSluice={...sluice,rows:sluice.rows.map((r,y)=>y===0||y===50?'#'.repeat(r.length):r),
    ents:sluice.ents!.filter(e=>e.type!=='gate'||e.flag===release)};
  for(const lever of [false,true]){
    const room={...isolated,ents:[...isolated.ents,{type:'start',x:75,y:28},
      ...(lever?drive.ents!.filter(e=>e.type==='lever'&&e.flag===release):[])]};
    const g=validateWorld([room,bag,sealedSluice],{start:driveId,final:bagId});
    expect(g.reachableRooms).toBe(lever?3:2);
    expect(g.order.includes('flag:'+release+' ('+driveId+')')).toBe(lever);
  }
});
