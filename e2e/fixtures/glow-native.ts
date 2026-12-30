/** 115: Native Continue and inputs. The assertions observe real entities and colliders only. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Lang} from '../../src/game/settings';
import type {SaveData} from '../../src/game/save';
import type {DarkHeart} from '../../src/game/entities/bosses';
import type {EchoDial} from '../../src/game/entities/echo-dial';
import type {Sign} from '../../src/game/entities/items';
import type {Fresco} from '../../src/game/entities/npcs';
import {T} from '../../src/engine/tilemap';
import {TILE} from '../../src/config';
import {dripBoot} from './drip-native';
import {stepDown,straightUp} from './measure-native';
import {D,J,L,R,U,V,type WellNative} from './well-native';

export const wing='k_shrine',glow='k_glow',arena='k_boss',roots='k_root',maze='k_maze';
export const gallery='k_fann_gallery',echo='k_fann_echo',well='k_fann_return',ascent='k_fann_ascent';
export const answered='fann_echo_addressed',dark='boss:dark',panel='caves_glow',purse='coins:k_glow:24,8';
export const kit=['dash','pogo','wall','swim','light','double'] as const;
export const dry={grounded:true,wet:false,air:600,hp:5,deaths:0} as const;
const future=['k_glass'];
type Rect=readonly [number,number,number,number];
type W=Window&{__game:Game;__dripSaveWrites:number};

export function glowBoot(page:Page,room=wing,save:Partial<SaveData>={},lang:Lang='ru'){
  return dripBoot(page,{room,saveId:room,abilities:[],bosses:['dev','nahang','bronze'],routeGuidance:'explore',...save},lang);
}
export function readGlow(page:Page,rects:readonly Rect[]=[]){
  return page.evaluate(({tile,stone,rects,future,panel,purse,rooms})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,hero=p.player;
    const boss=p.ents.find(e=>!e.dead&&'bossId'in e&&e.bossId==='dark') as DarkHeart|undefined;
    const modal=p.modal as unknown as {id?:string;f?:{title:string;text:string};fresh?:boolean}|null;
    const book=p.ents.filter(e=>!e.dead&&'id'in e&&e.id===panel) as Fresco[];
    const mobs=p.ents.filter(e=>!e.dead&&'mobLook'in e&&e.mobLook==='wisp').map(e=>e as unknown as
      {cx:number;cy:number;vx:number;vy:number;state:number;windup:number;stateT:number;dead:boolean;hp:number});
    const next=(p as unknown as {adjacent?:{current?:{room:{id:string};secret?:boolean}}}).adjacent?.current;
    return {room:p.def.id,checkpoint:p.save.saveId,x:hero.cx/tile,foot:hero.bottom/tile,y:hero.cy/tile,grounded:hero.onGround,
      wet:hero.inWater,air:hero.air,hp:p.hp,deaths:p.save.deaths,coins:p.save.coins,collected:[...p.save.collected],
      skills:[...p.save.abilities],bosses:[...p.save.bosses],fuel:p.light,lit:p.lighting,lang:p.game.settings.lang,writes:w.__dripSaveWrites,
      flags:{...p.save.flags},difficulty:p.save.difficulty,modal:!!p.modal,locked:p.lockedDoors,cameraLocked:!!p.cam.lock,
      victory:p.victory?.title??null,visited:rooms.filter(id=>p.save.visited.includes(id)),futureVisited:future.filter(id=>p.save.visited.includes(id)),
      preview:next?.room.id??null,panel:book.map(e=>[e.cx/tile,e.cy/tile]),known:[...p.save.frescoes],
      paper:modal?.id?{id:modal.id,title:modal.f?.title,text:modal.f?.text,fresh:modal.fresh}:null,
      cache:p.ents.filter(e=>!e.dead&&'key'in e&&e.key===purse).map(e=>{
        const c=e as unknown as {cx:number;cy:number;amount:number;revealed?:(p:Play)=>boolean};
        return {x:c.cx/tile,y:c.cy/tile,amount:c.amount,canExpose:c.revealed?.(p)??true};
      }),
      mobs:mobs.map(e=>({x:e.cx/tile,y:e.cy/tile,vx:e.vx,vy:e.vy,state:e.state,tell:e.windup,age:e.stateT,hp:e.hp})),
      active:!!p.bossActive,boss:boss?{awake:boss.awake,hp:boss.hp,max:boss.maxHp,intro:boss.introT,tell:boss.windup,phase:boss.phase,
        marks:boss.tentacles.map(t=>({...t}))}:null,
      gates:p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>[s.x/tile,s.y/tile,s.w/tile,s.h/tile]),
      glassGate:p.map.solids.find(s=>s.x===73*tile&&s.y===0&&s.w===4*tile&&s.h===tile&&!s.oneWay)?.active??null,
      rocks:rects.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(v=>v===stone)),
      signs:p.ents.filter(e=>!e.dead&&'text'in e&&'show'in e).map(e=>e as Sign)
        .map(e=>({x:e.cx/tile,y:e.cy/tile,text:e.text,visible:e.isVisible(p),show:e.show})),
      toast:p.toast?.raw??p.toast?.text??null,
    };
  },{tile:TILE,stone:T.SOLID,rects,future,panel,purse,rooms:[gallery,echo,well,ascent,roots,maze,wing,glow,arena]});
}

export async function wingEastApproach(page:Page,j:WellNative){
  if((await j.state()).x<24.5){
    await j.walk(22.8,.21);
    await j.stand(wing,11);
    await targetedJump(page,j,wing,25.8,9);
  }
  // At the same height as the altar, skip its grounded award radius with
  // one ordinary jump. Crossing the eastern exit never requires Double.
  if((await j.state()).x<31.8&&(await j.state()).bottom===9){
    await j.walk(27.75,.19);
    await targetedJump(page,j,wing,33.2,9);
  }
  await j.walk(85.55,.22);
  return j.stand(wing,11);
}
export async function enterGlow(page:Page,j:WellNative){
  await wingEastApproach(page,j);
  await j.through([R],glow,110);
  await j.drive([],36);
  return j.stand(glow,11);
}
export async function exitGlow(page:Page,j:WellNative){
  await j.stand(glow,11);
  if((await j.state()).x>24)await marchWithWispGuard(page,j,7.8);
  await j.through([L],wing,320);
  await j.drive([],36);
  return j.stand(wing,11);
}
export async function frescoStance(page:Page,j:WellNative){
  if((await j.state()).x<24){
    await j.walk(23.5,.22);
    await marchWithWispGuard(page,j,57.45);
  }
  await j.walk(57.5,.18);
  return j.stand(glow,11);
}
export async function dialState(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const dial=p.ents.find(e=>'selected'in e&&'answered'in e) as EchoDial|undefined;
    return dial?.selected??null;
  });
}

/** Actual Echo earned from the prior Gallery, then the old Well arrival. */
export async function earnEchoThenReachWell(page:Page,j:WellNative){
  await j.walk(52.5,.25);
  await j.stand(gallery,28);
  for(const f of [31,34,37,40,43,46,49,52,55,58,61])await stepDown(j,gallery,f);
  await j.walk(44.5,.25);
  for(const f of [64,66])await stepDown(j,gallery,f);
  await j.through([D,J],echo,150);
  await j.drive([],36);
  await j.stand(echo,2);
  await j.walk(14.5,.22);
  for(const f of [5,8,11])await stepDown(j,echo,f);
  await j.walk(39.5,.24);
  await j.stand(echo,16);
  await j.walk(38.55,.22);
  await j.drive([J],19);
  await j.drive([],1);
  await straightUp(j,echo,11);
  for(const i of [1,2]){
    await j.drive([U],1);
    await j.drive([],2);
    expect(await dialState(page)).toBe(i);
  }
  await j.drive([V],37);
  expect((await j.save()).flags[answered]??0).toBe(0);
  await j.drive([],1);
  await j.drive([V],38);
  await j.drive([],36);
  expect((await j.save()).flags[answered]).toBe(1);
  await j.through([R],well,220);
  await j.drive([],36);
  return j.stand(well,11);
}

