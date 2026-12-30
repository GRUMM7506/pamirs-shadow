import {installPureObservers} from './preview-source-observers';
/** Independent card 153 proof. All positive seams use real keyboard or Chromium touch. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import type {Play} from '../../src/game/play';
import type {Game} from '../../src/game/game';
import type {SaveData} from '../../src/game/save';
import type {Settings} from '../../src/game/settings';
import {laterMadina} from './road-native';
import {realKit} from './shutter-native';
import {D,J,L,R,wellBoot} from './well-native';
import {straightUp} from './measure-native';
import {walkUntil,readFlume} from './flume-native';
import {watchDryLanding,catchToCabin,waitLowCage} from './low-native';

export const POST='t_basket',REED='t_reed',SPLIT='t_split',SURVEY='t_survey_lookout';
export const POSTED='design:post',DOUBLE_GATE='ab:double';
export const REED_MASK='111/001/001/011/010';
const visits=['l_cave','r_sogd_names','l_crown','l_beach','l_wheel','p_shrine','p_peak','p_scree',POST];
const route={...laterMadina,'sogd_public:open':1,'crypt:open':1,r_threshold_witnessed:1,r_sogd_shutters:1};
const bosses=['nahang','bronze','dark','leopard'] satisfies SaveData['bosses'];

export async function reedBoot(page:Page,room:string=POST,save:Partial<SaveData>={},settings:Partial<Settings>={}){
  const j=await wellBoot(page,{room,saveId:room,coins:73,heartShards:1,maxHp:5,routeGuidance:'explore',
    abilities:[...realKit],bosses:[...bosses],visited:[...visits,room],collected:['coins:k_root:31,14'],
    ...save,flags:{...route,...save.flags}},'en',false,{flashes:false,sfx:0,music:0,...settings});
  return {...j,page};
}
export type ReedNative=Awaited<ReturnType<typeof reedBoot>>;

type Browser=Window&{__game:Game;__reedWrites?:number};
export function readReeds(page:Page){
  return page.evaluate(({tile,future})=>{
    const w=(window as unknown as Browser),p=w.__game.scene as Play,h=p.player;
    type Bundle={kind:'light'|'heavy';phase:string;solid:{x:number;y:number;w:number;active:boolean};contactTicks:number;released:number};
    const actors=p.ents.filter(e=>'phase'in e&&'contactTicks'in e&&'released'in e) as unknown as Bundle[];
    const gear=p.ents.find(e=>'delivered'in e&&'deck'in e) as unknown as {delivered:boolean;deck:{x:number;y:number}}|undefined;
    return {room:p.def.id,x:h.cx/tile,feet:h.bottom/tile,hp:p.hp,air:h.air,wet:h.inWater,wading:h.wading,
      ground:h.onGround,phase:h.state,deaths:p.save.deaths,shape:p.def.footprint?.join('/'),
      abilities:[...p.save.abilities],flags:{...p.save.flags},visits:[...p.save.visited],toast:p.toast?.text??null,
      clip:p.map.solidRect(h.body.x,h.body.y,h.body.w,h.body.h),writes:w.__reedWrites??0,
      nativeNosave:!(p.def.ents??[]).some(e=>e.type==='save'),
      splitMouth:p.def.id==='t_reed'&&[43,44,45,46].every(x=>p.map.get(x,84)===0),
      futureKnown:p.save.visited.includes(future),post:gear&&{delivered:gear.delivered,x:gear.deck.x/tile,y:gear.deck.y/tile},
      bundles:actors.map(b=>({kind:b.kind,phase:b.phase,x:b.solid.x/tile,feet:b.solid.y/tile,w:b.solid.w/tile,
        active:b.solid.active,contacts:b.contactTicks,released:b.released,
        riding:h.onGround&&b.solid.active&&h.bottom===b.solid.y&&h.cx>b.solid.x&&h.cx<b.solid.x+b.solid.w})),
    };
  },{tile:TILE,future:SPLIT});
}

export const reedInventory=(s:SaveData)=>({coins:s.coins,collected:s.collected,abilities:s.abilities,
  heartShards:s.heartShards,bosses:s.bosses,postal:s.flags[POSTED]??0,survey:s.flags['q:tugai_survey']??0,
  bridge:s.flags.t_survey_bridge??0,reeds:s.flags.t_survey_reeds??0});

export async function auditReedWrites(page:Page){
  await page.addInitScript(()=>{
    const w=window as unknown as Browser,original=Storage.prototype.setItem;
    w.__reedWrites=0;
    Storage.prototype.setItem=function(key,value){
      if(key==='expedition4:pamir_shadow_slot_0')w.__reedWrites=(w.__reedWrites??0)+1;
      return original.call(this,key,value);
    };
  });
}

export async function reedDrop(j:ReedNative,room:string,floor:number){
  await j.drive([],3);
  await j.drive([D,J],2);
  await j.drive([],29);
  const s=await readReeds(j.page);
  if(s.room===room&&s.ground&&s.feet<floor){
    await j.drive([D],18);
    await j.drive([],30);
  }
  await j.stand(room,floor);
}

/** Real old Hook boarding route, not a body inserted onto the west deck. */
export async function fromOldBasketToWest(j:ReedNative){
  await j.stand(POST,4);
  for(const f of [7,10])await reedDrop(j,POST,f);
  await j.walk(61.3,.28);await j.stand(POST,11);
  await j.drive([L,'KeyC'],1);
  await j.page.waitForFunction(()=>((window as unknown as Browser).__game.scene as Play).player.hookTarget?.x===56.5*16);
  for(let n=0;n<29;n++){
    if((await readReeds(j.page)).post?.delivered)break;
    await j.drive([],4);
  }
  expect((await readReeds(j.page)).post).toMatchObject({delivered:true,x:38,y:9});
  await j.stand(POST,9);
  for(let n=0;n<15&&(await readReeds(j.page)).x>40.6;n++)await j.drive([L],3);
  await j.drive([],6);await j.stand(POST,9);
  await j.hop(L,5,33,25);await j.stand(POST,11);
}

