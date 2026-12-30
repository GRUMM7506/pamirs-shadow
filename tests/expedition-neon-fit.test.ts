import { expect, test } from 'vitest';
import { TILE } from '../src/config';
import { drawNeonFittings, drawFittedNeonFace, neonFit } from '../src/gfx/expedition-neon-fit';
import { textWidth, type TextOpts } from '../src/gfx/font';
import { EXPEDITION } from '../src/world/expedition';

const room=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
const market=room('c_market'),shrine=room('c_shrine'),booth=room('c_last_call');
function frame(){
  const blocks:{x:number;y:number;w:number;h:number;ink:string}[]=[],words:{s:string;x:number;y:number;o:TextOpts}[]=[];
  const c={fillStyle:'',fillRect(this:{fillStyle:string},x:number,y:number,w:number,h:number){blocks.push({x,y,w,h,ink:this.fillStyle});}} as unknown as CanvasRenderingContext2D;
  const text=(_c:CanvasRenderingContext2D,s:string,x:number,y:number,o:TextOpts={})=>{words.push({s,x,y,o});return textWidth(s);};
  return {c,blocks,words,text};
}

test('the three corrected neon signs are selected only at their actual authored geometry',()=>{
  expect(neonFit(market,2,3,6,'ПЕРЕУЛОК')).toBe('alleyPlaque');
  expect(neonFit(market,24,6,4,'МЕВА')).toBe('fruitSign');
  expect(neonFit(shrine,8,10,4,'БОД')).toBe('windFascia');
  expect(neonFit(room('c_tower'),20,11,3,'ТОК')).toBeUndefined();
  expect(neonFit({...market,id:'custom'},2,3,6,'ПЕРЕУЛОК')).toBeUndefined();
  const rows=[...market.rows];rows[3]=rows[3]!.slice(0,2)+'.'+rows[3]!.slice(3);
  expect(neonFit({...market,rows},2,3,6,'ПЕРЕУЛОК')).toBeUndefined();
  expect(neonFit({...market,ents:market.ents!.filter(e=>e.type!=='gate')},2,3,6,'ПЕРЕУЛОК')).toBeUndefined();
});

test('complete plaque fits unobstructed beside the west gate and has no glowing platform lip',()=>{
  const f=frame(); const old=structuredClone(market);
  drawNeonFittings(f.c,market,f.text);
  expect(f.words).toHaveLength(1);const w=f.words[0]!;
  expect(w.s).toBe('ПЕРЕУЛОК');
  expect(w.x-textWidth(w.s)/2).toBeGreaterThan(2*TILE);
  expect(w.x+textWidth(w.s)/2).toBeLessThan(5*TILE-1);
  const plate=f.blocks.filter(b=>b.x<5*TILE);
  expect(plate.length).toBeGreaterThan(4);
  for(const b of plate){
    expect(b.x).toBeGreaterThanOrEqual(2*TILE);expect(b.x+b.w).toBeLessThanOrEqual(5*TILE);
    expect(b.y).toBeGreaterThanOrEqual(6*TILE);expect(b.y+b.h).toBeLessThan(8*TILE);
    for(let y=Math.floor(b.y/TILE);y<=Math.floor((b.y+b.h-1)/TILE);y++)
      for(let x=Math.floor(b.x/TILE);x<=Math.floor((b.x+b.w-1)/TILE);x++)expect(market.rows[y]?.[x]).toBe('.');
  }
  expect(market).toEqual(old);
});

test('fruit sign paint changes only the lip when appropriate',()=>{
  const f=frame(),off=frame();
  drawFittedNeonFace(f.c,'fruitSign',20,30,4*TILE,'МЕВА','#ff5577',true,f.text);
  drawFittedNeonFace(off.c,'fruitSign',20,30,4*TILE,'МЕВА','#ff5577',false,off.text);
  expect(f.blocks.filter(b=>b.ink==='#ff5577')).toEqual([{x:20,y:30,w:4*TILE,h:2,ink:'#ff5577'}]);
  expect(off.blocks.some(b=>b.ink==='#ff5577')).toBe(false);
  expect(f.words[0]!.o.color).not.toEqual(off.words[0]!.o.color);

});

test('wind fascia starts after the old overlapping tread and the shutter bracket is strictly a back fitting',()=>{
  const f=frame();drawFittedNeonFace(f.c,'windFascia',8*TILE,10*TILE,4*TILE,'БОД','#76d7c9',true,f.text);
  expect(f.blocks.every(b=>b.x>=9*TILE && b.x+b.w<=12*TILE)).toBe(true);
  expect(f.blocks.some(b=>b.y===10*TILE && b.x===9*TILE && b.w===3*TILE)).toBe(true);
  const b=frame(),old=structuredClone(booth);drawNeonFittings(b.c,booth,b.text);
  expect(b.blocks.length).toBeGreaterThan(10);
  expect(b.blocks.every(m=>m.x>40*TILE && m.x+m.w<42*TILE && m.y>=23*TILE && m.y+m.h<=28*TILE)).toBe(true);
  expect(b.words).toEqual([]);expect(booth).toEqual(old);
});
