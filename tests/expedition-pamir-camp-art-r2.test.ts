import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {CAMP_LOWER_BRACES,CAMP_ROOF_BRACES,CAMP_SHELTER_LADDERS,drawCampSamovar,expeditionPamirCampArchitecture} from '../src/gfx/expedition-pamir-camp';
import {expeditionPamirPeakArchitecture,PEAK_CAMP_BRACES} from '../src/gfx/expedition-pamir-peak';
import {paintScenery,type SceneGlow} from '../src/gfx/scenery';
import {pamirCamp} from '../src/world/expedition-pamir-camp';
import {makePamirPeak} from '../src/world/expedition-pamir-peak';
import {parseRoom} from '../src/world/room';

function spy(){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  let balance=0;
  const sample={
    fillStyle:'',strokeStyle:'',lineWidth:1,
    fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});},
    beginPath(){},moveTo(){},lineTo(){},stroke(){},save(){balance++;},restore(){balance--;},
  };
  return {c:sample as unknown as CanvasRenderingContext2D,rects,glows,balance:()=>balance};
}

test('Camp mid and upper bands meet real rock, leaving the alternate west pocket and bottom aperture untouched',()=>{
  const {map}=parseRoom(pamirCamp),a=spy();
  paintScenery(a.c,{zid:'pamir',seed:0,items:[],architecture:expeditionPamirCampArchitecture(pamirCamp)},a.glows);
  expect(a.balance()).toBe(0);
  expect(a.glows).toEqual([]);
  for(const data of [...CAMP_LOWER_BRACES,...CAMP_ROOF_BRACES]){
    expect(map.get(data.x,data.deck)).toBe(T.ONEWAY);
    expect(map.get(data.socket,data.rock)).toBe(T.SOLID);
    const x=data.socket*TILE-2,y=Math.round((data.rock+.48)*TILE)-4;
    expect(a.rects.some(r=>r.x===x&&r.y===y&&r.color==='#555463')).toBe(true);
  }
  for(const data of CAMP_SHELTER_LADDERS){
    expect(map.get(data.x,data.foot)).toBe(T.SOLID);
    expect(data.treads.every(t=>map.get(data.x,t)===T.ONEWAY)).toBe(true);
    const x=(data.x+.5)*TILE-3;
    expect(a.rects.some(r=>r.x===x&&r.y+r.h===data.foot*TILE&&r.color==='#3d3845')).toBe(true);
  }
  expect(a.rects.some(r=>r.x<8*TILE&&r.y>=40*TILE)).toBe(false);
  for(let x=13;x<=16;x++)expect(map.get(x,50)).toBe(T.EMPTY);
});

test('the procedural brass samovar fits wholly below the f35 traversable shelf in every steam frame',()=>{
  const {map}=parseRoom(pamirCamp),floor=38*TILE;
  expect(map.get(18,35)).toBe(T.ONEWAY);
  for(let frame=0;frame<90;frame++){
    const a=spy();drawCampSamovar(a.c,18.5*TILE,floor,frame);
    expect(a.rects.length).toBeGreaterThan(18);
    expect(a.rects.every(r=>r.y>35*TILE&&r.y+r.h<=floor)).toBe(true);
  }
});

test('late Peak stairs have mounted clamps on actual stone only when the Camp end is physically paired',()=>{
  const paired=makePamirPeak(true,true,true),bare=makePamirPeak(true,false,true);
  const {map}=parseRoom(paired),a=spy(),b=spy();
  expeditionPamirPeakArchitecture(paired)!(a.c,a.glows);
  expeditionPamirPeakArchitecture(bare)!(b.c,b.glows);
  for(const [tile,f,socket,rock] of PEAK_CAMP_BRACES){
    expect(map.get(tile,f)).toBe(T.ONEWAY);
    expect(map.get(socket,rock)).toBe(T.SOLID);
    const x=(socket+(socket<tile?1:0))*TILE-2,y=Math.round((rock+.45)*TILE)-4;
    expect(a.rects.some(r=>r.x===x&&r.y===y&&r.color==='#55545f')).toBe(true);
  }
  expect(b.rects.some(r=>r.color==='#55545f')).toBe(false);
  expect(a.glows).toEqual(b.glows);
  expect(a.balance()).toBe(0);
});
