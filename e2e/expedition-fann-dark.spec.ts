import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import type { DarkHeart } from '../src/game/entities/bosses';
import type { BossBot } from '../src/bot';
import type { EchoDial } from '../src/game/entities/echo-dial';
import type { Gate } from '../src/game/entities/mech';
import { BIT } from '../src/engine/input';
import { auditTouches, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop; __BossBot: typeof BossBot; __darkWrites:number };
const gallery='k_fann_gallery',echo='k_fann_echo',well='k_fann_return',ascent='k_fann_ascent';
const roots='k_root', arena='k_boss', glow='k_glow', dark='boss:dark';
const flag='fann_echo_addressed';
const slot='expedition4:pamir_shadow_slot_0', publicProof='sogd_public:open';
const right='ArrowRight',left='ArrowLeft',up='ArrowUp',down='ArrowDown',jump='Space',light='KeyV',dash='KeyC';
const kit=['dash','pogo','wall','swim','light','double'];
const oldProgress={coins:72,collected:['vessel:k_root:39,8','coins:k_root:31,14'],heartShards:1};

async function journey(page:Page,{spawn=roots,abilities=kit,proof=1,rewards={},lang='ru',bosses=['dev','nahang','bronze']}:{
  spawn?:string;abilities?:string[];proof?:number;rewards?:Record<string,number>;lang?:string;bosses?:string[];
}={}){
  await page.addInitScript(({slot,spawn,abilities,proof,rewards,oldProgress,publicProof,lang,bosses})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    if(!localStorage.getItem('expedition4:pamir_shadow_settings'))localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang,music:0,sfx:0}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room:spawn,saveId:spawn,abilities,...oldProgress,visited:['l_cave','r_sogd_names',spawn],
      bosses,difficulty:'normal',amulets:[],equipped:[],
      flags:{[publicProof]:proof,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,...rewards},
    }));
  },{slot,spawn,abilities,proof,rewards,oldProgress,publicProof,lang,bosses});
  const tick=(n:number)=>page.evaluate(n=>{
    const g=(window as unknown as W).__game;
    for(let i=0;i<n;i++)g.update();
  },n);
  const read=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,ground:p.player.onGround,wet:p.player.inWater,
      hp:p.hp,maxHp:p.save.maxHp,bosses:p.save.bosses,air:p.player.air,light:p.light,deaths:p.save.deaths,double:p.player.doubleAvail,
      modal:!!p.modal,flags:p.save.flags,visited:p.save.visited,coins:p.save.coins,collected:p.save.collected,
      abilities:p.save.abilities,heartShards:p.save.heartShards,lang:g.settings.lang,lighting:p.lighting,
      toast:p.toast?.raw??p.toast?.text??null,deathT:p.deathT,locked:p.lockedDoors,hitstop:p.hitstop,
      victory:p.victory?.title??null,difficulty:p.save.difficulty,dropped:p.save.dropped};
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

async function feet(j:J,room:string,y:number,hp=5,deaths=0){
  const s=await j.read();
  expect(s,JSON.stringify(s)).toMatchObject({room,y,ground:true,hp,wet:false,air:600,deaths});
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

async function dial(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return (p.ents.find(e=>'selected'in e&&'answered'in e) as EchoDial|undefined)?.selected;
  });
}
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


