import { expect,test,type Page,type TestInfo } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';
import type { SaveData } from '../src/game/save';
import type { Title } from '../src/ui/title';

test.use({serviceWorkers:'block',viewport:{width:960,height:540}});
type W=Window & {__game:Game;__loop:Loop};
const slot='expedition4:pamir_shadow_slot_0',alley='c_alley',gate='h_gate';
const left='ArrowLeft',right='ArrowRight',up='ArrowUp',down='ArrowDown',jump='Space';
const kit:SaveData['abilities']=['dash','wall','pogo','light','swim','double','hook'];
const oldList=['bronze','dark','leopard'];
const oldFlags={'boss:serpent':1,'boss:dev':1,'boss:nahang':1,p_return_report_sent:1,'q:observatory':1};
const fakeFlags={'boss:serpent':1,'boss:dev':1,'boss:nahang':1,'boss:leopard':-1,'guardian:leopard':1,
  'wins:leopard':1,h_hatch:1,pamir_relief_done:1,'q:tugai_survey':2};
const payload={coins:117,collected:['coins:k_root:31,14','heart:p_star:4,14'],frescoes:['pamir_star'],
  equipped:[],amulets:['anchor'],maxHp:5,lightMax:3,deaths:0};

async function boot(page:Page,place:string,flags:Record<string,number>,bosses:string[],saveId=place){
  await page.addInitScript(({slot,place,flags,bosses,kit,payload,saveId})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'ru',sfx:0,music:0}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room:place,saveId,...payload,flags,bosses,abilities:kit,visited:['c_teahouse','c_alley',...((flags['boss:leopard']??0)<0?['h_gate']:[])],
      ending:null,difficulty:'normal',
    }));
  },{slot,place,flags,bosses,kit,payload,saveId});
  const tick=(n:number)=>page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();},n);
  const key=async(keys:string[],n:number,after=0)=>{
    for(const k of keys)await page.keyboard.down(k);
    try{await tick(n);}finally{for(const k of keys)await page.keyboard.up(k);}
    if(after)await tick(after);
  };
  const start=async()=>{
    await page.waitForFunction(()=>!!(window as unknown as W).__loop);
    await tick(15);
    expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
    await key(['Enter'],3,2);
    if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await key(['Escape'],2,2);
    await key(['Enter'],2,70);
    await page.waitForFunction(()=>{
      const g=(window as unknown as W).__game;
      if(!(g.scene as Play).def)g.update();
      return !!(g.scene as Play).def;
    });
  };
  await page.goto('/?world=expedition&hd=1');await start();
  const raw=()=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as SaveData,slot);
  const read=(render=false)=>page.evaluate(render=>{
    const g=(window as unknown as W).__game;
    const p=g.scene as Play;
    const a=p as unknown as{adjacent?:{current?:{room:{id:string}}}};
    if(render)g.render(1);
    return {
      room:p.def.id,x:p.player.cx/16,f:p.player.bottom/16,g:p.player.onGround,wet:p.player.inWater,
      hp:p.hp,deaths:p.save.deaths,ending:p.save.ending,flags:p.save.flags,visited:p.save.visited,
      camera:{extends:p.cam.extendsView,minX:p.cam.minX,maxX:p.cam.maxX,bounds:p.cam.boundsW,view:p.cam.viewW,
        preview:a.adjacent?.current?.room.id},
      talks:p.ents.filter(e=>'id' in e).map(e=>(e as unknown as{id:string}).id),
      locks:p.map.solids.filter(s=>!s.oneWay&&s.active).map(s=>[s.x/16,s.y/16]),
      window:p.ents.filter(e=>'hisor' in e&&(e as unknown as{hisor:boolean}).hisor).length,
      // The west face is still masonry. The lower, four-tile entrance to the
      // Throne stair is no longer masonry: its independent h_hatch bar is live.
      gateFaces: p.def.id !== 'h_gate' ? null : {
        west: [5,6,7,8,9,10,11].map(y=>p.map.raw(0,y)),
        trialRoof: [42,43,44,45,46,47].map(x=>p.map.raw(x,0)),
        throneFloor: [12,13,14,15,16,17].map(x=>p.map.raw(x,33)),
        hatch: (p.def.ents ?? []).filter(e=>e.type==='gate' && e.flag==='h_hatch')
          .map(e=>[e.x,e.y,e.w,e.h,e.style]),
        blocked: [13,14,15,16].map(x=>p.map.solidRect(x*16+8,33*16+8,1,1)),
      },
    };
  },render);
  const walk=async(x:number)=>{
    for(let i=0;i<52;i++){
      const s=await read(),d=x-s.x;if(Math.abs(d)<.22)return s;
      await key([d>0?right:left],Math.max(1,Math.min(85,Math.floor((Math.abs(d)-.22)*7))),8);
    }
    throw Error('walk '+x+': '+JSON.stringify(await read()));
  };
  const ground=async(room:string,f:number)=>expect(await read()).toMatchObject({room,f,g:true,wet:false,hp:5,deaths:0,ending:null});
  const enter=async(k:string,room:string)=>{
    for(let i=0;i<25;i++){
      if((await read()).room===room)return;
      await key([k],4);
    }
    throw Error('enter '+room+': '+JSON.stringify(await read()));
  };
  const fixture=async(x:number,f:number)=>page.evaluate(({x,f,gate})=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.loadRoom(gate,{x:x*16-p.player.body.w/2,y:f*16-p.player.body.h});
  },{x,f,gate});
  const reload=async()=>{await page.reload();await start();};
  const snapshot=async(info:TestInfo,name:string)=>{
    await read(true);await page.screenshot({path:info.outputPath(name+'.png')});
  };
  return {tick,key,raw,read,walk,ground,enter,fixture,reload,snapshot};
}
type H=Awaited<ReturnType<typeof boot>>;
function expectGateFaces(s:Awaited<ReturnType<H['read']>>,hatchBlocked:boolean) {
  expect(s.gateFaces).toEqual({
    west:[1,1,1,1,1,1,1],trialRoof:[1,0,0,0,0,1],throneFloor:[1,0,0,0,0,1],
    hatch:[[13,33,4,1,'bars']],blocked:Array(4).fill(hatchBlocked),
  });
}
async function passEast(h:H){
  await h.walk(53.8);await h.key([right,jump],24,30);await h.ground(gate,14);
  await h.walk(62.6);await h.key([right,jump],24,29);await h.ground(gate,13);
  await h.walk(86.5);await h.enter(right,alley);await h.tick(11);await h.ground(alley,13);
}
function noFinale(flags:Record<string,number>){
  for(const k of ['h_hatch','hisor_finale_ready','hisor_finale_chosen','ending:duty','ending:defer','ending:dawn'])
    expect(flags[k]).toBeUndefined();
}

