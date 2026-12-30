/** Card 173: genuine ordinary movement from the old right-side Ladder or Crown. */
import type {Page} from '@playwright/test';
import {expect} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Entity} from '../../src/game/entity';
import {BIRD_LAYOUT} from '../../src/world/bird-route';
import {bootRigger,crown,ladder,net,west,readRigger,settled,actualCraneRails,type RiggerNative} from './rigger-native';
import {dropLine,untilPhysical,type LineJourney} from './line-native';
import {hopToward} from './road-native';
import {D,J,L,R} from './well-native';
export {bootRigger,crown,ladder,net,west,readRigger,settled};
export const BIRD='l_bird',CHIME='l_chime',HORN='l_horn';
export const MOUTHS={crown:[163,17,4,1],bird:[43,67,4,1],chime:[43,0,4,1],horn:[89,6,1,5]} as const;
export type BirdJourney=RiggerNative&LineJourney;
export async function at(j:BirdJourney,room:string,feet:number){
  const s=await readRigger(j.page);expect(s,JSON.stringify(s)).toMatchObject({room,feet,...settled});return s;
}

/** Hold a single native Jump continuously from takeoff to grounded target. A
 * historic Double ability may be owned, but cannot receive a second edge. */
async function riseBird(j:BirdJourney,room:string,floor:number){
  await j.page.keyboard.down(J);
  try{
    const reached=await j.page.evaluate(({room,floor})=>{
      const g=(window as unknown as {__game:Game}).__game;
      let last:unknown=null;
      for(let i=0;i<110;i++){
        g.update();const p=g.scene as Play,q=p.player;
        last={room:p.def.id,feet:q.bottom/16,x:q.cx/16,ground:q.onGround,hp:p.hp,deaths:p.save.deaths};
        if(p.def.id!==room||p.hp<5||p.save.deaths)break;
        if(q.onGround&&q.bottom===floor*16)return {ok:true,last};
      }
      return {ok:false,last};
    },{room,floor});
    expect(reached,JSON.stringify(reached)).toMatchObject({ok:true});
  }finally{await j.page.keyboard.up(J);}
  await j.drive([],3);return at(j,room,floor);
}

