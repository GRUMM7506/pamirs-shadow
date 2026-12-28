import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {Loop} from '../src/engine/loop';
import type {Action} from '../src/engine/input';
import {BIT} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {HALL_MASONS_PURSE,HALL_SHRINE_MOUTH,MASONS_LID} from '../src/world/expedition-hall';
import {frescoBoot,hall,hallCache,hallPurse} from './fixtures/fresco-native';
import {D,J,L,R,type WellNative} from './fixtures/well-native';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';

test.use({serviceWorkers:'block'});
test.setTimeout(360_000);
type W=Window&{__game:Game;__loop:Loop;__writes:number};
type Stroke=(keys:readonly Action[],frames:number)=>Promise<void>;
const slot='expedition4:pamir_shadow_slot_0';
const historical='coins:r_stair:under-eave';
const imported=[historical,hallCache,hallPurse];
const canonical=[151,152,153].map(x=>'wall:r_hall1:'+x+',23');
const malformed='wall:r_hall1:151,23,junk';

/** Read true Play state; no wall removal, receipt setting, body placement, or coin calls. */
const probe=(page:Page)=>page.evaluate(({lid,purse,breakTile,fake})=>{
 const p=(window as unknown as W).__game.scene as Play,q=p.player;
 const bag=p.ents.find(e=>'key'in e&&e.key===purse&&!e.dead);
 const sign=p.ents.find(e=>'text'in e&&typeof e.text==='string'&&e.text.includes('отпечатка ладоней')) as unknown as {show:number;cx:number;cy:number;text:string}|undefined;
 const a=p.attack,box=a?p.attackBox(a):null;
 return {room:p.def.id,slot:p.slot,x:q.cx/16,f:q.bottom/16,ground:q.onGround,vy:q.body.vy,hp:p.hp,deaths:p.save.deaths,
   bodyClear:!p.map.solidRect(q.x,q.y,q.body.w,q.body.h),coins:p.save.coins,keys:[...p.save.collected],
   abilities:[...p.save.abilities],alpha:p.fakeAlpha,inside:p.map.touches(q.x,q.y,q.body.w,q.body.h,fake),
   bag:!!bag,sign:sign?.show??0,
   note:sign?{x:sign.cx/16,y:sign.cy/16,dx:Math.abs(sign.cx-q.cx),dy:Math.abs(sign.cy-q.cy),text:sign.text}:null,
   wall:[lid.left,lid.left+1,lid.right].map(x=>p.map.get(x,lid.y)),
   facing:q.facing,charge:p.chargeT,
   attack:a?{dir:a.dir,kind:a.kind,t:a.t,intersects:!!box&&p.map.touches(box.x,box.y,box.w,box.h,breakTile)}:null,
   crawler:p.ents.filter(e=>e.enemy&&'mobLook'in e&&e.mobLook==='crawler'&&!e.dead).map(e=>{
     const m=e as unknown as {cx:number;cy:number;hp:number;facing:number};
     return {x:m.cx/16,y:m.cy/16,hp:m.hp,facing:m.facing};
   }),
   guard:p.ents.filter(e=>e.enemy&&'mobLook'in e&&e.mobLook==='guardian'&&!e.dead).map(e=>{
     const g=e as unknown as {cx:number;windup:number;state:number;facing:number};
     return {x:g.cx/16,tell:g.windup,state:g.state,facing:g.facing};
   })};
},{lid:MASONS_LID,purse:HALL_MASONS_PURSE,breakTile:T.BREAK,fake:T.FAKE});
const closed=[T.BREAK,T.BREAK,T.BREAK],opened=[T.EMPTY,T.EMPTY,T.EMPTY];
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),slot);
const secure=(s:Awaited<ReturnType<typeof probe>>)=>expect(s,JSON.stringify(s)).toMatchObject({room:hall,hp:5,deaths:0,bodyClear:true});
async function feet(page:Page,f:number){
 const s=await probe(page);secure(s);expect(s).toMatchObject({ground:true,f});return s;
}
const ticks=(page:Page,frames:number)=>page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();},frames);