const derived={k_fann_drain_latch:1,'song:dark':1,'boss:shadow':1};
async function encounter(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const b=p.ents.find(e=>'bossId'in e&&e.bossId==='dark'&&!e.dead) as DarkHeart|undefined;
    const gates=p.ents.filter((e):e is Gate=>'solid'in e&&'open'in e).map(g=>({x:g.x/16,y:g.y/16,active:g.solid.active,open:g.open}));
    return {boss:b&&{awake:b.awake,hp:b.hp,max:b.maxHp,windup:b.windup,intro:b.introT,phase:b.phase,state:b.state,
      elapsed:b.stateT,x:b.cx/16,y:b.cy/16,alpha:b.alpha,tentacles:b.tentacles.map(t=>({...t})),
    },gates,active:!!p.bossActive,locked:p.lockedDoors};
  });
}
async function countSlotWrites(page:Page){
  await page.evaluate(slot=>{
    const w=window as unknown as W;
    w.__darkWrites=0;
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(this===localStorage&&key===slot)w.__darkWrites++;
      return original.call(this,key,value);
    };
  },slot);
}
const writes=(page:Page)=>page.evaluate(()=>(window as unknown as W).__darkWrites);
const waitUntil=async(page:Page,name:'awake'|'tell'|'tentacle'|'recovery',limit=2300)=>{
  await page.evaluate(({name,limit})=>{
    const w=window as unknown as W, g=w.__game,p=g.scene as Play;
    const b=p.ents.find(e=>'bossId'in e&&e.bossId==='dark'&&!e.dead) as DarkHeart|undefined;
    if(!b)throw new Error('No native Heart while waiting for '+name);
    const ready=()=>name==='awake'?b.awake:name==='tell'?b.introT===0&&b.windup>0:
      name==='tentacle'?b.tentacles.some(t=>t.t>0&&t.t<40&&Math.abs(p.player.cx-t.x)<12):p.def.id==='k_root'&&p.deathT===0;
    for(let i=0;i<limit&&!ready();i++)g.update();
    if(!ready())throw new Error(JSON.stringify({predicate:name,room:p.def.id,intro:b.introT,windup:b.windup,state:b.state,
      marks:b.tentacles,x:p.player.cx/16,y:p.player.bottom/16,ground:p.player.onGround,playerHp:p.hp,deaths:p.save.deaths,flags:p.save.flags,locked:p.lockedDoors}));
  },{name,limit});
};

async function aim(page:Page,j:J,dir:string,height=8,distance=22){
  await page.keyboard.down(jump);
  try{await j.tick(height);await j.keys([dir],distance);}
  finally{await page.keyboard.up(jump);}
  await j.tick(24);
}
async function earnAndReachRoots(page:Page,j:J,info?:TestInfo){
  await enterEcho(j,info);await downToFloor(j);await shelf(j);
  expect((await j.read()).flags[flag]??0).toBe(0);
  for(const option of [1,2]){
    await j.keys([up],1,2);
    expect(await dial(page)).toBe(option);
  }
  await j.keys([light],37);
  expect((await j.read()).flags[flag]??0).toBe(0);
  await j.tick(1);
  await j.keys([light],38,36);
  expect((await j.read()).flags[flag]).toBe(1);
  expect(JSON.parse((await raw(page))!).flags[flag]).toBe(1);
  await j.cross(right,well,190);
  await feet(j,well,11);
  await j.walk(27.3,.23);await aim(page,j,right);await feet(j,well,9);
  await j.walk(57.32,.23);await aim(page,j,right,7,20);await feet(j,well,10);
  await j.walk(74.5,.24);
  for(const y of [8,5,2])await hop(j,well,y);
  await j.cross(jump,ascent);
  const floor=(await j.read()).y;
  expect([46,49]).toContain(floor);
  await j.walk(44.5,.23);
  for(const y of (floor===49?[46,43,40,37,34,31,28]:[43,40,37,34,31,28]))await hop(j,ascent,y);
  await j.cross(right,roots,335);
  // The test traverses the actual stone rise to reach the eastern approach.
  await feet(j,roots,28);
  await j.walk(71.45,.23);
  await aim(page,j,right,9,18);
  await feet(j,roots,26);
}
async function enter(j:J,info?:TestInfo,deaths=0){
  await j.walk(145.6,.26);
  await feet(j,roots,28,5,deaths);
  const known=(await j.read()).visited.includes(arena);
  expect(await j.preview()).toBe(arena);
  expect((await j.read()).visited.includes(arena)).toBe(known);
  await j.cross(right,arena,120);
  const s=await feet(j,arena,11,5,deaths);
  expect(s.x).toBeLessThan(6);
  if(info)await j.snap(info,'dark-real-d272-safe-approach');
}
async function leave(j:J,info?:TestInfo,deaths=0){
  await j.cross(left,roots,800);
  await feet(j,roots,28,5,deaths);
  if(info)await j.snap(info,'dark-real-d267-roots-return');
}
async function wake(page:Page,j:J){
  await j.walk(23.45,.22);
  expect((await encounter(page)).boss?.awake).toBe(false);
  await page.keyboard.down(right);
  try{await waitUntil(page,'awake',310);}
  finally{await page.keyboard.up(right);}
  await j.tick(10);
  const a=await encounter(page);
  expect(a).toMatchObject({boss:{awake:true,phase:1},active:true,locked:true});
  expect(a.gates).toEqual(expect.arrayContaining([{x:20,y:6,active:true,open:0},{x:61,y:6,active:true,open:0}]));
}
async function closedEast(page:Page,j:J,info:TestInfo){
  await j.walk(70.25,.24);
  await feet(j,arena,11);
  await j.cross([right,dash],glow,125);
  const stopped=await feet(j,arena,11);
  expect(stopped.x).toBeGreaterThan(73);
  expect(stopped.x).toBeLessThan(74);
  expect(stopped.visited).not.toContain(glow);
  expect(await j.preview()).toBeUndefined();
  const stone=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {wall:Array.from({length:5},(_,i)=>p.map.get(74,6+i)),
      futureRoof:Array.from({length:4},(_,i)=>p.map.get(103+i,0))};
  });
  expect(stone).toEqual({wall:[1,1,1,1,1],futureRoof:[1,1,1,1]});
  await j.snap(info,'dark-future-glow-rock-without-filler-climb');
}

