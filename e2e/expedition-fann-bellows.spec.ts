import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const bellows='k_bellows',siphon='k_siphon';
const flag='fann_echo_addressed';
const slot='expedition4:pamir_shadow_slot_0', publicProof='sogd_public:open';
const right='ArrowRight',left='ArrowLeft',up='ArrowUp',down='ArrowDown',jump='Space';
const kit=['dash','pogo','wall','swim','light','double'];
const oldProgress={coins:72,collected:['vessel:k_root:39,8','coins:k_root:31,14'],heartShards:1};

async function journey(page:Page,{spawn=siphon,abilities=kit,proof=1,rewards={},lang='ru',bosses=['nahang','bronze','dark']}:{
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
    const pump=p.ents.find(e=>'part' in e && e.part==='tank' && 'fillProgress' in e) as undefined | {
      status:(t:number)=>string; remaining:(t:number)=>number; fillProgress:(t:number)=>number;
    };
    const time=p.roomTime;
    return {time,pump:pump?{mode:pump.status(time),left:pump.remaining(time),fill:pump.fillProgress(time)}:null,
      vy:p.player.body.vy, recoil:p.player.pogoSafe,currents,room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,ground:p.player.onGround,wet:p.player.inWater,swimming:p.player.swimming,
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
type Sample={x:number;y:number;hp:number;air:number;wet:boolean;swimming:boolean;current:number};
type Stroke=(keys:string[],n:number)=>Promise<unknown>;
async function swimTo(j:J,stroke:Stroke,x:number,y:number,trace:Sample[],room=siphon){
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
type Throat={ dry:number; bank:number; target:number; dryTarget:number; floor:number; jet:number; direction:string };
const eastOut:Throat={dry:121.6,bank:119.4,target:105.6,dryTarget:102.8,floor:10,jet:106,direction:left};
const westOut:Throat={dry:80.6,bank:78.6,target:66.6,dryTarget:63.5,floor:10,jet:67,direction:left};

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
  await j.keys([th.direction,down],20);
  await swimTo(j,j.keys,th.bank,14.125,samples,siphon);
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


async function aim(page:Page,j:J,dir:string,delay=8,travel=22){
  await page.keyboard.down(jump);
  try{await j.tick(delay);await j.keys([dir],travel);}
  finally{await page.keyboard.up(jump);}
  await j.tick(23);
}

async function siphonWest(page:Page,j:J,info?:TestInfo){
  await feet(j,siphon,5);
  await j.walk(128.3,.28);
  await j.tick(24);
  await j.walk(121.6,.29);
  await feet(j,siphon,11);
  await wetThroat(j,eastOut);
  await wetThroat(j,westOut);
  await j.walk(52.5,.33);
  await feet(j,siphon,10);
  if(info)await j.snap(info,'bellows-at-previous-native-gauge');
  await j.walk(19.6,.24);
  await j.tick(15);
  await feet(j,siphon,12);
  await aim(page,j,left,6,20);
  await feet(j,siphon,11);
  await j.walk(3.4,.29);
}

async function enter(j:J){
  await j.cross(left,bellows,90);
  const got=await feet(j,bellows,28);
  expect(got.x).toBeGreaterThan(234);
  expect(got.pump?.mode).toBe('idle');
}
async function leave(j:J){
  await j.cross(right,siphon,130);
  await feet(j,siphon,11);
}
async function net(j:J){
  await j.walk(216.5,.3);
  await j.tick(32);
  await feet(j,bellows,32);
}
async function launch(page:Page,j:J){
  await j.walk(205.6,.24);
  await aim(page,j,left,7,17);
  await feet(j,bellows,29);
  await aim(page,j,left,10,22);
  await feet(j,bellows,26);
  await j.walk(201.5,.16);
}

async function over(j:J,x:number){
  // At the low-net start a real second impulse supplies the missing height.
  const s=await j.read();
  const dir=s.x>x?left:right;
  if(s.y===32){
    await j.walk(x,.28);
    await j.keys([jump],19,1);
    await j.keys([jump],15);
  }else{
    await j.keys([jump,dir],Math.max(8,Math.round(Math.abs(s.x-x)*6)));
  }
  for(let i=0;i<56;i++){
    const t=await j.read();
    if(Math.abs(t.x-x)>.29)await j.keys([t.x>x?left:right],1);
    else if(t.vy>0.36 && t.y>=26.98 && t.y<28.0 && !t.ground)return t;
    else await j.tick(1);
  }
  throw new Error('Cannot aim downstrike over membrane at x='+x+': '+JSON.stringify(await j.read()));
}
async function strike(j:J,x:number){
  await over(j,x);
  await j.keys([down,'KeyX'],6);
  return j.read();
}

async function fallingAtMembrane(j:J,minX:number,maxX:number){
  for(let i=0;i<45;i++){
    const at=await j.read();
    if(at.x>=minX&&at.x<=maxX&&at.y>=27.1&&at.y<28&&at.vy>0&&!at.ground)return at;
    await j.tick(1);
  }
  throw new Error('Missed falling membrane window: '+JSON.stringify(await j.read()));
}
type MembraneStrike=()=>Promise<void>;
const keyboardStrike=(j:J)=>j.keys([down,'KeyX'],4);
async function prime(j:J,hit:MembraneStrike=()=>keyboardStrike(j)){
  await j.keys([right,jump],41);
  await fallingAtMembrane(j,206.4,208.6);
  await hit();
  return j.read();
}
async function transfer(j:J,hit:MembraneStrike=()=>keyboardStrike(j)){
  await j.keys([right],13);
  await j.keys([right,jump],22);
  await fallingAtMembrane(j,212.3,214.6);
  await hit();
  return j.read();
}

test('Меха: от отметки Сифона до сухого разворота, левая и правая мембраны и обратный ход',async({page},info)=>{
  test.setTimeout(145000);
  const j=await journey(page);
  const storage=await raw(page),before=j.landed.flags;
  await siphonWest(page,j);
  await enter(j);
  await j.snap(info,'bellows-live-d410-safe-entry');
  await leave(j);
  await j.walk(3.4,.30);
  await enter(j);
  await net(j);
  const rightFirst=await strike(j,213.5);
  expect(rightFirst.pump?.mode).toBe('idle');
  expect(rightFirst.recoil).toBeGreaterThan(0);
  await j.tick(48);
  await feet(j,bellows,32);
  await launch(page,j);
  const armed=await prime(j);
  expect(armed.pump?.mode,JSON.stringify(armed)).toBe('primed');
  expect(armed.pump?.left).toBeGreaterThan(0);
  await j.tick(134);
  await feet(j,bellows,32);
  expect((await j.read()).pump?.mode).toBe('expired');
  await strike(j,213.5);
  await j.tick(48);
  await feet(j,bellows,32);
  expect((await j.read()).pump?.mode).toBe('expired');
  await launch(page,j);
  expect((await prime(j)).pump?.mode).toBe('primed');
  const full=await transfer(j);
  expect(full.pump?.mode,JSON.stringify(full)).toBe('filled');
  expect(full.pump?.fill).toBeGreaterThan(0);
  expect(full).toMatchObject({hp:5,deaths:0,light:j.landed.light,flags:before,...oldProgress});
  await j.tick(46);
  expect((await j.read()).pump).toMatchObject({mode:'filled',fill:1,left:0});
  await j.snap(info,'bellows-native-two-strikes-filled');
  await climbEast(page,j);
  await leave(j);
  await j.walk(3.4,.29);
  await enter(j);
  expect((await j.read()).pump?.mode).toBe('idle');
  await leave(j);
  expect(await raw(page)).toBe(storage);
  await j.snap(info,'bellows-native-d411-unscripted-return');
  await writeFile(info.outputPath('bellows-native-state.json'),JSON.stringify({rightFirst,armed,full},null,2));
});

test('Меха: старый слот без победы Тьмы отходит к безопасному Отводу, без нового ключа',async({page})=>{
  const j=await journey(page,{spawn:bellows,bosses:['nahang','bronze'],rewards:{'boss:shadow':1}});
  expect(await feet(j,'k_fann_drain',2)).toMatchObject({abilities:kit,...oldProgress});
  expect(JSON.parse((await raw(page))!)).toMatchObject({room:'k_fann_drain',saveId:'k_fann_drain',abilities:kit,...oldProgress});
});

test('Меха: без настоящего удара вниз бак не запускается, а восточный выход свободен',async({page})=>{
  const abilities=kit.filter(a=>a!=='pogo');
  const j=await journey(page,{spawn:bellows,abilities});
  const storage=await raw(page);
  expect(await feet(j,bellows,28)).toMatchObject({abilities,...oldProgress});
  await net(j);
  const wrong=await strike(j,207.5);
  expect(wrong.pump?.mode).toBe('idle');
  expect(wrong.recoil).toBe(0);
  await j.tick(48);
  await feet(j,bellows,32);
  await climbEast(page,j);
  await leave(j);
  expect(await raw(page)).toBe(storage);
});

async function climbEast(page:Page,j:J){
  await j.walk(218.4,.24);
  await aim(page,j,right,8,22);
  await feet(j,bellows,30);
  await j.walk(226.5,.25);
  await aim(page,j,right,8,22);
  await feet(j,bellows,28);
}

test('Меха: прежний сухой ход к Черпаку и новый отдельный затвор Плавания',async({page})=>{
  const j=await journey(page,{spawn:bellows,rewards:{k_fann_drain_latch:1,'boss:shadow':1,h_hatch:1}});
  await feet(j,bellows,28);
  expect((await j.read()).visited).not.toContain('k_sump');
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [
      Array.from({length:5},(_,i)=>p.map.get(0,6+i)),
      Array.from({length:4},(_,i)=>p.map.get(73+i,50)),
      p.map.solids.find(s=>s.x===73*16&&s.y===50*16&&s.w===4*16&&s.h===16)?.active,
    ];
  })).toEqual([[0,0,0,0,0],[4,4,4,4],false]);
});

test.describe('Сенсорные меха',()=>{
  test.use({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1});

  test('две мембраны принимают настоящие Down и Удар двумя пальцами',async({page,context},info)=>{
    test.setTimeout(50000);
    await auditTouches(page);
    const j=await journey(page,{spawn:bellows});
    const initial=await raw(page);
    await feet(j,bellows,28);
    await net(j);
    // Keyboard only stages the proven positions. Each downstroke is native
    // touch, dispatched to the unmodified game control surface.
    await launch(page,j);
    const cdp=await context.newCDPSession(page);
    const audit=()=>page.evaluate(()=>{
      const w=window as unknown as FannWindow;
      return {a:w.__fannTouchAudit,mask:w.__game.input.touchMask,cur:w.__game.input.cur};
    });
    const hit=async()=>{
      const before=await audit();
      expect(before.cur).toBe(0);
      // New helper each time: CDP releases immediately, without its live-loop
      // release() wait, since this suite advances fixed simulation manually.
      const tap=new FannTouch(page,cdp);
      try{
        await tap.stick(0,20);
        await tap.button('attack');
        await tap.mask(BIT.down|BIT.attack);
        await j.tick(4);
        const after=await audit();
        expect(after.a.keyboard).toBe(before.a.keyboard);
        expect(after.a.synthetic).toBe(0);
        expect(after.a.maxActive).toBe(2);
        expect(after.a.trusted.pointerdown).toBe((before.a.trusted.pointerdown??0)+2);
      }finally{
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
    };
    const leftHit=await prime(j,hit);
    expect(leftHit.pump?.mode,JSON.stringify(leftHit)).toBe('primed');
    expect(leftHit.recoil).toBeGreaterThan(0);
    const rightHit=await transfer(j,hit);
    expect(rightHit.pump?.mode,JSON.stringify(rightHit)).toBe('filled');
    expect(rightHit.recoil).toBeGreaterThan(0);
    await j.tick(38);
    expect((await j.read()).pump).toMatchObject({mode:'filled',fill:1,left:0});
    expect(await raw(page)).toBe(initial);
    await j.snap(info,'bellows-trusted-touch-full-tank');
  });
});

test('Черпак: настоящий путь из Мехов, посадка в первый черпак и обратный стык',async({page},info)=>{
  test.setTimeout(75000);
  const j=await journey(page,{spawn:bellows});
  const original=await raw(page);
  const bucket='k_bucket';
  await feet(j,bellows,28);
  await net(j);await launch(page,j);
  await j.walk(96.0,.9);await feet(j,bellows,26);
  for(const f of [25,22,19,16,13]){
    await j.keys([jump],39,11);
    await feet(j,bellows,f);
  }
  await j.walk(92.5,.7);
  await aim(page,j,left,6,26);
  await feet(j,bellows,10);
  await j.walk(30.2,.6);await feet(j,bellows,12);
  await aim(page,j,left,6,24);
  await feet(j,bellows,11);
  await j.snap(info,'bellows-actual-west-service-approach');
  const reached=await j.cross(left,bucket,255);
  expect(reached).toMatchObject({room:bucket,y:113,ground:true,wet:false,hp:5});
  expect(reached.visited).toContain(bucket);
  const gear=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'period' in e && e.x===71*16)!;
    return {phase:e.t%430,y:e.y/16,feet:p.player.bottom/16, x:p.player.cx/16};
  });
  await j.walk(77.5,.6);
  for(let i=0;i<86&&(await gear()).phase>6;i++)await j.tick(5);
  expect((await gear()).phase).toBeLessThanOrEqual(6);
  await aim(page,j,left,5,23);
  let ride=await gear();
  expect(ride.x).toBeGreaterThan(71.25);
  expect(ride.x).toBeLessThan(75.75);
  expect(ride.feet).toBe(ride.y);
  await j.tick(110);
  ride=await gear();
  expect(ride.feet).toBe(ride.y);
  expect(ride.y).toBeLessThan(100);
  await j.snap(info,'first-native-bucket-in-motion');
  for(let i=0;i<90&&(await gear()).y<111.5;i++)await j.tick(5);
  await j.keys([right,jump],45,20);
  await feet(j,bucket,113);
  await j.snap(info,'bucket-dry-return-to-bellows');
  const back=await j.cross(right,bellows,170);
  expect(back).toMatchObject({room:bellows,y:11,ground:true,wet:false,hp:5});
  expect(await raw(page)).toBe(original);
});

