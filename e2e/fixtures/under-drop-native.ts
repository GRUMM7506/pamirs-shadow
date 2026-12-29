/** 138: observe the real Expedition scene and drive only gameplay inputs. */
import {expect,type Page} from '@playwright/test';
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

// Known authored grid locations, independent from MapView's visibility logic.
const dropGrid={x:-13,y:19,w:3,h:3},hallGrid={x:-10,y:20,w:4,h:2};
const frameGrid={x:-12,y:22,w:4,h:3},rootsGrid={x:-16,y:16,w:5,h:3};
export const dropMapCells=['1,0','2,0','1,1','2,1'];
export const hallMapCells=['0,0','1,0','2,0','3,0','0,1'];

// Sample the actual shipped MapView draw calls. Its zoom can fit a map of any
// size; never infer a room from arbitrary minimum rectangle pixel dimensions.
export async function mapEvidence(page:Page,j:WellNative,modal=false){
  const slot=modal?await j.save():null;
  if(modal){
    await j.drive(['KeyM'],2);
    await page.waitForFunction(()=>{
      const g=(window as unknown as W).__game;
      g.update();
      const p=g.scene as Play,m=p.modal;
      return !!m&&'cam'in m&&'goal'in m&&!(p as unknown as {opening:number}).opening;
    },{},{timeout:8000});
    await j.drive([],18);
    expect(await page.evaluate(()=>Number((((window as unknown as W).__game.scene as Play).modal as {t?:number}|null)?.t))).toBeGreaterThanOrEqual(18);
  }
  const result=await page.evaluate(({modal,dropGrid,hallGrid,frameGrid,rootsGrid})=>{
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
    if(!modal){
      // Мини-карта печёт комнаты в свой холст и копирует его в кадр: слушаем и эти прямоугольники,
      // иначе проверка «закрытый ход не виден» прошла бы впустую. Новый холст кадра заставляет слой перепечься.
      const protos=[CanvasRenderingContext2D.prototype,
        ...(typeof OffscreenCanvasRenderingContext2D==='undefined'?[]:[OffscreenCanvasRenderingContext2D.prototype])];
      const originals=protos.map(proto=>proto.fillRect);
      let layer=0;
      protos.forEach((proto,i)=>{proto.fillRect=function(this:CanvasRenderingContext2D,x:number,y:number,w:number,h:number){
        if(this!==target&&this.canvas.width<200&&this.canvas.height<120){layer++;
          rows.push({x,y,w,h,fill:String(this.fillStyle),alpha:this.globalAlpha});}
        originals[i]!.call(this,x,y,w,h);
      } as typeof proto.fillRect;});
      try{p.render(ctx,1);}finally{protos.forEach((proto,i)=>{proto.fillRect=originals[i] as typeof proto.fillRect;});}
      if(!layer)throw Error('The minimap layer was not observed');
      return {bridge:rows.filter(r=>r.fill==='#ff8ad0'&&(r.w===2||r.w===3)&&r.h===4).length,
        underCells:rows.filter(r=>r.fill.startsWith('rgba(226, 58, 75,')&&r.w===12&&r.h===8).length};
    }
    if(!p.modal||!('cam'in p.modal)||!('goal'in p.modal))throw Error('Native map modal did not open');
    const m=p.modal as unknown as {cw:number;ch:number;cam:{cx:number;cy:number;z:number};render:(ctx:CanvasRenderingContext2D,p:Play)=>void};
    const cw=m.cw*m.cam.z,ch=m.ch*m.cam.z;
    const ox=240-m.cam.cx*cw,oy=113-m.cam.cy*ch;
    const th=cw>=18?3:2;
    if(!(cw>0&&ch>0))throw Error('Invalid native map dimensions');
    m.render(ctx,p);
    const near=(a:number,b:number,e=.001)=>Math.abs(a-b)<e;
    const tiles=rows.filter(r=>near(r.w,cw)&&near(r.h,ch));
    const redGlow=tiles.filter(r=>r.fill==='#e23a4b'&&near(r.alpha,.09,.005));
    const body=tiles.filter(r=>near(r.alpha,1)&&/^rgba\((?:226, 58, 75|168, 140, 255|120, 100, 150),/.test(r.fill));
    const evidence=(d:{x:number;y:number;w:number;h:number})=>{
      const glow:string[]=[],paint:string[]=[],solid:string[]=[];
      let inView=true;
      for(let j=0;j<d.h;j++)for(let i=0;i<d.w;i++){
        const key=i+','+j,gx=ox+(d.x+i)*cw,gy=oy+(d.y+j)*ch;
        const bx=Math.round(ox+d.x*cw)+i*cw,by=Math.round(oy+d.y*ch)+j*ch;
        inView&&=gx+cw/2>16&&gx+cw/2<464&&gy+ch/2>24&&gy+ch/2<202;
        if(redGlow.some(r=>near(r.x,gx)&&near(r.y,gy)))glow.push(key);
        // Allow the subpixel rounding of a different rectangular origin at an
        // adjacent footprint. Mapped neutral paint in a hidden hole is a leak too.
        if(body.some(r=>near(r.x,bx,1.01)&&near(r.y,by,1.01)))paint.push(key);
        if(body.some(r=>near(r.x,bx)&&near(r.y,by)&&r.fill.startsWith('rgba(226, 58, 75,')))solid.push(key);
      }
      return {glow,paint,solid,inView};
    };
    const x=Math.round(ox-11.5*cw-th/2),y=Math.round(oy+19*ch)-2;
    const bridge=rows.filter(r=>r.fill==='#ff8ad0'&&r.x===x&&r.y===y&&r.w===th&&r.h===4).length;
    return {bridge,underCells:redGlow.length,drop:evidence(dropGrid),hall:evidence(hallGrid),
      frame:evidence(frameGrid),roots:evidence(rootsGrid),grid:{cw,ch,ox,oy}};
  },{modal,dropGrid,hallGrid,frameGrid,rootsGrid});
  if(modal){
    await j.drive(['KeyM'],2);
    expect(await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;return !p.modal&&!(p as unknown as {opening:number}).opening;})).toBe(true);
    await j.drive([],12);
    expect(await page.evaluate(()=>!((window as unknown as W).__game.scene as Play).modal)).toBe(true);
    expect(await j.save()).toEqual(slot);
  }
  return result;
}

/** Assert the specific real modal cells (and no red or neutral paint in holes). */
export async function expectUnderMap(page:Page,j:WellNative,expected:'hidden'|'drop'|'hall',bridge:boolean){
  const draw=await mapEvidence(page,j,true);
  const empty={glow:[],paint:[],solid:[],inView:true};
  const seen=(cells:string[])=>({glow:cells,paint:cells,solid:cells,inView:true});
  expect(draw).toMatchObject({
    underCells:expected==='hidden'?0:expected==='drop'?4:9,
    drop:expected==='hidden'?empty:seen(dropMapCells),hall:expected==='hall'?seen(hallMapCells):empty,
    frame:empty,
    // Positive control: ordinary Roots is a real mapped or visited chamber
    // even in the imported Drop archive with no hidden-passage receipt.
    roots:{paint:['3,0','4,0','0,1','1,1','2,1','3,1','4,1','0,2','4,2'],inView:true},
  });
  if(bridge)expect(draw.bridge).toBeGreaterThan(0);
  else expect(draw.bridge).toBe(0);
  return draw;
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
