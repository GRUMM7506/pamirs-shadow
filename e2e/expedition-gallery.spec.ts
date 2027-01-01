import { quietPassages } from './quiet-passages';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, type FannWindow } from './fann-input';
quietPassages();

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const ascent='k_fann_ascent',gallery='k_fann_gallery',echo='k_fann_echo',sill='k_sill_01';
const slot='expedition4:pamir_shadow_slot_0', publicProof='sogd_public:open';
const left='ArrowLeft',right='ArrowRight',up='ArrowUp',down='ArrowDown',jump='Space';
const kit=['dash','pogo','swim'];
const late={fann_echo_addressed:1,k_fann_drain_latch:1,'boss:dark':1,'boss:shadow':1,h_hatch:1};
const oldProgress={coins:72,collected:['vessel:k_root:39,8','coins:k_root:31,14'],heartShards:1};

async function journey(page:Page,{spawn=ascent,abilities=kit,proof=1,rewards={},lang='ru',mute=true}:{
  spawn?:string;abilities?:string[];proof?:number;rewards?:Record<string,number>;lang?:string;mute?:boolean;
}={}){
  await page.addInitScript(({slot,spawn,abilities,proof,rewards,oldProgress,publicProof,lang,mute})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    if(!localStorage.getItem('expedition4:pamir_shadow_settings'))localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang,...(mute?{music:0,sfx:0}:{})}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room:spawn,saveId:spawn,abilities,...oldProgress,visited:['l_cave','r_sogd_names',spawn],
      bosses:['nahang','bronze'],difficulty:'normal',amulets:[],equipped:[],
      flags:{[publicProof]:proof,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,...rewards},
    }));
  },{slot,spawn,abilities,proof,rewards,oldProgress,publicProof,lang,mute});
  const tick=(n:number)=>page.evaluate(n=>{
    const g=(window as unknown as W).__game;
    for(let i=0;i<n;i++)g.update();
  },n);
  const read=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,ground:p.player.onGround,wet:p.player.inWater,
      hp:p.hp,air:p.player.air,light:p.light,deaths:p.save.deaths,double:p.player.doubleAvail,
      modal:!!p.modal,flags:p.save.flags,visited:p.save.visited,coins:p.save.coins,collected:p.save.collected,
      abilities:p.save.abilities,heartShards:p.save.heartShards,lang:g.settings.lang,sfx:g.settings.sfx};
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
  const cross=async(dir:string,to:string,limit=130)=>{
    await page.keyboard.down(dir);
    try{await advance(to,limit);}finally{await page.keyboard.up(dir);}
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
async function descend(j:J,f:number){
  await j.keys([down,jump],2,29);
  await feet(j,gallery,f);
}
async function aimJump(page:Page,j:J,dir:string,height:number,distance:number){
  await page.keyboard.down(jump);
  try{await j.tick(height);await j.keys([dir],distance);}
  finally{await page.keyboard.up(jump);}
  await j.tick(24);
}
async function climbAscent(page:Page,j:J){
  await j.walk(62.5);
  await feet(j,ascent,28);
  for(const f of [25,22])await hop(j,ascent,f);
  await j.walk(60.6);
  await aimJump(page,j,left,6,21);
  await feet(j,ascent,20);
  await j.walk(57.53);
  await aimJump(page,j,left,11,20);
  await feet(j,ascent,17);
  await j.walk(48.75,.18);
  expect((await feet(j,ascent,17)).double).toBe(true);
  await page.keyboard.down(left);
  try {
    await j.keys([jump],19,1);
    await page.keyboard.down(jump);
    try{await j.tick(4);expect((await j.read()).double).toBe(false);await j.tick(34);}
    finally{await page.keyboard.up(jump);}
  }finally{await page.keyboard.up(left);}
  await j.tick(42);
  await feet(j,ascent,11);
}
async function enterGallery(page:Page,j:J,info?:TestInfo){
  await climbAscent(page,j);
  await j.walk(4.45);
  expect((await j.read()).visited).not.toContain(gallery);
  expect(await j.preview()).toBe(gallery);
  expect((await j.read()).visited).not.toContain(gallery);
  await j.cross(left,gallery);
  await feet(j,gallery,28);
  if(info)await j.snap(info,'gallery-real-d274-arrival');
}
async function leaveGallery(j:J,info?:TestInfo){
  await j.walk(115.4,.24);
  await feet(j,gallery,28);
  expect(await j.preview()).toBe(ascent);
  await j.cross(right,ascent);
  await feet(j,ascent,11);
  if(info)await j.snap(info,'gallery-real-d277-return');
}

type Role='caller'|'keeper'|'traveler';
type Signal={role:Role;sequenceFrame:number;beatIndex:number;pulse:number;x:number;y:number;h:number};
type Fired=[Role,number,string];
type AudioWindow=W&{
  __sound:{sfx(name:string,pitch?:number,volume?:number):void};
  __fannFoley:Fired[];
};
const played=(page:Page)=>page.evaluate(()=>(window as unknown as AudioWindow).__fannFoley);
async function recordFoley(page:Page){
  await page.evaluate(()=>{
    const w=window as unknown as AudioWindow;
    const audio=w.__sound,original=audio.sfx.bind(audio);
    w.__fannFoley=[];
    audio.sfx=(name,pitch,volume)=>{
      if(name.startsWith('gallery')){
        const p=w.__game.scene as Play;
        const e=p.ents.find(e=>'sequenceFrame'in e&&(e as unknown as Signal).sequenceFrame>=0) as unknown as Signal;
        if(e)w.__fannFoley.push([e.role,e.sequenceFrame,name]);
      }
      original(name,pitch,volume);
    };
  });
}
async function score(page:Page,role:Role,n=0){
  return page.evaluate(({role,n})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const e=p.ents.find(e=>'sequenceFrame'in e&&(e as unknown as Signal).role===role) as unknown as Signal;
    if(!e)throw new Error('Missing Gallery signal: '+role);
    const get=()=>({room:p.def.id,role:e.role,x:e.x/16+.5,y:(e.y+e.h)/16,frame:e.sequenceFrame,
      beat:e.beatIndex,pulse:e.pulse,caption:p.toast?.raw??p.toast?.text??null});
    if(!n)return [get()];
    return Array.from({length:n},()=>{g.update();return get();});
  },{role,n});
}
const authoredScore={
  caller:[
    [0,true,'[Капля падает в чашу.]'],[42,true,'[После паузы звякает один колокольчик.]'],
    [70,false,'Ты тоже это слышишь?'],[148,false,'Дожил. У лампы спрашиваю.'],
  ],
  keeper:[[0,true,'[Скрипит засов.]'],[24,true,'[Засов скрипит снова.]'],[56,false,'Сторожиха: «Я ждала у двери. Огонь горел вон там».']],
  traveler:[[0,true,'[Слышен шаг.]'],[14,true,'[Ещё шаг.]'],[49,true,'[После паузы слышен шаг.]'],
    [81,false,'Сапожник: «К утру подшил ему подошву. За сапогами он не пришёл».']],
} as const;

