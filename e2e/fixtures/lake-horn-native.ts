/** Card 174: real native paths on all three ordinary reciprocal Lake Horn faces. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Entity} from '../../src/game/entity';
import {LAKE_HORN_LAYOUT,LAKE_HORN_ROOM} from '../../src/world/lake-horn-route';
import type {MovingPlatform} from '../../src/game/entities/mech';
import {at,type BirdJourney,BIRD,CHIME,HORN,bootRigger,birdArchive,readRigger,settled} from './bird-native';
import {dropLine,untilPhysical} from './line-native';
import {hopToward} from './road-native';
import {D,J,L,R} from './well-native';
import {cageAt} from './flume-native';
export {at,BIRD,CHIME,HORN,bootRigger,birdArchive,readRigger,settled};
export const BEACH='l_beach',WHEEL='l_wheel',MILL='design:mill',RECEIPT='lake_horn_wheel_entered';
export const FACES={beach:[13,0,4,1],hornBeach:[13,50,4,1],bird:[89,6,1,5],hornBird:[0,23,1,5],wheel:[0,23,1,5],hornWheel:[179,6,1,5],chime:[13,17,4,1]} as const;
export async function riseOrdinary(j:BirdJourney,room:string,floor:number){
  await j.page.keyboard.down(J);
  try{
    const reached=await j.page.evaluate(({room,floor})=>{
      const g=(window as unknown as {__game:Game}).__game;let last:unknown=null;
      for(let i=0;i<110;i++){g.update();const p=g.scene as Play,q=p.player;
        last={room:p.def.id,feet:q.bottom/16,x:q.cx/16,ground:q.onGround,hp:p.hp,deaths:p.save.deaths};
        if(p.def.id!==room||p.hp<5||p.save.deaths)break;
        if(q.onGround&&q.bottom===floor*16)return {ok:true,last};}
      return {ok:false,last};
    },{room,floor});expect(reached,JSON.stringify(reached)).toMatchObject({ok:true});
  }finally{await j.page.keyboard.up(J);}
  await j.drive([],3);return at(j,room,floor);
}
/** Local geometry begins west of the preexisting mandatory Beach gap. */
export async function beachRoof(j:BirdJourney){
  await j.walk(60.5,.22);await at(j,BEACH,47);
  await hopToward(j.page,j,BEACH,62.5,44);
  for(const f of [41,38,35,32,29,26])await riseOrdinary(j,BEACH,f);
  await j.walk(74.5,.23);await at(j,BEACH,26);
  for(const f of [23,20,17,14,11])await riseOrdinary(j,BEACH,f);
  await j.walk(14.5,.23);await at(j,BEACH,11);
  for(const f of [9,6,3])await riseOrdinary(j,BEACH,f);
}
export async function beachFromRoof(j:BirdJourney){
  for(const f of [6,9,11])await dropLine(j,BEACH,f);
  await j.walk(74.5,.23);for(const f of [14,17,20,23,26])await dropLine(j,BEACH,f);
  await j.walk(61.5,.23);for(const f of [29,32,35,38,41,44,47])await dropLine(j,BEACH,f);
  await j.walk(39.5,.23);await at(j,BEACH,47);await hopToward(j.page,j,BEACH,35.5,45);await j.walk(6.5,.23);await at(j,BEACH,45);
}
export async function beachToHorn(j:BirdJourney){
  await j.through([J],HORN,105);return untilPhysical(j,[],HORN,48);
}
export async function hornToBeach(j:BirdJourney){
  await j.walk(14.5,.23);await at(j,HORN,48);await j.through([D,J],BEACH,105);return untilPhysical(j,[],BEACH,3);
}
export async function hornRiseLower(j:BirdJourney){
  await j.walk(14.5,.23);await at(j,HORN,48);
  for(const f of [45,42,39,36,33,30,28])await riseOrdinary(j,HORN,f);
}
export async function hornLower(j:BirdJourney){
  await j.walk(14.5,.23);await at(j,HORN,28);
  for(const f of [30,33,36,39,42,45,48])await dropLine(j,HORN,f);
}
export async function hornToBird(j:BirdJourney){
  await j.through([L],BIRD,130);return untilPhysical(j,[],BIRD,11);
}
export async function birdToHorn(j:BirdJourney){
  await j.through([R],HORN,130);return untilPhysical(j,[],HORN,28);
}
export async function hornUpper(j:BirdJourney){
  await j.walk(73.5,.23);await at(j,HORN,28);
  for(const f of [25,22,19,16,13,11])await riseOrdinary(j,HORN,f);
}
export async function hornUpperBack(j:BirdJourney){
  await j.walk(73.5,.23);await at(j,HORN,11);
  for(const f of [13,16,19,22,25,28])await dropLine(j,HORN,f);
}
export async function missHornGap(j:BirdJourney){
  await j.walk(113.5,.23);await j.drive([],20);await at(j,HORN,14);
  await hopToward(j.page,j,HORN,111.5,11);
}
export async function hornTraverse(j:BirdJourney,forward=true){
  if(forward){
    await j.walk(111.5,.24);await hopToward(j.page,j,HORN,115.5,11);
    await j.walk(134.5,.24);await hopToward(j.page,j,HORN,138.5,11);
  }else{
    await j.walk(138.5,.24);await hopToward(j.page,j,HORN,134.5,11);
    await j.walk(115.5,.24);await hopToward(j.page,j,HORN,111.5,11);
  }
}
export async function hornToWheel(j:BirdJourney){
  await j.walk(175.5,.23);await at(j,HORN,11);await j.through([R],WHEEL,130);return untilPhysical(j,[],WHEEL,28);
}
export async function wheelToHorn(j:BirdJourney){
  await j.through([L],HORN,140);return untilPhysical(j,[],HORN,11);
}
/** Old lower cage route, only actual phase and player contact are sampled. */
export async function wheelCageShelf(j:BirdJourney){
  await j.stand(WHEEL,130);await j.walk(9.45,.22);
  await j.page.evaluate(()=>{const g=(window as unknown as {__game:Game}).__game,p=g.scene as Play;
    const e=p.ents.find(e=>'period'in e&&e.period===792) as MovingPlatform;
    for(let i=0;i<792&&e.t%792>9;i++)g.update();});
  await j.drive([R,J],27);await j.drive([],20);
  await cageAt(j,22,true,792,1.25);
  await j.walk(9.5,.23);await j.drive([],110);await at(j,WHEEL,28);await j.walk(4.5,.23);await at(j,WHEEL,28);
}
export async function wheelDropOldDock(j:BirdJourney){
  await j.walk(9.5,.23);await at(j,WHEEL,28);
  await j.drive([D,J],2);await untilPhysical(j,[],WHEEL,130,undefined,450);await at(j,WHEEL,130);
}
// A single read-only structural probe for both inspection and real-clock
// synchronization. No dependence on the production class's minified name.
function echoProbe(page:Page,draw:boolean,goal:number|null){
  return page.evaluate(({draw,rect,room,mount,goal})=>{
    const g=(window as unknown as {__game:Game}).__game,p=g.scene as Play;
    type Echo=Entity&{phase:string;cycle:number;paused:boolean;travelled:number;reflected:boolean;mounted(p:Play):boolean};
    const authored=p.def.id===room?p.def.ents?.filter(e=>e.type==='lakeHornEcho'&&e.x===mount[0]&&e.y===mount[1]).length??0:0;
    const live=p.def.id===room?p.ents.filter(e=>e.x===(mount[0]+.5)*16&&e.y===(mount[1]+1)*16&&e.w===16&&e.h===16&&!e.dead&&!e.enemy&&
      'phase'in e&&typeof e.phase==='string'&&'cycle'in e&&typeof e.cycle==='number'&&'paused'in e&&typeof e.paused==='boolean'&&
      'travelled'in e&&typeof e.travelled==='number'&&'reflected'in e&&typeof e.reflected==='boolean'&&
      'mounted'in e&&typeof e.mounted==='function') as Echo[]:[];
    const a=authored===1&&live.length===1&&live[0]!.mounted(p)?live[0]:undefined;
    let reached:{ok:boolean;cycle:number|null}|null=null;
    if(goal!==null){
      for(let n=0;n<=200&&a;n++){
        if(a.cycle===goal){reached={ok:true,cycle:a.cycle};break;}
        g.update();
      }
      reached??={ok:false,cycle:a?.cycle??null};
    }
    if(draw)g.render(1);
    const q=p.player,actor=a?{phase:a.phase,cycle:a.cycle,paused:a.paused,travelled:a.travelled,reflected:a.reflected}:null;
    const [x,y,w,h]=rect;
    return {snapshot:{room:p.def.id,actor,words:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,t:p.time,
      x:q.cx/16,feet:q.bottom/16,saveId:p.save.saveId,flags:{...p.save.flags},visited:[...p.save.visited],
      coins:p.save.coins,items:[...p.save.collected],shards:p.save.heartShards,abilities:[...p.save.abilities],
      chime:Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))},reached};
  },{draw,rect:FACES.chime,room:LAKE_HORN_ROOM,mount:LAKE_HORN_LAYOUT.horn,goal});
}
export async function echoRead(page:Page,draw=false){
  return (await echoProbe(page,draw,null)).snapshot;
}
export async function cycleAt(j:BirdJourney,goal:number){
  const {reached}=await echoProbe(j.page,false,goal);
  expect(reached,JSON.stringify(reached)).toMatchObject({ok:true,cycle:goal});
  return echoRead(j.page);
}
/** Controlled imported historical deficiency, only after real Horn entry. */
export async function removeOldWestProof(page:Page){
  await page.evaluate(()=>{const p=((window as unknown as {__game:Game}).__game.scene as Play);p.save.flags['design:west']=0;});
}

export function inventory(s:{flags:Record<string,number>;coins:number;items:string[];shards:number;abilities:string[]}){
  return {flags:s.flags,coins:s.coins,items:s.items,shards:s.shards,abilities:s.abilities};
}
