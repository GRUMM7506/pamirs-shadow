import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import type { Enemy } from '../src/game/entities/enemies';
import { BIT } from '../src/engine/input';
import { auditTouches, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const roots='k_root',ascent='k_fann_ascent',gallery='k_fann_gallery',drain='k_fann_return';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight', down = 'ArrowDown';
const jump = 'Space', dash = 'KeyC';
const kit = ['dash','pogo','swim','light'];
const publicProof = 'sogd_public:open';
const evidence={'sogd_edict:open':1,'sogd_cloth:open':1,'lamp:r_sogd_names:23,14':1,sogd_public:2};

async function journey(page:Page, {abilities=kit, rewards={}, spawn=roots, extra={}}:{
  abilities?:string[];rewards?:Record<string,number>;spawn?:string;extra?:Record<string,unknown>;
}={}){
  await page.addInitScript(({slot,abilities,rewards,spawn,extra,publicProof})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room:spawn,saveId:spawn,abilities,coins:41,collected:[],heartShards:0,
      visited:['l_cave','r_sogd_names',spawn],bosses:['nahang','bronze'],difficulty:'normal',amulets:[],equipped:[],
      flags:{[publicProof]:1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,...rewards},
      ...extra,
    }));
  },{slot,abilities,rewards,spawn,extra,publicProof});
  const tick=(n:number)=>page.evaluate(n=>{
    const g=(window as unknown as W).__game;
    for(let i=0;i<n;i++)g.update();
  },n);
  const keys=async(k:string[],n:number,settle=0)=>{
    for(const key of k)await page.keyboard.down(key);
    try{await tick(n);}finally{for(const key of k)await page.keyboard.up(key);}
    if(settle)await tick(settle);
  };
  const read=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,grounded:p.player.onGround,wet:p.player.inWater,
      hp:p.hp,deaths:p.save.deaths,flags:p.save.flags,
      doubleAvail:p.player.doubleAvail,vy:p.player.body.vy,modal:!!p.modal,star:p.perk('starjump'), light:p.light,air:p.player.air,
      toast:p.toast?.raw??p.toast?.text,
      collected:p.save.collected,heartShards:p.save.heartShards,coins:p.save.coins,visited:p.save.visited,saveId:p.save.saveId,abilities:p.save.abilities};
  });
  const load=async()=>{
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
  const walk=async(x:number,tol=.19)=>{
    for(let i=0;i<26;i++){
      const s=await read();
      if(Math.abs(x-s.x)<tol)return s;
      await keys([x>s.x?right:left],Math.max(1,Math.min(74,Math.floor((Math.abs(s.x-x)-tol)*6))),7);
    }
    throw new Error('Unreachable x='+x+': '+JSON.stringify(await read()));
  };
  const cross=async(input:string|string[],to:string,limit=155)=>{
    const keys=Array.isArray(input)?input:[input];
    for(const key of keys)await page.keyboard.down(key);
    try{
      await page.evaluate(({to,limit})=>{
        const g=(window as unknown as W).__game;
        for(let tick=0;tick<limit&&(g.scene as Play).def.id!==to;tick++)g.update();
      },{to,limit});
    }finally{for(const key of keys)await page.keyboard.up(key);}
    await tick(12);
    return read();
  };
  const preview=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    g.render(1);
    const a=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    return a?.current?.room.id;
  });
  const snap=async(info:TestInfo,name:string)=>{
    await page.evaluate(()=>(window as unknown as W).__game.render(1));
    await page.screenshot({path:info.outputPath(name+'.png')});
  };
  const bats=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter((e):e is Enemy=>'mobLook'in e&&e.mobLook==='bat'&&!e.dead).map(e=>({
      x:e.cx/16,y:(e.y+e.h)/16,state:e.state,t:e.stateT,windup:e.windup,
      hidden:e.hidden,hp:e.hp,vx:e.vx,vy:e.vy,
    }));
  });
  const landed=await load();
  return {tick,keys,read,load,walk,cross,preview,snap,bats,landed};
}
type J = Awaited<ReturnType<typeof journey>>;
async function feet(j:J,room:string,y:number){
  const s=await j.read();
  expect(s,JSON.stringify(s)).toMatchObject({room,y,grounded:true,wet:false});
  return s;
}
async function aimJump(page:Page,j:J,dir:string,height:number,distance:number){
  await page.keyboard.down(jump);
  try{await j.tick(height);await j.keys([dir],distance);}
  finally{await page.keyboard.up(jump);}
  await j.tick(24);
}
const downFeet=async(j:J,room:string,f:number)=>{
  await j.keys([down,jump],2,29);
  return feet(j,room,f);
};
const jumpFeet=async(j:J,room:string,f:number)=>{
  await j.keys([jump],34,16);
  return feet(j,room,f);
};
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  room:string;saveId:string;coins:number;collected:string[];heartShards:number;abilities:string[];flags:Record<string,number>;
},slot);

