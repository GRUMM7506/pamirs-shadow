/** Card 165: only real keyboard/browser input for positive routes. Slot fixtures supply acquired skills, not world outcomes. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import {D,J,L,R,U,V,wellBoot} from './well-native';
import {dropLine,lineAt,riseLine,type LineJourney} from './line-native';
import {routeProof as oldRoute} from './rigger-native';

export const GAUGE='l_weight',KILN='r_kiln',SCALE='k_scale',ROCK='l_rock',RIM='rim_kiln_road';
export const FACE_GAUGE=[0,23,1,5] as const,FACE_KILN=[89,6,1,5] as const;
export const FUTURE_RIM=[13,0,4,1] as const;
export const GONG=73.5,CANCEL=79.5,STAMP=69.5;
export const chamberHistory=['l_cave','r_sogd_names','k_lift',SCALE,GAUGE];
export const dry={grounded:true,wet:false,air:600,hp:5,deaths:0,clip:false};
type W=Window&{__game:Game;__lineSlotWrites:number};

export async function kilnBoot(page:Page,room=GAUGE,options:Partial<SaveData>={},star=false):Promise<LineJourney>{
  await page.addInitScript(()=>{
    (window as unknown as W).__lineSlotWrites=0;
    const setItem=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='expedition4:pamir_shadow_slot_0')(window as unknown as W).__lineSlotWrites++;
      return setItem.call(this,key,value);
    };
  });
  const j=await wellBoot(page,{room,saveId:room,visited:chamberHistory,abilities:['swim','double','light'],
    bosses:['nahang','bronze','dark'],coins:73,collected:['coins:k_root:31,14'],lightMax:3,routeGuidance:'explore',
    ...options,flags:{...oldRoute,'design:west':0,...options.flags}},'en',star,{flashes:false,shake:false,music:0,sfx:0});
  return {...j,page};
}

export function kilnPhysical(page:Page,draw=false){
  return page.evaluate(({draw,gauge,kiln,rim,tile})=>{
    const w=window as unknown as W,g=w.__game,p=g.scene as Play,q=p.player;
    if(draw)g.render(1);
    const adjacent=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    const tileRect=(x:number,y:number,width:number,height:number)=>Array.from({length:width*height},(_,i)=>p.map.get(x+i%width,y+Math.floor(i/width)));
    const gates=p.ents.flatMap(e=>('flag'in e&&'solid'in e&&e.solid&&typeof e.solid==='object'&&
      'active'in e.solid&&'w'in e.solid&&'h'in e.solid)?
      [{x:e.x/16,y:e.y/16,w:Number(e.solid.w)/16,h:Number(e.solid.h)/16,closed:e.solid.active,flag:e.flag}]:[]);
    return {room:p.def.id,x:q.cx/16,feet:q.bottom/16,grounded:q.onGround,wet:q.inWater,air:q.air,
      headWet:p.map.at(q.cx,q.body.y+2)===tile.WATER,clip:p.map.solidRect(q.x,q.y,q.body.w,q.body.h),
      hp:p.hp,deaths:p.save.deaths,ownsLight:p.has('light'),star:p.perk('starjump'),
      preview:adjacent?.current?.room.id??null,flash:g.settings.flashes,sound:g.settings.sfx,
      activeLighting:p.lighting,light:p.light,locked:p.lockedDoors,writes:w.__lineSlotWrites,
      saveId:p.save.saveId,flags:{...p.save.flags},visits:[...p.save.visited],coins:p.save.coins,abilities:[...p.save.abilities],
      futureRim:p.def.id===kiln?tileRect(13,0,4,1).every(t=>t===tile.SOLID):false,
      fakeRim:p.def.ents?.some(e=>e.to===rim)??false,oldRope:p.def.id===gauge&&p.ents.some(e=>'raised'in e),
      boundary:p.def.id===gauge?tileRect(0,23,1,5):p.def.id===kiln?tileRect(89,6,1,5):[],gates,
      generic:p.def.ents?.filter(e=>['save','coins','secret','boss','merchant'].includes(e.type))?.map(e=>e.type)??[]};
  },{draw,gauge:GAUGE,kiln:KILN,rim:RIM,tile:T});
}

type Axis='x'|'feet';
async function heldUntil(j:LineJourney,keys:string[],axis:Axis,dir:'less'|'more',limit:number,max=450){
  for(const key of keys)await j.page.keyboard.down(key);
  let reached;
  try{
    reached=await j.page.evaluate(({axis,dir,limit,max})=>{
      const g=(window as unknown as W).__game;
      for(let i=0;i<=max;i++){
        const p=g.scene as Play,q=p.player,x=q.cx/16,feet=q.bottom/16;
        const v=axis==='x'?x:feet;
        if(dir==='less'?v<=limit:v>=limit)return {ok:true,x,feet,air:q.air,hp:p.hp,deaths:p.save.deaths};
        if(p.hp<5||i===max)return {ok:false,x,feet,air:q.air,hp:p.hp,deaths:p.save.deaths};
        g.update();
      }
      throw Error('Missing physical input sample');
    },{axis,dir,limit,max});
  }finally{for(const key of keys)await j.page.keyboard.up(key);}
  expect(reached,JSON.stringify({keys,axis,dir,limit,reached})).toMatchObject({ok:true,hp:5,deaths:0});
  return reached;
}
async function stroke(j:LineJourney,x:number,floor:number){
  const east=(await kilnPhysical(j.page)).x<x;
  for(let n=0;n<85;n++){
    const s=await kilnPhysical(j.page);
    if(east?s.x>=x:s.x<=x)return s;
    const keys=[east?R:L];
    if(s.feet>floor+.22)keys.push(U);else if(s.feet<floor-.22)keys.push(D);
    await j.drive(keys,3);
  }
  throw Error('No physical stroke to '+x+'/'+floor+': '+JSON.stringify(await kilnPhysical(j.page)));
}
/** Pause only real ticks while under water at the old upper bell; never set oxygen or position. */
async function spendBreath(j:LineJourney,target=142){
  await j.page.keyboard.down(D);
  let witness;
  try{
    witness=await j.page.evaluate(({target,water})=>{
      const g=(window as unknown as W).__game;
      let previous=null;
      for(let n=0;n<=620;n++){
        const p=g.scene as Play,q=p.player,headWet=p.map.at(q.cx,q.body.y+2)===water;
        previous={x:q.cx/16,feet:q.bottom/16,air:q.air,headWet,hp:p.hp};
        if(q.air<=target&&headWet)return {ok:true,previous};
        if(p.hp<5)break;
        g.update();
      }
      return {ok:false,previous};
    },{target,water:T.WATER});
  }finally{await j.page.keyboard.up(D);}
  expect(witness,JSON.stringify(witness)).toMatchObject({ok:true,previous:{headWet:true,hp:5}});
  expect(witness!.previous!.air).toBeGreaterThan(0);
  console.log('165 authentic submerged oxygen reserve',JSON.stringify(witness!.previous));
}
async function bell(j:LineJourney,floor:number,lowAir=false){
  await stroke(j,17,floor+2.4);
  if(lowAir)await spendBreath(j);
  const surface=await heldUntil(j,[U],'feet','less',floor+.82);
  await j.drive([L,J],18);await j.drive([],64);
  if(floor===31&&(await kilnPhysical(j.page)).feet===28){
    // A real upward hop can catch the newly reachable upper perch. Its f28
    // one-way continuation still permits a deliberate drop to the original dry bell.
    await j.walk(14.5,.20);await dropLine(j,GAUGE,31);
  }
  await lineAt(j,GAUGE,floor);
  return surface;
}
async function leaveBell(j:LineJourney,floor:number){
  await heldUntil(j,[R],'x','more',16.4);
  await heldUntil(j,[D],'feet','more',floor+2.35);
  return stroke(j,23.5,floor+2.39);
}
export async function gaugeOldWetToUpperBell(j:LineJourney){
  await j.walk(15.5,.20);await lineAt(j,GAUGE,65);
  for(const f of [62,59])await riseLine(j,GAUGE,f);
  await heldUntil(j,[R,J],'x','more',23.3);
  expect(await kilnPhysical(j.page)).toMatchObject({room:GAUGE,wet:true,ownsLight:expect.any(Boolean)});
  await heldUntil(j,[U],'feet','less',47.8);
  await bell(j,45);await leaveBell(j,45);
  await heldUntil(j,[U],'feet','less',33.8);
  const low=await bell(j,31,true);
  expect(low.air).toBeGreaterThan(0);
  return lineAt(j,GAUGE,31);
}
export async function depleteOwnedLight(j:LineJourney){
  await j.drive([V],1900);await j.drive([],8);
  expect(await kilnPhysical(j.page)).toMatchObject({light:0,ownsLight:true,activeLighting:false,hp:5});
}
export async function groundedKilnUp(j:LineJourney,x:number){
  await j.walk(x,.20);await j.drive([],4);
  const s=await kilnPhysical(j.page);
  expect(s).toMatchObject({room:KILN,feet:11,grounded:true,wet:false,deaths:0});
  expect(s.hp).toBeGreaterThan(0);
  await j.drive([U],1);await j.drive([],3);
}

