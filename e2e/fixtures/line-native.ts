/** Card 162: native physical inputs, with manual poses only in isolated closed-face negatives. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import {hopToward} from "./road-native";
import {D,J,L,R,wellBoot,type WellNative} from './well-native';

export const LINE='r_line',YARD='r_threshold_yard',RAIL='r_sogd_rail',STAIRS='l_home_stairs',
  VAULT='r_vault',DAY='r_sogd_daylight';
export const WITNESS='r_threshold_witnessed',SHUTTERS='r_sogd_shutters',RAIL_LIT='r_sogd_rail',
  BRONZE='boss:bronze',KITCHEN='l_home_kitchen_seen',RAISED='l_home_raft_raised',RUBBING='l_home_rubbing';
export const YARD_COIN='coins:r_threshold_yard:under-ledger',YARD_SECRET='secret:r_threshold_yard:under-ledger';
export const TRUE=true as unknown as number;
export const dryLine={grounded:true,wet:false,air:600,hp:5,deaths:0,clip:false};

type W=Window&{__game:Game;__lineSlotWrites:number};
type Rect=readonly [x:number,y:number,w:number,h:number];
export type LineJourney=WellNative&{page:Page};

export async function lineBoot(page:Page,room:string,extra:Partial<SaveData>={}):Promise<LineJourney>{
  await page.addInitScript(()=>{
    (window as unknown as W).__lineSlotWrites=0;
    const native=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='expedition4:pamir_shadow_slot_0')(window as unknown as W).__lineSlotWrites++;
      return native.call(this,key,value);
    };
  });
  const runner=await wellBoot(page,{
    room,saveId:room,visited:['l_cave',room],abilities:[],bosses:[],coins:63,
    lightMax:3,routeGuidance:'explore',...extra,
  },'en',false,{flashes:false,sfx:0,music:0});
  return {...runner,page};
}
export function lineRead(page:Page,rects:readonly Rect[]=[],draw=false){
  return page.evaluate(({rects,draw})=>{
    const w=window as unknown as W,g=w.__game,p=g.scene as Play,h=p.player;
    if(draw)g.render(1);
    const adjacent=p as unknown as {
      adjacent?:{current?:{room:{id:string}}};
      lookahead?:{current?:{room:{id:string}}};
    };
    const gates=p.ents.flatMap(e=>'flag'in e&&typeof e.flag==='string'&&'solid'in e&&e.solid&&typeof e.solid==='object'&&
      'active'in e.solid&&'w'in e.solid&&'h'in e.solid?
      [{x:e.x/16,y:e.y/16,w:Number(e.solid.w)/16,h:Number(e.solid.h)/16,flag:e.flag,closed:e.solid.active}]:[]);
    return {room:p.def.id,shape:p.def.footprint?.join('/'),x:h.cx/16,feet:h.bottom/16,y:h.cy/16,
      clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),hp:p.hp,deaths:p.save.deaths,grounded:h.onGround,
      wet:h.inWater,air:h.air,state:h.state,visits:[...p.save.visited],flags:{...p.save.flags},
      coins:p.save.coins,abilities:[...p.save.abilities],bosses:[...p.save.bosses],
      collected:[...p.save.collected],frescoes:[...p.save.frescoes],heartShards:p.save.heartShards,writes:w.__lineSlotWrites,
      lighting:p.lighting,light:p.light,preview:adjacent.adjacent?.current?.room.id??null,
      lookahead:adjacent.lookahead?.current?.room.id??null,gates,toast:p.toast?.raw??p.toast?.text??null,
      tiles:rects.map(([x,y,width,height])=>Array.from({length:width*height},(_,i)=>p.map.get(x+i%width,y+Math.floor(i/width)))),
      verticalSpeed:h.body.vy,
    };
  },{rects,draw});
}
export const lineInventory=(s:Awaited<ReturnType<typeof lineRead>>)=>({
  coins:s.coins,abilities:s.abilities,bosses:s.bosses,collected:s.collected,frescoes:s.frescoes,heartShards:s.heartShards,
});
export async function lineAt(j:LineJourney,room:string,feet:number){
  const s=await lineRead(j.page);expect(s,JSON.stringify(s)).toMatchObject({room,feet,...dryLine});
  return s;
}
/** Advance simulation with real held native keys and stop only at a physical state. */
export async function untilPhysical(j:LineJourney,keys:string[],room:string,feet:number,x?:number,frames=180){
  for(const k of keys)await j.page.keyboard.down(k);
  let reached;
  try {
    reached=await j.page.evaluate(({room,feet,x,frames})=>{
      const g=(window as unknown as W).__game;let previous=null;
      for(let i=0;i<=frames;i++){
        const p=g.scene as Play,q=p.player;
        previous={room:p.def.id,feet:q.bottom/16,x:q.cx/16,ground:q.onGround,hp:p.hp,deaths:p.save.deaths};
        if(p.def.id===room&&q.onGround&&Math.abs(q.bottom/16-feet)<.04&&(x===undefined||Math.abs(q.cx/16-x)<.65))
          return {ok:true,previous};
        if(p.hp<=0||p.save.deaths)break;
        g.update();
      }
      return {ok:false,previous};
    },{room,feet,x,frames});
  }finally{for(const k of keys)await j.page.keyboard.up(k);}
  expect(reached,JSON.stringify(reached)).toMatchObject({ok:true});
  await j.drive([],3);
  return lineAt(j,room,feet);
}
export async function riseLine(j:LineJourney,room:string,floor:number){
  // The landing may be the original tread before Jump, so launch first.
  await j.drive([J],3);return untilPhysical(j,[J],room,floor,undefined,105);
}
export async function dropLine(j:LineJourney,room:string,floor:number){
  await j.drive([D,J],2);return untilPhysical(j,[],room,floor);
}
export const isStone=(tiles:number[])=>tiles.every(tile=>tile===T.SOLID);

