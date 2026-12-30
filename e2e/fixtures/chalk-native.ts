/** 111: shared browser probe, not a shortcut into either room. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import {FANN_TRAIL as F} from '../../src/world/fann-trail';
import {type WellNative,L,R} from './well-native';
import {stepDown,straightUp} from './measure-native';
import {bats,batsBoot,entry,joinBats,toEntryDeck,toRefuge} from './bats-native';

export const marks='k_trail_marks',fault='k_trail_fault',ropeRoom='k_trail_rope';
export const light='KeyV',attack='KeyX';
export const chalkFlags=[F.quest,F.chalk,F.rim,F.aligned,F.rope,'talk:q_fann_trail_start','talk:q_fann_trail_done','qi:let_spelunker'];
type W=Window&{__game:Game;__dripSaveWrites:number};
type Rect=readonly [number,number,number,number];

export async function chalkBoot(page:Page,fixture:Partial<SaveData>={},lang:Lang='ru',star=false){
  if(star)await page.addInitScript(()=>{
    localStorage.setItem('expedition4:pamir_shadow_ach',JSON.stringify(['allstars']));
    localStorage.setItem('expedition4:pamir_shadow_skin','star');
  });
  return batsBoot(page,entry,{routeGuidance:'explore',abilities:['light'],...fixture},lang);
}
export function chalkProbe(page:Page,rects:readonly Rect[]=[]){
  return page.evaluate(({tile,stone,flags,rooms,rects})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,hero=p.player;
    const a=p.ents.find(e=>!e.dead&&'part' in e&&e.part==='chalk') as unknown as
      {x:number;y:number;cx:number;cy:number;warm:number;seesChalk?:(scene:Play)=>boolean}|undefined;
    const crystals=p.ents.flatMap(e=>!e.dead&&'glow' in e&&'reflector' in e?
      [{x:e.cx/tile,y:e.cy/tile,glow:Number(e.glow)}]:[]);
    const row=a?Math.floor(a.y/tile):null;
    const rayBlocked=a?Array.from({length:96},(_,i)=>{
      const t=(i+1)/96,x=hero.cx+(a.x+8-hero.cx)*t,y=hero.cy+(a.y-3-hero.cy)*t;
      return p.map.solidRect(x,y,1,1);
    }).some(Boolean):null;
    return {
      room:p.def.id,foot:hero.bottom/tile,x:hero.cx/tile,y:hero.cy/tile,grounded:hero.onGround,wet:hero.inWater,
      hp:p.hp,deaths:p.save.deaths,skills:[...p.save.abilities],fuel:p.light,lit:p.lighting,star:p.perk('starjump'),
      lang:p.game.settings.lang,modal:!!p.modal,locked:!!p.cam.lock,coins:p.save.coins,
      flags:Object.fromEntries(flags.map(k=>[k,Number(p.save.flags[k]??0)])),writes:w.__dripSaveWrites,
      visited:rooms.filter(k=>p.save.visited.includes(k)),collected:[...p.save.collected],
      mark:a?{x:a.x/tile,y:row,warm:a.warm,sameFace:a.seesChalk?.(p)??null,rayBlocked}:null,crystals,
      gates:p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>({x:s.x/tile,y:s.y/tile,w:s.w/tile,h:s.h/tile})),
      stone:rects.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>
        p.map.get(x+i%a,y+Math.floor(i/a))).every(k=>k===stone)),
      toast:p.toast?.raw??p.toast?.text??null,
    };
  },{tile:TILE,stone:T.SOLID,flags:chalkFlags,rooms:[marks,fault,ropeRoom],rects});
}
export const markGrounded={room:marks,foot:27,wet:false,hp:5,deaths:0,grounded:true} as const;
// Both original mason shoulders stay solid beside the newly authored gated bore.
export const futureRects=[[9,33,4,1],[17,33,4,1]] as const;

export async function reachVadim(j:WellNative){
  await joinBats(j);
  await toEntryDeck(j);
  await toRefuge(j);
  return j.stand(bats,28);
}
export async function crossToMarks(j:WellNative){
  await j.stand(bats,28);
  await j.through([L],marks,320);
  await j.drive([],35);
  return j.stand(marks,11);
}
export async function backToBats(j:WellNative){
  await j.stand(marks,11);
  await j.through([R],bats,100);
  await j.drive([],36);
  return j.stand(bats,28);
}
export async function markStance(j:WellNative){
  await j.walk(12.3,.18);
  return j.stand(marks,27);
}
export async function dryCharge(page:Page,j:WellNative,frames:number,warm:number){
  await j.drive([light],frames);
  const s=await chalkProbe(page);
  expect(s,JSON.stringify(s)).toMatchObject({...markGrounded,lit:true,mark:{x:11,y:26,warm}});
  return s;
}


export async function reachMarksLadder(j:WellNative){
  if((await j.state()).x>66){
    await j.walk(67,.22);
    await j.stand(marks,11);
    await j.hop(L,9,18,27);
    await j.stand(marks,9);
  }
  await j.walk(22.45,.21);
  return j.stand(marks,11);
}

/** Native dry ladder; x22.45 threads all actual staggered ledgers. */
export async function descendToMark(j:WellNative,until=27){
  await reachMarksLadder(j);
  await j.stand(marks,11);
  for(const f of [14,17,20,23,26,27].filter(f=>f<=until))await stepDown(j,marks,f);
  return j.stand(marks,until);
}
export async function riseFromMark(j:WellNative){
  await j.walk(22.45,.22);
  await j.stand(marks,27);
  for(const f of [26,23,20,17,14,11])await straightUp(j,marks,f);
  await j.walk(57.3,.23);
  await j.stand(marks,11);
  await j.hop(R,9,18,27);
  await j.stand(marks,9);
  await j.walk(85.5,.22);
  return j.stand(marks,11);
}
