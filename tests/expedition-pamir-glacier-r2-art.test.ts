import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {expeditionPamirGlacierArchitecture,GLACIER_STONE_BRACES} from '../src/gfx/expedition-pamir-glacier';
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
  expect(glows).toEqual([]);
  return rects;
}

test('each visible lower tread has an actual granite socket, while the shared Ice seam stays physically and visually clear',()=>{
  const {map}=parseRoom(pamirGlacier);
  const rects=baked();
  const arrival=GLACIER_STONE_BRACES.filter(([,f])=>[87,90,93,96].includes(f));
  expect(arrival.map(([,f])=>f)).toEqual([87,90,93,96]);
  for(const [x,f,s,y] of arrival){
    expect(map.get(x,f)).toBe(T.ONEWAY);
    expect(map.get(s,y)).toBe(T.SOLID);
    const wall=(s+(s<x?1:0))*TILE;
    expect(rects.some(r=>r.x===wall-3&&r.y===Math.round((y+.45)*TILE)-9&&r.color==='#4b4d5a')).toBe(true);
  }
  for(let x=43;x<=46;x++){
    expect(map.get(x,99)).toBe(T.ONEWAY);
    expect(map.get(x,101)).toBe(T.EMPTY);
  }
  expect(rects.some(r=>r.color==='#333240'&&r.y>=94*TILE&&r.x<47*TILE&&r.x+r.w>43*TILE)).toBe(false);
  expect(GLACIER_STONE_BRACES.some(([x,f,s,y])=>x===23&&f===37&&map.get(x,f)===T.ONEWAY&&map.get(s,y)===T.SOLID)).toBe(true);
});

test('taking away a measured footing drops its painted brace rather than implying a fake support',()=>{
  const old=pamirGlacier.rows[99]!;
  const room={...pamirGlacier,rows:pamirGlacier.rows.map((r,y)=>y===99?old.slice(0,49)+'.'+old.slice(50):r)};
  const paint=baked(room);
  const socket=49*TILE-3,y=Math.round(99.45*TILE)-9;
  expect(paint.some(r=>r.x===socket&&r.y===y&&r.color==='#4b4d5a')).toBe(false);
  expect(expeditionPamirGlacierArchitecture({...room,x:6,h:1,footprint:undefined})).toBeUndefined();
});
