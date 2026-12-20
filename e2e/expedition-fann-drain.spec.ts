import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const well='k_fann_return',drain='k_fann_drain',airPocket='k_fann_air',siphon='k_siphon',ascent='k_fann_ascent';
const flag='fann_echo_addressed', latch='k_fann_drain_latch';
const slot='expedition4:pamir_shadow_slot_0', publicProof='sogd_public:open';
const right='ArrowRight',left='ArrowLeft',up='ArrowUp',down='ArrowDown',jump='Space',dash='KeyC';
const kit=['dash','pogo','swim'];
const oldProgress={coins:72,collected:['vessel:k_root:39,8','coins:k_root:31,14'],heartShards:1};

async function journey(page:Page,{spawn=well,abilities=kit,proof=1,rewards={},lang='ru',bosses=['nahang','bronze']}:{
  spawn?:string;abilities?:string[];proof?:number;rewards?:Record<string,number>;lang?:string;bosses?:string[];
}={}){
  await page.addInitScript(({slot,spawn,abilities,proof,rewards,oldProgress,publicProof,lang,bosses,flag})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    if(!localStorage.getItem('expedition4:pamir_shadow_settings'))localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang,music:0,sfx:0}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room:spawn,saveId:spawn,abilities,...oldProgress,visited:['l_cave','r_sogd_names',spawn],
      bosses,difficulty:'normal',amulets:[],equipped:[],
      flags:{[publicProof]:proof,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,[flag]:1,...rewards},
    }));
  },{slot,spawn,abilities,proof,rewards,oldProgress,publicProof,lang,bosses,flag});
  const tick=(n:number)=>page.evaluate(n=>{
    const g=(window as unknown as W).__game;
    for(let i=0;i<n;i++)g.update();
  },n);
  const read=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,ground:p.player.onGround,wet:p.player.inWater,swimming:p.player.swimming,
      hp:p.hp,maxHp:p.save.maxHp,bosses:p.save.bosses,air:p.player.air,light:p.light,deaths:p.save.deaths,double:p.player.doubleAvail,
      modal:!!p.modal,flags:p.save.flags,visited:p.save.visited,coins:p.save.coins,collected:p.save.collected,
      abilities:p.save.abilities,heartShards:p.save.heartShards,lang:g.settings.lang,current:p.current(p.player.cx,p.player.cy),lighting:p.lighting,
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

const noSwim=['dash','pogo'];
const advanced=['dash','pogo','wall','swim','light','double'];
const legacy={[latch]:1,'boss:dark':1,'boss:shadow':1,h_hatch:1};
const runoffX=44.5, shaftX=37.5, hatchX=14.5;
const trunk=[12,15,18,21,24,27,30,33];

async function wellToMouth(page:Page,j:J){
  await acrossWell(page,j,true);
  await j.walk(75.5,.23);
  for(const f of [14,17,20,23,25,28,31,34,36,39])await descend(j,well,f);
  await j.walk(47.7,.23);await feet(j,well,42);
  await j.walk(runoffX,.23);await j.tick(24);await feet(j,well,44);
  await descend(j,well,47);
}
async function enterDrain(page:Page,j:J,info?:TestInfo){
  await wellToMouth(page,j);
  const prior=(await j.read()).visited.includes(drain);
  expect(await j.preview()).toBe(drain);
  expect((await j.read()).visited.includes(drain)).toBe(prior);
  await j.cross([down,jump],drain);
  const s=await feet(j,drain,2);
  expect(s.current).toBe(0);
  if(info)await j.snap(info,'fann-drain-real-d284-dry-catch');
}
async function inlet(j:J){
  await j.walk(hatchX,.24);
  for(const f of [5,8])await descend(j,drain,f);
  await j.walk(35.35,.24);
  await j.tick(16);
  await feet(j,drain,9);
}
async function dryDescent(j:J){
  await inlet(j);
  await j.walk(shaftX,.24);
  await j.tick(17);await feet(j,drain,12);
  for(const f of trunk.slice(1))await descend(j,drain,f);
  return feet(j,drain,33);
}
async function dryAscent(page:Page,j:J){
  await j.walk(shaftX,.24);
  const f=(await j.read()).y;
  expect(trunk).toContain(f);
  for(const level of trunk.slice(0,trunk.indexOf(f)).reverse())await hop(j,drain,level);
  await j.walk(36.55,.24);
  await aim(page,j,left,11,22);await feet(j,drain,9);
  await j.walk(hatchX,.24);
  await hop(j,drain,8);
}
async function northHatch(page:Page,j:J){
  await dryAscent(page,j);
  await j.walk(hatchX,.24);
  for(const f of [5,2])await hop(j,drain,f);
}
async function outToWell(j:J,info?:TestInfo){
  expect(await j.preview()).toBe(well);
  await j.cross(jump,well);
  const s=await j.read();
  expect(s).toMatchObject({room:well,air:600,wet:false,hp:5,deaths:0,ground:true});
  expect(s.y).toBe(47);
  if(info)await j.snap(info,'fann-drain-real-d286-well-return');
}
async function ascendWell(page:Page,j:J){
  await j.walk(runoffX,.24);
  const f=(await j.read()).y;
  if(f===49)await hop(j,well,47);
  await hop(j,well,44);
  await aim(page,j,right,6,17);await feet(j,well,42);
  await j.walk(50.25,.22);
  await aim(page,j,right,6,22);await feet(j,well,39);
  await j.walk(75.5,.24);
  for(const y of [36,34,31,28,25,23,20,17,14,11])await hop(j,well,y);
}

