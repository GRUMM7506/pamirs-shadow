/** Card 166: native entry-point and observable body/slot state. Positive crossings use input only. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {T} from '../../src/engine/tilemap';
import {ASHT_WATER as water} from '../../src/world/asht-water';
import {routeProof as oldFannRoute} from './rigger-native';
import {wellBoot} from './well-native';
import type {LineJourney} from './line-native';

export const WOOL='a_wool',ROCK='l_rock',SALT='a_salt',FOLD='a_fold',SPUR='l_spur',GAUGE='l_weight';
export const WEST='design:west',WATER=water.flowing;
export const PATHS={
  rock:[119,6,1,5],woolWest:[0,6,1,5],saltRoof:[73,0,4,1],woolSalt:[73,16,4,1],
  foldLip:[13,16,4,1],woolFold:[73,0,4,1],
} as const;
export const FANN_KIT=['swim','double'] satisfies SaveData['abilities'];
export const HISTORY=['l_cave','r_sogd_names','k_lift','k_scale',GAUGE,ROCK,'a_camp',SALT,WOOL];
export const dry={grounded:true,wet:false,air:600,hp:5,deaths:0,clip:false};
export type Rect=readonly [x:number,y:number,w:number,h:number];
type W=Window&{__game:Game;__lineSlotWrites:number};

export async function woolBoot(page:Page,room=WOOL,options:Partial<SaveData>={},lang:Lang='en'):Promise<LineJourney>{
  await page.addInitScript(()=>{
    (window as unknown as W).__lineSlotWrites=0;
    const real=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='expedition4:pamir_shadow_slot_0')(window as unknown as W).__lineSlotWrites++;
      return real.call(this,key,value);
    };
  });
  const j=await wellBoot(page,{room,saveId:room,visited:HISTORY,abilities:[],bosses:['nahang','bronze','dark'],
    coins:73,heartShards:0,collected:['coins:k_root:31,14'],routeGuidance:'explore',...options,
    flags:{...oldFannRoute,[WEST]:0,[WATER]:0,...options.flags}},lang,false,{flashes:false,shake:false,music:0,sfx:0});
  return {...j,page};
}

export function woolRead(page:Page,rects:readonly Rect[]=[],draw=false){
  return page.evaluate(({rects,draw})=>{
    const w=window as unknown as W,g=w.__game,p=g.scene as Play,q=p.player;
    if(draw)g.render(1);
    const live=p.ents.filter(e=>!e.dead);
    const next=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
    const gates=live.flatMap(e=>'flag'in e&&'solid'in e&&e.solid&&typeof e.solid==='object'&&
      'active'in e.solid&&'w'in e.solid&&'h'in e.solid?
      [{x:e.x/16,y:e.y/16,w:Number(e.solid.w)/16,h:Number(e.solid.h)/16,flag:e.flag,closed:e.solid.active}]:[]);
    return {room:p.def.id,x:q.cx/16,y:q.cy/16,feet:q.bottom/16,grounded:q.onGround,wet:q.inWater,air:q.air,
      clip:p.map.solidRect(q.x,q.y,q.body.w,q.body.h),hp:p.hp,deaths:p.save.deaths,speed:q.body.vx,vertical:q.body.vy,
      secret:p.def.secret===true,preview:next,lang:g.settings.lang,shadows:g.settings.flashes,
      abilities:[...p.save.abilities],coins:p.save.coins,shards:p.save.heartShards,collected:[...p.save.collected],
      flags:{...p.save.flags},visits:[...p.save.visited],bosses:[...p.save.bosses],locked:p.lockedDoors,
      intro:p.bossIntro?.sub??null,slotRoom:p.save.room,saveId:p.save.saveId,writes:w.__lineSlotWrites,
      modal:!!p.modal,toast:p.toast?.raw??p.toast?.text??null,gates,
      tiles:rects.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a)))),
    };
  },{rects,draw});
}
export async function woolAt(j:LineJourney,id:string,floor:number){
  const s=await woolRead(j.page);expect(s,JSON.stringify(s)).toMatchObject({room:id,feet:floor,...dry});
  return s;
}
export const bodySnapshot=(s:Awaited<ReturnType<typeof woolRead>>)=>({
  flags:s.flags,bosses:s.bosses,coins:s.coins,collected:s.collected,shards:s.shards,abilities:s.abilities,
});
export function doorAt(rect:Rect,closed:boolean){
  const [x,y,w,h]=rect;
  return expect.objectContaining({x,y,w,h,closed});
}
export const rawDoor=(rect:Rect)=>Array(rect[2]*rect[3]).fill(T.EMPTY);

export const ENTERED_FOLD='wool_fold_entered';
export const CLOTH_SALT_LADDER=[3,6,9,12,15,18,21,24,27] as const;
export const CANOPY='a_wool_canopy';

export function wovenState(page:Page){
  return page.evaluate(flag=>{
    const p=(window as unknown as W).__game.scene as Play;
    const yard=p.ents.find(e=>'picked'in e&&'strongGust'in e) as
      {picked:number;strongGust:boolean;t:number}|undefined;
    if(!yard)throw Error('No genuine WoolYard in '+p.def.id);
    return {picked:yard.picked,gust:yard.strongGust,cycle:yard.t%144,done:p.save.flags[flag]??0,
      toast:p.toast?.raw??p.toast?.text??null};
  },CANOPY);
}
export async function waitYarnCycle(j:LineJourney,gust:boolean){
  for(let i=0;i<158;i+=4){
    const s=await wovenState(j.page);
    if(s.gust===gust&&(gust?s.cycle<46:s.cycle<132))return s;
    await j.drive([],4);
  }
  throw Error('The real yarn gust cycle did not reach '+gust+': '+JSON.stringify(await wovenState(j.page)));
}
