import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Gate } from '../src/game/entities/mech';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { EXPEDITION } from '../src/world/expedition';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { roomInfos } from '../src/ui/worldmap';
import { RUINS_WELL_BOWL,RUINS_WELL_GATE,RUINS_WELL_REAR,RUINS_WELL_ROOM,RUINS_WELL_SECRET } from '../src/world/expedition-ruins-well';
import { SOGD_SHUTTERS } from '../src/world/sogd-shutters';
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
const well=EXPEDITION.find(r=>r.id===RUINS_WELL_ROOM)!;
const shrine=EXPEDITION.find(r=>r.id==='r_shrine')!;
const bronze=EXPEDITION.find(r=>r.id==='r_boss')!;
const tower=EXPEDITION.find(r=>r.id==='h_tower')!;
const ledger=EXPEDITION.find(r=>r.id==='h_open_ledger')!;

function fixture(save=newSave(),room='r_shrine',px=47.5,py=22.375,checkpoint=false){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE,y=()=>p.player.cy/TILE;
  const hits:Array<{room:string, x:number, y:number, air:number}>=[];
  const damage=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,force)=>{
    hits.push({room:p.def.id,x:x(),y:y(),air:p.player.air});damage(n,from,force);
  });
  const status=()=>p.def.id+' x='+x()+' y='+y()+' feet='+p.player.bottom/TILE+' air='+p.player.air+' hp='+p.hp+' hits='+JSON.stringify(hits);
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,y,until,recorded,status};
}
type Swimmer=ReturnType<typeof fixture>;

const foot=(j:Swimmer)=>j.p.player.bottom/TILE;

function walk(j:Swimmer,target:number,n=400){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function roughWalk(j:Swimmer,target:number,n=800){
  const dir=j.x()<target?'right':'left';
  const done=()=>dir==='right'?j.x()>=target:j.x()<=target;
  let stalled=0;
  for(let i=0;i<n&&!done();i++){
    if(stalled>=5&&j.p.player.onGround){
      j.tick(17,dir,'jump');j.tick(8,dir);stalled=0;
    }else{
      const x=j.x();
      j.tick(1,dir);
      stalled=j.p.player.onGround&&Math.abs(x-j.x())<.03?stalled+1:0;
    }
  }
  expect(done(),j.status()).toBe(true);
}
function align(j:Swimmer,target:number){
  for(let i=0;i<30;i++){
    if(Math.abs(j.x()-target)<.4)return;
    j.tick(Math.max(1,Math.min(24,Math.floor(Math.abs(j.x()-target)*5.2))),j.x()<target?'right':'left');
    j.tick(8);
  }
  throw Error('Cannot align at '+j.status());
}
function descend(j:Swimmer){
  j.tick(6);
  expect(foot(j),j.status()).toBe(23);
  for(const f of [26,29,32]){
    j.tick(1);j.until(()=>foot(j)===f,65,'down');
  }
  j.until(()=>j.p.def.id===RUINS_WELL_ROOM,85,'left');
  j.tick(14);
  align(j,14.65);
}
function climb(j:Swimmer,from:number,to:number){
  for(let f=from-3;f>=to;f-=3){
    j.tick(20,'jump');j.tick(25);
    expect(foot(j),j.status()).toBe(f);
  }
}

test('103 exact reciprocal Shrine and Bronze mouths use the intended gates; future faces remain stone',()=>{
  expect(checkRoomShape(well)).toEqual([]);
  expect([well.x,well.y,well.footprint]).toEqual([-16,5,['11','10','11']]);
  expect(previewOpenings(shrine,well,1,2).map(o=>o.gates)).toEqual([[],[],[]]);
  expect(previewOpenings(well,shrine,0,-1).map(o=>o.gates)).toEqual([[],[],[]]);
  expect(previewOpenings(bronze,well,8,0).map(o=>o.gates)).toEqual(Array.from({length:4},()=>[RUINS_WELL_GATE]));
  expect(previewOpenings(well,bronze,-1,1).map(o=>o.gates)).toEqual(Array.from({length:4},()=>[RUINS_WELL_GATE]));
  expect(previewOpenings(well,tower,2,0)).toEqual([]);
  expect(previewOpenings(well,ledger,1,3)).toEqual([]);
  expect(roomInfos().get(RUINS_WELL_ROOM)?.hintedSecrets).toEqual([]);
  const map=parseRoom(well).map;
  for(const b of boundaries(well))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),`${x},${y}`).toBe((y===0&&x>=13&&x<=16||x===0&&y>=23&&y<=27)?T.EMPTY:T.SOLID);
  }
  const s=parseRoom(shrine).map;
  for(let y=30;y<=33;y++)for(let x=43;x<=46;x++)expect(s.get(x,y)).toBe(T.EMPTY);
  expect([s.get(44,26),s.get(44,27),s.get(44,28),s.get(44,29)]).toEqual([T.FAKE,T.FAKE,T.SOLID,T.SOLID]);
});

