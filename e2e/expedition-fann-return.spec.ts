import { quietPassages } from './quiet-passages';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import type { EchoDial } from '../src/game/entities/echo-dial';
import type { Gate } from '../src/game/entities/mech';
import { BIT } from '../src/engine/input';
import { auditTouches, type FannWindow } from './fann-input';
quietPassages();

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const gallery='k_fann_gallery',echo='k_fann_echo',well='k_fann_return',ascent='k_fann_ascent';
const bolt='k_fann_bolt',drain='k_fann_drain';
const flag='fann_echo_addressed', shard='heart:k_fann_return:8,12';
const slot='expedition4:pamir_shadow_slot_0', publicProof='sogd_public:open';
const right='ArrowRight',left='ArrowLeft',up='ArrowUp',down='ArrowDown',jump='Space',light='KeyV',dash='KeyC';
const kit=['dash','pogo','swim'];
const oldProgress={coins:72,collected:['vessel:k_root:39,8','coins:k_root:31,14'],heartShards:1};

async function journey(page:Page,{spawn=gallery,abilities=kit,proof=1,rewards={},lang='ru',bosses=['nahang','bronze'],owned=false}:{
  spawn?:string;abilities?:string[];proof?:number;rewards?:Record<string,number>;lang?:string;bosses?:string[];owned?:boolean;
}={}){
  await page.addInitScript(({slot,spawn,abilities,proof,rewards,oldProgress,publicProof,lang,bosses,owned,shard})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    if(!localStorage.getItem('expedition4:pamir_shadow_settings'))localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang,music:0,sfx:0}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room:spawn,saveId:spawn,abilities,...oldProgress,visited:['l_cave','r_sogd_names',spawn],
      bosses,difficulty:'normal',amulets:[],equipped:[],
      ...(owned?{collected:[...oldProgress.collected,shard],heartShards:2,maxHp:6}:{}),
      flags:{[publicProof]:proof,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,...rewards},
    }));
  },{slot,spawn,abilities,proof,rewards,oldProgress,publicProof,lang,bosses,owned,shard});
  const tick=(n:number)=>page.evaluate(n=>{
    const g=(window as unknown as W).__game;
    for(let i=0;i<n;i++)g.update();
  },n);
  const read=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,ground:p.player.onGround,wet:p.player.inWater,
      hp:p.hp,maxHp:p.save.maxHp,bosses:p.save.bosses,air:p.player.air,light:p.light,deaths:p.save.deaths,double:p.player.doubleAvail,
      modal:!!p.modal,flags:p.save.flags,visited:p.save.visited,coins:p.save.coins,collected:p.save.collected,
      abilities:p.save.abilities,heartShards:p.save.heartShards,lang:g.settings.lang,lighting:p.lighting,
      toast:p.toast?.raw??p.toast?.text??null};
  });
  const keys=async(held:string[],ticks:number,settle=0)=>{
    for(const key of held)await page.keyboard.down(key);
    try{await tick(ticks);}finally{for(const key of held)await page.keyboard.up(key);}
    if(settle)await tick(settle);
  };
  const boot=async()=>{
    await page.goto('/?world=expedition');
    await page.waitForFunction(()=>!!(window as unknown as W).__loop);
    await tick(15);
    expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
    await keys(['Enter'],3,2);
    if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await keys(['Escape'],2,2);
    await keys(['Enter'],2,70);
    await page.waitForFunction(()=>{
      const g=(window as unknown as W).__game;
      if((g.scene as Play).def)return true;
      g.update();
      return !!(g.scene as Play).def;
    });
    return read();
  };
  const walk=async(x:number,tol=.22)=>{
    for(let i=0;i<27;i++){
      const s=await read(),delta=x-s.x;
      if(Math.abs(delta)<tol)return s;
      await keys([delta>0?right:left],Math.max(1,Math.min(84,Math.floor((Math.abs(delta)-tol)*6))),7);
    }
    throw new Error('Unreachable x='+x+': '+JSON.stringify(await read()));
  };
  const advance=async(to:string,limit:number)=>{
    await page.evaluate(({to,limit})=>{
      const g=(window as unknown as W).__game;
      for(let i=0;i<limit&&(g.scene as Play).def.id!==to;i++)g.update();
    },{to,limit});
  };
  const cross=async(input:string|string[],to:string,limit=130)=>{
    const held=Array.isArray(input)?input:[input];
    for(const k of held)await page.keyboard.down(k);
    try{await advance(to,limit);}finally{for(const k of held)await page.keyboard.up(k);}
    await tick(12);
    return read();
  };
  const snap=async(info:TestInfo,name:string)=>{
    await page.evaluate(()=>(window as unknown as W).__game.render(1));
    await page.screenshot({path:info.outputPath(name+'.png')});
  };
  const preview=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    g.render(1);
    return (p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id;
  });
  const landed=await boot();
  return {tick,read,keys,advance,cross,walk,preview,snap,boot,landed};
}
type J=Awaited<ReturnType<typeof journey>>;
const raw=(page:Page)=>page.evaluate(slot=>localStorage.getItem(slot),slot);

