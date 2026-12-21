import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {expeditionPamirRoadArchitecture} from '../src/gfx/expedition-pamir-road';
import {paintScenery,type SceneGlow} from '../src/gfx/scenery';
import {pamirRoad} from '../src/world/expedition-pamir-road';
import {parseRoom,type RoomDef} from '../src/world/room';

type Rect={x:number;y:number;w:number;h:number;color:string};
const at=(x:number,y:number)=>[Math.round(x*TILE),Math.round(y*TILE)] as const;
function render(room=pamirRoad){
  const architecture=expeditionPamirRoadArchitecture(room);
  const rects:Rect[]=[],path:([number,number])[]=[],polygons:([number,number])[][]=[];
  let canvasDepth=0;
  const sample={
    fillStyle:'',
    fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});},
    beginPath(){path.length=0;},
    moveTo(x:number,y:number){path.push([x,y]);},
    lineTo(x:number,y:number){path.push([x,y]);},
    closePath(){},
    fill(){polygons.push([...path]);},
    save(){canvasDepth++;},
    restore(){canvasDepth--;},
  };
  const ctx=sample as unknown as CanvasRenderingContext2D;
  const glows:SceneGlow[]=[];
  paintScenery(ctx,{architecture,zid:'pamir',seed:0,items:[]},glows);
  expect(canvasDepth).toBe(0);
  expect(glows).toEqual([]);
  return {rects,polygons,at(x:number,y:number){
    const [px,py]=at(x,y);
    return rects.filter(r=>px>=r.x&&px<r.x+r.w&&py>=r.y&&py<r.y+r.h);
  }};
}

test('actual floating snowblock is backed from the underside to solid lower ground without extending across the route',()=>{
  const {map}=parseRoom(pamirRoad);
  const b=render();
  for(const [drawX,tileX] of [[46.15,46],[48.45,48]] as const){
    expect(map.get(tileX,21)).toBe(T.SOLID);
    expect(map.get(tileX,27)).toBe(T.SOLID);
    for(let y=22;y<27;y++) expect(map.get(tileX,y)).toBe(T.EMPTY);
    expect(b.at(drawX,21.9).length).toBeGreaterThan(0);
    for(let y=22;y<27;y++) expect(b.at(drawX,y+.5).some(r=>r.color==='#292730')).toBe(true);
    expect(b.at(drawX,26.9).length).toBeGreaterThan(0);
  }
  expect(b.at(41.5,23.6)).toEqual([]);
  expect(b.at(45,20)).toEqual([]);
  expect(b.at(49.6,23)).toEqual([]);
  expect(b.at(54,26.1)).toEqual([]); // original truck silhouette and road stay unobstructed
});

test('all pocket sky pixels gain subdued backing while the fake jamb stays unchanged and the native cavity remains walkable',()=>{
  const {map}=parseRoom(pamirRoad);
  const b=render();
  for(let y=29;y<32;y++)for(let x=43;x<59;x++){
    expect(b.at(x+.3,y+.3).some(r=>r.color==='#161e2d')).toBe(true);
    if(x<56)expect(map.get(x,y)).toBe(x<45?T.FAKE:T.EMPTY);
  }
  expect(b.polygons).toHaveLength(3);
  expect(b.at(42.9,31.5)).toEqual([]);
  expect(b.at(57.8,26)).toEqual([]);
  expect(b.at(45.5,25.8)).toEqual([]);
  expect(map.get(49,32)).toBe(T.SOLID);
});

test('art does not apply to Classic, other rooms or anchors removed in an edited authored room',()=>{
  const classic:RoomDef={...pamirRoad,x:-1,y:7,w:1,h:1,footprint:undefined};
  expect(expeditionPamirRoadArchitecture(classic)).toBeUndefined();
  expect(expeditionPamirRoadArchitecture({...pamirRoad,id:'p_kishlak'})).toBeUndefined();
  const rows=pamirRoad.rows.map((r,y)=>y===27?r.slice(0,43)+'.'.repeat(16)+r.slice(59):r);
  expect(render({...pamirRoad,rows}).rects).toEqual([]);
});
