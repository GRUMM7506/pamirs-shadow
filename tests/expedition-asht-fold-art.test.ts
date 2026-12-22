import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {expeditionAshtFoldApron,expeditionAshtFoldArchitecture,FOLD_HINGE,FOLD_POCKET_BACK,
  FOLD_SHELF_FOOT,FOLD_TEA_COPPER,isAshtFoldPreviewPair} from '../src/gfx/expedition-asht-fold';
import {EXPEDITION} from '../src/world/expedition';
import {previewOpenings} from '../src/world/preview-passages';

const find=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
function record(paint:((c:CanvasRenderingContext2D)=>void)|undefined){
  const marks:{x:number;y:number;w:number;h:number;color:string}[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    marks.push({x,y,w,h,color:this.fillStyle});
  }};
  paint?.(c as unknown as CanvasRenderingContext2D);
  return marks;
}
test('the Fold supports run into real stone and the teaware stands on the dry deck',()=>{
  const fold=find('a_fold'),marks=record(expeditionAshtFoldArchitecture(fold));
  const hinges=marks.filter(r=>r.color===FOLD_HINGE);
  expect(hinges).toHaveLength(16);
  for(const m of hinges){
    const x=Math.floor(m.x/TILE);
    expect(fold.rows[3]![x]).toBe('#');
    expect(fold.rows[15]![x]).toBe('#');
  }
  expect(marks.filter(m=>m.color===FOLD_TEA_COPPER)).toHaveLength(2);
  expect(marks.filter(m=>m.color===FOLD_SHELF_FOOT)).toEqual([22,27].map(x=>{
    expect(fold.rows[12]![x]).toBe('=');
    expect(fold.rows[15]![x]).toBe('#');
    return {x:(x+.5)*TILE-5,y:15*TILE-4,w:11,h:4,color:FOLD_SHELF_FOOT};
  }));
  const matte=marks.filter(m=>m.color===FOLD_POCKET_BACK);
  expect(matte).toHaveLength(21);
  expect(matte.every(m=>fold.rows[m.y/TILE]![m.x/TILE]==='?'&&m.w===TILE&&m.h===TILE)).toBe(true);
  expect(expeditionAshtFoldArchitecture({...fold,footprint:undefined})).toBeUndefined();
});

test('both orchard views show only a dry apron, not tea, arena, or hidden rewards',()=>{
  const fold=find('a_fold'),orchard=find('a_orchard');
  expect(isAshtFoldPreviewPair(orchard,fold,-1,0)).toBe(true);
  expect(isAshtFoldPreviewPair(fold,orchard,4,0)).toBe(true);
  expect(isAshtFoldPreviewPair(fold,orchard,4,1)).toBe(false);
  expect(previewOpenings(orchard,fold,-1,0)).toEqual([]);
  expect(previewOpenings(fold,orchard,4,0)).toEqual([]);
  for(const [room,from,dx,x] of [[fold,orchard,-1,119],[orchard,fold,1,-1]] as const){
    const fromI=dx===-1?-1:4;
    expect(previewOpenings(from,{...room,secret:false},fromI,0)).toEqual([6,7,8,9].map(y=>({
      verticalTravel:false,gates:[],x:dx===-1?-1:119,y,w:2,h:2,
    })));
    const apron=record(expeditionAshtFoldApron(room,from,dx));
    expect(apron.length).toBeGreaterThan(0);
    expect(apron.every(r=>r.y>=11*TILE-3&&r.y<11*TILE&&Math.abs(r.x/TILE-x)<8))
      .toBe(true);
  }
  expect(expeditionAshtFoldApron(fold,orchard,1)).toBeUndefined();
});