async function flight(page:Page,j:J,launch:number,floor:number,heading:string,second?:number){
  await j.walk(launch,.22);
  expect(await feet(j,ascent,floor)).toMatchObject({doubleAvail:true});
  const samples:{y:number;x:number;double:boolean;ground:boolean}[]=[];
  const record=(count:number)=>page.evaluate(count=>{
    const g=(window as unknown as W).__game;
    const p=g.scene as Play,seq=[];
    for(let i=0;i<count;i++){
      g.update();
      seq.push({y:p.player.bottom/16,x:p.player.cx/16,double:p.player.doubleAvail,ground:p.player.onGround});
    }
    return seq;
  },count);
  await page.keyboard.down(heading);
  await page.keyboard.down(jump);
  try{
    samples.push(...await record((second??58)-1));
    await page.keyboard.up(jump);
    samples.push(...await record(1));
    if(second!==undefined){
      await page.keyboard.down(jump);
      samples.push(...await record(58-second));
    }
  }finally{
    await page.keyboard.up(jump);
    await page.keyboard.up(heading);
  }
  samples.push(...await record(42));
  return {min:Math.min(...samples.map(s=>s.y)),extent:[Math.min(...samples.map(s=>s.x)),Math.max(...samples.map(s=>s.x))],
    consumed:samples.some(s=>!s.double),landed:await j.read()};
}

const launch=48.75;
const older={coins:75,heartShards:1,collected:['vessel:k_root:39,8','coins:k_root:31,14']};
const late={fann_echo_addressed:1,k_fann_drain_latch:1,'boss:dark':1,'boss:shadow':1,h_hatch:1};

async function fromRoots(page:Page,j:J,info?:TestInfo){
  await j.walk(80.55,.22);
  await feet(j,roots,28);
  await aimJump(page,j,left,9,18);
  await feet(j,roots,26);
  await j.walk(4.4,.24);
  const known=(await j.read()).visited.includes(ascent);
  expect(await j.preview()).toBe(ascent);
  expect((await j.read()).visited.includes(ascent)).toBe(known);
  if(info)await j.snap(info,'ascent-roots-real-west-jamb');
  const s=await j.cross(left,ascent,110);
  expect(s,JSON.stringify(s)).toMatchObject({room:ascent,y:28,hp:5,air:600,grounded:true,wet:false});
  if(info)await j.snap(info,'ascent-real-d269-dry-arrival');
}
async function toRoots(j:J,info?:TestInfo){
  await j.walk(85.35,.24);
  await feet(j,ascent,28);
  expect(await j.preview()).toBe(roots);
  const s=await j.cross(right,roots,105);
  expect(s,JSON.stringify(s)).toMatchObject({room:roots,y:28,hp:5,air:600,grounded:true,wet:false});
  if(info)await j.snap(info,'ascent-real-d275-return');
}

async function climbToLaunch(page:Page,j:J){
  await j.walk(62.5,.23);
  await feet(j,ascent,28);
  for(const f of [25,22])await jumpFeet(j,ascent,f);
  await j.walk(60.6,.22);
  await aimJump(page,j,left,6,21);
  await feet(j,ascent,20);
  // This is a solid old beam, not a one-way platform: rise beside its
  // eastern face and only then move over its top.
  await j.walk(57.53,.22);
  await aimJump(page,j,left,11,20);
  await feet(j,ascent,17);
  await j.walk(launch,.18);
}
async function backToDry(page:Page,j:J){
  const s=await j.read();
  if(s.y===11){
    await j.walk(43.35,.22);
    await j.keys([right],42,21);
  }
  const lower=await j.read();
  if(lower.y===20&&lower.x<48){
    await j.walk(47.25,.22);
    await aimJump(page,j,right,6,18);
    await feet(j,ascent,17);
  }
  await j.walk(72.45,.23);
  await j.tick(34);
  await feet(j,ascent,28);
}

