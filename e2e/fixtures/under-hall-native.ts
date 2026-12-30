/** 139: real input and read-only observations for the unpublished Under Hall. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Lang} from '../../src/game/settings';
import type {SaveData} from '../../src/game/save';
import type {SavePoint} from '../../src/game/entities/items';
import {D,L,R,U,wellBoot,type WellNative} from './well-native';
import {drop,hall,frame,keep,latch,roots,discovery} from './under-drop-native';

export {drop,hall,frame,keep,latch,roots,discovery};
export const stage='x_stage',mouth='k_entry',purse='coins:x_hall:31,7';
export const safe={hp:5,ground:true,clip:false,wet:false,air:600,deathT:0,respawnT:0};
type W=Window&{__game:Game};
type NativePurse=Play['ents'][number]&{key:string;revealed?:(p:Play)=>boolean};

export async function hallBoot(page:Page,from=roots,options:Partial<SaveData>={},lang:Lang='ru'){
  const j=await wellBoot(page,{room:from,saveId:from,coins:41,collected:[keep],abilities:[],
    bosses:['nahang','bronze'],routeGuidance:'explore',visited:[from],...options,
    flags:{'sogd_public:open':1,'map:caves':1,'map:under':1,'map:secrets':1,'fixture:unrelated':9,...options.flags}},lang,false,{flashes:false});
  await j.boot();
  return {...j,page};
}
export type HallNative=Awaited<ReturnType<typeof hallBoot>>;

export function hallRead(page:Page,render=false){
  return page.evaluate(({render,hall,drop,frame,stage,purse,tile})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player,f=(z.y+z.body.h)/16;
    if(render)g.render(1);
    const adjacent=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
    const sp=p.ents.find((e):e is SavePoint=>'sitting'in e&&'steam'in e&&'saveId'in e);
    const mod=p.modal as unknown as {sel?:number;t?:number;sp?:SavePoint;items?:(p:Play)=>string[];stops?:{id:string}[]}|null;
    const coins=p.ents.find(e=>!e.dead&&'key' in e&&e.key===purse) as NativePurse|undefined;
    const reward=!coins||!render?null:(()=>{
      const c=new OffscreenCanvas(96,96).getContext('2d')!;
      let glow=0;
      coins.lights(new Proxy(p,{get:(target,k)=>k==='lightLayer'?{add:()=>{glow++;}}:Reflect.get(target,k,target)}));
      coins.render(c as unknown as CanvasRenderingContext2D,p,48,48);
      return {x:coins.cx/16,y:coins.cy/16,paint:c.getImageData(0,0,96,96).data.some((a,i)=>i%4===3&&a>0),
        glow,revealed:coins.revealed?.(p)??true};
    })();
    const row=(x:number,y:number)=>Array.from({length:4},(_,i)=>p.map.get(x+i,y));
    const col=(x:number,y:number)=>Array.from({length:5},(_,i)=>p.map.get(x,y+i));
    const mob=p.ents.filter(e=>e.enemy&&!e.dead).map(e=>({
      x:e.cx/16,y:e.cy/16,w:e.w,h:e.h,state:'state'in e?Number(e.state):null,tell:'windup'in e?Number(e.windup):null,
      visible:e.cx>=p.cam.x&&e.cx<=p.cam.x+p.cam.viewW&&e.cy>=p.cam.y&&e.cy<=p.cam.y+p.cam.viewH,
    }));
    return {room:p.def.id,x:z.cx/16,feet:f,ground:z.onGround,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),
      wet:z.inWater,air:z.air,hp:p.hp,deaths:p.save.deaths,deathT:p.deathT,respawnT:p.respawnT,hits:p.hitsTaken,
      state:z.state,bodyCenter:z.cx,flashes:g.settings.flashes,canvasW:(document.getElementById('game') as HTMLCanvasElement).width,
      roomShape:p.def.footprint?.join('/')??null,coins:p.save.coins,collected:[...p.save.collected],abilities:[...p.save.abilities],
      flags:{...p.save.flags},visits:[...p.save.visited],checkpoint:p.save.saveId,hidden:p.def.secret===true,adjacent,
      coal:sp?{id:sp.saveId,x:sp.cx/16,f:(sp.y+sp.h)/16,sitting:sp.sitting,cx:sp.cx}:null,
      tea:mod?.sp?.sitting&&typeof mod.items==='function'?mod.items(p):[],selected:mod?.sel??null,t:mod?.t??0,
      stops:mod?.stops?.map(s=>s.id)??[],modal:!!mod,reward,got:p.save.collected.includes(purse),
      lit:p.lighting,senseGlints:p.parts.life.reduce((n,life,i)=>n+Number(life>0&&p.parts.colors[p.parts.col[i]!]=== '#7dffb0'),0),
      hallWest:p.def.id===hall?col(0,6):null,dropEast:p.def.id===drop?col(89,23):null,
      futureStage:p.def.id===hall?col(119,6).every(v=>v===tile):null,
      futureFrame:p.def.id===hall?row(13,33).every(v=>v===tile):null,
      frameAperture:p.def.id===hall?row(13,33):null,
      frameGate:p.def.id===hall?p.map.solids.find(s=>s.x===13*16&&s.y===33*16&&s.w===4*16&&s.h===16)?.active??null:null,
      futureVisits:p.save.visited.filter(id=>id===stage||id===frame),mob,
      shots:p.ents.flatMap(e=>!e.dead&&'friendly'in e&&'grav'in e&&e.w===6&&'color'in e?[String(e.color)]:[])};
  },{render,hall,drop,frame,stage,purse,tile:T.SOLID});
}
export type HallState=Awaited<ReturnType<typeof hallRead>>;

export async function nativeUntil(j:HallNative,input:string[],accept:(s:HallState)=>boolean,limit=135,batch=2){
  let view=await hallRead(j.page);
  for(let i=0;i<limit&&!accept(view);i+=batch){
    await j.drive(input,batch);
    view=await hallRead(j.page);
  }
  expect(accept(view),JSON.stringify(view)).toBe(true);
  return view;
}

export async function restAtBed(j:HallNative){
  const station=(await hallRead(j.page)).coal;
  expect(station,'real samovar entity').not.toBeNull();
  await j.walk(station!.x,.22);await j.drive([],8);
  await j.drive([U],1);
  const s=await nativeUntil(j,[],v=>v.tea.length>0&&v.t>=12,120);
  expect(s).toMatchObject({state:'sit',coal:{sitting:true},checkpoint:s.room,...safe});
  expect(s.bodyCenter).toBeCloseTo(station!.cx-10,0);
  expect(await j.save()).toMatchObject({room:s.room,saveId:s.room});
  return s;
}

export async function travelList(j:HallNative){
  const current=await hallRead(j.page),index=current.tea.indexOf('В путь');
  expect(index,'eligible native road item in seated menu').toBeGreaterThanOrEqual(0);
  if(current.selected===null)throw Error('Native tea menu is not selected');
  for(let i=current.selected;i!==index;i+=i<index?1:-1){
    await j.drive([i<index?D:U],1);await j.drive([],2);
  }
  await j.drive(['Enter'],1);await j.drive([],12);
  return nativeUntil(j,[],s=>s.stops.length>0&&s.t>=11,120);
}

export async function travelTo(j:HallNative,to:string){
  const s=await travelList(j),i=s.stops.indexOf(to);
  expect(i).toBeGreaterThanOrEqual(0);
  if(s.selected===null)throw Error('Native travel menu is not selected');
  for(let n=s.selected;n!==i;n+=n<i?1:-1){await j.drive([n<i?D:U],1);await j.drive([],2);}
  await j.drive(['Enter'],1);await j.drive([],30);
  return nativeUntil(j,[],r=>r.room===to&&r.ground,130);
}
export async function standFromBed(j:WellNative){
  await j.drive(['Escape'],1);await j.drive([],9);
}
export async function walkingCross(j:WellNative,dir:typeof L|typeof R,dest:string,max=250){
  await j.through([dir],dest,max);
  await j.drive([],20);
}

/** Look for the shared atlas seam in the real MapView draw list, not a second map model. */
export async function hallMapStroke(j:HallNative){
  await j.drive(['KeyM'],2);
  await j.page.waitForFunction(()=>{
    const g=(window as unknown as W).__game;
    g.update();
    const m=(g.scene as Play).modal;
    return !!m&&'cam'in m&&'goal'in m&&'t'in m&&Number(m.t)>5;
  },{},{timeout:10000});
  const evidence=await j.page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const m=p.modal as unknown as {cw:number;ch:number;cam:{cx:number;cy:number;z:number};render:(ctx:CanvasRenderingContext2D,p:Play)=>void};
    const target=document.createElement('canvas').getContext('2d')!;
    const cw=m.cw*m.cam.z,ch=m.ch*m.cam.z;
    const ox=240-m.cam.cx*cw,oy=113-m.cam.cy*ch,th=cw>=18?3:2;
    const x=Math.round(ox-10*cw)-2,y=Math.round(oy+20.5*ch-th/2);
    const paint:string[]=[];
    const c=new Proxy(target,{
      get(t,k){
        if(k==='fillRect')return (l:number,b:number,w:number,h:number)=>{
          if(l===x&&b===y&&w===4&&h===th)paint.push(String(t.fillStyle));
          t.fillRect(l,b,w,h);
        };
        const v=Reflect.get(t,k,t);
        return typeof v==='function'?v.bind(t):v;
      },
      set(t,k,v){return Reflect.set(t,k,v,t);},
    });
    m.render(c,p);
    return paint;
  });
  await j.drive(['KeyM'],2);await j.drive([],12);
  await j.page.waitForFunction(()=>!((window as unknown as W).__game.scene as Play).modal,{},{timeout:8000});
  return evidence;
}

/** Observe a new actual projectile so a stale previous red cannot end the bait. */
export function awaitNewRed(j:HallNative,limit=250){
  return j.page.evaluate(limit=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const isRed=(e:Play['ents'][number])=>!e.dead&&'friendly'in e&&'color'in e&&e.color==='#e23a4b'&&e.w===6;
    const old=new Set(p.ents.filter(isRed));
    const seen=()=>p.ents.some(e=>isRed(e)&&!old.has(e));
    let frames=0;
    while(!seen()&&frames<limit&&p.hp===5){g.update();frames++;}
    return {red:seen(),hp:p.hp,frames};
  },limit);
}
export async function hallWalkWest(j:HallNative,to:number,max=220){
  await j.page.keyboard.down(L);
  try{
    const s=await j.page.evaluate(({to,max})=>{
      const g=(window as unknown as W).__game,p=g.scene as Play;
      for(let i=0;i<max&&p.player.cx/16>to;i++)g.update();
      return {x:p.player.cx/16,hp:p.hp,room:p.def.id};
    },{to,max});
    expect(s).toMatchObject({room:hall,hp:5});
    expect(s.x).toBeLessThanOrEqual(to);
    return s;
  }finally{await j.page.keyboard.up(L);}
}
