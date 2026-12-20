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
const right='ArrowRight',left='ArrowLeft',up='ArrowUp',down='ArrowDown',jump='Space',dash='KeyC';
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

test('Меха: соседние Ведро и Отстойник не видны и остаются закрыты в позднем слоте',async({page})=>{
  const j=await journey(page,{spawn:bellows,rewards:{k_fann_drain_latch:1,'boss:shadow':1,h_hatch:1}});
  await net(j);
  await launch(page,j);
  await j.keys([left,dash],90,18);
  const wall=await feet(j,bellows,26);
  expect(wall.x).toBeGreaterThan(192);
  expect(wall.visited).not.toContain('k_bucket');
  expect(wall.visited).not.toContain('k_sump');
  expect(await j.preview()).toBeUndefined();
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [
      Array.from({length:4},(_,i)=>p.map.get(0,7+i)),
      Array.from({length:4},(_,i)=>p.map.get(73+i,50)),
    ];
  })).toEqual([[1,1,1,1],[1,1,1,1]]);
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
