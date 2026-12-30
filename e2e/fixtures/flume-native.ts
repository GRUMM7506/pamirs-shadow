/** Card 148: real keyboard-controlled Player from Continue, with read-only probes. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Gate,MovingPlatform} from '../../src/game/entities/mech';
import type {AdjacentCells} from '../../src/gfx/adjacent-cells';
import {TILE} from '../../src/config';
import {D,J,L,R,wellBoot} from './well-native';
import {routeProof} from './rigger-native';
import {stepDown,straightUp} from './measure-native';
import {hopToward} from './road-native';

export const FLUME='v_flume',WHEEL='l_wheel',STORE='v_mill_store',SLUICE='v_mill_sluice',SHORE='l_shore';
export const MILL='design:mill',RETURN='mill_return',BEACON='v_upper_lantern',NET='design:net';
export const ROUTE_VISITS=['l_cave','r_sogd_names','l_crown','l_beach',WHEEL];
export const FULL=['swim','double','dash','wall','pogo','light'] satisfies SaveData['abilities'];
export const STRAND_KIT=['swim'] satisfies SaveData['abilities'];
export const FACE={
  WHEEL:[73,76,84], FLUME_N:[13,16,0],
  FLUME_STORE:[119,108,112], STORE:[0,6,10],
  FLUME_SLUICE:[89,74,78], SLUICE:[0,23,27],
  FLUME_SHORE:[43,46,118], SHORE:[43,46,0],
} as const;

type W=Window&{__game:Game};
export async function bootFlume(page:Page,room:string=WHEEL,overrides:Partial<SaveData>={}){
  const j=await wellBoot(page,{room,saveId:room,coins:73,maxHp:5,heartShards:1,
    bosses:['nahang','bronze','dark'],collected:['coins:k_root:31,14'],abilities:FULL,
    visited:[...ROUTE_VISITS,room],routeGuidance:'explore',...overrides,
    flags:{...routeProof,[NET]:1,...overrides.flags}},'en',false,{flashes:false,sfx:0,music:0});
  return {...j,page};
}
export type FlumeNative=Awaited<ReturnType<typeof bootFlume>>;
export const clear={hp:5,deaths:0,clip:false};
export const dry={...clear,ground:true,wet:false,air:600};
export const at=(room:string,feet:number)=>({room,feet,...dry});

export function readFlume(page:Page,draw=false){
  return page.evaluate(({draw,tile,MILL})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player,b=z.body;
    if(draw)g.render(1);
    const adjacency=(p as unknown as {adjacent?:AdjacentCells}).adjacent;
    const view=(adjacency as unknown as {current?:{room:{id:string}}}|undefined)?.current?.room.id??null;
    const margin=adjacency?.margin(false,p.save.visited,flag=>p.ents.some(e=>'flag'in e&&e.flag===flag&&
      'isOpen'in e&&(e as Gate).isOpen(p)),z.cx,z.cy);
    const lookahead=margin&&'selected'in margin?{room:margin.selected?.room.id??null,x:margin.x,y:margin.y}:null;
    const gates=p.ents.filter(e=>'solid'in e&&'flag'in e&&'isOpen'in e).map(e=>{
      const gate=e as Gate;
      return {flag:gate.flag,x:e.x/tile,y:e.y/tile,w:e.w/tile,h:e.h/tile,closed:gate.solid.active};
    });
    const lift=p.def.id==='l_wheel'?p.ents.find(e=>'period'in e&&e.period===792) as MovingPlatform|undefined:undefined;
    const machinery=p.ents.filter(e=>'running'in e&&typeof e.running==='function').flatMap(e=>{
      const part=e as unknown as {running(p:Play):boolean;x:number;y:number};
      return [{x:part.x/tile,y:part.y/tile,running:part.running(p)}];
    });
    return {room:p.def.id,x:z.cx/tile,y:z.cy/tile,feet:z.bottom/tile,vy:b.vy,ground:z.onGround,wet:z.inWater,
      air:z.air,flow:p.current(z.cx,z.cy),hp:p.hp,deaths:p.save.deaths,clip:p.map.solidRect(b.x,b.y,b.w,b.h),
      shape:p.def.footprint?.join('/'),preview:view,lookahead,gates,cap:p.def.rows.length,flags:{...p.save.flags},
      mill:p.save.flags[MILL]??0,saveRoom:p.save.room,saveId:p.save.saveId,visits:[...p.save.visited],
      abilities:[...p.save.abilities],coins:p.save.coins,items:[...p.save.collected],heartShards:p.save.heartShards,
      machinery, lift:lift?{x:lift.x/tile,feet:lift.y/tile,riding:z.onGround&&z.bottom===lift.y&&z.cx>lift.x&&z.cx<lift.x+lift.w}:null,
      halim:p.def.ents?.some(e=>e.type==='npc'&&e.id==='halim')??false,
      pause:!!p.modal,toast:p.toast?.raw??p.toast?.text??null};
  },{draw,tile:TILE,MILL});
}

export function actualTiles(page:Page,triplets:readonly [number,number,number],row:boolean){
  return page.evaluate(({triplets:[a,b,c],row})=>{
    const p=(window as unknown as W).__game.scene as Play;
    return row?Array.from({length:b-a+1},(_,i)=>p.map.get(a+i,c)):Array.from({length:c-b+1},(_,i)=>p.map.get(a,b+i));
  },{triplets,row});
}

/** Real held keys. Batch fixed ticks within Playwright's page to avoid one IPC per airborne frame. */
export async function walkUntil(j:FlumeNative,direction:typeof L|typeof R,to:number,limit=260){
  await j.page.keyboard.down(direction);
  try{
    const reached=await j.page.evaluate(({direction,to,limit,tile})=>{
      const g=(window as unknown as W).__game;let p=g.scene as Play;const room=p.def.id,firstHp=p.hp;
      const done=()=>direction==='ArrowLeft'?p.player.cx/tile<=to:p.player.cx/tile>=to;
      for(let n=0;n<limit&&p.def.id===room&&p.hp===firstHp&&!done();n++){g.update();p=g.scene as Play;}
      return {x:p.player.cx/tile,feet:p.player.bottom/tile,room:p.def.id,same:p.def.id===room&&p.hp===firstHp,done:done()};
    },{direction,to,limit,tile:TILE});
    expect(reached,JSON.stringify(reached)).toMatchObject({done:true,same:true});
  }finally{await j.page.keyboard.up(direction);}
}