export const TRACE='r_line_shadow_trace';
export const lineStation=95.5,lineReading=98.5;
export function lineStationRead(page:Page){
  return page.evaluate(key=>{
    const w=window as unknown as W,p=w.__game.scene as Play;
    const sight=p.ents.find(e=>'slit'in e&&'exposure'in e&&'traces'in e) as
      {slit:0|1|null;exposure:number;traces:number}|undefined;
    const modal=p.modal as null|{script?:{text:string}[]};
    return {room:p.def.id,trace:p.save.flags[key]??0,
      slit:sight?.slit??null,exposure:sight?.exposure??null,traces:sight?.traces??null,
      lighting:p.lighting,light:p.light,writes:w.__lineSlotWrites,modal:!!modal,
      words:modal?.script?.map(l=>l.text).join(' ')??null};
  },TRACE);
}

/** Old Rail spillway and new roof shaft deliberately use different columns. */
export async function railFromOldGallery(j:LineJourney){
  await j.walk(22.5,.23);await lineAt(j,RAIL,45);
  for(const f of [42,39,36,33,30,27,24,21,18,15,12,9])await riseLine(j,RAIL,f);
  await j.walk(14.5,.21);await lineAt(j,RAIL,9);
  for(const f of [6,3])await riseLine(j,RAIL,f);
}
export async function railToOldGallery(j:LineJourney){
  await j.walk(14.5,.21);
  for(const f of [6,9])await dropLine(j,RAIL,f);
  await j.walk(22.5,.23);await lineAt(j,RAIL,9);
  for(const f of [12,15,18,21,24,27,30,33,36,39,42,45])await dropLine(j,RAIL,f);
}
export async function enterLineFromRail(j:LineJourney){
  await j.through([J],LINE,110);
  return untilPhysical(j,[],LINE,31,undefined,125);
}
export async function lineToRail(j:LineJourney){
  await j.walk(14.5,.23);await lineAt(j,LINE,31);
  await j.drive([D,J],2);
  await j.through([],RAIL,95);
  return untilPhysical(j,[],RAIL,3,14.5);
}
export async function yardWestToLine(j:LineJourney){
  await j.through([L],LINE,100);return untilPhysical(j,[],LINE,28);
}
export async function lineEastToYard(j:LineJourney){
  await j.through([R],YARD,100);return untilPhysical(j,[],YARD,11);
}
export async function lineToStairs(j:LineJourney){
  await j.walk(89.1,.23);await lineAt(j,LINE,28);
  await hopToward(j.page,j,LINE,87.5,27);
  await j.walk(74.5,.22);await lineAt(j,LINE,27);
  for(const f of [24,21,18,15,12,9,6,3])await riseLine(j,LINE,f);
  await j.through([J],STAIRS,100);
  return untilPhysical(j,[],STAIRS,46,44.5);
}
export async function stairsToLine(j:LineJourney){
  await j.walk(44.5,.21);await lineAt(j,STAIRS,48);
  await j.drive([D,J],2);await j.through([],LINE,100);
  return untilPhysical(j,[],LINE,3,74.5);
}
export async function homeLandingToLineFloor(j:LineJourney){
  await j.walk(74.5,.21);
  for(const f of [6,9,12,15,18,21,24,27])await dropLine(j,LINE,f);
}