test('Шахта: из Корней и обратно настоящим сухим проходом до получения Крыльев',async({page},info)=>{
  const j=await journey(page);
  expect(j.landed).toMatchObject({room:roots,y:28,hp:5,abilities:kit,star:false});
  const previous=await raw(page);
  await fromRoots(page,j,info);
  await climbToLaunch(page,j);
  expect(await feet(j,ascent,17)).toMatchObject({hp:5,abilities:kit});
  for(let i=0;i<3;i++)await j.keys(['KeyF'],3,23);
  expect((await j.read()).light).toBe(0);
  await j.snap(info,'ascent-real-zero-light-launch-before-wings');
  const only=await flight(page,j,launch,17,left);
  expect(only,JSON.stringify(only)).toMatchObject({consumed:false,landed:{room:ascent,hp:5,star:false,grounded:true}});
  expect(only.min).toBeGreaterThan(11);
  expect(only.landed.y).toBe(20);
  await backToDry(page,j);
  await toRoots(j,info);
  expect(await raw(page)).toEqual(previous);
});

test('Шахта: одинаковый разбег, ранний и поздний импульсы не проходят; правильный настоящий второй выводит на верхнюю полку',async({page},info)=>{
  test.setTimeout(65000);
  const abilities=[...kit,'double'];
  const j=await journey(page,{abilities,rewards:late});
  await fromRoots(page,j);
  for(const frame of [9,34,20]){
    await climbToLaunch(page,j);
    if(frame===9)await j.snap(info,'ascent-same-launch-under-hood');
    const v=await flight(page,j,launch,17,left,frame);
    expect(v,JSON.stringify({frame,...v})).toMatchObject({consumed:true,landed:{room:ascent,hp:5,grounded:true,star:false,abilities}});
    if(frame!==20){
      expect(v.min).toBeGreaterThan(11);
      expect(v.landed.y).toBe(20);
      await j.snap(info,frame===9?'ascent-early-hood-miss-safe':'ascent-late-miss-safe');
      await backToDry(page,j);
    }else{
      expect(v.landed.y).toBe(11);
      await j.snap(info,'ascent-native-correct-double-on-upper-shelf');
    }
  }
  await j.walk(4.45,.23);
  expect((await j.read()).visited).not.toContain(gallery);
  expect(await j.preview()).toBe(gallery);
  expect((await j.read()).visited).not.toContain(gallery);
  const arrived=await j.cross(left,gallery,105);
  expect(arrived,JSON.stringify(arrived)).toMatchObject({room:gallery,y:28,hp:5,grounded:true});
  await j.snap(info,'ascent-real-west-passage-to-gallery');
  expect(await j.preview()).toBe(ascent);
  const returned=await j.cross(right,ascent,105);
  expect(returned,JSON.stringify(returned)).toMatchObject({room:ascent,y:11,hp:5,grounded:true});
  await j.snap(info,'ascent-real-return-from-gallery');
  await backToDry(page,j);
  await toRoots(j);
});

test('Шахта: старый адрес без оглашения восстанавливается в Зале имён, сохранённые награды остаются',async({page})=>{
  const flags={...evidence,[publicProof]:0,old_broken_stair:7,fann_echo_addressed:1};
  const j=await journey(page,{spawn:ascent,abilities:[...kit,'double'],rewards:flags,extra:older});
  expect(j.landed).toMatchObject({room:'r_sogd_names',y:28,grounded:true,hp:5,abilities:[...kit,'double'],flags,...older});
  expect(await raw(page)).toMatchObject({room:'r_sogd_names',saveId:'r_sogd_names',abilities:[...kit,'double'],flags,...older});
});

