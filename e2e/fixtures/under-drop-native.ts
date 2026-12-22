/** 138: observe the real Expedition scene and drive only gameplay inputs. */
import {type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {ROOTS_PURSE,ROOTS_SECRET} from '../../src/world/fann-roots';
import {latch,roots} from './bolt-native';
import {glowBoot,maze} from './glow-native';
import {stepDown,straightUp} from './measure-native';
import {D,J,type WellNative} from './well-native';

export {roots,maze,latch,ROOTS_PURSE,ROOTS_SECRET};
export const drop='x_drop',hall='x_hall',frame='x_frame';
export const discovery='pass:k_root|x_drop@y19,-345';
export const dry={hp:5,air:600,ground:true,wet:false,deaths:0};
export const keep='historic:independent-under-slot-item';
type W=Window&{__game:Game};

export async function bootUnder(page:Page,room=maze,options:Partial<SaveData>={}){
  const j=await glowBoot(page,room,{visited:[room],coins:41,collected:[keep],...options,
    flags:{'map:caves':1,'map:under':1,'map:secrets':1,'fixture:unrelated':9,...options.flags}});
  await j.boot();
  return j;
}

export function underRead(page:Page,render=false){
  return page.evaluate(({render,drop,roots,hall,frame,discovery,tile,rootSecret})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
    if(render)g.render(1);
    const current=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current;
    const row=(x:number,y:number)=>Array.from({length:4},(_,i)=>p.map.get(x+i,y));
    const col=(x:number,y:number)=>Array.from({length:5},(_,i)=>p.map.get(x,y+i));
    const mobs=p.ents.flatMap(e=>e.enemy&&!e.dead&&'windup'in e?[{
      x:e.cx/16,y:e.cy/16,foot:(e.y+e.h)/16,w:e.w,h:e.h,tell:Number(e.windup),state:'state'in e?Number(e.state):null,
      visible:e.cx>=p.cam.x&&e.cx<=p.cam.x+p.cam.viewW&&e.cy>=p.cam.y&&e.cy<=p.cam.y+p.cam.viewH,
    }]:[]);
    const glows=(p as unknown as {layers:{glows:readonly {x:number;y:number}[]}}).layers.glows;
    return {room:p.def.id,x:z.cx/16,feet:z.bottom/16,ground:z.onGround,wet:z.inWater,air:z.air,hp:p.hp,deaths:p.save.deaths,
      deathT:p.deathT,respawnT:p.respawnT,clip:p.map.touches(z.x,z.y,z.body.w,z.body.h,tile),lit:p.lighting,cover:p.fakeAlpha,
      coins:p.save.coins,checkpoint:p.save.saveId,collected:[...p.save.collected],abilities:[...p.save.abilities],
      flags:{...p.save.flags},visits:[...p.save.visited],known:p.save.visited.includes(drop),hidden:p.def.secret===true,
      preview:current?.room.id??null,pass:p.save.flags[discovery]??0,
      passKeys:Object.keys(p.save.flags).filter(k=>k.startsWith('pass:')&&k.includes(drop)).sort(),
      inaccessible:[hall,frame].filter(id=>p.save.visited.includes(id)),
      face:p.def.id===roots?row(133,50):p.def.id===drop?row(43,0):null,
      hall:p.def.id===drop?col(89,23):null,frame:p.def.id===drop?row(73,50):null,
      veilDecoGlows:p.def.id===roots?glows.filter(l=>l.x/16>=133&&l.x/16<137&&l.y/16>=45&&l.y/16<51).length:null,
      mobs,shots:p.ents.filter(e=>!e.dead&&'friendly'in e&&'grav'in e&&e.w===6).length,rootSecret:p.save.collected.includes(rootSecret),
      sense:p.save.equipped.includes('sense'),
      senseGlints:p.parts.life.reduce((n,life,i)=>n+Number(life>0&&p.parts.colors[p.parts.col[i]!]=== '#7dffb0'),0),
      roomShape:p.def.footprint?.join('/')??null,
      authoredKinds:p.def.ents?.filter(e=>e.type==='enemy').map(e=>e.kind)??[]};
  },{render,drop,roots,hall,frame,discovery,tile:T.SOLID,rootSecret:ROOTS_SECRET});
}

export async function throughRoots(j:WellNative){
  await j.stand(maze,28);
  await j.walk(109.5,.22);
  for(const f of [31,34,37,40])await stepDown(j,maze,f);
  await j.walk(107.35,.22);
  await stepDown(j,maze,43);
  await j.walk(74.55,.22);
  for(const f of [46,49])await stepDown(j,maze,f);
  await j.through([D],roots,125);
  await j.drive([],15);
  await j.stand(roots,2);
  await j.walk(104.55,.22);
  for(const f of [5,8,11,14,17,20,23,26,28])await stepDown(j,roots,f);
}