export async function ladderToCrown(j:BirdJourney){
  await at(j,ladder,3);await j.walk(14.5,.23);
  await j.through([J],crown,100);await j.drive([],28);
  const landing=await readRigger(j.page);expect(landing).toMatchObject({room:crown,...settled});
  expect([64,66]).toContain(landing.feet);
  await j.walk(194.5,.23);
  for(const f of [64,61,58,55,52,49,46,43,40,37,35])if(f<landing.feet)await riseBird(j,crown,f);
  await j.walk(191.8,.23);await j.page.keyboard.down(J);
  try{await j.drive([],10);await j.drive([L],15);}finally{await j.page.keyboard.up(J);}
  await j.drive([],45);await at(j,crown,32);
}
export async function oldCraneToWinch(j:BirdJourney){
  await j.walk(70.5,.24);await at(j,crown,33);await actualCraneRails(j);
  await j.walk(87.8,.21);
  await j.drive([R,J],12);await j.drive([R],1);await j.drive([R,'KeyC'],10);await j.drive([R],12);
  await j.drive([R,J],35);await j.drive([],20);await at(j,crown,21);
  await j.walk(187.5,.23);await j.drive([],10);await at(j,crown,32);
}
export async function crownHatch(j:BirdJourney){
  const s=await readRigger(j.page);
  if(s.feet===32){await j.walk(169.5,.24);await hopToward(j.page,j,crown,164.5,31);}
  await j.walk(164.5,.23);await at(j,crown,31);
  for(const f of [28,25,22,20])await riseBird(j,crown,f);
}
export async function crownToBird(j:BirdJourney){
  await j.through([J],BIRD,100);return untilPhysical(j,[],BIRD,65);
}
export async function birdUpper(j:BirdJourney){
  await j.walk(44.5,.23);await at(j,BIRD,65);
  for(const f of [62,59,56,53,50,47])await riseBird(j,BIRD,f);
  await j.walk(77.5,.23);await at(j,BIRD,47);
  for(const f of [44,41,38])await riseBird(j,BIRD,f);
  await j.walk(36.5,.23);await at(j,BIRD,38);
  for(const f of [35,32,29,26])await riseBird(j,BIRD,f);
  await j.walk(47.5,.23);await at(j,BIRD,26);
  for(const f of [23,20,17,14,11])await riseBird(j,BIRD,f);
}
export async function birdLower(j:BirdJourney){
  await j.walk(47.5,.23);await at(j,BIRD,11);
  for(const f of [14,17,20,23,26])await dropLine(j,BIRD,f);
  await j.walk(36.5,.23);await at(j,BIRD,26);
  for(const f of [29,32,35,38])await dropLine(j,BIRD,f);
  await j.walk(77.5,.23);await at(j,BIRD,38);
  for(const f of [41,44,47])await dropLine(j,BIRD,f);
  await j.walk(44.5,.23);await at(j,BIRD,47);
  for(const f of [50,53,56,59,62,65])await dropLine(j,BIRD,f);
}
export async function birdToCrown(j:BirdJourney){
  await j.walk(44.5,.23);await at(j,BIRD,65);
  await j.through([D,J],crown,100);return untilPhysical(j,[],crown,20);
}
export async function crownFromHatch(j:BirdJourney){
  for(const f of [22,25,28,31])await dropLine(j,crown,f);
}
export function birdRead(page:Page,draw=false){
  return page.evaluate(({draw,rects,room,perch,lookout})=>{
    const g=(window as unknown as {__game:Game}).__game,p=g.scene as Play,q=p.player;
    if(draw)g.render(1);
    // The production bundle minifies constructor.name. Identify the actual
    // authored bird, not a text toast or guessed phase: unique source mount,
    // matching live bounds/state and its own read-only mounted predicates.
    type Bird=Entity&{phase:string;age:number;quiet:number;retreat:number;mounted(p:Play,at:readonly[number,number]):boolean};
    const authored=p.def.id===room?p.def.ents?.filter(e=>e.type==='birdLookout'&&e.x===perch[0]&&e.y===perch[1]).length??0:0;
    const live=p.def.id===room?p.ents.filter(e=>e.x===(perch[0]+.5)*16&&e.y===(perch[1]+1)*16-20&&e.w===14&&e.h===12&&!e.dead&&!e.enemy&&
      'phase'in e&&typeof e.phase==='string'&&'age'in e&&typeof e.age==='number'&&'quiet'in e&&typeof e.quiet==='number'&&
      'retreat'in e&&typeof e.retreat==='number'&&'mounted'in e&&typeof e.mounted==='function') as Bird[]:[];
    const a=authored===1&&live.length===1&&live[0]!.mounted(p,perch)&&live[0]!.mounted(p,lookout)?live[0]:undefined;
    const actor=a?{phase:a.phase,age:a.age,quiet:a.quiet}:null;
    return {room:p.def.id,actor,words:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,t:p.time,
      x:q.cx/16,feet:q.bottom/16,saveId:p.save.saveId,flags:{...p.save.flags},visited:[...p.save.visited],
      coins:p.save.coins,items:[...p.save.collected],shards:p.save.heartShards,abilities:[...p.save.abilities],
      tiles:rects.map(([x,y,w,h])=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w))))};
  },{draw,rects:[MOUTHS.chime,MOUTHS.horn],room:BIRD,perch:BIRD_LAYOUT.perch,lookout:BIRD_LAYOUT.lookout});
}
export async function birdArchive(page:Page){
  return page.evaluate(()=>structuredClone(((window as unknown as {__game:Game}).__game.scene as Play).save));
}
export async function waitBird(j:BirdJourney,phase:string,limit=180){
  for(let n=0;n<=limit;n++){
    const s=await birdRead(j.page);if(s.actor?.phase===phase)return s;
    await j.drive([],1);
  }
  throw Error('Bird never reached '+phase+' via real elapsed ticks '+JSON.stringify(await birdRead(j.page)));
}
export const inventory=(s:Awaited<ReturnType<typeof birdRead>>)=>({flags:s.flags,coins:s.coins,items:s.items,shards:s.shards,abilities:s.abilities});

/** Controlled negative-kit fixture only, after lawful Continue and real Crown arrival.
 * The source save still needs historical Swim/Double to restore the old Ladder. */
export async function stripHistoricalKit(page:Page){
  await page.evaluate(()=>{const p=((window as unknown as {__game:Game}).__game.scene as Play);p.save.abilities=[];});
}