async function feet(j:J,room:string,y:number,hp=5){
  const s=await j.read();
  expect(s,JSON.stringify(s)).toMatchObject({room,y,ground:true,hp,wet:false,air:600,deaths:0});
  return s;
}
async function hop(j:J,room:string,f:number){
  await j.keys([jump],34,16);
  await feet(j,room,f);
}
async function descend(j:J,room:string,f:number){
  await j.keys([down,jump],2,29);
  await feet(j,room,f);
}

const both=[...kit,'light','double'];
const late={k_fann_drain_latch:1,h_hatch:1,'boss:shadow':1};
const proof=(s:Awaited<ReturnType<J['read']>>)=>s.flags[flag]??0;

async function dial(page:Page){
  return page.evaluate(flag=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'selected'in e&&'answered'in e) as EchoDial|undefined;
    const grille=p.ents.find(e=>'flag'in e&&e.flag===flag&&'solid'in e) as Gate|undefined;
    return {selected:e?.selected,open:grille?.open,active:grille?.solid.active};
  },flag);
}
async function routeGates(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter((e):e is Gate=>'flag'in e&&'open'in e&&'solid'in e).map(e=>({
      x:e.x/16,y:e.y/16,open:e.open,active:e.solid.active,
    }));
  });
}
async function archivedHeart(page:Page){
  return page.evaluate(key=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>'key'in e&&e.key===key&&!e.dead).map(e=>({x:e.cx/16,y:(e.y+e.h)/16}));
  },shard);
}
async function throughGallery(j:J){
  await j.walk(52.5,.25);
  await feet(j,gallery,28);
  for(const f of [31,34,37,40,43,46,49,52,55,58,61])await descend(j,gallery,f);
  await j.walk(44.5,.25);
  for(const f of [64,66])await descend(j,gallery,f);
}
async function enterEcho(j:J,info?:TestInfo){
  await throughGallery(j);
  expect(await j.preview()).toBe(echo);
  expect((await j.read()).visited).not.toContain(echo);
  await j.cross([down,jump],echo);
  await feet(j,echo,2);
  if(info)await j.snap(info,'echo-native-d278-safe-landing');
}
async function downToFloor(j:J){
  await j.walk(14.5,.25);
  for(const f of [5,8,11])await descend(j,echo,f);
  await j.walk(39.5,.24);
  await feet(j,echo,16);
}
async function shelf(j:J){
  await j.walk(38.55,.25);
  await feet(j,echo,16);
  await j.keys([jump],19,1);
  await j.keys([jump],34,20);
  await feet(j,echo,11);
}