async function listen(page:Page,j:J,role:Role,info?:TestInfo){
  const [before]=await score(page,role);
  expect(before).toMatchObject({room:gallery,frame:-1,pulse:0});
  const here=await feet(j,gallery,before!.y);
  expect(Math.abs(here.x-before!.x)).toBeLessThan(1);
  await j.keys([up],1);
  const [on]=await score(page,role);
  expect(on).toMatchObject({frame:1,beat:1,pulse:15});
  const early=await score(page,role,10);
  if(info)await j.snap(info,'gallery-'+role+'-native-signal');
  const expected=authoredScore[role];
  const history=[on!,...early,...await score(page,role,expected.at(-1)![0]+8)];
  const changed=history.filter((beat,i)=>i===0||beat.beat!==history[i-1]!.beat);
  expect(changed.map(s=>[s.frame-1,s.pulse===15,s.caption])).toEqual(expected);
  expect(history.at(-1)).toMatchObject({frame:-1,pulse:0});
  expect((await j.read()).modal).toBe(false);
  return changed.map(s=>({tick:s.frame-1,pulse:s.pulse,caption:s.caption}));
}
async function upper(j:J){
  await j.walk(71.5,.24);
  await feet(j,gallery,28);
  for(const f of [25,22,19,16,13])await hop(j,gallery,f);
  await j.walk(56.5,.27);
  await feet(j,gallery,13);
}
async function downUpper(j:J){
  await j.walk(71.5,.25);
  for(const f of [16,19,22,25,28])await descend(j,f);
}
async function middle(j:J){
  await j.walk(51.5,.25);
  for(const f of [31,34,37,40,43])await descend(j,f);
  await j.walk(39.5,.27);
  await feet(j,gallery,43);
}
async function lower(j:J){
  await j.walk(52.5,.25);
  for(const f of [46,49,52,55,58,61])await descend(j,f);
  await j.walk(62.5,.27);
  await feet(j,gallery,61);
}
async function returnFromLower(j:J){
  await j.walk(52.5,.25);
  for(const f of [58,55,52,49,46,43,40,37,34,31,28])await hop(j,gallery,f);
}
async function invisible(j:J){
  expect(await j.preview()).toBeUndefined();
  expect((await j.read()).visited).not.toContain(sill);
  expect((await j.read()).visited).not.toContain(echo);
}

