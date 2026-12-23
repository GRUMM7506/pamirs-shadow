import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {clayFrescoArchitecture} from '../src/gfx/expedition-clay-fresco';
import {CLAY_LAYOUT as C,CLAY_LIFT_GATE} from '../src/world/clay-route';
import {makeClay} from '../src/world/expedition-clay';
import {makeFannSaltLift} from '../src/world/expedition-fann-salt-lift';
import {makeWestGate} from '../src/world/expedition-west-gate';

function frame(draw:(ctx:CanvasRenderingContext2D)=>void){
  const out:{x:number;y:number;w:number;h:number;ink:string}[]=[];
  const canvas={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    out.push({x,y,w,h,ink:canvas.fillStyle});
  }};
  draw(canvas as unknown as CanvasRenderingContext2D);
  return out;
}

test('Fired vessels and the real east stair are grounded without lights or paint at the secret',()=>{
  const clay=makeClay(true,true),lift=makeFannSaltLift(true,true,true),gate=makeWestGate(true);
  const old=vi.fn(),glows:never[]=[];
  const scene=frame(c=>clayFrescoArchitecture(clay,clay,lift,gate,old)?.(c,glows));
  expect(old).not.toHaveBeenCalled();
  expect(glows).toEqual([]);
  expect(scene.some(i=>i.ink==='#cc9470'||i.ink==='#d3a578'||i.ink==='#b78062')).toBe(true);
  expect(scene.some(i=>i.ink==='#9a7459')).toBe(true);
  const [px,top,,bottom]=C.plug,[tx,ty]=C.trace;
  for(const [x,y] of [[px,top],[px,bottom],[tx,ty]] as const)
    expect(scene.some(i=>i.x<(x+1)*TILE&&i.x+i.w>x*TILE&&i.y<(y+1)*TILE&&i.y+i.h>y*TILE)).toBe(false);
  const x=C.eastShaft.span[1],f=C.eastShaft.floor;
  expect(clay.rows[f]?.[x]).toBe('#');
  expect(scene.some(i=>i.ink==='#4a443e'&&i.x>=x*TILE&&i.y+i.h>=f*TILE)).toBe(true);
  for(const [l,r,y] of [C.ash,C.dye])for(let k=l;k<=r;k++)expect(clay.rows[y]?.[k]).toBe('#');
});

test('The Lift brace extends only from the actual added ramp and both reciprocal faces must be built',()=>{
  const clay=makeClay(true,true),sealedClay=makeClay(false,false),lift=makeFannSaltLift(true,true,true);
  const gate=makeWestGate(true),base=vi.fn(),glows:never[]=[];
  const mounted=frame(c=>clayFrescoArchitecture(lift,clay,lift,gate,base)?.(c,glows));
  const [wl,wr]=C.liftApproach.west;
  expect(mounted.some(i=>i.x>=wl*TILE&&i.x<=(wr+1)*TILE&&i.ink==='#9b785c')).toBe(true);
  expect(mounted.some(i=>i.ink==='#4a443e'&&i.y+i.h>=C.liftApproach.loft*TILE)).toBe(true);
  expect(base).toHaveBeenCalledOnce();
  expect(clayFrescoArchitecture(lift,sealedClay,lift,gate,base)).toBe(base);
  expect(clayFrescoArchitecture({...lift,ents:lift.ents?.filter(e=>e.flag!==CLAY_LIFT_GATE)},clay,lift,gate,base)).toBe(base);
  const porch=frame(c=>clayFrescoArchitecture(gate,clay,lift,gate,base)?.(c,glows));
  expect(porch.length).toBeGreaterThan(0);
  expect(clayFrescoArchitecture(gate,sealedClay,lift,gate,base)).toBe(base);
  expect(glows).toEqual([]);
});
