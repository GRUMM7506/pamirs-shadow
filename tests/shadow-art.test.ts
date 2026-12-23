import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {expect,test,vi} from 'vitest';
import {Shadow} from '../src/game/entities/bosses';
import type {Play} from '../src/game/play';
import {drawShadowSeal,shadowPose,type ShadowFrame} from '../src/gfx/shadowart';
import {HISOR_THRONE_LAYOUT,makeHisorThrone} from '../src/world/expedition-hisor-throne';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

const W=84,H=61,CX=42,FOOT=51;
const BASE:ShadowFrame={
  time:35,attack:0,tick:0,windup:0,phase:1,phaseFlash:0,intro:0,hurt:0,dying:0,
  retort:0,dx:0,vy:0,white:false,
};

type Draw = readonly [x:number,y:number,w:number,h:number,color:string,alpha:number];
class Raster {
  fillStyle='#000000';
  globalAlpha=1;
  private lo=0;
  private hi=W;
  private next:[number,number]=[0,W];
  pool:number[][]=[];
  rects:Draw[]=[];
  rgb=Buffer.alloc(W*H*3);
  constructor(){
    for(let i=0;i<this.rgb.length;i+=3){this.rgb[i]=37;this.rgb[i+1]=24;this.rgb[i+2]=45;}
  }
  fillRect(x:number,y:number,w:number,h:number):void{
    expect([x,y,w,h,this.globalAlpha].every(Number.isFinite)).toBe(true);
    this.rects.push([x,y,w,h,this.fillStyle,this.globalAlpha]);
    const c=Number.parseInt(this.fillStyle.replace('#',''),16);
    for(let j=Math.max(0,Math.floor(y));j<Math.min(H,y+h);j++){
      for(let i=Math.max(this.lo,Math.floor(x));i<Math.min(this.hi,x+w);i++){
        const off=(j*W+i)*3;
        for(let k=0;k<3;k++){
          const value=(c>>(16-k*8))&255;
          this.rgb[off+k]=Math.round(value*this.globalAlpha+this.rgb[off+k]!*(1-this.globalAlpha));
        }
      }
    }
  }
  save():void{this.pool.push([this.globalAlpha,this.lo,this.hi]);}
  restore():void{[this.globalAlpha,this.lo,this.hi]=this.pool.pop()! as [number,number,number];}
  beginPath():void{}
  rect(x:number,_y:number,w:number,_h:number):void{this.next=[x,x+w];}
  clip():void{this.lo=Math.max(this.lo,Math.ceil(this.next[0]));this.hi=Math.min(this.hi,Math.ceil(this.next[1]));}
  get ctx(){return this as unknown as CanvasRenderingContext2D;}
  get sig(){return createHash('sha1').update(this.rgb).digest('hex');}
}

const frames:Partial<ShadowFrame>[]=[
  {},{time:41,dx:2.4},{time:45,intro:40},{attack:1,tick:10,windup:12},
  {attack:1,tick:25},{attack:2,tick:16,windup:6},{attack:2,tick:24,vy:-6},
  {attack:2,tick:43,vy:7},{attack:4,tick:3},{attack:3,tick:19,windup:3},
  {attack:3,tick:22},{attack:5,tick:34,vy:-2},{attack:6,tick:40,phase:3},
  {attack:7,tick:28,phase:2},{hurt:5},{phase:2,phaseFlash:22},{dying:45,phase:3},{dying:105,phase:3},
];

function sprite(patch:Partial<ShadowFrame>,facing=1,authored=true,rush=false){
  const s={...BASE,...patch};
  const fake={save:{ngPlus:0},def:authored?makeHisorThrone(true):{zone:'hisor'},rush:rush?{}:null} as Play;
  const at=authored?HISOR_THRONE_LAYOUT.arena.shadow:[12,14] as const;
  const b=new Shadow(fake,at[0],at[1]);
  b.awake=true;
  Object.assign(b,{animT:s.time,state:s.attack,stateT:s.tick,windup:s.windup,introT:s.intro,phase:s.phase,
    phaseFlash:s.phaseFlash,flashT:s.hurt,dyingT:s.dying,retortT:s.retort,px:b.x-s.dx,vy:s.vy,facing});
  const r=new Raster();
  const before=[b.x,b.y,b.w,b.h,b.hp,b.state,b.stateT,b.animT,b.dyingT,b.windup,b.touchDamage];
  b.render(r.ctx,fake,CX-b.w/2,FOOT-b.h);
  expect([b.x,b.y,b.w,b.h,b.hp,b.state,b.stateT,b.animT,b.dyingT,b.windup,b.touchDamage]).toEqual(before);
  expect([b.w,b.h,r.pool.length,r.globalAlpha]).toEqual([12,22,0,1]);
  return r;
}