/** Old lawful Yard Continue starts on its east receiving floor, not beside Line. */
export async function yardOldEastToCenter(j:LineJourney){
  await lineAt(j,YARD,28);
  await j.walk(82.5,.25);await riseLine(j,YARD,25);
  await j.walk(78.65,.25);
  await j.hop(L,9,13,26);await lineAt(j,YARD,22);
  await j.walk(71.65,.25);await riseLine(j,YARD,19);
  await j.walk(67.5,.24);await riseLine(j,YARD,16);
  await j.walk(63.5,.24);
  await hopToward(j.page,j,YARD,60.5,14);
  await j.walk(16.4,.22);await lineAt(j,YARD,14);
}
export async function yardEastOntoLedgerBypass(j:LineJourney){
  await hopToward(j.page,j,YARD,15.5,11);
  return riseLine(j,YARD,8);
}
export async function yardBypassToWest(j:LineJourney){
  await j.walk(5.5,.22);await lineAt(j,YARD,8);
  await j.walk(2.5,.22);return untilPhysical(j,[],YARD,11);
}
export async function yardWestOntoLedgerBypass(j:LineJourney){
  await j.walk(5.5,.22);await lineAt(j,YARD,11);
  return riseLine(j,YARD,8);
}
/** Exercise the native concealed entity renderer on a detached canvas. */
export function yardLedgerVision(page:Page){
  return page.evaluate(key=>{
    const p=(window as unknown as W).__game.scene as Play;
    const reward=p.ents.find(e=>!e.dead&&'key'in e&&e.key===key) as
      (typeof p.ents[number]&{revealed?:(p:Play)=>boolean})|undefined;
    const ctx=new OffscreenCanvas(124,96).getContext('2d');
    if(!ctx)throw Error('No offscreen canvas context to verify the hidden ledger');
    let glow=0;
    reward?.lights(new Proxy(p,{get:(target,k)=>k==='lightLayer'?{add:()=>{glow++;}}:Reflect.get(target,k,target)}));
    reward?.render(ctx as unknown as CanvasRenderingContext2D,p,62,48);
    const senseGlints=p.parts.life.reduce((n,life,i)=>n+Number(life>0&&p.parts.colors[p.parts.col[i]!]=== '#7dffb0'),0);
    return {reward:reward?{hidden:!(reward.revealed?.(p)??true),glow,drawn:ctx.getImageData(0,0,124,96).data.some((n,i)=>i%4===3&&n>0)}:null,
      cover:p.fakeAlpha,senseGlints,sense:p.save.equipped.includes('sense'),lighting:p.lighting};
  },YARD_COIN);
}

export async function copperBasinToEastBank(j:LineJourney){
  await j.walk(30.3,.22);await lineAt(j,LINE,31);
  await hopToward(j.page,j,LINE,32,28);
  await j.walk(50.5,.22);await lineAt(j,LINE,28);
  await hopToward(j.page,j,LINE,54.2,26);
  await j.walk(74.5,.23);await untilPhysical(j,[],LINE,27);
  await j.walk(94.5,.23);await untilPhysical(j,[],LINE,28);
  await j.walk(123.4,.22);await lineAt(j,LINE,28);
  await hopToward(j.page,j,LINE,125.5,26);
  await j.walk(145.5,.24);await untilPhysical(j,[],LINE,28);
}
export async function eastBankToCopperBasin(j:LineJourney){
  await j.walk(131.2,.22);await lineAt(j,LINE,28);
  await hopToward(j.page,j,LINE,129.2,26);
  await lineStationToCopperBasin(j);
}
export async function lineStationToCopperBasin(j:LineJourney){
  await j.walk(95.5,.23);await untilPhysical(j,[],LINE,28);
  await j.walk(89.1,.22);await lineAt(j,LINE,28);
  await hopToward(j.page,j,LINE,87.5,27);
  await j.walk(70.4,.22);await lineAt(j,LINE,27);
  await hopToward(j.page,j,LINE,68.5,26);
  await j.walk(30.5,.23);await untilPhysical(j,[],LINE,31);
}
/** Breathe down from a real underwater shelf; never write player air or position. */
export async function awaitLowAirFromNaturalSwimming(j:LineJourney){
  await j.page.keyboard.down(D);
  const result=await j.page.evaluate(()=>{
    const g=(window as unknown as W).__game;
    const read=()=>{
      const p=g.scene as Play,q=p.player;
      return {wet:q.inWater,air:q.air,hp:p.hp,x:q.cx/16,feet:q.bottom/16,room:p.def.id};
    };
    const first=read();
    let last=first;
    for(let n=0;n<630&&last.wet&&last.hp===first.hp&&last.air>45;n++){
      g.update();last=read();
    }
    return {first,last};
  }).finally(()=>j.page.keyboard.up(D));
  expect(result.first).toMatchObject({room:STAIRS,hp:5,wet:true});
  expect(result.last).toMatchObject({room:STAIRS,hp:5,wet:true});
  expect(result.first.air).toBeGreaterThan(300);
  expect(result.last.air).toBeGreaterThan(0);
  expect(result.last.air).toBeLessThanOrEqual(45);
  return result.last;
}
