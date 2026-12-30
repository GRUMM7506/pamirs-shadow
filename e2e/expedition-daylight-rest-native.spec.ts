import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {Loop} from '../src/engine/loop';
import type {Lang} from '../src/game/settings';
import type {Action} from '../src/engine/input';
import {BIT} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {GLYPH_H,glyphDef,textWidth,wrapText} from '../src/gfx/font';
import {DAYLIGHT_REST as REST} from '../src/world/expedition-daylight';
import {day,dayDownToMarket,ascendOldDaylight,witness} from './fixtures/measure-native';
import {wellBoot,core,D,J,L,R} from './fixtures/well-native';
import {watchNetWrites,netRaw,netWrites} from './fixtures/high-net-native';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';

test.use({serviceWorkers:'block'});
test.setTimeout(240_000);
const slot='expedition4:pamir_shadow_slot_0';
const settings='expedition4:pamir_shadow_settings';
const NOTE={
 ru:'«Оставил тебе половину лепёшки. Будить не стал».',
 tg:'«Нисфи нонро бароят гузоштам. Бедорат накардам».',
 en:'"I left you half the bread. I didn\'t wake you."',
} as const;
type W=Window&{__game:Game;__loop:Loop};
type Stroke=(keys:readonly Action[],frames:number)=>Promise<void>;

// Pure observations of the real running Play, not an authored mock or a
// shortcut through walls. The note is the actual Sign mounted at [21,55].
const read=(page:Page)=>page.evaluate(({note,cut,T})=>{
 const g=(window as unknown as W).__game,p=g.scene as Play,q=p.player;
 const n=p.ents.find(e=>'text'in e&&'show'in e&&Math.floor(e.x/16)===note[0]&&Math.floor(e.y/16)===note[1]) as unknown as
   {text:string;lines:string[];show:number}|undefined;
 const gates=p.map.solids.filter(s=>!s.oneWay).map(s=>({x:s.x,y:s.y,w:s.w,h:s.h,active:s.active}));
 const crystal=p.ents.find(e=>'glow'in e&&'reflector'in e&&Math.floor(e.cx/16)===37&&Math.floor(e.cy/16)===56) as unknown as
   {dead:boolean;glow:number}|undefined;
 const r=p.save;
 return {room:p.def.id,slot:p.slot,x:q.cx/16,f:q.bottom/16,ground:q.onGround,hp:p.hp,deaths:r.deaths,air:q.air,
   wet:q.inWater,clip:p.map.solidRect(q.x,q.y,q.body.w,q.body.h),lang:g.settings.lang,quality:g.settings.quality,
   device:g.input.device,note:n?{text:n.text,lines:n.lines,show:n.show}:null,
   cutEmpty:cut.every(([l,t,r,b])=>{for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(p.map.get(x,y)!==T.EMPTY)return false;return true;}),
   blocked:{west:p.map.get(16,55)===T.SOLID,roof:p.map.get(21,51)===T.SOLID,floor:p.map.get(21,57)===T.SOLID},
   gates,crystal:crystal?{dead:crystal.dead,glow:crystal.glow}:null,
   stops:p.ents.filter(e=>'sitting'in e&&'saveId'in e).length,modal:!!p.modal,light:p.light,
   inventory:{coins:r.coins,collected:[...r.collected],abilities:[...r.abilities],amulets:[...r.amulets],
     frescoes:[...r.frescoes],flags:{...r.flags},bosses:[...r.bosses],visited:[...r.visited],room:r.room,saveId:r.saveId},
 };
},{note:REST.note,cut:REST.cuts,T});
async function pose(page:Page,f:number){
 const s=await read(page);
 expect(s,JSON.stringify(s)).toMatchObject({room:day,f,ground:true,hp:5,deaths:0,air:600,wet:false,clip:false,
   cutEmpty:true,blocked:{west:true,roof:true,floor:true},stops:0,modal:false});
 return s;
}
const ticks=(page:Page,count:number)=>page.evaluate(n=>{
 const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();
},count);
function keyboardStroke(page:Page):Stroke{
 let held:Action[]=[];
 const code:Partial<Record<Action,string>>={left:L,right:R,down:D,jump:J};
 return async(keys,frames)=>{
   for(const k of held)if(!keys.includes(k))await page.keyboard.up(code[k]!);
   for(const k of keys)if(!held.includes(k))await page.keyboard.down(code[k]!);
   held=[...keys];await ticks(page,frames);
 };
}
function touchStroke(page:Page,touch:FannTouch):Stroke{
 let held='';
 return async(keys,frames)=>{
   const key=[...keys].sort().join(',');
   if(key!==held){
     if(held)await touch.releaseAtNextFrame();
     await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
     const x=keys.includes('left')?-42:keys.includes('right')?42:0,y=keys.includes('down')?42:0;
     if(x||y)await touch.stick(x,y);
     if(keys.includes('jump'))await touch.button('jump',1);
     const expected=keys.reduce((m,k)=>m|BIT[k],0);
     if(expected)await touch.mask(expected);
     held=key;
   }
   await ticks(page,frames);
 };
}
async function walk(page:Page,stroke:Stroke,x:number){
 for(let i=0;i<46;i++){
   const s=await read(page),d=x-s.x;
   if(Math.abs(d)<.24)return;
   await stroke([d>0?'right':'left'],Math.max(1,Math.min(75,Math.floor((Math.abs(d)-.22)*6))));
   await stroke([],7);
 }
 throw new Error('No physical route to '+x+': '+JSON.stringify(await read(page)));
}

