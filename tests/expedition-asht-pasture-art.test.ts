import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Lamb,Ram,Sheep} from '../src/game/entities/flock';
import {CoinCache,Sign} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import type {AdjacentCells} from '../src/gfx/adjacent-cells';
import {PASTURE_CLAY,PASTURE_FELT,PASTURE_HOOF_TELL,PASTURE_LIP,PASTURE_PIN,PASTURE_POCKET_BACK,
  PASTURE_ROCK_BRACES,TRAIL_ROCK_LANDINGS} from '../src/gfx/expedition-asht-pasture';
import {CAMP_COPPER,expeditionAshtCampArchitecture} from '../src/gfx/expedition-asht-camp';
import {SALT_CRUST,SALT_PILE,expeditionAshtSaltArchitecture} from '../src/gfx/expedition-asht-salt';
import {TRAIL_SOCKET,TRAIL_WOOL} from '../src/gfx/expedition-asht-trail';
import {paintScenery,type SceneGlow,type ScenePlan} from '../src/gfx/scenery';
import * as tiles from '../src/gfx/tiles';
import {ASHT_PASTURE_FIELD_NOTE} from '../src/story/expedition-asht-pasture';
import {ASHT_PASTURE_LAYOUT as P,ASHT_PASTURE_PURSE,ASHT_PASTURE_ROOM} from '../src/world/asht-pasture-route';
import {ASHT_CAMP_LAYOUT as CAMP,ASHT_CAMP_ROOM} from '../src/world/asht-camp-route';
import {ASHT_SALT_ROOM} from '../src/world/asht-salt-route';
import {ASHT_TRAIL_ROOM} from '../src/world/asht-trail-route';
import {makeAshtPasture} from '../src/world/expedition-asht-pasture';
import {previewOpenings} from '../src/world/preview-passages';
import {putRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,
    apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly w:number,readonly h:number){this.data=new Uint8ClampedArray(w*h*4);}
  };
});

function load(id:string=ASHT_PASTURE_ROOM,x=113.5,f=28,lang:Lang='en',rush=false){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang},
    fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,newSave(),-1),b=p.player.body;
  if(rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>{},hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(id,{x:x*TILE-b.w/2,y:f*TILE-b.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),p.def.id+' x='+p.player.cx/TILE+' f='+p.player.bottom/TILE).toBe(true);
  };
  return {p,tick,until};
}
function frame(plan?:ScenePlan|null){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  const c={fillStyle:'',strokeStyle:'',globalAlpha:1,drawImage:vi.fn(),save(){},restore(){},translate(){},scale(){},
    beginPath(){},moveTo(){},lineTo(){},stroke(){},closePath(){},fill(){},ellipse(){},arc(){},
    fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});}};
  const canvas=c as unknown as CanvasRenderingContext2D;
  if(plan)paintScenery(canvas,plan,glows);
  return {canvas,drawImage:c.drawImage,rects,glows};
}
function active(p:Play){return frame((p as unknown as {scenery:ScenePlan|null}).scenery);}
function preview(p:Play,visited:readonly string[],camX:number,camY:number,x:number,y:number){
  const a=frame(),receiver=(p as unknown as {adjacent?:AdjacentCells}).adjacent,old=tiles.bakeRoom;
  const bake=vi.spyOn(tiles,'bakeRoom').mockImplementation((...args)=>{
    if(args[4])paintScenery(a.canvas,args[4],a.glows);
    return old(...args);
  });
  try{
    receiver?.update(false,[...visited],()=>true,camX,camY,32*TILE,18*TILE,x*TILE,y*TILE);
    receiver?.draw(a.canvas,camX,camY);return a;
  }finally{bake.mockRestore();}
}