export async function cageAt(j:FlumeNative,feet:number,riding=false,period=792,tolerance=0){
  const result=await j.page.evaluate(({feet,riding,tile,period,tolerance})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const e=p.ents.find(e=>'period'in e&&e.period===period) as MovingPlatform|undefined;
    if(!e)return {ok:false};
    const aboard=()=>p.player.bottom===e.y&&p.player.body.vy>=0&&p.player.cx>e.x&&p.player.cx<e.x+e.w;
    const done=()=>Math.abs(e.y-feet*tile)<=tolerance*tile&&(!riding||aboard());
    for(let i=0;i<825&&!done();i++)g.update();
    return {ok:done(),x:p.player.cx/tile,feet:p.player.bottom/tile,cage:e.y/tile,aboard:aboard()};
  },{feet,riding,tile:TILE,period,tolerance});
  expect(result,'cage reaching true floor '+feet+': '+JSON.stringify(result)).toMatchObject({ok:true});
}

export async function impossibleFaceFixture(page:Page,room:string,x:number,feet:number){
  // For the closed side of a gated route only; every claimed successful seam is native input.
  await page.evaluate(({room,x,feet,tile})=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.loadRoom(room,{x:x*tile-p.player.body.w/2,y:feet*tile-p.player.body.h});
  },{room,x,feet,tile:TILE});
}

export function rewardState(s:SaveData){
  return {coins:s.coins,collected:s.collected,abilities:s.abilities,
    heartShards:s.heartShards,quest:s.flags['q:mill_flour']??0,
    flour:s.flags['qi:mill_flour']??0,return:s.flags[RETURN]??0};
}

/** Cloud Wheel's original moving cage; no staged position, even for the actuator test. */
export async function wheelDock(j:FlumeNative){
  await j.stand(WHEEL,130);await j.walk(9.45,.22);
  await j.page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const e=p.ents.find(e=>'period'in e&&e.period===792) as MovingPlatform;
    for(let i=0;i<792&&e.t%792>9;i++)g.update();
  });
  await j.drive([R,J],27);await j.drive([],20);
  expect((await readFlume(j.page)).lift).toMatchObject({riding:true});
  await cageAt(j,11,true);
  await j.drive([R,J],40);await j.drive([],30);await j.stand(WHEEL,11);
  expect((await readFlume(j.page)).x).toBeGreaterThan(18.32);
}

