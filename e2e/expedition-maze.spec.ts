import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import type { Enemy } from '../src/game/entities/enemies';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const crystal = 'k_crystal', wing = 'k_shrine', maze = 'k_maze', bats = 'k_bats', roots = 'k_root';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight', down = 'ArrowDown';
const jump = 'Space', dash = 'KeyC';
const kit = ['dash','pogo','swim'];
const publicProof = 'sogd_public:open';
const evidence={'sogd_edict:open':1,'sogd_cloth:open':1,'lamp:r_sogd_names:23,14':1,sogd_public:2};

async function journey(page:Page, {abilities=kit, rewards={}, spawn=wing, extra={}}:{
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
      hp:p.hp,air:p.player.air,light:p.light,deaths:p.save.deaths,flags:p.save.flags,
      doubleAvail:p.player.doubleAvail,vy:p.player.body.vy,modal:!!p.modal,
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
  const lurkers=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter((e):e is Enemy=>'mobLook'in e&&e.mobLook==='lurker'&&!e.dead).map(e=>({
      x:e.cx/16,y:(e.y+e.h)/16,state:e.state,t:e.stateT,windup:e.windup,
      hidden:e.hidden,hp:e.hp,vx:e.vx,vy:e.vy,
    }));
  });
  const landed=await load();
  return {tick,keys,read,load,walk,cross,preview,snap,lurkers,landed};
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
  expect(await feet(j,maze,floor)).toMatchObject({doubleAvail:true});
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
    samples.push(...await record((second??48)-1));
    await page.keyboard.up(jump);
    samples.push(...await record(1));
    if(second!==undefined){
      await page.keyboard.down(jump);
      samples.push(...await record(48-second));
    }
  }finally{
    await page.keyboard.up(jump);
    await page.keyboard.up(heading);
  }
  samples.push(...await record(42));
  return {min:Math.min(...samples.map(s=>s.y)),extent:[Math.min(...samples.map(s=>s.x)),Math.max(...samples.map(s=>s.x))],
    consumed:samples.some(s=>!s.double),landed:await j.read()};
}

async function fromWing(j:J,info?:TestInfo){
  await j.walk(3.9,.22);
  await feet(j,wing,11);
  const known=(await j.read()).visited.includes(maze);
  expect(await j.preview()).toBe(maze);
  expect((await j.read()).visited.includes(maze)).toBe(known);
  if(info)await j.snap(info,'maze-quiet-wing-side-before-d260');
  const s=await j.cross(left,maze);
  expect(s,JSON.stringify(s)).toMatchObject({room:maze,y:28,hp:5,air:600,wet:false,grounded:true});
  if(info)await j.snap(info,'maze-actual-eastern-entrance-from-wing');
}
async function returnWing(j:J,info?:TestInfo){
  await j.walk(115.65,.25);
  await feet(j,maze,28);
  expect(await j.preview()).toBe(wing);
  if(info)await j.snap(info,'maze-eastern-wing-return-preview');
  const s=await j.cross(right,wing,95);
  expect(s,JSON.stringify(s)).toMatchObject({room:wing,y:11,hp:5,air:600,wet:false,grounded:true});
}
async function ascendEdge(page:Page,j:J){
  await j.walk(94.45,.22);
  for(const f of [25,22,19,16,14])await jumpFeet(j,maze,f);
  await j.walk(85.1,.23);
  await aimJump(page,j,left,9,22);
  await feet(j,maze,11);
  await crossSwell(page,j,left);
}
async function crossSwell(page:Page,j:J,dir:typeof left|typeof right){
  await j.walk(dir===left?55.55:46.47,.22);
  await feet(j,maze,11);
  await aimJump(page,j,dir,9,18);
  await feet(j,maze,9);
}