test('actual dry scene separates safe landing, tended flock and hoof lane; all Pasture holds and Trail rocks are physical',()=>{
  const j=load(ASHT_PASTURE_ROOM,59.5,28,'tg'),a=active(j.p);
  const trail=load(ASHT_TRAIL_ROOM,4.5,28).p,ta=active(trail);
  for(const [x,f,r,b] of PASTURE_ROCK_BRACES){
    expect(j.p.map.get(x,f),`board ${x}/${f}`).toBe(T.ONEWAY);
    expect(j.p.map.get(r,b),`rock ${r}/${b}`).toBe(T.SOLID);
    expect(a.rects).toContainEqual({x:(x+.5)*TILE-5,y:f*TILE+2,w:10,h:3,color:PASTURE_PIN});
  }
  for(const [x,f] of TRAIL_ROCK_LANDINGS){
    expect(trail.map.get(x,f)).toBe(T.SOLID);expect(trail.map.get(x,f+1)).toBe(T.SOLID);
    expect(ta.rects.some(r=>r.color===PASTURE_LIP&&Math.abs(r.x-(x+.5)*TILE)<9&&r.y>=f*TILE-4&&r.y<f*TILE)).toBe(true);
  }
  expect(ta.rects.some(r=>r.color===TRAIL_WOOL)).toBe(true);
  expect(ta.rects.some(r=>r.color===TRAIL_SOCKET)).toBe(true);
  expect(a.rects.some(r=>r.color===PASTURE_LIP&&r.x>116*TILE&&r.y<28*TILE)).toBe(true);
  expect(a.rects.some(r=>r.color===PASTURE_FELT&&r.x>=55*TILE&&r.x<=61*TILE)).toBe(true);
  const worn=a.rects.filter(r=>r.color===PASTURE_CLAY);
  expect(worn.length).toBeGreaterThan(9);
  expect(worn.every(r=>r.y===31*TILE-3&&j.p.map.get(Math.floor(r.x/TILE),31)===T.SOLID)).toBe(true);
  expect(j.p.map.data.includes(T.WATER)).toBe(false);expect(a.glows).toEqual([]);
  const note=j.p.ents.find((e):e is Sign=>e instanceof Sign)!;
  expect(note.text).toBe(ASHT_PASTURE_FIELD_NOTE.textTg);expect(note.dir).toBeNull();
  expect(j.p.ents.filter(e=>e instanceof Sheep)).toHaveLength(P.sheep.length);
  expect(j.p.ents.find((e):e is Lamb=>e instanceof Lamb)?.id).toBe('pasture');
});

test('only the ordinary pair after both visits previews its dry lips; before discovery and from Pier nothing new appears',()=>{
  const trail=load(ASHT_TRAIL_ROOM,2.5,28).p,pasture=load().p;
  const v=[ASHT_TRAIL_ROOM,ASHT_PASTURE_ROOM],seenTrail=[ASHT_TRAIL_ROOM],seenPasture=[ASHT_PASTURE_ROOM];
  expect(previewOpenings(trail.def,pasture.def,-1,1)).toEqual([]);
  expect(previewOpenings(pasture.def,trail.def,4,1)).toEqual([]);
  expect(preview(trail,seenTrail,-4*TILE,18*TILE,.7,26.5).drawImage).not.toHaveBeenCalled();
  expect(preview(pasture,seenPasture,95*TILE,18*TILE,119.2,26.5).drawImage).not.toHaveBeenCalled();
  for(const scene of [preview(trail,v,-4*TILE,18*TILE,.7,26.5),preview(pasture,v,95*TILE,18*TILE,119.2,26.5)]){
    expect(scene.drawImage).toHaveBeenCalledTimes(1);
    expect(scene.rects.some(r=>r.color===PASTURE_LIP)).toBe(true);
    expect(scene.rects.some(r=>[PASTURE_FELT,PASTURE_POCKET_BACK,TRAIL_WOOL,TRAIL_SOCKET].includes(r.color))).toBe(false);
    expect(scene.glows).toEqual([]);
  }
  const pier=load('l_pier',31.75,11).p;
  expect(preview(pier,v,22*TILE,0,31.75,10).drawImage).not.toHaveBeenCalled();
  try{
    putRoom(makeAshtPasture(false));
    expect(preview(load(ASHT_TRAIL_ROOM,2.5,28).p,v,-4*TILE,18*TILE,.7,26.5).drawImage).not.toHaveBeenCalled();
  }finally{putRoom(pasture.def);}
});