// Independent literal expected note bitmap, including Tajik letters/quotes.
// The cache source is observed on the exact live frame; a Sign.text alone
// would not prove the localized message gets painted or fits inside the HUD.
function lineBitmap(text:string){
 const pixels:[number,number][]=[];let x=0;
 for(const c of text){
   if(c===' '){x+=3;continue;}
   const g=glyphDef(c);if(!g)throw new Error('Missing real font glyph '+c);
   g.rows.forEach((r,y)=>[...r].forEach((dot,dx)=>{if(dot==='#')pixels.push([x+dx,y+g.top]);}));
   x+=g.w+1;
 }
 return {w:textWidth(text),pixels};
}
async function painted(page:Page,lang:Lang,visible:boolean){
 const lines=wrapText(NOTE[lang],170),expected=lines.map(lineBitmap);
 expect(lines.every(line=>textWidth(line)<=170)).toBe(true);
 const proof=await page.evaluate(({expected,height})=>{
   const g=(window as unknown as W).__game,p=g.scene as Play,c=g.ctx,back=p.layers.back,front=p.layers.front;
   const old=c.drawImage;
   const art=[
     // woven mat, and half of the bread: actual distinctive source pixels,
     // not an internally named asset or a screenshot file supplied by test.
     {x:18*16+4,y:57*16-6,color:[143,120,90,255]},
     {x:23*16+20,y:57*16-25,color:[196,155,97,255]},
   ];
   const paintedLines=new Array<boolean>(expected.length).fill(false),shown=[false,false];
   const matches=(data:Uint8ClampedArray,w:number,x:number,y:number,rgba:readonly number[])=>
     rgba.every((v,k)=>data[(y*w+x)*4+k]===v);
   const source=(img:HTMLCanvasElement,x:number,y:number)=>img.getContext('2d')!.getImageData(x,y,1,1).data;
   const furniture=art.map(a=>({color:[...source(back,a.x,a.y)],want:a.color,clear:source(front,a.x,a.y)[3]===0}));
   const texts:{img:HTMLCanvasElement;alpha:number;onscreen:boolean}[]=[];
   c.drawImage=new Proxy(old,{apply(fn,that,args){
     const [img,...n]=args as [HTMLCanvasElement,...number[]];
     if(img===back&&args.length===9&&c.globalAlpha>0){
       const [sx,sy,sw,sh]=n;
       art.forEach((a,i)=>{if(a.x>=sx!&&a.x<sx!+sw!&&a.y>=sy!&&a.y<sy!+sh!)shown[i]=true;});
     }
     if(args.length===3&&img instanceof HTMLCanvasElement&&img.height===height+4&&c.globalAlpha>0){
       const tr=c.getTransform(),x=n[0]!,y=n[1]!;
       texts.push({img,alpha:c.globalAlpha,onscreen:tr.e+x*tr.a>=0&&tr.f+y*tr.d>=0&&
         tr.e+(x+img.width)*tr.a<=c.canvas.width+.1&&tr.f+(y+img.height)*tr.d<=c.canvas.height+.1});
     }
     return Reflect.apply(fn,that,args);
   }});
   try{g.render(1);}finally{c.drawImage=old;}
   expected.forEach((line,i)=>{
     const pw=line.w+4,ph=height+4,dots=new Set(line.pixels.map(([x,y])=>(x+2)+','+(y+2)));
     paintedLines[i]=texts.some(({img,alpha,onscreen})=>{
       if(!onscreen||alpha<.05||img.width!==pw||img.height!==ph)return false;
       const sc=img.getContext('2d');if(!sc)return false;
       const data=sc.getImageData(0,0,pw,ph).data;
       // Compare complete foreground glyph shape, not just its width, filename
       // or a successful call. Default dark bitmap shadow remains separate.
       for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){
         if(matches(data,pw,x,y,[244,236,216,255])!==dots.has(x+','+y))return false;
       }
       return true;
     });
   });
   return {paintedLines,shown,furniture};
 },{expected,height:GLYPH_H});
 expect(proof.paintedLines).toEqual(lines.map(()=>visible));
 if(visible){
   expect((await read(page)).note).toMatchObject({text:NOTE[lang],lines});
   expect(proof.shown).toEqual([true,true]);
   for(const p of proof.furniture){expect(p.color).toEqual(p.want);expect(p.clear).toBe(true);}
 }
}