test('Отвод ручья: настоящий сухой спуск и возврат без дара пловца, без новых флагов',async({page},info)=>{
  test.setTimeout(65000);
  const j=await journey(page,{abilities:noSwim});
  const initial=await raw(page);
  expect(j.landed).toMatchObject({room:well,y:11,ground:true,abilities:noSwim,...oldProgress});
  await enterDrain(page,j,info);
  const bottom=await dryDescent(j);
  expect(bottom).toMatchObject({swimming:false,current:0,light:3,abilities:noSwim,...oldProgress});
  expect(bottom.flags[latch]??0).toBe(0);
  await j.walk(35.6,.22);
  await descend(j,drain,35);
  expect((await feet(j,drain,35)).current).toBe(0);
  await j.snap(info,'fann-drain-no-swim-safe-dry-turn');
  await hop(j,drain,33);
  await northHatch(page,j);
  await outToWell(j,info);
  await ascendWell(page,j);
  expect(await raw(page)).toBe(initial);
});

test('Отвод ручья: настоящий старый адрес сохраняется сухим даже без дара пловца',async({page},info)=>{
  const j=await journey(page,{spawn:drain,abilities:noSwim,rewards:legacy});
  const save=await raw(page);
  expect(j.landed).toMatchObject({room:drain,hp:5,air:600,ground:true,wet:false,flags:legacy,abilities:noSwim,...oldProgress});
  expect(j.landed.current).toBe(0);
  await j.snap(info,'fann-drain-legacy-dry-start');
  expect(await raw(page)).toBe(save);
});

test('Отвод ручья: старый несовместимый адрес возвращает к Шахте, не придумывая отклик или победу',async({page})=>{
  const rewards={[flag]:0,[latch]:1,'boss:dark':0,'song:dark':1,archived_drain:7};
  const j=await journey(page,{spawn:drain,rewards,abilities:advanced});
  expect(await feet(j,ascent,28)).toMatchObject({abilities:advanced,flags:rewards,...oldProgress});
  expect(JSON.parse((await raw(page))!)).toMatchObject({room:ascent,saveId:ascent,flags:rewards,abilities:advanced,...oldProgress});
});

test('Отвод ручья: старое оглашение нельзя подделать засовом, сохранённые записи остаются',async({page})=>{
  const j=await journey(page,{spawn:drain,proof:0,rewards:legacy,abilities:advanced});
  expect(await feet(j,'r_sogd_names',28)).toMatchObject({flags:{[publicProof]:0,...legacy},abilities:advanced,...oldProgress});
  expect(JSON.parse((await raw(page))!)).toMatchObject({room:'r_sogd_names',saveId:'r_sogd_names',flags:legacy,abilities:advanced,...oldProgress});
});

