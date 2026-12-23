import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeSaltStep} from '../src/world/expedition-salt-step';
import {makeWaterlineRock} from '../src/world/expedition-waterline-rock';
import {makeBrokenSpur} from '../src/world/expedition-broken-spur';
import {STEP_LAYOUT as S,STEP_ROOM,STEP_ROCK_GATE,STEP_SPUR_GATE,isAuthoredSaltStep} from '../src/world/salt-step-route';
import {boundaries,parseRoom,type RoomDef} from '../src/world/room';
import {mask,TestHost} from './helpers';
import {crossing,openSeams} from '../src/world/threshold';

vi.mock('../src/world/world',()=>({
  roomAtCell:(x:number,y:number)=>x===-32&&y===-13?makeSaltStep(true,true):undefined,
}));

type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,wall=false){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,wall?['wall']:[]);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
  if(def.id==='l_rock')openSeams(def,map);
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE, feet=()=>p.bottom/TILE;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);
      expect(p.inWater,`wet x${cx()}/f${feet()}`).toBe(false);
      if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw new Error(`embedded x${cx()}/f${feet()}`);
    }
  };
  const walk=(to:number)=>{
    const dir=cx()<to?'right':'left';
    for(let i=0;i<650&&(dir==='right'?cx()<to:cx()>to);i++)tick(1,dir);
    tick(10);
  };
  const stand=(f:number)=>expect([p.onGround,feet()],`x${cx()}/f${feet()}`).toEqual([true,f]);
  const jump=(target:number,f:number)=>{
    tick(2);
    for(let i=0;i<68;i++){
      if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}
      const keys:Parameters<typeof mask>=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];
      if(i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(cx())]).toEqual([f,Math.round(target)]);
  };
  tick(4);
  const drop=(f:number)=>{
    tick(2);tick(1,'down','jump');tick(28);stand(f);
  };
  return {player:p,h,map,cx,feet,tick,walk,stand,jump,drop};
}

const step=makeSaltStep(true,true),rock=makeWaterlineRock(true,true),spur=makeBrokenSpur(true);

test('167 uses exactly the two real gated pairs, genuine ice and supported rough study; Satchel is solid',()=>{
  expect(isAuthoredSaltStep(step)).toBe(true);
  expect([step.id,step.x,step.y,step.footprint,step.secret]).toEqual([STEP_ROOM,-33,-16,['011','010','111','010'],true]);
  const off=makeSaltStep(),oldRock=makeWaterlineRock(true),oldSpur=makeBrokenSpur();
  for(const b of boundaries(step))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(step.rows[y]![x],x+','+y).toBe(x===89&&y>=40&&y<=44||x>=43&&x<=46&&y===67?'.':'#');
    expect(off.rows[y]![x]).toBe('#');
  }
  for(let x=13;x<=16;x++){
    expect([rock.rows[17]![x],oldRock.rows[17]![x]]).toEqual(['.','#']);
    expect([step.rows[67]![x+30],step.rows[66]![x+30],step.rows[65]![x+30]]).toEqual(['.','.','=']);
  }
  for(let y=57;y<=61;y++){
    expect([spur.rows[y]![0],oldSpur.rows[y]![0]]).toEqual(['.','#']);
    expect(step.rows[y-17]![89]).toBe('.');
  }
  for(const [r,x,y,w,h,flag] of [[step,43,67,4,1,STEP_ROCK_GATE],[rock,13,17,4,1,STEP_ROCK_GATE],
    [step,89,40,1,5,STEP_SPUR_GATE],[spur,0,57,1,5,STEP_SPUR_GATE]] as const)
    expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,flag]]);
  const {map,ents}=parseRoom(step);
  for(let x=S.slick[0];x<=S.slick[1];x++)expect(map.get(x,43)).toBe(T.ICE);
  for(const [x,y] of [S.start,S.rockStart,S.study])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.filter(e=>e.type!=='gate').map(e=>e.type)).toEqual(['start','saltStudy']);
});