/** Continuous actual keyboard or CDP input across fixed ticks; never feed internal masks. */
function keyboardStroke(page:Page):Stroke{
 let held:Action[]=[];
 const code:Partial<Record<Action,string>>={left:L,right:R,down:D,up:'ArrowUp',jump:J,attack:'KeyX',dash:'KeyC'};
 return async(keys,frames)=>{
   for(const a of held)if(!keys.includes(a))await page.keyboard.up(code[a]!);
   for(const a of keys)if(!held.includes(a))await page.keyboard.down(code[a]!);
   held=[...keys];await ticks(page,frames);
 };
}
function thumbStroke(page:Page,touch:FannTouch):Stroke{
 let held='';
 return async(keys,frames)=>{
   const key=[...keys].sort().join(',');
   if(key!==held){
     if(held)await touch.releaseAtNextFrame();
     await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
     const x=keys.includes('left')?-42:keys.includes('right')?42:0,y=keys.includes('down')?42:keys.includes('up')?-42:0;
     if(x||y)await touch.stick(x,y);
     if(keys.includes('jump'))await touch.button('jump',1);
     if(keys.includes('attack'))await touch.button('attack',3);
     const bits=keys.reduce((m,k)=>m|BIT[k],0);
     if(bits)await touch.mask(bits);
     held=key;
   }
   await ticks(page,frames);
 };
}
async function aim(page:Page,stroke:Stroke,tx:number,limit:number,jump=false){
 await stroke([],2);
 // Same calibrated genuine Player/Input path as geometry proof; browser owns
 // actual combat, collisions, animation, persistence and continuous input.
 for(let i=0;i<limit;i++){
   const q=await probe(page),keys:Action[]=[];
   if(Math.abs(q.x-tx)>.18)keys.push(q.x<tx?'right':'left');
   if(jump&&i<20)keys.push('jump');
   await stroke(keys,1);
 }
 await stroke([],6);
}

/** Public Hall top route, copied from the old Hall journey's native control
 * checkpoints; start at real imported Hall landing, no place() or dev TP. */
async function eastFromOldLanding(j:WellNative,page:Page){
 await j.stand(hall,11);
 await j.walk(22.5,.4);await j.stand(hall,11);
 await j.walk(29.2,.23);
 // Continue enters on a different patrol phase than the old Yard route.
 // Don't blindly dash off this takeoff into a live crawler. Land on the
 // left safe edge first; the real old f9 platform and enemy are unchanged.
 await j.hop(R,12,19,29);
 let s=await feet(page,9);expect(s.x).toBeGreaterThan(31);expect(s.x).toBeLessThan(32.7);
 expect(s.crawler).toHaveLength(1);expect(s.crawler[0]!.hp).toBe(3);
 await j.walk(32.15,.14);await j.drive([R],1);await j.drive([],6);
 s=await feet(page,9);expect(s.facing).toBe(1);
 // Normal sword mechanics: hold through the first ordinary swing until
 // the actual charge is ready. Release only when the observed patrol
 // approaches within the native heavy blade's reach. Stay off its body.
 await page.keyboard.down('KeyX');
 try{
   for(let i=0;i<150;i++){
     s=await feet(page,9);const e=s.crawler[0];
     if(e&&s.charge>=30&&e.x-s.x>=1.5&&e.x-s.x<=2.65)break;
     await j.drive([],3);
   }
   s=await feet(page,9);const e=s.crawler[0];
   expect(e).toBeDefined();expect(s.charge).toBeGreaterThanOrEqual(30);
   expect(e!.x-s.x).toBeGreaterThanOrEqual(1.5);expect(e!.x-s.x).toBeLessThanOrEqual(2.65);
 }finally{await page.keyboard.up('KeyX');}
 await j.drive([],6);
 s=await probe(page);secure(s);expect(s.attack).toMatchObject({kind:'heavy',dir:'side'});
 await j.drive([],30);s=await feet(page,9);expect(s.crawler).toEqual([]);
 await j.walk(74.9,.3);await j.stand(hall,11);
 await j.walk(76.2,.2);await j.hop(R,10,22,24);await j.stand(hall,9);
 for(let i=0;i<140&&!(await probe(page)).guard[0]?.tell;i++)await j.drive([],5);
 const guard=(await probe(page)).guard[0];expect(guard?.state).toBe(1);expect(guard?.tell).toBeGreaterThan(0);
 const x=(await probe(page)).x;
 for(let i=0;i<165;i++){
   const e=(await probe(page)).guard[0];if(e?.state===2&&e.x-x<4.8)break;
   await j.drive([],1);
 }
 expect((await probe(page)).guard[0]).toMatchObject({state:2,facing:-1});
 await j.hop(R,7,30,20);await j.walk(108.5,.31);secure(await probe(page));
 await j.walk(121.9,.36);await j.stand(hall,12);
 await j.hop(R,10,22,24);await j.stand(hall,10);
 // Existing fire shaft on the upper public walkway; some 1-tile adjacent
 // platforms drop through together under the existing dropT. Stop on f20.
 await j.walk(139.2,.22);
 for(let i=0;i<5&&(await probe(page)).f<20;i++){
   await j.drive([D,J],1);await j.drive([],28);
   const s=await probe(page);secure(s);expect(s.ground).toBe(true);expect(s.f).toBeLessThanOrEqual(20);
 }
 await feet(page,20);
}
async function fromStairToCap(page:Page,stroke:Stroke){
 await feet(page,20);
 await stroke(['down','jump'],1);await stroke([],28);await feet(page,23);
 await aim(page,stroke,152.15,120);
 const s=await feet(page,23);expect(s.x).toBeGreaterThan(151.5);
 return s;
}

