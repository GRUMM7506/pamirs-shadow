import {createHash} from 'node:crypto';
import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {hasGlyph,textWidth,wrapText} from '../src/gfx/font';
import {clothDescentWayfinding,cisternDryWayfinding} from '../src/gfx/sogd-workshop-wayfinding';
import {clothVaultArchitecture} from '../src/gfx/expedition-cloth';
import {cisternArchitecture} from '../src/gfx/expedition-cistern';
import type {SceneGlow} from '../src/gfx/scenery';
import {cloth} from '../src/world/expedition-cloth';
import {cistern} from '../src/world/expedition-cistern';
import type {RoomDef} from '../src/world/room';

type Mark={x:number;y:number;w:number;h:number;ink:string};
type Painter=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
function draw(p:Painter|undefined){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const noCopy=(r:RoomDef)=>r.ents?.map(e=>Object.fromEntries(Object.entries(e).filter(([k])=>!['text','textTg','textEn'].includes(k))));
function replace(r:RoomDef,x:number,y:number,v:string):RoomDef{
  const rows=[...r.rows];rows[y]=rows[y]!.slice(0,x)+v+rows[y]!.slice(x+1);
  return {...r,rows};
}
function dryMarks(r:RoomDef,marks:Mark[]){
  expect(marks.length).toBeGreaterThan(50);
  for(const {x,y,w,h} of marks){
    expect(w>0&&h>0).toBe(true);
    for(let ty=Math.floor(y/TILE);ty<=Math.floor((y+h-1)/TILE);ty++){
      for(let tx=Math.floor(x/TILE);tx<=Math.floor((x+w-1)/TILE);tx++)
        expect(r.rows[ty]?.[tx],`${r.id}: ${tx},${ty}`).toBe('.');
    }
  }
}

test('R28 exact old geometry and all non-copy entity fields, including the public hatch, testimony, hopper and heart',()=>{
  expect(hash(cloth.rows)).toBe('9bbdfcb64dd4156e5118bd98314b7224c00fa385556e57248637c8e66f77f4d3');
  expect(hash(cistern.rows)).toBe('0aa2ae0b19acd431a21fa69399254851f65eec024c9dcafbafbe253122805f5f');
  expect(hash(noCopy(cloth))).toBe('273fa58fd288ab95bdfc96d4af077161b626baebf9df984017058435c6871e91');
  expect(hash(noCopy(cistern))).toBe('5f6f19b5d2756dc84b876f5d65b03a75ad2fa68c09e60f8c04a0d4acc1c9e19e');
});

test('Dye-shop sample has distinct patterned face and coarsely stitched reverse at a real rack; no marks down through the witness or solid wall',()=>{
  const p=clothDescentWayfinding(cloth);
  expect(p).toBeDefined();
  const {marks,lights}=draw(p);
  dryMarks(cloth,marks);
  expect(lights).toEqual([]);
  expect(marks.some(m=>m.ink==='#916461'&&m.x>=33*TILE&&m.x<35.25*TILE)).toBe(true);
  expect(marks.some(m=>m.ink==='#6f6970'&&m.x>=35.25*TILE&&m.x<37.25*TILE)).toBe(true);
  expect(marks.some(m=>m.ink==='#b59b82'&&m.x>=35.25*TILE&&m.w===5&&m.h===2)).toBe(true);
  expect(marks.every(m=>m.y<11*TILE||m.x>=28*TILE&&m.x+m.w<=29*TILE&&m.y+m.h<23*TILE)).toBe(true);
  const whole=draw(clothVaultArchitecture(cloth));
  expect(whole.marks).toEqual(expect.arrayContaining(marks));
  expect(whole.lights).toHaveLength(7);
});

test('Dry cistern deposit and joinery confined to the real tank and board rim, no false light/flow or lower reward marker',()=>{
  const p=cisternDryWayfinding(cistern);
  expect(p).toBeDefined();
  const {marks,lights}=draw(p);
  dryMarks(cistern,marks);
  expect(lights).toEqual([]);
  expect(marks.some(m=>m.ink==='#b2a08a'&&m.y>=12*TILE&&m.h>8)).toBe(true);
  expect(marks.some(m=>m.ink==='#b2a08a'&&m.y>=14*TILE&&m.h===1)).toBe(true);
  expect(marks.some(m=>m.ink==='#c09a75'&&m.y===11*TILE-3)).toBe(true);
  expect(marks.every(m=>m.x>=28*TILE&&m.x+m.w<=44*TILE&&m.y+m.h<=15*TILE)).toBe(true);
  const whole=draw(cisternArchitecture(cistern));
  expect(whole.marks).toEqual(expect.arrayContaining(marks));
  expect(whole.lights).toHaveLength(4);
});

test('No room-ID-only route cue: loss of actual work steps, dry tank or authored memory mount disables new cue; Classic-size and wrong footprints excluded',()=>{
  for(const r of [replace(cloth,24,14,'#'),replace(cloth,35,9,'#'),replace(cloth,28,18,'#'),
    {...cloth,ents:cloth.ents?.filter(e=>e.type!=='sogdMemory')},
    {...cloth,w:1,h:1},{...cloth,footprint:['111','001']}])
    expect(clothDescentWayfinding(r)).toBeUndefined();
  for(const r of [replace(cistern,33,13,'~'),replace(cistern,29,13,'#'),replace(cistern,30,11,'.'),
    replace(cistern,75,23,'#'),{...cistern,w:1,h:1},{...cistern,footprint:['111','100']}])
    expect(cisternDryWayfinding(r)).toBeUndefined();
  expect(cisternDryWayfinding(cloth)).toBeUndefined();
  expect(clothDescentWayfinding(cistern)).toBeUndefined();
});

test('Both automatic room signs describe physical evidence, never the stance, input recipe or actual sewn testimony; RU/TG/EN glyphs and line limits',()=>{
  const sample=cloth.ents?.find(e=>e.type==='sign'&&e.x===30&&e.y===10);
  const basin=cistern.ents?.find(e=>e.type==='sign'&&e.x===44&&e.y===10);
  expect(sample).toMatchObject({text:expect.stringContaining('Изнанку ткани'),textTg:expect.stringContaining('Пушти матоъ'),textEn:expect.stringContaining('reverse of the cloth')});
  expect(basin).toMatchObject({text:expect.stringContaining('водосбор сухой'),textTg:expect.stringContaining('хушканд'),textEn:expect.stringContaining('dry now')});
  for(const s of [sample,basin])for(const copy of [s?.text,s?.textTg,s?.textEn]){
    if(typeof copy!=='string')throw new Error('Missing translated observation');
    expect([...copy].filter(ch=>!hasGlyph(ch))).toEqual([]);
    const rows=wrapText(copy,170);
    expect(rows.length).toBeLessThanOrEqual(5);
    expect(rows.every(row=>textWidth(row)<=170)).toBe(true);
    expect(copy).not.toMatch(/встань|слева|заперли|\{.*\}|биист|аз чап|маҳкам|stand|left of|locked us|hold Light/iu);
  }
});
