import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {deserialize,newSave,serialize} from '../src/game/save';
import {Play} from '../src/game/play';
import {mask} from './helpers';
import {Gate} from '../src/game/entities/mech';
import {T} from '../src/engine/tilemap';
import {CAMP_LEDGE_PASSAGE_KEY,CAMP_LEDGE_SEAL_FLAG} from '../src/world/pamir-camp-route';
import {pamirCamp} from '../src/world/expedition-pamir-camp';
import {getRoom} from '../src/world/world';
import {parseRoom} from '../src/world/room';
import {roomInfos} from '../src/ui/worldmap';
import {previewOpenings} from '../src/world/preview-passages';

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





function go(j:Walker,id:string,dir:Action,n=150){
  j.until(()=>j.p.def.id===id,n,dir);
}
function feet(j:Walker,floor:number,n=60){
  j.until(()=>j.p.player.onGround&&foot(j)===floor,n);
}
function dropTo(j:Walker,id:string){
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===id,60);
}

test('Glacier and Camp traverse the dry throat in both directions, with real rest in between',()=>{
  const s=newSave();s.abilities=['double'];
  const j=fixture(s,'p_glacier',14.5,10.375,false);j.tick(8);
  for(const f of [8,5,2])jump(j,14.5,f);
  go(j,'p_camp','jump');
  j.tick(34);
  expect(foot(j)).toBe(48);
  for(const f of [45,42,40,38])jump(j,15.5,f);
  align(j,18.5);
  expect(j.p.ents.find(e=>e.constructor.name==='SavePoint')).toBeDefined();
  j.tick(1,'up');j.tick(20);
  expect(j.p.save.saveId).toBe('p_camp');
  j.tick(1,'jump');j.tick(45);
  align(j,15.5);
  for(const f of [40,42,45,48])drop(j,f);
  dropTo(j,'p_glacier');j.tick(22);
  expect(j.p.hp).toBe(5);
},30_000);

test('Camp-side native strike opens the hidden passage once, never the Ledge face',()=>{
  const s=newSave();s.abilities=['double'];s.flags.v_river_crossing=1;
  const j=fixture(s,'p_camp',2.5,44.375,false);j.tick(8);
  align(j,1.5);
  j.tick(1,'attack');j.tick(16);
  expect(s.flags[CAMP_LEDGE_SEAL_FLAG],j.status()).toBe(1);
  expect(s.collected).not.toContain(CAMP_LEDGE_PASSAGE_KEY);
  go(j,'v_ledge','left');feet(j,11);
  expect(s.collected.filter(k=>k===CAMP_LEDGE_PASSAGE_KEY)).toHaveLength(1);
  go(j,'p_camp','right');feet(j,45);
  expect(s.collected.filter(k=>k===CAMP_LEDGE_PASSAGE_KEY)).toHaveLength(1);
  const prior=deserialize(serialize(s))!;
  const r=fixture(prior,'p_camp',1.5,44.375,false);r.tick(8);
  expect(r.p.map.get(0,44)).toBe(T.EMPTY);
  go(r,'v_ledge','left');feet(r,11);
  expect(prior.collected.filter(k=>k===CAMP_LEDGE_PASSAGE_KEY)).toHaveLength(1);
},30_000);

test('wrong-side blows, absent Double and unauthenticated discovery cannot open the hidden face',()=>{
  for(const legacy of [false,true]){
    const s=newSave();s.flags.v_river_crossing=1;
    s.collected=[CAMP_LEDGE_PASSAGE_KEY];
    s.flags['ab:double']=1;
    if(legacy)s.collected.push('wall:v_ledge:28,14');
    const j=fixture(s,'v_ledge',87.5,10.375,false);
    j.tick(8);align(j,88.4);j.tick(1,'attack');
    if(legacy){
      go(j,'p_camp','right');feet(j,45);
    }else{
      j.tick(100,'right');
      expect(j.p.def.id,j.status()).toBe('v_ledge');
      expect(j.p.ents.find(e=>e instanceof Gate&&e.flag===CAMP_LEDGE_SEAL_FLAG)).toMatchObject({solid:{active:true}});
    }
    expect(s.flags[CAMP_LEDGE_SEAL_FLAG]).toBeUndefined();
  }
  const s=newSave();s.flags['ab:double']=1;
  const j=fixture(s,'p_camp',2.5,44.375,false);
  j.tick(8);align(j,1.5);j.tick(1,'attack');j.tick(90,'left');
  expect(j.p.map.get(0,44)).toBe(T.BREAK);
  expect(j.p.def.id).toBe('p_camp');
  expect(s.flags[CAMP_LEDGE_SEAL_FLAG]).toBeUndefined();
},30_000);

