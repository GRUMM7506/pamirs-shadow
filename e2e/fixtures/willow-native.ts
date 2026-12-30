/** Stage 156. Every claimed open seam uses native input from an actual checkpoint. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {WILLOW,OXBOW} from './empty-nest-native';
import {oxbowBoot,dryDrop,dryRise} from './oxbow-native';
import {poplars,reeds} from './poplars-native';
import {NEST} from './split-native';
import {D,J,L,R,type WellNative} from './well-native';
import {straightUp} from './measure-native';

export const SPOOR='t_spoor';
export const beforeAlbasty={abilities:['double'] as const,coins:73,bosses:['nahang','bronze','dark','leopard'] as const};
export const WILLOW_DRY={hp:5,ground:true,wet:false,air:600,deaths:0,clip:false};
type WindowWithGame=Window&{__game:Game};

export function readWillow(page:Page){
  return page.evaluate(({tile,stone,willow,spoor})=>{
    const p=(window as unknown as WindowWithGame).__game.scene as Play,h=p.player;
    const adjacent=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
    const gates=p.ents.flatMap(e=>{
      if(!('flag' in e)||e.flag!=='ab:double'||!('solid' in e))return [];
      const b=e.solid as {x:number;y:number;w:number;h:number;active:boolean};
      return [{x:b.x/tile,y:b.y/tile,w:b.w/tile,h:b.h/tile,closed:b.active}];
    });
    return {room:p.def.id,shape:p.def.footprint?.join('/'),x:h.cx/tile,feet:h.bottom/tile,ground:h.onGround,
      wet:h.inWater,air:h.air,hp:p.hp,deaths:p.save.deaths,clip:p.map.solidRect(h.body.x,h.body.y,h.body.w,h.body.h),
      visited:[...p.save.visited],abilities:[...p.save.abilities],bosses:[...p.save.bosses],flags:{...p.save.flags},
      coins:p.save.coins,collected:[...p.save.collected],saveId:p.save.saveId,mode:h.state,enemy:p.ents.filter(e=>e.enemy&&!e.dead).length,
      adjacent,gates,futureStone:p.def.id===willow&&[23,24,25,26,27].every(y=>p.map.get(0,y)===stone),
      falseSpoorMark:p.def.id===willow&&p.ents.some(e=>'to' in e&&e.to===spoor),
      samovar:p.def.ents?.some(e=>e.type==='save')??false};
  },{tile:TILE,stone:T.SOLID,willow:WILLOW,spoor:SPOOR});
}

// Hold actual browser keys and stop on the measured horizontal waypoint; batch
// the ordinary flight frames to avoid a separate CDP turn on every fixed update.
async function landedHop(page:Page,j:WellNative,room:string,x:number,floor:number){
  await j.drive([],3);
  const start=await j.state(),left=x<start.x,key=left?L:R;
  await page.keyboard.down(J);
  await page.keyboard.down(key);
  try{
    const reached=await page.evaluate(({x,left})=>{
      const g=(window as unknown as WindowWithGame).__game;
      for(let t=0;t<40;t++){
        g.update();
        const tileX=(g.scene as Play).player.cx/16;
        if(left?tileX<=x+.24:tileX>=x-.24)return t+1;
      }
      return 0;
    },{x,left});
    expect(reached,'actual steering reached '+x+' before settling: '+JSON.stringify(await j.state())).toBeGreaterThan(0);
    await page.keyboard.up(key);
    if(reached<24)await j.drive([],24-reached);
  }finally{
    await page.keyboard.up(key);await page.keyboard.up(J);
  }
  await j.drive([],38);await j.stand(room,floor);
}

export async function nestToWest(j:WellNative&{page:Page}){
  await j.walk(74.5,.23);await j.stand(NEST,28);
  await landedHop(j.page,j,NEST,70.5,25);
  await j.walk(64.3,.21);await j.stand(NEST,25);
  await landedHop(j.page,j,NEST,61,22);
  await j.walk(50.4,.22);await landedHop(j.page,j,NEST,46.8,21);
  await j.walk(20.5,.22);await j.stand(NEST,21);
  await landedHop(j.page,j,NEST,20,20);
  await j.walk(19.8,.18);
  for(const f of [17,14,11])await straightUp(j,NEST,f);
  await j.walk(5.5,.24);await j.stand(NEST,11);
}

export async function nestIntoWillow(j:WellNative){
  await j.through([L],WILLOW,110);await j.drive([],16);await j.stand(WILLOW,11);
}

export async function eastToWillowRoofBank(page:Page,j:WellNative){
  await j.walk(48.5,.24);await j.stand(WILLOW,13);
  await j.walk(45.7,.22);await landedHop(page,j,WILLOW,42.5,11);
  await j.walk(27.8,.22);await landedHop(page,j,WILLOW,24.5,10);
}

export async function willowToNest(page:Page,j:WellNative){
  await j.walk(48.5,.24);await j.stand(WILLOW,13);
  await j.walk(61.65,.24);await landedHop(page,j,WILLOW,65.5,11);
  await j.through([R],NEST,260);await j.drive([],16);await j.stand(NEST,11);
}

export async function willowRoof(page:Page,j:WellNative){
  await j.walk(17.5,.18);await j.stand(WILLOW,10);
  await landedHop(page,j,WILLOW,14.5,8);
  await j.walk(14.5,.22);
  for(const f of [6,3])await straightUp(j,WILLOW,f);
}

export async function willowIntoOxbow(page:Page,j:WellNative){
  await j.through([J],OXBOW,100);await j.drive([],23);
  const back=await readWillow(page);
  expect(back).toMatchObject({room:OXBOW,...WILLOW_DRY});
  expect([43,46,48]).toContain(back.feet);
}

// Preserve the actual old Oxbow Continue point and walk its east bank. The
// seam itself is never loaded by this fixture.
export async function fromOxbowCheckpoint(page:Page){
  const j=await oxbowBoot(page,{coins:73,bosses:[...beforeAlbasty.bosses],abilities:['double'],
    visited:[reeds,poplars,OXBOW]},'en',OXBOW);
  await j.boot();await j.stand(OXBOW,5);
  await oxbowUpperEast(j);
  return {...j,page};
}
async function oxbowUpperEast(j:WellNative){
  for(const f of [8,11,14,17,20,23,26])await dryDrop(j,OXBOW,f);
  for(const [x,f] of [[60.5,26],[68.5,28],[80.5,30],[91.5,31]] as const){
    await j.walk(x,.24);await j.drive([],22);await j.stand(OXBOW,f);
  }
}

export async function oxbowBeforeWillow(j:WellNative){
  await j.walk(100.5,.22);
  for(const f of [34,37,40,43,46])await dryDrop(j,OXBOW,f);
  await j.walk(104.5,.22);await j.stand(OXBOW,46);
}
export async function oxbowIntoWillow(j:WellNative){
  await dryDrop(j,OXBOW,48);
  await j.drive([],3);
  await j.through([D],WILLOW,100);await j.drive([],21);await j.stand(WILLOW,3);
}
export async function willowRoofToBank(j:WellNative){
  await j.walk(14.5,.22);
  for(const f of [6,8,10])await dryDrop(j,WILLOW,f);
  await j.walk(24.5,.24);await j.stand(WILLOW,10);
}
export async function returnOldCacheBank(page:Page,j:WellNative){
  await j.walk(104.5,.22);
  const s=await readWillow(page);
  if(s.feet>46)await dryRise(j,OXBOW,46);
  for(const f of [43,40,37,34])if((await j.state()).bottom>f)await dryRise(j,OXBOW,f);
  await j.hop(L,6,40,25);await j.stand(OXBOW,31);
}
