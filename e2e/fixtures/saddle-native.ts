/** 125 Expedition combat QA uses only real browser controls for positive progression. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {healthy,oldAfterDark} from './camp-native';
import {oldParcel} from './glacier-native';
import {doubleToward,laterMadina,roadBoot} from './road-native';
import {D,J,L,R,U,type WellNative} from './well-native';
import {straightUp} from './measure-native';
import {realKit} from './shutter-native';

export const vane='p_return_vane',saddle='p_watch_saddle',turn='p_turn';
export const report='p_return_report_sent',done='p_watch_saddle_done',bag='design:bag';
export const slash='KeyX',thread='KeyC',cast='KeyF',heal='KeyR';
export const controlX=14.5,releaseX=19.5,ring=[28.5,18.5] as const;
export const facesSaddle={
  vaneUpper:[119,6,1,5],saddleWest:[0,23,1,5],saddleBottom:[13,33,4,1],turnTop:[73,0,4,1],
  vaneLower:[119,23,1,5],vaneEaves:[13,0,4,1],vaneCopper:[43,0,4,1],
} as const;

type W=Window&{__game:Game;__dripSaveWrites:number};
type Foe={mobLook:string;hp:number;cx:number;cy:number;state:number;stateT:number;windup:number;dead:boolean;challengeOnly:boolean};

export async function readSaddle(page:Page){
  return page.evaluate(({edges,stone})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,z=p.player;
    const watch=p.ents.find(e=>'stage'in e&&'wave'in e) as ({x:number;y:number;stage:string;wave:Foe[]}|undefined);
    const pack=p.ents.filter(e=>!e.dead&&'challengeOnly'in e&&e.challengeOnly) as unknown as Foe[];
    const foe=(e:Foe)=>({kind:e.mobLook,hp:e.hp,x:e.cx/16,y:e.cy/16,state:e.state,t:e.stateT,tell:e.windup,dead:e.dead});
    const bars=(box:readonly [number,number,number,number])=>{
      const [x,y,a,b]=box;
      const closedTile=Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(t=>t===stone);
      const activeGate=p.map.solids.some(s=>s.active&&!s.oneWay&&s.x/16<x+a&&(s.x+s.w)/16>x&&s.y/16<y+b&&(s.y+s.h)/16>y);
      return {stone:closedTile,bar:activeGate};
    };
    return {room:p.def.id,checkpoint:p.save.saveId,x:z.cx/16,y:z.cy/16,feet:z.bottom/16,grounded:z.onGround,face:z.facing,
      air:z.air,wet:z.inWater,hp:p.hp,deaths:p.save.deaths,death:p.deathT,cameraLocked:!!p.cam.lock,hits:p.hitsTaken,
      phase:watch?.stage??null,control:watch?[watch.x/16,watch.y/16]:null,pack:pack.map(foe),wave:watch?.wave.map(foe)??[],
      target:z.hookTarget?[z.hookTarget.x/16,z.hookTarget.y/16]:null,aim:z.aimAnchor(p),
      mode:z.state,wind:p.wind(),attackCd:p.attackCd,attacking:!!p.attack,
      attackDown:p.input.down('attack'),jumpDown:p.input.down('jump'),flame:p.light,
      coins:p.save.coins,dropped:p.save.dropped??null,collected:[...p.save.collected],abilities:[...p.save.abilities],visited:[...p.save.visited],
      flags:{...p.save.flags},writes:w.__dripSaveWrites,toast:p.toast?.raw??p.toast?.text??null,
      dropCue:p.ents.some(e=>'exitShown' in e&&'to'in e&&e.to=== 'p_turn'&&e.exitShown),
      gates:Object.fromEntries(Object.entries(edges).map(([name,box])=>[name,bars(box)])),
    };
  },{edges:facesSaddle,stone:T.SOLID});
}

export async function saddleBoot(page:Page,room:string=vane,options:Partial<SaveData>={},lang:Lang='en'){
  return roadBoot(page,room,{...oldParcel,abilities:[...realKit],bosses:[...oldAfterDark,'leopard'],...options,
    flags:{...laterMadina,'boss:leopard':0,...options.flags}},lang);
}

const safeStage=async(j:WellNative,room:string,bottom:number,deaths=0)=>{
  const s=await j.state();
  expect(s,JSON.stringify(s)).toMatchObject({room,bottom,deaths,grounded:true,air:600,hp:5,wet:false});
  return s;
};
/** Prior 070 measured approach: actual Thread contact with the Vane's own ring. */
export async function vaneOverlook(page:Page,j:WellNative,deaths=0){
  await safeStage(j,vane,11,deaths);
  await j.walk(17.7,.22);
  await j.drive([thread],1);
  const aim=await readSaddle(page);
  expect(aim.target).not.toBeNull();
  await j.drive([R],42);
  await j.drive([],19);
  if((await readSaddle(page)).feet===12){
    await j.walk(28.7,.23);
    await j.hop(R,8,26,30);
  }
  await safeStage(j,vane,9,deaths);
  await j.walk(35.5,.23);
}

