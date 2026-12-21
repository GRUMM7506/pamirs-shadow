/** 112 probes only observe; all progression is driven through live game inputs. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import {FANN_RIM_DRY_DX,FANN_RIM_DRY_W,FANN_TRAIL as F} from '../../src/world/fann-trail';
import {D,J,L,R,U,type WellNative} from './well-native';
import {stepDown,straightUp} from './measure-native';
import {chalkBoot,crossToMarks,descendToMark,dryCharge,marks,markStance,reachMarksLadder,reachVadim} from './chalk-native';

export const fault='k_trail_fault',mirror='k_trail_mirror',sogd='r_sogd_gate_inside',ropeRoom='k_trail_rope';
export const light='KeyV',attack='KeyX';
const flagKeys=[F.quest,F.chalk,F.rim,F.aligned,F.rope,'sogd_public:open','qi:let_spelunker','talk:q_fann_trail_done'];
type Rect=readonly [number,number,number,number];
type W=Window&{__game:Game;__dripSaveWrites:number};

export async function faultBoot(page:Page,fixture:Partial<SaveData>={},lang:Lang='ru',star=false){
  return chalkBoot(page,{abilities:['light'],...fixture,flags:{[F.quest]:1,...fixture.flags}},lang,star);
}
export async function observeFault(page:Page,rects:readonly Rect[]=[]){
  return page.evaluate(({tile,solid,water,flags,dx,w,rects,rooms})=>{
    const windowState=window as unknown as W,p=windowState.__game.scene as Play,hero=p.player;
    const rim=p.ents.find(e=>!e.dead&&'part' in e&&e.part==='rim') as unknown as {
      x:number;y:number;warm:number;surveyed:boolean;onDryRim?:(scene:Play)=>boolean;
    }|undefined;
    const tiles=rim?[rim.x/tile+dx,rim.y/tile+1,w]:null;
    const drySupport=tiles?Array.from({length:tiles[2]},(_,i)=>p.map.get(tiles[0]+i,tiles[1])===solid):null;
    const under=p.map.at(hero.cx,hero.y+4);
    return {
      room:p.def.id,x:hero.cx/tile,y:hero.cy/tile,foot:hero.bottom/tile,grounded:hero.onGround,
      wet:hero.inWater,swimming:hero.swimming,air:hero.air,headWet:under===water,hp:p.hp,deaths:p.save.deaths,
      body:[hero.body.x/tile,(hero.body.x+hero.body.w)/tile],
      charge:p.light,lit:p.lighting,star:p.perk('starjump'),lang:p.game.settings.lang,mode:hero.state,
      flags:Object.fromEntries(flags.map(k=>[k,Number(p.save.flags[k]??0)])),writes:windowState.__dripSaveWrites,
      visited:rooms.filter(k=>p.save.visited.includes(k)),coins:p.save.coins,collected:[...p.save.collected],
      rim:rim?{x:rim.x/tile,y:rim.y/tile,warm:rim.warm,surveyed:rim.surveyed,validFooting:rim.onDryRim?.(p)??null,
        left:tiles![0],floor:tiles![1],width:tiles![2],drySupport}:null,
      rocks:rects.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(v=>v===solid)),
      gates:p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>({x:s.x/tile,y:s.y/tile,w:s.w/tile,h:s.h/tile})),
      modal:!!p.modal,locked:!!p.cam.lock,toast:p.toast?.raw??p.toast?.text??null,
    };
  },{tile:TILE,solid:T.SOLID,water:T.WATER,flags:flagKeys,dx:FANN_RIM_DRY_DX,w:FANN_RIM_DRY_W,
    rects,rooms:[marks,fault,mirror,sogd,ropeRoom]});
}

/** Legal old entry, then previously verified Cave→Bats→Marks (normal Continue). */
export async function reachMarks(j:WellNative){
  await reachVadim(j);
  return crossToMarks(j);
}
export async function fromDryChalkToMarksLadder(j:WellNative){
  await j.walk(22.45,.22);
  await j.stand(marks,27);
  for(const f of [26,23,20,17,14,11])await straightUp(j,marks,f);
  return j.stand(marks,11);
}
export async function earnChalk(page:Page,j:WellNative){
  await descendToMark(j);
  await markStance(j);
  await dryCharge(page,j,20,20);
  expect(await j.save()).toMatchObject({flags:{[F.chalk]:1,[F.quest]:1}});
  await j.drive([],37); // actual gate opens over several simulation frames
  await fromDryChalkToMarksLadder(j);
  return j.stand(marks,11);
}
export async function crossFault(j:WellNative){
  await reachMarksLadder(j);
  await j.through([L],fault,250);
  await j.drive([],35);
  return j.stand(fault,28);
}
export async function returnMarks(j:WellNative){
  await j.stand(fault,28);
  await j.through([R],marks,125);
  await j.drive([],35);
  return j.stand(marks,11);
}


