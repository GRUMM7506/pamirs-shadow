import {expect,test,type Page} from '@playwright/test';
import type {Game} from '../src/game/game';
import {BIT} from '../src/engine/input';
import type {Play} from '../src/game/play';
import {bootRigger} from './fixtures/rigger-native';
import {L,R,type WellNative} from './fixtures/well-native';
import {BOWL,historic,oldBosses,oldFlags,oldHistory} from './fixtures/pamir-track-native';

// Isolated historical Continue; this safe floor is identical before/after the
// Snow Bowl footprint reduction. No test-only gameplay mutations or /src imports.
const drop={room:BOWL,x:2083,y:1788,amount:20};
type W=Window&{__game:Game};
function readPurse(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {room:p.def.id,save:p.save.dropped,coins:p.save.coins,hp:p.hp,death:p.save.deaths,
      shade:p.ents.filter(e=>'amount'in e&&e.amount===20&&!e.dead).map(e=>[e.x,e.y])};
  });
}
// Read the actual live lazy-map state; do not mutate modal, input, or hero.
async function modalState(page:Page){
  return page.evaluate(bit=>{
    const p=(window as unknown as W).__game.scene as Play,m=p.modal;
    const map=!!m&&'cam'in m&&'goal'in m&&'t'in m;
    return {kind:map?'map':m?'other':'none',age:map?Number(m.t):null,
      opening:(p as unknown as {opening:number}).opening,mapHeld:(p.input.cur&bit)!==0};
  },BIT.map);
}
async function openReadyMap(page:Page,j:WellNative){
  await j.drive([],2);
  expect(await modalState(page)).toEqual({kind:'none',age:null,opening:0,mapHeld:false});
  await j.drive(['KeyM'],2);
  // openLazy imports the MapView asynchronously while the simulation is
  // paused. Idle ticks before it mounts are not its own age/ticks.
  await page.waitForFunction(()=>{
    const p=(window as unknown as W).__game.scene as Play,m=p.modal;
    return !!m&&'cam'in m&&'goal'in m&&(p as unknown as {opening:number}).opening===0;
  },undefined,{timeout:10_000});
  await j.drive([],18);
  const ready=await modalState(page);
  expect(ready).toMatchObject({kind:'map',opening:0,mapHeld:false});
  expect(ready.age).toBeGreaterThanOrEqual(18);
  return ready;
}
async function closeReadyMap(page:Page,j:WellNative){
  const ready=await modalState(page);
  // MapView.update accepts the close pulse only after its explicit t>4
  // grace period, and only on a fresh pressed edge, not a held key.
  expect(ready).toMatchObject({kind:'map',opening:0,mapHeld:false});
  expect(ready.age).toBeGreaterThan(4);
  await j.drive(['KeyM'],1);
  const closed=await modalState(page);
  expect(closed).toMatchObject({kind:'none',age:null,opening:0});
  await j.drive([],12);
  const released=await modalState(page);
  expect(released).toEqual({kind:'none',age:null,opening:0,mapHeld:false});
  return {ready,closed,released};
}
async function mapMarker(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play,modal=p.modal;
    if(!modal||!('cam'in modal)||!('goal'in modal))throw Error('Real map modal not open');
    const m=modal as unknown as {cw:number;ch:number;cam:{cx:number;cy:number;z:number}};
    const cw=m.cw*m.cam.z,ch=m.ch*m.cam.z;
    const ox=240-m.cam.cx*cw,oy=113-m.cam.cy*ch; // AREA: (16,24,448,178)
    const dr=p.save.dropped,def=p.def;
    const expected=dr&&[Math.round(ox+(def.x+(dr.x+5)/480)*cw-11/2),
      Math.round(oy+(def.y+(dr.y+10)/272)*ch-9/2)];
    const before=JSON.stringify(p.save);
    const canvas=new OffscreenCanvas(960,540),target=canvas.getContext('2d')!;
    const hits:number[][]=[];
    const ctx=new Proxy(target,{
      get(t,k){
        if(k==='drawImage')return (im:CanvasImageSource,...a:number[])=>{
          // 11×9 authored violet three-stack coin sprite (the legend is below
          // the map's 202px lower edge and deliberately excluded).
          if(im instanceof HTMLCanvasElement&&im.width===11&&im.height===9&&a.length===2&&a[1]!<202){
            const data=im.getContext('2d')!.getImageData(0,0,11,9).data;
            let bright=0,dark=0;
            for(let i=0;i<data.length;i+=4){
              if(data[i+3]!==255)continue;
              if(data[i]===200&&data[i+1]===160&&data[i+2]===255)bright++;
              if(data[i]===106&&data[i+1]===74&&data[i+2]===168)dark++;
            }
            if(bright===26&&dark===15)hits.push(a);
          }
          Reflect.apply(t.drawImage,t,[im,...a]);
        };
        const v=Reflect.get(t,k,t);return typeof v==='function'?v.bind(t):v;
      },
      set(t,k,v){return Reflect.set(t,k,v,t);},
    });
    modal.render(ctx as unknown as CanvasRenderingContext2D,p);
    return {hits,expected,unchanged:before===JSON.stringify(p.save)};
  });
}