/** Early projection route is refined only from measured real upper deck inputs. */
export async function vaneToSaddle(page:Page,j:WellNative,deaths=0){
  await vaneOverlook(page,j,deaths);
  await j.drive([R],920,saddle);
  await j.drive([],22);
  return safeStage(j,saddle,28,deaths);
}
export async function stageLowerLantern(j:WellNative,hp5=true){
  await j.walk(controlX,.24);
  await j.drive([],12);
  const s=await j.state();
  expect(s).toMatchObject({room:saddle,grounded:true,bottom:28,wet:false,...(hp5?{hp:5}:{}),deaths:0});
  return s;
}
export async function initiateWatch(page:Page,j:WellNative){
  await stageLowerLantern(j);
  const before=await readSaddle(page);
  expect(before).toMatchObject({phase:'idle',pack:[],...healthy});
  await j.drive([U],1);
  const s=await readSaddle(page);
  expect(s).toMatchObject({room:saddle,phase:'wolves',coins:before.coins,writes:before.writes,...healthy});
  expect(s.pack.map(e=>e.kind)).toEqual(['wolf','wolf']);
  return {before,wolves:s};
}

/** The controller observes the actual mob tell/body and presses keyboard actions.
 * No Game mutation; the only direct JS update sits in the native test clock wrapper.
 * Wolves/eagles use ordinary held movement, timed jumps and native attack cooldown.
 */
export async function fightWave(page:Page,j:WellNative,kind:'wolf'|'eagle'){
  const history:{minHp:number;attacks:number;kinds:Set<string>;tells:Set<number>;frames:number;before:number;lastSingle:boolean}={
    minHp:5,attacks:0,kinds:new Set(),tells:new Set(),frames:0,before:0,lastSingle:false,
  };
  // The directional part of this controller starts on the quiet lower
  // lantern. Do not first stop-and-settle into an already live body.
  let state=await readSaddle(page);
  history.before=state.coins;
  for(let i=0;i<1050&&state.pack.length&&!state.death;i++){
    const target=[...state.pack].sort((a,b)=>Math.hypot(a.x-state.x,a.y-state.y)-Math.hypot(b.x-state.x,b.y-state.y))[0]!;
    expect(target.kind).toBe(kind);
    history.kinds.add(target.kind);
    if(target.tell>0||target.state===1||target.state===2)history.tells.add(target.state);
    if(state.pack.length===1)history.lastSingle=true;
    history.minHp=Math.min(history.minHp,state.hp);
    const dx=(target.x-state.x)*16,dy=(target.y-state.y)*16;
    const dir=dx<0?L:R;
    const keys:string[]=[];
    if(Math.abs(dx)>22||state.face!==(dx<0?-1:1)&&Math.abs(dx)>7)keys.push(dir);
    if(kind==='wolf'&&Math.abs(dx)<47&&Math.abs(dy)<27&&i%2===0)keys.push(slash);
    if(kind==='eagle'){
      if(dy< -20&&dy> -97&&state.grounded&&Math.abs(dx)<48)keys.push(J);
      if(Math.abs(dx)<29&&dy< -10)keys.push(U);
      if(Math.abs(dx)<32&&Math.abs(dy)<40&&i%2===0)keys.push(slash);
      if(Math.abs(dx)<80&&Math.abs(dy)<10&&i%23===0)keys.push(cast);
    }
    const n=1;
    await j.drive(keys,n);
    if(keys.includes(slash))history.attacks++;
    history.frames+=n;
    const next=await readSaddle(page);
    if(next.pack.length||kind==='wolf')expect(next.coins,'challenge-only enemies never pay money').toBe(history.before);
    state=next;
  }
  await j.drive([],12);
  state=await readSaddle(page);
  expect(state,JSON.stringify(state)).toMatchObject({room:saddle,pack:[],death:0,deaths:0,wet:false,air:600,cameraLocked:false});
  expect(history.attacks).toBeGreaterThan(0);
  expect(history.lastSingle,'reward did not come before at least one real last enemy').toBe(true);
  expect(history.minHp).toBeGreaterThan(0);
  console.log('real '+kind+' win: '+JSON.stringify({...history,kinds:[...history.kinds],tells:[...history.tells],endHp:state.hp}));
  return state;
}

