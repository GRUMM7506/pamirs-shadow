import { quietPassages } from './quiet-passages';
import {expect,test,type Page} from '@playwright/test';
import {BIT} from '../src/engine/input';
import type {Game} from '../src/game/game';
import type {Loop} from '../src/engine/loop';
import type {Play} from '../src/game/play';
import type {Title} from '../src/ui/title';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {L} from './fixtures/well-native';
import {downTowardOldGrotto,enterTrail,healthy,holdAtCover,lamb,pier,returnPier,secret,
  toPierCover,trail,trailBoot,trailCloseMap,trailFlockToExit,trailMap,trailRead,trailStored,trailWalkToFlock} from './fixtures/asht-trail-native';
quietPassages();

test.use({serviceWorkers:'block'});

const trailCells=['0,1','1,1','2,1','3,1','4,1','5,1','3,2','4,2'];
const pierCells=['1,0','2,0','3,0','0,1','1,1'];

/** Sample actual complete map cells at authored grid positions. Trail's lower
 * right hole belongs to the old Lake Pier, so that lawful Lake paint is a
 * particularly useful positive control, not a secret-contour leak. */
async function exactTrailMap(page:Page,j:Awaited<ReturnType<typeof trailBoot>>,entered:boolean){
  const save=await trailStored(page);
  const summary=await trailMap(page,j);
  const evidence=await page.evaluate(()=>{
    const p=(window as unknown as FannWindow).__game.scene as Play,modal=p.modal;
    if(!modal||!('cam'in modal)||!('goal'in modal)||!('t'in modal)||Number(modal.t)<=4)
      throw Error('Real ready Trail map is absent');
    const m=modal as unknown as {cw:number;ch:number;cam:{cx:number;cy:number;z:number};render(ctx:CanvasRenderingContext2D,p:Play):void};
    const cw=m.cw*m.cam.z,ch=m.ch*m.cam.z,ox=240-m.cam.cx*cw,oy=113-m.cam.cy*ch,th=cw>=18?3:2;
    if(!(cw>0&&ch>0))throw Error('Invalid actual map scale');
    const surface=new OffscreenCanvas(960,540).getContext('2d');
    if(!surface)throw Error('No actual map draw canvas');
    const rows:{x:number;y:number;w:number;h:number;color:string;alpha:number;op:string}[]=[];
    const c=new Proxy(surface,{
      get(t,k){if(k==='fillRect')return (x:number,y:number,w:number,h:number)=>{
        rows.push({x,y,w,h,color:String(t.fillStyle).replace(/\s/g,''),alpha:t.globalAlpha,op:t.globalCompositeOperation});
        t.fillRect(x,y,w,h);
      };const v=Reflect.get(t,k,t);return typeof v==='function'?v.bind(t):v;},
      set(t,k,v){return Reflect.set(t,k,v,t);}
    });
    const live=JSON.stringify(p.save);m.render(c as unknown as CanvasRenderingContext2D,p);
    const close=(a:number,b:number,e=.001)=>Math.abs(a-b)<e;
    const full=rows.filter(r=>close(r.w,cw)&&close(r.h,ch));
    const paint=(rx:number,ry:number,w:number,h:number)=>{
      const result:{cell:string;glow:string[];body:string[]}[]=[];let visible=true;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const gx=ox+(rx+i)*cw,gy=oy+(ry+j)*ch,bx=Math.round(ox+rx*cw)+i*cw,by=Math.round(oy+ry*ch)+j*ch;
        visible&&=gx+cw/2>16&&gx+cw/2<464&&gy+ch/2>24&&gy+ch/2<202;
        result.push({cell:i+','+j,
          glow:full.filter(r=>r.op==='lighter'&&close(r.alpha,.09,.005)&&close(r.x,gx)&&close(r.y,gy)).map(r=>r.color),
          // Neighbor room rounding may differ by < 1 pixel at the same world
          // cell. Include real mapped-neutral and any visited-color body.
          body:full.filter(r=>r.op==='source-over'&&r.alpha===1&&r.color.startsWith('rgba(')&&
            close(r.x,bx,1.01)&&close(r.y,by,1.01)).map(r=>r.color)});
      }
      return {visible,cells:result};
    };
    const x=Math.round(ox-13*cw)-2,y=Math.round(oy-9.5*ch-th/2);
    const bridge=rows.filter(r=>r.color==='#ff8ad0'&&r.x===x&&r.y===y&&r.w===4&&r.h===th).length;
    return {trail:paint(-19,-11,6,3),pier:paint(-14,-10,4,2),bridge,room:p.def.id,
      visited:[...p.save.visited],grid:{cw,ch,ox,oy},unchanged:live===JSON.stringify(p.save)};
  });
  expect(summary.cells).toBe(entered?8:0);
  expect(evidence).toMatchObject({room:entered?trail:pier,trail:{visible:true},pier:{visible:true},unchanged:true});
  const lakeBody='rgba(94,240,224,'+(entered?'0.28':'0.42')+')';
  for(const cell of evidence.trail.cells){
    if(cell.cell==='5,2')expect(cell).toEqual({cell:'5,2',glow:['#5ef0e0'],body:[lakeBody]});
    else if(entered&&trailCells.includes(cell.cell))expect(cell).toEqual({cell:cell.cell,glow:['#ffb8cc'],body:['rgba(255,184,204,0.42)']});
    else expect(cell).toEqual({cell:cell.cell,glow:[],body:[]});
  }
  // The Pier's unowned rectangles can contain other genuine rooms, so only
  // demand the real five authored Lake cells as independent positive controls.
  for(const cell of evidence.pier.cells.filter(c=>pierCells.includes(c.cell)))
    expect(cell).toEqual({cell:cell.cell,glow:['#5ef0e0'],body:[lakeBody]});
  if(entered){
    expect(evidence.visited).toContain(trail);
    expect(summary.doors).toBeGreaterThan(0);expect(evidence.bridge).toBeGreaterThan(0);
  }else{
    expect(evidence.visited).not.toContain(trail);
    expect(summary.doors).toBe(0);expect(evidence.bridge).toBe(0);
  }
  expect(await trailStored(page)).toEqual(save);
  return {summary,evidence};
}