test('Шахта: старое истинное оглашение открывает лишь безопасное начало и сухой возврат',async({page},info)=>{
  const j=await journey(page,{spawn:ascent,extra:{...older,flags:{[publicProof]:1,old_broken_stair:7},bosses:[]}});
  expect(j.landed).toMatchObject({room:ascent,y:28,hp:5,air:600,grounded:true,abilities:kit,...older});
  await j.tick(125);
  expect(await feet(j,ascent,28)).toMatchObject({hp:5,deaths:0});
  const bytes=await raw(page);
  await toRoots(j,info);
  expect(await raw(page)).toEqual(bytes);
});

async function reachService(j:J){
  await j.walk(46.55,.22);
  await feet(j,ascent,28);
  for(const f of [31,34,37,40,43,46,49])await downFeet(j,ascent,f);
}
async function climbService(j:J){
  await j.walk(46.55,.22);
  for(const f of [46,43,40,37,34,31,28])await jumpFeet(j,ascent,f);
}

for(const [label, paid] of [['до платежа',0],['после сохранённого отзвука',1]] as const){
  test('Шахта: нижний старый путь за камнем '+label+' и выход остаётся сухим',async({page},info)=>{
    const j=await journey(page,{rewards:{...late,fann_echo_addressed:paid}});
    await fromRoots(page,j);
    await reachService(j);
    await j.walk(44.5,.23);
    const sealed=await j.cross(down,drain,100);
    expect(sealed,JSON.stringify(sealed)).toMatchObject({room:ascent,y:49,hp:5,air:600,grounded:true,abilities:kit});
    expect(await j.preview()).toBeUndefined();
    expect(sealed.visited).not.toContain(drain);
    expect(sealed.flags.fann_echo_addressed).toBe(paid);
    const tiles=await page.evaluate(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return Array.from({length:4},(_,i)=>p.map.get(43+i,50));
    });
    expect(tiles).toEqual([1,1,1,1]);
    await j.snap(info,'ascent-physical-lower-stone');
    await climbService(j);
    await toRoots(j,info);
  });
}

test('Шахта: летучая мышь предупреждает, а своевременный рывок уводит к нормальному выходу',async({page},info)=>{
  const j=await journey(page);
  await fromRoots(page,j);
  expect(await j.bats()).toMatchObject([{state:0,windup:0,hp:2}]);
  await j.walk(46.55,.22);
  for(const f of [31,34,37,40,43])await downFeet(j,ascent,f);
  await j.walk(44.58,.22);
  await feet(j,ascent,43);
  const before=(await j.bats())[0];
  await page.keyboard.down(jump);
  await j.tick(2);
  await page.keyboard.down(left);
  try{
    await page.evaluate(()=>{
      const g=(window as unknown as W).__game,p=g.scene as Play;
      const bat=p.ents.find(e=>'mobLook'in e&&e.mobLook==='bat') as Enemy;
      for(let i=0;i<36&&bat.windup===0;i++)g.update();
    });
  }finally{await page.keyboard.up(left);await page.keyboard.up(jump);}
  const [tell]=await j.bats();
  expect(tell,JSON.stringify({before,tell,here:await j.read()})).toMatchObject({state:1,windup:20});
  await j.snap(info,'ascent-native-bat-first-warning');
  await j.keys([right,dash],22);
  await j.keys([right],9,9);
  const [moving]=await j.bats();
  expect(moving,JSON.stringify(moving)).toMatchObject({state:2,windup:0});
  expect(Math.abs(moving!.vx)+Math.abs(moving!.vy)).toBeGreaterThan(0);
  const s=await j.read();
  expect(s).toMatchObject({room:ascent,hp:5,deaths:0});
  await j.snap(info,'ascent-bat-real-flight-and-dash');
  // Stay within the board's broad overlap and immediately climb from
  // the first genuine catches. Fine horizontal aiming is not needed.
  if(s.x<44.1||s.x>49.8)await j.walk(46.55,1.6);
  await page.keyboard.down('KeyV');
  try{
    const chain=[49,46,43,40,37,34,31,28];
    const floor=await j.read();
    expect(chain,JSON.stringify(floor)).toContain(floor.y);
    for(const f of chain.slice(chain.indexOf(floor.y)+1)){
      await j.keys([jump],28);
      await page.evaluate(f=>{
        const g=(window as unknown as W).__game;
        const p=g.scene as Play;
        for(let i=0;i<18&&(!p.player.onGround||p.player.bottom!==f*16);i++)g.update();
      },f);
      expect(await feet(j,ascent,f)).toMatchObject({deaths:0});
    }
  }finally{await page.keyboard.up('KeyV');}
  const safe=await feet(j,ascent,28);
  expect(safe.hp).toBeGreaterThanOrEqual(4);
  const returned=await j.cross([right,dash],roots,340);
  expect(returned,JSON.stringify(returned)).toMatchObject({room:roots,y:28,air:600,grounded:true,deaths:0});
  expect(returned.hp).toBeGreaterThanOrEqual(4);
  await info.attach('native-bat-retreat-health',{body:JSON.stringify({afterDash:s.hp,onMainFloor:safe.hp,inRoots:returned.hp}),contentType:'application/json'});
  await j.snap(info,'ascent-bat-retreat-real-return-to-roots');
});

