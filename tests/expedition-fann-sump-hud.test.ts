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

for(const id of ['k_sump','k_bellows']){
  test(id+' draws full/declining/recovering native oxygen HUD then hides it',()=>{
    const {p}=fixture(id);
    expect(colors(frame(p))).toEqual(Array(10).fill('#58e4fc'));
    p.player.air=120;expect(colors(frame(p))).toEqual(['#ffbc51','#ffbc51',...Array(8).fill('#39516a')]);
    p.player.air=60;expect(colors(frame(p))).toEqual(['#ff4867',...Array(9).fill('#39516a')]);
    p.player.swimming=false;expect(colors(frame(p))[0]).toBe('#ff4867');
    p.player.air=MOVE.airMax;expect(colors(frame(p))).toEqual([]);
  });
}

test('new HUD does not affect unrelated rooms, unlinked/fake definitions, false Swim, Classic, Atlas or Rush',()=>{
  const {p,save}=fixture('k_sump');const sump=p.def;const bellows=getRoom('k_bellows')!;
  save.abilities=[];save.flags['ab:swim']=1;
  expect(colors(frame(p))).toEqual([]);
  save.abilities=['swim'];
  p.def={...sump,x:sump.x+1};expect(colors(frame(p))).toEqual([]);
  p.def={...bellows,rows:bellows.rows.map((r,y)=>y===50?r.replace(/~/g,'#'):r)};
  expect(colors(frame(p))).toEqual([]);
  p.def=getRoom('k_siphon')!;expect(p.def.zone).not.toBe('lake');expect(colors(frame(p))).toEqual([]);
  for(const def of [sump,bellows]){
    p.def=def;mode.expedition=false;expect(colors(frame(p))).toEqual([]);
    mode.expedition=true;mode.atlas=true;expect(colors(frame(p))).toEqual([]);
    mode.atlas=false;Object.assign(p,{rush:{}});expect(colors(frame(p))).toEqual([]);
    p.rush=null;
  }
});

test('unchanged lake oxygen meter renders exact same pixels as new meter',()=>{
  const {p}=fixture('k_sump'),sump=p.def;
  const lake=getRoom('l_cave')?.zone==='lake'?getRoom('l_cave')!:getRoom('l_guide_inlet')!;
  expect(lake.zone).toBe('lake');
  for(const air of [600,180,90,60,0]){
    p.player.air=air;p.def=sump;const a=frame(p);
    p.def=lake;const b=frame(p);
    expect(a.bubbles).toEqual(b.bubbles);expect(a.reserved[0]).toEqual(b.reserved[0]);
  }
});

test('real touch control reservations avoid status gauge on a narrow safe frame',()=>{
  const {p,settings,touch}=fixture('k_sump');
  setView(480,270,60,15,30,20);
  settings.uiScale=1;settings.minimap=true;settings.touchSize=1.5;
  Object.assign(p.game.input,{device:'touch'});touch.active=true;
  const f=frame(p),[status,...other]=f.reserved;
  expect(f.trans[0]).toEqual({x:FRAME.il,y:FRAME.it});
  expect(status).toEqual({x:0,y:0,w:74,h:53});
  expect(other.length).toBeGreaterThan(3);
  for(const b of f.bubbles){
    expect(b.x>=0&&b.x+b.w<=SAFE_W&&b.y+b.h<=SAFE_H).toBe(true);
    expect(other.some(z=>overlap(b.x,b.y,b.w,b.h,z.x,z.y,z.w,z.h))).toBe(false);
  }
  p.player.swimming=false;p.player.air=MOVE.airMax;
  expect(frame(p).reserved[0]?.h).toBe(42);
});

test('linked Pipe and the new Siphon west shaft share the oxygen gauge, not other Siphon pools or modes',()=>{
  const {p,save,settings,touch}=fixture('k_pipe'),pipe=p.def,siphon=getRoom('k_siphon')!;
  const lake=getRoom('l_cave')!;
  setView(480,270,60,15,30,20);settings.minimap=true;settings.touchSize=1.5;
  Object.assign(p.game.input,{device:'touch'});touch.active=true;
  for(const def of [pipe,siphon]){
    p.def=def;Object.assign(p.player,{cx:14.5*16,cy:48*16,swimming:true,air:600});
    const full=frame(p);expect(colors(full)).toEqual(Array(10).fill('#58e4fc'));
    expect(full.reserved[0]).toEqual({x:0,y:0,w:74,h:53});
    for(const b of full.bubbles)expect(full.reserved.slice(1).some(z=>overlap(b.x,b.y,b.w,b.h,z.x,z.y,z.w,z.h))).toBe(false);
    p.player.air=60;expect(colors(frame(p))[0]).toBe('#ff4867');
    p.player.swimming=false;expect(colors(frame(p))[0]).toBe('#ff4867');
    p.player.air=600;expect(colors(frame(p))).toEqual([]);
    p.player.swimming=true;save.abilities=[];save.flags['ab:swim']=1;expect(colors(frame(p))).toEqual([]);save.abilities=['swim'];
    mode.expedition=false;expect(colors(frame(p))).toEqual([]);mode.expedition=true;
    mode.atlas=true;expect(colors(frame(p))).toEqual([]);mode.atlas=false;
    Object.assign(p,{rush:{}});expect(colors(frame(p))).toEqual([]);p.rush=null;
  }
  Object.assign(p.player,{cx:70*16,cy:13*16});expect(colors(frame(p))).toEqual([]);
  Object.assign(p.player,{cx:14.5*16,cy:48*16});p.def={...siphon,rows:siphon.rows.map((r,y)=>y===50?r.replace(/~/g,'#'):r)};
  expect(colors(frame(p))).toEqual([]);
  p.def=lake;expect(colors(frame(p))).toEqual(Array(10).fill('#58e4fc'));
});