async function closeExactTrailMap(page:Page,j:Awaited<ReturnType<typeof trailBoot>>){
  const before=await trailStored(page);
  await trailCloseMap(j);
  expect(await page.evaluate(()=>!((window as unknown as FannWindow).__game.scene as Play).modal)).toBe(true);
  expect(await trailStored(page)).toEqual(before);
}


test('132 Trail • hidden Pier internal face, real ordinary dry round trip and map only after discovery',async({page},info)=>{
  const j=await trailBoot(page),old=await trailStored(page);
  await toPierCover(j);
  expect(await trailRead(page,true)).toMatchObject({room:pier,feet:11,...healthy,abilities:[],face:true,preview:null,
    passage:{},secret:false,lamb:0,collected:old.collected});
  const hidden=await exactTrailMap(page,j,false);
  await j.capture(info,'132-map-has-no-Asht-room-or-secret-face-before-first-crossing');
  await closeExactTrailMap(page,j);await j.capture(info,'132-real-Pier-west-wall-before-deliberate-entry');
  await enterTrail(j,async()=>{
    expect(await trailRead(page)).toMatchObject({room:trail,secret:false,lamb:0});
  });
  const arrived=await trailRead(page,true);
  expect(arrived).toMatchObject({room:trail,feet:28,...healthy,abilities:[],face:true,hiddenDef:true,secret:true,lamb:0,
    preview:null,coins:old.coins,shards:old.heartShards,neverPasture:true});
  expect(arrived.collected.filter(k=>k===secret)).toEqual([secret]);
  expect(Object.values(arrived.passage)).toEqual([1]);
  const after=await exactTrailMap(page,j,true);
  await info.attach('132-exact-trail-map-render',{body:JSON.stringify({hidden,after}),contentType:'application/json'});
  await j.capture(info,'132-map-reveals-the-real-trail-after-legs-find-it');
  await closeExactTrailMap(page,j);await j.capture(info,'132-grounded-entrance-with-secret-room-now-visited');
  await returnPier(j);
  expect(await trailRead(page,true)).toMatchObject({room:pier,feet:11,...healthy,secret:true,lamb:0,preview:null,neverPasture:true});
  expect((await trailStored(page)).collected.filter((k:string)=>k===secret)).toEqual([secret]);
});

