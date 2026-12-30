/** Stage 132: real Expedition slot/Continue and read-only live observations. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Lamb,Sheep} from '../../src/game/entities/flock';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {D,J,L,R,V,type WellNative,wellBoot} from './well-native';
import {dryDrop} from './oxbow-native';

export const pier='l_pier',trail='a_trail',pasture='a_pasture',secret='secret:a_trail:23,9',lamb='lamb:trail';
export const healthy={hp:5,ground:true,wet:false,air:600,deaths:0};
export const atlasFlags={'map:asht':1,'map:lake':1,'map:secrets':1};
const slot='expedition4:pamir_shadow_slot_0';
type W=Window&{__game:Game;__dripSaveWrites?:number};
export async function trailBoot(page:Page,options:Partial<SaveData>={},lang:Lang='ru'){
  const j=await wellBoot(page,{room:pier,saveId:pier,abilities:[],coins:41,heartShards:0,visited:[pier],
    collected:['coins:l_pier:deck','historic:other-slot-item'],...options,
    flags:{...atlasFlags,'fixture:unrelated':9,...options.flags}},lang);
  await j.boot();return j;
}
export const trailStored=(page:Page)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'{}'),slot);

export const trailRead=(page:Page,render=false)=>page.evaluate(({tile,trail,pier,pasture,secret,lamb,render,stone,fake,water})=>{
  const w=window as unknown as W,g=w.__game,p=g.scene as Play,z=p.player;
  if(render)g.render(1);
  const flock=p.ents.filter(e=>!e.dead&&'sprung'in e&&'fluffy'in e) as Sheep[];
  const crab=p.ents.find(e=>!e.dead&&'mobLook'in e&&e.mobLook==='crab');
  const young=p.ents.filter(e=>!e.dead&&'id'in e&&e.id==='trail'&&'found'in e) as Lamb[];
  const preview=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
  const tileRow=(x:number,from:number,to:number)=>Array.from({length:to-from+1},(_,i)=>p.map.get(x,from+i));
  const passage=Object.fromEntries(Object.entries(p.save.flags).filter(([k])=>k.startsWith('pass:')&&k.includes(trail)));
  const senseGlints=p.parts.life.reduce((n,life,i)=>n+(life>0&&p.parts.colors[p.parts.col[i]!]=== '#7dffb0'?1:0),0);
  return {room:p.def.id,crab:crab?crab.cx/tile:null,x:z.cx/tile,feet:z.bottom/tile,ground:z.onGround,wet:z.inWater,air:z.air,hp:p.hp,deaths:p.save.deaths,
    checkpoint:p.save.saveId,coins:p.save.coins,shards:p.save.heartShards,abilities:p.save.abilities,buoy:p.map.at(z.cx,z.body.y+2)===water,
    flags:p.save.flags,visits:p.save.visited,collected:p.save.collected,secret:p.save.collected.includes(secret),lamb:p.save.flags[lamb]??0,
    progress:Object.fromEntries(Object.entries(p.save.flags).filter(([k])=>k.startsWith('lamb:'))),
    passage,preview,cover:p.fakeAlpha,lighting:p.lighting,sense:p.save.equipped.includes('sense'),senseGlints,writes:w.__dripSaveWrites,
    headcount:flock.map(o=>({x:o.cx/tile,f:(o.y+o.h)/tile,enemy:o.enemy,damage:o.touchDamage})),
    young:young.map(o=>({x:o.cx/tile,f:(o.y+o.h)/tile})),seal:p.def.id===trail&&tileRow(0,23,27).every(t=>t===stone),
    face:(p.def.id===trail?tileRow(179,23,27):p.def.id===pier?tileRow(30,6,10):[]).every(t=>t===fake),
    hiddenDef:p.def.secret===true,neverPasture:!p.save.visited.includes(pasture),
    toast:p.toast?.raw??p.toast?.text??null};
},{tile:TILE,trail,pier,pasture,secret,lamb,render,stone:T.SOLID,fake:T.FAKE,water:T.WATER});

/** Opens the actual map with keyboard and samples draw calls from its real modal, not a parallel visibility model. */
export async function trailMap(page:Page,j:WellNative){
  await j.drive(['KeyM'],2);
  for(let n=0;n<50;n++){
    const opened=await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;return !!p.modal&&'cam'in p.modal&&'goal'in p.modal;});
    if(opened)break;
    await j.drive([],3);
  }
  await j.drive([],8);
  const result=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play,modal=p.modal;
    if(!modal||!('cam'in modal)||!('goal'in modal))throw Error('Native world map not open');
    const canvas=new OffscreenCanvas(960,540),target=canvas.getContext('2d');
    if(!target)throw Error('Could not create disposable map observer');
    let cells=0,doors=0;
    const ctx=new Proxy(target,{
      get(t,k){
        if(k==='fillRect')return (x:number,y:number,w:number,h:number)=>{
          if(t.fillStyle==='#ffb8cc'&&Math.abs(t.globalAlpha-.09)<.005&&w>0&&h>0)cells++;
          if(t.fillStyle==='#ff8ad0'&&w===4&&(h===2||h===3))doors++;
          t.fillRect(x,y,w,h);
        };
        const v=Reflect.get(t,k,t);
        return typeof v==='function'?v.bind(t):v;
      },
      set(t,k,v){return Reflect.set(t,k,v,t);},
    });
    modal.render(ctx as unknown as CanvasRenderingContext2D,p);
    return {cells,doors};
  });
  return result;
}
export async function trailCloseMap(j:WellNative){await j.drive(['KeyM'],2);await j.drive([],12);}