type Sample={x:number;y:number;hp:number;air:number;wet:boolean;swimming:boolean;current:number};
type Stroke=(keys:string[],n:number)=>Promise<unknown>;
async function swimTo(j:J,stroke:Stroke,x:number,y:number,trace:Sample[]){
  for(let i=0;i<100;i++){
    const s=await j.read(),dx=x-s.x,dy=y-s.y;
    trace.push(s);
    if(s.room!==drain||s.hp!==5)throw new Error('The attempted swim left the dry/wet room or lost hearts: '+JSON.stringify(s));
    const keys=[];
    if(Math.abs(dx)>.35)keys.push(dx<0?left:right);
    if(Math.abs(dy)>.26)keys.push(dy<0?up:down);
    if(!keys.length)return s;
    const d=Math.abs(dx)+Math.abs(dy);
    await stroke(keys,d>5?13:d>1.35?7:3);
  }
  throw new Error('Could not swim to '+x+'/'+y+': '+JSON.stringify(await j.read()));
}
async function belowBaffle(j:J,stroke:Stroke,fromWest:boolean,trace:Sample[]){
  if(fromWest){
    await swimTo(j,stroke,39.35,42.3,trace);
    await swimTo(j,stroke,48.7,42.3,trace);
  }else{
    await swimTo(j,stroke,49.9,42.3,trace);
    await swimTo(j,stroke,39.35,42.3,trace);
  }
  const submerged=trace.filter(s=>s.x>40.4&&s.x<46.6);
  expect(submerged.length).toBeGreaterThan(2);
  expect(submerged.every(s=>s.swimming&&s.air<600&&s.hp===5&&s.y>40.25&&s.y<44.6)).toBe(true);
  expect(submerged.some(s=>s.current>0)).toBe(true);
  const nadir=Math.min(...trace.map(s=>s.air));
  expect(nadir).toBeGreaterThan(300);
  expect(nadir).toBeLessThan(590);
  return nadir;
}
async function bench(j:J,trace:Sample[]){
  await swimTo(j,j.keys,47.85,36.7,trace);
  await swimTo(j,j.keys,50.45,36.7,trace);
  await j.keys([right,jump],18,25);
  await feet(j,drain,36);
}
async function westDry(j:J,trace:Sample[]){
  await swimTo(j,j.keys,39.35,36.7,trace);
  await j.keys([jump],24,22);
  await feet(j,drain,33);
}

test('Отвод ручья: настоящий заплыв под камнем туда и назад с воздухом, тихой находкой и запечатанными гранями',async({page},info)=>{
  test.setTimeout(80000);
  const j=await journey(page,{abilities:advanced,rewards:{...legacy,'boss:dark':0}});
  const before=await raw(page),prev=await j.read();
  await enterDrain(page,j,info);
  await dryDescent(j);
  for(let i=0;i<3;i++)await j.keys(['KeyF'],3,23);
  expect(await feet(j,drain,33)).toMatchObject({light:0,current:0});
  await j.snap(info,'fann-drain-readable-water-at-zero-light');
  await j.walk(39.34,.23);
  await descendWet(j);
  const forward:Sample[]=[];
  const lowE=await belowBaffle(j,j.keys,true,forward);
  await j.snap(info,'fann-drain-genuine-east-underwater-current');
  await bench(j,forward);
  const surfaced=await feet(j,drain,36);
  expect(surfaced).toMatchObject({current:0,swimming:false,wet:false,...oldProgress});
  await j.walk(54.5,.23);
  await j.snap(info,'fann-drain-dry-bench-story-and-air');
  await j.cross([right,dash],airPocket,90);
  const east=await feet(j,drain,36);
  expect(east.x).toBeGreaterThan(57);
  expect(east.x).toBeLessThan(59);
  expect(east.visited).not.toContain(airPocket);
  expect(await j.preview()).toBeUndefined();
  await j.snap(info,'fann-drain-air-solid-boundary');
  await j.walk(50.4,.22);
  const inspection:Sample[]=[];
  await swimTo(j,j.keys,48.4,44.7,inspection);
  await j.cross(down,siphon,28);
  // Sample against the stone with the downward stroke still applied. Idle swim floats.
  await j.keys([down],14);
  const stone=await j.read();
  expect(stone).toMatchObject({room:drain,y:45,ground:true,swimming:true,hp:5});
  expect(stone.visited).not.toContain(siphon);
  expect(await j.preview()).toBeUndefined();
  await j.snap(info,'fann-drain-real-f45-basin-floor-future-siphon-stone');
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [Array.from({length:5},(_,i)=>p.map.get(59,23+i)),Array.from({length:4},(_,i)=>p.map.get(44+i,45))];
  })).toEqual([[1,1,1,1,1],[1,1,1,1]]);
  // The deliberate bottom inspection is not part of the ordinary west dive.
  // Take fresh air on the right before measuring that return leg.
  await swimTo(j,j.keys,49.9,36.7,inspection);
  await j.tick(85);
  expect(await j.read()).toMatchObject({room:drain,air:600,hp:5,deaths:0,current:0});
  const west:Sample[]=[];
  const lowW=await belowBaffle(j,j.keys,false,west);
  await j.snap(info,'fann-drain-genuine-west-underwater-current');
  await westDry(j,west);
  expect(await feet(j,drain,33)).toMatchObject({current:0,swimming:false,flags:prev.flags,...oldProgress});
  await northHatch(page,j);
  await outToWell(j,info);
  await ascendWell(page,j);
  expect(await raw(page)).toBe(before);
  const output=info.outputPath('native-drain-oxygen.json');
  await writeFile(output,JSON.stringify({east:lowE,west:lowW,dryAir:600,forward,inspection,back:west}));
  await info.attach('native-drain-oxygen',{path:output,contentType:'application/json'});
});

