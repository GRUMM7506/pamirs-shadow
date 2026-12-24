import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {AdjacentCells,hasCloudHornFoot,hasStepSpurFoot,hasYardLineFoot} from '../src/gfx/adjacent-cells';
import {hornAllows,hornLinked} from '../src/story/expedition-horn-route';
import {makeHorn} from '../src/world/expedition-horn';
import {makeCloudPasture} from '../src/world/expedition-cloud-pasture';
import {makeBrokenSpur} from '../src/world/expedition-broken-spur';
import {makeSaltStep} from '../src/world/expedition-salt-step';
import {makeYard} from '../src/world/expedition-yard';
import {makeLine} from '../src/world/expedition-line';
import {HORN_CLOUD_GATE} from '../src/world/horn-route';
import type {RoomDef} from '../src/world/room';
import {getRoom,roomAtCell} from '../src/world/world';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
function edit(r:RoomDef,x:number,y:number,value:string){
  r.rows[y]=r.rows[y]!.slice(0,x)+value+r.rows[y]!.slice(x+1);
}
test('Cloud east bottom strip requires complete stone on both actual feet and unowned space below Horn',()=>{
  const c=makeCloudPasture(true,true),h=makeHorn(true,true);
  expect(roomAtCell(c.x+5,c.y+1)).toBeUndefined();
  expect(hasCloudHornFoot(c,h,5,0,false)).toBe(true);
  expect(hasCloudHornFoot(c,h,5,0,true)).toBe(false);
  expect(hasCloudHornFoot(c,h,5,1,false)).toBe(false);
  expect(hasCloudHornFoot(h,c,5,0,false)).toBe(false);
  expect(hasCloudHornFoot(c,makeHorn(false,true),5,0,false)).toBe(false);
  expect(hasCloudHornFoot({...c,indoor:true},h,5,0,false)).toBe(false);
  expect(hasCloudHornFoot(c,{...h,x:h.x+1},5,0,false)).toBe(false);
  expect(hasCloudHornFoot(c,{...h,footprint:['111','101','011','010','010']},5,0,false)).toBe(false);
  for(const t of ['.','=','?','I','~']){
    edit(h,3,16,t);
    expect(hasCloudHornFoot(c,h,5,0,false)).toBe(false);
  }
  edit(h,3,16,'#');edit(c,149,33,'.');
  expect(hasCloudHornFoot(c,h,5,0,false)).toBe(false);
  expect(hasStepSpurFoot(makeSaltStep(true,true),makeBrokenSpur(true),3,2,false)).toBe(true);
  expect(hasYardLineFoot(makeYard(true),makeLine(true,true,true,true),-1,0,false)).toBe(true);
});
test('Only known valid open nearby Cloud→Horn previews select the new foot',()=>{
  const c=getRoom('a_cloud')!,h=getRoom('a_horn')!,open=(s:string)=>s===HORN_CLOUD_GATE;
  const visits=[c.id,h.id],x=149*TILE,y=9*TILE,flags:Record<string,number>={'design:west':1};
  const a=new AdjacentCells(c,true,true,next=>hornAllows('cloud',{flags,abilities:['wall']})&&hornLinked(next,c,'cloud'));
  expect(a.margin(false,visits,open,x,y)).toMatchObject({x:64,y:0,selected:{cloudHornFoot:true,yardLineFoot:false,stepSpurFoot:false}});
  expect(a.margin(false,[c.id],open,x,y)).toMatchObject({x:0,y:0});
  expect(a.margin(false,visits,()=>false,x,y)).toMatchObject({x:0,y:0});
  expect(a.margin(false,visits,open,138*TILE,y)).toMatchObject({x:0,y:0});
  expect(a.margin(false,visits,open,x,25*TILE)).toMatchObject({x:0,y:0});
  expect(a.margin(true,visits,open,x,y)).toMatchObject({x:0,y:0});
  expect(new AdjacentCells(h,true,true).margin(false,visits,open,TILE,y)).toMatchObject({x:-64,selected:{cloudHornFoot:false}});
  const disabled=new AdjacentCells(c,true,false).margin(false,visits,open,x,y);
  expect('selected' in disabled?disabled.selected?.cloudHornFoot:undefined).not.toBe(true);
  flags['design:west']=0;
  expect(a.margin(false,visits,open,x,y)).toMatchObject({x:0,y:0});
  a.update(false,visits,open,1984,30,480,270,x,y);
  const canvas={drawImage:vi.fn()};
  a.draw(canvas as unknown as CanvasRenderingContext2D,1984,30);
  expect(canvas.drawImage).not.toHaveBeenCalled();
});