test('historical Snow Bowl purse is painted at the real safe body position, recovered on foot once, and then absent on the map',async({page},info)=>{
  const j=await bootRigger(page,{room:BOWL,saveId:BOWL,coins:21,dropped:drop,
    abilities:historic,bosses:oldBosses,flags:oldFlags,visited:oldHistory},'en');
  await j.boot();await j.stand(BOWL,113);
  expect(await readPurse(page)).toMatchObject({room:BOWL,save:drop,coins:21,hp:5,death:0,shade:[[drop.x,drop.y]]});
  const firstMap=await openReadyMap(page,j);
  const before=await mapMarker(page);
  expect(before.expected).not.toBeNull();expect(before.hits).toEqual([before.expected]);expect(before.unchanged).toBe(true);
  await j.capture(info,'snow-bowl-receipt-map');
  const close=await closeReadyMap(page,j);
  const initial=await j.stand(BOWL,113);
  expect(initial.x).toBeGreaterThan(121.5);expect(initial.x).toBeLessThan(125);
  // Genuine initial traversal crossing the old drop x2083/16 and the
  // same east threshold as the repeat; do not require a sub-tile stop
  // under ambient wind or count movement while the map is still modal.
  const firstEast=await j.axes('walk through the historical purse on the dry bank',BOWL,[[R,'x','more',130.5,120,true]]);
  expect(firstEast.x).toBeGreaterThan(130.5);
  await j.drive([],7);
  const firstRest=await j.stand(BOWL,113);
  expect(firstRest.x).toBeGreaterThan(130);expect(firstRest.x).toBeLessThan(133);
  expect(await readPurse(page)).toMatchObject({room:BOWL,save:null,coins:41,hp:5,death:0,shade:[]});
  // Repeat the exact historical crossing on foot; the exposed Snow Bowl
  // wind carries an otherwise idle player, so a settled sub-tile walk
  // target can oscillate indefinitely. Require real directed threshold
  // crossings followed by safe grounded positions on either side instead.
  const west=await j.axes('walk west beyond the previous purse',BOWL,[[L,'x','less',124.5,100,true]]);
  expect(west.x).toBeLessThan(124.5);
  await j.drive([],7);
  const westRest=await j.stand(BOWL,113);
  expect(westRest.x).toBeGreaterThan(121.5);expect(westRest.x).toBeLessThan(125);
  const east=await j.axes('walk back through the historical purse position',BOWL,[[R,'x','more',130.5,120,true]]);
  expect(east.x).toBeGreaterThan(130.5);
  await j.drive([],7);
  const eastRest=await j.stand(BOWL,113);
  expect(eastRest.x).toBeGreaterThan(130);expect(eastRest.x).toBeLessThan(133);
  expect(await readPurse(page)).toMatchObject({room:BOWL,save:null,coins:41,hp:5,death:0,shade:[]});
  const lastMap=await openReadyMap(page,j);
  const after=await mapMarker(page);
  expect(after).toEqual({hits:[],expected:null,unchanged:true});
  await info.attach('real-map-and-crossings',{body:JSON.stringify({firstMap,before,close,initial,firstEast,firstRest,west,westRest,east,eastRest,lastMap,after}),contentType:'application/json'});
  await j.capture(info,'snow-bowl-recovered-map');
});
