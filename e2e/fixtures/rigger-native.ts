/** Native Card 146 controls and observations. Only a legitimate Continue sets the initial pose. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {T} from '../../src/engine/tilemap';
import {wellBoot,D,J,L,R} from './well-native';
import {stepDown,straightUp} from './measure-native';
import {hopToward} from './road-native';

type W=Window&{__game:Game};
export const crown='l_crown',rigger='l_rigger',ladder='l_ladder',beach='l_beach',threads='l_threads',sky='l_spy';
export const net='design:net',west='design:west',floatReceipt='l_rigger_float';
export const routeProof={'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,
  fann_echo_addressed:1,'design:lift':1,[west]:1};
export const worn=['coins:k_root:31,14','vessel:k_root:39,8'];
export const original={coins:73,items:worn,heartShards:1};
export const basicKit=['swim','double'] satisfies SaveData['abilities'];
export const settled={ground:true,wet:false,air:600,hp:5,deaths:0,clip:false};
export const face={crown:[73,76,33],rigger:[13,16,0],ladder:[193,196,67],beach:[209,23,27]} as const;
export const feet={old:33,upper:2,station:19} as const;
export const handleX=22.5;
export type RiggerNative=Awaited<ReturnType<typeof bootRigger>>;

export async function bootRigger(page:Page,extra:Partial<SaveData>={},lang:Lang='en'){
  const j=await wellBoot(page,{room:crown,saveId:crown,visited:['l_cave','r_sogd_names',threads,crown],
    abilities:basicKit,bosses:['nahang','bronze','dark'],coins:73,collected:[...worn],heartShards:1,
    routeGuidance:'explore',...extra,flags:{...routeProof,...extra.flags}},lang,false,{flashes:false,sfx:0,music:0});
  return {...j,page};
}

export function readRigger(page:Page,draw=false){
  return page.evaluate(({draw,crown,rigger,ladder,beach,sky,face,floatReceipt,net})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player,b=z.body;
    if(draw)g.render(1);
    const P=p.def.id;
    const row=([a,b,y]:readonly [number,number,number])=>Array.from({length:b-a+1},(_,i)=>p.map.get(a+i,y));
    const col=([x,a,b]:readonly [number,number,number])=>Array.from({length:b-a+1},(_,i)=>p.map.get(x,a+i));
    const view=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
    const knot=p.ents.find(e=>'seated'in e&&typeof e.seated==='boolean'&&'pullPx'in e&&typeof e.pullPx==='number') as
      {seated:boolean;pullPx:number}|undefined;
    const floatPost=p.ents.find(e=>e.x===77*16&&e.y===32*16&&'placed'in e&&typeof e.placed==='function');
    // Sample only the model's suspended bobber pixels, not the permanent support.
    let floatPaint:boolean|null=null;
    if(floatPost&&draw){
      const c=new OffscreenCanvas(96,96).getContext('2d')!;
      floatPost.render(c as unknown as CanvasRenderingContext2D,p,40,40);
      floatPaint=c.getImageData(53,45,5,10).data.some((value,i)=>i%4===3&&value>0);
    }
    const ownedCrane=p.def.ents?.filter(e=>e.type==='upperPierCrane').map(e=>({x:e.x,y:e.y}))??[];
    return {room:P,x:z.cx/16,feet:z.bottom/16,ground:z.onGround,hp:p.hp,deaths:p.save.deaths,wet:z.inWater,air:z.air,dash:z.dashT,
      clip:p.map.solidRect(b.x,b.y,b.w,b.h),shape:p.def.footprint?.join('/'),checkpoint:p.save.saveId,slotRoom:p.save.room,
      flags:{...p.save.flags},net:p.save.flags[net]??0,float:p.save.flags[floatReceipt]??0,coins:p.save.coins,items:[...p.save.collected],
      heartShards:p.save.heartShards,visits:[...p.save.visited],abilities:[...p.save.abilities],
      flashes:g.settings.flashes,sfx:g.settings.sfx,lang:g.settings.lang,lit:p.lighting,preview:view,t:p.time,
      knot:knot?{seated:knot.seated,pull:knot.pullPx}:null,floatPaint,oldCrane:ownedCrane,oldLakeVisits:p.save.visited.filter(id=>[ladder,beach,sky].includes(id)),
      mouth:P===crown?row(face.crown):P===rigger?row(face.rigger):[],
      oldLadder:P===crown?row(face.ladder):[],oldBeach:P===crown?col(face.beach):[],
      gates:p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.flag==='string'&&!!e.solid&&typeof e.solid==='object'&&'active'in e.solid?
        [{flag:e.flag,closed:e.solid.active}]:[]),
      toast:p.toast?.raw??p.toast?.text??null,
    };
  },{draw,crown,rigger,ladder,beach,sky,face,floatReceipt,net});
}

export async function reachCrane(j:RiggerNative){
  await j.walk(70.5,.24);await j.drive([],12);
  expect(await readRigger(j.page,true)).toMatchObject({room:crown,feet:33,...settled,oldCrane:[{x:70,y:32}]});
}
export async function riggerHatch(j:RiggerNative){
  await j.walk(74.5,.24);await j.drive([],12);
  expect(await readRigger(j.page,true)).toMatchObject({room:crown,feet:33,...settled,mouth:Array(4).fill(T.ONEWAY)});
}
export async function downToRigger(j:RiggerNative,plain=false){
  await j.through(plain?[D]:[D,J],rigger,95);await j.drive([],17);
  const r=await readRigger(j.page,true);
  expect(r).toMatchObject({room:rigger,feet:2,...settled,shape:'1/1',mouth:Array(4).fill(T.EMPTY)});
  return r;
}
export async function toRiggerHandle(j:RiggerNative,x=handleX){
  for(const f of [5,8,11,14,17])await stepDown(j,rigger,f);
  await j.walk(x,.21);await j.drive([],13);
  await j.stand(rigger,19);
}
export async function fromRiggerHandle(j:RiggerNative,pace:'normal'|'dash'='normal'){
  if(pace==='dash'){
    const before=await readRigger(j.page);
    await j.drive([L,'KeyC'],1);const rush=await readRigger(j.page);
    expect(rush).toMatchObject({room:rigger,feet:19,hp:5,deaths:0});
    expect(rush.dash).toBeGreaterThan(0);
    expect(rush.x).toBeLessThan(before.x);
    await j.drive([L],8);await j.drive([],14);
  }
  await j.walk(18.9,.23);
  await hopToward(j.page,j,rigger,15.5,17);
  await j.walk(14.5,.25);
  for(const f of [14,11,8,5,2])await straightUp(j,rigger,f);
}
export async function backToCrown(j:RiggerNative){
  await j.stand(rigger,2);
  await j.through([J],crown,75);await j.drive([],60);
  const r=await readRigger(j.page,true);
  expect(r).toMatchObject({room:crown,feet:33,...settled,oldCrane:[{x:70,y:32}]});
  expect(r.x).toBeGreaterThan(73);
  expect(r.x).toBeLessThan(77);
  return r;
}
export async function actualCraneRails(j:RiggerNative){
  await j.walk(74.5,.24);await j.stand(crown,33);
  await straightUp(j,crown,30);
  await j.walk(76,.24);await j.drive([R,J],14);await j.drive([],40);await j.stand(crown,27);
  await j.walk(77.5,.25);
  await j.drive([L,J],10);await j.drive([],40);await j.stand(crown,25);
  await j.drive([R,J],16);await j.drive([],40);await j.stand(crown,23);
}
