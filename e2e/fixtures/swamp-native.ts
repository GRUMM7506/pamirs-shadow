/** Stage 127: actual native input; browser probes read only existing scene and save. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {hopToward} from './road-native';
import {stepDown,straightUp} from './measure-native';
import {camp,poplars,poplarsBoot} from './poplars-native';
import {D,J,L,R,U,type WellNative} from './well-native';

export const swamp='t_swamp',fork='t_survey_fork',whisper='t_whisper';
export const heart='heart:t_swamp:16,15',trail='t_survey_route',bridge='t_survey_bridge',reeds='t_survey_reeds';
export const faces127={
  camp:[43,50,4,1],campWhisper:[13,16,4,1],
  poplars:[119,6,1,5],swampCamp:[43,0,4,1],swampGrove:[0,6,1,5],
  swampFork:[119,6,1,5],swampWhisper:[13,0,4,1],
} as const;
type W=Window&{__game:Game;__dripSaveWrites:number};
export async function swampBoot(page:Page,room=camp,extra:Partial<SaveData>={},lang:Lang='en'){
  return poplarsBoot(page,room,extra,lang);
}
export async function readSwamp(page:Page){
  return page.evaluate(({faces,key,solid,water})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,z=p.player;
    const item=p.ents.find(e=>!e.dead&&'key'in e&&e.key===key) as
      (typeof p.ents[number]&{poolRevealed?:(play:Play)=>boolean})|undefined;
    const marker=p.ents.filter(e=>!e.dead&&'part'in e&&e.part==='trail');
    const fish=p.ents.filter(e=>e.enemy&&!e.dead&&'mobLook'in e&&e.mobLook==='fish') as unknown as
      {cx:number;cy:number;state:number;stateT:number;windup:number;vx:number;vy:number;hp:number}[];
    const modal=p.modal as null|{i?:number;script?:{who?:string;text:string}[]};
    const adj=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id;
    const eyeY=z.body.y+2;
    return {room:p.def.id,saveId:p.save.saveId,x:z.cx/16,y:z.cy/16,feet:z.bottom/16,hp:p.hp,
      wet:z.inWater,headWet:p.map.at(z.cx,eyeY)===water,jumpSurface:p.map.at(z.cx,z.body.y+4)!==water,air:z.air,
      alive:p.hp>0,grounded:z.onGround,cameraLocked:!!p.cam.lock,lighting:p.lighting,light:p.light,sense:p.save.equipped.includes('sense'),hits:p.hitsTaken,mode:z.state,dashCd:z.dashCd,
      deaths:p.save.deaths,coins:p.save.coins,shards:p.save.heartShards,abilities:[...p.save.abilities],
      flags:{...p.save.flags},collected:[...p.save.collected],visits:[...p.save.visited],writes:w.__dripSaveWrites,
      whisperGate:p.ents.filter(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid&&(e.flag==='design:discover_t_whisper'||e.flag==='all:design:discover_t_whisper,ab:swim')).map(e=>({flag:(e as unknown as {flag:string}).flag,closed:(e as unknown as {solid:{active:boolean}}).solid.active})),
      forkGate:p.map.solids.find(g=>!g.oneWay&&g.x===119*16&&g.y===6*16&&g.w===16&&g.h===5*16)?.active??null,
      preview:adj??null,toast:p.toast?.raw??p.toast?.text??null,
      modal:modal?{line:modal.i,count:modal.script?.length}:null,fakeAlpha:p.fakeAlpha,
      heart:item?{x:item.cx/16,y:item.cy/16,hidden:item.poolRevealed?!item.poolRevealed(p):false}:null,
      markers:marker.map(e=>({x:e.cx/16,y:e.cy/16})),fish:fish.map(e=>({x:e.cx/16,y:e.cy/16,state:e.state,t:e.stateT,
        tell:e.windup,vx:e.vx,vy:e.vy,hp:e.hp})),
      solid:Object.fromEntries(Object.entries(faces).map(([id,[x,y,a,b]])=>[id,
        Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(t=>t===solid)])),
    };
  },{faces:faces127,key:heart,solid:T.SOLID,water:T.WATER});
}
/** Camp and Grove are genuine old legal starts; routes take normal movement, not debugger snaps. */
export async function campToDrop127(_page:Page,j:WellNative){
  await j.stand(camp,11);
  await j.walk(66.5,.23);
  for(const f of [13,16,19,22,25,28,31,34,37,40])
    if((await j.state()).bottom<f)await stepDown(j,camp,f);
  await j.walk(61.5,.23);
  await j.drive([],18);
  await j.stand(camp,43);
  await j.walk(53.5,.23);
  await j.drive([],18);
  await j.stand(camp,45);
  await j.walk(45.5,.23);
  await j.stand(camp,47);
  await stepDown(j,camp,49);
}
export async function campIntoSwamp127(page:Page,j:WellNative){
  await campToDrop127(page,j);
  await j.through([D,J],swamp,95);
  await j.drive([],28);
  return j.stand(swamp,2);
}
export async function swampRoofDrop127(j:WellNative){
  await j.walk(44.5,.23);
  for(const f of [5,8,11])await stepDown(j,swamp,f);
  return j.stand(swamp,11);
}
export async function swampBackToCamp127(j:WellNative){
  await j.walk(44.5,.23);
  for(const f of [8,5,2])if((await j.state()).bottom>f)await straightUp(j,swamp,f);
  await j.through([J],camp,90);
  await j.drive([],28);
  return j.stand(camp,47);
}
export async function campFromDrop127(page:Page,j:WellNative,capture?:()=>Promise<unknown>){
  await j.walk(45.5,.21);
  await j.drive([],9);
  await hopToward(page,j,camp,49.5,45);
  await j.walk(56.5,.23);
  await hopToward(page,j,camp,61.5,43);
  if(capture)await capture();
  await hopToward(page,j,camp,64.5,40);
  for(const f of [37,34,31,28,25])await straightUp(j,camp,f);
  await j.walk(66.5,.23);
  for(const f of [22,19,16,13])await straightUp(j,camp,f);
  await j.walk(60.5,.23);
  await hopToward(page,j,camp,57.5,11);
  await j.walk(49.5,.25);
  return j.stand(camp,11);
}
export async function groveToCanopy127(j:WellNative){
  // A valid old Grove checkpoint starts on f5, above the lower cache and mud.
  await j.walk(74.5,.23);
  for(const f of [8,11])await stepDown(j,poplars,f);
  await j.walk(86.4,.23);
  return j.stand(poplars,11);
}
export async function groveIntoSwamp127(j:WellNative){
  await groveToCanopy127(j);
  await j.through([R],swamp,330);
  await j.drive([],22);
  return j.stand(swamp,11);
}
export async function swampBackToGrove127(j:WellNative){
  await j.through([L],poplars,500);
  await j.drive([],22);
  return j.stand(poplars,11);
}
/** Finish actual Arzu's active two-line modal before expecting the quest marker. */
export async function earnArzuMap127(page:Page,j:WellNative){
  await j.walk(49.5,.22);
  await j.stand(camp,11);
  await j.drive([U],1);
  const first=await readSwamp(page);
  expect(first.modal?.count,JSON.stringify(first)).toBe(2);
  for(let i=0;i<12;i++){
    if(!(await readSwamp(page)).modal)return;
    await j.drive([],64);
    await j.drive(['Enter'],1);
  }
  throw Error('Native Arzu conversation did not close');
}