/** On the accepted successor these ordinary platforms must still exist but
 * their visual surface must be fully occluded while the cap is shut. Observe
 * real baked pixels and actual fake-layer draw on Play's main canvas. */
async function paintWitness(page:Page){
 return page.evaluate(()=>{
   const g=(window as unknown as W).__game,p=g.scene as Play;
   const cells=[[151,25],[152,25],[153,25],[149,28],[150,28],[151,28],[152,28],[153,28]] as const;
   const veil=p.layers.fake!,front=p.layers.front;
   const opaque=(cv:HTMLCanvasElement,x:number,y:number)=>{
     const d=cv.getContext('2d')!.getImageData(x*16,y*16,16,16).data;
     let n=0;for(let i=3;i<d.length;i+=4)if(d[i]===255)n++;
     return n;
   };
   const old=g.ctx.drawImage,oldFill=g.ctx.fillRect,alpha:number[]=[];
   const rims:{row:number;floor:DOMPoint;air:DOMPoint}[]=[];
   const exposedEdges=cells.filter(([x,y])=>{
     for(let i=0;i<p.layers.edges.length;i+=3){
       const left=p.layers.edges[i]!,top=p.layers.edges[i+1]!,width=p.layers.edges[i+2]!;
       if(top===y*16&&left<(x+1)*16&&left+width>x*16)return true;
     }return false;
   });
   g.ctx.drawImage=new Proxy(old,{apply(fn,that,args){if(args[0]===veil)alpha.push(g.ctx.globalAlpha);return Reflect.apply(fn,that,args);}});
   // The revealed rim is not a fake-canvas or helper-only assertion:
   // record its physical draw in the running world, then sample the
   // actual rendered frame after the normal darkness/post pass.
   g.ctx.fillRect=new Proxy(oldFill,{apply(fn,that,args){
     const [x,y,w,h]=args as [number,number,number,number];
     if(g.ctx.fillStyle==='#c29c70'&&w===16&&h===2&&g.ctx.globalAlpha>.1){
       const tr=g.ctx.getTransform();
       rims.push({row:y,floor:tr.transformPoint({x:x+8,y:y+1}),air:tr.transformPoint({x:x+8,y:y-3})});
     }
     return Reflect.apply(fn,that,args);
   }});
   try{g.render(1);}finally{g.ctx.drawImage=old;g.ctx.fillRect=oldFill;}
   const maxRow=Math.max(...rims.map(r=>r.row)),canvas=g.ctx.canvas;
   const inFrame=(pt:DOMPoint)=>pt.x>8&&pt.y>8&&pt.x<canvas.width-8&&pt.y<canvas.height-8;
   const lum=(pt:DOMPoint)=>{
     const d=g.ctx.getImageData(Math.floor(pt.x),Math.floor(pt.y),1,1).data;
     return .2126*d[0]!+.7152*d[1]!+.0722*d[2]!;
   };
   const floorContrast=rims.filter(r=>r.row===maxRow&&inFrame(r.floor)&&inFrame(r.air))
     .slice(0,12).map(r=>lum(r.floor)-lum(r.air));
   return {tiles:cells.map(([x,y])=>p.map.get(x,y)),veil:cells.map(([x,y])=>opaque(veil,x,y)),
      boards:cells.map(([x,y])=>opaque(front,x,y)),exposedEdges,alpha,rims:rims.length,floorContrast};
 });
}
async function inspectVeil(page:Page,info:TestInfo,hidden:boolean){
 const art=await paintWitness(page);
 expect(art.tiles).toEqual(Array(8).fill(T.ONEWAY));
 // Expected FAIL on 629c22d: the actual eight tread cells leaked through
 // the fake surface. The successor must restore visual-only opaque rock.
 expect(art.veil).toEqual(Array(8).fill(256));
 expect(art.boards.every(n=>n>0)).toBe(true);
 expect(art.exposedEdges).toEqual([]); // post-fake emissive draw must not leak treads
 expect(art.alpha.length).toBeGreaterThan(0);
 if(hidden){
   expect(art.alpha[0]).toBeCloseTo(1,2);expect(art.rims).toBe(0);
 }else{
   expect(art.alpha[0]).toBeLessThan(.35);
   expect(art.rims).toBeGreaterThan(0);
   expect(art.floorContrast.length).toBeGreaterThan(0);
   expect(Math.max(...art.floorContrast),'real f31 stone rim remains distinguishable from the interior in the final frame').toBeGreaterThan(15);
 }
 await info.attach(hidden?'actual-closed-masons-veil':'actual-entered-masons-treads',{body:await page.screenshot(),contentType:'image/png'});
}