test('Сердце тьмы: похожие старые отметки не открывают Корни и не будят Стража',async({page},info)=>{
  const j=await journey(page,{rewards:{...derived,[flag]:0,[dark]:0}});
  const bytes=await raw(page);
  await j.walk(146.5,.25);
  const s=await j.cross([right,dash],arena,125);
  expect(s,JSON.stringify(s)).toMatchObject({room:roots,y:28,ground:true,hp:5,locked:false});
  expect(s.x).toBeCloseTo(147.6875,2);
  expect(s.visited).not.toContain(arena);
  expect(await j.preview()).toBeUndefined();
  expect(await raw(page)).toBe(bytes);
  await j.snap(info,'dark-wrong-proof-roots-stone-grille');

  // In normal play the prior shutter blocks access to this side. Verify the
  // opponent's own wake and reciprocal collision in an isolated negative fixture.
  await page.evaluate(room=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.loadRoom(room,{x:24.5*16-p.player.body.w/2,y:11*16-p.player.body.h});
  },arena);
  await j.tick(180);
  expect(await encounter(page)).toMatchObject({boss:{awake:false},locked:false,active:false});
  await j.cross(left,roots,260);
  expect((await feet(j,arena,11)).x).toBeCloseTo(2.3125,2);
  expect(await j.preview()).toBeUndefined();
});

test('Сердце тьмы: настоящий отклик путника ведёт через Колодец и Корни, тихая полка безопасна и обратима',async({page},info)=>{
  test.setTimeout(75000);
  const j=await journey(page,{spawn:gallery,abilities:kit});
  await earnAndReachRoots(page,j,info);
  await enter(j,info);
  await j.walk(17.5,.24);
  for(let i=0;i<3;i++)await j.keys(['KeyF'],3,23);
  // The genuine Echo charge already spent a fraction; burn it with the lamp.
  await j.keys([light],365,130);
  expect(await feet(j,arena,11)).toMatchObject({light:0,flags:{[flag]:1},locked:false,difficulty:'normal'});
  const sleeping=await encounter(page);
  expect(sleeping).toMatchObject({boss:{awake:false},active:false,locked:false});
  await j.snap(info,'dark-quiet-shelf-no-light');
  await leave(j,info);
  expect((await j.read()).flags[dark]??0).toBe(0);
});