test('Галерея: настоящий второй толчок из Шахты, три разные тихие записи и полный сухой возврат',async({page},info)=>{
  test.setTimeout(75000);
  const j=await journey(page,{abilities:[...kit,'double']});
  const before=await raw(page);
  await enterGallery(page,j,info);
  const possessions=await j.read();
  await recordFoley(page);
  expect(possessions).toMatchObject({sfx:0,abilities:[...kit,'double'],...oldProgress});
  await upper(j);
  await j.keys([up],1);
  expect((await score(page,'caller'))[0]).toMatchObject({frame:1,beat:1,pulse:15});
  await j.keys([right],29,2);
  const interrupted=(await score(page,'caller'))[0];
  expect(interrupted).toMatchObject({frame:-1,beat:1,pulse:0});
  expect(await played(page)).toEqual([['caller',0,'galleryDrip']]);
  await j.walk(56.5,.27);
  const caller=await listen(page,j,'caller',info);
  expect(await listen(page,j,'caller')).toEqual(caller);
  await downUpper(j);
  await middle(j);
  const keeper=await listen(page,j,'keeper',info);
  await lower(j);
  const traveler=await listen(page,j,'traveler',info);
  const after=await j.read();
  expect(after).toMatchObject({flags:possessions.flags,abilities:possessions.abilities,...oldProgress});
  const foley=await played(page);
  expect(foley).toEqual([
    ['caller',0,'galleryDrip'],
    ['caller',0,'galleryDrip'],['caller',42,'galleryBell'],
    ['caller',0,'galleryDrip'],['caller',42,'galleryBell'],
    ['keeper',0,'galleryLatch'],['keeper',24,'galleryLatch'],
    ['traveler',0,'galleryStep'],['traveler',14,'galleryStep'],['traveler',49,'galleryStep'],
  ]);
  await info.attach('native-muted-cadences',{body:JSON.stringify({caller,keeper,traveler,foley}),contentType:'application/json'});
  await returnFromLower(j);
  await leaveGallery(j,info);
  // Continued visits may update the in-memory map, but listening creates no persistent gain or checkpoint.
  expect(await raw(page)).toBe(before);
});