test('132 Trail • active Light and Sense do not disclose the entrance or mint the receipt while outside',async({page},info)=>{
  const j=await trailBoot(page,{abilities:['light'],amulets:['sense'],equipped:['sense'],lightMax:6});
  await toPierCover(j);
  await j.walk(33.75,.22);
  const outside=await holdAtCover(page,j);
  expect(outside).toMatchObject({room:pier,feet:11,...healthy,lighting:true,sense:true,preview:null,senseGlints:0,
    passage:{},secret:false,lamb:0,coins:41,cover:1});
  expect(outside.visits).not.toContain(trail);
  await exactTrailMap(page,j,false);
  await j.capture(info,'132-no-faint-door-or-chart-mark-even-with-Sense-and-charog');
  await closeExactTrailMap(page,j);
  expect((await trailStored(page)).collected).not.toContain(secret);
});

test('132 Trail • real native sheep and lamb are distinct; contact flags only this lamb once and walks back',async({page},info)=>{
  const j=await trailBoot(page,{flags:{'lamb:pasture':1,'q:asht_water':1}});
  const old=await trailStored(page);
  await toPierCover(j);await enterTrail(j);await trailWalkToFlock(j);
  const bank=await trailRead(page,true);
  expect(bank).toMatchObject({room:trail,feet:43,...healthy,secret:true,lamb:0,coins:old.coins,
    progress:{'lamb:pasture':1},neverPasture:true});
  expect(bank.headcount.length).toBe(2);
  expect(bank.headcount.every(o=>o.f===43&&!o.enemy&&o.damage===0)).toBe(true);
  expect(bank.young).toHaveLength(1);
  expect(bank.young[0]).toMatchObject({f:43});
  await j.capture(info,'132-lamb-discrete-and-two-real-nonhostile-sheep-below-the-ridge');
  await j.walk(116.5,.22);await j.drive([],85);
  const found=await trailRead(page);
  expect(found).toMatchObject({room:trail,feet:43,...healthy,lamb:1,young:[],coins:old.coins,shards:old.heartShards,
    progress:{'lamb:pasture':1,[lamb]:1},flags:{'q:asht_water':1,'fixture:unrelated':9},neverPasture:true});
  expect((await trailStored(page)).flags[lamb]).toBe(1);
  await j.walk(113.6,.28);await j.drive([L],56);
  const west=await trailRead(page,true);
  expect(west).toMatchObject({room:trail,seal:false,preview:null,neverPasture:true,...healthy});
  await trailFlockToExit(j);await returnPier(j);await j.capture(info,'132-return-into-dry-Pier-after-an-actual-lamb-rescue');
  await j.boot();await toPierCover(j);await enterTrail(j);await trailWalkToFlock(j);await j.walk(116.5,.23);
  expect(await trailRead(page)).toMatchObject({lamb:1,young:[],progress:{'lamb:pasture':1,[lamb]:1},
    coins:old.coins,shards:old.heartShards,flags:{'q:asht_water':1}});
  expect((await trailStored(page)).collected.filter((k:string)=>k===secret)).toEqual([secret]);
});

test('132 Trail • archived lamb and receipt do not discover the open western neighbor or add another reward',async({page})=>{
  const j=await trailBoot(page,{coins:109,heartShards:2,collected:['historic:other-slot-item','coins:l_pier:deck',secret],
    flags:{[lamb]:1,'lamb:pasture':1}});
  const old=await trailStored(page);
  await toPierCover(j);await enterTrail(j);await trailWalkToFlock(j);
  expect(await trailRead(page,true)).toMatchObject({room:trail,feet:43,...healthy,headcount:[expect.any(Object),expect.any(Object)],
    young:[],secret:true,lamb:1,coins:109,shards:2,collected:old.collected,seal:false,neverPasture:true});
  await trailFlockToExit(j);await returnPier(j);
  expect((await trailStored(page)).collected.filter((k:string)=>k===secret)).toEqual([secret]);
});