export async function approachDrop(j:WellNative){
  await j.walk(131.45,.22);
  for(const f of [31,34,37,40,43,46,48])await stepDown(j,roots,f);
  await j.walk(134.5,.22);
  return j.stand(roots,48);
}

export async function enterDrop(j:WellNative){
  await j.through([D,J],drop,110);
  await j.drive([],16);
  return j.stand(drop,2);
}

export async function downToRed(j:WellNative){
  await j.walk(44.55,.23);
  for(const f of [5,8,11,14,17,20,23])await stepDown(j,drop,f);
}

export async function upToHatch(j:WellNative){
  await j.walk(44.55,.23);
  for(const f of [20,17,14,11,8,5,2])await straightUp(j,drop,f);
}

// Native draw calls, sampled on a disposable canvas. This compares the actual
// minimap bridge and modal cells, not a parallel map visibility implementation.
export async function mapEvidence(page:Page,j:WellNative,modal=false){
  if(modal){
    await j.drive(['KeyM'],2);
    await page.waitForFunction(()=>{
      const g=(window as unknown as W).__game;
      g.update();
      const m=(g.scene as Play).modal;
      return !!m&&'cam'in m&&'goal'in m&&'t'in m&&Number(m.t)>5;
    },{},{timeout:8000});
  }
  const result=await page.evaluate(modal=>{
    const p=(window as unknown as W).__game.scene as Play;
    const el=document.createElement('canvas');
    el.width=960;el.height=540;
    const target=el.getContext('2d')!;
    const rows:{x:number;y:number;w:number;h:number;fill:string;alpha:number}[]=[];
    const ctx=new Proxy(target,{
      get(t,k){
        if(k==='fillRect')return (x:number,y:number,w:number,h:number)=>{
          rows.push({x,y,w,h,fill:String(t.fillStyle),alpha:t.globalAlpha});
          t.fillRect(x,y,w,h);
        };
        const v=Reflect.get(t,k,t);
        return typeof v==='function'?v.bind(t):v;
      },
      set(t,k,v){return Reflect.set(t,k,v,t);},
    });
    if(modal){
      if(!p.modal||!('cam'in p.modal)||!('goal'in p.modal))throw Error('Native map modal did not open');
      p.modal.render(ctx,p);
    }else p.render(ctx,1);
    return {bridge:rows.filter(r=>r.fill==='#ff8ad0'&&(r.w===2||r.w===3)&&r.h===4).length,
      underCells:rows.filter(r=>(modal?r.fill==='#e23a4b'&&Math.abs(r.alpha-.09)<.005:r.fill.startsWith('rgba(226, 58, 75,'))&&r.w>8&&r.h>4).length};
  },modal);
  if(modal){
    await j.drive(['KeyM'],2);await j.drive([],12);
    await page.waitForFunction(()=>!((window as unknown as W).__game.scene as Play).modal,{},{timeout:8000});
  }
  return result;
}

/** Hold real inputs and stop the native clock on the first actionable tell. */
export async function untilTell(j:WellNative&{page:Page},controls:string[],height:number,tell:number,limit:number){
  for(const key of controls)await j.page.keyboard.down(key);
  try{
    const result=await j.page.evaluate(({height,tell,limit})=>{
      const g=(window as unknown as W).__game,p=g.scene as Play;
      const target=p.ents.find(e=>e.enemy&&!e.dead&&e.h===height&&'windup'in e);
      if(!target||!('windup'in target))throw Error('The native enemy is absent');
      let tick=0;
      while(tick<limit&&target.windup!==tell){g.update();tick++;}
      return {x:p.player.cx/16,f:p.player.bottom/16,hp:p.hp,tell:Number(target.windup),tick,enemyX:target.cx/16};
    },{height,tell,limit});
    if(result.tell!==tell)throw Error('Native enemy did not signal: '+JSON.stringify(result));
    return result;
  }finally{for(const key of controls)await j.page.keyboard.up(key);}
}

/** Continuous native walking to a threshold, with no reactive backwards correction. */
export async function walkDropEast(page:Page,x:number,frames=150){
  await page.keyboard.down('ArrowRight');
  try{
    const reached=await page.evaluate(({x,frames})=>{
      const g=(window as unknown as W).__game,p=g.scene as Play;
      let shots=0;
      for(let tick=0;tick<frames&&p.player.cx/16<x;tick++){
        g.update();
        shots=Math.max(shots,p.ents.filter(e=>!e.dead&&'friendly'in e&&'grav'in e&&e.w===6).length);
      }
      return {x:p.player.cx/16,hp:p.hp,shots};
    },{x,frames});
    if(reached.x<x)throw Error('Could not physically reach eastern toe '+JSON.stringify(reached));
    return reached;
  }finally{await page.keyboard.up('ArrowRight');}
}
