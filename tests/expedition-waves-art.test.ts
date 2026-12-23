import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {drawWavesTrialPattern,wavesArchitecture} from '../src/gfx/expedition-waves';
import {WAVES_PATTERN} from '../src/story/expedition-waves';
import {makeTugaiSpoor} from '../src/world/expedition-tugai-spoor';
import {makeTugaiWaves} from '../src/world/expedition-tugai-waves';
import {WAVES_LAYOUT as W} from '../src/world/waves-route';

function frame(draw:(ctx:CanvasRenderingContext2D)=>void){
  const out:{x:number;y:number;w:number;h:number;ink:string}[]=[];
  const canvas={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){
    out.push({x,y,w,h,ink:canvas.fillStyle});
  }};
  draw(canvas as unknown as CanvasRenderingContext2D);
  return out;
}

test('Pattern is absent before verified completion and after an invalid or off-room receipt',()=>{
  const waves=makeTugaiWaves(true);
  const draw=(flags:Record<string,number>,r=waves)=>
    frame(c=>drawWavesTrialPattern(c,r,{flags},0,0));
  for(const value of [0,-1,NaN,Infinity]){
    expect(draw({[WAVES_PATTERN]:value})).toEqual([]);
  }
  expect(draw({})).toEqual([]);
  const [x,y]=W.pattern;
  const seen=draw({[WAVES_PATTERN]:1});
  expect(seen.some(i=>i.ink==='#d0ad73')).toBe(true);
  expect(seen.every(i=>Math.abs(i.x-(x+.5)*TILE)<=12&&i.y<(y+1)*TILE)).toBe(true);
  const noFoot={...waves,rows:waves.rows.map((r,j)=>j===y+1?r.slice(0,x)+'.'+r.slice(x+1):r)};
  expect(draw({[WAVES_PATTERN]:1},noFoot)).toEqual([]);
  expect(draw({[WAVES_PATTERN]:1},makeTugaiSpoor(true,true))).toEqual([]);
});

test('Only supported dry and wet surfaces get painted; Net and standalone side remain dark',()=>{
  const waves=makeTugaiWaves(true),spoor=makeTugaiSpoor(true,true),base=vi.fn(),glows:never[]=[];
  const terrain=frame(c=>wavesArchitecture(waves,waves,spoor,base)?.(c,glows));
  expect(base).not.toHaveBeenCalled();
  expect(terrain.some(i=>i.ink==='#d0ad73')).toBe(false);
  expect(glows).toEqual([]);
  expect(terrain.some(i=>i.ink==='#998661')).toBe(true);
  expect(terrain.some(i=>i.ink==='#88876b')).toBe(true);
  const [l,y,r]=W.underpass.wet;
  const wet=terrain.filter(i=>i.ink==='#3d6056'||i.ink==='#5d7360');
  expect(wet.length).toBe((r-l+1)*2);
  expect(wet.every(i=>waves.rows[y]?.[Math.floor(i.x/TILE)]==='~')).toBe(true);
  const [nl,nr,row]=W.net;
  for(let x=nl;x<=nr;x++)expect(waves.rows[row]?.[x]).toBe('#');
  const apron=frame(c=>wavesArchitecture(spoor,waves,spoor,base)?.(c,glows));
  expect(base).toHaveBeenCalledOnce();
  expect(apron.length).toBeGreaterThan(0);
  expect(wavesArchitecture(spoor,makeTugaiWaves(false),spoor,base)).toBe(base);
});