/** All branch movement comes from old service deck f54. Only walk and the
 * standard Down+Jump / ordinary Jump are used. No Light, Dash, Wall or Double. */
async function restFromOldDeck(page:Page,stroke:Stroke,info:TestInfo,lang:Lang){
 await pose(page,54);
 await stroke(['down','jump'],1);await stroke([],30);const outside=await pose(page,57);
 expect(outside.note?.show??1).toBeLessThan(.05);
 expect(outside.crystal).toEqual({dead:false,glow:0});
 const before=outside.inventory,raw=await netRaw(page),writes=await netWrites(page),gates=outside.gates;
 await painted(page,lang,false);
 await info.attach('old-service-corridor-before-entry',{body:await page.screenshot(),contentType:'image/png'});
 await walk(page,stroke,21.5);await stroke([],26);
 const at=await pose(page,57);
 expect(Math.abs(at.x-21.5)).toBeLessThan(.35);
 expect(at.note?.show??0).toBeGreaterThan(.9);
 await painted(page,lang,true);
 await info.attach('actual-rest-localized-'+lang,{body:await page.screenshot(),contentType:'image/png'});
 expect(at.inventory).toEqual(before);expect(at.gates).toEqual(gates);expect(at.light).toBe(outside.light);
 // The non-branching cul-de-sac ends in original stone; going farther
 // left or trying to jump toward the sealed roof cannot bypass another door.
 await walk(page,stroke,18.5);await stroke(['left'],48);await stroke([],4);
 let s=await pose(page,57);expect(s.x).toBeGreaterThan(17);expect(s.x).toBeLessThan(17.7);
 await stroke(['jump'],25);await stroke([],38);s=await pose(page,57);
 expect(s.inventory).toEqual(before);expect(s.gates).toEqual(gates);
 await walk(page,stroke,37.5);await stroke([],26);s=await pose(page,57);
 expect(s.note?.show??1).toBeLessThan(.05);
 expect(s.crystal).toEqual(outside.crystal);
 await painted(page,lang,false);
 await stroke(['jump'],24);await stroke([],35);s=await pose(page,54);
 expect(s.inventory).toEqual(before);expect(s.gates).toEqual(gates);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
}

