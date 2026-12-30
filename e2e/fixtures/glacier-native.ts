/** 121: inspect the native live room, without setting body, phase, gates or rewards after Continue. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {doubleOnly,overPracticeLedge,overUpperWolf,previousLedger,roadToIce,stageEstablishedTract,toUpperIceShelf} from './ice-native';
import {hopToward,ice,roadBoot} from './road-native';
import {stepDown,straightUp} from './measure-native';
import {D,J,L,R,type WellNative} from './well-native';

export const glacier='p_glacier',shrine='p_shrine',ledge='v_ledge',camp='p_camp';
export const heart='heart:p_glacier:36,8',watch='p_watch_route_ready';
export const ledgeCache='coins:v_ledge:drip-recess';
export const noOntoGlacier=[...previousLedger];
export const safeGlacier={room:glacier,grounded:true,wet:false,air:600,hp:5,deaths:0};
export const priorBosses=['serpent','dev','nahang','bronze'] satisfies SaveData['bosses'];
export const priorWatch={p_watch_route_clear:1,p_watch_route_call:1,[watch]:1};
export const oldParcel={coins:41,collected:[...noOntoGlacier]};

type W=Window&{__game:Game;__dripSaveWrites:number};
type Rect=readonly [number,number,number,number];
export function readGlacier(page:Page,rects:readonly Rect[]=[]){
  return page.evaluate(({rects,solid,itemKey})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,z=p.player;
    const camera=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    const heart=p.ents.find(e=>!e.dead&&'key'in e&&e.key===itemKey);
    const enemy=p.ents.filter(e=>!e.dead&&'mobLook' in e&&(e.mobLook==='eagle'||e.mobLook==='wolf'))
      .map(e=>e as unknown as {mobLook:string;cx:number;cy:number;state:number;stateT:number;windup:number;facing:number});
    return {room:p.def.id,checkpoint:p.save.saveId,x:z.cx/16,feet:z.bottom/16,grounded:z.onGround,
      hp:p.hp,max:p.save.maxHp,deaths:p.save.deaths,wet:z.inWater,air:z.air,vx:z.body.vx,vy:z.body.vy,
      abilities:[...p.save.abilities],bosses:[...p.save.bosses],flags:{...p.save.flags},collected:[...p.save.collected],
      visited:[...p.save.visited],coins:p.save.coins,shards:p.save.heartShards,writes:w.__dripSaveWrites,
      heart:heart?{x:heart.cx/16,y:heart.cy/16}:null,
      enemies:enemy.map(e=>({type:e.mobLook,x:e.cx/16,y:e.cy/16,state:e.state,t:e.stateT,tell:e.windup,facing:e.facing})),
      signs:p.ents.filter(e=>!e.dead&&'show'in e&&'text'in e).map(e=>e as unknown as {show:number;text:string})
        .filter(e=>e.show>.6).map(e=>e.text),preview:camera?.current?.room.id??null,locked:!!p.cam.lock,
      stone:rects.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(t=>t===solid)),
      gates:p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>[s.x/16,s.y/16,s.w/16,s.h/16]),
    };
  },{rects,solid:T.SOLID,itemKey:heart});
}

/** Prior owned Double opens only the old Tract entrance. Honor the requested explicit empty/default boss proof settings. */
export function glacierBoot(page:Page,room:string,saved:Partial<SaveData>={},lang:Lang='en'){
  return roadBoot(page,room,{...oldParcel,abilities:[...doubleOnly],bosses:[...priorBosses],...saved},lang);
}

/** Establish the new test starting ledge with actual Murghab → Tract → Ice play. */
export async function fromOldIceHighShelf(page:Page,saved:Partial<SaveData>={},lang:Lang='en'){
  const abilities=saved.abilities??[...doubleOnly];
  const j=await stageEstablishedTract(page,abilities,lang,{bosses:[...priorBosses],...saved});
  await roadToIce(j);
  await overPracticeLedge(page,j);
  await toUpperIceShelf(page,j);
  await overUpperWolf(page,j);
  expect(await readGlacier(page)).toMatchObject({room:ice,feet:30,hp:5,wet:false,abilities});
  return j;
}