/** Compare the actual entity renderer against a separate transparent canvas, without changing scene/input/save. */
export async function trailPaint127(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    if(p.save.routeGuidance!=='explore')throw Error('Draw probe must not call contextual hint prompts');
    const board=p.ents.find(e=>!e.dead&&'part'in e&&e.part==='trail');
    if(!board)throw Error('Expected the canonical optional trail point');
    const ctx=new OffscreenCanvas(88,66).getContext('2d');
    if(!ctx)throw Error('Expected a disposable native 2D context');
    board.render(ctx as unknown as CanvasRenderingContext2D,p,40,38);
    const pixels=ctx.getImageData(0,0,88,66).data;
    return pixels.some((a,i)=>i%4===3&&a!==0);
  });
}

export async function swampLowerDry127(j:WellNative){
  await j.walk(107.5,.22);
  for(const f of [14,17,20,23,26,29])await stepDown(j,swamp,f);
  return j.stand(swamp,29);
}
export async function swampDryUnder127(j:WellNative){
  await swampLowerDry127(j);
  for(const [x,f] of [[111.5,34],[110.5,37],[109.75,40],[104.5,43],[98.5,46]] as const){
    await j.walk(x,.23);
    if((await j.state()).bottom<f)await stepDown(j,swamp,f);
  }
  await j.walk(83,.22);
  return j.stand(swamp,47);
}
export async function reachWet127(page:Page,j:WellNative,keys:string[],until:(r:Awaited<ReturnType<typeof readSwamp>>)=>boolean,budget=120,step=4){
  let now=await readSwamp(page),minimum=now.air,frames=0;
  for(;frames<budget&&!until(now);frames+=step){
    await j.drive(keys,step);
    now=await readSwamp(page);
    minimum=Math.min(minimum,now.air);
  }
  expect(until(now),JSON.stringify({now,minimum,frames})).toBe(true);
  return {now,minimum,frames};
}


export async function swampFromDryUnder127(page:Page,j:WellNative){
  await j.walk(94.5,.23);
  for(const [x,f] of [[98.5,46],[103.5,43],[107.5,40],[110.5,37],[110.5,34],[108.5,31],[108.5,29]] as const)
    if((await j.state()).bottom>f)await hopToward(page,j,swamp,x,f);
  await j.walk(107.5,.23);
  for(const f of [26,23,20,17,14,11])await straightUp(j,swamp,f);
}


/** Lever-free aquatic route; sample actual head-air, never set the oxygen counter. */
export async function wetFishAppears127(page:Page,j:WellNative,dir:typeof L|typeof R=L){
  await swampLowerDry127(j);
  await j.drive([],90);
  const dry=await readSwamp(page);
  expect(dry).toMatchObject({wet:false,headWet:false,air:600,fish:[{state:0,tell:0}],hp:5,deaths:0});
  if(dir===L){
    await reachWet127(page,j,[L],s=>s.x<=104.25,44,1);
    await j.drive([],4);
    await reachWet127(page,j,[],s=>s.wet,32,1);
  }else{
    await j.walk(106.5,.23);
    await j.drive([],12);
    await j.drive([D,J],1);
    await reachWet127(page,j,[],s=>s.wet,45,1);
  }
  return reachWet127(page,j,dir===L?[L]:[],s=>s.fish[0]?.state===1,70,1);
}
export async function wetSwampEscape127(page:Page,j:WellNative,dir:typeof L|typeof R){
  // With a favorable live fish phase the west bank is directly accessible.
  // If the tell is already ahead of us, use the surface launch before crossing its body lane.
  const land=(s:Awaited<ReturnType<typeof readSwamp>>)=>!s.wet&&s.grounded;
  const rising=dir===L?await reachWet127(page,j,[U],s=>s.jumpSurface,32,1)
    :await reachWet127(page,j,[R,U],s=>s.x>106.8,120,2);
  const shore=await reachWet127(page,j,[dir,J],land,74,2);
  return {minimum:Math.min(rising.minimum,shore.minimum),shore:shore.now};
}
