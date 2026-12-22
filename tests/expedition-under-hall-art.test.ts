import { describe, expect, it } from 'vitest';
import { TILE } from '../src/config';
import { expeditionUnderHallArchitecture } from '../src/gfx/expedition-under-hall';
import type { RoomDef } from '../src/world/room';
import { EXPEDITION } from '../src/world/expedition';

function example(): RoomDef {
  const rows = Array.from({length: 34}, () => '.'.repeat(120));
  rows[11] = '#'.repeat(44) + '.'.repeat(76);
  rows[14] = '.'.repeat(44) + '#'.repeat(40) + '.'.repeat(36);
  return { id:'x_hall', zone:'under', x:-10, y:20, w:4, h:2, footprint:['1111','1001'], secret:true, rows,
    ents:[{type:'save',x:20,y:10}] };
}
function ink(room: RoomDef) {
  const marks: {ink:string; x:number; y:number; w:number; h:number}[] = [];
  const clips: number[][] = [];
  const ctx = {
    fillStyle:'', save(){}, restore(){}, beginPath(){}, clip(){},
    rect(...rect:number[]){ clips.push(rect); },
    fillRect(x:number,y:number,w:number,h:number){ marks.push({ink:this.fillStyle,x,y,w,h}); },
  };
  expeditionUnderHallArchitecture(room)?.(ctx as unknown as CanvasRenderingContext2D);
  return {marks,clips};
}

describe('stable support marks in the authored Hall',()=>{
  it('paints in the occupied cells only, not a ghost mirror or the future face',()=>{
    const {marks,clips}=ink(example());
    expect(clips).toHaveLength(6);
    expect(clips).not.toContainEqual([30*TILE,17*TILE,30*TILE,17*TILE]);
    expect(marks.some(q=>q.ink==='#9b8985')).toBe(true);
    expect(marks.every(q=>q.y<17*TILE&&q.x<106*TILE)).toBe(true);
    expect(ink({...example(),footprint:['11']}).marks).toEqual([]);
  });

  it('seats each raised bench on the actual travel bank and draws stable fragments',()=>{
    const room = EXPEDITION.find(r=>r.id==='x_hall');
    expect(room).toBeDefined();
    const {marks}=ink(room!);
    const feet=marks.filter(q=>q.ink==='#65555c');
    expect(feet.map(q=>[q.x,q.y+q.h])).toEqual([47,50,58,62].map(x=>[(x+.5)*TILE-5,14*TILE]));
    expect(marks.filter(q=>q.ink==='#9b8985').length).toBeGreaterThanOrEqual(10);
    expect(marks.some(q=>q.ink==='#6c5960'&&q.y+q.h===11*TILE)).toBe(true);
    for (const [toe,y,wall] of [[17,14,19],[12,17,10],[16,20,19]] as const) {
      expect(room!.rows[y]![toe]).toBe('=');
      expect(room!.rows[y+1]![wall]).toBe('#');
      expect(marks.some(q=>q.ink==='#655762' && q.y===y*TILE+14 &&
        q.x===(wall+(wall<toe?1:0))*TILE-2 && q.w===4)).toBe(true);
    }
  });

  it('keeps the tea recess seated on real left and right feet and removes it over broken stone',()=>{
    const room=example();
    const {marks}=ink(room);
    expect(marks.filter(q=>q.ink==='#6c5960').map(q=>q.y+q.h)).toEqual([11*TILE,11*TILE]);
    room.rows[11]=room.rows[11]!.slice(0,18)+'.'+room.rows[11]!.slice(19);
    expect(ink(room).marks.some(q=>q.ink==='#6c5960')).toBe(false);
  });
});
