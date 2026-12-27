/** Побочные истории: обычное «Продолжить», затем только клавиши или касания. */
import {expect,type Page} from '@playwright/test';
import type {Loop} from '../../src/engine/loop';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import type {Line} from '../../src/ui/dialog';
import type {FannWindow} from '../fann-input';
import {D,J,L,R,U,V,wellBoot,type WellNative} from './well-native';

type W=Window&{__game:Game;__loop:Loop};
export const DASH='KeyC',HIT='KeyX';
export const YARD='c_night_yard',SCAN='c_rating_scan',LAMPS='c_lamplighters_yard',LAUNDRY='c_laundry_walkways',BRIDGE='c_service_bridge';
/** Обязательная четвёртая линия уже закончена её собственными механизмами. */
export const lineFourDone={c_rating_start:1,c_rating_report:1,c_rating_gate:1,c_rating_wheel:1,c_service_bridge_hatch:1,
  c_address_return:1,c_house_lit:1,'boss:serpent':1,'talk:expedition:sixth':1};

export function readQuest(page:Page){
  return page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,q=p.player;
    const modal=p.modal as unknown as {i?:number;script?:Line[]}|null;
    const part=(name:string)=>p.ents.find(e=>'part'in e&&e.part===name) as unknown as {cx:number;lift?:number}|undefined;
    return {room:p.def.id,x:q.cx/16,feet:q.bottom/16,ground:q.onGround,wet:q.inWater,state:q.state,hp:p.hp,deaths:p.save.deaths,
      coins:p.save.coins,flags:{...p.save.flags},abilities:[...p.save.abilities],lang:g.settings.lang,
      modal:!!p.modal,line:modal?.i??null,who:modal?.script?.[modal.i??0]?.who??null,words:modal?.script?.map(l=>l.text)??[],
      names:modal?.script?.map(l=>l.speakerName??null)??[],
      toast:p.toast?.raw??p.toast?.text??null,note:p.questNote?{head:p.questNote.head,name:p.questNote.name}:null,
      wheel:part('wheel')?part('wheel')!.cx/16:null,west:part('west')?.lift??null,east:part('east')?.lift??null,
      foes:p.ents.filter(e=>e.enemy&&!e.dead).map(e=>[Math.round(e.cx/16*10)/10,Math.round((e.y+e.h)/16*10)/10])};
  });
}
export type QuestState=Awaited<ReturnType<typeof readQuest>>;

/** Дочитать разговор кнопкой. `stopAt` останавливает чтение на этой реплике, не доходя до конца. */
export async function readOut(page:Page,j:WellNative,stopAt?:number):Promise<string[]>{
  let words:string[]=[];
  for(let i=0;i<60;i++){
    const s=await readQuest(page);
    if(!s.modal)return words;
    words=s.words;
    if(stopAt!==undefined&&s.line===stopAt)return words;
    await j.drive([],9);await j.drive(['Enter'],1);
  }
  throw Error('Dialogue did not finish: '+JSON.stringify(await readQuest(page)));
}
export async function press(page:Page,j:WellNative,key=U,rest=8):Promise<QuestState>{
  await j.drive([],3);await j.drive([key],2);await j.drive([],rest);
  return readQuest(page);
}
/** Настоящая опора под ногами. Живой дрон вправе задеть курьера; смерть или падение маршрут прерывают. */
export async function footing(j:WellNative,room:string,bottom:number){
  const s=await j.state();
  expect(s,JSON.stringify(s)).toMatchObject({room,bottom,grounded:true,wet:false,deaths:0});
  return s;
}
/** Подпрыгнуть с удержанием к соседней ступени. */
export async function step(j:WellNative,room:string,feet:number,x?:number){
  if(x!==undefined)await j.walk(x,.24);
  await j.drive([J],33);await j.drive([],20);
  return footing(j,room,feet);
}
export async function drop(j:WellNative,room:string,feet:number){
  await j.drive([D,J],2);await j.drive([],30);
  return footing(j,room,feet);
}

