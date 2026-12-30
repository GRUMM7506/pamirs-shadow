import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {ExitMark,Whisper} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {keepRootsDropVeil,Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {AdjacentCells} from '../src/gfx/adjacent-cells';
import {bakeRoom,type RoomLayers} from '../src/gfx/tiles';
import {UNDER_DROP_LEGACY_PASS,underDropSeamKey} from '../src/story/expedition-under-drop-receipt';
import {drawRooms,known,MAP_SECRET,roomInfos} from '../src/ui/worldmap';
import {ROOTS_PURSE,ROOTS_SECRET} from '../src/world/fann-roots';
import {previewOpenings} from '../src/world/preview-passages';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {ROOTS_DROP_FACE,UNDER_DROP_LAYOUT} from '../src/world/under-drop-route';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.mock('../src/gfx/atlas',async original=>({...await original<typeof import('../src/gfx/atlas')>(),drawSprite:vi.fn()}));
const noop=vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
  return sink as () => void;
});
const seam='pass:k_root|x_drop@y19,-345';
type Save=ReturnType<typeof newSave>;
function run(s=newSave(),room='k_root',entry:'save'|'start'|[number,number]=[134.5,48]){
  const input=new Input(),game={input,settings:{lang:'en',shake:false,vibrate:false},setScene:vi.fn(),fadeTo:(_f:number,cb:()=>void)=>cb()} as unknown as Game;
  const p=new Play(game,s,-1),saved:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>saved.push(deserialize(serialize(s))),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,typeof entry==='string'?entry:{x:entry[0]*TILE-p.player.body.w/2,y:entry[1]*TILE-p.player.body.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const foot=()=>p.player.bottom/TILE;
  const status=()=>JSON.stringify([p.def.id,p.player.cx/TILE,foot(),p.hp,s.flags,s.collected]);
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
  };
  return {s,p,saved,tick,foot,until};
}

function mapSeam(p:Play):number {
  const hits:number[][]=[];
  const c={fillStyle:'',fillRect(...args:number[]){
    if(this.fillStyle===MAP_SECRET&&args.join(',')==='-231,378,3,4')hits.push(args);
  }};
  drawRooms(c as unknown as CanvasRenderingContext2D,p,0,0,20,20,0,false);
  return hits.length;
}

test('the two true FAKE faces are neither map doors, previews nor Light/Sense targets before the first descent',()=>{
  const s=newSave();s.abilities=['light'];s.amulets=['sense'];s.equipped=['sense'];
  s.flags['map:under']=1;s.flags['map:secrets']=1;s.flags[seam]=-1;s.flags[UNDER_DROP_LEGACY_PASS]=-1;
  const j=run(s),p=j.p,roots=p.def,drop=getRoom('x_drop')!;
  const sparks=vi.spyOn(p.parts,'spawn');
  expect(p.perk('sense')).toBe(true);
  expect(underDropSeamKey(roots,drop)).toBe(seam);
  expect(roomInfos().get('k_root')!.hidden.filter(d=>d.to==='x_drop').map(d=>d.key)).toEqual([seam]);
  expect(roomInfos().get('x_drop')!.hidden.filter(d=>d.to==='k_root').map(d=>d.key)).toEqual([seam]);
  expect(roomInfos().get('k_root')!.doors.some(d=>d.to==='x_drop')).toBe(false);
  expect(roomInfos().get('x_drop')!.doors.some(d=>d.to==='k_root')).toBe(false);
  expect(known(p,drop)).toBeNull();
  expect(mapSeam(p)).toBe(0);
  expect(previewOpenings(roots,drop,4,3)).toEqual([]);
  expect(previewOpenings(drop,roots,1,-1)).toEqual([]);
  const adjacent=new AdjacentCells(roots,true,true);
  expect(adjacent.margin(false,['k_root','x_drop'],()=>true,134.5*TILE,47*TILE)).toEqual({x:0,y:0});
  expect(p.ents.find(e=>e instanceof Whisper||e instanceof ExitMark&&e.to==='x_drop')).toBeUndefined();
  j.tick(25,'light');
  expect([p.def.id,j.foot(),s.visited.includes('x_drop'),s.flags[seam],p.fakeAlpha]).toEqual(['k_root',48,false,-1,1]);
  const strip=(g:RoomLayers['glows'][number])=>g.x>=133*TILE&&g.x<137*TILE&&g.y>=49*TILE;
  const before=bakeRoom(p.map,p.def.zone,p.room.back,p.def.x*31+p.def.y*17,Reflect.get(p,'scenery')).glows;
  // Regression evidence: the ordinary crystal floor pass would plant two luminous
  // mushrooms on the hidden floor. Authoring removes these, not neighboring lights.
  expect(before.filter(strip).map(g=>[g.x,g.y])).toEqual([[2167.5,796],[2183.5,796]]);
  expect(p.layers.glows).toEqual(before.filter(g=>!strip(g)));
  const sense=sparks.mock.calls.filter(args=>args[5]==='#7dffb0');
  // The neighboring old cache still emits its historical up-right guess. Once
  // that exact receipt is present there is nothing left for Sense to point to.
  expect(sense.length).toBeGreaterThan(0);
  expect(sense.every(args=>args[2]>0&&args[3]<0)).toBe(true);
  s.collected.push(ROOTS_SECRET);
  sparks.mockClear();j.tick(25,'light');
  expect(sparks.mock.calls.some(args=>args[5]==='#7dffb0')).toBe(false);
});

