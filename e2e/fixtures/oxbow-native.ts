/** 130: native browser input, no test-time progression or position writes. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {poplars,poplarsBoot} from './poplars-native';
import {D,J,type WellNative} from './well-native';

export const oxbow='t_oxbow',heart='t_heart',willow='t_willow';
export const vessel='vessel:t_oxbow:2,10',coins='coins:t_oxbow:41,14',secret='secret:t_oxbow:37,13';
const slot='expedition4:pamir_shadow_slot_0';
type W=Window&{__game:Game;__dripSaveWrites:number};
type Item=Play['ents'][number]&{key:string;revealed?:(p:Play)=>boolean;poolRevealed?:(p:Play)=>boolean};

export const rawOxbow=(page:Page)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'{}'),slot);

export async function readOxbow(page:Page){
  return page.evaluate(({oxbow,ids,stored,solid,water})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,z=p.player;
    const item=(key:string)=>p.ents.find(e=>!e.dead&&'key'in e&&e.key===key) as Item|undefined;
    const rendered=(e:Item)=> {
      const ctx=new OffscreenCanvas(124,96).getContext('2d');
      if(!ctx)throw Error('Expected disposable 2D context');
      e.render(ctx as unknown as CanvasRenderingContext2D,p,62,48);
      return ctx.getImageData(0,0,124,96).data.some((n,i)=>i%4===3&&n>0);
    };
    const loot=ids.map(id=>{
      const e=item(id);
      if(!e)return null;
      let glow=0;
      // Isolate emissions for this one entity, without writing to the game light layer.
      e.lights(new Proxy(p,{get:(target,key)=>key==='lightLayer'?{add:()=>{glow++;}}:Reflect.get(target,key,target)}));
      return {id,x:e.cx/16,y:e.cy/16,hidden:e.revealed?!e.revealed(p):e.poolRevealed?!e.poolRevealed(p):false,
        drawn:rendered(e),glow};
    });
    const enemy=p.ents.filter(e=>e.enemy&&!e.dead&&'mobLook'in e) as unknown as
      {mobLook:string;cx:number;cy:number;state:number;stateT:number;windup:number;vx:number;vy:number;hp:number}[];
    const futureStone=(x:number,y:number,w:number,h:number)=>Array.from({length:w*h},(_,i)=>
      p.map.get(x+i%w,y+Math.floor(i/w))).every(v=>v===solid);
    return {room:p.def.id,saveId:p.save.saveId,x:z.cx/16,y:z.cy/16,feet:z.bottom/16,ground:z.onGround,wet:z.inWater,
      headWet:p.map.at(z.cx,z.body.y+2)===water,air:z.air,flow:p.current(z.cx,z.cy),hp:p.hp,hits:p.hitsTaken,
      deaths:p.save.deaths,progress:p.save.flags,visits:p.save.visited,abilities:p.save.abilities,
      coins:p.save.coins,collected:p.save.collected,light:p.light,lightMax:p.save.lightMax,lighting:p.lighting,
      fakeAlpha:p.fakeAlpha,writes:w.__dripSaveWrites,loot,seen:stored.filter(k=>p.save.collected.includes(k)),
      preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
      future:p.def.id===oxbow?{heart:futureStone(119,23,1,5),willow:futureStone(103,50,4,1)}:null,
      willowClosed:p.def.id===oxbow?p.map.solids.some(s=>s.x===103*16&&s.y===50*16&&s.w===4*16&&s.h===16&&s.active):null,
      enemy:enemy.map(e=>({kind:e.mobLook,x:e.cx/16,y:e.cy/16,move:e.state,t:e.stateT,tell:e.windup,vx:e.vx,vy:e.vy,hp:e.hp})),
      toast:p.toast?.raw??p.toast?.text??null};
  },{oxbow,ids:[vessel,coins],stored:[vessel,coins,secret],solid:T.SOLID,water:T.WATER});
}

export function oxbowBoot(page:Page,options:Partial<SaveData>={},lang:Lang='ru',room=poplars){
  return poplarsBoot(page,room,options,lang);
}
export async function dryDrop(j:WellNative,room:string,floor:number){
  await j.drive([D,J],2);await j.drive([],29);await j.stand(room,floor);
}
export async function dryRise(j:WellNative,room:string,floor:number){
  await j.drive([J],36);await j.drive([],16);await j.stand(room,floor);
}
/** Stop on actual first contact/air, without modifying player state or oxygen. */
export async function wetUntil(page:Page,j:WellNative,keys:string[],label:string,
  done:(s:Awaited<ReturnType<typeof readOxbow>>)=>boolean,limit=180,batch=4){
  let min=600,maxFlow=0;
  for(let frames=0;frames<=limit;frames+=batch){
    const s=await readOxbow(page);min=Math.min(min,s.air);maxFlow=Math.max(maxFlow,Math.abs(s.flow));
    expect(s, label).toMatchObject({room:oxbow,deaths:0});
    expect(s.hp,label).toBeGreaterThan(0);
    if(done(s))return {s,min,maxFlow};
    await j.drive(keys,batch);
  }
  throw Error(label+': '+JSON.stringify(await readOxbow(page)));
}
