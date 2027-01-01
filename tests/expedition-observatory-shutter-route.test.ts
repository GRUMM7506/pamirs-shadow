import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {deserialize,newSave,serialize} from '../src/game/save';
import {Play} from '../src/game/play';
import {mask} from './helpers';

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
function fixture(save=newSave(),room='p_glacier',px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE;
  const damage:Array<[number,number,number]>=[], hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,forced)=>{
    damage.push([x(),p.player.bottom/TILE,from/TILE]);
    hurt(n,from,forced);
  });
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp+' damage='+JSON.stringify(damage);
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
  return {p,tick,x,until,recorded,status};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=400){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function align(j:Walker,x:number){
  walk(j,x);j.tick(10);
}
function jump(j:Walker,to:number,floor:number,doubleAt=0){
  j.tick(2);
  const close=()=>Math.abs(j.x()-to)<.2;
  for(let i=0;i<55;i++){
    if(i>0&&j.p.player.onGround&&foot(j)===floor&&close()){j.tick(5);return;}
    const steer=close()?[]:j.x()<to?['right' as const]:['left' as const];
    const keys:Action[]=[...steer];
    if(doubleAt ? i<doubleAt-1 || (i>=doubleAt&&i<doubleAt+17) : i<24)keys.push('jump');
    j.tick(1,...keys);
  }
  expect([foot(j),Math.round(j.x())],j.status()).toEqual([floor,Math.round(to)]);
}


function drop(j:Walker,floor:number,frames=50) {
  j.tick(2);
  j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===floor,frames);
}





import { windGust } from '../src/game/player';
import { OBSERVATORY as O } from '../src/world/observatory';
import { OBSERVATORY_SHUTTER_LAYOUT as a } from '../src/world/observatory-shutter-route';
import { Observatory } from '../src/game/entities/observatory';

const fullyReady=()=>{
  const s=newSave();
  s.abilities=['dash','pogo','wall','swim','light','double','hook'];
  s.flags={p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1,[O.quest]:1};
  s.bosses=['dark','leopard'];
  return s;
};
function go(j:Walker,id:string,dir:Action,n=420){
  j.until(()=>j.p.def.id===id,n,dir);j.tick(14);
}

test('authored Observatory to Gallery through the real rings and ordinary dry return',()=>{
  const s=fullyReady();
  const j=fixture(s,'p_star',71.5,41.375,false);j.tick(10);
  go(j,'p_star_eaves','right');
  align(j,11.5);
  j.tick(1,'right','up','dash');j.tick(6,'right','up');j.tick(1,'right','up','dash');
  j.until(()=>j.p.player.hookTarget?.x===21.5*TILE,45,'right','up');
  go(j,'p_star_shutter','right');
  expect([foot(j),j.p.hp],j.status()).toEqual([28,5]);
  align(j,25.5);
  jump(j,28.5,27);align(j,31.5);
  jump(j,32.5,26);jump(j,34.5,25);
  align(j,40.5);
  expect([j.p.wind(),foot(j),j.p.hp],j.status()).toEqual([0,25,5]);
  expect(s.flags[O.shutter]).toBeUndefined();
  j.until(()=>windGust(j.p.time+1)<=.63,420);
  j.tick(1,'up');j.tick(4);
  expect([s.flags[O.shutter],s.flags[O.beacon],s.coins],j.status()).toEqual([1,undefined,0]);
  expect(j.recorded.filter(row=>deserialize(row)?.flags[O.shutter]===1)).toHaveLength(1);
  for(let i=0;i<3;i++){j.tick(2);j.tick(1,'up');}
  expect(j.recorded.filter(row=>deserialize(row)?.flags[O.shutter]===1)).toHaveLength(1);
  go(j,'p_star_eaves','left');align(j,30.5);
  j.tick(33,'left');j.tick(14);
  expect(foot(j),j.status()).toBe(16);
  align(j,12);
  for(const f of [14,11])jump(j,11.5,f);
  go(j,'p_star','left');
  expect(j.p.hp).toBe(5);
  expect(s.flags[O.shutter]).toBe(1);
},35000);

test('native station rejects missing proof, missing actual Hook and strong wind; legal calm works unbuffed',()=>{
  for(const omitted of ['quest','hook','gust',null]){
    const s=fullyReady();
    if(omitted==='quest')s.flags[O.quest]=-1;
    if(omitted==='hook'){s.abilities=s.abilities.filter(a=>a!=='hook');s.flags['ab:hook']=1;}
    const j=fixture(s,'p_star_shutter',40.5,24.375,false);j.tick(16);
    expect(j.p.ents.filter(e=>e instanceof Observatory&&e.part==='shutter')).toHaveLength(1);
    j.until(()=>omitted==='gust'?windGust(j.p.time+1)>.75:windGust(j.p.time+1)<=.63,420);
    j.tick(1,'up');j.tick(3);
    expect(s.flags[O.shutter],j.status()).toBe(omitted?undefined:1);
    expect(j.recorded.filter(row=>deserialize(row)?.flags[O.shutter]===1)).toHaveLength(omitted?0:1);
    expect(s.flags[O.beacon]).toBeUndefined();
  }
},30000);

