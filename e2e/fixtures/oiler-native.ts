/** Card 145 observations. The game always moves via real Play input and Continue. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SoundApi} from '../../src/audio/sound';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import type {Solid} from '../../src/engine/tilemap';
import {T} from '../../src/engine/tilemap';
import {wellBoot,D,J,L,R} from './well-native';
import {stepDown,straightUp} from './measure-native';
import {hopToward} from './road-native';

export const lift='k_lift',oiler='k_oiler',bucket='k_bucket',scale='k_scale';
export const brake='design:lift',oil='k_oiler_repaired';
export const oilerProof={'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,fann_echo_addressed:1};
export const oldItems=['vessel:k_root:39,8','coins:k_root:31,14'];
export const dryOiler={wet:false,air:600,hp:5,deaths:0,clip:false};
export const dock={floor:42,middle:107,lower:159,start:166,rail:98} as const;
export const face={lift:[43,46,50],roof:[13,16,0],scale:[73,76,34],bucket:[73,76,169]} as const;
export const work={axle:27.5,left:26.35,right:28.75,floor:16} as const;
export type Native=Awaited<ReturnType<typeof oilerBoot>>;
type Audio={name:string;pitch:number|null;volume:number|null;room:string;t:number};
type W=Window&{__game:Game;__sound:SoundApi;__oilerAudio?:Audio[]};
type Moving=Play['ents'][number]&{solid:Solid};

export async function oilerBoot(page:Page,extra:Partial<SaveData>={},lang:Lang='en'){
  const j=await wellBoot(page,{
    room:lift,saveId:lift,visited:['l_cave','r_sogd_names',bucket,lift],abilities:['swim','double'],
    bosses:['nahang','bronze','dark'],coins:72,collected:[...oldItems],heartShards:1,
    routeGuidance:'explore',...extra,flags:{...oilerProof,...extra.flags},
  },lang,false,{flashes:false,sfx:0,music:0});
  return {...j,page};
}
export function readOiler(page:Page,draw=false){
  return page.evaluate(({draw,lift,oiler,face,dock,brake,oil})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player,b=z.body;
    if(draw)g.render(1);
    const c=p.def.id===lift?p.ents.find((e):e is Moving=>e.x===dock.rail*16&&
      'solid'in e&&!!e.solid&&typeof e.solid==='object'&&'oneWay'in e.solid&&e.solid.oneWay===true):null;
    const next=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
    const row=([a,b,y]:readonly number[])=>Array.from({length:b!-a!+1},(_,i)=>p.map.get(a!+i,y!));
    const solid=p.map.solidRect(b.x,b.y,b.w,b.h);
    const bearing=p.ents.find(e=>'unwound'in e&&typeof e.unwound==='boolean'&&'oilTicks'in e&&typeof e.oilTicks==='number') as
      {unwound:boolean;oilTicks:number}|undefined;
    return {room:p.def.id,checkpoint:p.save.saveId,saved:p.save.room,x:z.cx/16,feet:z.bottom/16,ground:z.onGround,wet:z.inWater,air:z.air,
      hp:p.hp,deaths:p.save.deaths,clip:solid,vx:b.vx,vy:b.vy,dash:z.dashT,shape:p.def.footprint?.join('/'),
      flags:{...p.save.flags},brake:p.save.flags[brake]??0,oil:p.save.flags[oil]??0,coins:p.save.coins,items:[...p.save.collected],
      visits:[...p.save.visited],abilities:[...p.save.abilities],heartShards:p.save.heartShards,lang:g.settings.lang,sfx:g.settings.sfx,
      flashes:g.settings.flashes,light:p.lighting,next,time:p.time,toast:p.toast?.raw??p.toast?.text??null,
      bearing:bearing?{unwound:bearing.unwound,ticks:bearing.oilTicks}:null,
      cage:c?{floor:c.y/16,rider:z.bottom===c.y&&z.onGround&&z.x+z.body.w>c.x&&z.x<c.x+c.w,
        speed:c.solid.dy,clip:p.map.solidRect(c.x,c.y,c.w,c.h)}:null,
      hatch:p.def.id===lift?row(face.lift):p.def.id===oiler?row(face.roof):[],
      oldScale:p.def.id===lift?row(face.scale):[],oldBucket:p.def.id===lift?row(face.bucket):[],
      gates:p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.flag==='string'&&!!e.solid&&typeof e.solid==='object'&&'active'in e.solid?
        [{flag:e.flag,closed:e.solid.active}]:[]),
    };
  },{draw,lift,oiler,face,dock,brake,oil});
}
export async function watchOilerAudio(page:Page){
  await page.evaluate(()=>{
    const w=window as unknown as W,api=w.__sound,play=api.sfx.bind(api);
    w.__oilerAudio=[];
    api.sfx=(name,pitch,volume)=>{
      const p=w.__game.scene as Play;
      if(p.def?.id==='k_lift'||p.def?.id==='k_oiler')w.__oilerAudio!.push({name,pitch:pitch??null,volume:volume??null,room:p.def.id,t:p.time});
      play(name,pitch,volume);
    };
  });
}
export const oilerAudio=(page:Page)=>page.evaluate(()=>(window as unknown as W).__oilerAudio??[]);
export async function waitCage(j:Native,cageFloor:number,rider:boolean,limit=480){
  for(let i=0;i<limit;i+=3){
    const a=await readOiler(j.page);
    expect(a).toMatchObject({room:lift,...dryOiler});
    if(a.cage?.floor===cageFloor&&a.cage.rider===rider&&a.cage.speed===0)return a;
    await j.drive([],3);
  }
  throw Error('Native cage failed to settle: '+JSON.stringify(await readOiler(j.page)));
}
export async function boardLowerCage(j:Native){
  for(let i=0;i<48&&(await readOiler(j.page)).x<99.3;i++){
    await j.drive([J,R],14);await j.drive([],16);
  }
  await j.drive([],32);
  const boarded=await readOiler(j.page,true);
  expect(boarded,JSON.stringify(boarded)).toMatchObject({room:lift,ground:true,...dryOiler,cage:{rider:true,clip:false}});
  return boarded;
}
export async function releaseRealBrake(j:Native){
  await j.walk(113.1,.24);await j.stand(lift,dock.middle);
  expect((await readOiler(j.page)).brake).toBe(0);
  await j.drive([R,'KeyX'],7);await j.drive([],16);
  expect(await readOiler(j.page)).toMatchObject({room:lift,feet:dock.middle,ground:true,...dryOiler,brake:1});
  expect((await j.save()).flags[brake]).toBe(1);
  await j.walk(102,.45);
  return waitCage(j,dock.floor,true);
}
export async function saltUpperPath(j:Native){
  await j.walk(94.5,.25);await hopToward(j.page,j,lift,89.5,40);
  await j.walk(84,.22);await hopToward(j.page,j,lift,80.5,38);
}
export async function descendOilerShaft(j:Native,rows:readonly number[]){
  for(const f of rows)await stepDown(j,oiler,f);
}
export async function riseOilerShaft(j:Native,rows:readonly number[]){
  for(const f of rows)await straightUp(j,oiler,f);
}
export async function enterOilerNative(j:Native){
  const before=await readOiler(j.page,true);
  expect(before).toMatchObject({room:lift,feet:49,ground:true,...dryOiler,hatch:Array(4).fill(T.EMPTY)});
  await j.drive([D,J],2);await j.through([],oiler,65);await j.drive([],14);
  const after=await readOiler(j.page,true);
  expect(after).toMatchObject({room:oiler,feet:2,ground:true,...dryOiler,shape:'11/10',hatch:Array(4).fill(T.EMPTY)});
  return after;
}
export async function leaveOilerNative(j:Native){
  await j.stand(oiler,2);
  await j.through([J],lift,75);await j.drive([],15);
  const after=await readOiler(j.page,true);
  expect(after).toMatchObject({room:lift,feet:49,ground:true,...dryOiler});
  return after;
}
export async function fromAxleToShaft(j:Native,pace:'ordinary'|'dash'='ordinary'){
  if(pace==='dash'){
    const before=await readOiler(j.page);
    await j.drive([L,'KeyC'],1);
    const active=await readOiler(j.page);
    expect(active).toMatchObject({room:oiler,feet:16,...dryOiler});
    expect(active.dash).toBeGreaterThan(0);
    expect(active.x).toBeLessThan(before.x);
    await j.drive([L],8);await j.drive([],13);
  }
  await j.walk(19.4,.22);
  await hopToward(j.page,j,oiler,16,14);
  await j.walk(14.5,.22);
  await riseOilerShaft(j,[11,8,5,2]);
}

/** From the existing working carriage, follow the supported west service bank. */
export async function toLowerLiftMouth(j:Native,pace:'ordinary'|'dash'='ordinary'){
  await saltUpperPath(j);
  if(pace==='dash'){
    const start=await readOiler(j.page);
    await j.drive([L,'KeyC'],1);
    const active=await readOiler(j.page);
    expect(active.dash).toBeGreaterThan(0);
    expect(active.x).toBeLessThan(start.x);
    await j.drive([L],12);await j.drive([],10);
  }
  for(const [x,f] of [[69.5,41],[64.5,44],[55.5,47],[44.5,49]] as const){
    await j.walk(x,.22);await j.drive([],9);await j.stand(lift,f);
  }
}
export async function fromLiftMouthToCall(j:Native){
  let f=(await readOiler(j.page)).feet;
  for(const [from,align,target,to] of [[49,48.25,50.8,47],[47,56.1,59.7,44],[44,65,68.2,41],[41,69.4,72.3,38]] as const){
    if(f!==from)continue;
    await j.walk(align,.22);await hopToward(j.page,j,lift,target,to);f=to;
  }
  await j.stand(lift,38);
  await j.walk(94.9,.24);await j.drive([],9);await j.stand(lift,42);
}
export async function callTopFromWest(j:Native){
  const cold=await readOiler(j.page,true);
  expect(cold).toMatchObject({room:lift,feet:42,ground:true,...dryOiler,brake:1,cage:{floor:159,rider:false,speed:0}});
  await j.drive([R,'KeyX'],1);await j.drive([],12);
  const active=await readOiler(j.page,true);
  expect(active.cage?.speed).toBeLessThan(0);
  const ready=await waitCage(j,42,false);
  expect(ready).toMatchObject({room:lift,feet:42,ground:true,...dryOiler,cage:{floor:42,rider:false}});
  return ready;
}