export const ratingBoot=(page:Page,extra:Partial<SaveData>={},lang:Lang='ru')=>wellBoot(page,{
  room:LAMPS,saveId:LAMPS,coins:41,abilities:['dash'],bosses:['serpent'],
  visited:['c_roof','c_metro','c_lantern_stair',LAMPS,LAUNDRY,YARD,SCAN,'c_rating_ramp',BRIDGE,'c_address_storehouse'],
  ...extra,flags:{...lineFourDone,...extra.flags}},lang);

/** Дождаться живого противника на расстоянии удара и победить его обычными ударами. */
export async function clearAhead(page:Page,j:WellNative,range=6){
  let idle=0;
  for(let i=0;i<260;i++){
    const s=await readQuest(page),near=s.foes.map(([x,y])=>({dx:x!-s.x,dy:y!-s.feet}))
      .filter(f=>Math.abs(f.dx)<range&&Math.abs(f.dy)<4).sort((a,b)=>Math.abs(a.dx)-Math.abs(b.dx))[0];
    if(!near)return s;
    const side=near.dx<0?L:R;
    if(Math.abs(near.dx)<2.3&&near.dy>-1.9&&near.dy<1.3){await j.drive([side],1);await j.drive([HIT],2);await j.drive([],9);idle=0;}
    else if(Math.abs(near.dy)<1.3&&Math.abs(near.dx)>2.6&&++idle>12)await j.drive([side],3);
    else await j.drive([],2);
  }
  throw Error('Foe is still ahead: '+JSON.stringify(await readQuest(page)));
}

/** Разбег, прыжок и рывок через провал; приземление проверяется по настоящему полу. */
export async function leap(j:WellNative,room:string,dir:typeof L|typeof R,from:number,feet=11){
  await j.walk(from,.16);await footing(j,room,feet);
  await j.drive([dir,J],30);await j.drive([dir],6);await j.drive([dir,DASH],10);await j.drive([dir],10);
  await j.drive([],26);
  return footing(j,room,feet);
}
export async function lampsToYard(j:WellNative){
  await j.walk(15.4,.3);await j.drive([],14);await footing(j,LAMPS,12);
  await j.drive([R,J],7);await j.drive([R],16);await j.drive([],22);
  await footing(j,LAMPS,11);
  await j.through([R],LAUNDRY,200);await j.drive([],10);
  await leap(j,LAUNDRY,R,8.9);
  await j.through([R],YARD,200);await j.drive([],10);await footing(j,YARD,11);
}
export async function yardToScan(page:Page,j:WellNative){
  await leap(j,YARD,R,8.9);
  await j.walk(21.5,.24);
  for(const f of [14,17,20,23,26])await drop(j,YARD,f);
  await j.walk(20.5,.16);await drop(j,YARD,29);
  await clearAhead(page,j,8);
  await j.walk(15,.3);await j.drive([],20);await footing(j,YARD,32);
  await j.drive(['ArrowDown',J],2);
  await j.through([],SCAN,90);await j.drive([],30);
  for(let i=0;i<6;i++){
    const s=await readQuest(page);
    if(s.feet===11)break;
    await j.drive(['ArrowDown',J],2);await j.drive([],30);
  }
  await footing(j,SCAN,11);
}
export async function scanToYard(page:Page,j:WellNative){
  await j.walk(45,.3);await footing(j,SCAN,11);
  await step(j,SCAN,9,44.8);
  await j.drive([R,J],24);await j.drive([R],6);await j.drive([],22);await footing(j,SCAN,6);
  await j.drive([L,J],24);await j.drive([L],6);await j.drive([],22);await footing(j,SCAN,3);
  await j.walk(44.8,.3);
  await j.through([J],YARD,70);await j.drive([],24);await footing(j,YARD,32);
  await clearAhead(page,j,8);await j.walk(15.6,.25);
  await j.drive([R,J],26);await j.drive([R],6);await j.drive([],22);await footing(j,YARD,29);
  await j.walk(20.4,.2);
  await step(j,YARD,26);
  await j.walk(21.5,.24);
  for(const f of [23,20,17,14,11])await step(j,YARD,f);
}