test('082 Hisor: mixed historical proofs, both native thresholds, working samovar and no finale',async({page},info)=>{
  const h=await boot(page,alley,oldFlags,oldList,'');
  await h.ground(alley,13);
  const start=await h.read();
  expect(start.x).toBeGreaterThan(1.8);expect(start.x).toBeLessThan(3.3);
  expect(start.locks).not.toContainEqual([0,8]);
  expect(start.visited).not.toContain(gate);
  await h.enter(left,gate);await h.tick(12);await h.ground(gate,13);
  const court=await h.read();
  expect(court).toMatchObject({window:1,ending:null});
  expectGateFaces(court,true); // Six genuine wins open the Alley, not the Throne hatch.
  await h.walk(68.1);await h.ground(gate,13);
  await h.snapshot(info,'082-real-pamir-window');
  await h.walk(32.5);await h.ground(gate,15);
  expect((await h.raw()).saveId).toBe('');
  await h.key([up],1,14);
  const saved=await h.raw();
  expect(saved).toMatchObject({...payload,room:gate,saveId:gate,abilities:kit,ending:null,flags:oldFlags});
  for(const boss of ['serpent','dev','nahang','bronze','dark','leopard'])expect(saved.flags['boss:'+boss]).toBe(1);
  noFinale(saved.flags);
  await h.snapshot(info,'082-real-samovar-save');
  await h.reload();await h.ground(gate,15);
  expect((await h.read()).x).toBeCloseTo(32.5,1);
  await h.walk(18.5);
  for(const f of [18,21,24,27]){await h.key([down,jump],1,28);await h.ground(gate,f);}
  await h.walk(24.5);await h.ground(gate,27);
  await h.walk(11.5);await h.key([up],1,12);
  noFinale((await h.read()).flags);
  await h.walk(18.5);
  for(const f of [24,21,18,15]){await h.key([jump],33,15);await h.ground(gate,f);}
  await passEast(h);
  noFinale((await h.read()).flags);
  const roundTrip=await h.raw();
  // Re-entering Dushanbe writes the live timer and first City split.
  expect(roundTrip.time).toBeGreaterThan(saved.time);
  expect(roundTrip.splits.city).toBeGreaterThanOrEqual(saved.splits.city??0);
  expect(roundTrip).toEqual({...saved,time:roundTrip.time,splits:{...saved.splits,city:roundTrip.splits.city}});
});

