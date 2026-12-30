import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {AdjacentCells,hasLakeHornBirdFoot,hasCloudHornFoot,hasStepSpurFoot,hasYardLineFoot,drawYardLineFoot} from '../src/gfx/adjacent-cells';
import {lakeHornAllows,lakeHornLinked} from '../src/story/expedition-lake-horn-route';
import {makeLakeHorn} from '../src/world/expedition-lake-horn';
import {makeBird} from '../src/world/expedition-bird';
import {makeHorn} from '../src/world/expedition-horn';
import {makeCloudPasture} from '../src/world/expedition-cloud-pasture';
import {makeBrokenSpur} from '../src/world/expedition-broken-spur';
import {makeSaltStep} from '../src/world/expedition-salt-step';
import {makeYard} from '../src/world/expedition-yard';
import {makeLine} from '../src/world/expedition-line';
import {LAKE_HORN_GATE} from '../src/world/lake-horn-route';
import type {RoomDef} from '../src/world/room';
import {getRoom,roomAtCell} from '../src/world/world';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
test('Horn west foot requires the exact reciprocal cell, solid raw lips and actually unowned cell below Bird',()=>{
  const h=makeLakeHorn(true,true,true),b=makeBird(true,true);
  expect(roomAtCell(h.x-1,h.y+2)).toBeUndefined();
  expect(hasLakeHornBirdFoot(h,b,-1,1,false)).toBe(true);
  expect(hasLakeHornBirdFoot(h,b,-1,1,true)).toBe(false);
  expect(hasLakeHornBirdFoot(h,b,-1,0,false)).toBe(false);
  expect(hasLakeHornBirdFoot(b,h,-1,1,false)).toBe(false);
  expect(hasLakeHornBirdFoot(h,makeBird(true,false),-1,1,false)).toBe(false);
  expect(hasLakeHornBirdFoot(makeLakeHorn(true,false,true),b,-1,1,false)).toBe(false);
  expect(hasLakeHornBirdFoot(h,{...b,indoor:true},-1,1,false)).toBe(false);
  expect(hasLakeHornBirdFoot(h,{...b,x:b.x+1},-1,1,false)).toBe(false);
  expect(hasLakeHornBirdFoot(h,{...b,footprint:['111','011','011','010']},-1,1,false)).toBe(false);
  for(const t of ['.','=','?','I','~']){
    edit(b,87,15,t);expect(hasLakeHornBirdFoot(h,b,-1,1,false)).toBe(false);edit(b,87,15,'#');
    edit(h,2,50,t);expect(hasLakeHornBirdFoot(h,b,-1,1,false)).toBe(false);edit(h,2,50,'#');
  }
  expect(hasCloudHornFoot(makeCloudPasture(true,true),makeHorn(true,true),5,0,false)).toBe(true);
  expect(hasStepSpurFoot(makeSaltStep(true,true),makeBrokenSpur(true),3,2,false)).toBe(true);
  expect(hasYardLineFoot(makeYard(true),makeLine(true,true,true,true),-1,0,false)).toBe(true);
});
test('Only a nearby, open currently authorized Horn to Bird view selects the foot; reverse and old views do not',()=>{
  const h=getRoom('l_horn')!,b=getRoom('l_bird')!,visits=[h.id,b.id];
  const flags:Record<string,number>={'design:net':1},open=(f:string)=>f===LAKE_HORN_GATE;
  const a=new AdjacentCells(h,true,true,next=>next===b&&lakeHornAllows({flags})&&lakeHornLinked(h,b,'bird'));
  const x=TILE,y=26*TILE;
  expect(a.margin(false,visits,open,x,y)).toMatchObject({x:-64,y:0,selected:{lakeHornBirdFoot:true,cloudHornFoot:false}});
  expect(a.margin(false,visits,()=>false,x,y)).toMatchObject({x:0,y:0});
  expect(a.margin(false,visits,open,10*TILE,y)).toMatchObject({x:0,y:0});
  expect(a.margin(false,visits,open,x,42*TILE)).toMatchObject({x:0,y:0});
  expect(a.margin(true,visits,open,x,y)).toMatchObject({x:0,y:0});
  expect(new AdjacentCells(b,true,true).margin(false,visits,open,89*TILE,9*TILE)).toMatchObject({x:64,y:0,selected:{lakeHornBirdFoot:false}});
  const old=new AdjacentCells(h,true,false).margin(false,visits,open,x,y);
  expect('selected' in old?old.selected?.lakeHornBirdFoot:undefined).not.toBe(true);
  flags['design:net']=0;expect(a.margin(false,visits,open,x,y)).toMatchObject({x:0,y:0});
  a.update(false,visits,open,-64,352,480,360,x,y);
  const canvas={drawImage:vi.fn()};
  a.draw(canvas as unknown as CanvasRenderingContext2D,-64,352);
  expect(canvas.drawImage).not.toHaveBeenCalled();
});
test('Reused edge strip draws exactly the bounded visible part, no stretch into another cell',()=>{
  const c={drawImage:vi.fn(),save:vi.fn(),restore:vi.fn(),imageSmoothingEnabled:true};
  const img={height:272,width:64} as HTMLCanvasElement;
  drawYardLineFoot(c as unknown as CanvasRenderingContext2D,img,0,10,100,270);
  expect(c.drawImage).toHaveBeenCalledWith(img,0,271,64,1,0,282,64,88);
  drawYardLineFoot(c as unknown as CanvasRenderingContext2D,img,0,10,0,200);
  expect(c.drawImage).toHaveBeenCalledTimes(1);
});