test('Развилка: восточный знак и обратный проход работают до Крыльев, без новой награды',async({page},info)=>{
  const j=await journey(page);
  expect(j.landed).toMatchObject({room:wing,x:21.5,y:11,abilities:kit});
  const original=await raw(page);
  await fromWing(j,info);
  expect(await feet(j,maze,28)).toMatchObject({abilities:kit,coins:41,collected:[]});
  await j.walk(115.45,.24);
  await j.tick(20);
  const sign=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'text'in e&&typeof e.text==='string'&&e.text.startsWith('Знак крыльев'));
    return e&&'show'in e&&'lines'in e?{show:e.show,lines:e.lines}:null;
  });
  expect(sign?.show).toBeGreaterThan(.6);
  expect((sign?.lines as string[]).join(' ')).toMatch(/Святилище справа.+Слева.+Кристальному ходу/iu);
  await j.snap(info,'maze-native-east-wing-sign');
  await j.walk(106.4,.22);
  await feet(j,maze,28);
  await j.keys([jump],35,14);
  expect(await feet(j,maze,28)).toMatchObject({hp:5,abilities:kit});
  await returnWing(j,info);
  expect(await raw(page)).toEqual(original);
});

test('Развилка: один прыжок и запоздалый импульс безопасно промахиваются, своевременный второй достигает обратной полки',async({page},info)=>{
  const j=await journey(page,{abilities:[...kit,'double']});
  await fromWing(j);
  const single=await flight(page,j,102.1,28,right);
  expect(single,JSON.stringify(single)).toMatchObject({consumed:false,landed:{room:maze,y:28,hp:5,grounded:true}});
  const early=await flight(page,j,102.1,28,right,9);
  expect(early,JSON.stringify(early)).toMatchObject({consumed:true,landed:{room:maze,y:28,hp:5,grounded:true}});
  const late=await flight(page,j,102.1,28,right,31);
  expect(late,JSON.stringify(late)).toMatchObject({consumed:true,landed:{room:maze,y:28,hp:5,grounded:true}});
  const chosen=await flight(page,j,102.1,28,right,19);
  expect(chosen,JSON.stringify(chosen)).toMatchObject({consumed:true,landed:{room:maze,y:22,hp:5,grounded:true}});
  await j.snap(info,'maze-native-second-impulse-landing');
  // The ceiling rib ends the shelf on the east; the useful shortcut
  // connects west to the ordinary staircase, then safely back down.
  await j.walk(105.46,.21);
  await aimJump(page,j,left,3,30);
  await feet(j,maze,22);
  await j.walk(97.5,.22);
  for(const f of [25,28])await downFeet(j,maze,f);
  const secondLanding=await flight(page,j,102.1,28,right,19);
  expect(secondLanding,JSON.stringify(secondLanding)).toMatchObject({landed:{room:maze,y:22,hp:5,grounded:true}});
  // The bevel above the eastern end gives a standing player actual
  // headroom; regression for the former one-tile pinch at x112.
  await j.walk(113.65,.22);
  expect(await feet(j,maze,22)).toMatchObject({hp:5});
  await j.walk(116.3,.22);
  await j.tick(26);
  await feet(j,maze,28);
  await returnWing(j);
});

test('Развилка: западный проход ведёт в Мышиный зал пешком и рывком, прежнее ребро возвращает',async({page},info)=>{
  const j=await journey(page,{abilities:[...kit,'double','wall','hook','light'],rewards:{fann_echo_addressed:1,h_hatch:1,'boss:shadow':1}});
  await fromWing(j);
  await ascendEdge(page,j);
  await j.walk(4.4,.24);
  const into=await j.cross(left,bats,100);
  expect(into,JSON.stringify(into)).toMatchObject({room:bats,y:28,hp:5,grounded:true});
  await j.snap(info,'maze-real-bats-entry-on-foot');
  expect(await j.cross(right,maze,100)).toMatchObject({room:maze,y:11,hp:5,grounded:true});
  await j.walk(3.4,.24);
  const rushed=await j.cross([left,dash],bats,100);
  expect(rushed,JSON.stringify(rushed)).toMatchObject({room:bats,y:28,hp:5,grounded:true});
  expect(await j.cross([right,dash],maze,100)).toMatchObject({room:maze,y:11,hp:5,grounded:true});
  await j.snap(info,'maze-real-bats-reciprocal-return-with-dash');
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [Array.from({length:5},(_,i)=>p.map.get(0,6+i)),Array.from({length:4},(_,i)=>p.map.get(73+i,50))];
  })).toEqual([[0,0,0,0,0],[0,0,0,0]]);
  await crossSwell(page,j,right);
  await j.walk(94.45,.25);
  await j.tick(24);
  const before=await j.read();
  if(before.y===14)await downFeet(j,maze,16);
  for(const f of [19,22,25,28])await downFeet(j,maze,f);
  await returnWing(j,info);
});

