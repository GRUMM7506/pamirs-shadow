import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import type { EchoDial } from '../src/game/entities/echo-dial';
import type { Gate } from '../src/game/entities/mech';
import { BIT } from '../src/engine/input';
import { auditTouches, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const gallery='k_fann_gallery',echo='k_fann_echo',drain='k_fann_return';
const flag='fann_echo_addressed';
const slot='expedition4:pamir_shadow_slot_0', publicProof='sogd_public:open';
const right='ArrowRight',left='ArrowLeft',up='ArrowUp',down='ArrowDown',jump='Space',light='KeyV';
const kit=['dash','pogo','swim'];
const oldProgress={coins:72,collected:['vessel:k_root:39,8','coins:k_root:31,14'],heartShards:1};

async function journey(page:Page,{spawn=gallery,abilities=kit,proof=1,rewards={},lang='ru',mute=true,skin='courier'}:{
  spawn?:string;abilities?:string[];proof?:number;rewards?:Record<string,number>;lang?:string;mute?:boolean;skin?:string;
}={}){
  await page.addInitScript(({slot,spawn,abilities,proof,rewards,oldProgress,publicProof,lang,mute,skin})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    if(!localStorage.getItem('expedition4:pamir_shadow_settings'))localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang,...(mute?{music:0,sfx:0}:{})}));
    if(skin==='star'){
      localStorage.setItem('expedition4:pamir_shadow_ach',JSON.stringify(['allstars']));
      localStorage.setItem('expedition4:pamir_shadow_skin','star');
    }
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room:spawn,saveId:spawn,abilities,...oldProgress,visited:['l_cave','r_sogd_names',spawn],
      bosses:['nahang','bronze'],difficulty:'normal',amulets:[],equipped:[],
      flags:{[publicProof]:proof,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,...rewards},
    }));
  },{slot,spawn,abilities,proof,rewards,oldProgress,publicProof,lang,mute,skin});
  const tick=(n:number)=>page.evaluate(n=>{
    const g=(window as unknown as W).__game;
    for(let i=0;i<n;i++)g.update();
  },n);
  const read=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,ground:p.player.onGround,wet:p.player.inWater,
      hp:p.hp,air:p.player.air,light:p.light,deaths:p.save.deaths,double:p.player.doubleAvail,
      modal:!!p.modal,flags:p.save.flags,visited:p.save.visited,coins:p.save.coins,collected:p.save.collected,
      abilities:p.save.abilities,heartShards:p.save.heartShards,lang:g.settings.lang,sfx:g.settings.sfx,star:p.perk('starjump'),lighting:p.lighting,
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

async function feet(j:J,room:string,y:number){
  const s=await j.read();
  expect(s,JSON.stringify(s)).toMatchObject({room,y,ground:true,hp:5,wet:false,air:600,deaths:0});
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
type EchoWindow=W&{__echoWrites:number};

async function dial(page:Page){
  return page.evaluate(flag=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'selected'in e&&'answered'in e&&'charge'in e) as EchoDial|undefined;
    const g=p.ents.find(e=>'flag'in e&&e.flag===flag&&'solid'in e) as Gate|undefined;
    return {state:e&&{selected:e.selected,charge:e.charge,answered:e.answered},gate:g&&{open:g.open,solid:g.solid.active},
      done:p.save.flags[flag]??0,toast:p.toast?.raw??p.toast?.text??null};
  },flag);
}
async function countWrites(page:Page){
  await page.evaluate(slot=>{
    const w=window as unknown as EchoWindow;
    w.__echoWrites=0;
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(this===localStorage&&key===slot)w.__echoWrites++;
      return original.call(this,key,value);
    };
  },slot);
}
const writes=(page:Page)=>page.evaluate(()=>(window as unknown as EchoWindow).__echoWrites);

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
async function getRoof(page:Page,j:J,fromShelf:boolean){
  if(fromShelf){await j.walk(32.6,.26);await j.tick(25);await feet(j,echo,16);}
  await j.walk(23.875,.19);
  await feet(j,echo,16);
  await hop(j,echo,14);
  // Let the jump clear the lip before steering into the visible upper footing.
  await page.keyboard.down(jump);
  try{await j.tick(6);await j.keys([left],20);}
  finally{await page.keyboard.up(jump);}
  await j.tick(25);
  await feet(j,echo,11);
  await j.walk(14.5,.24);
  for(const f of [8,5,2])await hop(j,echo,f);
}
async function out(page:Page,j:J,fromShelf:boolean,info?:TestInfo){
  await getRoof(page,j,fromShelf);
  await j.cross(jump,gallery);
  const here=await j.read();
  expect(here,JSON.stringify(here)).toMatchObject({room:gallery,ground:true,wet:false,hp:5,deaths:0,air:600});
  expect([64,66]).toContain(here.y);
  if(info)await j.snap(info,'echo-native-d280-return');
}
async function pick(page:Page,j:J,target:number){
  for(let i=0;i<3;i++){
    if((await dial(page)).state?.selected===target)return;
    await j.keys([up],1,2);
  }
  throw new Error('Could not select target '+target);
}
async function holdLight(j:J,n:number){await j.keys([light],n);}

