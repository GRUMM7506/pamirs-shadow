import { quietPassages } from './quiet-passages';
import {test,expect,type Page} from '@playwright/test';
import {BIT} from '../src/engine/input';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {Ability} from '../src/game/player';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {oldBellows,sumpRead,sump,bellows,drain,siphon,kit,original,dry,raw,L,R,D,J,type Stroke,type SumpNative} from './fixtures/fann-sump-native';
quietPassages();

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(600_000);
type W=Window&{__game:Game};
async function state(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play,q=p.player;
    const sign=(x:number,y:number)=>{
      const e=p.ents.find(e=>e.x===x*16+1&&e.y===y*16&&'show'in e&&'isVisible'in e) as unknown as
        {show:number;text:string;isVisible:(p:Play)=>boolean}|undefined;
      return e?{show:e.show,text:e.text,visible:e.isVisible(p)}:null;
    };
    return {room:p.def.id,x:q.cx/16,f:q.bottom/16,ground:q.body.onGround(p.map)&&q.body.vy>=0,
      wall:q.wallDir,vy:q.body.vy,hp:p.hp,deaths:p.save.deaths,wet:q.inWater,air:q.air,
      clip:p.map.solidRect(q.x,q.y,q.body.w,q.body.h),mouth:sign(116,10),note:sign(113,31)};
  });
}
type Snap=Awaited<ReturnType<typeof state>>;
const landed=(q:Snap,f:number)=>q.room===sump&&q.ground&&q.f===f;
async function boot(page:Page,skills:Ability[]){
  // Legal old Sump checkpoint, then a disposable diagnostic skill matrix.
  // No position edit, no further ability changes, no editor warp.
  const j=await oldBellows(page,{room:sump,saveId:sump,visited:['l_cave','r_sogd_names',drain,siphon,bellows,sump],abilities:[...kit,'wall']});
  expect(await sumpRead(page)).toMatchObject({room:sump,f:11,abilities:[...kit,'wall'],...dry,...original});
  const saved=await raw(page);const before=await sumpRead(page);
  await page.evaluate(a=>{((window as unknown as W).__game.scene as Play).save.abilities=a;},skills);
  return {j,saved,before};
}
function controls(j:SumpNative,custom?:Stroke){
  const pressed=new Set<string>();
  const stroke:Stroke=custom??(async(keys,n)=>{
    for(const k of [...pressed])if(!keys.includes(k)){await j.page.keyboard.up(k);pressed.delete(k);}
    for(const k of keys)if(!pressed.has(k)){await j.page.keyboard.down(k);pressed.add(k);}
    await j.drive([],n);
  });
  const s=()=>state(j.page);
  const until=async(pred:(q:Snap)=>boolean,keys:string[],limit=100,step=3)=>{
    let v=await s();
    for(let n=0;n<limit&&!pred(v);n+=step){await stroke(keys,step);v=await s();}
    expect(pred(v),JSON.stringify(v)).toBe(true);return v;
  };
  const walk=async(to:number)=>{
    let v=await s();const dir=v.x<to?R:L;
    for(let n=0;n<1100&&(dir===R?v.x<to:v.x>to);){
      const k=Math.abs(v.x-to)>4?14:2;await stroke([dir],k);n+=k;v=await s();
    }
    await stroke([],8);v=await s();expect(Math.abs(v.x-to),JSON.stringify(v)).toBeLessThan(.75);
  };
  const stand=async(f:number)=>{
    const v=await s();expect(v,JSON.stringify(v)).toMatchObject({room:sump,f,ground:true,hp:5,deaths:0,wet:false,air:600,clip:false});
  };
  const drop=async(f:number,hold=false)=>{
    await stroke([],2);if(!hold){await stroke([D,J],1);await until(q=>landed(q,f),[],150);}
    else await until(q=>landed(q,f),[D],160);
    await stroke([],3);await stand(f);
  };
  const oldUp=async()=>{for(const f of [29,26,23,20,17,14,11]){
    await stroke([],2);await stroke([J],24);await until(q=>landed(q,f),[],100);await stand(f);
  }};
  const wallUp=async(abort=0)=>{
    await walk(115.5);await stroke([R,J],1);
    let held=true,bounces=0,v=await s();
    for(let n=0;n<420&&v.f>10.25;n++){
      if(v.wall===1&&v.vy>=-1&&!held){
        await stroke([R,J],1);bounces++;held=true;
        if(bounces===abort){await stroke([],1);return bounces;}
      }else if(held&&v.vy>=-1){await stroke([R],1);held=false;}
      else await stroke(held?[R,J]:[R],1);
      v=await s();
    }
    expect(v.f).toBeLessThanOrEqual(10.25);
    await stroke([],1);v=await s();
    for(let n=0;n<90&&!landed(v,11);n++){
      const d=115.5-v.x;await stroke(Math.abs(d)>.35?[d<0?L:R]:[],1);v=await s();
    }
    await stroke([],8);await stand(11);
    expect(Math.abs((await s()).x-115.5)).toBeLessThan(.7);return bounces;
  };
  return {s,walk,stand,drop,oldUp,until,wallUp};
}