export type NearFace={
  room:string; x:number; feet:number; input:string[]; side:'left'|'right'|'up'|'down';
  gate:readonly [number,number,number,number]; other:string; run?:number; wet?:boolean;
};
export async function verifyBlocked(j:FlumeNative,probe:NearFace){
  await impossibleFaceFixture(j.page,probe.room,probe.x,probe.feet);
  await j.drive([],16);
  const before=await readFlume(j.page,true);
  const [x,y,w,h]=probe.gate;
  expect(before).toMatchObject({room:probe.room,...clear});
  expect(before.gates).toContainEqual(expect.objectContaining({x,y,w,h,closed:true}));
  let peak:number|undefined;
  if(probe.side==='up'){
    for(const k of probe.input)await j.page.keyboard.down(k);
    try{
      peak=await j.page.evaluate(({frames,tile})=>{
        const g=(window as unknown as W).__game;
        let min=Infinity;
        for(let i=0;i<frames;i++){g.update();min=Math.min(min,(g.scene as Play).player.y/tile);}
        return min;
      },{frames:probe.run??50,tile:TILE});
    }finally{for(const k of probe.input)await j.page.keyboard.up(k);}
  }else await j.drive(probe.input,probe.run??65);
  const onStop=await readFlume(j.page,true);
  expect(onStop).toMatchObject({room:probe.room,...clear});
  expect(onStop.gates).toContainEqual(expect.objectContaining({x,y,w,h,closed:true}));
  expect(onStop.preview).not.toBe(probe.other);
  expect(onStop.lookahead?.room).not.toBe(probe.other);
  // The held input must reach the edge of the actual closed collider, not simply stay at a distance.
  if(probe.side==='left'){
    expect(onStop.x).toBeLessThan(before.x);
    expect(onStop.x).toBeCloseTo(x+w+5/16,1);
  }else if(probe.side==='right'){
    expect(onStop.x).toBeGreaterThan(before.x);
    expect(onStop.x).toBeCloseTo(x-5/16,1);
  }else if(probe.side==='down'){
    expect(onStop.feet).toBe(y);
    expect(onStop.feet).toBeGreaterThanOrEqual(before.feet);
  }else{
    // Record actual head clearance at the closed solid, not only the settled floor
    // after landing. A completely unaimed jump would leave a gap and fail here.
    expect(peak).toBeCloseTo(y+h,1);
    expect(onStop.feet).toBeGreaterThan(y+h);
  }
  if(probe.wet!==undefined)expect(onStop.wet).toBe(probe.wet);
  return {before,onStop};
}

export async function wheelToMouth(j:FlumeNative){
  await j.walk(19.5,.20);await j.stand(WHEEL,11);
  await j.drive([D,J],1);await j.drive([],270);await j.stand(WHEEL,80);
  await j.walk(30.4,.23);await j.stand(WHEEL,82);
  await hopToward(j.page,j,WHEEL,33.5,81);
  await j.walk(55.9,.23);await j.stand(WHEEL,83);
  await hopToward(j.page,j,WHEEL,59.4,82);
  await j.walk(74.5,.23);await j.stand(WHEEL,83);
}

export async function roofOnUpperCage(j:FlumeNative){
  await j.walk(17.45,.22);await j.stand(FLUME,57);
  await cageAt(j,57,false,510,.375);
  await j.drive([L,J],16);await j.drive([],30);
  const catching=await readFlume(j.page);
  if(catching.feet===58){
    await cageAt(j,57,false,510,.75);
    await j.drive([J],28);await j.drive([],15);
  }
  await cageAt(j,5,true,510);
  await j.walk(14.5,.23);
}