test('Развилка: старый адрес без оглашения переносится в Зал имён, имущество не меняется',async({page})=>{
  const abilities=[...kit,'double','light'];
  const flags={...evidence,[publicProof]:0,q_old_maze:7};
  const old={coins:77,collected:['heart:r_deep:5,3'],heartShards:1};
  const j=await journey(page,{spawn:maze,abilities,rewards:flags,extra:old});
  expect(j.landed).toMatchObject({room:'r_sogd_names',y:28,grounded:true,hp:5,abilities,flags,...old});
  expect(await raw(page)).toMatchObject({room:'r_sogd_names',saveId:'r_sogd_names',abilities,flags,...old});
});

test('Развилка: старый слот с настоящим оглашением продолжает игру на сухом восточном берегу',async({page},info)=>{
  const abilities=[...kit,'double'];
  const old={coins:77,collected:['heart:r_deep:5,3'],heartShards:1,flags:{[publicProof]:1,q_old_maze:7},bosses:[]};
  const j=await journey(page,{spawn:maze,abilities,extra:old});
  expect(j.landed).toMatchObject({room:maze,y:28,grounded:true,air:600,hp:5,abilities,coins:77,collected:old.collected,flags:old.flags});
  await j.tick(130);
  expect(await feet(j,maze,28)).toMatchObject({hp:5,deaths:0,modal:false});
  await returnWing(j,info);
  expect(await raw(page)).toMatchObject({...old,room:maze,saveId:maze,abilities});
});

test('Развилка: один доверенный палец проходит восточный сухой шов и возвращается без Крыльев',async({browser,baseURL},info)=>{
  test.setTimeout(50000);
  const ctx=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await journey(page);
    expect(j.landed).toMatchObject({room:wing,y:11,x:21.5,hp:5,abilities:kit});
    const baseline=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await page.evaluate(()=>(window as unknown as W).__loop.start());
    const t=new FannTouch(page,await ctx.newCDPSession(page));
    const go=async(dir:number,to:string,f:number)=>{
      await t.stick(dir*32,0);await t.mask(dir>0?BIT.right:BIT.left);
      await page.waitForFunction(to=>{
        const p=(window as unknown as W).__game.scene as Play;
        return p.def.id===to&&p.player.onGround;
      },to,{timeout:14000});
      await t.release();
      expect(await feet(j,to,f)).toMatchObject({hp:5,air:600,abilities:kit});
    };
    await test.step('Trusted thumb crosses left into the Fork',async()=>{
      await go(-1,maze,28);
      await page.screenshot({path:info.outputPath('maze-native-touch-arrival.png')});
    });
    await test.step('Trusted thumb crosses right into the Shrine',async()=>{
      await go(1,wing,11);
      await page.screenshot({path:info.outputPath('maze-native-touch-return.png')});
    });
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:baseline,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  }finally{await ctx.close();}
});

