import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Player,type Ability } from '../src/game/player';
import { type Play } from '../src/game/play';
import { newSave } from '../src/game/save';
import { type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import { parseRoom } from '../src/world/room';
import { DARK_MEMORY,DARK_MEMORY_GATE,darkMemoryAmbient,darkMemoryMounted } from '../src/world/fann-dark';
import { fannDark,makeFannDark } from '../src/world/expedition-fann-dark';
import { type Gate } from '../src/game/entities/mech';
import { TestHost,mask } from './helpers';
import { hasGlyph,textWidth,wrapText } from '../src/gfx/font';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

function walkFixture(GateClass:typeof Gate,x:number,f:number,{
  win=0,list=false,locked=false,skills=[] as Ability[],old=false,
}={}){
  const def=old?makeFannDark(false):fannDark;
  const {map}=parseRoom(def),save=newSave();
  if(win!==0)save.flags['boss:dark']=win;
  if(list)save.bosses=['dark'];
  const p=new Player(),host=new TestHost(map,skills);
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const gate=old?null:new GateClass({map,save,def,lockedDoors:locked} as unknown as Play,
    DARK_MEMORY.gate[0],DARK_MEMORY.gate[1],DARK_MEMORY.gate[2],DARK_MEMORY_GATE,'stone');
  const X=()=>p.cx/TILE,F=()=>p.bottom/TILE,land=(f:number)=>F()===f&&p.body.onGround(map)&&p.body.vy>=0;
  let time=0;
  const status=()=>JSON.stringify({x:X(),f:F(),vy:p.body.vy,time});
  const tick=(n:number,...a:Action[])=>{for(let i=0;i<n;i++){
    host.input.feed(mask(...a));p.update(host);time++;
    expect(map.solidRect(p.x,p.y,p.body.w,p.body.h),status()).toBe(false);
    expect(host.events.some(e=>['hazard','drown','deep','splash'].includes(e)),status()).toBe(false);
  }};
  tick(8);time=0;
  const until=(pred:()=>boolean,n:number,...a:Action[])=>{
    for(let i=0;i<n&&!pred();i++)tick(1,...a);
    expect(pred(),status()).toBe(true);
  };
  const walk=(x:number)=>{const dir=X()<x?'right':'left';
    until(()=>dir==='right'?X()>=x:X()<=x,2000,dir);tick(8);
  };
  const jump=(x:number,f:number)=>{
    tick(2);
    for(let i=0;i<130;i++){
      if(i>0&&land(f)&&Math.abs(x-X())<.65){tick(6);expect(land(f),status()).toBe(true);return;}
      const dir:Action[]=Math.abs(x-X())<.35?[]:x>X()?['right']:['left'];
      tick(1,...dir,...(i<24?['jump' as const]:[]));
    }
    throw new Error('jump failed '+x+' '+f+' '+status());
  };
  const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>land(f),140);};
  return {p,host,save,gate,X,F,land,tick,until,walk,jump,drop,status,time:()=>time};
}

test('the internal stone gate needs a genuine victory; pre-fight and locked heroic movement cannot pass',async()=>{
  const {Gate,gateOpen}=await import('../src/game/entities/mech');
  const {map}=parseRoom(fannDark),save=newSave();
  const host={map,save,def:fannDark,lockedDoors:false} as unknown as Play;
  const at=[108,6] as const;
  for(const v of [undefined,-1,0,1]){
    if(v===undefined)delete save.flags['boss:dark'];else save.flags['boss:dark']=v;
    expect(gateOpen(host,DARK_MEMORY_GATE,at)).toBe(v===1);
  }
  delete save.flags['boss:dark'];save.bosses=['dark'];
  expect(gateOpen(host,DARK_MEMORY_GATE,at)).toBe(true);
  host.lockedDoors=true;expect(gateOpen(host,DARK_MEMORY_GATE,at)).toBe(false);
  host.lockedDoors=false;expect(gateOpen(host,DARK_MEMORY_GATE,[107,6])).toBe(false);
  for(const choice of [{},{win:-1},{win:1,locked:true},{
    skills:['dash','double','wall','pogo','swim','hook','light'] as Ability[],
  }]){
    const q=walkFixture(Gate,104.5,11,choice);
    expect(q.gate?.solid.active).toBe(true);
    q.tick(100,'right');q.tick(60,'right','jump');q.tick(100,'right','dash');
    expect(q.p.x+q.p.body.w).toBeLessThanOrEqual(108*TILE);
  }
  for(const choice of [{win:1},{list:true}]){
    const q=walkFixture(Gate,104.5,11,choice);expect(q.gate?.solid.active).toBe(false);
    q.walk(116.5);expect(q.land(11)).toBe(true);
  }
});