test('Daylight quiet rest • legal RU Continue, original dry shaft, real note and return through old service and upper shafts without reward or save mutation',async({page},info)=>{
 await watchNetWrites(page);
 const j=await wellBoot(page,{room:day,saveId:day,abilities:[...core],flags:{...witness},
   collected:['coins:r_stair:under-eave'],coins:83},'ru',false,{quality:1});
 await j.boot();await pose(page,11);
 expect(await read(page)).toMatchObject({lang:'ru',quality:1});
 await dayDownToMarket(j);await pose(page,45);
 await j.walk(37.5,.2);
 const before=await read(page),stored=await netRaw(page),writes=await netWrites(page);
 const stroke=keyboardStroke(page);
 for(const f of [48,51,54]){
   await stroke(['down','jump'],1);await stroke([],31);await pose(page,f);
 }
 await restFromOldDeck(page,stroke,info,'ru');
 for(const f of [51,48,45]){
   await stroke(['jump'],24);await stroke([],35);await pose(page,f);
 }
 expect((await read(page)).inventory).toEqual(before.inventory);
 expect((await read(page)).gates).toEqual(before.gates);
 await ascendOldDaylight(j);await pose(page,11);
 expect((await read(page)).inventory).toEqual(before.inventory);
 expect(await netRaw(page)).toBe(stored);expect(await netWrites(page)).toBe(writes);
});

for(const fixture of [
 {lang:'en' as const,viewport:{width:960,height:540},touch:false},
 {lang:'tg' as const,viewport:{width:390,height:844},touch:true},
]){
 test('Daylight quiet rest • '+fixture.lang+' Low '+(fixture.touch?'rotated trusted touch':'keyboard')+' without any skills, disposable preview writes nothing',async({browser,baseURL},info)=>{
   const context=await browser.newContext({baseURL,viewport:fixture.viewport,hasTouch:fixture.touch,isMobile:fixture.touch,
     deviceScaleFactor:1,serviceWorkers:'block'});
   try{
     const page=await context.newPage();await auditTouches(page);await watchNetWrites(page);
     const sentinel=JSON.stringify({version:3,room:day,saveId:day,coins:913,flags:{'qa:sentinel':1},collected:['older-item']});
     await page.addInitScript(({slot,settings,sentinel,lang})=>{
       let loop:Loop;
       Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(next:Loop){loop=next;next.stop();}});
       if(!localStorage.getItem(slot))localStorage.setItem(slot,sentinel);
       localStorage.setItem(settings,JSON.stringify({lang,quality:1,music:0,sfx:0,shake:false,flashes:false}));
     },{slot,settings,sentinel,lang:fixture.lang});
     // At the unchanged f54 service landing, not directly in the carved
     // alcove. Explicit negative no-kit fixture; no fake story progression.
     await page.goto('/?world=expedition&hd=1&room=r_sogd_daylight&tx=37&ty=53');
     await page.waitForFunction(()=>!!(window as unknown as W).__loop);
     await ticks(page,12);
     const start=await pose(page,54);
     expect(start).toMatchObject({slot:-1,lang:fixture.lang,quality:1,inventory:{abilities:[],coins:0}});
     expect(await netRaw(page)).toBe(sentinel);
     const initialWrites=await netWrites(page);
     const touch=fixture.touch?new FannTouch(page,await context.newCDPSession(page)):null;
     await restFromOldDeck(page,touch?touchStroke(page,touch):keyboardStroke(page),info,fixture.lang);
     expect(await netRaw(page)).toBe(sentinel);expect(await netWrites(page)).toBe(initialWrites);
     if(touch){
       expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
       expect((await read(page)).device).toBe('touch');
       const counters=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
       expect(counters).toMatchObject({keyboard:0,synthetic:0,maxActive:2});
       expect(counters.trusted.pointerdown).toBeGreaterThan(2);
     }
   }finally{await context.close();}
 });
}
