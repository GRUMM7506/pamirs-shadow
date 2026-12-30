import {expect,test} from 'vitest';
import {createHash} from 'node:crypto';
import {Ribbon} from '../src/gfx/cloth';

type Call=readonly unknown[];
function capture(back:number,pattern?:boolean,white=false){
  const ribbon=new Ribbon(),calls:Call[]=[],stack:Array<[number,string,number]>=[];
  const c={globalAlpha:.84,fillStyle:'',strokeStyle:'',lineWidth:1,beginPath(){calls.push(['begin']);},moveTo(x:number,y:number){calls.push(['m',x,y]);},lineTo(x:number,y:number){calls.push(['l',x,y]);},quadraticCurveTo(...v:number[]){calls.push(['q',...v]);},closePath(){calls.push(['close']);},fill(){calls.push(['fill',this.fillStyle,this.globalAlpha]);},stroke(){calls.push(['stroke',this.strokeStyle,this.lineWidth,this.globalAlpha]);},save(){stack.push([this.globalAlpha,this.strokeStyle,this.lineWidth]);calls.push(['save']);},restore(){const s=stack.pop()!;[this.globalAlpha,this.strokeStyle,this.lineWidth]=s;calls.push(['restore']);}};
  for(let i=0;i<9;i++)ribbon.update(back,i/2,-i/8,.3,false);
  const ctx=c as unknown as CanvasRenderingContext2D;
  ribbon.render(ctx,100,80,back,.6,124,white?'#ffffff':'#a16b59',white?'#ffffff':'#704b4c',white?'#ffffff':'#222833',white?undefined:'#bf9981',pattern);
  const main=calls.slice();calls.length=0;
  ribbon.renderLift(ctx,'#a16b59','#704b4c',pattern);
  return {main,lift:calls};
}
const digest=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');

test('Legacy/default and explicit false Ribbon calls are identical to accepted 200, in both directions and white hit path',()=>{
  for(const back of [-1,1])expect(capture(back,false)).toEqual(capture(back));
  expect(digest(capture(1,false))).toBe('1a78b7e632d520aba30f4f2b15e660a0229c7ea899291ec5814f34928f242456');
  expect(digest(capture(-1,false))).toBe('fa68d292519957d9ee80c49b0d1b5e7ec5f167e2b157a0b729a0989a12724f0c');
  expect(digest(capture(1,false,true))).toBe('a58a2991e6cefc4d664cca9f4f480107d989e5fb9ac3d999a65dfe95e5eae285');
});
test('Earned scarf adds exactly two woven strokes inside original geometry, preserves previous calls and both directions',()=>{
  for(const back of [-1,1]){
    const old=capture(back,false),earned=capture(back,true);
    for(const key of ['main','lift'] as const){
      expect(earned[key].slice(0,old[key].length)).toEqual(old[key]);
      const added=earned[key].slice(old[key].length);
      expect(added.filter(k=>k[0]==='stroke')).toEqual([['stroke','#d9cfb3',.7,.84],['stroke','#9bb8c5',.7,.84]]);
      expect(added.filter(k=>k[0]==='m'||k[0]==='l').every(k=>Math.abs(Number(k[1])-100)<13&&Math.abs(Number(k[2])-80)<13)).toBe(true);
    }
  }
});