async function openCap(page:Page,stroke:Stroke,info:TestInfo,coins:number){
 let s=await fromStairToCap(page,stroke);
 expect(s.wall).toEqual(closed);expect(s.coins).toBe(coins);expect(s.bag).toBe(true);
 await inspectVeil(page,info,true);
 await stroke(['down'],18);await feet(page,23);
 expect((await probe(page)).wall).toEqual(closed);
 // A real side attack whose actual active hitbox reaches the lid must fail.
 await stroke(['down','attack'],3);s=await probe(page);
 expect(s.attack).toMatchObject({dir:'side',intersects:true});
 expect(s.wall).toEqual(closed);
 await stroke([],30);
 await stroke(['up','attack'],4);expect((await probe(page)).attack?.dir).toBe('up');
 await stroke([],30);expect((await probe(page)).wall).toEqual(closed);
 // Actual jump, then fresh downward strike. Native combat invokes breakWall.
 await stroke(['jump'],1);await stroke(['down'],1);
 expect((await probe(page)).ground).toBe(false);
 await stroke(['down','attack'],1);
 s=await probe(page);
 expect(s.attack?.dir).toBe('down');expect(s.wall).toEqual(opened);
 expect(s.coins).toBe(coins);expect(s.keys.filter(k=>canonical.includes(k))).toHaveLength(1);
 await stroke([],32);await feet(page,25);
}
async function descendAndClaim(page:Page,stroke:Stroke,info:TestInfo,coins:number,already=false){
 await stroke(['down','jump'],1);await stroke([],26);await feet(page,28);
 await stroke(['down','jump'],1);await stroke([],26);await feet(page,31);
 await aim(page,stroke,154.5,30);await feet(page,31);
 await aim(page,stroke,159.5,72,true);let s=await feet(page,31);
 expect(s.coins).toBe(coins);expect(s.bag).toBe(!already);
 // Read the note at its own physical center, not after walking to the
 // separate purse two tiles away. The native Sign range is strictly
 // less than 30 px; ordinary settling at x167.4 is beyond that range.
 await aim(page,stroke,165.5,58);await stroke([],18);s=await feet(page,31);
 expect(Math.abs(s.x-165.5)).toBeLessThan(.35);
 expect(s.note).toMatchObject({x:165.5,y:30.5,text:expect.stringContaining('отпечатка ладоней')});
 expect(s.note!.dx).toBeLessThan(30);expect(s.note!.dy).toBeLessThan(30);
 expect(s.sign).toBeGreaterThan(.65);
 expect(s.coins).toBe(coins);expect(s.bag).toBe(!already);
 await page.evaluate(()=>(window as unknown as W).__game.render(1));
 await info.attach('masons-note-read-at-real-proximity',{body:await page.screenshot(),contentType:'image/png'});
 await aim(page,stroke,167.2,36);await stroke([],18);s=await feet(page,31);
 expect(s.x).toBeGreaterThan(166.8);
 expect(s).toMatchObject({coins:coins+(already?0:24),bag:false,inside:true});
 expect(s.keys.filter(k=>k===HALL_MASONS_PURSE)).toHaveLength(1);
 await inspectVeil(page,info,false);
}
async function returnToStair(page:Page,stroke:Stroke){
 await aim(page,stroke,158.1,76);await feet(page,31);
 await aim(page,stroke,153.6,72,true);
 await aim(page,stroke,151.8,90,true);await feet(page,28);
 await aim(page,stroke,152.2,58,true);await feet(page,25);
 await stroke([],2);await stroke(['jump'],12);
 await aim(page,stroke,149,58);await feet(page,23);
 await aim(page,stroke,139.3,95);await feet(page,23);
 await stroke([],3);
}
async function oldFireDescent(page:Page,j:WellNative){
 for(const floor of [26,29,32,35,38,41,44,47]){
   await j.drive([D,J],1);await j.drive([],28);await feet(page,floor);
 }
 // The last lateral step falls straight through the old bottom mouth.
 // Unlike same-room walk(), drive's destination stops on the physical
 // seam crossing. Never keep chasing a Hall-local x after the engine
 // has translated it into the Shrine's local coordinates.
 const before=await feet(page,47),target=HALL_SHRINE_MOUTH+2;
 let s=await j.state();
 for(let i=0;i<140&&s.room===hall;i++){
   expect(s).toMatchObject({room:hall,deaths:0,hp:5,air:600,wet:false});
   const dx=target-s.x;
   await j.drive(Math.abs(dx)>.24?[dx<0?L:R]:[D],Math.abs(dx)>1.4?5:1,'r_shrine');
   s=await j.state();
 }
 expect(s,JSON.stringify(s)).toMatchObject({room:'r_shrine',checkpoint:hall,deaths:0,hp:5,air:600,wet:false,coins:before.coins,collected:before.keys});
 // Land on the genuine receiving board of the old Shrine entrance.
 await j.drive([],32);s=await j.state();
 expect(s).toMatchObject({room:'r_shrine',checkpoint:hall,grounded:true,bottom:2,deaths:0,hp:5,air:600,wet:false,coins:before.coins,collected:before.keys});
 expect(s.x).toBeGreaterThan(11);expect(s.x).toBeLessThan(19);
}