test('132 Trail • previous dry Pier-to-Grotto path remains real and does not disclose Asht',async({page},info)=>{
  const j=await trailBoot(page);
  await toPierCover(j);
  await downTowardOldGrotto(page,j);
  const s=await trailRead(page,true);
  expect(s).toMatchObject({room:'l_ruinsub',hp:5,air:600,deaths:0,abilities:[],secret:false,lamb:0,passage:{}});
  expect(s.visits).not.toContain(trail);
  await j.capture(info,'132-old-dry-Pier-Grotto-mouth-unchanged');
});

test('132 Trail • trusted one-thumb walks through both hidden faces without active abilities',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await trailBoot(page,{},'tg');await toPierCover(j);
    const recent=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await recent(),touch=new FannTouch(page,await ctx.newCDPSession(page));
    for(const [sign,room] of [[-1,trail],[1,pier]] as const){
      await touch.stick(sign*45,0);await touch.mask(sign<0?BIT.left:BIT.right);
      for(let i=0;i<26;i++){
        const s=await trailRead(page);
        if(s.room===room&&(room!==trail||s.secret))break;
        await j.drive([],7);
      }
      await touch.release(false,n=>j.drive([],n));await j.drive([],20);
      expect(await trailRead(page)).toMatchObject({room,...healthy,abilities:[],secret:true,lamb:0});
    }
    const after=await recent();
    expect(after).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:1});
    expect(after.trusted.pointerdown??0).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+2);
    await j.capture(info,'132-actual-trusted-one-thumb-hides-and-rejoins-the-Pier');
  }finally{await ctx.close();}
});

type ClassicWindow=Window&{__game:Game;__loop:Loop};
async function openOldSlot(page:Page){
  await page.addInitScript(()=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set:(v:Loop)=>{loop=v;v.stop();}});
    localStorage.setItem('pamir_shadow_last','0');
    localStorage.setItem('pamir_shadow_settings',JSON.stringify({lang:'ru',music:0,sfx:0,keysAsked:true}));
    localStorage.setItem('pamir_shadow_slot_0',JSON.stringify({
      version:3,room:'a_trail',saveId:'a_trail',coins:11,flags:{},abilities:[],difficulty:'normal',visited:['a_trail'],
    }));
    localStorage.setItem('expedition4:pamir_shadow_slot_0',JSON.stringify({
      version:3,room:'l_pier',saveId:'l_pier',coins:91,flags:{'lamb:trail':1},abilities:[],difficulty:'normal',visited:['l_pier'],
      collected:['secret:a_trail:23,9'],
    }));
  });
  await page.goto('/?world=classic&hd=1');await page.waitForFunction(()=>!!(window as unknown as ClassicWindow).__loop);
  const advance=(n:number)=>page.evaluate(n=>{const g=(window as unknown as ClassicWindow).__game;while(n-->0)g.update();},n);
  await advance(16);
  await page.keyboard.down('Enter');await advance(1);await page.keyboard.up('Enter');await advance(10);
  if(await page.evaluate(()=>((window as unknown as ClassicWindow).__game.scene as Title).page==='news')){
    await page.keyboard.down('Escape');await advance(1);await page.keyboard.up('Escape');await advance(5);
  }
  await page.keyboard.down('Enter');await advance(1);await page.keyboard.up('Enter');await advance(15);
  await page.waitForFunction(()=>{const g=(window as unknown as ClassicWindow).__game;if(!(g.scene as Play).def)g.update();return !!(g.scene as Play).def;});
  await advance(18);
  return page.evaluate(()=>{
    const p=(window as unknown as ClassicWindow).__game.scene as Play;
    return {room:p.def.id,width:p.def.w,hidden:p.def.secret,coins:p.save.coins,flag:p.save.flags['lamb:trail']??0,seen:p.save.collected};
  });
}
test('132 Trail • the normal Classic Continue keeps its historical one-cell room and isolated slot',async({page})=>{
  expect(await openOldSlot(page)).toMatchObject({room:trail,width:1,hidden:true,coins:11,flag:0,seen:[]});
  expect(await trailStored(page)).toMatchObject({coins:91,flags:{[lamb]:1},collected:[secret]});
});
