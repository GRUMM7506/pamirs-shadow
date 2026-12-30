/** Stage 105 real-input traversal and read-only observations; no mid-run placement. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {T} from '../../src/engine/tilemap';
import {D,J,L,R,U,type WellNative} from './well-native';
import {m,market,pivot,readMeasure,workshop} from './measure-native';

export const coinRoom='r_coin';
const X='KeyX';
export const both={ [m.quest]:1,[m.left]:1,[m.right]:1 };

export const readPivot=(page:Page)=>page.evaluate(({pivot,shop,coin,t,empty,m})=>{
  const p=(window as unknown as Window&{__game:Game}).__game.scene as Play;
  const pins=p.ents.filter(e=>'part' in e&&e.part==='pin');
  const leftSide=p.def.id===shop;
  const x=leftSide?0:p.map.w-1;
  const y=leftSide?6:23;
  return {
    room:p.def.id,checkpoint:p.save.saveId,x:p.player.cx/16,bottom:p.player.bottom/16,vy:p.player.body.vy,
    grounded:p.player.onGround,wet:p.player.inWater,hp:p.hp,deaths:p.save.deaths,coins:p.save.coins,
    pin:Number(p.save.flags[m.pin]??0),verified:Number(p.save.flags[m.verified]??0),
    visitedPivot:p.save.visited.includes(pivot),visitedCoin:p.save.visited.includes(coin),
    pinCount:pins.length,pinHittable:pins.some(e=>e.hittable),
    pinBox:pins.map(e=>[e.cx/16,e.cy/16]),
    gateSolid:p.map.solidRect(x*16+4,y*16+4,8,8),
    coinWall:Array.from({length:5},(_,i)=>p.map.get(0,6+i)).every(tile=>tile===t),
    coinEmpty:Array.from({length:5},(_,i)=>p.map.get(0,6+i)).every(tile=>tile===empty),
    coinSolid:p.map.solidRect(4,6*16+4,8,8),
    coinGate:p.ents.find(e=>'flag'in e&&e.flag==='all:sogd_public:open,design:lift,r_measure_left,r_measure_right')!=null,
    toast:p.toast?.raw??p.toast?.text??null,
    order:Number(p.save.flags[m.quest]??0),
  };
},{pivot,shop:workshop,coin:coinRoom,t:T.SOLID,empty:T.EMPTY,m});

export const publicComparisonAge=(page:Page)=>page.evaluate(()=>{
  const p=(window as unknown as Window&{__game:Game}).__game.scene as Play;
  const z=p.ents.find(e=>'id' in e&&e.id==='zarrina'&&'publicSwapStart' in e);
  if(!z||!('publicSwapStart' in z)||typeof z.publicSwapStart!=='number'||!Number.isFinite(z.publicSwapStart))return null;
  return p.time-z.publicSwapStart;
});

export async function workshopWestAbove(j:WellNative){
  const here=await j.state();
  if(here.bottom===11&&here.x<6)return j.stand(workshop,11);
  // Use the actual service ladder in the west alcove; no boost needed.
  await j.walk(3.75,.13);
  await j.stand(workshop,26);
  await j.drive([],12);
  for(const f of [23,20,17,14,11]){
    await j.drive([J],20);
    await j.drive([],25);
    await j.stand(workshop,f);
  }
  return j.stand(workshop,11);
}

export async function workshopWestDown(j:WellNative){
  await j.walk(3.65,.13);
  await j.drive([],12);
  await j.stand(workshop,11);
  for(const f of [14,17,20,23,26]){
    const from=await j.state();
    const drop=f-from.bottom;
    await j.drive([],2);
    await j.axes('Workshop return lower landing',workshop,[[D,'y','more',from.y+drop-.08,65,true]]);
    await j.drive([],7);
    await j.stand(workshop,f);
  }
  return j.stand(workshop,26);
}

export async function enterPivot(j:WellNative){
  await workshopWestAbove(j);
  await j.through([L],pivot,100);
  await j.drive([],58);
  return j.stand(pivot,28);
}

export async function toPin(j:WellNative,target=13.75){
  await j.walk(target,.15);
  await j.drive([],15);
  return j.stand(pivot,44);
}

export async function pinSide(j:WellNative){
  await toPin(j,15.15);
  await j.drive([L],1);
  await j.drive([],15);
  await j.drive([X],1);
  await j.drive([],26);
}

export async function pinStroke(j:WellNative,page:Page,when:'early'|'descending'){
  await toPin(j);
  await j.drive([J],when==='early'?14:15);
  if(when==='descending'){
    let p=await readPivot(page);
    for(let i=0;i<38&&!(p.vy>0&&p.bottom>=42);i++){
      await j.drive([],1);
      p=await readPivot(page);
    }
    expect(p,JSON.stringify(p)).toMatchObject({room:pivot,grounded:false,hp:5});
    expect(p.vy).toBeGreaterThan(0);
  }
  await j.drive([D,X],13);
  await j.drive([],39);
}

export async function pivotReturn(j:WellNative){
  for(let i=0;i<220;i++){
    const r=await j.state();
    if(r.x>=56.7){
      await j.stand(pivot,28);
      await j.through([R],workshop,80);
      await j.drive([],48);
      return j.stand(workshop,11);
    }
    expect(r).toMatchObject({room:pivot,hp:5,deaths:0,wet:false});
    await j.drive([R],8);
    const after=await j.state();
    if(r.grounded&&after.grounded&&Math.abs(r.x-after.x)<.20){
      await j.drive([R,J],17);
      await j.drive([R],8);
    }
  }
  throw Error('Cannot return up the actual Pivot stairs: '+JSON.stringify(await j.state()));
}

export async function zarrinaReturn(j:WellNative,page:Page,options:{interrupt:boolean}){
  await j.drive([U],2);
  await j.drive([],16);
  const seen=new Set<number>();
  for(let pushes=0;pushes<14;pushes++){
    const r=await readMeasure(page);
    if(!r.modal)break;
    expect(r).toMatchObject({room:market,quest:1,pin:1,verified:1,coins:41});
    expect(await j.save()).toMatchObject({coins:41,flags:{[m.quest]:1,[m.verified]:1}});
    expect(r.line).toBeDefined();
    seen.add(r.line!);
    if(r.line===2&&options.interrupt){
      expect([...seen]).toEqual([0,1,2]);
      await j.drive([],72);
      const last=await readMeasure(page);
      expect(last).toMatchObject({room:market,modal:true,line:2,quest:1,coins:41});
      return last;
    }
    await j.drive(['Enter'],2);
    await j.drive([],14);
  }
  expect([...seen]).toEqual([0,1,2]);
  expect(await readMeasure(page)).toMatchObject({room:market,modal:false,quest:2,verified:1,coins:89});
  expect(await j.save()).toMatchObject({coins:89,flags:{[m.quest]:2,[m.verified]:1}});
  return readMeasure(page);
}