test('Камера: нижний вход Галереи обратим без Света, Крыльев и ответа',async({page},info)=>{
  const j=await journey(page);
  const initial=await raw(page);
  expect(j.landed).toMatchObject({room:gallery,y:28,ground:true,abilities:kit});
  await enterEcho(j,info);
  await downToFloor(j);
  await feet(j,echo,16);
  await j.keys([jump],44,24);
  await feet(j,echo,16);
  expect(await dial(page)).toMatchObject({done:0,gate:{open:0,solid:true}});
  await out(page,j,false,info);
  expect(await raw(page)).toBe(initial);
});

test('Камера: при нулевом Свете клинок заряжает местный кристалл, возврат не требует Крыльев',async({page},info)=>{
  const j=await journey(page,{abilities:[...kit,'light']});
  await enterEcho(j);
  await downToFloor(j);
  await j.walk(30.7,.23);
  for(let i=0;i<3;i++)await j.keys(['KeyF'],3,23);
  expect(await feet(j,echo,16)).toMatchObject({light:0,lighting:false});
  const glow=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const c=p.ents.find(e=>'reflector'in e&&'glow'in e) as {glow:number}|undefined;
    return c?.glow;
  });
  await j.walk(32.15,.23);
  expect(await glow()).toBe(0);
  await j.snap(info,'echo-native-zero-light-before-stone');
  await j.keys(['KeyX'],4,8);
  expect(await glow()).toBeGreaterThan(500);
  // Native crystal +1 and the ordinary successful sword contact +0.34.
  expect((await j.read()).light).toBeCloseTo(1.34,4);
  expect((await j.read()).flags[flag]??0).toBe(0);
  await j.snap(info,'echo-native-sword-recharge');
  await out(page,j,false,info);
});

