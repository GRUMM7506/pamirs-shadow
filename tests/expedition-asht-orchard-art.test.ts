import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {drawOrchardKnees,expeditionAshtOrchardArchitecture,isAshtOrchardPreviewPair,ORCHARD_BRACE_PIN,ORCHARD_FRUIT,ORCHARD_KNEES,ORCHARD_MATTE,ORCHARD_ROOT,ORCHARD_SPUR_KNEES,ORCHARD_TRAY} from '../src/gfx/expedition-asht-orchard';
import {EXPEDITION} from '../src/world/expedition';
import {previewOpenings} from '../src/world/preview-passages';
import {CELL_H,type RoomDef} from '../src/world/room';

const room=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
function layer(r:RoomDef){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    rects.push({x,y,w,h,color:this.fillStyle});
  }};
  expeditionAshtOrchardArchitecture(r)?.(c as unknown as CanvasRenderingContext2D);
  return rects;
}

test('the authored orchard roots fruit trees and the drying tray on real stone; only its actual fake tiles get a dark backing',()=>{
  const orchard=room('a_orchard'),rects=layer(orchard),row=43;
  const roots=rects.filter(r=>r.color===ORCHARD_ROOT&&r.y===row*TILE-2&&r.w===19);
  expect(roots.length).toBeGreaterThanOrEqual(2);
  for(const r of roots){
    const x=Math.floor((r.x+9)/TILE);
    expect(orchard.rows[row]![x]).toBe('#');
    expect(orchard.rows[row-1]![x]).toBe('.');
  }
  expect(rects.some(r=>r.color===ORCHARD_FRUIT)).toBe(true);
  const tray=rects.find(r=>r.color===ORCHARD_TRAY)!;
  const lx=Math.floor(tray.x/TILE),rx=Math.floor((tray.x+tray.w-1)/TILE);
  expect(orchard.rows[row]!.slice(lx,rx+1)).toMatch(/^#+$/);
  const mattes=rects.filter(r=>r.color===ORCHARD_MATTE);
  const actual=orchard.rows.reduce((n,row)=>n+(row.match(/\?/g)?.length??0),0);
  expect(actual).toBeGreaterThan(0);
  expect(mattes).toHaveLength(actual);
  expect(mattes.every(r=>r.w===TILE&&r.h===TILE&&orchard.rows[r.y/TILE]![r.x/TILE]==='?')).toBe(true);
  expect(layer({...orchard,footprint:undefined})).toEqual([]);
});
test('the hidden art preview accepts only the real reciprocal Pasture mouth, never either promised future face',()=>{
  const orchard=room('a_orchard'),pasture=room('a_pasture'),crown=room('l_crown');
  expect(previewOpenings(pasture,orchard,1,-1)).toEqual([]);
  expect(previewOpenings(orchard,pasture,0,3)).toEqual([]);
  expect(isAshtOrchardPreviewPair(pasture,orchard,1,-1)).toBe(true);
  expect(isAshtOrchardPreviewPair(orchard,pasture,0,3)).toBe(true);
  // The preview uses overlapping two-tile windows across a four-tile mouth.
  expect(previewOpenings(pasture,{...orchard,secret:false},1,-1)).toEqual([43,44,45].map(x=>({
    verticalTravel:true,gates:[],x,y:-1,w:2,h:2,
  })));
  expect(previewOpenings(orchard,{...pasture,secret:false},0,3)).toEqual([13,14,15].map(x=>({
    verticalTravel:true,gates:[],x,y:50,w:2,h:2,
  })));
  expect(isAshtOrchardPreviewPair(orchard,crown,3,0)).toBe(false);
  const rows=[...orchard.rows],y=CELL_H*orchard.h-1;
  rows[y]=rows[y]!.slice(0,13)+'#'+rows[y]!.slice(14);
  expect(isAshtOrchardPreviewPair(pasture,{...orchard,rows},1,-1)).toBe(false);
});

test('every roof-spur and orchard stair support ties a real plank to real bedrock',()=>{
  for(const [id,knees] of [['a_pasture',ORCHARD_SPUR_KNEES],['a_orchard',ORCHARD_KNEES]] as const){
    const r=room(id);
    const pins:{x:number;y:number}[]=[];
    const painter={fillStyle:'',fillRect(x:number,y:number){
      if(this.fillStyle===ORCHARD_BRACE_PIN)pins.push({x,y});
    }};
    drawOrchardKnees(painter as unknown as CanvasRenderingContext2D,r,knees);
    expect(pins).toEqual(knees.map(([x,f,kx,ky])=>{
      expect(r.rows[f]![x]).toBe('=');
      expect(r.rows[ky]![kx]).toBe('#');
      return {x:(x+.5)*TILE-5,y:f*TILE+2};
    }));
  }
});