test('Шахта соляных вёдер: сухой стык Черпака, тормоз, верхний причал и обратный люк',async({page},info)=>{
  test.setTimeout(120000);
  const bucket='k_bucket', shaft='k_lift';
  const j=await journey(page,{spawn:bucket});
  // Continuous play from the top dry Bucket deck. Its separate three-bucket ride is exercised by the 045 scenario.
  await page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    p.player.place(15.5*16-p.player.body.w/2,13*16-p.player.body.h);
  });
  await j.tick(6);
  await feet(j,bucket,13);
  for(const f of [11,8,5,2]){
    await j.keys([jump],35,10);
    await feet(j,bucket,f);
  }
  await j.snap(info,'bucket-upper-live-approach');
  const enter=await j.cross(jump,shaft,55);
  expect(enter.room).toBe(shaft);
  const go=async(x:number)=>{
    for(let i=0;i<50;i++){
      const s=await j.read();
      if(s.x>=x) return s;
      await j.keys([jump,right],14,16);
    }
    throw new Error('shaft dock '+x+': '+JSON.stringify(await j.read()));
  };
  await go(99.3);
  await j.keys([],32);
  const carriage=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const cage=p.ents.find(e=>'solid' in e && e.x===98*16)!;
    return {y:cage.y/16,feet:p.player.bottom/16};
  });
  for(let i=0;i<110&&(await carriage()).y>107;i++) await j.tick(3);
  expect(await carriage()).toEqual({y:107,feet:107});
  await j.walk(113.1,.2);
  await feet(j,shaft,107);
  await j.keys([right,'KeyX'],7,12);
  expect((await j.read()).flags['design:lift']).toBe(1);
  expect(JSON.parse((await raw(page))!).flags['design:lift']).toBe(1);
  await j.snap(info,'shaft-brake-actual-melee');
  await j.walk(102,.5);
  for(let i=0;i<160&&(await carriage()).y>42;i++) await j.tick(3);
  expect(await carriage()).toEqual({y:42,feet:42});
  await j.snap(info,'salt-cage-at-upper-dock');
  await j.tick(385);
  expect(await carriage()).toEqual({y:159,feet:159});
  await j.walk(75,.45);
  for(let i=0;i<5&&(await j.read()).room===shaft;i++) await j.cross(down,bucket,28);
  const back=await j.read();
  expect(back,JSON.stringify(back)).toMatchObject({room:bucket,wet:false,hp:5,deaths:0});
  await j.snap(info,'shaft-real-return-to-bucket');
});