test('Masons: actual old Hall Continue and public route, wrong swings closed, real downward sword strike, +24 once, physical exit and old checkpoint reload',async({page},info)=>{
 const j=await frescoBoot(page,hall,{coins:83,collected:imported});
 await j.boot();const old=await probe(page);
 expect(old).toMatchObject({coins:83,keys:imported,wall:closed,bag:true});
 await eastFromOldLanding(j,page);
 let stroke=keyboardStroke(page);
 const entryCoins=(await probe(page)).coins; // do not mistake ordinary enemy drops for the purse
 await openCap(page,stroke,info,entryCoins);
 await descendAndClaim(page,stroke,info,entryCoins);
 const paid=await j.save();expect(paid.coins).toBe(entryCoins+24);
 expect(paid.collected.filter(k=>k===HALL_MASONS_PURSE)).toHaveLength(1);
 expect(paid.collected.filter(k=>canonical.includes(k))).toHaveLength(1);
 expect(paid.collected.filter(k=>imported.includes(k))).toEqual(imported);
 await returnToStair(page,stroke);
 // Continue uses the saved Hall landing, not a teleported return point.
 await j.boot();const reloaded=await probe(page);
 expect(reloaded).toMatchObject({wall:opened,coins:paid.coins,bag:false});
 expect(reloaded.keys.filter(k=>k===HALL_MASONS_PURSE)).toHaveLength(1);
 await eastFromOldLanding(j,page);stroke=keyboardStroke(page);
 const returnedCoins=(await probe(page)).coins;
 await stroke(['down','jump'],1);await stroke([],28);await feet(page,23);
 await aim(page,stroke,152.15,120);await stroke([],20);await feet(page,25);
 await descendAndClaim(page,stroke,info,returnedCoins,true);
 await returnToStair(page,stroke);
 await oldFireDescent(page,j);
 expect((await probe(page)).coins).toBe(returnedCoins);
 expect((await j.save()).collected.filter(k=>k===HALL_MASONS_PURSE)).toHaveLength(1);
});

