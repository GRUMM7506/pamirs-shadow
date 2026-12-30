import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Loop} from '../src/engine/loop';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {GLYPH_H,glyphDef,textWidth,wrapText} from '../src/gfx/font';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';

test.use({serviceWorkers:'block',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
test.setTimeout(240_000);
const room='p_shelter',slot='expedition4:pamir_shadow_slot_0',settings='expedition4:pamir_shadow_settings';
const NOTE='Хати сурх ёди шабест, ки барф моро ин ҷо банд кард. Роҳро бо навбат тоза кардем. Дастпӯшакҳоро барои навбати дигар гузоштем.';
const sentinel=JSON.stringify({version:3,room:'c_roof',saveId:'c_roof',coins:817,collected:['older-item'],flags:{'qa:repair':1}});
type W=FannWindow&{__loop:Loop;__repairWrites:number};

const read=(page:Page)=>page.evaluate(({noteX,noteY,slot})=>{
 const w=window as unknown as W,g=w.__game,p=g.scene as Play,q=p.player,s=p.save;
 const n=p.ents.find(e=>'text'in e&&'show'in e&&Math.floor(e.x/16)===noteX&&Math.floor(e.y/16)===noteY) as unknown as
   {text:string;lines:string[];show:number}|undefined;
 const art=p.ents.filter(e=>e.x===20*16&&e.y===37*16&&e.w===160&&e.h===48)
  .map(e=>({hittable:e.hittable,damage:e.touchDamage,enemy:e.enemy}));
 return {room:p.def.id,slot:p.slot,preview:p.disposablePreview,x:q.cx/16,f:q.bottom/16,
   shape:p.def.footprint,roofShell:p.def.rows[17]==='#'.repeat(90)&&p.map.get(14,16)===1,
   ground:q.onGround,clip:p.map.solidRect(q.x,q.y,q.body.w,q.body.h),wet:q.inWater,
   hp:p.hp,deaths:s.deaths,air:q.air,device:g.input.device,quality:g.settings.quality,lang:g.settings.lang,
   note:n?{text:n.text,lines:n.lines,show:n.show}:null,art,
   bodyInCamera:q.x>=p.cam.x-1&&q.y>=p.cam.y-1&&q.x+q.body.w<=p.cam.x+p.cam.viewW+1&&q.bottom<=p.cam.y+p.cam.viewH+1,
   inventory:{coins:s.coins,collected:s.collected,flags:s.flags,bosses:s.bosses,abilities:s.abilities,amulets:s.amulets,equipped:s.equipped,
    visited:s.visited,room:s.room,saveId:s.saveId},raw:localStorage.getItem(slot),writes:w.__repairWrites,
   cut:(p.def.rows[38]?.slice(20,30)==='..........'&&p.def.rows[39]?.slice(20,30)==='..........'),
   floor:p.def.rows[40]?.slice(20,30)==='##########',modal:!!p.modal};
},{noteX:22,noteY:39,slot});
async function pose(page:Page,f:number){
 const s=await read(page);
 expect(s,JSON.stringify(s)).toMatchObject({room,slot:-1,preview:true,f,ground:true,clip:false,wet:false,hp:5,deaths:0,air:600,
   quality:1,lang:'tg',shape:['000','100','110'],roofShell:true,cut:true,floor:true,modal:false,raw:sentinel,writes:0,inventory:{abilities:[],coins:0}});
 expect(s.art).toEqual([{hittable:false,damage:0,enemy:false}]);return s;
}
const tick=(page:Page,n:number)=>page.evaluate(n=>{
 const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();
},n);
async function shot(page:Page,info:TestInfo,name:string){
 await page.evaluate(()=>{const g=(window as unknown as W).__game;g.render(1);g.render(1);});
 await page.screenshot({path:info.outputPath(name+'.png')});
}

// The real Sign must render the literal Tajik bitmap, not just retain a text
// property in a source entity. Verify all four cached foreground glyph lines
// on-screen. Independently observe the two mitten primitives and red board mark
// on the very same actual world render (no substituted or prebuilt picture).
function linePixels(line:string){
 const pixels:[number,number][]=[];let x=0;
 for(const ch of line){
  if(ch===' '){x+=3;continue;}
  const g=glyphDef(ch);if(!g)throw Error('Missing shelter glyph '+ch);
  g.rows.forEach((r,y)=>[...r].forEach((dot,dx)=>{if(dot==='#')pixels.push([x+dx,y+g.top]);}));
  x+=g.w+1;
 }
 return {w:textWidth(line),pixels};
}
async function actualPaint(page:Page,visible:boolean){
 const lines=wrapText(NOTE,170),expected=lines.map(linePixels);
 expect(lines).toHaveLength(4);expect(lines.every(l=>textWidth(l)<=170)).toBe(true);
 const witness=await page.evaluate(({expected,height,visible})=>{
  const g=(window as unknown as W).__game,c=g.ctx,oldDraw=c.drawImage,oldFill=c.fillRect;
  const glyphs:{img:HTMLCanvasElement;alpha:number;inside:boolean}[]=[];
  const props={left:false,right:false,mark:false};
  const inside=(x:number,y:number,w:number,h:number)=>{
   const m=c.getTransform();
   const corners=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([u,v])=>({x:m.a*u!+m.c*v!+m.e,y:m.b*u!+m.d*v!+m.f}));
   return corners.every(z=>z.x>=-.1&&z.y>=-.1&&z.x<=c.canvas.width+.1&&z.y<=c.canvas.height+.1);
  };
  c.drawImage=new Proxy(oldDraw,{apply(fn,that,args){
   const [im,x,y]=args as [HTMLCanvasElement,number,number];
   if(args.length===3&&im instanceof HTMLCanvasElement&&im.height===height+4&&c.globalAlpha>0)
    glyphs.push({img:im,alpha:c.globalAlpha,inside:inside(x,y,im.width,im.height)});
   return Reflect.apply(fn,that,args);
  }});
  c.fillRect=new Proxy(oldFill,{apply(fn,that,args){
   const [x,y,w,h]=args as [number,number,number,number];
   if(visible&&c.globalAlpha>0&&inside(x,y,w,h)){
    if(w===7&&h===7&&c.fillStyle==='#bd937d')props.left=true;
    if(w===7&&h===7&&c.fillStyle==='#a68d81')props.right=true;
    if(w===2&&h===9&&c.fillStyle==='#b87972')props.mark=true;
   }
   return Reflect.apply(fn,that,args);
  }});
  try{g.render(1);}finally{c.drawImage=oldDraw;c.fillRect=oldFill;}
  const match=expected.map(line=>{
   const pw=line.w+4,ph=height+4,dots=new Set(line.pixels.map(([x,y])=>(x+2)+','+(y+2)));
   return glyphs.some(({img,alpha,inside})=>{
    if(!inside||alpha<.05||img.width!==pw||img.height!==ph)return false;
    const ctx=img.getContext('2d');if(!ctx)return false;
    const a=ctx.getImageData(0,0,pw,ph).data;
    for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){
     const k=(y*pw+x)*4,ink=a[k]===244&&a[k+1]===236&&a[k+2]===216&&a[k+3]===255;
     if(ink!==dots.has(x+','+y))return false;
    }
    return true;
   });
  });
  return {match,props};
 },{expected,height:GLYPH_H,visible});
 expect(witness.match).toEqual(lines.map(()=>visible));
 if(visible)expect(witness.props).toEqual({left:true,right:true,mark:true});
}

