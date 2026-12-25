/** Stage 102 runtime observations and proofs. Input always goes through Chromium. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Solid} from '../../src/engine/tilemap';
import type {Lang} from '../../src/game/settings';
import {HOME,HOME_REWARD} from '../../src/world/flooded-home';
import type {CaissonNative} from './caisson-native';
import {bell,bellSlot,D,kitchen,kitchenAdvance,kitchenDialog,kitchenRead,kitchenUp,L,R,stairs,talkGulchehra,U} from './kitchen-native';
import {dry} from './kitchen-plan';

type W=Window & {__game:Game};
type Step=(j:CaissonNative)=>Promise<unknown>;

export interface StairCourse {
  kitchenEastToWestAir:Step;
  kitchenStoveToWestAir:Step;
  kitchenWestAirToSeam:Step;
  kitchenSeamToWestAir:Step;
  kitchenWestAirToEastAir:Step;
  stairsSeamToAir:Step;
  stairsAirToSeam:Step;
  dryPinAttempt:Step;
  airToWetPin:Step;
  rideToDry:Step;
  airToRaftLaunch:Step;
  airToRaft:Step;
  raftToRubbing:Step;
  rubbingToAir:Step;
}
const independent=['q:flood_record','qi:flood_record','lake_names_restored','l_guide_done','l_guide_bell',
  'l_guide_line','l_boat_log','l_hold_drained','talk:expedition:safePier'];
const project=['design:room','design:west'];
const future=['l_door','a_closet','r_line'];

export const readStairs=(page:Page)=>page.evaluate(({size,keys,home,project,future,water,stone,empty})=>{
  const p=(window as unknown as W).__game.scene as Play;
  const saved=(k:string)=>p.save.flags[k]??0;
  const entity=p.ents.find(e=>'top' in e&&'solid' in e) as unknown as
    {x:number,y:number,w:number,top:number,solid:Solid}|undefined;
  const pinned=p.def.ents?.find(e=>e.type==='floodedHome'&&e.part==='pin');
  const marked=p.def.ents?.find(e=>e.type==='floodedHome'&&e.part==='rubbing');
  const solidRect=(x:number,y:number,w:number,h:number)=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w))).every(v=>v===stone);
  return {room:p.def.id,checkpoint:p.save.saveId,x:p.player.cx/size,y:p.player.cy/size,bottom:p.player.bottom/size,
    wet:p.player.inWater,headWet:p.map.at(p.player.cx,p.player.y+4)===water,grounded:p.player.onGround,
    flow:p.current(p.player.cx,p.player.cy),air:p.player.air,hp:p.hp,deaths:p.save.deaths,coins:p.save.coins,swim:p.has('swim'),
    quest:saved(home.quest),seen:saved(home.kitchen),raised:saved(home.raised),rubbing:saved(home.rubbing),
    unrelated:Object.fromEntries(keys.map(k=>[k,saved(k)])),
    design:project.map(saved),visitedFuture:future.filter(id=>p.save.visited.includes(id)),
    raft:entity?{x:entity.x/size,w:entity.w/size,y:entity.y/size,stop:entity.top/size,
      active:entity.solid.active,oneWay:entity.solid.oneWay,
      ownsCollider:p.map.solids.includes(entity.solid)}:null,
    pin:pinned&&[pinned.x,pinned.y],mark:marked&&[marked.x,marked.y],
    stairsStone:[solidRect(0,6,1,5),solidRect(13,0,4,1)],
    closetRoof:p.def.id==='l_home_stairs'?Array.from({length:4},(_,i)=>p.map.get(13+i,0)):null,
    closetRoofOpen:p.def.id==='l_home_stairs'?[13,14,15,16].every(x=>p.map.get(x,0)===empty):null,
    closetRoofClosed:p.map.solids.find(s=>!s.oneWay&&s.x===13*size&&s.y===0&&s.w===4*size&&s.h===size)?.active??null,
    doorShutter:p.def.id==='l_home_stairs'?p.map.solidRect(1,6*size+1,size-2,5*size-2):null,
    lineShutter:p.map.solids.find(s=>!s.oneWay&&s.x===43*size&&s.y===50*size&&s.w===4*size&&s.h===size)?.active??null,
    toast:p.toast?.text??null,
  };
},{size:TILE,keys:independent,home:HOME,project,future,water:T.WATER,stone:T.SOLID,empty:T.EMPTY});

export async function kitchenApproachSlot(page:Page,seen:boolean,lang:Lang='ru'){
  // Used only for scope-limited gate/touch tests. The full positive proof
  // starts at the real Guide Bell and enters both rooms from a live seam.
  const j=await bellSlot(page,{room:kitchen,saveId:kitchen,flags:{[HOME.quest]:1,[HOME.kitchen]:Number(seen)}},lang);
  expect(await j.boot()).toMatchObject({room:kitchen,...dry});
  return j;
}

export async function enterStairs(page:Page,j:CaissonNative,p:StairCourse,info?:TestInfo){
  await p.kitchenWestAirToSeam(j);
  expect(await readStairs(page)).toMatchObject({room:kitchen,quest:1,seen:1,wet:true,hp:5,deaths:0});
  await j.through([L],stairs,80);
  if(info)await j.capture(info,'stairs-wet-real-entry');
  await p.stairsSeamToAir(j);
  expect(await j.pocket('Stairs first dry refuge after real wet entry')).toMatchObject({room:stairs,...dry});
}

export async function leaveStairs(page:Page,j:CaissonNative,p:StairCourse,info?:TestInfo){
  await p.stairsAirToSeam(j);
  expect(await readStairs(page)).toMatchObject({room:stairs,seen:1,wet:true,hp:5,deaths:0});
  await j.through([R],kitchen,80);
  await p.kitchenSeamToWestAir(j);
  expect(await j.pocket('Kitchen west air after genuine Stairs exit')).toMatchObject({room:kitchen,...dry});
  if(info)await j.capture(info,'stair-return-kitchen-west-air');
}

export async function armRaft(page:Page,j:CaissonNative,p:StairCourse,info?:TestInfo){
  const first=await readStairs(page);
  expect(first).toMatchObject({room:stairs,seen:1,raised:0,rubbing:0,raft:{active:true,oneWay:true,ownsCollider:true}});
  await p.dryPinAttempt(j);
  await kitchenUp(j);
  expect(await readStairs(page)).toMatchObject({room:stairs,raised:0,rubbing:0,raft:{active:true,oneWay:true}});
  await p.airToWetPin(j);
  const wet=await readStairs(page);
  expect(wet).toMatchObject({room:stairs,headWet:true,wet:true,raised:0,rubbing:0,raft:{active:true,oneWay:true}});
  expect(wet.pin).toBeDefined();
  // No interaction was simulated above. This now samples a real press while
  // swimming in reach, rather than setting the flag or advancing the raft.
  await j.drive([],1);
  await j.drive([U],1);
  await j.drive([],5);
  const moving=await readStairs(page);
  expect(moving).toMatchObject({room:stairs,raised:1,rubbing:0,raft:{active:true,oneWay:true,ownsCollider:true}});
  expect(moving.raft!.y).toBeLessThan(first.raft!.y);
  expect(moving.raft!.y).toBeGreaterThan(moving.raft!.stop);
  expect((await j.save()).flags[HOME.raised]).toBe(1);
  expect((await j.save()).flags[HOME.rubbing]??0).toBe(0);
  expect(moving.bottom).toBeCloseTo(moving.raft!.y,1);
  if(info)await j.capture(info,'stairs-rising-raft-before-rubbing-is-available');
  // The moving plane is one-way: it can carry a rider who physically
  // stays on top, without trapping a swimmer underneath.
  await p.rideToDry(j);
  // Refuel passively here: an Up event near the marks is the real read.
  await j.drive([],68);
  expect(await j.state()).toMatchObject({room:stairs,...dry});
  const settled=await readStairs(page);
  expect(settled).toMatchObject({room:stairs,raised:1,rubbing:0,raft:{active:true,oneWay:true,ownsCollider:true}});
  expect(settled.raft!.y).toBe(settled.raft!.stop);
  expect(isStandingOnRaft(settled),JSON.stringify(settled)).toBe(true);
}

export function isStandingOnRaft(s:Awaited<ReturnType<typeof readStairs>>):boolean {
  return !!s.raft?.active&&s.grounded&&Math.abs(s.bottom-s.raft.stop)<.075&&s.x>s.raft.x&&s.x<s.raft.x+s.raft.w;
}

export async function takeRubbing(page:Page,j:CaissonNative,p:StairCourse,info?:TestInfo){
  await p.airToRaft(j);
  const onRaft=await readStairs(page);
  expect(isStandingOnRaft(onRaft),JSON.stringify(onRaft)).toBe(true);
  if(info)await j.capture(info,'stairs-settled-raft-actual-landing');
  await p.raftToRubbing(j);
  const before=await readStairs(page);
  expect(before).toMatchObject({room:stairs,hp:5,deaths:0,headWet:false,wet:false,grounded:true,raised:1,rubbing:0});
  expect(before.mark).toBeDefined();
  if(info)await j.capture(info,'stairs-readable-marked-jamb');
  await kitchenUp(j);
  if(await kitchenDialog(page))await kitchenAdvance(page,j);
  const read=await readStairs(page);
  expect(read).toMatchObject({room:stairs,raised:1,rubbing:1,coins:before.coins,design:[0,0],visitedFuture:[],stairsStone:[false,false],closetRoofOpen:true,closetRoofClosed:true,doorShutter:true,lineShutter:true});
  expect((await j.save()).flags[HOME.rubbing]).toBe(1);
  await kitchenUp(j); // one rubbing; an extra request at the marks pays nothing
  expect(await readStairs(page)).toMatchObject({rubbing:1,coins:before.coins});
  return p.rubbingToAir(j);
}

export const stairsControls={D,L,R,U} as const;
export const stairsDry=dry;

export async function finishHousehold(page:Page,j:CaissonNative,info:TestInfo,boardX:number,lines:number){
  const a=await readStairs(page);
  expect(a).toMatchObject({room:bell,...dry,quest:1,seen:1,raised:1,rubbing:1});
  await j.waterLeg('View the original dry Bell deck before completing the house errand',bell,[[boardX,10.375,.25,.18]],true);
  await j.drive([],15);
  await j.capture(info,'stairs-family-board-before-delivery');
  expect((await talkGulchehra(page,j))?.size).toBe(lines);
  await kitchenAdvance(page,j,true);
  expect(await readStairs(page)).toMatchObject({quest:1,coins:a.coins,unrelated:a.unrelated});
  expect((await j.save()).coins).toBe(a.coins);
  await j.capture(info,'stairs-delivery-reread-last-line-before-paying');
  await j.boot(); // Continue restores real slot data, not the interrupted modal.
  expect(await readStairs(page)).toMatchObject({quest:1,seen:1,raised:1,rubbing:1,coins:a.coins,unrelated:a.unrelated});
  expect((await talkGulchehra(page,j))?.size).toBe(lines);
  await kitchenAdvance(page,j);
  expect(await readStairs(page)).toMatchObject({quest:2,coins:a.coins+HOME_REWARD,unrelated:a.unrelated,design:[0,0]});
  expect(await j.save()).toMatchObject({coins:a.coins+HOME_REWARD,flags:{[HOME.quest]:2,[HOME.rubbing]:1}});
  await j.boot();
  await j.waterLeg('Walk to the real new family height board on the old Bell deck',bell,[[boardX,10.375,.25,.18]],true);
  expect(await kitchenRead(page)).toMatchObject({room:bell,wet:false,grounded:true,quest:2});
  await j.capture(info,'stairs-family-board-after-return-and-reload');
  await talkGulchehra(page,j);
  if(await kitchenDialog(page))await kitchenAdvance(page,j);
  expect(await readStairs(page)).toMatchObject({quest:2,raised:1,rubbing:1,coins:a.coins+HOME_REWARD,unrelated:a.unrelated});
}