test('an ordinary pre-Light hero drops from the Shrine, walks to the lower bowl, and returns by the original well tread',()=>{
  const save=newSave();
  const j=fixture(save);descend(j);
  expect(foot(j),j.status()).toBe(3);
  for(let f=6;f<=33;f+=3){
    j.tick(1);j.until(()=>foot(j)===f,65,'down');
  }
  roughWalk(j,47.2);
  j.tick(7);
  expect(foot(j),j.status()).toBe(46);
  j.tick(50,'light');
  expect(save.flags['well:open']).toBeUndefined();
  roughWalk(j,15.1);
  align(j,14.65);j.tick(22);
  expect(foot(j),j.status()).toBe(33);
  climb(j,33,3);
  j.until(()=>j.p.def.id==='r_shrine',85,'jump');
  j.tick(9);
  expect([j.p.def.id,j.p.hp,j.p.save.deaths],j.status()).toEqual(['r_shrine',5,0]);
  expect(foot(j),j.status()).toBe(32);
  align(j,47.5);
  climb(j,32,23);
  expect(save.abilities).toEqual([]);
  expect(save.flags['r_shrine_return:open']).toBeUndefined();
  expect(save.collected).not.toContain(RUINS_WELL_SECRET);
});

test('neither separate key nor an old Bronze win substitutes for the two physical doors',()=>{
  const cases:Array<[Record<string,number>,boolean]>=[
    [{},false],[{'well:open':1},false],[{[SOGD_SHUTTERS]:1},false],[{'well:open':1,[SOGD_SHUTTERS]:1},true],
  ];
  for(const [flags,open] of cases)for(const [room,x,y,dir,dest] of [
    [RUINS_WELL_ROOM,2.1,27.375,'left','r_boss'],
    ['r_boss',237.3,10.375,'right',RUINS_WELL_ROOM],
  ] as const){
    const save=newSave();save.abilities.push('dash','light');save.flags={...save.flags,...flags,'boss:bronze':1};
    const j=fixture(save,room,x,y,false);
    const gate=j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===RUINS_WELL_GATE)!;
    expect(gate.solid.active,j.status()).toBe(!open);
    j.tick(20,dir);
    if(j.p.def.id===room){j.tick(1,dir,'dash');j.tick(20,dir);}
    expect(j.p.def.id,j.status()).toBe(open?dest:room);
    expect(j.p.hp,j.status()).toBe(5);
  }
});

test('the optional annex remains outside the unwon arena; a historical Bronze win restores the dry hall path',()=>{
  for(const won of [false,true]){
    const save=newSave();save.abilities.push('light');
    save.flags['well:open']=save.flags[SOGD_SHUTTERS]=1;
    if(won)save.bosses.push('bronze');
    const j=fixture(save,RUINS_WELL_ROOM,2.6,27.375,false);
    j.until(()=>j.p.def.id==='r_boss',55,'left');
    roughWalk(j,won?145:154,1500);
    const seal=j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===RUINS_WELL_REAR)!;
    expect(seal.solid.active,j.status()).toBe(!won);
    if(!won)j.tick(115,'left');
    expect(j.x(),j.status())[won?'toBeLessThan':'toBeGreaterThan'](151);
    expect(j.p.bossActive,j.status()).toBeNull();
    roughWalk(j,237.9,1500);
    j.until(()=>j.p.def.id===RUINS_WELL_ROOM,55,'right');
    expect(j.p.hp,j.status()).toBe(5);
  }
});