test('real Down+Jump persists one qualified mark and the post-discovery return does not replace it',()=>{
  const s=newSave(),j=run(s);j.tick(8);
  j.tick(1,'down','jump');
  j.until(()=>j.p.def.id==='x_drop',50);
  j.tick(10);
  expect([j.foot(),s.flags[seam],s.flags[UNDER_DROP_LEGACY_PASS],s.collected,s.coins,j.p.hp]).toEqual([2,1,undefined,[],0,5]);
  expect(j.saved.some(ss=>ss.flags[seam]===1&&ss.visited.includes('x_drop'))).toBe(true);
  expect(mapSeam(j.p)).toBe(2);
  // An upgraded but valid imported positive receipt must not be rewritten on return.
  s.flags[seam]=2;
  j.tick(2);j.until(()=>j.p.def.id==='k_root',60,'jump');j.tick(22);
  j.until(()=>j.p.player.onGround,25);
  expect([46,48]).toContain(j.foot());
  expect([j.p.hp,s.flags[seam],s.collected]).toEqual([5,2,[]]);
},20000);

test('old raw address through Continue is safe; old true keys and legitimate past discovery remain usable',()=>{
  const blank=newSave();blank.room=blank.saveId='x_drop';blank.flags[SOGD_PUBLIC]=1;
  blank.flags[seam]=-1;blank.flags[UNDER_DROP_LEGACY_PASS]=-1;
  blank.collected=[ROOTS_SECRET,ROOTS_PURSE];
  const j=run(deserialize(serialize(blank)),'x_drop','save');j.tick(6);
  expect([j.p.def.id,j.foot(),j.s.flags[seam],j.s.visited.includes('x_drop'),j.s.collected]).toEqual(['k_root',28,-1,false,[ROOTS_SECRET,ROOTS_PURSE]]);
  expect(mapSeam(j.p)).toBe(0);
  for(const k of [seam,UNDER_DROP_LEGACY_PASS]){
    const old=deserialize(serialize(blank));old.flags[k]=1;
    const found=run(old,'x_drop','save');found.tick(7);
    expect([found.p.def.id,found.foot(),found.p.player.onGround,found.p.hp]).toEqual(['x_drop',UNDER_DROP_LAYOUT.start[1]+1,true,5]);
    expect(old.flags[k]).toBe(1);expect(old.flags[k===seam?UNDER_DROP_LEGACY_PASS:seam]).toBe(-1);
    expect(mapSeam(found.p)).toBeGreaterThan(0);
  }
  const oldVisit=deserialize(serialize(blank));oldVisit.visited=['x_drop'];
  const visited=run(oldVisit,'x_drop','save');
  expect(visited.p.def.id).toBe('x_drop');
  expect(mapSeam(visited.p)).toBe(0); // visited room is not the passage mark
});