export async function healOnQuietDeck(page:Page,j:WellNative){
  let before=await readSaddle(page);
  for(let i=0;i<9&&!before.grounded;i++){await j.drive([],10);before=await readSaddle(page);}
  expect(before).toMatchObject({room:saddle,pack:[],grounded:true,death:0,deaths:0});
  if(before.hp<5&&before.flame>=1){
    await j.drive([heal],120);
    await j.drive([],14);
    const after=await readSaddle(page);
    expect(after.hp).toBeGreaterThan(before.hp);
    expect(after.flame).toBeLessThan(before.flame);
  }
}
async function postFightFoot(j:WellNative,room:string,bottom:number){
  const state=await j.state();
  expect(state).toMatchObject({room,bottom,grounded:true,air:600,wet:false,deaths:0});
  expect(state.hp).toBeGreaterThan(0);
  return state;
}
export async function stageRingLaunch(j:WellNative){
  await j.walk(24.5,.22);
  await j.hop(R,8,7,37);
  await postFightFoot(j,saddle,25);
  await j.walk(26.3,.22);
  return j.state();
}
export async function latchUpperRing(page:Page,j:WellNative){
  await stageRingLaunch(j);
  await j.drive([R,U,thread],1);
  for(let i=0;i<20&&(await readSaddle(page)).target?.[0]!==ring[0];i++)await j.drive([R,U],1);
  const aimed=await readSaddle(page);
  expect(aimed.target).toEqual(ring);
  expect(aimed.mode).toBe('hook');
  for(let i=0;i<75&&(await readSaddle(page)).phase!=='eagles';i++)await j.drive([R,U],1);
  const upper=await readSaddle(page);
  expect(upper.phase).toBe('eagles');
  expect(upper.pack.map(e=>e.kind)).toEqual(['eagle','eagle']);
  return upper;
}

export async function leaveSaddle(j:WellNative){
  await j.through([L],vane,520);
  await j.drive([],20);
  return j.state();
}

export async function actualBasketRelease(page:Page,j:WellNative){
  await j.walk(releaseX,.24);
  await j.drive([],12);
  const before=await readSaddle(page);
  expect(before).toMatchObject({room:saddle,feet:28,grounded:true,flags:{[done]:1,[report]:1}});
  expect(before.flags[bag]??0).toBe(0);
  await j.drive([U],1);
  await j.drive([],20);
  const saved=await readSaddle(page);
  expect(saved).toMatchObject({coins:before.coins,writes:before.writes+1,flags:{[bag]:1,[done]:1,[report]:1}});
  return saved;
}

export async function saddleToChute(j:WellNative){
  await j.walk(14.5,.25);
  await j.drive([D,J],2);
  await j.drive([],27);
  await postFightFoot(j,saddle,31);
}
export async function saddleToTurn(j:WellNative){
  await saddleToChute(j);
  await j.through([D,J],turn,65);
  await j.drive([],25);
  return postFightFoot(j,turn,2);
}
export async function turnToSaddle(j:WellNative){
  await j.walk(74.5,.25);
  await j.through([J],saddle,60);
  await j.drive([],18);
  await postFightFoot(j,saddle,31);
  await j.drive([J],33);
  await j.drive([],17);
  return postFightFoot(j,saddle,28);
}
export async function oldTurnNearSaddleRoof(page:Page,j:WellNative){
  // Same old east window used from the Rear, then align on actual optional
  // north shaft. Do not stage the exit itself.
  for(const [x,f] of [[155.2,8],[144.5,11],[104.5,13],[83.5,13]] as const){
    await j.walk(x,.24);
    await j.drive([],17);
    await j.stand(turn,f);
  }
  await j.walk(82.45,.14);
  await j.stand(turn,13);
  await doubleToward(page,j,turn,76.5,8,23);
  await j.walk(74.5,.24);
  await straightUp(j,turn,5);
}

/** No positive passage uses this. Only physically unreachable missing-proof gate views. */
export async function stageImpossibleGateNegative(page:Page,room:string,x:number,floor:number){
  await page.evaluate(({room,x,floor})=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.loadRoom(room,{x:x*16-p.player.body.w/2,y:floor*16-p.player.body.h});
  },{room,x,floor});
}