test('the old secret is intentional, kept off the bowl path and opened only from behind its old seal',()=>{
  const save=newSave();
  const front=fixture(save,RUINS_WELL_ROOM,26.6,14.375,false);
  front.tick(1,'right');front.tick(1,'attack');front.tick(15);
  expect(front.p.map.get(28,14)).toBe(T.BREAK);
  expect(save.collected).not.toContain(RUINS_WELL_SECRET);
  const j=fixture(save,RUINS_WELL_ROOM,35.3,10.375,false);
  j.until(()=>foot(j)===15,65,'down');
  walk(j,29.45);j.tick(3);
  expect(save.collected).toContain(RUINS_WELL_SECRET);
  j.tick(1,'attack');j.tick(18);
  expect([j.p.map.get(28,13),j.p.map.get(28,14)]).toEqual([T.EMPTY,T.EMPTY]);
  expect(save.collected.some(k=>k==='wall:r_well:28,13'||k==='wall:r_well:28,14')).toBe(true);
  const persisted=fixture(deserialize(serialize(save))!,RUINS_WELL_ROOM,29.5,14.375,false);
  expect(persisted.p.map.get(28,14)).toBe(T.EMPTY);
  expect(persisted.p.save.collected.filter(k=>k===RUINS_WELL_SECRET)).toHaveLength(1);
});

test('owned held Light at the dry bowl saves the original opening flag, not any other gate or secret',()=>{
  const save=newSave();save.abilities.push('light');
  const j=fixture(save,RUINS_WELL_ROOM,RUINS_WELL_BOWL.x+.5,RUINS_WELL_BOWL.y+.375,false);
  j.tick(6);
  expect(foot(j),j.status()).toBe(46);
  j.tick(75,'light');
  expect(save.flags['well:open']).toBe(1);
  expect(save.flags[SOGD_SHUTTERS]).toBeUndefined();
  expect(save.flags['r_shrine_return:open']).toBeUndefined();
  expect(save.collected).not.toContain(RUINS_WELL_SECRET);
  expect(j.recorded).toHaveLength(1);
  expect(deserialize(j.recorded[0]!)?.flags['well:open']).toBe(1);
  j.tick(45,'light');
  expect(j.recorded).toHaveLength(1);
});

test('a historical Well checkpoint lands dry, and the Tower/Ledger faces resist travel with every future key',()=>{
  const save=newSave();save.room=save.saveId=RUINS_WELL_ROOM;save.coins=59;
  save.abilities.push('light','dash','double','wall','hook','pogo','swim');
  for(const boss of ['serpent','dev','nahang','bronze','dark','leopard','shadow']){
    save.flags['boss:'+boss]=1;
  }
  for(const key of ['well:open',SOGD_SHUTTERS,'sim:well','h_ledger_witnessed'])save.flags[key]=1;
  save.collected.push('wall:r_well:28,14');
  const old=fixture(save,RUINS_WELL_ROOM,0,0,true);
  old.tick(5);
  expect([foot(old),old.p.player.inWater,save.coins,old.p.map.get(28,14)]).toEqual([3,false,59,T.EMPTY]);
  const towerFace=fixture(save,RUINS_WELL_ROOM,57.1,12.375,false);
  towerFace.tick(30,'right');towerFace.tick(1,'right','dash');towerFace.tick(30,'right');
  expect(towerFace.p.def.id,towerFace.status()).toBe(RUINS_WELL_ROOM);
  const ledgerFace=fixture(save,RUINS_WELL_ROOM,45.5,45.375,false);
  ledgerFace.tick(75,'down');ledgerFace.tick(15,'down','jump');
  expect(ledgerFace.p.def.id,ledgerFace.status()).toBe(RUINS_WELL_ROOM);
  expect([towerFace.p.hp,ledgerFace.p.hp]).toEqual([5,5]);
});

test('the original Shrine start really reaches the new throat without touching the ability bowl or the cooling jar',()=>{
  const save=newSave();save.abilities.push('swim');save.bosses.push('nahang');save.flags.r_threshold_witnessed=1;
  const j=fixture(save,'r_shrine',0,0,true);
  j.tick(4);
  expect([j.p.def.id,foot(j)]).toEqual(['r_shrine',11]);
  walk(j,36.55);
  align(j,36.65);j.tick(8);
  expect(foot(j),j.status()).toBe(14);
  j.until(()=>foot(j)===23,70,'down');
  walk(j,47.4,90);align(j,47.5);j.tick(10);
  descend(j);
  expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual([RUINS_WELL_ROOM,3,5]);
  expect(save.abilities).toEqual(['swim']);
  expect(save.collected).toEqual([]);
});
