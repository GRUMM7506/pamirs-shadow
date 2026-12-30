import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {expeditionPamirGlacierArchitecture,GLACIER_STONE_BRACES,GLACIER_WALKWAY_MAST} from '../src/gfx/expedition-pamir-glacier';
import {paintScenery,type SceneGlow} from '../src/gfx/scenery';
import {pamirGlacier} from '../src/world/expedition-pamir-glacier';
import {parseRoom} from '../src/world/room';

function baked(room=pamirGlacier){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  const sample={
    fillStyle:'',
    fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});},
    save(){},restore(){},
  };
  paintScenery(sample as unknown as CanvasRenderingContext2D,{
    architecture:expeditionPamirGlacierArchitecture(room),zid:'pamir',seed:0,items:[],
  },glows);
  return {rects,glows};
}
const replace=(x:number,y:number,cell:string)=>{
  const rows=pamirGlacier.rows.map((r,i)=>i===y?r.slice(0,x)+cell+r.slice(x+1):r);
  return {...pamirGlacier,rows};
};

test('a single genuine cap-to-bank mast backs the visible mid-shaft walkway, not an inert rock pasted into the path',()=>{
  const {x,cap,bank,treads}=GLACIER_WALKWAY_MAST,{map}=parseRoom(pamirGlacier);
  const {rects,glows}=baked();
  const center=(x+.5)*TILE;
  expect([map.get(x,cap),map.get(x,bank)]).toEqual([T.SOLID,T.SOLID]);
  for(let y=cap+1;y<bank;y++)expect(map.get(x,y)).toBe(treads.some(f=>f===y)?T.ONEWAY:T.EMPTY);
  const mast=rects.find(r=>r.x===center-4&&r.color==='#2c2a36')!;
  expect([mast.y,mast.y+mast.h]).toEqual([(cap+1)*TILE-2,bank*TILE+1]);
  for(const f of treads){
    expect(rects.some(r=>r.x===center-10&&r.y===f*TILE+1&&r.color==='#373542')).toBe(true);
  }
  expect(glows).toEqual([]);
  const detached=baked(replace(x,bank,'.')).rects;
  expect(detached.some(r=>r.color==='#2c2a36')).toBe(false);
  const changedTread=baked(replace(x,40,'.')).rects;
  expect(changedTread.some(r=>r.color==='#2c2a36')).toBe(true);
  expect(changedTread.some(r=>r.x===center-10&&r.y===40*TILE+1&&r.color==='#373542')).toBe(false);
});

test('side flights only draw brackets on actual plank and bedrock pairs; the earlier lower shaft and exit mouth stay exact',()=>{
  const {map}=parseRoom(pamirGlacier),{rects}=baked();
  expect(GLACIER_STONE_BRACES.map(([,f])=>f)).toEqual([34,37,42,45,48,51,54,66,75,81,87,90,93,96]);
  for(const [x,f,s,y] of GLACIER_STONE_BRACES){
    expect(map.get(x,f),`tread ${x}/${f}`).toBe(T.ONEWAY);
    expect(map.get(s,y),`wall ${s}/${y}`).toBe(T.SOLID);
    const wall=(s+(s<x?1:0))*TILE;
    expect(rects.some(r=>r.x===wall-3&&r.y===Math.round((y+.45)*TILE)-9&&r.color==='#4b4d5a')).toBe(true);
  }
  for(let x=43;x<=46;x++)expect([map.get(x,99),map.get(x,101)]).toEqual([T.ONEWAY,T.EMPTY]);
  expect(rects.some(r=>r.color==='#333240'&&r.y>=94*TILE&&r.x<47*TILE&&r.x+r.w>43*TILE)).toBe(false);
  expect(expeditionPamirGlacierArchitecture({...pamirGlacier,x:6,h:1,footprint:undefined})).toBeUndefined();
});
