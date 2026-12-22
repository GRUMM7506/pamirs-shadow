import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { beachSpyApronArchitecture } from '../src/gfx/expedition-spyglass';
import { makeBeachOverlook } from '../src/world/expedition-beach-overlook';
import { SPY_LAYOUT } from '../src/world/spy-route';

test('Spy apron supports land on exposed real stone and never alter old Beach art',()=>{
  const active=makeBeachOverlook(true,true,true,true);
  let baseDraws=0;
  const base=()=>{baseDraws++;};
  expect(beachSpyApronArchitecture(makeBeachOverlook(true,true,true,false),base)).toBe(base);
  expect(beachSpyApronArchitecture({...active,id:'l_wheel'},base)).toBe(base);
  const calls:[number,number,number,number][]=[];
  const ctx={save(){},restore(){},fillRect(...args:[number,number,number,number]){calls.push(args);}} as unknown as CanvasRenderingContext2D;
  const [l,r,f]=SPY_LAYOUT.beach.step, floor=SPY_LAYOUT.beach.beach[2]+1;
  beachSpyApronArchitecture(active,base)(ctx,[]);
  expect(baseDraws).toBe(1);
  expect(calls.length).toBeGreaterThan(14);
  expect(calls.every(([x,y,w,h])=>x>=l*TILE-1&&x+w<=(r+1)*TILE+1&&y>=f*TILE&&y+h<=floor*TILE)).toBe(true);
  expect(calls.filter(([,y,w,h])=>w===10&&y+h===floor*TILE)).toHaveLength(2);
  const noFoot={...active,rows:[...active.rows]};
  noFoot.rows[floor]=active.rows[floor]!.slice(0,l)+'.'+active.rows[floor]!.slice(l+1);
  expect(beachSpyApronArchitecture(noFoot,base)).toBe(base);
});