test('Sump service well • real keyboard no-kit dry descent, note, old stairs and unchanged legitimate archive',async({page},info)=>{
  const {j,saved,before}=await boot(page,[]),r=controls(j);
  await r.walk(115.5);await j.drive([],20);await r.stand(11);
  expect((await r.s()).mouth).toMatchObject({visible:true,show:expect.any(Number)});
  expect((await r.s()).note?.visible).toBe(false);await j.capture(info,'service-grate-before');
  await r.drop(32);await r.walk(113.5);await j.drive([],18);
  expect((await r.s()).note).toMatchObject({visible:true,text:'Последнего не оставляйте одного. Наверху оставил чай.'});
  expect((await r.s()).mouth?.visible).toBe(false);await j.capture(info,'service-dry-lower-note');
  await r.walk(110.5);await r.oldUp();await r.walk(34.5);await r.stand(11);
  expect(await sumpRead(page)).toMatchObject({...original,flags:before.flags,abilities:[],hp:5,deaths:0});
  expect(await raw(page)).toBe(saved);
  await j.boot();await j.drive([],15);expect(await sumpRead(page)).toMatchObject({room:sump,f:11,...original,abilities:[...kit,'wall']});
});

test('Sump service well • Wall skill return has real bounces and failed release goes back to the dry landing',async({page},info)=>{
  const {j,saved,before}=await boot(page,['wall']),r=controls(j);
  await r.walk(115.5);await r.drop(32);await r.walk(110.5);
  expect(await r.wallUp(2)).toBe(2);await r.until(q=>landed(q,32),[],180);await r.stand(32);
  await r.walk(110.5);expect(await r.wallUp()).toBe(6);await j.capture(info,'service-wall-return');
  expect(await sumpRead(page)).toMatchObject({...original,flags:before.flags,abilities:['wall'],hp:5,deaths:0});
  expect(await raw(page)).toBe(saved);
});

test.describe('rotated touch',()=>{
  test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('Sump service well • Down-hold, old no-kit stairs and no unintended archive change with actual CDP touch',async({page},info)=>{
    await auditTouches(page);const {j,saved,before}=await boot(page,[]);
    const touch=new FannTouch(page,await page.context().newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),baseline=await audit();
    let held=0;
    const stroke:Stroke=async(keys,n)=>{
      const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(D)?42:0;
      const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
      if(bits!==held){
        if(held)await touch.releaseAtNextFrame();
        await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
        if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');
        if(bits)await touch.mask(bits);held=bits;
      }
      await j.drive([],n);
    };
    const r=controls(j,stroke);await r.walk(115.5);await r.stand(11);await j.capture(info,'service-touch-grate');
    await r.drop(32,true);await r.walk(113.5);await j.capture(info,'service-touch-landing');
    await r.walk(110.5);await r.oldUp();await r.stand(11);
    expect(await sumpRead(page)).toMatchObject({...original,flags:before.flags,abilities:[],hp:5,deaths:0});
    expect(await raw(page)).toBe(saved);expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0});
  });
});