async function earnAnswer(page:Page,j:J,info?:TestInfo){
  await enterEcho(j,info);
  await downToFloor(j);
  await shelf(j);
  expect(proof(await j.read())).toBe(0);
  await j.cross([right,dash],well,100);
  const closed=await feet(j,echo,11);
  expect(closed.x).toBeGreaterThan(48);
  expect(closed.x).toBeLessThan(50);
  expect(await j.preview()).toBeUndefined();
  expect(closed.visited).not.toContain(well);
  await j.walk(38.5,.24);
  for(const selected of [1,2]){
    await j.keys([up],1,2);
    expect((await dial(page)).selected).toBe(selected);
  }
  await j.keys([light],37);
  expect(proof(await j.read())).toBe(0);
  await j.tick(1);
  await j.keys([light],38,36);
  expect(proof(await j.read())).toBe(1);
  expect(JSON.parse((await raw(page))!).flags[flag]).toBe(1);
}

async function aim(page:Page,j:J,dir:string,height=9,distance=24){
  await page.keyboard.down(jump);
  try{await j.tick(height);await j.keys([dir],distance);}
  finally{await page.keyboard.up(jump);}
  await j.tick(24);
}
async function acrossWell(page:Page,j:J,towardRoof:boolean,hp=5){
  if(towardRoof){
    await j.walk(27.3,.23);await feet(j,well,11,hp);
    await aim(page,j,right,8,22);await feet(j,well,9,hp);
    await j.walk(57.32,.23);await feet(j,well,11,hp);
    await aim(page,j,right,7,20);await feet(j,well,10,hp);
    await j.walk(74.5,.24);await feet(j,well,11,hp);
  }else{
    await j.walk(64.64,.23);await feet(j,well,11,hp);
    await aim(page,j,left,7,20);await feet(j,well,10,hp);
    await j.walk(47.65,.22);await feet(j,well,11,hp);
    await aim(page,j,left,8,22);await feet(j,well,9,hp);
  }
}
async function eastToWell(j:J,info?:TestInfo){
  await j.walk(55.5,.24);
  await feet(j,echo,11);
  expect(await j.preview()).toBe(well);
  await j.cross(right,well);
  await feet(j,well,11);
  if(info)await j.snap(info,'well-real-d279-west-dry-arrival');
}
async function westToEcho(page:Page,j:J,info?:TestInfo,hp=5){
  if((await j.read()).x>47)await acrossWell(page,j,false,hp);
  await j.walk(4.5,.24);
  await feet(j,well,11,hp);
  expect(await j.preview()).toBe(echo);
  await j.cross(left,echo);
  await feet(j,echo,11,hp);
  if(info)await j.snap(info,'well-real-d281-dry-return');
}
async function wellCrown(page:Page,j:J){
  if((await j.read()).x<50)await acrossWell(page,j,true);
  await j.walk(74.5,.24);
  await feet(j,well,11);
  for(const f of [8,5,2])await hop(j,well,f);
}
async function toAscent(page:Page,j:J,info?:TestInfo){
  await wellCrown(page,j);
  expect(await j.preview()).toBe(ascent);
  await j.cross(jump,ascent);
  const s=await j.read();
  expect(s,JSON.stringify(s)).toMatchObject({room:ascent,hp:5,ground:true,air:600,wet:false,deaths:0});
  expect([46,49]).toContain(s.y);
  if(info)await j.snap(info,'well-real-d283-light-even-on-dry-return');
}
async function fromAscent(j:J,info?:TestInfo){
  const s=await j.read();
  expect(s.room).toBe(ascent);
  await j.walk(44.5,.25);
  const floors=[28,31,34,37,40,43,46,49],from=(await j.read()).y;
  expect(floors).toContain(from);
  for(const f of floors.slice(floors.indexOf(from)+1))await descend(j,ascent,f);
  expect(await j.preview()).toBe(well);
  await j.cross([down,jump],well);
  await feet(j,well,2);
  if(info)await j.snap(info,'well-real-d276-upper-safe-platform');
}
async function fromWellCrown(j:J){
  await j.walk(74.5,.25);
  for(const f of [5,8,11])await descend(j,well,f);
}