test('Сердце тьмы: живое предупреждение под ногами, рывок до удара, настоящий проигрыш и повтор',async({page},info)=>{
  test.setTimeout(75000);
  const j=await journey(page,{rewards:{[flag]:1}});
  await enter(j,info);
  await wake(page,j);
  // Walk against the actual inner shutter, not the outer room seam.
  await j.keys([left],70,8);
  const grating=await feet(j,arena,11);
  expect(grating.x).toBeCloseTo(21.3125,2);
  expect(await j.preview()).toBeUndefined();
  await j.walk(27.5,.23);
  await waitUntil(page,'tell',800);
  const first=await encounter(page);
  expect(first.boss?.windup).toBeGreaterThan(0);
  await j.snap(info,'dark-native-first-actual-attack-tell');
  await waitUntil(page,'tentacle',4200);
  const marked=await encounter(page);
  const here=await j.read();
  const hazard=marked.boss!.tentacles.find(t=>t.t>0&&t.t<40&&Math.abs(t.x-here.x*16)<12)!;
  expect(hazard.t).toBeLessThan(40);
  await j.snap(info,'dark-native-floor-mark-before-hit');
  await j.keys([here.x>43?left:right,dash],15);
  const escaped=await j.read();
  expect(escaped.hp).toBe(here.hp);
  expect(Math.abs(escaped.x*16-hazard.x)).toBeGreaterThan(30);
  await j.tick(35);
  const after=await j.read();
  expect(after.hp).toBe(here.hp);
  await j.snap(info,'dark-native-dash-avoids-real-floor-attack');
  // Stop evading and let the real attacks finish the attempt. Only advance time.
  await waitUntil(page,'recovery',13000);
  const recovered=await feet(j,roots,28,5,1);
  expect(recovered.x).toBeCloseTo(91.5,1);
  expect(recovered.flags[flag]).toBe(1);
  expect(recovered.flags[dark]??0).toBe(0);
  expect(recovered.dropped).toMatchObject({room:arena});
  await j.snap(info,'dark-defeat-returns-native-roots-samovar');
  await enter(j,info,1);
  expect(await encounter(page)).toMatchObject({boss:{awake:false},active:false,locked:false});
  await wake(page,j);
  expect((await encounter(page)).boss?.max).toBe(first.boss?.max);
});