/**
 * Те же маршруты на телефоне: каждая «клавиша» — настоящий палец Chromium на стике или кнопке.
 * Клавиатура после загрузки слота не используется, это проверяет журнал событий.
 */
export async function touchRunner(page:Page,j:WellNative):Promise<WellNative>{
  const cdp=await page.context().newCDPSession(page);
  const fingers=new Map<string,{id:number;x:number;y:number}>();
  const ids:Record<string,number>={stick:1,jump:2,dash:3,attack:4,light:5,tap:6};
  const buttons:Record<string,string>={[J]:'jump',[DASH]:'dash',[HIT]:'attack',[V]:'light'};
  const point=(kind:string,dx=0,dy=0)=>page.evaluate(({kind,dx,dy})=>{
    const w=window as unknown as FannWindow,v=w.__view(),box=document.getElementById('game')!.getBoundingClientRect();
    const b=kind==='stick'?null:w.__touch.buttons().find(b=>b.id===kind);
    if(kind!=='stick'&&!b)throw Error('Missing touch button: '+kind);
    const x=b?b.x:64+dx,y=b?b.y:v.h-v.it-v.ib-55+dy,u=(x+v.il)/v.w,h=(y+v.it)/v.h;
    return v.rot?{x:box.right-h*box.width,y:box.top+u*box.height}:{x:box.left+u*box.width,y:box.top+h*box.height};
  },{kind,dx,dy});
  const send=(type:'touchStart'|'touchMove'|'touchEnd')=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...fingers.values()]});
  const press=async(keys:readonly string[])=>{
    const dx=(keys.includes(R)?43:0)-(keys.includes(L)?43:0),dy=(keys.includes(D)?43:0)-(keys.includes(U)?43:0);
    if(dx||dy){
      fingers.set('stick',{id:ids.stick!,...await point('stick')});await send('touchStart');
      fingers.set('stick',{id:ids.stick!,...await point('stick',dx,dy)});await send('touchMove');
    }
    for(const key of keys){
      const name=buttons[key];
      if(name){fingers.set(name,{id:ids[name]!,...await point(name)});await send('touchStart');}
    }
  };
  const arrows=[L,R,U,D],aim=(keys:readonly string[])=>arrows.filter(k=>keys.includes(k)).join();
  let held:string[]=[];
  const hold=async(keys:string[])=>{
    // Отпускается только нужный палец; удержанный прыжок не прерывается сменой стика.
    const turned=aim(keys)!==aim(held),gone=[...fingers.keys()].filter(name=>
      name==='stick'?turned:!keys.some(k=>buttons[k]===name));
    for(const name of gone)fingers.delete(name);
    if(gone.length)await send(fingers.size?'touchMove':'touchEnd');
    await press(keys.filter(k=>arrows.includes(k)?turned:!held.includes(k)));
    held=[...keys];
  };
  const drive=async(keys:string[],frames:number,destination?:string)=>{
    await hold(keys.filter(k=>k!=='Enter'));
    if(keys.includes('Enter')){
      // Реплики листает обычное касание экрана.
      const box=(await page.locator('#game').boundingBox())!;
      await page.touchscreen.tap(box.x+box.width*.62,box.y+box.height*.28);
      return j.drive([],Math.max(frames,3),destination);
    }
    return j.drive([],frames,destination);
  };
  const through:WellNative['through']=async(keys,to,frames=180)=>{
    const air=await drive(keys,frames,to);await drive([],1);
    const s=await j.state();expect(s,JSON.stringify(s)).toMatchObject({room:to,deaths:0});
    expect(air).toBeGreaterThan(0);return s;
  };
  const walk:WellNative['walk']=async(x,tolerance=.22)=>{
    for(let i=0;i<46;i++){
      const s=await j.state();
      if(Math.abs(x-s.x)<tolerance)return s;
      await drive([s.x<x?R:L],Math.max(1,Math.min(78,Math.floor((Math.abs(s.x-x)-tolerance)*6))));
      await drive([],7);
    }
    throw Error('Cannot reach by touch x '+x+': '+JSON.stringify(await j.state()));
  };
  return {...j,drive,through,walk};
}
export const touchAudit=(page:Page)=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
