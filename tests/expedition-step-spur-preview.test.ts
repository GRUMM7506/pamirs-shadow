import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {AdjacentCells,drawYardLineFoot,hasStepSpurFoot,hasYardLineFoot} from '../src/gfx/adjacent-cells';
import {saltStepAllows,saltStepLinked} from '../src/story/expedition-salt-step-route';
import {makeBrokenSpur} from '../src/world/expedition-broken-spur';
import {makeLine} from '../src/world/expedition-line';
import {makeSaltStep} from '../src/world/expedition-salt-step';
import {makeYard} from '../src/world/expedition-yard';
import type {RoomDef} from '../src/world/room';
import {STEP_SPUR_GATE} from '../src/world/salt-step-route';
import {getRoom,roomAtCell} from '../src/world/world';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));

const mutate=(r:RoomDef,x:number,y:number,value:string)=>{
  r.rows[y]=r.rows[y]!.slice(0,x)+value+r.rows[y]!.slice(x+1);
};

test('Only the actual Step to Spur east throat has the complete dry apron below its four visible solid tiles',()=>{
  const step=makeSaltStep(true,true),spur=makeBrokenSpur(true);
  expect(roomAtCell(step.x+3,step.y+3)).toBeUndefined();
  expect(hasStepSpurFoot(step,spur,3,2,false)).toBe(true);
  expect(hasStepSpurFoot(step,spur,3,2,true)).toBe(false);
  expect(hasStepSpurFoot(step,spur,3,3,false)).toBe(false);
  expect(hasStepSpurFoot(step,spur,2,2,false)).toBe(false);
  expect(hasStepSpurFoot(spur,step,3,2,false)).toBe(false);
  expect(hasStepSpurFoot(step,makeBrokenSpur(),3,2,false)).toBe(false);
  expect(hasStepSpurFoot({...step,footprint:['011','010','111','011']},spur,3,2,false)).toBe(false);
  expect(hasStepSpurFoot(step,{...spur,x:spur.x+1},3,2,false)).toBe(false);
  expect(hasStepSpurFoot(step,{...spur,indoor:true},3,2,false)).toBe(false);
  for(const t of ['.','=','?','I','~']){
    mutate(spur,3,64,t);
    expect(hasStepSpurFoot(step,spur,3,2,false)).toBe(false);
  }
  mutate(spur,3,64,'#');mutate(spur,2,67,'.');
  expect(hasStepSpurFoot(step,spur,3,2,false)).toBe(false);
  expect(hasYardLineFoot(makeYard(true),makeLine(true,true,true,true),-1,0,false)).toBe(true);
});

test('Right drawing is only the borrowed width, starts below its last opaque row and caps excess tall view',()=>{
  const image={width:64,height:272} as HTMLCanvasElement;
  const c={save:vi.fn(),restore:vi.fn(),drawImage:vi.fn(),imageSmoothingEnabled:true};
  const canvas=c as unknown as CanvasRenderingContext2D;
  drawYardLineFoot(canvas,image,416,-31,0,270);
  expect(c.drawImage).toHaveBeenLastCalledWith(image,0,271,64,1,416,241,64,29);
  drawYardLineFoot(canvas,image,416,-31,.5,360);
  expect(c.drawImage).toHaveBeenLastCalledWith(image,0,271,64,1,416,241,64,119.5);
  drawYardLineFoot(canvas,image,416,-31,0,600);
  expect(c.drawImage).toHaveBeenLastCalledWith(image,0,271,64,1,416,241,64,272);
  drawYardLineFoot(canvas,image,416,-31,0,241);
  expect(c.drawImage).toHaveBeenCalledTimes(3);
});

test('No open/away policy changed; a proof-less, denied, locked or distant preview can never draw the patch',()=>{
  const step=getRoom('a_step')!,spur=getRoom('l_spur')!,open=(flag:string)=>flag===STEP_SPUR_GATE;
  const visits=[step.id,spur.id],x=89*TILE,y=43*TILE,flags:Record<string,number>={[STEP_SPUR_GATE]:1};
  const adjacent=new AdjacentCells(step,true,true,next=>saltStepAllows('spur',{flags,abilities:[]})&&saltStepLinked(step,next,'spur'));
  expect(adjacent.margin(false,visits,open,x,y)).toMatchObject({x:64,y:0,selected:{stepSpurFoot:true,yardLineFoot:false}});
  expect(new AdjacentCells(step,true,false).margin(false,visits,open,x,y)).toMatchObject({x:64,y:0,selected:{stepSpurFoot:false}});
  expect(adjacent.margin(false,visits,open,80*TILE,y)).toMatchObject({x:0,y:0});
  expect(adjacent.margin(false,visits,()=>false,x,y)).toMatchObject({x:0,y:0});
  expect(adjacent.margin(true,visits,open,x,y)).toMatchObject({x:0,y:0});
  const cx=1024,cy=575;
  adjacent.update(false,visits,open,cx,cy,480,270,x,y);
  flags[STEP_SPUR_GATE]=0;
  expect(adjacent.margin(false,visits,open,x,y)).toMatchObject({x:0,y:0});
  adjacent.update(false,visits,open,cx,cy,480,270,x,y);
  const c={drawImage:vi.fn()};
  adjacent.draw(c as unknown as CanvasRenderingContext2D,cx,cy);
  expect(c.drawImage).not.toHaveBeenCalled();
});
