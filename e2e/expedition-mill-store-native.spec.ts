import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Loop} from '../src/engine/loop';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import type {Title} from '../src/ui/title';
import type {DialogModal} from '../src/ui/dialog';
import type {Gate, MovingPlatform} from '../src/game/entities/mech';
import type {AdjacentCells} from '../src/gfx/adjacent-cells';

type Native=Window & {__game:Game;__loop:Loop};
const slot='expedition4:pamir_shadow_slot_0';
const pass='v_pass',store='v_mill_store',sluice='v_mill_sluice';
const left='ArrowLeft',right='ArrowRight',up='ArrowUp',down='ArrowDown',jump='Space';
const quest='q:mill_flour',sack='qi:mill_flour',purse='coins:v_mill_store:26,10';

type Fixture={room?:string;abilities?:SaveData['abilities'];flags?:Record<string,number>;legacy?:boolean};
async function boot(page:Page,mode:Fixture|boolean=false){
  const fixture:Fixture=typeof mode==='boolean'?{legacy:mode}:mode;
  await page.addInitScript(({slot,pass,quest,sack,fixture})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'ru',sfx:0,music:0}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room:fixture.room??pass,saveId:fixture.room??pass,coins:11,lightMax:3,maxHp:5,abilities:fixture.abilities??[],deaths:0,difficulty:'normal',
      flags:{...(fixture.legacy?{[quest]:1,[sack]:1,'talk:q_mill_return':1,'talk:unrelated':1}:{}),...fixture.flags},visited:[pass],bosses:[],ending:null,
    }));
  },{slot,pass,quest,sack,fixture});
  const tick=(n:number)=>page.evaluate(n=>{const g=(window as unknown as Native).__game;for(let t=0;t<n;t++)g.update();},n);
  const key=async(keys:string[],n:number,after=0)=>{
    for(const k of keys)await page.keyboard.down(k);
    try{await tick(n);}finally{for(const k of keys)await page.keyboard.up(k);}
    if(after)await tick(after);
  };
  const read=(paint=false)=>page.evaluate(paint=>{
    const g=(window as unknown as Native).__game,p=g.scene as Play;
    if(paint)g.render(1);
    const m=p.modal&&'script' in p.modal?p.modal as DialogModal:null;
    const foe=p.ents.find(e=>'anim' in e&&String(e.anim).startsWith('hopper')&&!e.dead);
    const hopper=foe&&'state' in foe&&'windup' in foe?{x:foe.cx/16,state:foe.state,windup:foe.windup}:null;
    const gate=p.ents.find(e=>'flag' in e&&e.flag==='ab:double') as Gate|undefined;
    const carrier=p.ents.find(e=>'dxT' in e&&'dyT' in e) as MovingPlatform|undefined;
    const margin=(p as unknown as {adjacent?:AdjacentCells}).adjacent?.margin(false,p.save.visited,
      flag=>p.ents.some(e=>'flag' in e&&e.flag===flag&&(e as Gate).isOpen(p)),p.player.cx,p.player.cy);
    const solid=(x:number,y:number)=>p.map.get(x,y)===1;
    return {room:p.def.id,x:p.player.cx/16,f:p.player.bottom/16,ground:p.player.onGround,wet:p.player.inWater,
      hp:p.hp,deaths:p.save.deaths,flags:p.save.flags,coins:p.save.coins,items:p.save.collected,abilities:p.save.abilities,
      saveRoom:p.save.room,saveId:p.save.saveId,gate:gate?.isOpen(p),
      carrier:carrier?{t:carrier.t,x:carrier.x/16,y:carrier.y/16,riding:p.player.bottom===carrier.y&&
        p.player.x+p.player.body.w>carrier.x&&p.player.x<carrier.x+carrier.w}:null,
      preview:margin&&'selected' in margin?{x:margin.x,y:margin.y,known:margin.selected?.room.id}:null,
      future:p.def.id==='v_mill_sluice'&&[
        [13,14,15,16].every(x=>solid(x,0)),
        [6,7,8,9,10].every(y=>solid(59,y)),
        [23,24,25,26,27].every(y=>solid(0,y)),
        [40,41,42,43,44].every(y=>solid(59,y)),
      ].every(Boolean),
      hopper,
      passage:p.def.id==='v_mill_store'?{
        roof:[13,14,15,16].every(x=>solid(x,0)||p.map.solids.some(s=>s.x<=x*16&&s.x+s.w>x*16&&s.y===0&&s.active&&!s.oneWay)),
        west:[6,7,8,9,10].every(y=>p.map.get(0,y)===1),
        hall:[13,14,15,16].every(x=>p.map.get(x,33)===0),
      }:null,
      fake:p.fakeAlpha,
      dialog:m?{i:m.i,lines:m.script.map(l=>l.text)}:null};
  },paint);
  const raw=()=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as SaveData,slot);
  const start=async()=>{
    await page.goto('/?world=expedition&hd=1');
    await page.waitForFunction(()=>!!(window as unknown as Native).__loop);
    await tick(15);
    expect(await page.evaluate(()=>((window as unknown as Native).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
    await key(['Enter'],3,2);
    if(await page.evaluate(()=>((window as unknown as Native).__game.scene as Title).page)==='news')await key(['Escape'],2,2);
    await key(['Enter'],2,70);
    await page.waitForFunction(()=>!!((window as unknown as Native).__game.scene as Play).def);
    await tick(28);
  };
  const walk=async(to:number,tol=.4)=>{
    for(let n=0;n<36;n++){
      const s=await read(),d=to-s.x;if(Math.abs(d)<=tol)return;
      await key([d>0?right:left],Math.max(1,Math.min(64,Math.floor((Math.abs(d)-tol)*7))),9);
    }
    throw Error('walk '+to+' '+JSON.stringify(await read()));
  };
  const stand=async(room:string,f:number)=>{
    for(let n=0;n<5;n++){
      const s=await read();
      if(s.room!==room||s.f!==f||s.ground)break;
      await tick(1);
    }
    expect(await read()).toMatchObject({room,f,ground:true,wet:false,hp:5,deaths:0});
  };
  const leap=()=>key([jump],32,15);
  const drop=()=>key([down,jump],1,25);
  const photo=async(info:TestInfo,name:string)=>{
    await read(true);
    await page.screenshot({path:info.outputPath(name+'.png')});
  };
  const next=async()=>{
    const i=(await read()).dialog?.i;
    for(let n=0;n<6;n++){
      await tick(10);await key(['Enter'],1,1);
      if((await read()).dialog?.i!==i)return;
    }
    throw Error('dialogue never advanced '+JSON.stringify(await read()));
  };
  const finish=async()=>{for(let n=0;n<10&&(await read()).dialog;n++)await next();expect((await read()).dialog).toBeNull();};
  await start();
  const waitNative=async(criteria:'boardHoist'|'topHoist'|'trayLeft'|'trayRight'|'trayCarryLeft'|'ground',limit:number)=>{
    const found=await page.evaluate(({criteria,limit})=>{
      const g=(window as unknown as Native).__game,p=g.scene as Play;
      const e=p.ents.find(e=>'dxT' in e&&'dyT' in e) as MovingPlatform|undefined;
      const riding=()=>!!e&&p.player.bottom===e.y&&p.player.cx>=e.x&&p.player.cx<=e.x+e.w;
      const matched=()=>criteria==='ground'?p.player.onGround:!e?false:
        criteria==='boardHoist'?p.player.onGround&&riding():
        criteria==='topHoist'?p.player.onGround&&riding()&&p.player.bottom/16<=6.95:
        criteria==='trayLeft'?e.x/16<29:
        criteria==='trayRight'?e.t%200<5:
        e.x/16<23&&riding();
      for(let i=0;i<limit&&!matched();i++)g.update();
      return matched();
    },{criteria,limit});
    expect(found,criteria+' '+JSON.stringify(await read())).toBe(true);
  };
  return {tick,key,read,raw,start,walk,stand,leap,drop,photo,next,finish,waitNative};
}
type J=Awaited<ReturnType<typeof boot>>;

async function approach(j:J){
  await j.stand(pass,11);
  await j.walk(18.5);
  await j.walk(30.1);
  await j.key([right,jump],30,16);
  await j.stand(pass,12);
  await j.key([right,jump],26,22);
  await j.stand(pass,11);
  // Take the west edge of the first ladder before the grounded Hopper crosses
  // it; walking under the middle of that shelf at this time costs a heart.
  await j.walk(39.8);
  expect((await j.read()).hopper).not.toBeNull();
  await j.key([right,jump],24,23);
  await j.stand(pass,8);await j.walk(44.5);
  for(const f of [5,2]){await j.leap();await j.stand(pass,f);}
}
async function arrive(j:J){
  await j.leap();await j.walk(14.5);
  expect(await j.read()).toMatchObject({room:store,passage:{roof:true,west:true,hall:true},hp:5,deaths:0});
}
async function counter(j:J){
  for(let n=0;(await j.read()).f>23&&n<4;n++)await j.leap();
  await j.stand(store,23);await j.walk(7.4);await j.stand(store,23);
}
async function leave(j:J){
  await j.walk(14.5);
  for(const f of [26,29,32]){await j.drop();await j.stand(store,f);}
  await j.drop();await j.stand(pass,2);
}
async function open(j:J){
  await j.key([up],1,10);
  await expect.poll(async()=>!!(await j.read()).dialog).toBe(true);
}
async function inspectionShelf(j:J){
  await j.walk(19);
  await j.key([jump,right],22,24);
  await j.walk(23.5);await j.stand(store,20);
  await j.leap();await j.stand(store,17);await j.walk(24.3);
}

test('091 Mill Store: Pass Hopper and both walking seams, only a deliberate niche pays +35',async({page},info)=>{
  const j=await boot(page);
  await approach(j);await j.photo(info,'091-pass-before-upward-seam');
  await arrive(j);await j.photo(info,'091-entrance-bottom-hoist');
  await counter(j);await j.photo(info,'091-dry-counter-and-cargo');
  expect(await j.read()).toMatchObject({items:[],abilities:[],coins:11});expect((await j.read()).flags[quest]).toBeUndefined();
  await leave(j);await j.photo(info,'091-pass-return');
  await arrive(j);await counter(j);
  await inspectionShelf(j);
  expect(await j.read()).toMatchObject({fake:1,coins:11,items:[]});
  await j.photo(info,'091-shelf-with-secret-still-hidden');
  await j.walk(27.5);await j.stand(store,17);
  expect(await j.raw()).toMatchObject({coins:46,collected:[purse]});
  await j.photo(info,'091-deliberate-niche');
  await j.walk(23.3);await j.walk(20.2);await j.walk(14.5);await j.stand(store,23);
  await leave(j);
  await j.start();await approach(j);await arrive(j);await counter(j);await inspectionShelf(j);await j.walk(27.5);
  expect(await j.raw()).toMatchObject({coins:46,collected:[purse]});
  expect((await j.raw()).flags[quest]).toBeUndefined();
});

test('091 Mill Store: leave unfinished Halim conversation, finish the order only voluntarily',async({page},info)=>{
  const j=await boot(page);
  await approach(j);await arrive(j);await counter(j);await open(j);
  expect((await j.read()).dialog?.lines.join(' ')).toContain('Выше шахта к колесу пока завалена');
  await j.next();await j.photo(info,'091-halim-first-order');
  expect((await j.raw()).flags[quest]).toBeUndefined();
  // Abandon the pending dialogue by leaving the play session. It has not
  // delivered the onEnd gift; the next Continue must allow a fresh approach.
  await j.start();await approach(j);await arrive(j);await counter(j);await open(j);
  expect((await j.read()).dialog?.i).toBe(0);await j.finish();
  expect(await j.raw()).toMatchObject({coins:11,collected:[],flags:{[quest]:1}});
  expect((await j.raw()).flags[sack]).toBeUndefined();
  await leave(j);
});

test('091 Mill Store: imported genuine sack and old reading marker still deliver +70 once across Continue',async({page},info)=>{
  const j=await boot(page,true);
  await approach(j);await arrive(j);await counter(j);await open(j);
  expect((await j.read()).dialog?.lines.join(' ')).toContain('Юсуф');
  await j.next();expect(await j.raw()).toMatchObject({coins:11,flags:{[quest]:1,[sack]:1,'talk:q_mill_return':1}});
  await j.start();await approach(j);await arrive(j);await counter(j);await open(j);
  expect((await j.read()).dialog?.i).toBe(0);await j.finish();
  expect(await j.raw()).toMatchObject({coins:81,flags:{[quest]:2,'talk:unrelated':1}});
  await leave(j);await j.start();await approach(j);await arrive(j);await counter(j);await open(j);
  expect((await j.read()).dialog?.lines.join(' ')).toContain('Дозвонился');
  await j.photo(info,'091-halim-after-real-delivery');
  await j.finish();expect(await j.raw()).toMatchObject({coins:81,collected:[],flags:{[quest]:2,'talk:unrelated':1}});
});

async function riseStore(j:J){
  await j.walk(14.5);await j.leap();await j.stand(store,20);
  await j.waitNative('boardHoist',265);await j.waitNative('topHoist',140);
  await j.leap();await j.stand(store,4);
}
async function double(j:J,side?:string,second=14){
  const dir=side?[side]:[];
  await j.key([...dir,jump],second);
  await j.key(dir,1);
  await j.key([...dir,jump],25,24);
}
const forged={mill_return:1,mill_clutch:1,mill_brake:1,[sack]:1,[quest]:1,'ab:double':1};

test('092 Sluice: actual Wings, late tray miss, full carry and brake shelf, dry return to Store',async({page},info)=>{
  const j=await boot(page,{abilities:['double']});
  await approach(j);await j.leap();await j.walk(14.5);await counter(j);
  await riseStore(j);expect(await j.read()).toMatchObject({gate:true});
  await j.photo(info,'092-store-lip-and-open-grille');
  await j.leap();await j.stand(store,4); // An ordinary jump alone cannot cross the open grille.
  await double(j);await j.stand(sluice,48);
  expect(await j.read()).toMatchObject({gate:true,future:true,coins:11,items:[],abilities:['double']});
  await j.photo(info,'092-first-arrival-and-return');
  await j.walk(41);await j.leap();await j.stand(sluice,46);
  await j.photo(info,'092-loading-dock-and-tray-tell');
  await j.waitNative('trayLeft',230);await j.leap();await j.stand(sluice,46);
  expect((await j.read()).carrier?.riding).toBe(false);
  await j.waitNative('trayRight',230);
  await j.key([jump,left],17);await j.key([jump],18);
  expect((await j.read()).carrier?.riding).toBe(true);
  await j.waitNative('trayCarryLeft',105);
  expect((await j.read()).x).toBeLessThan(29);
  await j.photo(info,'092-live-carriage-to-shoulder');
  await double(j,left);await j.stand(sluice,39);await j.walk(17.5);
  await j.photo(info,'092-brake-shelf-and-sealed-ceiling');
  await j.key([right],50,36);await j.walk(44.5);await j.stand(sluice,48);
  await j.drop();await j.waitNative('ground',30);await j.stand(store,4);
  expect(await j.read()).toMatchObject({coins:11,items:[],abilities:['double'],gate:true});
  for(const f of [sack,'mill_return','mill_brake','mill_clutch'])expect((await j.read()).flags[f]).toBeUndefined();
  await j.photo(info,'092-return-to-store');
});

test('092 Sluice: fake flags cannot open the roof and invalid Continue lands on the original Store floor',async({browser},info)=>{
  const ctx=await browser.newContext({serviceWorkers:'block'});
  try{
    const early=await boot(await ctx.newPage(),{flags:forged,abilities:['pogo','wall','swim','dash','hook']});
    await approach(early);await early.leap();await early.walk(14.5);await counter(early);
    await riseStore(early);expect(await early.read()).toMatchObject({gate:false,passage:{roof:true,west:true,hall:true}});
    await double(early);await early.stand(store,4);
    expect(await early.read()).toMatchObject({gate:false,coins:11,items:[],flags:forged});
    await early.photo(info,'092-roof-shut-despite-forged-flags');
  }finally{await ctx.close();}
  const old=await browser.newContext({serviceWorkers:'block'});
  try{
    const stale=await boot(await old.newPage(),{room:sluice,flags:forged,abilities:['wall']});
    await stale.stand(store,32);
    expect(await stale.read()).toMatchObject({saveRoom:store,saveId:'',hp:5,coins:11,flags:forged,abilities:['wall'],gate:false});
    await stale.start();await stale.stand(store,32);
    expect(await stale.read()).toMatchObject({hp:5,coins:11,flags:forged,abilities:['wall']});
  }finally{await old.close();}
});

test('092 Sluice: legitimate old Wings Continue keeps earlier quest and can return through the same low seam',async({page})=>{
  const j=await boot(page,{room:sluice,legacy:true,abilities:['double']});
  await j.stand(sluice,48);expect(await j.read()).toMatchObject({future:true,gate:true,flags:{[quest]:1,[sack]:1}});
  await j.walk(44.5);await j.drop();await j.waitNative('ground',30);await j.stand(store,4);
  expect(await j.read()).toMatchObject({flags:{[quest]:1,[sack]:1},abilities:['double'],coins:11,items:[]});
});