test('Колодец: настоящий выбранный путник открывает оба сухих перехода в обе стороны, без осколка и засова',async({page},info)=>{
  test.setTimeout(75000);
  const j=await journey(page,{abilities:both});
  await earnAnswer(page,j,info);
  expect((await j.read()).visited).not.toContain(well);
  await eastToWell(j,info);
  expect((await j.read()).collected).not.toContain(shard);
  await westToEcho(page,j,info);
  await eastToWell(j);
  await toAscent(page,j,info);
  await fromAscent(j,info);
  await fromWellCrown(j);
  expect(await j.read()).toMatchObject({flags:{[flag]:1},...oldProgress});
  expect((await j.read()).flags.k_fann_drain_latch??0).toBe(0);
  await westToEcho(page,j);
  // Continue from the prior saved Gallery and the same genuinely earned result.
  await j.boot();
  expect(await feet(j,gallery,28)).toMatchObject({flags:{[flag]:1},...oldProgress});
  await throughGallery(j);await j.cross([down,jump],echo);
  await downToFloor(j);await shelf(j);
  await eastToWell(j);
  expect((await j.read()).flags[flag]).toBe(1);
});

test('Колодец: старый засов и похожие метки не открывают нижний ход Шахты',async({page},info)=>{
  const rewards={...late,[flag]:0,'song:dark':1,'boss:dark':0};
  const j=await journey(page,{spawn:ascent,rewards,abilities:both});
  const bytes=await raw(page);
  await j.walk(44.5,.25);
  for(const f of [31,34,37,40,43,46])await descend(j,ascent,f);
  await j.cross([down,jump],well,90);
  const s=await feet(j,ascent,48);
  expect(s.visited).not.toContain(well);
  expect(s.flags).toMatchObject(rewards);
  expect(await j.preview()).toBeUndefined();
  expect(await routeGates(page)).toContainEqual({x:43,y:48,open:0,active:true});
  await j.snap(info,'well-negative-ascent-actually-closed');
  for(const f of [46,43,40,37,34,31,28])await hop(j,ascent,f);
  expect(await raw(page)).toBe(bytes);
});

test('Колодец: обе внутренние решётки физически закрыты в изолированном сценарии без настоящего отклика',async({page},info)=>{
  const j=await journey(page,{spawn:well,rewards:{...late,'song:dark':1,[flag]:0}});
  // Real Continue never leaves an invalid save inside. Inspect both opposing
  // colliders in an isolated in-room fixture; all movement thereafter is physical.
  await feet(j,ascent,28);
  await page.evaluate(room=>((window as unknown as W).__game.scene as Play).loadRoom(room,'start'),well);
  await j.tick(25);
  await feet(j,well,11);
  expect(await routeGates(page)).toEqual(expect.arrayContaining([{x:1,y:6,open:0,active:true},{x:73,y:1,open:0,active:true}]));
  await j.cross(left,echo,100);
  const closedLeft=await feet(j,well,11);
  expect(closedLeft.x).toBeGreaterThan(2);
  expect(closedLeft.x).toBeLessThan(3);
  expect(await j.preview()).toBeUndefined();
  expect(closedLeft.visited).not.toContain(echo);
  await j.snap(info,'well-negative-west-closed-from-inside');
  await acrossWell(page,j,true);
  for(const f of [8,5])await hop(j,well,f);
  await j.cross(jump,ascent,95);
  await feet(j,well,5);
  expect(await j.preview()).toBeUndefined();
  await j.snap(info,'well-negative-roof-closed-from-inside');
});

for(const [label,rewards,bosses] of [
  ['по точному старому флагу',{'boss:dark':1},['nahang','bronze']],
  ['по старому списку побед',{},['nahang','bronze','dark']],
] as const){
  test('Колодец: возврат без новых даров '+label+' не изобретает отклик',async({page},info)=>{
    const j=await journey(page,{spawn:well,rewards,bosses:[...bosses]});
    expect(await feet(j,well,11)).toMatchObject({abilities:kit,...oldProgress});
    const bytes=await raw(page);
    await westToEcho(page,j,info);
    expect(proof(await j.read())).toBe(0);
    await eastToWell(j);
    await toAscent(page,j,info);
    await fromAscent(j);
    await fromWellCrown(j);
    expect(proof(await j.read())).toBe(0);
    expect(await raw(page)).toBe(bytes);
  });
}

