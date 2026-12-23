import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {spoorArchitecture,spoorHoof} from '../src/gfx/expedition-spoor';
import {makeTugaiSpoor} from '../src/world/expedition-tugai-spoor';
import {makeWillow} from '../src/world/expedition-willow';
import {SPOOR_LAYOUT as S} from '../src/world/spoor-route';

function capture(run:(c:CanvasRenderingContext2D)=>void){
  const ink:{x:number;y:number;w:number;h:number;color:string}[]=[];
  const canvas={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    ink.push({x,y,w,h,color:canvas.fillStyle});
  }};
  run(canvas as unknown as CanvasRenderingContext2D);
  return ink;
}

test('Fresh west-facing hooves push wet clods east; worn reverse prints have no sharp clod or graphic arrow',()=>{
  const fresh=capture(c=>spoorHoof(c,40,10,-1,true));
  const old=capture(c=>spoorHoof(c,40,10,1,false));
  const clods=fresh.filter(i=>['#ad8d63','#8c7452','#a2845f','#bea078','#827052','#997656'].includes(i.color));
  expect(clods).toHaveLength(6);
  expect(clods.every(i=>i.x>=45)).toBe(true);
  expect(fresh.some(i=>i.x<=33&&i.color==='#443b2e')).toBe(true);
  expect(old.some(i=>i.x+i.w-1>=47&&i.color==='#575143')).toBe(true);
  expect(old.some(i=>clods.some(clod=>clod.color===i.color))).toBe(false);
});

test('Actual dry Spoor and pairs paint only nearby shelves, never behind the plug or an unbuilt seam',()=>{
  const spoor=makeTugaiSpoor(true),willow=makeWillow(true,true,true);
  const archive=vi.fn(),glows:never[]=[];
  const scene=capture(c=>spoorArchitecture(spoor,spoor,willow,archive)?.(c,glows));
  expect(archive).not.toHaveBeenCalled();
  expect(glows).toEqual([]);
  expect(scene.some(i=>i.color==='#ad8d63'&&i.y<(S.track[1]+1)*TILE)).toBe(true);
  const [sx,sy]=S.sketch;
  expect(scene.some(i=>i.x>=sx*TILE&&i.x<(sx+1)*TILE&&i.y>=sy*TILE&&i.y<(sy+1)*TILE)).toBe(false);
  expect(scene.every(i=>i.x>=TILE)).toBe(true);
  for(const [x,t,b] of [S.net,S.waves]){
    for(let y=t;y<=b;y++)expect(spoor.rows[y]?.[x]).toBe('#');
  }
  const base=vi.fn();
  const joined=capture(c=>spoorArchitecture(willow,spoor,willow,base)?.(c,glows));
  expect(base).toHaveBeenCalledOnce();
  expect(joined.length).toBeGreaterThan(0);
  expect(joined.every(i=>i.x>=TILE&&i.x+i.w<11*TILE)).toBe(true);
  const closedWillow=makeWillow(true,true,false);
  expect(spoorArchitecture(closedWillow,spoor,closedWillow,base)).toBe(base);
  const closedSpoor=makeTugaiSpoor(false);
  expect(spoorArchitecture(willow,closedSpoor,willow,base)).toBe(base);
});