export async function gaugeBellToKilnMouth(j:LineJourney){
  await j.walk(14.5,.20);await lineAt(j,GAUGE,31);
  await riseLine(j,GAUGE,28);
  await j.walk(4.5,.22);return lineAt(j,GAUGE,28);
}
export async function enterKiln(j:LineJourney){
  await j.through([L],KILN,105);await j.drive([],24);
  return lineAt(j,KILN,11);
}
export async function leaveKiln(j:LineJourney){
  await j.walk(85.5,.22);await lineAt(j,KILN,11);
  await j.through([R],GAUGE,105);await j.drive([],24);
  return lineAt(j,GAUGE,28);
}

export const KILN_STAMP='r_kiln_fired_stamp';
type Phase='idle'|'shadow'|'intermission'|'lit'|'earned';
type TreadFoe={hp:number;dead:boolean;cx:number;cy:number;bottom:number;facing:number;state:number;windup:number;touchDamage:number};
type TreadBolt={cx:number;cy:number;vx:number;dead:boolean;touchDamage:number};
type Trial={phase:Phase;wait:number;wave:TreadFoe[];bolts:TreadBolt[]};

/** Hold references across actual game updates to distinguish finite combat kills from positive-HP cleanup. */
export function kilnBattle(page:Page,frames=0){
  return page.evaluate(({frames,stamp})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const trial=p.ents.find(e=>'phase'in e&&'wave'in e&&'bolts'in e) as unknown as Trial|undefined;
    if(!trial)throw Error('No native Kiln Trial in '+p.def.id);
    const killed=new Map<string,{id:string;phase:Phase;hp:number}>();
    const priorBolts=trial.bolts.filter(b=>!b.dead);
    let jumpCleared=false;
    for(let n=0;n<frames;n++){
      const phase=trial.phase,wave=[...trial.wave];
      g.update();
      for(const [i,e] of wave.entries())if(e.dead&&Number.isFinite(e.hp)&&e.hp<=0){
        const id=phase+':'+i;killed.set(id,{id,phase,hp:e.hp});
      }
      const q=p.player;
      if([...trial.wave,...trial.bolts].some(e=>!e.dead&&e.touchDamage>0&&Math.abs(e.cx-q.cx)<12&&q.bottom<e.cy-3))
        jumpCleared=true;
    }
    const q=p.player;
    return {phase:trial.phase,wait:trial.wait,stamp:p.save.flags[stamp]??0,
      wave:trial.wave.map(e=>({x:e.cx/16,y:e.cy/16,hp:e.hp,dead:e.dead,face:e.facing,touch:e.touchDamage,state:e.state,windup:e.windup})),
      bolts:trial.bolts.map(e=>({x:e.cx/16,y:e.cy/16,vx:e.vx,dead:e.dead,touch:e.touchDamage})),
      killed:[...killed.values()],jumpCleared,retired:priorBolts.map(e=>({dead:e.dead,touch:e.touchDamage})),
      x:q.cx/16,feet:q.bottom/16,ground:q.onGround,front:q.facing,
      mode:q.state,attackCd:p.attackCd,castCd:p.castCd,hp:p.hp,deaths:p.save.deaths,light:p.light,
      lightOn:p.lighting,flash:p.flash,toast:p.toast?.text??null,locked:p.lockedDoors};
  },{frames,stamp:KILN_STAMP});
}

