/** Stage 106 actual Expedition input, ordinary checkpoint and causal discovery. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {T} from '../../src/engine/tilemap';
import {core,D,J,L,R,U,wellBoot,type WellNative} from './well-native';
import {market,straightUp} from './measure-native';

export const hall='r_hall1',frescoRoom='r_frescoes',palm='r_palm';
export const leftPainting='ruins_hall_a',rightPainting='ruins_hall_b';
export const hallCache='secret:r_hall1:behind-pilaster',hallPurse='coins:r_hall1:behind-pilaster';
export const witness='r_threshold_witnessed',raised='r_threshold_lifted',shutters='r_sogd_shutters';
const tracked=[witness,raised,shutters,'boss:nahang','r_sogd_rail','temple:open','q:market_measure'];
const saveKey='expedition4:pamir_shadow_slot_0';
type W=Window&{__game:Game;__frescoSaves:number};

export async function frescoBoot(page:Page,room=hall,options:Partial<SaveData>={},lang:Lang='ru'){
  await page.addInitScript((key)=>{
    const w=window as unknown as W;
    w.__frescoSaves=0;
    const put=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,value){
      put.call(this,k,value);
      if(this===localStorage&&k===key)w.__frescoSaves++;
    };
  },saveKey);
  return wellBoot(page,{room,saveId:room,abilities:[...core],...options,flags:{[witness]:1,[raised]:1,...options.flags}},lang);
}

export function readFresco(page:Page){
  return page.evaluate(({tracked,left,right,solid,empty,palm,hallCache,purse})=>{
    const w=window as unknown as W;
    const p=w.__game.scene as Play;
    const f=p.modal as unknown as {id?:string;f?:{title:string;text:string};fresh?:boolean}|null;
    const authored=p.ents.filter(e=>'id' in e&&(e.id===left||e.id===right));
    const mobs=p.ents.filter(e=>e.enemy&&'mobLook' in e&&e.mobLook==='guardian').map(e=>e as unknown as
      {cx:number;cy:number;facing:number;state:number;windup:number;stateT:number;dead:boolean});
    const adjacent=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    return {
      room:p.def.id,saveId:p.save.saveId,lang:p.game.settings.lang,x:p.player.cx/16,y:p.player.bottom/16,
      hp:p.hp,deaths:p.save.deaths,wet:p.player.inWater,grounded:p.player.onGround,air:p.player.air,
      flags:Object.fromEntries(tracked.map(k=>[k,Number(p.save.flags[k]??0)])),coins:p.save.coins,
      known:[...p.save.frescoes],paintings:authored.map(e=>[String((e as unknown as {id:string}).id),e.cx/16,e.cy/16]),
      guardian:mobs.map(e=>({x:e.cx/16,y:e.cy/16,tell:e.windup,alive:!e.dead,state:e.state,
        facing:e.facing,stateT:e.stateT})),
      light:p.light,lighting:p.lighting,learnedLight:p.save.abilities.includes('light'),
      modal:!!p.modal,painting:f?.id??null,title:f?.f?.title??null,copy:f?.f?.text??null,fresh:f?.fresh??null,
      futureRock:Array.from({length:4},(_,i)=>p.map.get(73+i,0)).every(t=>t===solid),
      palmRoofOpen:Array.from({length:4},(_,i)=>p.map.get(73+i,0)).every(t=>t===empty),
      palmRoofClosed:p.map.solids.find(s=>!s.oneWay&&s.x===73*16&&s.y===0&&s.w===4*16&&s.h===16)?.active??null,
      futureVisited:p.save.visited.includes(palm),preview:adjacent?.current?.room.id??null,
      cache:[hallCache,purse].filter(k=>p.save.collected.includes(k)),writes:w.__frescoSaves,
    };
  },{tracked,left:leftPainting,right:rightPainting,solid:T.SOLID,empty:T.EMPTY,palm,hallCache,purse:hallPurse});
}

export async function throughMarketEast(j:WellNative){
  await j.walk(147.15,.25);
  await j.stand(market,28);
  await j.through([R],frescoRoom,100);
  await j.drive([],53);
  return j.stand(frescoRoom,11);
}
export async function marketBack(j:WellNative){
  await j.stand(frescoRoom,11);
  await j.through([L],market,230);
  await j.drive([],48);
  return j.stand(market,28);
}

export async function hallMouth(j:WellNative){
  await j.walk(22.2,.18);
  await j.stand(hall,11);
  for(const f of [17,20,23,26])await dropFresco(j,hall,f);
  for(const [x,f] of [[18.1,29],[14.15,32],[11.2,35],[8.55,38],[8.55,41],[13.9,43],[14.65,46],[14.65,49]] as const){
    await j.walk(x,.17);
    await dropFresco(j,hall,f);
  }
  return j.stand(hall,49);
}
export async function enterFromHall(j:WellNative){
  await hallMouth(j);
  await j.drive([],2);
  await j.through([D],frescoRoom,120);
  await j.drive([],55);
  return j.stand(frescoRoom,2);
}
export async function descendGallery(j:WellNative){
  await j.walk(14.65,.2);
  for(const f of [5,8,11])await dropFresco(j,frescoRoom,f);
}
export async function upToHall(j:WellNative){
  await j.walk(14.65,.19);
  await j.stand(frescoRoom,11);
  for(const f of [8,5,2])await straightUp(j,frescoRoom,f);
  await j.through([J],hall,100);
  await j.drive([],49);
  await j.stand(hall,49);
  await straightUp(j,hall,46);
  await j.walk(14.4,.18);
  for(const f of [43,41])await straightUp(j,hall,f);
  return j.stand(hall,41);
}
export async function comparePainting(j:WellNative,page:Page,info:TestInfo,id:string,title:string,fresh:boolean,label:string){
  const before=await readFresco(page);
  expect(before).toMatchObject({room:frescoRoom,wet:false,grounded:true,hp:5,deaths:0,modal:false});
  if(fresh)await j.capture(info,label+'-physical-anchor');
  await j.drive([U],2);
  await j.drive([],33);
  const after=await readFresco(page);
  expect(after).toMatchObject({room:frescoRoom,painting:id,title,fresh,modal:true,hp:5,flags:before.flags});
  expect(after.known.filter(k=>k===id)).toHaveLength(1);
  expect(after.writes-before.writes).toBe(fresh?1:0);
  expect((await j.save()).frescoes.filter(k=>k===id)).toHaveLength(1);
  await j.capture(info,label);
  await j.drive(['Enter'],2);
  await j.drive([],11);
  expect((await readFresco(page)).modal).toBe(false);
}

export async function towardLowerPainting(j:WellNative){
  await j.walk(21.5,.23);
  await j.stand(frescoRoom,11);
  for(const f of [14,17,20,23])await dropFresco(j,frescoRoom,f);
  await j.walk(8.5,.23);
  return j.stand(frescoRoom,23);
}
export async function fromLowerPainting(j:WellNative){
  await j.walk(21.35,.22);
  for(const f of [20,17,14,11])await straightUp(j,frescoRoom,f);
}
async function dropFresco(j:WellNative,room:string,landing:number){
  const from=await j.state();
  await j.drive([],2);
  await j.axes('Fresco controlled shaft',room,[[D,'y','more',from.y+landing-from.bottom-.07,70,true]]);
  await j.drive([],8);
  return j.stand(room,landing);
}
export async function reachEastPainting(j:WellNative){
  await j.walk(31.4,.20);
  await j.drive([R,J],21);
  await j.drive([],20);
  await j.stand(frescoRoom,10);
  await j.walk(41.1,.19);
  await j.drive([R,J],32);
  await j.drive([],14);
  await j.stand(frescoRoom,10);
  await j.walk(60.4,.17);
  await j.drive([R],9);
  await j.stand(frescoRoom,12);
  await j.drive([R,J],19);
  await j.drive([],25);
  await j.stand(frescoRoom,11);
  await j.walk(76.5,.22);
  return j.stand(frescoRoom,11);
}
export async function eastPaintingReturn(j:WellNative){
  await j.walk(57.5,.19);
  await j.drive([L,J],18);
  await j.drive([],20);
  await j.stand(frescoRoom,10);
  await j.walk(46.8,.19);
  await j.drive([L,J],32);
  await j.drive([],14);
  await j.stand(frescoRoom,10);
  await j.walk(30.95,.20);
  await j.drive([L],9);
  await j.drive([L,J],19);
  await j.drive([],25);
  await j.stand(frescoRoom,11);
  await j.walk(21.5,.24);
  return j.stand(frescoRoom,11);
}

export async function drainCharog(j:WellNative,page:Page){
  const charged=await readFresco(page);
  expect(charged.learnedLight).toBe(true);
  expect(charged.light).toBeGreaterThan(0);
  await j.drive(['KeyV'],Math.ceil(charged.light/0.0025)+12);
  await j.drive([],10);
  expect(await readFresco(page)).toMatchObject({hp:5,light:0,lighting:false,learnedLight:true});
}

export async function guardAtGround(page:Page,j:WellNative,label:string,when:(mob:Awaited<ReturnType<typeof readFresco>>['guardian'][number])=>boolean){
  for(let i=0;i<170;i++){
    const s=await readFresco(page);
    expect(s,JSON.stringify(s)).toMatchObject({room:frescoRoom,hp:5,deaths:0});
    const mob=s.guardian[0];
    if(mob?.alive&&when(mob))return mob;
    await j.drive([],i===0?1:3);
  }
  throw Error(label+' did not see a live Guardian: '+JSON.stringify(await readFresco(page)));
}