test('Сердце тьмы: настоящая победа на обычной сложности, +40 одним сохранением и живой возврат',async({page},info)=>{
  test.setTimeout(110000);
  const j=await journey(page,{rewards:{[flag]:1}});
  await enter(j,info);
  await wake(page,j);
  const initial=await j.read();
  expect(initial).toMatchObject({difficulty:'normal',abilities:kit,coins:72,hp:5,locked:true});
  expect(initial.flags[dark]??0).toBe(0);
  await countSlotWrites(page);
  const outcome=await page.evaluate(({dark,bit})=>{
    const w=window as unknown as W,g=w.__game,p=g.scene as Play;
    const bot=new w.__BossBot();
    const b=p.bossActive as DarkHeart;
    const oldInput=g.input.playback,oldIndex=g.input.playIndex;
    const start=b.hp;
    let previous=start, ticks=0, attacks=0, lightFrames=0, dashFrames=0;
    let recenter=false, lastHp=p.hp, healing=false, recoverSide=0, healFrames=0, castFrames=0;
    const hits:{tick:number;hp:number;x:number;bx:number;state:number}[]=[];
    const phases=new Set<number>(),moves=new Set<number>();
    try{
      while(ticks<23000&&p.save.deaths===0&&!p.save.flags[dark]){
        // This existing controller supplies input bits only to the actual
        // Normal encounter; no developer boss command or health mutation.
        let mask=bot.step(p);
        const pl=p.player,x=pl.cx/16;
        // The general controller only knows about the outer room boundary.
        // In this arena a player also backs away from the two closer shutters.
        recenter=(recenter&&Math.abs(x-41)>5)||x<25||x>56;
        if(recenter&&b.introT===0&&b.dyingT===0&&p.focusT===0){
          const heading=x<41?bit.right:bit.left;
          mask=(mask&~(bit.left|bit.right|bit.attack|bit.heal|bit.dash))|heading;
          if(pl.dashCd===0&&pl.dashAvail&&Math.abs(b.cx-pl.cx)<62)mask|=bit.dash;
        }
        const dx=b.cx-pl.cx,dy=b.cy-pl.cy,gap=Math.hypot(dx,dy);
        healing=b.hp>3&&((healing&&p.hp<4&&(p.light>=1||p.focusT>0))||p.hp<=3&&p.light>=1);
        if(healing&&b.introT===0&&b.dyingT===0){
          if(!recoverSide)recoverSide=x<b.cx/16?-1:1;
          const imminent=b.tentacles.some(t=>t.t>22&&t.t<71&&Math.abs(pl.cx-t.x)<18)||
            p.ents.some(e=>e!==b&&!e.dead&&e.touchDamage>0&&Math.abs(e.cx-pl.cx)<48&&Math.abs(e.cy-pl.cy)<42);
          if(p.focusT>0&&!imminent||pl.onGround&&gap>112&&!imminent&&b.windup===0){
            mask=bit.heal;
          }else{
            if((x<23&&recoverSide<0||x>59&&recoverSide>0)&&gap<115)recoverSide=-recoverSide;
            const toward=recoverSide<0?bit.left:bit.right;
            mask=toward;
            if(pl.dashAvail&&pl.dashCd===0&&(imminent||gap<85))mask|=bit.dash;
          }
        }else{
          recoverSide=0;
          // A horizontal cast is only useful on an actual aligned target,
          // and reserve enough Light for the native one-heart heal.
          if((p.hp>=4&&p.light>=1.9||b.hp<=3&&p.light>=1)&&p.castCd===0&&b.introT===0&&b.dyingT===0&&
            Math.abs(dy)<14&&Math.abs(dx)>45&&Math.abs(dx)<155&&pl.facing===Math.sign(dx)&&ticks%2===0&&!(mask&bit.dash)){
            mask=(mask&~bit.attack)|bit.cast;
          }
        }
        if(mask&bit.heal)healFrames++;
        if(mask&bit.cast)castFrames++;
        if(mask&bit.light)lightFrames++;
        if(mask&bit.dash)dashFrames++;
        g.input.playback=[mask];g.input.playIndex=0;
        g.update();ticks++;
        if(b.hp<previous){attacks++;previous=b.hp;}
        if(p.hp!==lastHp){hits.push({tick:ticks,hp:p.hp,x:pl.cx/16,bx:b.cx/16,state:b.state});lastHp=p.hp;}
        phases.add(b.phase);
        if(b.windup>0)moves.add(b.state);
      }
    }finally{g.input.playback=oldInput;g.input.playIndex=oldIndex;}
    return {ticks,start,bossHp:b.hp,playerHp:p.hp,won:p.save.flags[dark]??0,deaths:p.save.deaths,coins:p.save.coins,
      locked:p.lockedDoors,phaseList:[...phases],moves:[...moves],attacks,lightFrames,dashFrames,
      x:p.player.cx/16,bossX:b.cx/16,bossY:b.cy/16,light:p.light,victory:p.victory?.title,hits,healFrames,castFrames};
  },{dark,bit:BIT});
  expect(outcome,JSON.stringify(outcome)).toMatchObject({bossHp:0,playerHp:5,won:1,deaths:0,coins:112,locked:false,
    phaseList:[1,2,3],victory:'Сердце тьмы'});
  expect(outcome.attacks).toBeGreaterThan(5);
  expect(outcome.lightFrames).toBeGreaterThan(0);
  expect(outcome.moves.length).toBeGreaterThan(1);
  expect(outcome.hits.some((event,i)=>i>0&&event.hp>outcome.hits[i-1]!.hp)).toBe(true);
  const trace=info.outputPath('native-dark-normal-combat.json');
  await writeFile(trace,JSON.stringify(outcome,null,2));
  await info.attach('native-dark-normal-combat',{path:trace,contentType:'application/json'});
  expect(await writes(page)).toBe(1);
  expect(JSON.parse((await raw(page))!)).toMatchObject({room:roots,saveId:roots,coins:112,abilities:kit,
    bosses:['dev','nahang','bronze','dark'],flags:{[flag]:1,[dark]:1}});
  await j.tick(46);
  expect((await encounter(page)).gates).toEqual(expect.arrayContaining([{x:20,y:6,active:false,open:1},{x:61,y:6,active:false,open:1}]));
  await j.snap(info,'dark-real-native-victory-open-arena');
  await closedEast(page,j,info);
  await leave(j,info);
  await j.boot();
  expect(await feet(j,roots,28)).toMatchObject({flags:{[flag]:1,[dark]:1},coins:112,abilities:kit,collected:oldProgress.collected});
  await enter(j);
  await j.walk(42.5,.25);
  await j.tick(200);
  expect(await encounter(page)).toMatchObject({boss:undefined,active:false,locked:false});
  expect((await j.read()).coins).toBe(112);
  expect(JSON.parse((await raw(page))!).bosses.filter((v:string)=>v==='dark')).toEqual(['dark']);
  await leave(j,info);
});