export const shrineDenials=[
  {name:'ready without Dark',flags:{...priorWatch,'boss:dark':-7},bosses:[...priorBosses]},
  {name:'archived Dark without ready',flags:{...priorWatch,[watch]:-7},bosses:[...priorBosses,'dark']},
] satisfies {name:string;flags:SaveData['flags'];bosses:SaveData['bosses']}[];
export const ledgeDenials:{name:string;flags:SaveData['flags'];abilities:SaveData['abilities'];bosses:SaveData['bosses']}[]=[
  {name:'Hook without Leopard',flags:{'boss:leopard':-7},abilities:['double','hook'],bosses:[...priorBosses,'dark']},
  {name:'archived Leopard without Hook',flags:{'ab:hook':97},abilities:['double'],bosses:[...priorBosses,'dark','leopard']},
];

// Atlas coordinates use 30×17 cells. These rectangles refer to the actual
// body-sized authored mouths, never the outline click targets on the Atlas.
export const glacierEdge={
  ice:[133,17,4,1],base:[43,101,4,1],
  camp:[13,0,4,1],east:[59,6,1,5],shrine:[0,6,1,5],
  west:[0,6,1,5],ledge:[89,23,1,5],
} as const;

/** Render the real frame and observe only emitted lights at the live archived shard's own position. */
export function nativeHeartGlow(page:Page){
  return page.evaluate(key=>{
    const game=(window as unknown as W).__game,p=game.scene as Play;
    const shard=p.ents.find(e=>!e.dead&&'key'in e&&e.key===key);
    if(!shard)return 0;
    game.render(1);
    const layer=p.lightLayer as unknown as {n:number;lights:{x:number;y:number;r:number;color:string}[]};
    return layer.lights.slice(0,layer.n).filter(l=>l.color==='#ff5a8a'&&l.r===40&&l.x===shard.cx&&l.y===shard.cy).length;
  },heart);
}


export async function iceGlacierApproach(page:Page,j:WellNative){
  await j.stand(ice,30);
  await j.walk(119.5,.22);
  await hopToward(page,j,ice,123.5,29);
  await j.walk(134.5,.20);
  for(const f of [27,24,21])await straightUp(j,ice,f);
}

export async function iceToGlacier(page:Page,j:WellNative){
  await iceGlacierApproach(page,j);
  await j.through([J],glacier,48);
  await j.drive([],27);
  return j.stand(glacier,99);
}

export async function glacierToIce(j:WellNative){
  await j.walk(44.5,.20);
  await j.stand(glacier,99);
  await j.drive([D,J],1);
  await j.through([],ice,60);
  await j.drive([],30);
  return j.stand(ice,19);
}

/** Position along the *overlap* between consecutive one-way treads before a normal jump. */
export async function glacierLongAscent(j:WellNative,until=11,start=99){
  await j.stand(glacier,start);
  const runs=[
    [44.5,[96,93,90]], [43.5,[87,84,81]], [45.5,[78,75,72,69]],
    [43.5,[66,63,60,57,54]], [44.5,[51,48,45,42]], [42.5,[39]],
    [33.5,[37]], [24.5,[34,31]], [22.5,[28,25]], [18.5,[22,19,17,14,11]],
  ] as const;
  for(const [x,floors] of runs){
    const next=floors.filter(f=>f<start);
    if(!next.length)continue;
    await j.walk(x,.26);
    for(const f of next){
      await straightUp(j,glacier,f);
      if(f===until)return j.stand(glacier,until);
    }
  }
  throw new Error('No authored rung at floor '+until);
}

export async function intoShrine(j:WellNative){
  await j.through([R],shrine,350);
  await j.drive([],23);
  return j.stand(shrine,11);
}

export async function intoLedge(j:WellNative){
  await j.through([L],ledge,340);
  await j.drive([],23);
  return j.stand(ledge,28);
}

export async function reverseToGlacier(j:WellNative,from:'ledge'|'shrine'){
  await j.through([from==='ledge'?R:L],glacier,170);
  await j.drive([],22);
  return j.stand(glacier,11);
}

export async function heartLowerShelf(j:WellNative){
  await j.walk(35.25,.20);
  await stepDown(j,glacier,15);
  return j.stand(glacier,15);
}

/** Negative face only. Invalid Historic Shrine Continue intentionally recovers upstream.
 * Positives never use this isolated setup and must instead cross from the preceding room.
 */
export async function exteriorBlockingSample(page:Page,room:typeof shrine|typeof ledge){
  await page.evaluate(({room,x,f})=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.loadRoom(room,{x:x*16-p.player.body.w/2,y:f*16-p.player.body.h});
  },{room,x:room===ledge?70.5:10.5,f:room===ledge?27:12});
}


export async function returnFromHeartShelf(j:WellNative){
  await j.walk(33.5,.22);
  await straightUp(j,glacier,13);
  return straightUp(j,glacier,11);
}