test('Камера: неправильные паузы и короткий луч не пишут слот; путник открывает реальную решётку лишь один раз',async({page},info)=>{
  test.setTimeout(75000);
  const j=await journey(page,{abilities:both});
  await enterEcho(j,info);
  await downToFloor(j);
  await shelf(j);
  const before=await raw(page);
  await countWrites(page);
  expect(await dial(page)).toMatchObject({state:{selected:0,charge:0,answered:false},done:0,gate:{open:0,solid:true}});
  await j.cross(right,drain,115);
  const closed=await feet(j,echo,11);
  expect(closed.x).toBeGreaterThan(48);
  expect(closed.x).toBeLessThan(50);
  expect(await j.preview()).toBeUndefined();
  await j.snap(info,'echo-native-closed-local-grille');
  await j.walk(38.5,.24);

  await pick(page,j,1);
  await holdLight(j,38);
  expect(await dial(page)).toMatchObject({state:{selected:1,charge:38,answered:true},done:0,gate:{open:0,solid:true}});
  await j.tick(1);
  expect((await dial(page)).state).toMatchObject({charge:0,answered:false});
  await holdLight(j,38);
  expect(await dial(page)).toMatchObject({state:{selected:1,charge:38,answered:true},done:0});
  await j.tick(68);
  expect((await dial(page)).toast).toContain('Извините. Опять я.');
  await j.snap(info,'echo-native-wrong-second-keeper-reply');
  await pick(page,j,0);
  await holdLight(j,38);
  expect(await dial(page)).toMatchObject({state:{selected:0,charge:38,answered:true},done:0});
  await j.tick(11);
  await j.snap(info,'echo-native-caller-not-accepted');

  await pick(page,j,2);
  await holdLight(j,37);
  expect(await dial(page)).toMatchObject({state:{selected:2,charge:37,answered:false},done:0,gate:{open:0,solid:true}});
  await j.tick(1);
  expect((await dial(page)).state).toMatchObject({charge:0,answered:false});
  expect(await writes(page)).toBe(0);
  expect(await raw(page)).toBe(before);
  await holdLight(j,38);
  expect(await dial(page)).toMatchObject({state:{selected:2,charge:38,answered:true},done:1});
  const saved=JSON.parse((await raw(page))!);
  expect(saved).toMatchObject({room:gallery,saveId:gallery,abilities:both,...oldProgress,flags:{[flag]:1}});
  expect(await writes(page)).toBe(1);
  await j.tick(36);
  expect((await dial(page)).gate).toEqual({open:1,solid:false});
  await j.snap(info,'echo-native-traveler-and-raised-grille');

  await j.cross([right,'KeyC'],drain,125);
  const stopped=await feet(j,echo,11);
  expect(stopped.x).toBeGreaterThan(57);
  expect(stopped.x).toBeLessThan(59);
  expect(stopped.visited).not.toContain(drain);
  expect(await j.preview()).toBeUndefined();
  expect(await page.evaluate(()=>Array.from({length:5},(_,i)=>((window as unknown as W).__game.scene as Play).map.get(59,6+i))))
    .toEqual([1,1,1,1,1]);
  await j.snap(info,'echo-native-unbuilt-outlet-remains-rock');
  await out(page,j,true,info);
  expect((await j.read()).flags[flag]).toBe(1);
  const stored=await raw(page);
  await j.boot();
  expect(await feet(j,gallery,28)).toMatchObject({flags:{[flag]:1},...oldProgress});
  await throughGallery(j);
  await j.cross([down,jump],echo);
  expect(await dial(page)).toMatchObject({done:1,gate:{open:1,solid:false}});
  await downToFloor(j);
  await shelf(j);
  await countWrites(page);
  await j.keys([up],1,3);await holdLight(j,100);await j.tick(4);
  expect(await dial(page)).toMatchObject({done:1,gate:{open:1,solid:false}});
  expect(await writes(page)).toBe(0);
  expect(await raw(page)).toBe(stored);
});

for(const fixture of [
  {label:'пассивное звёздное сияние не заменяет кнопку',abilities:both,held:false},
  {label:'звёздное сияние не заменяет полученный дар Света',abilities:[...kit,'double'],held:true},
  {label:'звёздный толчок не заменяет полученные Крылья',abilities:[...kit,'light'],held:true},
]){
  test('Камера: '+fixture.label,async({page})=>{
    const j=await journey(page,{abilities:fixture.abilities,skin:'star'});
    await enterEcho(j);
    await downToFloor(j);
    await shelf(j);
    await pick(page,j,2);
    const saved=await raw(page);
    expect(await feet(j,echo,11)).toMatchObject({star:true,lighting:true,abilities:fixture.abilities});
    if(fixture.held)await holdLight(j,95);else await j.tick(95);
    expect(await dial(page)).toMatchObject({state:{selected:2,charge:0,answered:false},done:0,gate:{open:0,solid:true}});
    expect(await raw(page)).toBe(saved);
  });
}