test('the exact old +5 has no exterior visual or lamp after Camp and Orchard open; the unlinked form stays solid',()=>{
  const {p}=load(),a=active(p),[l,t,r,b]=P.blind;
  expect(a.rects.filter(r=>r.color===PASTURE_POCKET_BACK)).toEqual([
    {x:l*TILE,y:t*TILE,w:(r-l+1)*TILE,h:(b-t+1)*TILE,color:PASTURE_POCKET_BACK},
  ]);
  expect(a.rects.filter(q=>q.x<(r+1)*TILE&&q.x+q.w>l*TILE&&q.y<(b+1)*TILE&&q.y+q.h>t*TILE)
    .every(q=>[PASTURE_POCKET_BACK,'#3b2d21','#382b22'].includes(q.color))).toBe(true);
  const add=vi.spyOn(p.lightLayer,'add'),outside=frame();
  const purse=p.ents.find((e):e is CoinCache=>e instanceof CoinCache&&e.key===ASHT_PASTURE_PURSE)!;
  expect(purse.amount).toBe(5);
  purse.render(outside.canvas,p,purse.x,purse.y);purse.lights(p);
  expect(outside.drawImage).not.toHaveBeenCalled();expect(outside.rects).toEqual([]);expect(add).not.toHaveBeenCalled();
  const [x,topy,by]=P.camp;
  for(let y=topy;y<=by;y++)expect(p.map.get(x,y)).toBe(T.EMPTY);
  const [ol,or,y]=P.orchard;
  for(let tx=ol;tx<=or;tx++){
    expect(p.map.get(tx,y)).toBe(T.EMPTY);
    expect(makeAshtPasture(true,true).rows[y]![tx]).toBe('#');
  }
});

test('the Camp kettle stands on real dry stone beside Umed without adding a preview light',()=>{
  const [npc,feet]=CAMP.umed,x=npc+2,f=feet+1;
  const {p}=load(ASHT_CAMP_ROOM,npc+.5,f),a=active(p);
  const kettle=a.rects.filter(r=>r.color===CAMP_COPPER);
  expect(kettle).toEqual([{x:(x+.5)*TILE-4,y:f*TILE-14,w:7,h:2,color:CAMP_COPPER}]);
  for(let xx=x-1;xx<=x+1;xx++){
    expect(p.map.get(xx,f)).toBe(T.SOLID);
    expect(p.map.get(xx,f-1)).toBe(T.EMPTY);
  }
  expect(a.glows).toEqual([]);
  expect(expeditionAshtCampArchitecture({...p.def,footprint:['11','11']})).toBeUndefined();
  const rows=[...p.def.rows];
  rows[f]=rows[f]!.slice(0,x)+'.'+rows[f]!.slice(x+1);
  expect(expeditionAshtCampArchitecture({...p.def,rows})).toBeUndefined();
});

test('Camp and Pasture preview only their verified upper seam after mutual discovery',()=>{
  const camp=load(ASHT_CAMP_ROOM,57.5,11).p,pasture=load(ASHT_PASTURE_ROOM,2.5,11).p;
  const known=[ASHT_CAMP_ROOM,ASHT_PASTURE_ROOM];
  const campView=(v:readonly string[])=>preview(camp,v,32*TILE,0,59.2,9.5);
  const pastureView=(v:readonly string[])=>preview(pasture,v,-4*TILE,0,.7,9.5);
  expect(previewOpenings(camp.def,pasture.def,2,0)).toEqual([]);
  expect(previewOpenings(pasture.def,camp.def,-1,0)).toEqual([]);
  expect(campView([ASHT_CAMP_ROOM]).drawImage).not.toHaveBeenCalled();
  expect(pastureView([ASHT_PASTURE_ROOM]).drawImage).not.toHaveBeenCalled();
  for(const shot of [campView(known),pastureView(known)]){
    expect(shot.drawImage).toHaveBeenCalledTimes(1);
    expect(shot.rects.some(r=>r.color===CAMP_COPPER)).toBe(false);
    expect(shot.glows).toEqual([]);
  }
  expect(preview(camp,known,32*TILE,0,59.2,15).drawImage).not.toHaveBeenCalled();
  try{
    putRoom(makeAshtPasture(true,false));
    expect(preview(load(ASHT_CAMP_ROOM,57.5,11).p,known,32*TILE,0,59.2,9.5).drawImage).not.toHaveBeenCalled();
  }finally{putRoom(pasture.def);}
});