for(const abilities of [kit,[...kit,'light','double']] as const){
  test('Галерея: тупиковые штольни убраны, шахта отзвука открыта '+(abilities.length===kit.length?'без Света и Крыльев':'даже со Светом и Крыльями'),async({page},info)=>{
    test.setTimeout(65000);
    const j=await journey(page,{spawn:gallery,abilities:[...abilities],rewards:late});
    const before=await raw(page);
    expect(j.landed).toMatchObject({room:gallery,y:28,ground:true,x:113.5,abilities:[...abilities],...oldProgress});
    if(abilities.length!==kit.length){
      for(let i=0;i<3;i++)await j.keys(['KeyF'],3,23);
      expect((await j.read()).light).toBe(0);
      await j.snap(info,'gallery-min-light-native-cast-before-listening');
    }
    await middle(j);
    await j.walk(30.5,.25);
    await feet(j,gallery,43);
    expect((await j.read()).visited).not.toContain(sill);
    await j.snap(info,'gallery-the-old-listening-floor-does-not-cross-e657');
    await lower(j);
    await j.keys([right],80,12);
    expect((await feet(j,gallery,61)).x).toBe(67.6875);
    await invisible(j);
    await j.snap(info,'gallery-shoemakers-workbench-stops-at-rock');
    await j.walk(44.5,.25);
    for(const f of [64,66])await descend(j,f);
    await feet(j,gallery,66);
    const tiles=await page.evaluate(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return [[13,50],[43,67]].map(([x,y])=>Array.from({length:4},(_,i)=>p.map.get(x!+i,y!)));
    });
    expect(tiles).toEqual([[0,0,0,0],[0,0,0,0]]);
    expect((await j.read()).visited).not.toContain(echo);
    await j.snap(info,'gallery-echo-open-shaft-catches');
    for(const f of [64,61])await hop(j,gallery,f);
    await returnFromLower(j);
    await leaveGallery(j,info);
    expect(await raw(page)).toBe(before);
  });
}

test('Галерея: старый адрес без оглашения восстанавливается без потери предметов или выдуманной победы',async({page})=>{
  const ability=[...kit,'light','double'];
  const j=await journey(page,{spawn:gallery,abilities:ability,proof:0,rewards:{...late,'sogd_edict:open':1,'sogd_cloth:open':1,old_gallery:11}});
  expect(j.landed).toMatchObject({room:'r_sogd_names',y:28,hp:5,ground:true,abilities:ability,...oldProgress});
  const store=JSON.parse((await raw(page))!);
  expect(store).toMatchObject({room:'r_sogd_names',saveId:'r_sogd_names',...oldProgress,abilities:ability,
    flags:{[publicProof]:0,old_gallery:11,...late}});
});

test('Галерея: доверенный одиночный стик проходит оба шва и включает таджикскую запись на 667×375',async({browser,baseURL},info)=>{
  test.setTimeout(65000);
  const context=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await context.newPage();
    await auditTouches(page);
    const j=await journey(page,{abilities:[...kit,'double'],lang:'tg'});
    const cdp=await context.newCDPSession(page);
    const points=await page.evaluate(()=>{
      const v=(window as unknown as FannWindow).__view();
      const box=document.getElementById('game')!.getBoundingClientRect();
      const point=(x:number,y:number)=>{
        const u=(x+v.il)/v.w,w=(y+v.it)/v.h;
        return v.rot?{id:1,x:box.right-w*box.width,y:box.top+u*box.height}
          :{id:1,x:box.left+u*box.width,y:box.top+w*box.height};
      };
      const y=v.h-v.it-v.ib-55;
      return {center:point(64,y),left:point(26,y),right:point(102,y),up:point(64,y-38)};
    });
    const hardware=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const stick=async(direction:'left'|'right'|'up',bit:number,advance:()=>Promise<unknown>)=>{
      const audit=await hardware();
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points.center]});
      try{
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[points[direction]]});
        expect(await page.evaluate(bit=>(window as unknown as W).__game.input.touchMask&bit,bit)).toBe(bit);
        await advance();
      }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
      await j.tick(13);
      expect(await hardware()).toMatchObject({keyboard:audit.keyboard,maxActive:1,synthetic:0});
    };
    await climbAscent(page,j);await j.walk(4.45);
    await stick('left',BIT.left,()=>j.advance(gallery,105));
    await feet(j,gallery,28);
    await upper(j); // This independent touch assertion uses trusted keyboard for stairs.
    await stick('up',BIT.up,()=>j.tick(1));
    expect((await score(page,'caller'))[0]).toMatchObject({beat:1,caption:'[Қатра ба коса меафтад.]'});
    await j.snap(info,'gallery-touch-tajik-native-caption');
    await j.tick(57);
    expect((await score(page,'caller'))[0]).toMatchObject({beat:3,caption:'Ту ҳам инро мешунавӣ?'});
    await downUpper(j);
    await j.walk(115.4);
    await stick('right',BIT.right,()=>j.advance(ascent,110));
    await feet(j,ascent,11);
    expect((await hardware()).trusted.pointerdown).toBe(3);
  }finally{await context.close();}
});