for(const [label,rewards,bosses] of [
  ['точным флагом', {[dark]:1}, ['dev','nahang','bronze']],
  ['старым списком', {[dark]:0}, ['dev','nahang','bronze','dark']],
] as const){
  test('Сердце тьмы: старая победа '+label+' оставляет арену безопасной без нового отклика или награды',async({page},info)=>{
    const j=await journey(page,{spawn:arena,rewards,bosses:[...bosses]});
    expect(await feet(j,arena,11)).toMatchObject({x:7.5,flags:{[dark]:1},...oldProgress});
    expect((await j.read()).flags[flag]??0).toBe(0);
    const bytes=await raw(page);
    expect(await encounter(page)).toMatchObject({boss:undefined,active:false,locked:false});
    await leave(j,info);
    await enter(j);
    await j.walk(39.5,.25);
    await j.tick(165);
    expect(await encounter(page)).toMatchObject({boss:undefined,active:false,locked:false});
    expect((await j.read()).coins).toBe(oldProgress.coins);
    expect((await j.read()).flags[flag]??0).toBe(0);
    expect(await raw(page)).toBe(bytes);
  });
}

test('Сердце тьмы: несовместимый старый адрес возвращается к Самовару Корней без выдуманного отклика',async({page})=>{
  const j=await journey(page,{spawn:arena,rewards:derived});
  expect(await feet(j,roots,28)).toMatchObject({x:91.5,flags:derived,...oldProgress});
  expect(JSON.parse((await raw(page))!)).toMatchObject({room:roots,saveId:roots,flags:derived,...oldProgress});
  expect((await j.read()).flags[flag]??0).toBe(0);
});

test('Сердце тьмы: архив без оглашённых имён сохраняет победу, но возвращает к безопасным Именам',async({page})=>{
  const j=await journey(page,{spawn:arena,proof:0,rewards:{[dark]:1}});
  expect(await feet(j,'r_sogd_names',28)).toMatchObject({flags:{[publicProof]:0,[dark]:1},...oldProgress});
  expect(JSON.parse((await raw(page))!)).toMatchObject({room:'r_sogd_names',saveId:'r_sogd_names',flags:{[dark]:1},...oldProgress});
});

test('Сердце тьмы: одиночный доверенный стик входит и выходит, не задевая боевую метку',async({browser,baseURL},info)=>{
  test.setTimeout(55000);
  const context=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,
    serviceWorkers:'block',baseURL});
  try{
    const page=await context.newPage();
    await auditTouches(page);
    const j=await journey(page,{rewards:{[flag]:1},lang:'tg'});
    const cdp=await context.newCDPSession(page);
    const hardware=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const points=await page.evaluate(()=>{
      const v=(window as unknown as FannWindow).__view(),box=document.getElementById('game')!.getBoundingClientRect();
      const y=v.h-v.it-v.ib-55;
      const at=(x:number)=>{
        const a=(x+v.il)/v.w,b=(y+v.it)/v.h;
        return v.rot?{id:1,x:box.right-b*box.width,y:box.top+a*box.height}
          :{id:1,x:box.left+a*box.width,y:box.top+b*box.height};
      };
      return {center:at(64),left:at(26),right:at(102)};
    });
    const stick=async(dir:'left'|'right',room:string)=>{
      const before=await hardware(),bit=dir==='left'?BIT.left:BIT.right;
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points.center]});
      try{
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[points[dir]]});
        expect(await page.evaluate(bit=>(window as unknown as W).__game.input.touchMask&bit,bit)).toBe(bit);
        await j.advance(room,140);
      }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
      await j.tick(13);
      expect(await hardware()).toMatchObject({keyboard:before.keyboard,maxActive:1,synthetic:0});
    };
    await j.walk(145.7,.24);
    await stick('right',arena);
    expect(await feet(j,arena,11)).toMatchObject({locked:false,lang:'tg'});
    expect(await encounter(page)).toMatchObject({boss:{awake:false},locked:false});
    await j.snap(info,'dark-touch-safe-fann-threshold');
    await stick('left',roots);
    await feet(j,roots,28);
    expect((await hardware()).trusted.pointerdown).toBe(2);
  }finally{await context.close();}
});
