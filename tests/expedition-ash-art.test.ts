import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {ashArchitecture} from '../src/gfx/expedition-ash';
import {ASH_GATE,ASH_LAYOUT as A} from '../src/world/ash-route';
import {CLAY_LAYOUT} from '../src/world/clay-route';
import {makeAsh} from '../src/world/expedition-ash';
import {makeClay} from '../src/world/expedition-clay';

function frame(draw:(c:CanvasRenderingContext2D)=>void){
  const ink:{color:string;x:number;y:number;w:number;h:number}[]=[];
  const canvas={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    ink.push({color:canvas.fillStyle,x,y,w,h});
  }};
  draw(canvas as unknown as CanvasRenderingContext2D);
  return ink;
}

test('The cold workshop makes soot, debris and ash readable without painting sample faces, a fake exit or lights',()=>{
  const ash=makeAsh(true),clay=makeClay(true,true,true),base=vi.fn(),glows:never[]=[];
  const paint=frame(c=>ashArchitecture(ash,ash,clay,base)?.(c,glows));
  expect(base).not.toHaveBeenCalled();
  expect(glows).toEqual([]);
  expect(paint.some(z=>z.color==='#433c3a')).toBe(true);
  expect(paint.some(z=>z.color==='#999188')).toBe(true);
  expect(paint.some(z=>z.color==='#5b4c41')).toBe(true);
  for(const [x,y] of [A.charred,A.shard])expect(paint.some(z=>
    z.x<(x+1)*TILE&&z.x+z.w>x*TILE&&z.y<y*TILE+8&&z.y+z.h>y*TILE)).toBe(false);
  expect(paint.every(z=>z.x>=TILE&&z.x+z.w<57*TILE)).toBe(true);
  expect(paint.some(z=>z.color==='#ab967e'&&z.y>=16*TILE)).toBe(true);
});

test('Both actual public faces must exist; Clay upper braces mount to real cheeks and its native floor',()=>{
  const ash=makeAsh(true),clay=makeClay(true,true,true),base=vi.fn(),glows:never[]=[];
  const trim=frame(c=>ashArchitecture(clay,ash,clay,base)?.(c,glows));
  expect(base).toHaveBeenCalledOnce();
  expect(glows).toEqual([]);
  const [left,right]=A.clay.clay,[top]=A.clayTreads,f=CLAY_LAYOUT.matrix[1]+1;
  expect(clay.rows[top-1]?.[left-1]).toBe('#');
  expect(clay.rows[top-1]?.[right+1]).toBe('#');
  expect(trim.filter(z=>z.color==='#ab967e')).toHaveLength(2);
  expect(trim.some(z=>z.color==='#55463d'&&z.y+z.h>f*TILE&&z.x>=right*TILE)).toBe(true);
  expect(trim.every(z=>z.x>=42*TILE&&z.x+z.w<49*TILE)).toBe(true);
  expect(ashArchitecture(clay,makeAsh(false),clay,base)).toBe(base);
  expect(ashArchitecture(clay,{...ash,ents:ash.ents?.filter(e=>e.flag!==ASH_GATE)},clay,base)).toBe(base);
});