test('Колодец: без засова сухая штольня закрыта, нижний водослив доступен без расхода Света',async({page},info)=>{
  test.setTimeout(65000);
  const j=await journey(page,{spawn:well,rewards:{...late,[flag]:1,k_fann_drain_latch:0},abilities:[...both,'wall','hook']});
  const bytes=await raw(page);
  await acrossWell(page,j,true);
  await j.walk(75.5,.23);
  for(let i=0;i<3;i++)await j.keys(['KeyF'],3,23);
  expect((await j.read()).light).toBe(0);
  await j.snap(info,'well-native-zero-light-on-accessible-turn');
  for(const f of [14,17,20,23,25,28])await descend(j,well,f);
  await j.cross([right,dash],bolt,130);
  const blocked=await feet(j,well,28);
  expect(blocked.x).toBeGreaterThan(87);
  expect(blocked.x).toBeLessThan(89);
  expect(blocked.visited).not.toContain(bolt);
  expect(await j.preview()).toBeUndefined();
  await j.snap(info,'well-native-east-bolt-sealed');
  await j.walk(75.5,.24);
  for(const f of [31,34,36,39])await descend(j,well,f);
  await j.walk(47.7,.23);await feet(j,well,42);
  await j.walk(44.5,.23);await j.tick(24);await feet(j,well,44);
  await descend(j,well,47);
  expect(await j.preview()).toBe(drain);
  await j.cross([down,jump],drain,100);
  const lower=await feet(j,drain,2);
  expect(lower.flags.k_fann_drain_latch).toBe(0);
  expect(lower.light).toBe(0);
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return Array.from({length:4},(_,i)=>p.map.get(13+i,0));
  })).toEqual([0,0,0,0]);
  await j.snap(info,'well-native-lower-seam-dry-drain-catch');
  await j.cross(jump,well,100);
  await feet(j,well,47);
  await hop(j,well,44);
  await aim(page,j,right,6,17);await feet(j,well,42);
  await j.walk(50.25,.22);
  await aim(page,j,right,6,22);await feet(j,well,39);
  await j.walk(75.5,.24);
  for(const f of [36,34,31,28,25,23,20,17,14,11])await hop(j,well,f);
  await westToEcho(page,j,info);
  expect(await raw(page)).toBe(bytes);
});

test('Колодец: старый ключ осколка срабатывает один раз и не нужен для сухого пути',async({page},info)=>{
  const j=await journey(page,{spawn:well,rewards:{[flag]:1}});
  expect(await archivedHeart(page)).toHaveLength(1);
  expect((await j.read()).collected).not.toContain(shard);
  await j.walk(14.5,.24);
  await hop(j,well,8);
  await aim(page,j,right,8,22);
  await feet(j,well,5);
  await j.walk(19.5,.25);
  await j.tick(25);
  expect(await feet(j,well,5,6)).toMatchObject({maxHp:6,coins:72,heartShards:2});
  expect((await j.read()).collected.filter(key=>key===shard)).toEqual([shard]);
  expect(await archivedHeart(page)).toEqual([]);
  await j.snap(info,'well-native-historical-heart-once');
  // Taking the optional shard still doesn't relocate the stored address.
  const saved=JSON.parse((await raw(page))!);
  expect(saved).toMatchObject({room:well,saveId:well,maxHp:6,coins:72,heartShards:2});
  await j.walk(9.6,.24);
  await j.tick(20);
  await westToEcho(page,j,info,6);
  await j.boot();
  expect(await feet(j,well,11,6)).toMatchObject({maxHp:6,heartShards:2,coins:72});
  expect(await archivedHeart(page)).toEqual([]);
  await j.walk(14.5,.24);
  await j.keys([jump],34,16);
  await aim(page,j,right,8,22);
  await j.walk(19.5,.25);
  expect((await j.read()).collected.filter(key=>key===shard)).toEqual([shard]);
  expect((await j.read()).heartShards).toBe(2);
});