export async function toPierCover(j:WellNative){
  // The previously published two wet notches are shallow and have ordinary jump-out lips.
  for(const [toe,delay,travel] of [[78.05,0,48],[70.72,2,26],[63.32,0,48],[55.72,2,27]] as const){
    await j.walk(toe,.19);await j.hop(L,delay,travel,15);
  }
  await j.walk(49.7,.22);await j.hop(L,1,45,16);
  await j.walk(37.5,.25);await j.drive([],15);await j.stand(pier,11);
}

export async function enterTrail(j:WellNative,firstCross?:()=>Promise<void>){
  await j.through([L],trail,100);
  if(firstCross)await firstCross();
  await j.drive([],24);await j.stand(trail,28);
  // Crossing and physically reaching the interior of the false recess are separate.
  await j.walk(176.65,.22);
  expect((await j.state()).collected).toContain(secret);
}
export async function returnPier(j:WellNative){
  await j.through([R],pier,125);await j.drive([],24);await j.stand(pier,11);
}

/** A natural late Asht detour, with the ordinary east landing still reachable on foot. */
export async function trailWalkToFlock(j:WellNative){
  for(const [x,f] of [[161.5,31],[148.5,34],[141.5,37],[133.5,40],[126.5,43]] as const){
    await j.walk(x,.24);await j.drive([],24);await j.stand(trail,f);
  }
}
export async function trailFlockToExit(j:WellNative){
  for(const [toe,target,f] of [[127.5,131.5,40],[136.5,138.5,37],[143.5,145.5,34],[148.5,151.5,31],[161.5,165.5,28]] as const){
    await j.walk(toe,.23);
    await j.hop(R,5,Math.round((target-toe)*5.8),28);
    await j.stand(trail,f);
  }
}

export async function holdAtCover(page:Page,j:WellNative){
  await j.drive([V],50);
  return trailRead(page,true);
}

export async function downTowardOldGrotto(page:Page,j:WellNative){
  await j.walk(41.5,.24);
  await dryDrop(j,pier,14);
  await j.walk(47.5,.27);await j.drive([],25);await j.stand(pier,23);
  // The old crab follows from below. Pull it east, then drop left while its approach is slower than ours.
  await j.walk(51.25,.21);await j.stand(pier,23);
  let prepared=false;
  for(let i=0;i<100;i++){
    const s=await trailRead(page);
    if(s.crab!==null&&s.crab>49){prepared=true;break;}
    await j.drive([],3);
  }
  expect(prepared,JSON.stringify(await trailRead(page))).toBe(true);
  for(let i=0;i<55&&(await j.state()).x>45.6;i++)await j.drive([L],1);
  for(let i=0;i<38&&!(await j.state()).grounded;i++)await j.drive([],1);
  await j.stand(pier,30);
  await j.through([D,J],'l_ruinsub',85);await j.drive([],16);
}
