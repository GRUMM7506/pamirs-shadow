import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {AdjacentCells,drawYardLineFoot,hasYardLineFoot} from '../src/gfx/adjacent-cells';
import {makeLine} from '../src/world/expedition-line';
import {makeYard} from '../src/world/expedition-yard';
import {LINE_YARD_GATE} from '../src/world/line-route';
import {CELL_H,type RoomDef} from '../src/world/room';
import {getRoom,roomAtCell} from '../src/world/world';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));

const tile=(r:RoomDef,x:number,y:number,value:string)=>{
  r.rows[y]=r.rows[y]!.slice(0,x)+value+r.rows[y]!.slice(x+1);
};

test('A backing lip is only offered for the real authored west Yard seal and solid final Line strip',()=>{
  const yard=makeYard(true),line=makeLine(true,true,true,true);
  expect(roomAtCell(yard.x-1,yard.y+1)).toBeUndefined();
  expect(hasYardLineFoot(yard,line,-1,0,false)).toBe(true);
  expect(hasYardLineFoot(yard,line,-1,0,true)).toBe(false);
  expect(hasYardLineFoot(line,yard,5,1,false)).toBe(false);
  expect(hasYardLineFoot(yard,line,-1,1,false)).toBe(false);
  expect(hasYardLineFoot(yard,makeLine(false,true,true,true),-1,0,false)).toBe(false);
  expect(hasYardLineFoot({...yard,footprint:['111','101','011']},line,-1,0,false)).toBe(false);
  expect(hasYardLineFoot(yard,{...line,indoor:false},-1,0,false)).toBe(false);
  for(const ch of ['.','=','?','~']){
    tile(line,148,33,ch);
    expect(hasYardLineFoot(yard,line,-1,0,false)).toBe(false);
  }
  tile(line,148,33,'#');tile(line,147,28,'.');
  expect(hasYardLineFoot(yard,line,-1,0,false)).toBe(false);
});

test('The copy is one opaque source row, limited to the borrowed width and never above its existing bottom',()=>{
  const image={width:64,height:CELL_H*TILE} as HTMLCanvasElement;
  const c={save:vi.fn(),restore:vi.fn(),drawImage:vi.fn(),imageSmoothingEnabled:true};
  const canvas=c as unknown as CanvasRenderingContext2D;
  drawYardLineFoot(canvas,image,0,-31,0,270);
  expect(c.drawImage).toHaveBeenLastCalledWith(image,0,271,64,1,0,241,64,29);
  drawYardLineFoot(canvas,image,0,-31,.5,360);
  expect(c.drawImage).toHaveBeenLastCalledWith(image,0,271,64,1,0,241,64,119.5);
  drawYardLineFoot(canvas,image,0,-31,0,241);
  expect(c.drawImage).toHaveBeenCalledTimes(2);
  drawYardLineFoot(canvas,image,-10,-31,245,600);
  expect(c.drawImage).toHaveBeenLastCalledWith(image,0,271,64,1,-10,245,64,268);
  expect(c.save).toHaveBeenCalledTimes(3);
  expect(c.restore).toHaveBeenCalledTimes(3);
});

test('Actual adjacency still grants the old left margin with a real open witness only, and never draws while shut or locked',()=>{
  const yard=getRoom('r_threshold_yard')!,line=getRoom('r_line')!;
  const adjacent=new AdjacentCells(yard,true,true);
  const ok=(flag:string)=>flag===LINE_YARD_GATE,shut=()=>false,visits=[yard.id,line.id];
  expect(adjacent.margin(false,visits,ok,20,10*TILE)).toMatchObject({x:-64,y:0,selected:{yardLineFoot:true}});
  expect(adjacent.margin(false,visits,shut,20,10*TILE)).toMatchObject({x:0,y:0});
  expect(new AdjacentCells(yard,true,false).margin(false,visits,ok,20,10*TILE))
    .toMatchObject({x:-64,y:0,selected:{yardLineFoot:false}});
  expect(adjacent.margin(true,visits,ok,20,10*TILE)).toMatchObject({x:0,y:0});
  const c={drawImage:vi.fn()};
  const canvas=c as unknown as CanvasRenderingContext2D;
  adjacent.update(false,visits,ok,-64,31,480,270,20,10*TILE);
  adjacent.update(false,visits,shut,-64,31,480,270,20,10*TILE);
  adjacent.draw(canvas,-64,31);
  adjacent.update(true,visits,ok,-64,31,480,270,20,10*TILE);
  adjacent.draw(canvas,-64,31);
  expect(c.drawImage).not.toHaveBeenCalled();
  // Yard faces an internal Line footprint cutout, not its rectangular east
  // bound; the pre-existing reverse preview does not extend camera bounds.
  expect(new AdjacentCells(line,true,true).margin(false,visits,ok,149*TILE,26*TILE)).toMatchObject({x:0,y:0});
});