async function intoDrift(j:J){
  await j.walk(109.5,.22);
  for(const f of [31,34,37,40])await downFeet(j,maze,f);
  await j.walk(107.35,.22);
  for(const f of [43,46])await downFeet(j,maze,f);
}
async function awayFromDrift(j:J){
  await j.walk(106.45,.22);
  for(const f of [43,40,37])await jumpFeet(j,maze,f);
  await j.walk(109.5,.22);
  for(const f of [34,31,28])await jumpFeet(j,maze,f);
}

test('Развилка: единственный живой засадник предупреждает о броске, ранний рывок оставляет пять сердец',async({page},info)=>{
  const j=await journey(page);
  await fromWing(j);
  expect(await j.lurkers()).toMatchObject([{state:0,windup:0,hp:4,hidden:true}]);
  await intoDrift(j);
  await j.walk(90.4,.22);
  await feet(j,maze,46);
  await page.keyboard.down(left);
  try{
    await page.evaluate(()=>{
      const g=(window as unknown as W).__game,p=g.scene as Play;
      const lurk=p.ents.find(e=>'mobLook'in e&&e.mobLook==='lurker') as Enemy;
      for(let i=0;i<20&&lurk.windup<=0;i++)g.update();
    });
  }finally{await page.keyboard.up(left);}
  const [tell]=await j.lurkers();
  expect(tell,JSON.stringify(tell)).toMatchObject({state:1,windup:24,hidden:true});
  await j.snap(info,'maze-native-lurker-tell');
  await j.keys([right,dash],22);
  await j.keys([right],12,4);
  const [leap]=await j.lurkers();
  expect(leap,JSON.stringify(leap)).toMatchObject({state:2,windup:0});
  expect(leap!.x).toBeGreaterThan(tell!.x+1);
  expect(await feet(j,maze,46)).toMatchObject({hp:5,deaths:0,collected:[],coins:41});
  await j.snap(info,'maze-lurker-real-leap-and-dash-escape');
  await awayFromDrift(j);
  await returnWing(j,info);
});

test('Развилка: настоящий нижний люк ведёт в Корни и возвращает, обход сверху не требует Крыльев',async({page},info)=>{
  const j=await journey(page);
  await fromWing(j);
  await j.walk(109.5,.22);
  for(const f of [31,34,37,40])await downFeet(j,maze,f);
  await j.walk(107.35,.22);
  await downFeet(j,maze,43);
  await j.walk(74.55,.23);
  expect(await feet(j,maze,43)).toMatchObject({hp:5});
  for(const f of [46,49])await downFeet(j,maze,f);
  const visited=(await j.read()).visited.includes(roots);
  expect(await j.preview()).toBe(roots);
  expect((await j.read()).visited.includes(roots)).toBe(visited);
  const downToRoots=await j.cross(down,roots,105);
  expect(downToRoots,JSON.stringify(downToRoots)).toMatchObject({room:roots,y:2,grounded:true,hp:5,abilities:kit});
  await j.snap(info,'maze-real-roots-hatch-entry');
  const back=await j.cross(jump,maze,105);
  expect(back,JSON.stringify(back)).toMatchObject({room:maze,grounded:true,hp:5,abilities:kit});
  await j.snap(info,'maze-real-return-from-roots');
});

test('Развилка: обычные прыжки ведут из Святилища в верхний люк Кристального хода и обратно',async({page},info)=>{
  test.setTimeout(65000);
  const j=await journey(page);
  await fromWing(j);
  await ascendEdge(page,j);
  await j.walk(14.55,.22);
  for(const f of [8,5,2])await jumpFeet(j,maze,f);
  expect(await j.preview()).toBe(crystal);
  await j.snap(info,'maze-roof-preview-to-crystal');
  const up=await j.cross(jump,crystal,100);
  expect(up,JSON.stringify(up)).toMatchObject({room:crystal,grounded:true,wet:false,abilities:kit,air:600});
  if(up.y!==49)await downFeet(j,crystal,49);
  expect(await j.preview()).toBe(maze);
  const back=await j.cross(down,maze,105);
  expect(back,JSON.stringify(back)).toMatchObject({room:maze,y:2,grounded:true,wet:false,abilities:kit,air:600});
  await j.snap(info,'maze-actual-from-crystal-roof');
});