test('Шахта: доверенные сенсорные попытки из одной точки подтверждают ранний, поздний и удачный второй толчки',async({browser,baseURL},info)=>{
  test.setTimeout(80000);
  const ctx=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const abilities=[...kit,'double'];
    const j=await journey(page,{spawn:ascent,abilities});
    const points=await page.evaluate(()=>{
      const w=window as unknown as FannWindow;
      const b=w.__touch.buttons().find(b=>b.id==='jump')!;
      const v=w.__view(),box=document.getElementById('game')!.getBoundingClientRect();
      const stickY=v.h-v.it-v.ib-55;
      const point=(x:number,y:number,id:number)=>{
        const u=(x+v.il)/v.w,k=(y+v.it)/v.h;
        return v.rot?{id,x:box.right-k*box.width,y:box.top+u*box.height}
          :{id,x:box.left+u*box.width,y:box.top+k*box.height};
      };
      return {stick:point(64,stickY,2),left:point(32,stickY,2),jump:point(b.x,b.y,1)};
    });
    const cdp=await ctx.newCDPSession(page);
    const press=async()=>{
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points.stick]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[points.left]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points.left,points.jump]});
    };
    const release=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    for(const frame of [9,34,20]){
      await climbToLaunch(page,j);
      const before=await j.read();
      expect(before).toMatchObject({room:ascent,y:17,grounded:true,star:false,abilities});
      expect(Math.abs(before.x-launch)).toBeLessThan(.2);
      const baseline=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
      await press();await j.tick(frame-1);
      expect(await page.evaluate(bits=>(window as unknown as FannWindow).__game.input.touchMask & bits,BIT.left|BIT.jump)).toBe(BIT.left|BIT.jump);
      await release();await j.tick(1);
      await press();await j.tick(4);
      expect((await j.read()).doubleAvail).toBe(false);
      await j.tick(58-frame-4);
      await release();await j.tick(42);
      const result=await j.read();
      expect(result,JSON.stringify({frame,before,result})).toMatchObject({room:ascent,hp:5,grounded:true,star:false,abilities});
      const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
      expect(audit).toMatchObject({maxActive:2,keyboard:baseline,synthetic:0});
      if(frame===20){
        expect(result.y).toBe(11);
        await j.snap(info,'ascent-touch-native-upper-landing');
      }else{
        expect(result.y).toBe(20);
        await backToDry(page,j);
      }
    }
    expect((await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit)).trusted.pointerdown).toBe(12);
  }finally{await ctx.close();}
});

test('Шахта: уже изученные цепкие руки не перехватывают правильный второй толчок',async({page},info)=>{
  const abilities=[...kit,'double','wall'];
  const j=await journey(page,{spawn:ascent,abilities});
  await climbToLaunch(page,j);
  const v=await flight(page,j,launch,17,left,20);
  expect(v,JSON.stringify(v)).toMatchObject({consumed:true,landed:{room:ascent,y:11,hp:5,grounded:true,star:false,abilities}});
  await j.snap(info,'ascent-valid-second-impulse-with-owned-wall');
});