test('Колодец: уже собранный старый осколок не появляется при восстановлении',async({page})=>{
  const j=await journey(page,{spawn:well,rewards:{[flag]:1},owned:true});
  expect(await feet(j,well,11,6)).toMatchObject({heartShards:2,maxHp:6,coins:72});
  expect((await j.read()).collected.filter(key=>key===shard)).toEqual([shard]);
  expect(await archivedHeart(page)).toEqual([]);
});

test('Колодец: старый адрес без опубликованных имён восстанавливается без потери отклика или осколка',async({page})=>{
  const rewards={[flag]:1,'boss:dark':1,...late};
  const j=await journey(page,{spawn:well,rewards,proof:0,owned:true,abilities:both});
  expect(await feet(j,'r_sogd_names',28,6)).toMatchObject({flags:{[publicProof]:0,...rewards},abilities:both,heartShards:2,coins:72});
  const saved=JSON.parse((await raw(page))!);
  expect(saved).toMatchObject({room:'r_sogd_names',saveId:'r_sogd_names',flags:{[publicProof]:0,...rewards},heartShards:2,coins:72});
  expect(saved.collected.filter((key:string)=>key===shard)).toEqual([shard]);
});

test('Колодец: одиночный доверенный стик проходит оба сухих шва на экране 667×375',async({browser,baseURL},info)=>{
  test.setTimeout(70000);
  const context=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await context.newPage();
    await auditTouches(page);
    const j=await journey(page,{abilities:both,lang:'tg'});
    const cdp=await context.newCDPSession(page);
    const hardware=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const points=()=>page.evaluate(()=>{
      const w=window as unknown as FannWindow,v=w.__view(),box=document.getElementById('game')!.getBoundingClientRect();
      const point=(x:number,y:number)=>{
        const u=(x+v.il)/v.w,q=(y+v.it)/v.h;
        return v.rot?{id:1,x:box.right-q*box.width,y:box.top+u*box.height}
          :{id:1,x:box.left+u*box.width,y:box.top+q*box.height};
      };
      const y=v.h-v.it-v.ib-55, b=w.__touch.buttons().find(b=>b.id==='jump')!;
      return {center:point(64,y),left:point(26,y),right:point(102,y),down:point(64,y+37),jump:point(b.x,b.y)};
    });
    const gesture=async(kind:'left'|'right'|'down'|'jump',bit:number,room:string)=>{
      const p=await points(), before=await hardware();
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[kind==='jump'?p.jump:p.center]});
      try{
        if(kind!=='jump')await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[p[kind]]});
        expect(await page.evaluate(bit=>(window as unknown as W).__game.input.touchMask & bit,bit)).toBe(bit);
        await j.advance(room,130);
      }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
      await j.tick(13);
      expect(await hardware()).toMatchObject({keyboard:before.keyboard,maxActive:1,synthetic:0});
    };
    await earnAnswer(page,j);
    await j.walk(55.5,.24);
    await gesture('right',BIT.right,well);
    expect(await feet(j,well,11)).toMatchObject({lang:'tg',flags:{[flag]:1}});
    await j.snap(info,'well-touch-native-west-arrival');
    await wellCrown(page,j);
    await gesture('jump',BIT.jump,ascent);
    const arrived=await j.read();
    expect(arrived).toMatchObject({room:ascent,ground:true,hp:5});
    expect([46,49]).toContain(arrived.y);
    await j.walk(44.5,.24);
    if(arrived.y===46)await descend(j,ascent,49);
    await gesture('down',BIT.down,well);
    await feet(j,well,2);
    await j.snap(info,'well-touch-native-top-arrival');
    await fromWellCrown(j);
    await acrossWell(page,j,false);
    await j.walk(4.5,.24);
    await gesture('left',BIT.left,echo);
    await feet(j,echo,11);
    expect((await hardware()).trusted.pointerdown).toBe(4);
  }finally{await context.close();}
});