test('prior Rock gauge/Spur/Wool and prior Spur upper bowl, gates and lower old hatch are byte unchanged outside the support geometry',()=>{
  const oldRock=makeWaterlineRock(true),oldSpur=makeBrokenSpur();
  expect(rock.ents?.filter(e=>!(e.type==='gate'&&e.y===17))).toEqual(oldRock.ents);
  expect(spur.ents?.filter(e=>!(e.type==='gate'&&e.x===0))).toEqual(oldSpur.ents);
  for(const [before,after] of [[oldRock,rock],[oldSpur,spur]] as const){
    for(let y=0;y<before.rows.length;y++)for(let x=0;x<before.rows[y]!.length;x++){
      if(before.rows[y]![x]===after.rows[y]![x])continue;
      const allowed=before===oldRock ? (x===12||x===17)&&y>=22&&y<=23||x>=13&&x<=16&&(y>=17&&y<=21||y===24||y===27) : x<=40&&y>=57&&y<=61||x===40&&y===62;
      expect(allowed,[before.id,x,y].join(',')).toBe(true);
      expect(after.footprint?.[Math.floor(y/17)]?.[Math.floor(x/30)]).toBe('1');
    }
  }
});

test('ordinary crossing from the old Spur refuge reaches both dry faces before the upper wind or Wall',()=>{
  const outward=fixture(spur,45.5,65);
  outward.jump(45.5,62);outward.stand(62);
  outward.tick(400,'left');outward.stand(62);expect(outward.cx()).toBeLessThan(0);
  const returnSpur=fixture(spur,1.5,62);
  returnSpur.walk(45.45);returnSpur.stand(62);returnSpur.drop(65);
  const fromStep=fixture(step,81.5,45);
  fromStep.tick(100,'right');fromStep.stand(45);expect(fromStep.cx()).toBeGreaterThan(90);
  const closed=fixture(spur,4.5,62,{x:0,y:57,w:1,h:5});
  closed.tick(80,'left');closed.stand(62);expect(closed.cx()).toBe(1.3125);
  closed.walk(45.45);closed.drop(65);
});

test('Step dry shaft has a deliberate reversible downward route and safe closed recovery',()=>{
  const f=fixture(step,81.5,45);
  f.walk(44.45);f.stand(45);f.tick(40);f.stand(45);
  for(const n of [47,50,53,56,59,62,65])f.drop(n);
  f.tick(1,'down','jump');f.tick(30);expect(f.player.y/TILE).toBeGreaterThan(68);
  const closed=fixture(step,44.5,65,{x:43,y:67,w:4,h:1});
  closed.drop(67);
  for(const n of [65,62,59,56,53,50,47,45])closed.jump(44.5,n);
  closed.walk(81.5);closed.stand(45);
});

test('old Rock catch climbs towards the real Wall shaft without changing its dry bailout',()=>{
  const f=fixture(rock,15.5,30,undefined,true);
  for(const n of [27,24,21])f.jump(15.5,n);
  f.walk(13.55);f.stand(21);
  f.tick(2);
  for(let t=0;t<24&&f.player.wallDir!==-1;t++)f.tick(1,'left','jump');
  expect(f.player.wallDir,[f.cx(),f.feet()].join()).toBe(-1);
  f.tick(2,'left');
  const old={x:f.player.cx,y:f.player.cy};
  for(let t=0;t<28&&f.player.cy/TILE>=17;t++)f.tick(1,'right','jump');
  expect(f.h.events).toContain('walljump');
  expect(crossing(rock,old.x,old.y,f.player.cx,f.player.cy)).toEqual({side:'u',cx:-32,cy:-13});
  const arrived=fixture(rock,15.5,21);
  for(const n of [24,27,30])arrived.drop(n);
  const closed=fixture(rock,15.5,21,{x:13,y:17,w:4,h:1},true);
  closed.tick(100,'left','jump');expect(closed.player.bottom/TILE).toBeGreaterThan(18);
  closed.walk(15.5);for(const n of [24,27,30])closed.drop(n);
});

test('dry salt study uses genuine ice and both missed lip ends recover before the lower shortcut',()=>{
  const f=fixture(step,34.5,45);
  f.walk(30.7);f.stand(45);f.tick(15,'left','jump');
  for(let t=0;t<30&&!f.player.onIce;t++)f.tick(1);
  expect(f.player.onIce,[f.cx(),f.feet()].join()).toBe(true);
  f.walk(17.5);f.stand(43);expect(f.player.onIce).toBe(false);
  f.walk(11.45);f.stand(45);
  f.jump(15.5,43);f.stand(43);
  f.walk(25.5);f.stand(43);
  f.walk(28.1);f.tick(12);f.stand(45);f.drop(47);
  f.jump(30.25,45);f.walk(36.5);f.stand(45);
});