test('Shadow runtime paints distinct deterministic frames for movement, assault, warning, hurt and extinction without mutating combat',()=>{
  const rendered=frames.map(s=>sprite(s));
  expect(new Set(rendered.map(r=>r.sig)).size).toBe(frames.length);
  for(let i=0;i<frames.length;i++){
    expect(sprite(frames[i]!).sig).toBe(rendered[i]!.sig);
    expect(rendered[i]!.rects.some(([x,y,w,h])=>x<CX+6&&x+w>CX-6&&y<FOOT-2&&y+h>FOOT-20)).toBe(true);
    expect(rendered[i]!.rects.filter(([x,y,w,h])=>x<CX-34||x+w>CX+34||y<0||y+h>FOOT),'frame '+i).toEqual([]);
  }
  const idle=rendered[0]!.rgb;
  let brightCore=0,brightCape=0,litCape=0;
  for(let y=21;y<FOOT;y++)for(let x=CX-22;x<=CX+6;x++){
    const i=(y*W+x)*3;
    const peak=Math.max(idle[i]!,idle[i+1]!,idle[i+2]!);
    if(x>=CX-6){if(peak>=145)brightCore++;}
    else {
      if(peak>=145)litCape++;
      if(peak>200)brightCape++;
    }
  }
  expect(brightCore).toBeGreaterThanOrEqual(20);
  expect(litCape).toBeGreaterThanOrEqual(4);
  expect(brightCape).toBeLessThanOrEqual(4);
  const authored=sheet(rendered);
  // Full authored surface must remain pixel-identical to the accepted before-scope Expedition art.
  expect(digest(authored)).toBe('e483fe5cb31cdd500492def5e711268d316955089411ea9031e7ac3242db5d3a');
  const out=process.env.PAMIR_SHADOW_ART_SHEET;
  if(out)writeFileSync(out,authored);
});

function sheet(rendered:Raster[]):Buffer{
  const result=Buffer.alloc(W*H*rendered.length*3);
  const cols=6;
  for(let i=0;i<rendered.length;i++){
    for(let y=0;y<H;y++){
      const row=(Math.floor(i/cols)*H+y)*W*cols*3+i%cols*W*3;
      rendered[i]!.rgb.copy(result,row,y*W*3,(y+1)*W*3);
    }
  }
  return Buffer.concat([Buffer.from('P6\n'+W*cols+' '+(H*rendered.length/cols)+'\n255\n'),result]);
}
const digest=(img:Buffer)=>createHash('sha256').update(img).digest('hex');

test('Classic and a Rush instance even in the authored room keep the original Shadow pixel sheet and ending',()=>{
  const classic=sheet(frames.map(s=>sprite(s,1,false)));
  const rush=sheet(frames.map(s=>sprite(s,1,true,true)));
  // Exact reference captured with the f362f79 renderer before the artwork changes.
  expect(digest(classic)).toBe('ff3a93b85b4672bb70fc6106018c36f39bc2a191a5b1263c402687307d2f7bc3');
  expect(rush.equals(classic)).toBe(true);
  const out=process.env.PAMIR_SHADOW_LEGACY_SHEET;
  if(out)writeFileSync(out,classic);
  const startEnding=vi.fn();
  const p={def:{zone:'hisor'},save:{ngPlus:0},startEnding} as unknown as Play;
  new Shadow(p,12,14).onDefeated(p);
  expect(startEnding).toHaveBeenCalledTimes(1);
  const author={...p,def:makeHisorThrone(true)} as Play;
  const [x,y]=HISOR_THRONE_LAYOUT.arena.shadow;
  new Shadow(author,x,y).onDefeated(author);
  expect(startEnding).toHaveBeenCalledTimes(1);
  const archivedRush={...author,rush:{}} as Play;
  new Shadow(archivedRush,x,y).onDefeated(archivedRush);
  expect(startEnding).toHaveBeenCalledTimes(2);
});

test('Shadow sprite mirrors asymmetric fabric while real contact, exact phase anchor and warning colors remain intact',()=>{
  const left=sprite({attack:1,tick:25},-1,true);
  const right=sprite({attack:1,tick:25},1,true);
  for(let y=0;y<H;y++)for(let x=1;x<W;x++){
    const a=(y*W+x)*3,b=(y*W+W-x)*3;
    expect(left.rgb.subarray(a,a+3)).toEqual(right.rgb.subarray(b,b+3));
  }
  const warning=sprite({attack:2,tick:16,windup:6});
  expect(warning.rects.some(([,,w,h,c])=>w===13&&h===1&&c==='#ff2a4a')).toBe(true);
  const death=sprite({attack:2,tick:16,windup:6,dying:80});
  expect(death.rects.every(([,,,,c])=>c!=='#ff2a4a')).toBe(true);
});

test('Shadow pose follows actual attack cues, recoil, floor recovery and phased seal rise rather than free-running guessed triggers',()=>{
  const at=(patch:Partial<ShadowFrame>)=>shadowPose({...BASE,...patch});
  const wind=at({attack:1,tick:17,windup:5});
  const dash=at({attack:1,tick:25});
  expect(wind.lean).toBeLessThan(0);
  expect(dash.lean).toBeGreaterThan(0);
  expect(dash.cape).toBeGreaterThan(wind.cape);
  expect(at({attack:2,tick:23,vy:-6}).front[1]).toBeLessThan(at({attack:2,tick:49,vy:7}).front[1]);
  expect(at({attack:4,tick:2}).sink).toBeGreaterThan(at({attack:4,tick:24}).sink);
  expect(at({attack:3,tick:22}).palm).toBe(2);
  expect(at({attack:3,tick:25}).palm).toBe(0);
  expect(at({attack:6,tick:40,phase:3}).rear[1]).toBeLessThan(-20);
  expect(at({phaseFlash:28,phase:2}).split).toBeGreaterThan(.8);
  expect(at({hurt:5,attack:1,windup:8}).lean).toBe(wind.lean);
  const seal=new Raster();
  drawShadowSeal(seal.ctx,CX,FOOT,35,.2,2,0);
  expect(seal.rects).toHaveLength(0);
  drawShadowSeal(seal.ctx,CX,FOOT,35,1,3,0);
  const lit=seal.rects.at(0)![5];
  const falling=new Raster();
  drawShadowSeal(falling.ctx,CX,FOOT,35,1,3,90);
  expect(falling.rects[0]![5]).toBeLessThan(lit);
  expect([seal.globalAlpha,falling.globalAlpha,seal.pool.length,falling.pool.length]).toEqual([1,1,0,0]);
});