test('Chasm remains independent until authentic relief, report and Hook; late crossing works both ways',()=>{
  for(const omitted of ['relief','report','hook',null]){
    const s=newSave();
    if(omitted!=='relief')s.flags.pamir_relief_done=1;
    if(omitted!=='report')s.flags.p_return_report_sent=1;
    s.abilities=omitted==='hook'?['double']:['double','hook'];
    s.flags['ab:hook']=1;
    const j=fixture(s,'p_camp',18.5,37.375,false);j.tick(10);
    for(const [x,f] of [[25.5,35],[28.5,32],[31.5,29],[37.5,28]] as const)jump(j,x,f);
    align(j,48.5);
    jump(j,53.5,28);
    if(omitted){
      j.tick(120,'right');
      expect(j.p.def.id,j.status()).toBe('p_camp');
      const reverse=fixture(deserialize(serialize(s)),'p_bridge',4.5,27.375,false);reverse.tick(90,'left');
      expect(reverse.p.def.id,reverse.status()).toBe('p_bridge');
    }else{
      go(j,'p_bridge','right');
      align(j,52.5);
      expect(foot(j)).toBe(28);
      align(j,57.5);
      expect(foot(j)).toBe(31);
      // The dry transition does not rely on kit or a spawn teleport.
      align(j,62.5);
      expect(foot(j)).toBe(31);
      align(j,57.5);jump(j,51.5,28);
      go(j,'p_camp','left',370);feet(j,28);
      expect(j.p.hp).toBe(5);
    }
  }
},35_000);

test('Peak shortcuts block an invalid Leopard flag and are reciprocal for the old boss list',()=>{
  for(const won of [false,true]){
    const s=newSave();s.abilities=['double'];
    if(won)s.bosses=['leopard'];else s.flags['boss:leopard']=-1;
    const j=fixture(s,'p_camp',14.5,37.375,false);j.tick(8);
    for(const f of [35,32,29,26,23,20,17,14,11,8,5])jump(j,14.5,f);
    if(won){
      jump(j,14.5,2);go(j,'p_peak','jump');j.tick(30);
      expect(foot(j),j.status()).toBe(29);
      drop(j,31);
      dropTo(j,'p_camp');j.tick(27);
      expect(j.p.hp).toBe(5);
    }else{
      j.tick(50,'jump');
      expect(j.p.def.id).toBe('p_camp');
      const away=fixture(deserialize(serialize(s)),'p_peak',44.5,30.375,false);away.tick(4);
      away.tick(1,'down','jump');away.tick(40);
      expect(away.p.def.id).toBe('p_peak');
    }
  }
},35_000);

test('old invalid Camp address recovers without losing data; legacy Leopard and valid Double keep the safe rest',()=>{
  for(const persistence of ['invalid','double','leopard','oldSeal'] as const){
    const s=newSave();s.room=s.saveId='p_camp';s.flags.v_river_crossing=1;s.flags['ab:double']=8;
    s.coins=111;
    s.collected=['old-item'];
    if(persistence==='double')s.abilities=['double'];
    if(persistence==='leopard')s.bosses=['leopard'];
    if(persistence==='oldSeal')s.collected.push('wall:v_ledge:28,13');
    const j=fixture(deserialize(serialize(s)),'p_camp');j.tick(12);
    expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual(persistence==='invalid'?['p_kishlak',8,5]:['p_camp',38,5]);
    expect(j.p.save).toMatchObject({coins:111,abilities:s.abilities,bosses:s.bosses,collected:s.collected});
  }
},20_000);

test('the existing Glacier mouth and preferred Camp mouth use two genuinely different Ledge routes',()=>{
  const old=newSave();old.abilities=['hook','double'];old.bosses=['leopard'];old.flags.v_river_crossing=1;
  old.collected=['wall:v_ledge:28,13','coins:v_ledge:drip-recess'];
  const j=fixture(old,'p_glacier',6.5,10.375,false);j.tick(10);
  go(j,'v_ledge','left');feet(j,28);
  align(j,76.5);
  jump(j,71.5,27);
  jump(j,68.5,24);
  jump(j,72.5,21);
  jump(j,75.5,18);
  jump(j,80.5,15);
  jump(j,80.5,13);
  jump(j,81.5,11);
  go(j,'p_camp','right');feet(j,45);
  expect(old.collected.filter(k=>k===CAMP_LEDGE_PASSAGE_KEY)).toHaveLength(1);
  expect(old.collected.filter(k=>k==='coins:v_ledge:drip-recess')).toHaveLength(1);
  expect(j.p.hp).toBe(5);
},30_000);


test('Camp footing, normal and concealed map marks come from exact physical faces',()=>{
  const {map,ents}=parseRoom(pamirCamp);
  for(const p of ents.filter(e=>e.type==='start'||e.type==='save'||e.type==='npc')){
    expect([map.get(p.x,p.y-1),map.get(p.x,p.y)]).toEqual([T.EMPTY,T.EMPTY]);
    expect([T.SOLID,T.ONEWAY]).toContain(map.get(p.x,p.y+1));
  }
  const info=roomInfos().get('p_camp')!,ledgeInfo=roomInfos().get('v_ledge')!;
  expect(info.doors.map(d=>d.to).sort()).toEqual(['p_bridge','p_glacier','p_peak']);
  expect(info.hidden.map(d=>d.to)).toEqual(['v_ledge']);
  expect(ledgeInfo.hidden.filter(d=>d.to==='p_camp')).toHaveLength(1);
  expect(info.hidden[0]!.key).toBe(ledgeInfo.hidden.find(d=>d.to==='p_camp')!.key);
  expect(info.secrets).not.toContain(CAMP_LEDGE_PASSAGE_KEY);
  expect(previewOpenings(pamirCamp,getRoom('v_ledge')!,-1,2)).toEqual([]);
  expect(previewOpenings(getRoom('v_ledge')!,pamirCamp,3,0)).toEqual([]);
});
