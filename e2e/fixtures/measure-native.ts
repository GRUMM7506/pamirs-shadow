/** Stage 104: ordinary Continue and real movement. No source writes after boot. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Line} from '../../src/ui/dialog';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {MEASURE as m} from '../../src/world/market-measure';
import {arena,core,D,J,L,R,shrine,U,wellBoot,type WellNative} from './well-native';

export const market='r_market',day='r_sogd_daylight',workshop='r_measure_workshop',pivot='r_measure_pivot';
export const shutters='r_sogd_shutters';
export const witness={r_threshold_lifted:1,r_threshold_witnessed:1,'temple:open':1,r_sogd_rail:1};
export async function measureBoot(page:Page,extras:Partial<SaveData>={},lang:Lang='ru'){
  return wellBoot(page,{room:day,saveId:day,abilities:[...core],...extras,flags:{...witness,...extras.flags}},lang);
}

export function readMeasure(page:Page){
  return page.evaluate(({m,shutters,solid,day,market,pivot,arena})=>{
    const p=(window as unknown as Window&{__game:Game}).__game.scene as Play;
    const modal=p.modal as unknown as {i?:number;script?:Line[]}|null;
    const f=p.save.flags;
    const scales=p.ents.filter(e=>'part' in e).map(e=>e as unknown as
      {part:string;cx:number;cy:number;tilt?:number});
    return {
      room:p.def.id,saveRoom:p.save.room,saveId:p.save.saveId,hp:p.hp,coins:p.save.coins,
      abilities:[...p.save.abilities],collected:[...p.save.collected],bosses:[...p.save.bosses],
      x:p.player.cx/16,y:p.player.bottom/16,grounded:p.player.onGround,wet:p.player.inWater,
      lang:p.game.settings.lang,modal:!!p.modal,line:modal?.i,text:modal?.script?.[modal?.i??0]?.text,
      toast:p.toast?.raw??p.toast?.text??null,
      quest:Number(f[m.quest]??0),left:Number(f[m.left]??0),right:Number(f[m.right]??0),
      sample:Number(f[m.sample]??0),pin:Number(f[m.pin]??0),verified:Number(f[m.verified]??0),
      shutters:Number(p.save.flags[shutters]??0),scale:scales.find(s=>s.part==='beam')?.tilt??null,
      westRock:Array.from({length:5},(_,i)=>p.map.get(0,6+i)).every(t=>t===solid),
      visitedFuture:p.save.visited.filter(r=>r===pivot||r===arena),
      established:p.save.visited.filter(r=>r===day||r===market),
    };
  },{m,shutters,solid:T.SOLID,day,market,pivot,arena});
}

const shaft=[
  [14,44.5],[17,44.5],[20,43.14],[23,43.14],[26,43.14],[29,43.14],
  [32,44.47],[35,44.47],[38,44.47],[41,44.47],[44,44.47],
] as const;

export async function stepDown(j:WellNative,room:string,floor:number){
  await j.drive([D,J],2);
  await j.drive([],25);
  await j.stand(room,floor);
}
export async function straightUp(j:WellNative,room:string,floor:number){
  await j.drive([J],33);
  await j.drive([],17);
  await j.stand(room,floor);
}

export async function dayDownToMarket(j:WellNative){
  await j.stand(day,11);
  for(const [f,x] of shaft){
    await j.walk(x,.21);
    await stepDown(j,day,f);
  }
  await stepDown(j,day,45);
}
export async function enterOldMarket(j:WellNative){
  await dayDownToMarket(j);
  await j.walk(51.5,.24);
  await j.stand(day,45);
  await j.drive([U],2);
  await j.drive([],51);
  return j.through([R],market,110);
}
export async function ascendOldDaylight(j:WellNative){
  await j.walk(44.47,.23);
  await j.stand(day,45);
  await straightUp(j,day,44);
  for(const f of [41,38,35,32,29,26,23,20,17,14,11]){
    if(f===20)await j.walk(43.14,.22);
    await straightUp(j,day,f);
  }
}
export async function toZarrina(j:WellNative){
  await j.stand(market,28);
  if((await j.state()).x<65){
    for(const x of [30.25,66.25]){
      await j.walk(x,.31);
      await j.hop(R,10,23,24);
      await j.stand(market,26);
    }
  }
  await j.walk(125.5,.22);
  await j.stand(market,28);
  for(const f of [31,34,37])await stepDown(j,market,f);
  await j.stand(market,37);
}
export async function zarrinaToDaylight(j:WellNative){
  await j.walk(125.5,.22);
  for(const f of [34,31,28])await straightUp(j,market,f);
  for(const x of [87.6,47.6]){
    await j.walk(x,.25);
    await j.hop(L,10,23,24);
    await j.stand(market,26);
  }
  await j.through([L],day,360);
  await j.stand(day,45);
  await ascendOldDaylight(j);
}
export async function finishOrder(j:WellNative,page:Page,finish:boolean){
  await j.drive([U],2);
  await j.drive([],16);
  const seen=new Set<number>();
  for(let pushes=0;pushes<12;pushes++){
    const r=await readMeasure(page);
    if(!r.modal)break;
    expect(r).toMatchObject({room:market,modal:true,quest:0});
    expect(r.line).toBeDefined();
    seen.add(r.line!);
    expect((await j.save()).flags[m.quest]??0).toBe(0);
    if(r.line===2&&!finish){
      expect([...seen]).toEqual([0,1,2]);
      await j.drive([],70);
      const last=await readMeasure(page);
      expect(last).toMatchObject({room:market,modal:true,line:2,quest:0});
      return last;
    }
    // Enter can reveal the rest of the current line before advancing it.
    await j.drive(['Enter'],2);
    await j.drive([],14);
  }
  expect([...seen]).toEqual([0,1,2]);
  expect(await readMeasure(page)).toMatchObject({room:market,modal:false,quest:1,coins:41});
  expect((await j.save()).flags[m.quest]).toBe(1);
  return readMeasure(page);
}

/** Actual ability pickup; keep a clean pre-earned slot for the end-to-end Daylight route. */
export async function acquireShrineLight(j:WellNative){
  await j.walk(34.55,.27);
  await j.stand(shrine,14);
  await stepDown(j,shrine,20);
  await j.walk(38.85,.28);
  await j.stand(shrine,23);
  await j.walk(47.2,.28);
  await straightUp(j,shrine,20);
  await j.walk(50.2,.23);
  for(const f of [17,14])await straightUp(j,shrine,f);
  await j.drive([R],72);
  const save=await j.save();
  expect(save.abilities.filter(a=>a==='light')).toEqual(['light']);
  return save.abilities;
}
export {m};

