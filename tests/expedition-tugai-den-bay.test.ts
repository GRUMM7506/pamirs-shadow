import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Boar} from '../src/game/entities/bosses2';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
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

function approach(){
  const s=newSave(),input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const play=new Play(game,s,-1),p=play.player;
  vi.spyOn(play.heroView,'update').mockImplementation(()=>{});
  play.loadRoom('t_poplars',{x:6.5*TILE-p.body.w/2,y:28*TILE-p.body.h});
  const foot=()=>p.bottom/TILE;
  const state=()=>({room:play.def.id,x:p.cx/TILE,foot:foot(),hp:play.hp});
  const tick=(count:number,...keys:Action[])=>{
    for(let n=0;n<count;n++){input.feed(mask(...keys));play.update();}
  };
  const until=(check:()=>boolean,limit:number,...keys:Action[])=>{
    for(let n=0;n<limit&&!check();n++)tick(1,...keys);
    expect(check(),JSON.stringify(state())).toBe(true);
  };
  const standing=(floor:number)=>()=>p.onGround&&foot()===floor;
  tick(8);
  until(()=>play.def.id==='t_den',90,'left');tick(10);
  expect(state()).toMatchObject({room:'t_den',foot:11,hp:5});
  const boar=play.ents.find((e):e is Boar=>e instanceof Boar)!;
  return {s,play,p,foot,state,tick,until,standing,boar};
}

test('native no-kit walk into Den, drop to the eastern shelter floor, climb out and leave without waking Boar',()=>{
  const {s,play,p,state,tick,until,standing,boar}=approach();
  until(()=>p.cx<=80.5*TILE,120,'left');tick(12);
  for(const f of [14,17,20,23,26,29]){
    tick(2);tick(1,'down','jump');until(standing(f),72);
  }
  for(const [x,dir] of [[76.75,'left'],[86.5,'right'],[80.5,'left']] as const){
    until(()=>dir==='left'?p.cx<=x*TILE:p.cx>=x*TILE,105,dir);tick(12);
    expect(play.map.get(Math.floor(p.cx/TILE),29),JSON.stringify(state())).toBe(T.SOLID);
    tick(40,'down');
    expect(state()).toMatchObject({room:'t_den',foot:29,hp:5});
  }
  for(const f of [26,23,20,17,14,11]){
    tick(2);
    // A full ordinary jump, not Double or a body relocation.
    tick(25,'jump');until(standing(f),65);
  }
  expect([boar.awake,play.lockedDoors,s.abilities,s.collected]).toEqual([false,false,[],[]]);
  until(()=>play.def.id==='t_poplars',110,'right');tick(10);
  expect(state()).toMatchObject({room:'t_poplars',foot:28,hp:5});
},30000);

test('native combat shutter seals the whole open throat above its rock foot only after wake',()=>{
  const {play,p,tick,until,boar,state}=approach();
  const gate=play.ents.find((e):e is Gate=>e instanceof Gate&&e.flag==='boss:boar')!;
  expect([gate.y/TILE,gate.h/TILE,gate.solid.active]).toEqual([6,7,false]);
  expect(play.map.get(74,12)).toBe(T.EMPTY);
  expect(play.map.get(74,13)).toBe(T.SOLID);
  until(()=>boar.awake,260,'left');tick(2);
  expect([gate.solid.active,play.lockedDoors]).toEqual([true,true]);
  until(()=>p.cx>=69.5*TILE,60,'right');
  tick(32,'right','jump');tick(10,'right');
  expect(p.cx/TILE,JSON.stringify(state())).toBeLessThan(74);
  expect(state()).toMatchObject({room:'t_den',hp:5});
},15000);