test('old complete state restores at the new safe west landing, while an invalid address follows the old Eaves fallback',()=>{
  for(const approved of [false,true]){
    const s=approved?fullyReady():newSave();
    s.room=s.saveId='p_star_shutter';s.coins=127;
    s.flags[O.shutter]=1;
    s.collected=['old-thing'];
    const r=fixture(deserialize(serialize(s)),'p_star_shutter');r.tick(8);
    expect(r.p.def.id,r.status()).toBe(approved?'p_star_shutter':'v_wall');
    if(approved)expect([Math.floor(r.x()),foot(r),r.p.hp]).toEqual([a.start[0],28,5]);
    expect(r.p.save).toMatchObject({flags:s.flags,coins:s.coins,collected:s.collected,abilities:s.abilities,bosses:s.bosses});
  }
},20000);

test('the supported north lookout has an ordinary safe descent and no future exit',()=>{
  const s=fullyReady();
  s.flags[O.shutter]=1;s.flags[O.beacon]=1;
  const j=fixture(s,'p_star_shutter',40.5,24.375,false);j.tick(15);
  align(j,44.3);
  jump(j,45.3,22);align(j,46.45);
  jump(j,48.2,21);
  for(const [x,f] of [[51.5,18],[55.5,15],[58.5,12],[60.15,11]] as const)jump(j,x,f,14);
  j.tick(120,'right');
  expect([j.p.def.id,j.p.hp],j.status()).toEqual(['p_star_shutter',5]);
  align(j,63.5);
  walk(j,58.5);
  j.tick(25);
  expect(foot(j),j.status()).toBe(12);
  align(j,57.3);
  drop(j,15);
  walk(j,52.5);j.tick(30);
  expect(foot(j),j.status()).toBe(18);
  walk(j,47.5);j.tick(25);
  expect(foot(j),j.status()).toBe(22);
  go(j,'p_star_eaves','left');
  expect(j.p.hp).toBe(5);
},30000);

test('historical Gallery retains Eaves and Beacon; live Copper inset is the separate hidden gated collar',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {T}=await import('../src/engine/tilemap');
  const {boundaries,checkRoomShape,parseRoom}=await import('../src/world/room');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const {makeObservatoryShutter}=await import('../src/world/expedition-observatory-shutter');
  const {PAMIR_COPPER_ENTRY_GATE}=await import('../src/world/copper-route');
  const get=(id:string)=>EXPEDITION.find(r=>r.id===id);
  const d=get('p_star_shutter')!,eaves=get('p_star_eaves')!,copper=get('p_copper')!,{map,ents}=parseRoom(d);
  const old=makeObservatoryShutter(true),oldMap=parseRoom(old).map;
  expect([d.x,d.y,d.footprint]).toEqual([20,-11,['011','110','000']]);
  expect(checkRoomShape(d)).toEqual([]);
  for(const b of boundaries(d))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    const older=(x===0&&y>=23&&y<=27)||(x===89&&y>=6&&y<=10);
    expect(oldMap.get(x,y),`${x},${y}`).toBe(older?T.EMPTY:T.SOLID);
    expect(map.get(x,y),`${x},${y}`).toBe(older||y===33&&x>=13&&x<=16?T.EMPTY:T.SOLID);
  }
  for(const [x,y] of [a.start,a.station]){
    expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  }
  for(const [l,r,y] of [[...a.copper]] as const)
    for(let x=l;x<=r;x++)expect([oldMap.get(x,y),map.get(x,y),map.get(x,y-1),map.get(x,31),map.get(x,28)]).toEqual([T.SOLID,T.EMPTY,T.EMPTY,T.ONEWAY,T.ONEWAY]);
  expect(get('p_star_beacon')).toBeDefined();
  expect(copper.secret).toBe(true);
  expect(d.ents?.filter(e=>e.flag===PAMIR_COPPER_ENTRY_GATE)).toEqual([{type:'gate',x:13,y:33,w:4,h:1,flag:PAMIR_COPPER_ENTRY_GATE,style:'stone'}]);
  expect(d.ents?.filter(e=>e.flag!==PAMIR_COPPER_ENTRY_GATE)).toEqual(old.ents);
  expect(previewOpenings(d,copper,0,2)).toEqual([]);
  const reverse=previewOpenings(copper,d,0,-1);
  expect(reverse).toHaveLength(3);
  expect(reverse.every(s=>s.verticalTravel&&s.gates.length===1&&s.gates[0]===PAMIR_COPPER_ENTRY_GATE)).toBe(true);
  expect(ents.filter(e=>['coins','save','heart','secret','vessel'].includes(e.type))).toEqual([]);
  for(const seam of [previewOpenings(eaves,d,2,0),previewOpenings(d,eaves,-1,1)]){
    expect(seam).toHaveLength(4);
    expect(seam.every(s=>!s.verticalTravel&&s.gates.length===0)).toBe(true);
  }
});
