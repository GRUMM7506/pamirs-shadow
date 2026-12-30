import { describe, expect, it } from 'vitest';
import { TILE } from '../src/config';
import { expeditionUnderStageArchitecture } from '../src/gfx/expedition-under-stage';
import { makeUnderStage } from '../src/world/expedition-under-stage';
import type { RoomDef } from '../src/world/room';

const stage = (): RoomDef => ({
  id:'x_stage', zone:'under', boss:'tigran', x:-6, y:20,
  w:4, h:2, footprint:['1111','0001'],
  rows:Array.from({ length:34 }, (_, y) => (y===3 || y>=15?'#':'.').repeat(120)),
});

function drawing(room:RoomDef): number[][] {
  const rectangles:number[][] = [];
  const ctx = { save() {}, restore() {}, fillRect(...rect:number[]) { rectangles.push(rect); } };
  expeditionUnderStageArchitecture(room)?.(ctx as unknown as CanvasRenderingContext2D);
  return rectangles;
}

describe('Expedition Stage back scenery',()=>{
  it('omits Classic and does not stretch the stage wings over the future lower cell',()=>{
    const room=stage();
    expect(expeditionUnderStageArchitecture({...room, footprint:undefined})).toBeUndefined();
    expect(expeditionUnderStageArchitecture({...room, id:'x_hall'})).toBeUndefined();
    const rects=drawing(room);
    expect(rects.length).toBeGreaterThan(250);
    expect(drawing(makeUnderStage(true)).length).toBeGreaterThan(250);
    expect(rects.every(([x,y,w,h]) => x>=0 && x+w<89*TILE && y>=4*TILE && y+h<=15*TILE && w>0 && h>0)).toBe(true);
  });

  it('does not paint a pier when its foot or ceiling is missing',()=>{
    const room=stage();
    const left=37*TILE;
    const pier=([x,y,w,h]:number[])=>x===left&&y===4*TILE&&w===16&&h===11*TILE;
    expect(drawing(room).some(pier)).toBe(true);
    for(const row of [3,15]){
      const rows=room.rows.slice();
      rows[row]=rows[row]!.slice(0,37)+'.'+rows[row]!.slice(38);
      expect(drawing({...room,rows}).some(pier)).toBe(false);
    }
  });
});