/** Continue the same real Echo path to Dry Roots, Maze and Wing Shrine. */
export async function earnEchoThenReachWing(page:Page,j:WellNative){
  await earnEchoThenReachWell(page,j);
  await j.walk(27.3,.22);
  await j.hop(R,8,22,24);
  await j.stand(well,9);
  await j.walk(57.32,.23);
  await j.hop(R,7,20,24);
  await j.stand(well,10);
  await j.walk(74.5,.20);
  for(const f of [8,5,2])await straightUp(j,well,f);
  await j.through([J],ascent,135);
  await j.drive([],30);
  const f=(await j.state()).bottom;
  expect([46,49]).toContain(f);
  await j.walk(44.5,.22);
  for(const row of [46,43,40,37,34,31,28].filter(row=>row<f))await straightUp(j,ascent,row);
  await j.through([R],roots,350);
  await j.drive([],35);
  await j.stand(roots,28);
  await j.walk(71.47,.22);
  await j.hop(R,9,18,24);
  await j.stand(roots,26);
  await j.walk(104.55,.21);
  await j.stand(roots,28);
  for(const row of [26,23,20,17,14,11,8,5,2])await straightUp(j,roots,row);
  await j.through([J],maze,135);
  await j.drive([],35);
  const landed=(await j.state()).bottom;
  expect([46,49]).toContain(landed);
  await j.walk(74.55,.22);
  for(const row of [46,43].filter(row=>row<landed))await straightUp(j,maze,row);
  await j.walk(106.45,.22);
  for(const row of [40,37])await straightUp(j,maze,row);
  await j.walk(109.5,.22);
  for(const row of [34,31,28])await straightUp(j,maze,row);
  await j.through([R],wing,110);
  await j.drive([],38);
  return j.stand(wing,11);
}

export const glowFuture=[[73,0,4,1]] as const;
export const glowFloorMouth=[13,50,4,1] as const;
export const darkRoofMouth=[103,0,4,1] as const;