test('the old Roots purse still pays +30 once without disclosing the new way; only its own fade exposes it',()=>{
  const j=run(newSave(),'k_root',[137.75,45]);j.tick(5);
  j.until(()=>j.s.collected.includes(ROOTS_PURSE),90,'right');
  expect([j.p.def.id,j.s.coins,j.s.flags[seam],j.s.visited.includes('x_drop')]).toEqual(['k_root',30,undefined,false]);
  expect(j.s.collected).toEqual(expect.arrayContaining([ROOTS_SECRET,ROOTS_PURSE]));
  expect(j.p.fakeAlpha).toBeLessThan(0.99);
  expect(mapSeam(j.p)).toBe(0);
  // Reproduce the actual authored Play.render order after walking into the old cache.
  const draws:Array<{a:number;rect:unknown[]}>=[];
  const fake={width:j.p.map.pw,height:j.p.map.ph} as HTMLCanvasElement;
  j.p.layers={...j.p.layers,fake};
  const c={globalAlpha:1,drawImage(img:unknown,...rect:unknown[]){if(img===fake)draws.push({a:this.globalAlpha,rect});}};
  const ctx=new Proxy(c,{get:(t,key)=>Reflect.has(t,key)?Reflect.get(t,key):noop}) as unknown as CanvasRenderingContext2D;
  j.p.cam.snap(j.p.player.cx,j.p.player.cy);
  for(const e of j.p.ents)vi.spyOn(e,'render').mockImplementation(()=>{});
  vi.spyOn(j.p.heroView,'render').mockImplementation(()=>{});
  j.p.render(ctx,1);
  const fade=draws.findIndex(d=>d.a===j.p.fakeAlpha&&d.rect.length===8);
  const opaque=draws.findIndex(d=>d.a===1&&d.rect[0]===133*TILE&&d.rect[1]===50*TILE&&d.rect[2]===4*TILE&&d.rect[3]===TILE);
  expect(fade).toBeGreaterThanOrEqual(0);expect(opaque).toBeGreaterThan(fade);
  const reloaded=run(deserialize(serialize(j.saved.at(-1)!)),'k_root',[137.75,45]);
  reloaded.tick(50,'right');
  expect([reloaded.s.coins,reloaded.s.flags[seam]]).toEqual([30,undefined]);
});

test('veil overdraw uses only the existing clipped pixels at full opacity, never hides the intentional descent',()=>{
  const fake={} as HTMLCanvasElement;
  const drawImage=vi.fn();
  const ctx={drawImage,globalAlpha:1} as unknown as CanvasRenderingContext2D;
  const [l,r,f]=ROOTS_DROP_FACE,x=l*TILE,y=f*TILE;
  const outside={x:139*TILE,y:43*TILE,w:12,h:20};
  keepRootsDropVeil(ctx,fake,outside,x+6,y-20);
  expect(drawImage).toHaveBeenCalledExactlyOnceWith(fake,x+6,y,(r-l+1)*TILE-6,TILE,0,20,(r-l+1)*TILE-6,TILE);
  drawImage.mockClear();
  keepRootsDropVeil(ctx,fake,{...outside,x:x+10,y:y-6},x,y-10);
  keepRootsDropVeil(ctx,fake,outside,x+100,y);
  expect(drawImage).not.toHaveBeenCalled();
});

test('when a face is mismatched it is not the physical authored secret, and Classic pass semantics are not modified',()=>{
  const root=getRoom('k_root')!,drop=getRoom('x_drop')!;
  const rs=[...root.rows];
  const [l,,f]=ROOTS_DROP_FACE;
  rs[f]=rs[f]!.slice(0,l)+'#'+rs[f]!.slice(l+1);
  expect(underDropSeamKey({...root,rows:rs},drop)).toBeUndefined();
  const j=run(newSave());
  expect([j.p.map.get(l,f),j.p.map.get(l,f-1)]).toEqual([T.FAKE,T.EMPTY]);
  try{
    mode.expedition=false;
    j.s.flags[seam]=1;
    expect(mapSeam(j.p)).toBe(1); // stock exact stored passage, unrelated data unchanged
  }finally{mode.expedition=true;}
});