test('Каменные весы: без тормоза верхний сухой люк не выпускает даже с Крыльями',async({page})=>{
  const shaft='k_lift';
  const j=await journey(page,{spawn:shaft});
  // Isolate the locked mouth; the normal route below cannot call the upper dock.
  await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.player.place(74.5*16-p.player.body.w/2,38*16-p.player.body.h);
  });
  await j.tick(10);
  await feet(j,shaft,38);
  await j.keys([jump],15,2);
  await j.cross(jump,'k_scale',40);
  const blocked=await j.read();
  expect(blocked.room).toBe(shaft);
  expect(blocked.visited).not.toContain('k_scale');
  expect(blocked.flags['design:lift']).toBeUndefined();
  expect(await j.preview()).toBeUndefined();
});

test('Каменные весы: снять настоящий тормоз, доехать до причала, подняться в Весы и вернуться',async({page},info)=>{
  test.setTimeout(120000);
  const shaft='k_lift',scale='k_scale';
  const j=await journey(page,{spawn:shaft});
  const go=async(x:number)=>{
    for(let i=0;i<50;i++){
      const s=await j.read();
      if(s.x>=x) return s;
      await j.keys([jump,right],14,16);
    }
    throw new Error('shaft dock '+x+': '+JSON.stringify(await j.read()));
  };
  await go(99.3);
  await j.keys([],32);
  const carriage=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const cage=p.ents.find(e=>'solid' in e && e.x===98*16)!;
    return {y:cage.y/16,feet:p.player.bottom/16};
  });
  for(let i=0;i<110&&(await carriage()).y>107;i++) await j.tick(3);
  expect(await carriage()).toEqual({y:107,feet:107});
  await j.walk(113.1,.28);
  await j.keys([right,'KeyX'],7,12);
  const earned=await raw(page);
  expect(JSON.parse(earned!).flags['design:lift']).toBe(1);
  await j.walk(102,.5);
  for(let i=0;i<160&&(await carriage()).y>42;i++) await j.tick(3);
  expect(await carriage()).toEqual({y:42,feet:42});
  await j.walk(93.5,.55);
  await aim(page,j,left,8,23);
  await feet(j,shaft,40);
  await j.walk(84.3,.5);
  await aim(page,j,left,8,24);
  await feet(j,shaft,38);
  await j.walk(74.5,.5);
  await j.keys([jump],15,2);
  await j.cross(jump,scale,40);
  expect(await j.read()).toMatchObject({room:scale,hp:5,air:600,wet:false,deaths:0});
  await j.snap(info,'scale-real-upward-brake-transition');
  // Land east of the hatch, then ascend the dry face into the ready lower gallery.
  await j.keys([right,jump],24,14);
  await j.walk(56,.7);
  await feet(j,scale,285);
  await j.snap(info,'scale-first-dry-dock');
  await j.walk(50,.6);
  await j.keys([left],31,15);
  if((await j.read()).room===scale)await j.walk(44.5,.6);
  for(let i=0;i<6&&(await j.read()).room===scale;i++)await j.cross(down,shaft,30);
  expect(await j.read()).toMatchObject({room:shaft,hp:5,air:600,wet:false,deaths:0});
  expect(await raw(page)).toBe(earned);
  await j.snap(info,'scale-physical-return-into-salt-shaft');
});