test('Камера: старые адреса возвращают безопасное начало, сохранённый ответ не выдаётся заново',async({page},info)=>{
  const older={[flag]:1,fann_echo_archive:7};
  const j=await journey(page,{spawn:echo,rewards:older});
  expect(j.landed).toMatchObject({room:echo,y:11,ground:true,flags:older,abilities:kit,...oldProgress});
  expect(await dial(page)).toMatchObject({done:1,gate:{open:1,solid:false}});
  await j.snap(info,'echo-native-archived-solved-safe-start');
  expect((await j.read()).visited).not.toContain(drain);
});

test('Камера: несовместимый старый адрес сохраняет ответ и имущество, но возвращает в Зал имён',async({page})=>{
  const previous={[flag]:1,fann_echo_archive:7,[publicProof]:0};
  const j=await journey(page,{spawn:echo,rewards:previous,proof:0,abilities:both});
  expect(j.landed).toMatchObject({room:'r_sogd_names',y:28,ground:true,flags:previous,...oldProgress});
  expect(JSON.parse((await raw(page))!)).toMatchObject({room:'r_sogd_names',saveId:'r_sogd_names',flags:previous,abilities:both,...oldProgress});
});

test('Камера: доверенное однопальцевое управление, таджикский ответ и оба настоящих шва на 667×375',async({browser,baseURL},info)=>{
  test.setTimeout(65000);
  const context=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await context.newPage();
    await auditTouches(page);
    const j=await journey(page,{abilities:both,lang:'tg'});
    expect(j.landed.lang).toBe('tg');
    const cdp=await context.newCDPSession(page);
    const coordinates=async()=>page.evaluate(()=>{
      const w=window as unknown as FannWindow,v=w.__view();
      const box=document.getElementById('game')!.getBoundingClientRect();
      const point=(x:number,y:number)=>{
        const u=(x+v.il)/v.w,t=(y+v.it)/v.h;
        return v.rot?{id:1,x:box.right-t*box.width,y:box.top+u*box.height}
          :{id:1,x:box.left+u*box.width,y:box.top+t*box.height};
      };
      const y=v.h-v.it-v.ib-55;
      const b=(id:string)=>{const d=w.__touch.buttons().find(b=>b.id===id)!;return point(d.x,d.y);};
      return {center:point(64,y),down:point(64,y+37),up:point(64,y-38),light:b('light'),jump:b('jump')};
    });
    const hardware=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const gesture=async(direction:'up'|'down'|'light'|'jump',bit:number,advance:()=>Promise<unknown>)=>{
      const p=await coordinates(),before=await hardware(),stick=direction==='up'||direction==='down';
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stick?p.center:p[direction]]});
      try{
        if(stick)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[p[direction]]});
        expect(await page.evaluate(bit=>(window as unknown as W).__game.input.touchMask&bit,bit)).toBe(bit);
        await advance();
      }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
      await j.tick(13);
      expect(await hardware()).toMatchObject({keyboard:before.keyboard,maxActive:1,synthetic:0});
    };
    await throughGallery(j);
    await gesture('down',BIT.down,()=>j.advance(echo,120));
    await feet(j,echo,2);
    await downToFloor(j);
    await shelf(j);
    for(const index of [1,2]){
      await gesture('up',BIT.up,()=>j.tick(1));
      expect((await dial(page)).state).toMatchObject({selected:index,charge:0,answered:false});
    }
    await gesture('light',BIT.light,async()=>{
      await j.tick(37);
      expect(await dial(page)).toMatchObject({state:{selected:2,charge:37},done:0});
      await j.tick(1);
      expect((await dial(page)).done).toBe(1);
    });
    const last=await dial(page);
    expect(last.toast).toBe('Қадамҳо. Чароғ мисли пеш месӯзад, аммо паси панҷара изҳо намоёнанд.');
    await j.snap(info,'echo-native-touch-tajik-trail');
    await getRoof(page,j,true);
    await gesture('jump',BIT.jump,()=>j.advance(gallery,110));
    const s=await j.read();
    expect(s).toMatchObject({room:gallery,ground:true,hp:5,wet:false,flags:{[flag]:1}});
    expect([64,66]).toContain(s.y);
    expect((await hardware()).trusted.pointerdown).toBe(5);
  }finally{await context.close();}
});
