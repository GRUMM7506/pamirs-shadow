import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {SavePoint} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,HISOR_GUARDIANS,newSave,serialize} from '../src/game/save';
import {AdjacentCells} from '../src/gfx/adjacent-cells';
import {hasGlyph} from '../src/gfx/font';
import {UNDER_STAGE_WIN,UNDER_STAGE_WORDS,underStageWon} from '../src/story/expedition-under-stage';
import {underStageCheckpoint,underStageLinked} from '../src/story/expedition-under-stage-progress';
import {drawRooms,known,MAP_DOOR,roomInfos,travelStops} from '../src/ui/worldmap';
import {hisorSixWon} from '../src/world/expedition-hisor-gate';
import {previewOpenings} from '../src/world/preview-passages';
import {UNDER} from '../src/world/rooms/under';
import {UNDER_STAGE_LAYOUT as S,isAuthoredUnderStage} from '../src/world/under-stage-route';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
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
});

function run(s=newSave(),room='x_hall',entry:'save'|[number,number]=[116.5,11]){
  const input=new Input(),game={input,settings:{lang:'en',shake:false,vibrate:false},setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),saved:ReturnType<typeof newSave>[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>saved.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,typeof entry==='string'?entry:{x:entry[0]*TILE-p.player.body.w/2,y:entry[1]*TILE-p.player.body.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const feet=()=>p.player.bottom/TILE;
  const cross=(to:string,dir:Action)=>{
    for(let i=0;i<80&&p.def.id!==to;i++)tick(1,dir);
    expect(p.def.id,JSON.stringify([p.player.cx/TILE,feet(),p.player.state])).toBe(to);
    tick(8);
  };
  return {p,saved,tick,feet,cross};
}

function paint(p:Play):{door:string[];boss:string[]} {
  const door:string[]=[],boss:string[]=[];
  const c={fillStyle:'',fillRect(...args:number[]){
    if(args.join(',')==='-122,409,4,3')door.push(this.fillStyle);
    if(args[2]===5&&args[3]===4)boss.push(this.fillStyle);
  }};
  drawRooms(c as unknown as CanvasRenderingContext2D,p,0,0,20,20,0,true);
  return {door,boss};
}

test('ordinary discovery is durable only after the native west seam; it never shifts the Hall checkpoint',()=>{
  const s=newSave();s.room=s.saveId='x_hall';s.flags['map:under']=1;s.flags['map:secrets']=1;s.flags['pass:x_hall|x_stage']=1;
  const j=run(s),stage=getRoom('x_stage')!,hall=j.p.def;
  expect(underStageLinked(stage,hall)).toBe(true);
  expect(known(j.p,stage)).toBeNull();
  expect(roomInfos().get('x_hall')!.doors.map(d=>[d.to,d.side])).toEqual([['x_drop','l'],['x_stage','r'],['x_frame','d']]);
  expect(known(j.p,getRoom('x_frame')!)).toBeNull();
  expect(roomInfos().get('x_stage')!.doors.map(d=>[d.to,d.side])).toEqual([['x_hall','l'],['x_retake','d']]);
  expect(known(j.p,getRoom('x_retake')!)).toBeNull();
  expect(roomInfos().get('x_stage')!.hintedSecrets).toEqual([]);
  expect(paint(j.p)).toEqual({door:[],boss:[]});
  expect(previewOpenings(hall,stage,4,0)).toEqual([]);
  expect(previewOpenings(stage,hall,-1,0)).toEqual([]);
  j.p.travel('x_stage');expect(j.p.def.id).toBe('x_hall');
  expect(s.visited).toEqual(['x_hall']);
  expect(j.saved).toHaveLength(0);
  j.cross('x_stage','right');
  expect([j.feet(),j.p.hp,j.p.bossActive]).toEqual([11,5,null]);
  expect(known(j.p,stage)).toBe('visited');
  expect(travelStops(s.visited).map(d=>d.id)).toEqual(['x_hall']);
  expect(j.p.ents.some(e=>e instanceof SavePoint)).toBe(false);
  expect(paint(j.p)).toEqual({door:[MAP_DOOR,MAP_DOOR],boss:['#ff3d6b']});
  expect(new AdjacentCells(hall,true,true).margin(false,s.visited,()=>true,118.5*TILE,10*TILE)).toEqual({x:0,y:0});
  expect(j.saved.map(a=>[a.room,a.saveId,a.visited,a.flags[UNDER_STAGE_WIN]])).toEqual([['x_hall','x_hall',['x_hall','x_stage'],undefined]]);
  const resume=run(deserialize(serialize(j.saved[0]!)),'x_hall','save');resume.tick(8);
  expect([resume.p.player.cx/TILE,resume.feet(),resume.p.hp]).toEqual([20.5,11,5]);
  j.cross('x_hall','left');j.cross('x_stage','right');
  expect(j.saved).toHaveLength(1);
  expect(s.abilities).toEqual([]);
},25000);

test('archived real visit or win uses the dry west apron without inventing a save point, reward or new route',()=>{
  for(const proof of ['visit','flag','list'] as const){
    const s=newSave();s.room=s.saveId='x_stage';s.coins=73;s.flags['seen:overtime']=1;
    if(proof==='visit'){s.visited=['x_stage'];s.flags[UNDER_STAGE_WIN]=-1;}
    if(proof==='flag')s.flags[UNDER_STAGE_WIN]=1;
    if(proof==='list')s.bosses=['tigran'];
    const j=run(deserialize(serialize(s)),'x_stage','save');j.tick(45);
    expect([j.p.def.id,j.p.player.cx/TILE,j.feet(),j.p.hp,j.p.bossActive,j.p.save.coins]).toEqual(['x_stage',8.5,11,5,null,73]);
    expect(underStageWon(j.p.save)).toBe(proof!=='visit');
    expect(paint(j.p).boss).toEqual([proof==='visit'?'#ff3d6b':'#6a5a7a']);
    expect(j.p.ents.some(e=>e instanceof SavePoint)).toBe(false);
    expect(j.p.save.flags[UNDER_STAGE_WIN]).toBe(s.flags[UNDER_STAGE_WIN]);
    expect(j.p.save.bosses).toEqual(s.bosses);
    expect(roomInfos().get('x_stage')!.doors.map(d=>d.to).sort()).toEqual(['x_hall','x_retake']);
    const [left,right,floor]=S.retake;
    for(let x=left;x<=right;x++)expect(j.p.def.rows[floor]?.[x]).toBe('.');
    expect(j.p.save.visited).not.toContain('x_retake');
    expect(getRoom('x_retake')?.secret).toBe(true);
    j.cross('x_hall','left');
  }
},25000);

test('overtime, raw address, generic pass and another boss cannot authorize Stage Continue',()=>{
  const s=newSave();s.room=s.saveId='x_stage';s.visited=['x_hall'];s.flags['seen:overtime']=1;
  s.flags[UNDER_STAGE_WIN]=-1;s.flags['pass:x_hall|x_stage']=1;s.bosses=['shadow'];
  const j=run(deserialize(serialize(s)),'x_stage','save');j.tick(8);
  expect([j.p.def.id,j.p.save.room,j.p.save.saveId,j.feet(),j.p.save.visited,j.p.save.bosses]).toEqual([
    'x_hall','x_hall','x_hall',11,['x_hall'],['shadow'],
  ]);
  expect(paint(j.p)).toEqual({door:[],boss:[]});
  expect(j.p.save.flags['seen:overtime']).toBe(1);
  expect(underStageWon(j.p.save)).toBe(false);
  expect(underStageWon({flags:{[UNDER_STAGE_WIN]:'1' as unknown as number},bosses:[]})).toBe(false);
  s.visited=[];s.flags['pass:k_root|x_drop@y19,-345']=1;
  const drop=run(deserialize(serialize(s)),'x_stage','save');drop.tick(8);
  expect([drop.p.def.id,drop.feet(),drop.p.save.visited]).toEqual(['x_drop',23,['x_drop']]);
  s.visited=['x_hall','x_stage'];
  const stage=getRoom('x_stage')!,hall=getRoom('x_hall')!,badStart=[...stage.rows],badSeam=[...hall.rows];
  const [x,y]=S.start;
  badStart[y+1]=badStart[y+1]!.slice(0,x)+'.'+badStart[y+1]!.slice(x+1);
  badSeam[6]=badSeam[6]!.slice(0,-1)+'#';
  const resolve=(a:typeof stage,b:typeof hall)=>underStageCheckpoint(s,a,b,getRoom('x_drop'),getRoom('k_root'));
  expect(resolve({...stage,rows:badStart},hall)).toBe('x_hall');
  expect(resolve(stage,{...hall,rows:badSeam})).toBe('x_hall');
  expect(underStageLinked(UNDER.find(r=>r.id==='x_stage'),UNDER.find(r=>r.id==='x_hall'))).toBe(false);
  expect(isAuthoredUnderStage(UNDER.find(r=>r.id==='x_stage')!)).toBe(false);
},25000);

test('the optional Tigran win is not one of the six main guardian proofs',()=>{
  const bosses=[...HISOR_GUARDIANS.slice(0,5),'tigran'];
  const flags={[UNDER_STAGE_WIN]:1};
  expect(underStageWon({flags,bosses})).toBe(true);
  expect(hisorSixWon(flags,bosses)).toBe(false);
  expect(hisorSixWon(flags,[...bosses,HISOR_GUARDIANS[5]])).toBe(true);
});

test('all three locales keep a real choice, false bow and final curtain distinct',()=>{
  for(const words of Object.values(UNDER_STAGE_WORDS)){
    expect(words.challenge.length).toBeGreaterThan(2);
    expect(words.roundNames).toHaveLength(4);expect(words.roundLines).toHaveLength(4);
    expect(words.first.map(t=>t[0])).toEqual(['tigran','tigran','hero','tigran','tigran','tigran']);
    expect(words.again).toHaveLength(2);
    expect(words.first.at(-1)?.[1]).toBe(words.again.at(-1)?.[1]);
    expect(words.victory).not.toBe(words.interlude);
    const all=[words.challenge,...words.roundNames,...words.roundLines,...words.first.map(l=>l[1]),...words.again.map(l=>l[1]),words.victory,words.interlude];
    expect(all.flatMap(line=>[...line].filter(ch=>!hasGlyph(ch)))).toEqual([]);
    expect(JSON.stringify(words)).not.toMatch(/[’‘]|Retake|Вторая попытка|Кӯшиши дуюм/);
  }
});