export async function workDownTo(j:WellNative,part:'left'|'right'){
  await j.walk(part==='left'?7.52:21.52,.20);
  await j.drive([],16);
  return j.stand(workshop,26);
}

export async function workEast(j:WellNative){
  // Let real horizontal collision tell us where to jump on the old-style
  // stair risers; the input is ordinary walking and jumping, not placement.
  for(let i=0;i<140;i++){
    const before=await j.state();
    expect(before).toMatchObject({room:workshop,hp:5,deaths:0});
    if(before.x>=55.9) return j.stand(workshop,11);
    await j.drive([R],8);
    const after=await j.state();
    if(before.grounded&&after.grounded&&Math.abs(after.x-before.x)<.20){
      await j.drive([R,J],17);
      await j.drive([R],8);
    }
  }
  throw Error('Cannot climb Workshop stairs: '+JSON.stringify(await j.state()));
}

export async function enterWorkshop(j:WellNative){
  await j.stand(day,11);
  await j.through([L],workshop,360);
  await j.drive([],60);
  return j.stand(workshop,11);
}

export async function workWestProbe(j:WellNative,page:Page){
  await j.drive([L],420);
  const r=await readMeasure(page);
  expect(r).toMatchObject({room:workshop,y:26,hp:5,grounded:true,wet:false,westRock:true,visitedFuture:[]});
  expect(r.x).toBeLessThan(4);
  return r;
}
