/** The actual historical reverse route uses only real inputs from Gallery. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {FANN_TRAIL as F} from '../../src/world/fann-trail';
import {arch,gallery,sill,mirror,sillBoot,readWatermark,descendTreads,dropAcross,galleryLanding,crossArchSill,type Native} from './watermark-native';
import {hopToward} from './road-native';
import {straightUp} from './measure-native';
import {R} from './well-native';
import {alignSillLaunch} from './watermark-native';
export {arch,gallery,sill,mirror,sillBoot,readWatermark,alignSillLaunch};
export const noTrail={[F.quest]:0,[F.chalk]:0,[F.rim]:0,[F.aligned]:0,[F.rope]:0};
export const oldGallery=(page:Page)=>sillBoot(page,{room:gallery,saveId:gallery,visited:[gallery],abilities:['light','double','dash'],coins:0,flags:noTrail});
export async function reverseGallerySill(j:Native){
  await j.stand(gallery,28);await galleryLanding(j);await descendTreads(j,gallery,[46,49]);
  await dropAcross(j,sill);await j.stand(sill,2);await descendTreads(j,sill,[5,8,11]);await crossArchSill(j,true);
}
export async function reverseArchCrown(j:Native){
  await j.stand(arch,28);await j.walk(131.5,.23);
  for(const f of [25,22,19,16])await straightUp(j,arch,f);
  await hopToward(j.page,j,arch,126.5,13);
  await j.walk(113.5,.23);await hopToward(j.page,j,arch,109.5,11);
  await j.walk(98.5,.23);await j.stand(arch,14);
  await j.walk(87.5,.23);await hopToward(j.page,j,arch,83.5,12);
  await j.walk(66.5,.23);await j.stand(arch,15);
  await hopToward(j.page,j,arch,61.5,12);
  await j.walk(52.5,.23);await hopToward(j.page,j,arch,48.5,10);
  await j.walk(31.5,.23);await j.stand(arch,15);
}
export function mirrorFloor(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as {__game:Game}).__game.scene as Play,q=p.player;
    return {room:p.def.id,x:q.cx/16,feet:q.bottom/16,ground:q.onGround,clip:p.map.solidRect(q.x,q.y,q.body.w,q.body.h),
      marker:p.def.ents?.filter(e=>e.type==='start').map(e=>[e.x,e.y]),tiles:[p.map.get(69,9),p.map.get(69,10),p.map.get(69,11)],
      seat:p.save.saveId,slotRoom:p.save.room};
  });
}
/** Real deliberate repeated falls onto existing Sill spikes after actual Samovar. */
export async function realSillDeath(j:Native){
  for(let life=5;life>0;life--){
    const ready=await alignSillLaunch(j);expect(ready).toMatchObject({hp:life,deaths:0,mark:0});
    await j.page.keyboard.down(R);let hit=ready;
    try{for(let i=0;i<65&&hit.hp===life&&hit.deaths===0;i++){await j.drive([],1);hit=await readWatermark(j.page);}}
    finally{await j.page.keyboard.up(R);}
    expect(hit.hp).toBeLessThan(life);
    if(life>1){expect(hit).toMatchObject({room:sill,hp:life-1,deaths:0});await j.drive([],95);}
  }
  for(let i=0;i<14&&(await readWatermark(j.page)).room!==arch;i++)await j.drive([],25);
  await j.drive([],35);
  expect(await readWatermark(j.page,true)).toMatchObject({room:arch,feet:15,x:31.5,ground:true,wet:false,clip:false,hp:5,deaths:1,checkpoint:arch,mark:0});
}
export const hardMirrorFoot=[T.EMPTY,T.EMPTY,T.SOLID];