test('only the real ram wind-up scuffs its dry lane; early shelter, released charge and other modes receive no new cue',()=>{
  const j=load(ASHT_TRAIL_ROOM,7.5,28);
  j.until(()=>j.p.def.id===ASHT_PASTURE_ROOM,130,'left');j.tick(4);
  const r=j.p.ents.find((e):e is Ram=>e instanceof Ram)!;
  const traces=()=>{
    const a=frame();r.render(a.canvas,j.p,r.x,r.y);
    return a.rects.filter(p=>p.color===PASTURE_HOOF_TELL);
  };
  expect(r.state).toBe(0);expect(traces()).toEqual([]);
  j.until(()=>j.p.player.cx<=94.5*TILE,260,'left');j.tick(8);
  j.until(()=>r.state===1,130);
  expect(r.windup).toBeGreaterThan(10);
  const scuffs=traces();
  expect(scuffs.length).toBeGreaterThan(0);
  expect(scuffs.every(q=>q.y<31*TILE&&q.y>=31*TILE-4&&j.p.map.get(Math.floor(q.x/TILE),31)===T.SOLID)).toBe(true);
  try{
    mode.atlas=true;expect(traces()).toEqual([]);mode.atlas=false;
    mode.expedition=false;expect(traces()).toEqual([]);mode.expedition=true;
  }finally{mode.atlas=false;mode.expedition=true;}
  j.until(()=>r.state===2,40);
  expect(traces()).toEqual([]);
});


test('Oqsukon crust lies on real dry banks and mutual preview never gives early knowledge',()=>{
  const salt=load(ASHT_SALT_ROOM,87.5,28).p,camp=load(ASHT_CAMP_ROOM,2.5,11).p;
  const marks=active(salt).rects.filter(r=>r.color===SALT_CRUST);
  expect(marks.length).toBeGreaterThan(10);
  expect(marks.every(r=>salt.map.get(Math.floor(r.x/TILE),Math.ceil(r.y/TILE))===T.SOLID)).toBe(true);
  const piles=active(salt).rects.filter(r=>r.color===SALT_PILE);
  expect(piles).toHaveLength(8);
  for(const q of piles){
    const tx=Math.floor(q.x/TILE),t=Math.floor(q.y/TILE),b=Math.floor((q.y+q.h)/TILE);
    expect([T.SOLID,T.ONEWAY]).toContain(salt.map.get(tx,t));
    expect(salt.map.get(tx,b)).toBe(T.SOLID);
  }
  expect(piles.filter(q=>q.y>32*TILE).map(q=>Math.floor(q.x/TILE))).toEqual([44,50]);

  expect(expeditionAshtSaltArchitecture({...salt.def,footprint:['111','111','111']})).toBeUndefined();
  const known=[ASHT_CAMP_ROOM,ASHT_SALT_ROOM];
  const fromCamp=(v:readonly string[])=>preview(camp,v,-4*TILE,0,.7,9.5);
  const fromSalt=(v:readonly string[])=>preview(salt,v,65*TILE,18*TILE,89.2,26.5);
  expect(previewOpenings(camp.def,salt.def,-1,0)).toEqual([]);
  expect(previewOpenings(salt.def,camp.def,3,1)).toEqual([]);
  expect(fromCamp([ASHT_CAMP_ROOM]).drawImage).not.toHaveBeenCalled();
  expect(fromSalt([ASHT_SALT_ROOM]).drawImage).not.toHaveBeenCalled();
  const viewIntoSalt=fromCamp(known);
  for(const shot of [viewIntoSalt,fromSalt(known)]){
    expect(shot.drawImage).toHaveBeenCalledTimes(1);expect(shot.glows).toEqual([]);
    expect(shot.rects.some(r=>r.color===CAMP_COPPER)).toBe(false);
  }
  expect(viewIntoSalt.rects.some(r=>r.color===SALT_CRUST)).toBe(true);
});