export async function flumeLowerFromMiddle(j:FlumeNative,exit:'west'|'east'='east'){
  if((await readFlume(j.page)).x>74){
    await j.walk(74.8,.23);await hopToward(j.page,j,FLUME,71.1,61);
    await j.walk(69.5,.22);
  }else{
    await j.walk(64.5,.24);await j.stand(FLUME,62);
    await hopToward(j.page,j,FLUME,69.5,61);
  }
  await j.drive([D,J],1);
  const drop=await j.page.evaluate(({tile})=>{
    const g=(window as unknown as W).__game;const p=g.scene as Play;
    const done=()=>p.player.onGround&&[113,114].includes(p.player.bottom/tile)||p.hp!==5;
    for(let i=0;i<1070&&!done();i++)g.update();
    return {feet:p.player.bottom/tile,ground:p.player.onGround,hp:p.hp};
  },{tile:TILE});
  expect(drop).toMatchObject({ground:true,hp:5});
  expect([113,114]).toContain(drop.feet);
  if(exit==='west'){
    await walkUntil(j,L,64.3,100);await j.drive([],21);await j.stand(FLUME,115);return;
  }
  if(drop.feet===114){
    await j.walk(72.15,.23);await hopToward(j.page,j,FLUME,75.5,113);
  }else{
    await walkUntil(j,R,75.1,105);await j.drive([],10);
  }
  await j.stand(FLUME,113);
}
export async function toStoreFromLower(j:FlumeNative){
  await j.walk(93.35,.23);await j.stand(FLUME,115);
  await hopToward(j.page,j,FLUME,96.8,113);
  await j.through([R],STORE,220);await j.drive([],12);await j.stand(STORE,11);
}
export async function lowerToSluice(j:FlumeNative){
  await j.walk(96.25,.23);await j.stand(FLUME,113);
  await j.walk(84.8,.23);await j.stand(FLUME,115);
  await hopToward(j.page,j,FLUME,80.2,113);
  await j.walk(74.65,.23);await j.stand(FLUME,113);
  await cageAt(j,113,false,520,.375);
  await walkUntil(j,L,72.8,45);await j.drive([],8);
  const catching=await readFlume(j.page);
  if(catching.feet===114){
    await cageAt(j,113,false,520,.75);
    await j.drive([J],25);await j.drive([],15);
  }
  await cageAt(j,62,true,520);
  await hopToward(j.page,j,FLUME,76,62);
  await j.walk(82.5,.23);await j.stand(FLUME,62);
  for(const tread of [65,68,71,74,77,79])await stepDown(j,FLUME,tread);
  await j.through([R],SLUICE,90);await j.drive([],15);await j.stand(SLUICE,28);
}
export async function sluiceToMiddle(j:FlumeNative){
  await j.through([L],FLUME,100);await j.drive([],13);await j.stand(FLUME,79);
  await j.walk(82.5,.23);
  for(const tread of [77,74,71,68,65,62])await straightUp(j,FLUME,tread);
  await j.walk(76.5,.22);await j.stand(FLUME,62);
}

export async function roofToMiddle(j:FlumeNative){
  await j.stand(FLUME,2);await j.drive([D,J],1);
  const result=await j.page.evaluate(({tile})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const done=()=>p.player.onGround&&[57,58].includes(p.player.bottom/tile)||p.hp!==5;
    for(let i=0;i<1070&&!done();i++)g.update();
    return {feet:p.player.bottom/tile,ground:p.player.onGround,hp:p.hp};
  },{tile:TILE});
  expect(result).toMatchObject({ground:true,hp:5});
  if(result.feet===57){
    await walkUntil(j,R,17.8,125);await j.drive([],10);
  }else{
    expect(result.feet).toBe(58);
    await j.walk(15.85,.2);await hopToward(j.page,j,FLUME,19,57);
  }
  await j.stand(FLUME,57);
}

export async function westLowerToEast(j:FlumeNative){
  await j.walk(64.5,.24);await j.stand(FLUME,115);
  await j.drive([R,J],30);await j.drive([],18);
  await j.walk(72.15,.24);
  const local=await j.page.evaluate(({tile})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const done=()=>p.player.onGround&&[113,114].includes(p.player.bottom/tile)||p.hp!==5;
    for(let i=0;i<620&&!done();i++)g.update();
    return {feet:p.player.bottom/tile,ground:p.player.onGround,hp:p.hp};
  },{tile:TILE});
  expect(local).toMatchObject({ground:true,hp:5});
  expect([113,114]).toContain(local.feet);
  await hopToward(j.page,j,FLUME,75.5,113);
}
