import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {AdjacentCells,drawHornTeaShoulder,hasHornTeaShoulder,hasCloudHornFoot,hasStepSpurFoot,hasYardLineFoot} from '../src/gfx/adjacent-cells';
import {teaAllows,teaLinked} from '../src/story/expedition-tea-route';
import {makeHorn} from '../src/world/expedition-horn';
import {makeTea} from '../src/world/expedition-tea';
import {makeCloudPasture} from '../src/world/expedition-cloud-pasture';
import {makeBrokenSpur} from '../src/world/expedition-broken-spur';
import {makeSaltStep} from '../src/world/expedition-salt-step';
import {makeYard} from '../src/world/expedition-yard';
import {makeLine} from '../src/world/expedition-line';
import {TEA_GATE} from '../src/world/tea-route';
import type {RoomDef} from '../src/world/room';
import {getRoom,roomAtCell} from '../src/world/world';
import type {SaveData} from '../src/game/save';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
test('Shoulder requires the exact pair, raw complete stone and empty cell left of the real Tea apron',()=>{
  const h=makeHorn(true,true,true),t=makeTea(true);
  expect(roomAtCell(h.x,h.y-1)).toBeUndefined();
  expect(hasHornTeaShoulder(h,t,1,-1,false)).toBe(true);
  expect(hasHornTeaShoulder(h,t,1,-1,true)).toBe(false);
  expect(hasHornTeaShoulder(h,t,0,-1,false)).toBe(false);
  expect(hasHornTeaShoulder(t,h,1,-1,false)).toBe(false);
  expect(hasHornTeaShoulder(makeHorn(true,true,false),t,1,-1,false)).toBe(false);
  expect(hasHornTeaShoulder({...h,indoor:true},t,1,-1,false)).toBe(false);
  expect(hasHornTeaShoulder(h,{...t,x:t.x+1},1,-1,false)).toBe(false);
  expect(hasHornTeaShoulder(h,{...t,footprint:['11','11']},1,-1,false)).toBe(false);
  for(const c of ['.','=','?','I','~']){
    edit(h,29,4,c);expect(hasHornTeaShoulder(h,t,1,-1,false)).toBe(false);
    edit(h,29,4,'#');edit(t,2,31,c);
    expect(hasHornTeaShoulder(h,t,1,-1,false)).toBe(false);
    edit(t,2,31,'#');
  }
  expect(hasCloudHornFoot(makeCloudPasture(true,true),h,5,0,false)).toBe(true);
  expect(hasStepSpurFoot(makeSaltStep(true,true),makeBrokenSpur(true),3,2,false)).toBe(true);
  expect(hasYardLineFoot(makeYard(true),makeLine(true,true,true,true),-1,0,false)).toBe(true);
});
test('The shoulder draws only the left visible strip and caps it to the maximum camera margin',()=>{
  const c={drawImage:vi.fn(),save:vi.fn(),restore:vi.fn(),imageSmoothingEnabled:true};
  const img={height:64} as HTMLCanvasElement;
  const ctx=c as unknown as CanvasRenderingContext2D;
  drawHornTeaShoulder(ctx,img,13,-5,0);
  expect(c.drawImage).toHaveBeenLastCalledWith(img,0,0,1,64,0,-5,13,64);
  drawHornTeaShoulder(ctx,img,80,-5,0);
  expect(c.drawImage).toHaveBeenLastCalledWith(img,0,0,1,64,16,-5,64,64);
  drawHornTeaShoulder(ctx,img,-5,-5,0);
  expect(c.drawImage).toHaveBeenCalledTimes(2);
});
test('Only near authorized, visited and open Horn to Tea selects shoulder; reverse stays unchanged',()=>{
  const h=getRoom('a_horn')!,t=getRoom('a_tea')!;
  const visits=[h.id,t.id],open=(s:string)=>s===TEA_GATE;
  const s={flags:{'design:west':1},abilities:['wall']} as Pick<SaveData,'flags'|'abilities'>;
  const a=new AdjacentCells(h,true,true,next=>next===t&&teaAllows(s)&&teaLinked(h,t));
  const x=44.5*TILE,y=1.5*TILE;
  expect(a.margin(false,visits,open,x,y)).toMatchObject({x:0,y:-64,selected:{hornTeaShoulder:true}});
  expect(a.margin(false,[h.id],open,x,y)).toMatchObject({x:0,y:0});
  expect(a.margin(false,visits,()=>false,x,y)).toMatchObject({x:0,y:0});
  expect(a.margin(false,visits,open,x,11*TILE)).toMatchObject({x:0,y:0});
  expect(a.margin(false,visits,open,30*TILE,y)).toMatchObject({x:0,y:0});
  expect(a.margin(true,visits,open,x,y)).toMatchObject({x:0,y:0});
  expect(new AdjacentCells(t,true,true).margin(false,visits,open,14.5*TILE,32*TILE)).toMatchObject({y:64,selected:{hornTeaShoulder:false}});
  s.abilities=[];expect(a.margin(false,visits,open,x,y)).toMatchObject({x:0,y:0});
  a.update(false,visits,open,452,-58,480,270,x,y);
  const c={drawImage:vi.fn()};
  a.draw(c as unknown as CanvasRenderingContext2D,452,-58);
  expect(c.drawImage).not.toHaveBeenCalled();
});