async function descendWet(j:J){
  await j.keys([down,jump],2,23);
  const wet=await j.read();
  expect(wet).toMatchObject({room:drain,wet:true,swimming:true,hp:5});
}

test('Отвод ручья: доверенный одиночный стик спускается из Колодца и гребёт под камнем',async({browser,baseURL},info)=>{
  test.setTimeout(75000);
  const context=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,
    serviceWorkers:'block',baseURL});
  try{
    const page=await context.newPage();
    await auditTouches(page);
    const j=await journey(page,{abilities:kit,lang:'tg'});
    const cdp=await context.newCDPSession(page);
    const hardware=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const coords=await page.evaluate(()=>{
      const v=(window as unknown as FannWindow).__view(),box=document.getElementById('game')!.getBoundingClientRect();
      const y=v.h-v.it-v.ib-55;
      const point=(dx:number,dy:number)=>{
        const u=(64+dx+v.il)/v.w,k=(y+dy+v.it)/v.h;
        return v.rot?{id:1,x:box.right-k*box.width,y:box.top+u*box.height}
          :{id:1,x:box.left+u*box.width,y:box.top+k*box.height};
      };
      return Object.fromEntries([-1,0,1].flatMap(dx=>[-1,0,1].map(dy=>[dx+','+dy,point(dx*19,dy*19)])));
    });
    const start=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[coords['0,0']!]});
    const end=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const stroke:Stroke=async(keys,n)=>{
      const x=keys.includes(left)?-1:keys.includes(right)?1:0,y=keys.includes(up)?-1:keys.includes(down)?1:0;
      const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[coords[x+','+y]!]});
      expect(await page.evaluate(bits=>(window as unknown as W).__game.input.touchMask&bits,bits)).toBe(bits);
      await j.tick(n);
    };
    await wellToMouth(page,j);
    const before=await hardware();
    await start();
    try{await stroke([down],30);await j.advance(drain,100);}
    finally{await end();}
    await j.tick(14);
    expect(await feet(j,drain,2)).toMatchObject({lang:'tg',current:0});
    expect(await hardware()).toMatchObject({maxActive:1,keyboard:before.keyboard,synthetic:0});
    await j.snap(info,'fann-drain-trusted-touch-dry-entry');

    // Stage only the long dry descent with keyboard, then observe that the
    // actual wet segment uses a single trusted finger without any key events.
    await dryDescent(j);await j.walk(39.34,.23);
    const beforeWater=await hardware();
    await start();
    const water:Sample[]=[];
    let low=600;
    try{
      await stroke([down],45);
      expect((await j.read()).swimming).toBe(true);
      low=await belowBaffle(j,stroke,true,water);
      await swimTo(j,stroke,48.75,36.7,water);
    }finally{await end();}
    await j.tick(65);
    const after=await j.read();
    expect(after).toMatchObject({room:drain,air:600,hp:5,deaths:0});
    expect(after.x).toBeGreaterThan(47);
    expect(low).toBeLessThan(590);
    expect(await hardware()).toMatchObject({maxActive:1,keyboard:beforeWater.keyboard,synthetic:0});
    expect((await hardware()).trusted.pointerdown).toBe(2);
    await j.snap(info,'fann-drain-trusted-touch-swim-and-refill');
  }finally{await context.close();}
});
