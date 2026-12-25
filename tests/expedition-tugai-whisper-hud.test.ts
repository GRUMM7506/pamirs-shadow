import {afterEach,expect,test,vi} from 'vitest';
import {MOVE,FRAME,SAFE_H,SAFE_W,setView} from '../src/config';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
import {defaultSettings} from '../src/game/settings';
import {drawHud} from '../src/ui/hud';
import {overlap,zoneAt,zoneCount} from '../src/ui/layout';
import {TouchControls} from '../src/ui/touch';
import {getRoom} from '../src/world/world';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>({get expedition(){return mode.expedition;},get atlas(){return mode.atlas;}}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
});
vi.mock('../src/ui/textcache',()=>({drawCached:()=>10}));
vi.mock('../src/ui/worldmap',()=>({drawRooms:()=>{}}));

function fixture(id:string){
  const save=newSave();save.abilities=['swim'];
  const settings=defaultSettings(),game={settings,input:{device:'keyboard'}} as unknown as Game;
  const p={id:'Play',game,save,def:getRoom(id)!,time:60,player:{x:200,y:150,body:{w:12,h:20},cx:206,cy:160,
      swimming:true,air:MOVE.airMax},cam:{x:0,y:0,zoom:1},map:{pw:480,ph:270},hp:5,maxHearts:5,light:0,
      has:(a:string)=>save.abilities.includes(a as never),rush:null} as unknown as Play;
  settings.minimap=false;Object.assign(game,{scene:p});
  const touch=new TouchControls(game,{} as HTMLCanvasElement);
  return {p,save,settings,touch};
}
type Fill={color:string,x:number,y:number,w:number,h:number};
function frame(p:Play){
  const fills:Fill[]=[],trans:{x:number,y:number}[]=[];
  const sink={fillStyle:'',globalAlpha:1,fillRect(x:number,y:number,w:number,h:number){fills.push({color:this.fillStyle,x,y,w,h});},
    translate(x:number,y:number){trans.push({x,y});}};
  const ctx=new Proxy(sink,{get:(t,k)=>Reflect.has(t,k)?Reflect.get(t,k):()=>{},set:(t,k,v)=>Reflect.set(t,k,v)});
  drawHud(ctx as unknown as CanvasRenderingContext2D,p);
  return {bubbles:fills.filter(f=>f.y===40&&f.w===3&&f.h===5),reserved:Array.from({length:zoneCount()},(_,i)=>({...zoneAt(i)})),trans};
}
const colors=(f:ReturnType<typeof frame>)=>f.bubbles.map(b=>b.color);
afterEach(()=>{mode.expedition=true;mode.atlas=false;setView(480,270);});


test('new exact authored Whisper draws full, critical and recovering oxygen then hides after dry recovery',()=>{
 const {p}=fixture('t_whisper');expect(colors(frame(p))).toEqual(Array(10).fill('#58e4fc'));
 p.player.air=60;expect(colors(frame(p))).toEqual(['#ff4867',...Array(9).fill('#39516a')]);
 p.player.swimming=false;expect(colors(frame(p))[0]).toBe('#ff4867');
 p.player.air=MOVE.airMax;expect(colors(frame(p))).toEqual([]);
});
test('only exact Whisper and actual owned swim get this new meter, original lake unchanged; Classic, Atlas and Rush cold',()=>{
 const {p,save}=fixture('t_whisper'),glass=p.def,lake=getRoom('l_cave')!;
 save.abilities=[];save.flags['ab:swim']=1;expect(colors(frame(p))).toEqual([]);
 save.abilities=['swim'];p.def={...glass,x:glass.x+1};expect(colors(frame(p))).toEqual([]);
 for(const id of ['t_swamp','t_reeds','t_oxbow']){p.def=getRoom(id)!;expect(colors(frame(p))).toEqual([]);}
 p.def=glass;mode.expedition=false;expect(colors(frame(p))).toEqual([]);mode.expedition=true;
 mode.atlas=true;expect(colors(frame(p))).toEqual([]);mode.atlas=false;Object.assign(p,{rush:{}});expect(colors(frame(p))).toEqual([]);p.rush=null;
 for(const air of [600,180,90,60,0]){p.player.air=air;p.def=glass;const a=frame(p);p.def=lake;const b=frame(p);expect(a.bubbles).toEqual(b.bubbles);}
});
test('actual touch reservations avoid the new Whisper gauge at narrow safe frame',()=>{
 const {p,settings,touch}=fixture('t_whisper');setView(480,270,60,15,30,20);settings.uiScale=1;settings.minimap=true;settings.touchSize=1.5;
 Object.assign(p.game.input,{device:'touch'});touch.active=true;const f=frame(p),[status,...other]=f.reserved;
 expect(f.trans[0]).toEqual({x:FRAME.il,y:FRAME.it});expect(status).toEqual({x:0,y:0,w:74,h:53});
 for(const b of f.bubbles){expect(b.x>=0&&b.x+b.w<=SAFE_W&&b.y+b.h<=SAFE_H).toBe(true);expect(other.some(z=>overlap(b.x,b.y,b.w,b.h,z.x,z.y,z.w,z.h))).toBe(false);}
 p.player.swimming=false;p.player.air=MOVE.airMax;expect(frame(p).reserved[0]?.h).toBe(42);
});