export async function westFaultRidge(j:WellNative){
  if((await j.state()).x>77.5){
    await j.walk(77.6,.2);
    await j.stand(fault,28);
    await j.hop(L,9,14,26);
    await j.stand(fault,26);
  }
}
export async function eastFaultRidge(j:WellNative){
  if((await j.state()).x<72){
    await j.walk(71.3,.2);
    await j.stand(fault,28);
    await j.hop(R,9,15,26);
    await j.stand(fault,26);
  }
  await j.walk(85,.22);
  return j.stand(fault,28);
}
export async function ascendFaultBench(j:WellNative){
  await westFaultRidge(j);
  await j.walk(50.2,.22);
  await j.stand(fault,28);
  for(const floor of [25,22,19,16])await straightUp(j,fault,floor);
  return j.stand(fault,16);
}
export async function dropFaultBench(j:WellNative){
  await j.walk(50.2,.22);
  await j.stand(fault,16);
  for(const floor of [19,22,25,28])await stepDown(j,fault,floor);
  return j.stand(fault,28);
}
export async function descendFaultBench(j:WellNative){
  await dropFaultBench(j);
  return eastFaultRidge(j);
}
export async function surveyStance(j:WellNative){
  await j.walk(34.5,.19);
  return j.stand(fault,16);
}
export const surveyGround={room:fault,foot:16,grounded:true,wet:false,hp:5,deaths:0} as const;

// The e654 roof and sump bed remain stone; the lower, separate dry atlas
// face at y50 is now a real rim gate and validated in the new Mirror scenario.
export const faultFuture=[[43,0,4,1],[43,45,4,1]] as const;


export async function westPoolBank(j:WellNative){
  await j.walk(36.55,.21);
  await j.stand(fault,28);
  for(const f of [31,34,37,38])await stepDown(j,fault,f);
  return j.stand(fault,38);
}
export async function westPoolReturn(j:WellNative){
  await j.walk(36.55,.22);
  for(const f of [37,34,31,28])await straightUp(j,fault,f);
  return j.stand(fault,28);
}

export async function crossFaultSump(page:Page,j:WellNative,way:'east'|'west',inspectBottom=false,evidence?:TestInfo){
  const d=way==='east'?R:L;
  const entry=way==='east'?41.9:50.35;
  const shallow=way==='east'?52.85:39.1;
  const bank=way==='east'?56:36.55;
  await j.axes('Walk off the supported bank into the native quiet sump',fault,[[d,'x',way==='east'?'more':'less',entry,100]]);
  await j.axes('Real swimmer submerges below the surface',fault,[[D,'y','more',42,170]]);
  expect(await observeFault(page)).toMatchObject({room:fault,wet:true,headWet:true,hp:5,deaths:0,rim:{validFooting:false}});
  if(evidence)await j.capture(evidence,'fault-real-swimmer-submerged-'+way);
  if(inspectBottom){
    await j.axes('Approach the deep mirrored face in real water',fault,[[[d,D],'x',way==='east'?'more':'less',45.1,165]]);
    await j.drive([D],48);
    const solidBottom=await observeFault(page,faultFuture);
    expect(solidBottom,JSON.stringify(solidBottom)).toMatchObject({room:fault,foot:45,wet:true,headWet:true,rocks:[true,true],
      visited:[marks,fault],hp:5,deaths:0,rim:{validFooting:false}});
  }
  await j.axes('Swim immediately below the receiving dry bank',fault,[[[d,D],'x',way==='east'?'more':'less',shallow,185]]);
  await page.keyboard.down(U);
  let surfaced;
  try {
    surfaced=await page.evaluate(({water})=>{
      const g=(window as unknown as W).__game,p=g.scene as Play;
      const head=()=>p.map.at(p.player.cx,p.player.body.y+4)!==water;
      let minimumAir=p.player.air;
      for(let i=0;i<170&&!head();i++){g.update();minimumAir=Math.min(minimumAir,p.player.air);}
      return {room:p.def.id,air:p.player.air,minimumAir,headAir:head(),hp:p.hp,deaths:p.save.deaths};
    },{water:T.WATER});
  } finally {
    await page.keyboard.up(U);
  }
  expect(surfaced,JSON.stringify(surfaced)).toMatchObject({room:fault,headAir:true,hp:5,deaths:0});
  console.log('Fault real sump ascent:',way,'deep inspection:',inspectBottom,'oxygen minimum:',surfaced.minimumAir);
  expect(surfaced.minimumAir).toBeGreaterThan(inspectBottom?275:350);
  await j.drive([d,J],17);
  await j.drive([],26);
  await j.walk(bank,.22);
  const firstBank=await j.state();
  if(evidence)await j.capture(evidence,'fault-real-first-dry-bank-'+way+'-floor-'+firstBank.bottom);
  if(firstBank.bottom===37)await stepDown(j,fault,38);
  return j.stand(fault,38);
}

/** Leave the survey side without putting standing weight on either notch. */
export async function clearBothRimTiles(j:WellNative){
  await j.walk(37.55,.19);
  await j.stand(fault,16);
  await j.drive([R,J],26);
  await j.drive([],24);
  return j.stand(fault,16);
}
