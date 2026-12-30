/** Stage 128: real native input through established survey floors and the new reciprocal routes. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {camp,survey,postal} from './poplars-native';
import {bridge,earnArzuMap127,fork,reeds,swamp,swampBoot,trail} from './swamp-native';
import {stepDown,straightUp} from './measure-native';
import {hopToward} from './road-native';
import {D,J,L,R,U,type WellNative} from './well-native';

export const lookout='t_survey_lookout';
export const legalTugaiKit=['dash','double','light','pogo','swim','wall','hook'] satisfies SaveData['abilities'];
export const proofKeys={quest:survey,bridge,reeds,route:trail,postal};
const anchors={lookoutRoof:{x:43,y:67,w:4,h:1},forkRoof:{x:13,y:0,w:4,h:1},
  swampWest:{x:119,y:6,w:1,h:5},forkWest:{x:0,y:6,w:1,h:5}} as const;
type W=Window&{__game:Game;__dripSaveWrites:number};

export async function forkBoot(page:Page,room=camp,options:Partial<SaveData>={},lang:Lang='en'){
  return swampBoot(page,room,{abilities:[...legalTugaiKit],...options},lang);
}
export async function readFork(page:Page){
  return page.evaluate(({anchors})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,z=p.player;
    const adj=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id;
    const modal=p.modal as null|{i?:number;shown?:number;script?:{who?:string;text:string}[]};
    const choice=p.ents.filter(e=>!e.dead&&'part'in e).map(e=>({part:(e as unknown as {part:string}).part,x:e.cx/16,y:e.cy/16}));
    const bodyGates=Object.fromEntries(Object.entries(anchors).map(([id,{x,y,w,h}])=>{
      const g=p.map.solids.find(q=>!q.oneWay&&q.x===x*16&&q.y===y*16&&q.w===w*16&&q.h===h*16);
      const tiles=Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)));
      return [id,{active:g?.active??null,tiles}];
    }));
    return {
      room:p.def.id,saveId:p.save.saveId,time:p.time,grounded:z.onGround,mode:z.state,feet:z.bottom/16,x:z.cx/16,y:z.cy/16,
      wet:z.inWater,air:z.air,hp:p.hp,deaths:p.save.deaths,cameraLocked:!!p.cam.lock,
      coins:p.save.coins,shards:p.save.heartShards,writes:w.__dripSaveWrites,
      abilities:[...p.save.abilities],collected:[...p.save.collected],flags:{...p.save.flags},visits:[...p.save.visited],
      toast:p.toast?.raw??p.toast?.text??null,preview:adj??null,bodyGates,choice,
      hintMode:p.save.routeGuidance,
      modal:modal?.script?{line:modal.i,text:modal.script[modal.i??0]?.text,shown:modal.shown,count:modal.script.length}:null,
    };
  },{anchors});
}
export const normallyDry128={grounded:true,wet:false,air:600,hp:5,deaths:0,cameraLocked:false};

export async function campThroughLookout128(page:Page,j:WellNative,accept=false){
  if(accept)await earnArzuMap127(page,j);
  await j.walk(63.5,.23);
  await j.stand(camp,13);
  for(const [x,f] of [[63.5,16],[67.4,19],[69.6,22],[72.2,25]] as const){
    await j.walk(x,.23);await stepDown(j,camp,f);
  }
  await j.walk(86.5,.23);
  await j.drive([],20);
  await j.stand(camp,28);
  await j.through([R],lookout,115);
  await j.drive([],22);
  return j.stand(lookout,45);
}
export async function westLookoutRise128(j:WellNative){
  await j.walk(22.5,.23);
  for(const f of [42,39,36,33])await straightUp(j,lookout,f);
}
export async function westLookoutFall128(j:WellNative){
  await j.walk(22.5,.23);
  for(const f of [36,39,42,45])await stepDown(j,lookout,f);
}
export async function readBothLookoutProofs128(page:Page,j:WellNative,startedWest=false,capture?:(label:string)=>Promise<unknown>){
  if(startedWest){
    await westLookoutRise128(j);
    await j.walk(96.5,.23);
    for(const f of [36,39,42,45])await stepDown(j,lookout,f);
  }
  await j.walk(106.5,.22);
  const before=await readFork(page);
  await j.drive([U],1);
  await j.drive([],10);
  const near=await readFork(page);
  expect(near.flags[bridge]).toBe(1);
  expect(near.flags[reeds]??0).toBe(before.flags[reeds]??0);
  expect(near.coins).toBe(before.coins);
  if(capture)await capture('128-actually-recorded-broken-bridge-at-the-low-sightline');
  await j.walk(96.5,.23);
  for(const f of [42,39,36,33])await straightUp(j,lookout,f);
  await j.walk(56.5,.23);
  for(const f of [31,28,25])await straightUp(j,lookout,f);
  await j.drive([J],3);
  await j.drive([U],1);
  await j.drive([],62);
  expect((await readFork(page)).flags[reeds]??0).toBe(before.flags[reeds]??0);
  await j.stand(lookout,25);
  await j.drive([U],1);
  await j.drive([],10);
  const far=await readFork(page);
  expect(far.flags).toMatchObject({[bridge]:1,[reeds]:1,[survey]:1});
  expect(far.flags[trail]??0).toBe(before.flags[trail]??0);
  expect(far.coins).toBe(before.coins);
  if(capture)await capture('128-actually-recorded-the-nesting-reeds-from-the-high-sightline');
  for(const f of [28,31,33])await stepDown(j,lookout,f);
  await westLookoutFall128(j);
  return far;
}

/** Ordinary Drop+Jump into the old surveyed shaft, not a direct fixture in the new room. */
export async function lookoutMouth128(j:WellNative){
  await j.stand(lookout,45);
  await j.walk(26.5,.24);
  for(const f of [48,51,54,57])await stepDown(j,lookout,f);
  await j.walk(36.5,.23);
  await stepDown(j,lookout,60);
  await j.walk(44.5,.23);
  for(const f of [63,66])await stepDown(j,lookout,f);
  await j.walk(44.5,.23);
}
export async function lookoutToFork128(j:WellNative){
  await lookoutMouth128(j);
  await j.through([D,J],fork,95);
  await j.drive([],27);
  return j.stand(fork,2);
}
export async function forkStartDeck128(j:WellNative){
  await j.walk(14.5,.22);
  for(const f of [5,8,11])if((await j.state()).bottom<f)await stepDown(j,fork,f);
}
export async function forkThroughLookout128(page:Page,j:WellNative){
  await j.walk(14.5,.23);
  for(const f of [8,5,2])if((await j.state()).bottom>f)await straightUp(j,fork,f);
  await j.through([J],lookout,95);
  await j.drive([],28);
  await j.walk(44.5,.23);
  for(const f of [63,60])if((await j.state()).bottom>f)await straightUp(j,lookout,f);
  await j.walk(37.5,.23);
  await hopToward(page,j,lookout,36.5,57);
  await j.walk(26.5,.22);
  for(const f of [54,51,48,45])await straightUp(j,lookout,f);
}
export async function forkFord128(j:WellNative){
  await j.walk(8.5,.22);
  await j.stand(fork,11);
}
export async function forkBrush128(j:WellNative){
  await j.walk(45.5,.22);
  for(const f of [14,17,20,23])await stepDown(j,fork,f);
  await j.walk(43.5,.22);
}
export async function forkBank128(j:WellNative){
  await j.walk(47.5,.23);
  await j.drive([],25);
  await j.stand(fork,26);
  for(const [x,f] of [[44.5,29],[44.5,32],[43.5,35],[42.5,38],[40,41]] as const){
    await j.walk(x,.23);
    if((await j.state()).bottom<f)await stepDown(j,fork,f);
  }
  await j.walk(23.5,.22);
  await j.drive([],25);
  await j.stand(fork,44);
}
export async function forkBankReturn128(page:Page,j:WellNative){
  await j.walk(27.5,.23);
  for(const [x,f] of [[30.5,41],[37.5,38],[40.5,35],[42.5,32],[44.5,29],[46.5,26],[45.2,23],
    [44.5,20],[44.5,17],[44.5,14],[44.5,11]] as const){
    if(f===38)await j.walk(35.5,.23);
    await hopToward(page,j,fork,x,f);
  }
}
export async function swampIntoFork128(j:WellNative){
  await j.through([R],fork,670);
  await j.drive([],22);
  return j.stand(fork,11);
}
export async function forkIntoSwamp128(j:WellNative){
  await j.through([L],swamp,450);
  await j.drive([],22);
  return j.stand(swamp,11);
}

export async function pulseChoice128(page:Page,j:WellNative,part:string){
  const before=await readFork(page);
  expect(before.choice.some(e=>e.part===part&&Math.abs(e.x-before.x)<1.6)).toBe(true);
  await j.drive([U],1);
  await j.drive([],14);
  return {before,after:await readFork(page)};
}
/** Read/typewrite then advance strictly by native UI input, retaining the final commit boundary. */
export async function endArzu128(page:Page,j:WellNative,stopLine?:number){
  for(let i=0;i<12;i++){
    const s=await readFork(page);
    if(!s.modal)return s;
    if(s.modal.line===stopLine)return s;
    await j.drive([],37);
    await j.drive(['Enter'],1);
  }
  throw Error('Native Arzu conversation did not reach the requested boundary');
}

export async function lookoutEastToWest128(j:WellNative){
  await j.walk(96.5,.22);
  for(const f of [42,39,36,33])await straightUp(j,lookout,f);
  await westLookoutFall128(j);
}