for(const saved of [{name:'malformed trailing suffix',key:malformed,tiles:closed},
 {name:'valid historical wall key',key:canonical[1]!,tiles:opened}]){
 test('Masons: '+saved.name+' imported receipt, no reward minted',async({page})=>{
   const j=await frescoBoot(page,hall,{coins:83,collected:[...imported,saved.key]});
   await j.boot();const s=await probe(page);
   expect(s).toMatchObject({wall:saved.tiles,coins:83,bag:true});
   expect(s.keys).not.toContain(HALL_MASONS_PURSE);
   expect(s.keys.filter(k=>imported.includes(k))).toEqual(imported);
 });
}

test('Masons: rotated trusted two-finger downward sword strike in disposable preview, real reward and no ordinary-slot writes',async({browser,baseURL},info)=>{
 const context=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,
   deviceScaleFactor:1,serviceWorkers:'block'});
 try{
   const page=await context.newPage();await auditTouches(page);
   // Preview starts on the existing eastern public stair (one fixture address,
   // not inside the reward cavity). No kit: basic strike doesn't need Pogo.
   const sentinel=JSON.stringify({version:3,room:hall,saveId:hall,coins:995,collected:imported,flags:{'qa:sentinel':1}});
   // qa sentinel must be a normal string property, never a real story proof.
   await page.addInitScript(({slot,sentinel})=>{
     let loop:Loop;
     Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(next:Loop){loop=next;next.stop();}});
     if(!localStorage.getItem(slot))localStorage.setItem(slot,sentinel);
     (window as unknown as W).__writes=0;
     const put=Storage.prototype.setItem;
     Storage.prototype.setItem=function(k,v){put.call(this,k,v);if(this===localStorage&&k===slot)(window as unknown as W).__writes++;};
   },{slot,sentinel});
   await page.goto('/?world=expedition&hd=1&room=r_hall1&tx=139&ty=19');
   await page.waitForFunction(()=>!!(window as unknown as W).__loop);
   await ticks(page,10);const s=await feet(page,20);
   expect(s).toMatchObject({slot:-1,coins:0,abilities:[],wall:closed});
   const touch=new FannTouch(page,await context.newCDPSession(page)),stroke=thumbStroke(page,touch);
   await openCap(page,stroke,info,0);
   await descendAndClaim(page,stroke,info,0);
   await returnToStair(page,stroke);
   expect(await raw(page)).toBe(sentinel);
   expect(await page.evaluate(()=>(window as unknown as W).__writes)).toBe(0);
   expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
   const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
   expect(audit).toMatchObject({keyboard:0,synthetic:0,maxActive:2});
   expect(audit.trusted.pointerdown).toBeGreaterThan(2);
 }finally{await context.close();}
});
