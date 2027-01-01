import './helpers/quiet-passages';
import {T} from '../src/engine/tilemap';
import {makeRigger} from '../src/world/expedition-rigger';
import {makeUpperPierRoom,UPPER_PIER_LAYOUT as C,UPPER_PIER_NET,UPPER_PIER_ROOM as CROWN} from '../src/world/expedition-upper-pier';
import {RIGGER_LAYOUT as R,RIGGER_ROOM,isAuthoredRigger} from '../src/world/rigger-route';
import {previewOpenings} from '../src/world/preview-passages';
import {boundaries,parseRoom} from '../src/world/room';
import {getRoom} from '../src/world/world';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {newSave,serialize} from '../src/game/save';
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
function fixture(save=newSave(),room='l_crown',px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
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

function walk(j:Walker,target:number,n=650){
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





function drop(j:Walker,f:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,75);
}
function enter(j:Walker,hold=false){
  if(hold)j.until(()=>j.p.def.id===RIGGER_ROOM,75,'down');
  else{
    j.tick(2);j.tick(1,'down','jump');
    j.until(()=>j.p.def.id===RIGGER_ROOM,65);
  }
  j.tick(9);
  expect([foot(j),j.p.hp,j.p.player.onGround],j.status()).toEqual([2,5,true]);
}
function leave(j:Walker){
  j.until(()=>j.p.def.id===CROWN,55,'jump');j.tick(60);
  expect([foot(j),j.p.hp,j.p.player.onGround],j.status()).toEqual([33,5,true]);
}

test('real walk from old dock across retry deck, intentional drop and ordinary Rigger round trip with no kit or net',()=>{
  const s=newSave(),j=fixture(s,CROWN,2.5,27.375,false);j.tick(10);
  align(j,70.5);expect(foot(j),j.status()).toBe(33);
  align(j,85.5);expect([j.p.def.id,foot(j)],j.status()).toEqual([CROWN,33]);
  align(j,74.5);expect(foot(j),j.status()).toBe(33);
  enter(j);
  for(const f of [5,8,11,14,17])drop(j,f);
  align(j,22.5);
  expect([foot(j),j.p.player.onGround,s.flags[UPPER_PIER_NET]],j.status()).toEqual([19,true,undefined]);
  align(j,18.85);jump(j,15.5,17);align(j,14.5);
  for(const f of [14,11,8,5,2])jump(j,14.5,f);
  leave(j);
  // Both original routes remain immediately usable from the retry deck.
  jump(j,74.5,30);align(j,75.95);jump(j,77.5,27);
  jump(j,75.8,25);
  expect([foot(j),j.p.hp,s.abilities,s.coins,s.collected,s.deaths],j.status()).toEqual([25,5,[],0,[],0]);
},65000);

test('a horizontal Dash does not drop the crane deck; deliberate Down alone and a fresh ordinary jump cross',()=>{
  const s=newSave();s.abilities=['dash'];
  const j=fixture(s,CROWN,69.5,32.375,false);j.tick(10);
  j.tick(1,'right','dash');j.tick(13,'right');j.tick(9);
  expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual([CROWN,33,5]);
  align(j,74.4);enter(j,true);
  leave(j);
  expect([j.p.def.id,foot(j),s.flags[UPPER_PIER_NET],s.deaths],j.status()).toEqual([CROWN,33,undefined,0]);
},16000);

test('isolated native one-way seam is the only deck change; the new room is dry and all real actors are supported',()=>{
  const crown=makeUpperPierRoom(true,true,true,true),old=makeUpperPierRoom(true,true,true),rigger=getRoom(RIGGER_ROOM)!;
  expect(isAuthoredRigger(rigger)).toBe(true);
  expect([rigger.x,rigger.y,rigger.footprint]).toEqual([-17,-15,['1','1']]);
  expect(crown.ents!.filter(e=>e.type!=='riggerFloatPost')).toEqual(old.ents);
  expect(crown.ents!.filter(e=>e.type==='riggerFloatPost')).toEqual([{type:'riggerFloatPost',x:R.float[0],y:R.float[1]}]);
  let changed=0;
  for(let y=0;y<crown.rows.length;y++)for(let x=0;x<crown.rows[y]!.length;x++){
    if(crown.rows[y]![x]===old.rows[y]![x])continue;
    changed++;
    expect([y,x>=73&&x<=76,old.rows[y]![x],crown.rows[y]![x]]).toEqual([33,true,'#','=']);
  }
  expect(changed).toBe(4);
  const a=parseRoom(crown).map,{map,ents}=parseRoom(rigger),closed=parseRoom(makeRigger()).map;
  for(const b of boundaries(rigger))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(y===0&&x>=13&&x<=16?T.EMPTY:T.SOLID);
    expect(closed.get(x,y)).toBe(T.SOLID);
  }
  for(const [x,y] of [C.crane,C.winch,R.float])expect([a.get(x,y),a.get(x,y+1)]).toEqual([T.EMPTY,T.SOLID]);
  expect(ents.map(e=>[e.type,e.x,e.y])).toEqual([['start',19,18],['riggerKnot',22,18],['sign',18,18]]);
  for(const e of ents)expect([map.get(e.x,e.y-1),map.get(e.x,e.y),map.get(e.x,e.y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  for(const previews of [previewOpenings(crown,rigger,2,2),previewOpenings(rigger,crown,0,-1)]){
    expect(previews).toHaveLength(3);
    expect(previews.every(p=>p.verticalTravel&&p.gates.length===0)).toBe(true);
  }
});