test('082 Hisor: mixed six can rest and return without sending a report',async({page})=>{
  const flags={'boss:serpent':1,'boss:dev':1,'boss:nahang':1};
  const noReceipt=(f:Record<string,number>)=>{
    noFinale(f);
    for(const k of ['p_return_vane_raised','p_return_report_sent','q:observatory','h_afterwatch_cloth','h_afterwatch_posted'])
      expect(f[k]).toBeUndefined();
  };
  const h=await boot(page,alley,flags,oldList,'');
  await h.ground(alley,13);
  await h.enter(left,gate);await h.tick(12);await h.ground(gate,13);
  await h.walk(32.5);await h.ground(gate,15);
  noReceipt((await h.read()).flags);
  await h.key([up],1,14);
  const saved=await h.raw();
  expect(saved).toMatchObject({...payload,room:gate,saveId:gate,abilities:kit,bosses:oldList,ending:null});
  for(const boss of ['serpent','dev','nahang','bronze','dark','leopard'])expect(saved.flags['boss:'+boss]).toBe(1);
  noReceipt(saved.flags);
  await h.reload();await h.ground(gate,15);
  await passEast(h);
  noReceipt((await h.read()).flags);
  noReceipt((await h.raw()).flags);
});

test('082 Hisor: a real five plus unrelated proofs locks both sides and hides the neighbor and margin',async({page},info)=>{
  const bosses=['bronze','dark'];
  const h=await boot(page,alley,fakeFlags,bosses,'');
  await h.ground(alley,13);
  const start=await h.read(true);
  expect(start.camera).toMatchObject({extends:false});
  expect(start.camera.preview).toBeUndefined();
  expect(start.locks).toContainEqual([0,8]);
  expect(start.flags['boss:leopard']).not.toBeGreaterThan(0);
  await h.key([left],65,12);await h.ground(alley,13);
  expect((await h.read()).camera.extends).toBe(false);
  // Positive crossing never warps. This negative fixture deliberately probes
  // a location that a correctly locked five-proof save cannot reach.
  await h.fixture(86.5,13);await h.tick(10);await h.ground(gate,13);
  const far=await h.read(true);
  expect(far.camera.extends).toBe(false);expect(far.camera.preview).toBeUndefined();
  expect(far.locks).toContainEqual([89,8]);
  expectGateFaces(far,false); // This old slot owns h_hatch, but not the sixth guardian.
  await h.snapshot(info,'082-locked-no-neighbor');
  await h.key([right],65,12);await h.ground(gate,13);
  expect(await h.raw()).toMatchObject({room:alley,saveId:'',abilities:kit,bosses,coins:payload.coins,ending:null});
});

test('082 Hisor: an imported five-proof Gate slot resumes on the true Alley apron without losing saves',async({page})=>{
  const bosses=['bronze','dark'];
  const h=await boot(page,gate,fakeFlags,bosses);
  await h.ground(alley,13);
  const pos=await h.read();
  expect(pos.x).toBeGreaterThan(1.8);expect(pos.x).toBeLessThan(3.3);
  expect(pos.camera.extends).toBe(false);
  const recovered=await h.raw();
  expect(recovered).toMatchObject({...payload,room:alley,saveId:'',abilities:kit,bosses,ending:null,
    flags:{...fakeFlags,'boss:bronze':1,'boss:dark':1}});
  expect(recovered.visited).toEqual(expect.arrayContaining(['c_teahouse',alley,gate]));
  await h.reload();await h.ground(alley,13);
  expect(await h.raw()).toEqual(recovered);
});