export async function toReedFromDryPost(j:ReedNative){
  await j.stand(POST,11);
  await walkUntil(j,L,12.25,190);await j.drive([],10);await j.stand(POST,11);
  // Dash across the actual one-way upper boards, not around them.
  await j.drive([R,'KeyC'],18);await j.drive([],10);await j.stand(POST,11);
  expect((await readFlume(j.page)).x).toBeGreaterThan(16.4);
  await j.walk(14.5,.24);await j.stand(POST,11);
  await j.drive([D,J],1);await watchDryLanding(j,48,190);
  await j.through([D,J],REED,90);await j.drive([],18);
}


export async function reachReedBank(j:ReedNative){
  await j.walk(14.5,.24);
  for(const floor of [6,8])await reedDrop(j,REED,floor);
  await j.walk(19.5,.23);
  await j.stand(REED,8);
}

export async function roofOfReeds(j:ReedNative){
  await j.walk(14.5,.23);await j.stand(REED,8);
  await straightUp(j,REED,6);
  await straightUp(j,REED,3);
}

export async function liftToOldPost(j:ReedNative){
  await j.stand(POST,48);
  await j.walk(17.55,.23);
  await catchToCabin(j,400,47,48);
  await waitLowCage(j,400,14,true,.01);
  await walkUntil(j,L,17.04,35);
  await j.drive([L,J],25);await j.drive([],23);
  await j.walk(12.5,.25);await j.stand(POST,11);
}

/** Real input until the first physical support, without several filler ticks that could sink a heavy float. */
export async function aimBundle(j:ReedNative,x:number,kind:'heavy'|'light'){
  await j.drive([],2);
  for(let frame=0;frame<90;frame++){
    const s=await readReeds(j.page),b=s.bundles.find(b=>b.kind===kind);
    if(frame>0&&b?.riding&&Math.abs(x-s.x)<.72){
      expect(s).toMatchObject({hp:5,deaths:0,ground:true,clip:false});
      return b;
    }
    const keys:string[]=Math.abs(x-s.x)<.18?[]:[x>s.x?R:L];
    if(frame<27)keys.push(J);
    await j.drive(keys,1);
  }
  throw Error('Did not touch the live '+kind+' body: '+JSON.stringify(await readReeds(j.page)));
}

export async function openRealReedDrawing(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as Browser).__game.scene as Play;
    type Sign={text:string;show:number;x:number;y:number};
    const signs=p.ents.filter(e=>'show'in e&&'text'in e) as unknown as Sign[];
    return signs.filter(e=>e.text.includes('river bends')).map(e=>[e.text,e.show,e.x/16,e.y/16]);
  });
}

export async function reedTravel(page:Page){
  await installPureObservers(page);return page.evaluate(async()=>{
    const route='/__pamir_e2e_pure_observers.js';
    const {travelStops,roomInfos}:typeof import('../../src/ui/worldmap')=await import(/* @vite-ignore */ route);
    const p=(window as unknown as Browser).__game.scene as Play;
    return {stops:travelStops(p.save.visited,p.save.flags,p.save.bosses).map(d=>d.id),
      doors:roomInfos().get(p.def.id)?.doors.map(d=>d.to)??[]};
  });
}


/** Native held keys at measured threshold; only a genuine second keydown spends Double. */
export async function reedTravelRight(j:ReedNative,x:number,heldJump=false){
  if(heldJump)await j.page.keyboard.down(J);
  try{await walkUntil(j,R,x,90);}finally{if(heldJump)await j.page.keyboard.up(J);}
}

/** Jump off the first real heavy contact before it fills, then touch the working light tie. */
export async function reboundToLightReeds(j:ReedNative){
  await j.walk(21.1,.24);await j.stand(REED,8);
  const heavy=await aimBundle(j,25,'heavy');
  expect(heavy,JSON.stringify(await readReeds(j.page))).toMatchObject({released:0,riding:true});
  expect(heavy.contacts).toBeLessThan(4);
  await j.drive([R],1);
  await reedTravelRight(j,30.25,true);await j.drive([],55);
}