test('both legs of the memory loop are real ordinary movement, with no new save receipt or hazard',async()=>{
  const {Gate}=await import('../src/game/entities/mech');
  const q=walkFixture(Gate,104.5,11,{list:true});
  const before=JSON.stringify(q.save);
  q.walk(132.4);q.jump(136.5,9);q.walk(151.4);q.until(()=>q.land(11),80);
  q.walk(175.5);q.until(()=>q.land(13),80);q.walk(186.5);
  for(const f of [16,19,22,25,28,31])q.drop(f);
  q.walk(196.5);q.until(()=>q.land(32),80);
  expect(q.land(32)).toBe(true);
  q.walk(204.5);for(const f of [31,28,25,22,19,16,13])q.jump(204.5,f);
  q.walk(173.5);q.until(()=>q.land(13),80);q.walk(168.5);
  q.jump(164.5,11);q.walk(146.5);q.jump(142.5,9);q.walk(130.5);
  q.until(()=>q.land(11),80);q.walk(104.5);
  expect(q.land(11)).toBe(true);
  expect(JSON.stringify(q.save)).toBe(before);
  // Reverse direction: recovery through either shaft, even without abilities.
  const w=walkFixture(Gate,204.5,13,{win:1});
  for(const f of [16,19,22,25,28,31])w.drop(f);
  w.walk(196.5);w.until(()=>w.land(32),80);w.walk(186.5);
  for(const f of [31,28,25,22,19,16,13])w.jump(186.5,f);
  expect(w.land(13)).toBe(true);
});

test('ambient is unchanged in encounter/Glow; authored gallery uses its own gentle post-wake fill and readable text',()=>{
  const cold:Array<{flags:Record<string,number>;bosses:string[]}>= [{flags:{},bosses:[]},{flags:{'boss:dark':-1},bosses:[]}];
  for(const proof of cold){
    expect(darkMemoryAmbient(.86,190*TILE,proof.flags,proof.bosses,false)).toBe(.86);
  }
  for(const x of [1,40,61,106,108,109])expect(darkMemoryAmbient(.86,x*TILE,{},['dark'],false)).toBe(.86);
  expect(darkMemoryAmbient(.86,114*TILE,{},['dark'],false)).toBeCloseTo(.38,10);
  expect(darkMemoryAmbient(.86,195*TILE,{'boss:dark':1},[],true)).toBe(.86);
  expect(darkMemoryMounted(fannDark)).toBe(true);
  const malformed={...fannDark,ents:fannDark.ents!.filter(e=>e.flag!==DARK_MEMORY_GATE)};
  expect(darkMemoryMounted(malformed)).toBe(false);
  const newNotes=fannDark.ents!.slice(makeFannDark(false).ents!.length+1);
  expect(newNotes.map(e=>[e.x,e.y])).toEqual(DARK_MEMORY.notes);
  for(const e of newNotes) {
    expect(parseRoom(fannDark).map.get(e.x,e.y)).toBe(T.EMPTY);
    for(const key of ['text','textTg','textEn']){
      const text=String(e[key]);expect([...text].every(hasGlyph)).toBe(true);
      const lines=wrapText(text,170);expect(lines.every(l=>textWidth(l)<=170)).toBe(true);
    }
  }
});