test('Развилка: настоящее касание на девятом и тридцать первом кадре промахивается, на девятнадцатом достигает полки',async({browser,baseURL},info)=>{
  test.setTimeout(55000);
  const ctx=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await journey(page,{spawn:maze,abilities:[...kit,'double']});
    // Position through the real dry floor, then use only actual touch events.
    // Fixing the game ticks measures the input window without device jitter.
    await j.walk(109.55,.22);
    await feet(j,maze,28);
    const baseline=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    const point=await page.evaluate(()=>{
      const w=window as unknown as FannWindow;
      const b=w.__touch.buttons().find(b=>b.id==='jump')!;
      const v=w.__view(),box=document.getElementById('game')!.getBoundingClientRect();
      const u=(b.x+v.il)/v.w,k=(b.y+v.it)/v.h;
      return v.rot
        ?{x:box.right-k*box.width,y:box.top+u*box.height}
        :{x:box.left+u*box.width,y:box.top+k*box.height};
    });
    const cdp=await ctx.newCDPSession(page);
    const hold=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...point,id:1}]});
    const release=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    for(const [frame,y] of [[9,28],[31,28],[19,22]]){
      await hold();await j.tick(frame-1);
      await release();await j.tick(1);
      await hold();await j.tick(4);
      expect((await j.read()).doubleAvail).toBe(false);
      await j.tick(36);
      await release();await j.tick(35);
      expect(await feet(j,maze,y)).toMatchObject({hp:5,deaths:0});
    }
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:baseline,synthetic:0});
    expect(audit.trusted.pointerdown).toBe(6);
    await j.snap(info,'maze-touch-timed-real-double-landing');
  }finally{await ctx.close();}
});

test('Развилка: каменное ребро позволяет пройти из западной штольни и обратно без ран и без Крыльев', async ({page}, info) => {
  const j = await journey(page, {spawn: crystal});
  const safe = async (room: string, row: number) => {
    expect(await feet(j, room, row)).toMatchObject({hp: 5, deaths: 0, abilities: kit});
  };
  const drop = async (room: string, row: number) => {
    await j.keys([down, jump], 2, 27);
    await safe(room, row);
  };
  const rise = async (room: string, row: number) => {
    await j.keys([jump], 32, 15);
    await safe(room, row);
  };
  await safe(crystal, 28);
  await j.walk(17.05);
  for (const f of [31, 34, 37, 40, 43, 46, 49]) await drop(crystal, f);
  await j.walk(16.48);
  const beetle = await page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    const e = p.ents.find(e => 'mobLook' in e && e.mobLook === 'cbug' && e.cx < 30 * 16);
    return e && {x: e.cx / 16, dead: e.dead};
  });
  expect(beetle).toMatchObject({dead: false});
  expect(beetle!.x).toBeLessThan(15);
  await j.snap(info, 'crystal-rib-preserves-old-beetle-and-a-dry-passage');
  expect(await j.cross([down, jump], maze, 42)).toMatchObject({room: maze, y: 2, hp: 5, deaths: 0});
  for (const f of [5, 8, 11]) await drop(maze, f);
  await j.walk(20.5);
  await j.walk(14.5);
  for (const f of [8, 5, 2]) await rise(maze, f);
  expect(await j.cross(jump, crystal, 42)).toMatchObject({room: crystal, hp: 5, deaths: 0});
  await j.tick(23);
  if ((await j.read()).y === 49) await rise(crystal, 46);
  await safe(crystal, 46);
  await j.walk(16.85);
  for (const f of [43, 40, 37, 34, 31, 28]) await rise(crystal, f);
  expect(await j.cross(left, 'k_entry', 170)).toMatchObject({room: 'k_entry', y: 28, hp: 5, deaths: 0, abilities: kit});
});
