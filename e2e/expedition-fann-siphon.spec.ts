import { quietPassages } from './quiet-passages';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, type FannWindow } from './fann-input';
quietPassages();

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const drain='k_fann_drain',siphon='k_siphon';
const flag='fann_echo_addressed';
const slot='expedition4:pamir_shadow_slot_0', publicProof='sogd_public:open';
const right='ArrowRight',left='ArrowLeft',up='ArrowUp',down='ArrowDown',jump='Space',dash='KeyC';
const kit=['dash','pogo','wall','swim','light','double'];
const oldProgress={coins:72,collected:['vessel:k_root:39,8','coins:k_root:31,14'],heartShards:1};

async function journey(page:Page,{spawn=drain,abilities=kit,proof=1,rewards={},lang='ru',bosses=['nahang','bronze','dark']}:{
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
    const currents=p.ents.filter(e=>'flow' in e && 'readable' in e).map(e=>{
      const flow=e as {x:number;t:number;flow:number};
      return {x:flow.x/16,t:flow.t,flow:flow.flow};
    });
    return {currents,room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,ground:p.player.onGround,wet:p.player.inWater,swimming:p.player.swimming,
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

const hatchX=14.5,shaftX=37.5,trunk=[12,15,18,21,24,27,30,33];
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
type Sample={x:number;y:number;hp:number;air:number;wet:boolean;swimming:boolean;current:number};
type Stroke=(keys:string[],n:number)=>Promise<unknown>;
async function swimTo(j:J,stroke:Stroke,x:number,y:number,trace:Sample[],room=drain){
  for(let i=0;i<100;i++){
    const s=await j.read(),dx=x-s.x,dy=y-s.y;
    trace.push(s);
    if(s.room!==room||s.hp!==5)throw new Error('The attempted swim left the dry/wet room or lost hearts: '+JSON.stringify(s));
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
async function descendWet(j:J){
  await j.keys([down,jump],2,23);
  const wet=await j.read();
  expect(wet).toMatchObject({room:drain,wet:true,swimming:true,hp:5});
}

async function farDrainBench(j:J) {
  await dryDescent(j);
  await j.walk(39.34,.23);
  await descendWet(j);
  const trace:Sample[]=[];
  await belowBaffle(j,j.keys,true,trace);
  await bench(j,trace);
}
async function enterSiphon(j:J) {
  await j.walk(56.25,.25);
  await j.tick(20);
  await feet(j,drain,38);
  for(const f of [41,44,47]) await descend(j,drain,f);
  await j.keys([down,jump],2,30);
  await feet(j,drain,50);
  await j.walk(18,.30);
  await aimOnHatch(j);
  await j.cross([down,jump],siphon,68);
  await feet(j,siphon,5);
}
async function aimOnHatch(j:J) {
  await j.keys([jump],10);
  await j.keys([left],19,25);
  await j.walk(14.5,.25);
  await feet(j,drain,48);
}

type Throat={ dry:number; bank:number; target:number; dryTarget:number; floor:number; jet:number; direction:string };
const eastOut:Throat={dry:121.6,bank:119.4,target:105.6,dryTarget:102.8,floor:10,jet:106,direction:left};
const eastBack:Throat={dry:102.4,bank:105.8,target:119.3,dryTarget:122.3,floor:11,jet:106,direction:right};
const westOut:Throat={dry:80.6,bank:78.6,target:66.6,dryTarget:63.5,floor:10,jet:67,direction:left};
const westBack:Throat={dry:64.0,bank:66.5,target:78,dryTarget:81.5,floor:10,jet:67,direction:right};

async function phase(j:J, th:Throat) {
  // Wait on the dry bank (air at its maximum) rather than holding against
  // a reversed jet. The other throat must blow in the opposite direction.
  const sign=th.direction===left?-1:1;
  for(let i=0;i<44;i++){
    const s=await feet(j,siphon,(await j.read()).y);
    const current=s.currents.find(c=>c.x===th.jet);
    const other=s.currents.find(c=>c.x!==th.jet);
    if(current && other && Math.sign(current.flow)===sign && Math.sign(other.flow)===-sign && current.t%142<=20)
      return {current,other};
    await j.tick(7);
  }
  throw new Error('Expected readable current direction did not arrive: '+JSON.stringify(await j.read()));
}

async function wetThroat(j:J,th:Throat){
  await j.walk(th.dry,.29);
  await j.tick(12);
  const selected=await phase(j,th);
  const samples:Sample[]=[];
  if(th.direction===right){
    await j.keys([right,down],th===westBack?16:20);
    for(let i=0;i<22 && (await j.read()).y<13.9;i++)await j.keys([down],2);
  }else await j.keys([th.direction,down],20);
  const to=(x:number,y:number)=>swimTo(j,j.keys,x,y,samples,siphon);
  if(th.direction===left)await to(th.bank,14.125);
  const target=await pageSwim(j,th,samples);
  // Land on the visibly dry bank; do not use a second jump to skip the swim.
  expect(target.swimming).toBe(true);
  for(let i=0;i<18 && (await j.read()).y>10.75;i++)await j.keys([up],4);
  expect((await j.read()).y).toBeLessThanOrEqual(10.75);
  await j.keys([th.direction,up,jump],23,23);
  await j.walk(th.dryTarget,.43);
  await feet(j,siphon,th.floor);
  const inJet=samples.filter(s=>Math.abs(s.current)>1);
  expect(inJet.some(s=>s.swimming&&s.air<590&&Math.sign(s.current)===Math.sign(selected.current.flow))).toBe(true);
  expect(Math.min(...samples.map(s=>s.air))).toBeGreaterThan(250);
  return { selected, samples };
}

async function pageSwim(j:J,th:Throat,samples:Sample[],stroke:Stroke=j.keys){
  for(let i=0;i<46;i++){
    const s=await j.read();
    samples.push(s);
    if(th.direction===left?s.x<=th.target:s.x>=th.target)return s;
    const held=[th.direction];
    if(s.y<13.83)held.push(down);
    else if(s.y>14.55)held.push(up);
    await stroke(held,3);
  }
  throw new Error('Native flow did not carry swimmer to destination: '+JSON.stringify(await j.read()));
}

async function returnHatch(page:Page,j:J){
  // Lower east floor is f11, the vertical return needs native second impulse.
  await j.walk(126.5,.27);
  await aim(page,j,right,9,20);
  await feet(j,siphon,8);
  await j.walk(131.25,.25);
  await aim(page,j,right,9,18);
  await feet(j,siphon,5);
  await j.walk(134.5,.25);
  await j.keys([jump],32,23);
  await feet(j,siphon,5); // Single jump must not clear a five-tile ascent.
  await j.keys([jump],19,1);
  expect((await j.read()).double).toBe(true);
  await j.cross(jump,drain,44);
  await feet(j,drain,48);
}

test('Сифон: настоящий d408 из Отвода, два встречных горла в обе стороны и d409 двойным прыжком',async({page},info)=>{
  test.setTimeout(150000);
  const j=await journey(page);
  const start=j.landed, storage=await raw(page);
  expect(start).toMatchObject({room:drain,abilities:kit,bosses:['nahang','bronze','dark'],...oldProgress});
  await farDrainBench(j);
  await enterSiphon(j);
  await j.snap(info,'siphon-new-safe-catch-d408');
  await j.walk(128.3,.28);
  await j.tick(24);
  await j.walk(121.5,.29);
  await feet(j,siphon,11);
  const legs=[];
  legs.push(await wetThroat(j,eastOut));
  await j.snap(info,'siphon-east-out-dry-beak');
  legs.push(await wetThroat(j,westOut));
  await j.walk(52.5,.35);
  await feet(j,siphon,10);
  // The Bellows suite now checks the opened western seam in both directions.
  // Turn back from the real gauge here to keep checking the full wet return.
  await j.snap(info,'siphon-gauge-west-before-inspection-passage');
  expect((await j.read()).room).toBe(siphon);
  expect((await j.read()).visited).not.toContain('k_bellows');
  expect((await j.read()).visited).not.toContain('k_pipe');
  legs.push(await wetThroat(j,westBack));
  legs.push(await wetThroat(j,eastBack));
  await returnHatch(page,j);
  const final=await feet(j,drain,48);
  expect(final).toMatchObject({flags:start.flags,abilities:kit,...oldProgress});
  expect(await raw(page)).toBe(storage);
  await writeFile(info.outputPath('siphon-native-phases.json'),JSON.stringify(legs,null,2));
  await j.snap(info,'siphon-native-d409-return');
});

for(const disallow of ['dark','swim','double']){
  test('Сифон: старый адрес без '+disallow+' восстанавливается в Отводе, не выдавая права входа',async({page})=>{
    const abilities=kit.filter(a=>a!==disallow);
    const bosses=['nahang','bronze','dark'].filter(b=>b!==disallow);
    const wrong={'boss:shadow':1,k_fann_drain_latch:1};
    const j=await journey(page,{spawn:siphon,abilities,bosses,rewards:wrong});
    const start=await feet(j,drain,2);
    expect(start).toMatchObject({abilities,bosses,flags:wrong,...oldProgress});
    expect(JSON.parse((await raw(page))!)).toMatchObject({room:drain,saveId:drain,abilities,...oldProgress});
    if(disallow==='swim')return; // No fake underwater route without swimming.
    await farDrainBench(j);
    await j.keys([right,dash],98,20);
    const shut=await feet(j,drain,36);
    expect(shut.x).toBeGreaterThan(57);
    expect(shut.room).toBe(drain);
    expect(await j.preview()).toBeUndefined();
    await j.keys([down,jump],50,15);
    await feet(j,drain,36); // Physical shutter cannot be dropped through.
  });
}

test('Сифон: действительная архивная победа и оба дара оставляют старого игрока на сухом уступе',async({page})=>{
  const j=await journey(page,{spawn:siphon});
  expect(await feet(j,siphon,5)).toMatchObject({abilities:kit,bosses:['nahang','bronze','dark'],...oldProgress});
  expect(JSON.parse((await raw(page))!)).toMatchObject({room:siphon,saveId:siphon,abilities:kit,...oldProgress});
});


test('Сифон: одним доверенным пальцем можно нырнуть и выплыть к сухой полке',async({browser,baseURL})=>{
  const context=await browser.newContext({
    viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL,
  });
  try{
    const page=await context.newPage();
    await auditTouches(page);
    const j=await journey(page,{spawn:siphon});
    const cdp=await context.newCDPSession(page);
    const coords=await page.evaluate(()=>{
      const v=(window as unknown as FannWindow).__view(),box=document.getElementById('game')!.getBoundingClientRect();
      const point=(dx:number,dy:number)=>{
        const u=(64+dx+v.il)/v.w,k=(v.h-v.ib-55+dy)/v.h;
        return v.rot?{id:1,x:box.right-k*box.width,y:box.top+u*box.height}
          :{id:1,x:box.left+u*box.width,y:box.top+k*box.height};
      };
      return Object.fromEntries([-1,0,1].flatMap(dx=>[-1,0,1].map(dy=>[dx+','+dy,point(dx*19,dy*19)])));
    });
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    await j.walk(128.3,.28);await j.tick(24);
    await j.walk(eastOut.dry,.29);await feet(j,siphon,11);
    await phase(j,eastOut);
    const before=await audit(),samples:Sample[]=[];
    const stroke:Stroke=async(keys,n)=>{
      const x=keys.includes(left)?-1:keys.includes(right)?1:0,y=keys.includes(up)?-1:keys.includes(down)?1:0;
      const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[coords[x+','+y]!]});
      // Input can arrive just after CDP acknowledges a move, especially
      // when a player changes from a cardinal to a diagonal stroke.
      const directions=BIT.left|BIT.right|BIT.up|BIT.down;
      await page.waitForFunction(({bits,directions})=>
        ((window as unknown as W).__game.input.touchMask&directions)===bits,{bits,directions},{timeout:2500});
      await j.tick(n);
    };
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[coords['0,0']!]});
    try{
      await stroke([left,down],20);
      for(let i=0;i<22&&(await j.read()).y<13.9;i++)await stroke([down],2);
      expect((await j.read()).y).toBeGreaterThanOrEqual(13.9);
      const far=await pageSwim(j,eastOut,samples,stroke);
      expect(far).toMatchObject({swimming:true,wet:true,hp:5,deaths:0});
      for(let i=0;i<18&&(await j.read()).y>10.75;i++)await stroke([up],4);
      expect((await j.read()).y).toBeLessThanOrEqual(10.75);
      expect(samples.some(s=>s.current<-1&&s.swimming)).toBe(true);
      expect(Math.min(...samples.map(s=>s.air))).toBeGreaterThan(430);
    }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    expect(await audit()).toMatchObject({maxActive:1,keyboard:before.keyboard,synthetic:0});
  }finally{await context.close();}
});