/** These dry approach helpers name the actual support and preserve the wake region. */
export async function downGlowShaft(j:WellNative){
  await j.walk(13.6,.22);
  await j.stand(glow,11);
  for(const f of [14,17,20,23])await stepDown(j,glow,f);
  await j.walk(20.1,.22);
  for(const f of [26,29,32,35])await stepDown(j,glow,f);
  await j.walk(14.4,.20);
  for(const f of [38,41,44,47])await stepDown(j,glow,f);
  return j.stand(glow,47);
}
export async function upGlowShaft(j:WellNative){
  await j.walk(14.4,.20);
  await j.stand(glow,47);
  for(const f of [44,41,38,35])await straightUp(j,glow,f);
  await j.walk(20.4,.22);
  for(const f of [32,29,26,23])await straightUp(j,glow,f);
  await j.walk(13.4,.22);
  for(const f of [20,17,14,11])await straightUp(j,glow,f);
  return j.stand(glow,11);
}
export async function enterDarkEast(j:WellNative){
  await j.stand(glow,47);
  await j.through([D,J],arena,135);
  await j.drive([],34);
  return j.stand(arena,2);
}
export async function darkEastDeck(j:WellNative){
  await j.walk(104.5,.22);
  for(const f of [5,8,11])await stepDown(j,arena,f);
  return j.stand(arena,11);
}
export async function eastArenaLanding(page:Page,j:WellNative){
  await j.walk(90.55,.20);
  await j.stand(arena,11);
  await targetedJump(page,j,arena,86.25,9);
  await j.walk(63.4,.24);
  return j.stand(arena,11);
}
export async function darkRoofSteps(page:Page,j:WellNative,closed=false){
  if((await j.state()).x<80){
    await j.walk(77.95,.20);
    await j.stand(arena,11);
    await targetedJump(page,j,arena,81.35,9);
  }
  await j.walk(104.5,.22);
  await j.stand(arena,11);
  for(const f of closed?[8,5]:[8,5,2])await straightUp(j,arena,f);
  return j.stand(arena,closed?5:2);
}
export async function returnGlow(j:WellNative){
  await j.stand(arena,2);
  await j.through([J],glow,110);
  await j.drive([],40);
  return j.stand(glow,47);
}

/** Use ordinary lateral movement while holding no persistent ability. */
export async function marchWithWispGuard(page:Page,j:WellNative,x:number,look?:()=>Promise<unknown>){
  const dir=(await j.state()).x<x?R:L;
  const advance=async(limit:number)=>page.evaluate(({x,limit,right,tile})=>{
    const g=(window as unknown as W).__game;
    const p=g.scene as Play;
    const reached=()=>right?p.player.cx/tile>=x:p.player.cx/tile<=x;
    for(let i=0;i<limit&&!reached();i++)g.update();
    return reached();
  },{x,limit,right:dir===R,tile:TILE});
  await page.keyboard.down(dir);
  try{
    for(let i=0;i<50;i++){
      const s=await j.state();
      expect(s).toMatchObject({room:glow,deaths:0});
      if(dir===R?s.x>=x:s.x<=x)break;
      await page.keyboard.down('KeyX');
      let arrived:boolean;
      try{arrived=await advance(1);}
      finally{await page.keyboard.up('KeyX');}
      if(arrived)break;
      if(look){
        arrived=await advance(7);
        await look();
        if(arrived||await advance(8))break;
      }else if(await advance(15))break;
    }
  }finally{
    await page.keyboard.up(dir);
  }
  await j.drive([],9);
  const result=await j.stand(glow,11);
  expect(dir===R?result.x>=x:result.x<=x,JSON.stringify(result)).toBe(true);
  return result;
}

async function targetedJump(page:Page,j:WellNative,room:string,x:number,floor:number){
  await page.keyboard.down(J);
  try{
    for(let f=0;f<45;){
      const before=await j.state(),dx=x-before.x;
      if(f>=24&&before.grounded&&before.bottom===floor&&Math.abs(dx)<.45)break;
      const n=Math.abs(dx)>.75?3:1;
      await j.drive(Math.abs(dx)>.18?[dx>0?R:L]:[],n);
      f+=n;
    }
  }finally{await page.keyboard.up(J);}
  await j.drive([],10);
  return j.stand(room,floor);
}

export async function takeSidePocket(j:WellNative){
  const s=await j.stand(glow,11);
  expect(s.x,JSON.stringify(s)).toBeGreaterThan(100.5);
  expect(s.x,JSON.stringify(s)).toBeLessThan(102);
  await stepDown(j,glow,14);
  await stepDown(j,glow,17);
  await j.walk(111.5,.22);
  await j.stand(glow,20);
  for(const f of [23,26])await stepDown(j,glow,f);
  await j.walk(114.5,.22);
  return j.stand(glow,26);
}

export async function leaveSidePocket(page:Page,j:WellNative){
  for(const [x,f] of [[111.3,23],[110.5,20],[107.9,17]] as const)await targetedJump(page,j,glow,x,f);
  await j.walk(101.1,.21);
  for(const f of [14,11])await straightUp(j,glow,f);
  return j.stand(glow,11);
}