test('Stone shelter repair • rotated trusted Low Tajik touch, no-kit real descent and climb, disposable preview protects ordinary slot',async({page},info)=>{
 await auditTouches(page);
 await page.addInitScript(({slot,settings,sentinel})=>{
  const w=window as unknown as W;
  let loop:Loop;
  Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
  localStorage.setItem(slot,sentinel);
  localStorage.setItem(settings,JSON.stringify({lang:'tg',quality:1,music:0,sfx:0,shake:false,flashes:false,keysAsked:true}));
  w.__repairWrites=0;const original=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key:string,value:string){if(key===slot)w.__repairWrites++;return original.call(this,key,value);};
 },{slot,settings,sentinel});
 // No tx/ty, no ability query, no synthetic repositioning. The real authored
 // start is the shelter's original dry upper platform (5.5/f28).
 await page.goto('/?world=expedition&hd=1&room=p_shelter');
 await page.waitForFunction(()=>!!(window as unknown as W).__loop);
 await tick(page,16);
 expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
 const initial=await pose(page,28);
 expect(initial.x).toBeCloseTo(5.5,2);
 const before=initial.inventory,t=new FannTouch(page,await page.context().newCDPSession(page));
 const release=async()=>{
  await t.releaseAtNextFrame();
  await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
 };
 const walk=async(to:number,tol=.24)=>{
  for(let i=0;i<55;i++){
   const s=await read(page),d=to-s.x;if(Math.abs(d)<=tol)return;
   await t.stick(d>0?43:-43,0);
   try{
    await t.mask(d>0?BIT.right:BIT.left);
    await tick(page,Math.max(d<0?7:1,Math.min(80,Math.floor((Math.abs(d)-tol)*6))));
   }finally{await release();}
   await tick(page,7);
  }
  throw Error('Actual touch walk '+to+' from '+JSON.stringify(await read(page)));
 };
 await walk(12.5);await pose(page,28);
 for(const [x,f] of [[20.9,31],[25.2,34],[28.5,37],[33,40]] as const){
  await walk(x,.45);await tick(page,14);await pose(page,f);
 }
 expect((await read(page)).note?.show??1).toBeLessThan(.05);await actualPaint(page,false);
 await shot(page,info,'stone-shelter-01-real-throat');
 await walk(22.5,.2);await tick(page,36);
 const note=await pose(page,40);
 expect(note.device).toBe('touch');expect(note.bodyInCamera).toBe(true);
 expect(note.note).toMatchObject({text:NOTE,lines:wrapText(NOTE,170)});
 expect(note.note?.show??0).toBeGreaterThan(.95);expect(note.inventory).toEqual(before);
 await actualPaint(page,true);await shot(page,info,'stone-shelter-02-rotated-Tajik-four-visible-lines');
 // The genuine dead end is dry, backed by old stone and requires no ability.
 await walk(20.5,.25);await pose(page,40);
 await walk(33,.3);await tick(page,30);
 const back=await pose(page,40);
 expect(back.note?.show??1).toBeLessThan(.05);expect(back.inventory).toEqual(before);
 await actualPaint(page,false);await shot(page,info,'stone-shelter-03-safe-reverse');
 // Identical old ascent: hold Jump first, then add the LEFT stick as a
 // separate trusted finger without releasing the held jump.
 for(const [x,f] of [[30.85,37],[27.75,34],[24.75,31],[20.75,28]] as const){
  await walk(x,.45);
  await t.button('jump',1);
  try{
   await t.mask(BIT.jump);await tick(page,6);
   await t.stick(-43,0,2);await t.mask(BIT.jump|BIT.left);await tick(page,16);
  }finally{await release();}
  await tick(page,33);await pose(page,f);
 }
 await walk(12.5);await tick(page,12);const returned=await pose(page,28);
 expect(returned.inventory).toEqual(before);expect(returned.device).toBe('touch');
 await shot(page,info,'stone-shelter-04-back-at-real-samovar');
 const a=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
 expect(a).toMatchObject({keyboard:0,synthetic:0,maxActive:2});
 expect(a.trusted.pointerdown).toBeGreaterThan(8);expect(a.trusted.pointermove).toBeGreaterThan(4);
});