export async function watchKiln(j:LineJourney,keys:readonly string[],frames=1){
  for(const key of keys)await j.page.keyboard.down(key);
  try{return await kilnBattle(j.page,frames);}
  finally{for(const key of keys)await j.page.keyboard.up(key);}
}
export async function waitKiln(j:LineJourney,ok:(s:Awaited<ReturnType<typeof kilnBattle>>)=>boolean,max=500,step=3){
  for(let n=0;n<=max;n+=step){
    const s=await kilnBattle(j.page);
    if(ok(s))return s;
    if(s.hp<=0||s.deaths)throw Error('Defeated during trial wait: '+JSON.stringify(s));
    await watchKiln(j,[],step);
  }
  throw Error('Native trial wait expired: '+JSON.stringify(await kilnBattle(j.page)));
}

/** Aim ordinary inputs only at the visible fight. Charged cast/heal spends normal meter, never a test write. */
export async function fightKiln(j:LineJourney,phase:'shadow'|'lit'){
  const killed=new Map<string,{id:string;phase:Phase;hp:number}>();
  let frames=0,minHp=5,steeredJump=false;
  for(;frames<2400;){
    const s=await kilnBattle(j.page);
    expect(s.deaths).toBe(0);expect(s.hp).toBeGreaterThan(0);
    if(s.phase!==phase){
      expect(s.phase,JSON.stringify(s)).toBe(phase==='shadow'?'intermission':'earned');
      expect(killed.size,JSON.stringify({s,frames,kills:[...killed]})).toBe(phase==='shadow'?2:1);
      return {frames,minHp,steeredJump,kills:[...killed.values()]};
    }
    const foe=s.wave.filter(e=>!e.dead).sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0];
    const bolt=s.bolts.find(e=>!e.dead&&(e.x-s.x)*e.vx<0&&Math.abs(e.x-s.x)<2.2);
    let keys:string[]=[],chunk=4;
    if(foe&&s.mode==='normal'){
      const dx=foe.x-s.x,d=Math.abs(dx),dir=dx<0?L:R,toward=s.front===Math.sign(dx);
      if((bolt||phase==='shadow'&&foe.touch>0&&d<1.8)&&s.ground){keys=[J];chunk=16;steeredJump=true;}
      else if(s.ground&&s.hp<=3&&s.x>=65&&s.x<78&&s.light>=1){keys=['KeyR'];chunk=54;}
      else if(s.ground&&toward&&s.castCd<=0&&s.light>=1&&d>=2.45&&d<9.5){keys=['KeyF'];chunk=5;}
      else if(toward&&s.attackCd<=1&&d<2.4){keys=['KeyX'];chunk=5;}
      else if(!toward&&d<2.4){keys=[dir];chunk=1;}
      else if(d>1.45&&s.x+Math.sign(dx)*.45>23&&s.x+Math.sign(dx)*.45<79){keys=[dir];chunk=d>4?12:3;}
    }
    const add=(next:Awaited<ReturnType<typeof kilnBattle>>)=>{
      for(const kill of next.killed)if(kill.phase===phase)killed.set(kill.id,kill);
      minHp=Math.min(minHp,next.hp);
    };
    add(await watchKiln(j,keys,chunk));frames+=chunk;
    if(keys.includes('KeyX')||keys.includes('KeyF')||keys.includes(J)){
      add(await watchKiln(j,[],2));frames+=2;
    }
  }
  throw Error('Real Kiln combat did not complete: '+JSON.stringify({frames,minHp,killed:[...killed],end:await kilnBattle(j.page)}));
}
