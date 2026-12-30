import { expect,test,vi } from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {newSave,serialize} from '../src/game/save';
import {Play} from '../src/game/play';
import {mask} from './helpers';

const promptProbe=vi.hoisted(()=>vi.fn());
vi.mock('../src/ui/labels',async(importOriginal)=>{
  const actual=await importOriginal<typeof import('../src/ui/labels')>();
  return {...actual,promptLabel:(...args:Parameters<typeof actual.promptLabel>)=>{
    promptProbe(...args);
    return actual.promptLabel(...args);
  }};
});
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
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
function fixture(save=newSave(),room='t_poplars',px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE;
  const damage:Array<[number,number,number]>=[], hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,forced)=>{
    damage.push([x(),p.player.bottom/TILE,from/TILE]);
    hurt(n,from,forced);
  });
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp+' damage='+JSON.stringify(damage);
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,until,recorded,status};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=650){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function align(j:Walker,x:number){
  walk(j,x);j.tick(10);
}
import {UNDER_STAGE_LAYOUT as A} from '../src/world/under-stage-route';
import { Ball, Mine, Shade, Slash, Tigran } from '../src/game/entities/tigran';
import { Beam, BossShot, Shockwave } from '../src/game/entities/bosses';
import { Gate } from '../src/game/entities/mech';
import { underStageWon } from '../src/story/expedition-under-stage';

function enter(j:Walker){
  j.until(()=>j.p.def.id==='x_stage',180,'right');j.tick(6);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}

function stage(save=newSave()) {
  save.room=save.saveId='x_hall';
  save.visited=['x_drop','x_hall'];
  const j=fixture(save,'x_hall',105.5,10.375,false);
  j.tick(8);
  enter(j);
  const b=j.p.ents.find((e):e is Tigran=>e instanceof Tigran);
  const gate=j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag==='boss:tigran')!;
  expect(gate.solid.active).toBe(false);
  return {...j,b,gate};
}
function accept(j:ReturnType<typeof stage>){
  const b=j.b!;
  align(j,34.45);
  expect(foot(j)).toBe(15);
  j.tick(1,'up');j.tick(2);
  expect([b.awake,j.gate.solid.active,j.p.bossActive]).toEqual([true,true,b]);
  expect(j.p.save.flags['boss:tigran']).toBeUndefined();
  return b;
}

test('the physical gate stays open until a fresh deliberate grounded Up on the Stage pad',()=>{
  const j=stage();
  const b=j.b!;
  expect([b.battleDeck?.x,b.hittable,b.touchDamage]).toEqual([[30*TILE,89*TILE],false,0]);
  align(j,34.45);j.tick(55);
  expect(b.awake).toBe(false);
  j.tick(8,'jump');j.tick(1,'up');j.tick(40);
  expect([b.awake,j.gate.solid.active,foot(j)]).toEqual([false,false,15]);
  align(j,43.5);j.tick(5,'up');j.tick(2);
  expect(b.awake).toBe(false);
  accept(j);
  j.tick(70,'left');
  expect([j.p.def.id,j.x()<A.lane[0]+1,j.p.hp,j.gate.solid.active,j.p.save.coins]).toEqual(['x_stage',true,5,true,0]);
});

test.each([
  [{},['tigran'],true],
  [{'boss:tigran':2},[],true],
  [{'boss:tigran':-3,'seen:overtime':1},[],false],
  [{'seen:overtime':1},[],false],
] as const)('old Stage proof %j / %j preserves genuine wins and never reads overtime as victory',(flags,bosses,won)=>{
  const save=newSave();save.flags={...flags};save.bosses=[...bosses];
  const j=stage(save);
  expect(Boolean(j.b)).toBe(!won);
  expect(underStageWon(save)).toBe(won);
  expect(save.flags).toMatchObject(flags);
  expect(save.coins).toBe(0);
});

test('all attack families emit real projectiles, repeated rushes and shadows only inside the authored volume',()=>{
  const j=stage();
  const b=accept(j);
  j.until(()=>b.introT===0,260);
  const deck=b.battleDeck!;
  // Select each attack in this mechanism-only test; the actual player presses
  // movement inputs in the route and full fight separately.
  const kinds=[BossShot,Beam,Shockwave,Slash,Mine,Shade,Ball] as const;
  const seen=new Set<string>();
  for(const m of [1,2,3,4,5,6,7,8,9,11,12,13,15,16,17,18,19,20]){
    b.begin(m);
    for(let i=0;i<160&&b.state===m;i++){
      // Maintain a supported ordinary in-game position: no collision or health edits.
      b.fight(j.p);
      for(const e of j.p.ents){
        if(e.dead)continue;
        const Kind=kinds.find(Type=>e instanceof Type);
        if(!Kind)continue;
        seen.add(Kind.name);
        expect([e.x>=deck.x[0],e.x+e.w<=deck.x[1],e.y>=deck.top,e.y+e.h<=deck.floor],`state ${m} tick ${i} ${Kind.name} x${e.x} y${e.y} h${e.h}`).toEqual([true,true,true,true]);
        e.update(j.p);
      }
      expect([b.x>=deck.x[0],b.x+b.w<=deck.x[1],b.y>=deck.top,b.y+b.h<=deck.floor]).toEqual([true,true,true,true]);
    }
    j.p.ents=j.p.ents.filter(e=>!kinds.some(Type=>e instanceof Type));
  }
  expect([...seen].sort()).toEqual(kinds.map(type=>type.name).sort());
  expect([j.gate.solid.active,underStageWon(j.p.save)]).toEqual([true,false]);
});

function prepRecall(){
  const j=stage();
  const b=accept(j);
  j.until(()=>b.introT===0,260);
  j.tick(63);
  j.tick(24,'right');
  j.tick(6);
  const before=j.p.player.body.x;
  b.begin(10);
  const dest=b.lagDestination!;
  expect(dest,j.status()).toBeTruthy();
  expect(Math.abs(dest[0]-before),j.status()).toBeGreaterThan(30);
  expect(dest[1]+j.p.player.body.h).toBe(15*TILE);
  return {j,b,dest,before};
}

test('the actual older grounded Lag mark is stable through the tell and returns to precisely that body point',()=>{
  const {j,b,dest}=prepRecall();
  j.tick(23);
  expect(b.lagDestination).toEqual(dest);
  j.until(()=>b.lagDestination===null,26);
  expect([j.p.player.body.x,j.p.player.body.y,j.p.hp]).toEqual([...dest,5]);
  expect(j.gate.solid.active).toBe(true);
});

test('an unseen obstruction appearing at the shown Lag point cancels, never substitutes a new location',()=>{
  const {j,b,dest}=prepRecall();
  const body=j.p.player.body;
  const block={x:dest[0],y:dest[1],w:body.w,h:body.h,active:true,oneWay:false,dx:0,dy:0};
  j.p.map.solids.push(block);
  j.tick(22);
  expect(b.lagDestination).toEqual(dest);
  j.until(()=>b.lagDestination===null,27);
  expect(Math.abs(body.x-dest[0]),j.status()).toBeGreaterThan(25);
  expect([foot(j),j.p.hp,j.gate.solid.active]).toEqual([15,5,true]);
});

test('controlled damage only: fake fall and real modal acknowledgement never close the genuine victory transaction early',async()=>{
  const j=stage();
  const b=accept(j);
  await vi.dynamicImportSettled();
  j.until(()=>b.introT===0,260);
  const beforeSaves=j.recorded.length;
  expect([b.hp,b.maxHp,b.phases]).toEqual([99,99,[0.6,0.3]]);
  expect(b.onHit(j.p,b.hp,1,'melee')).toBe(true);
  expect([b.state,b.dyingT,j.p.bossActive,j.gate.solid.active]).toEqual([14,0,b,true]);
  b.finish(j.p);
  expect([underStageWon(j.p.save),j.p.save.coins,j.p.victory,j.recorded.length-beforeSaves]).toEqual([false,0,null,0]);
  j.until(()=>!!j.p.modal,450);
  expect([j.p.save.flags['seen:overtime'],underStageWon(j.p.save),j.p.save.coins]).toEqual([undefined,false,0]);
  for(let i=0;j.p.modal&&i<60;i++){
    j.tick(13);
    j.tick(1,'confirm');
  }
  expect(j.p.modal).toBeNull();
  expect([j.p.save.flags['seen:overtime'],underStageWon(j.p.save),j.p.save.coins,j.gate.solid.active]).toEqual([1,false,0,true]);
  j.until(()=>b.state===0&&b.hittable,140);
  expect([b.hp,b.maxHp,b.phase]).toEqual([74,74,3]);
  expect(b.onHit(j.p,b.hp,1,'melee')).toBe(true);
  expect(b.dyingT).toBeGreaterThan(0);
  expect(j.gate.solid.active).toBe(true);
  j.until(()=>underStageWon(j.p.save),300);j.tick(28);
  expect([j.p.save.coins,j.p.save.bosses,j.gate.solid.active,j.recorded.length-beforeSaves]).toEqual([40,['tigran'],false,1]);
  b.finish(j.p);
  expect([j.p.save.coins,j.recorded.length-beforeSaves]).toEqual([40,1]);
});


test('the real dormant actor registers a localized keyboard or stick cue before Boss.active exists',()=>{
  const j=stage();
  const b=j.b!;
  const context=new OffscreenCanvas(420,270).getContext('2d') as unknown as CanvasRenderingContext2D;
  const label=vi.spyOn(j.p,'label');
  const render=()=>b.render(context,j.p,518,150);
  promptProbe.mockClear();
  render();
  expect(promptProbe).not.toHaveBeenCalled();
  align(j,34.45);
  expect(j.p.bossActive).toBeNull();
  render();
  expect(promptProbe).toHaveBeenLastCalledWith(j.p,142,140,'Принять вызов',expect.any(String));
  expect(label).toHaveBeenCalledTimes(1);
  j.p.game.settings.lang='tg';
  j.p.input.device='touch';
  render();
  expect(promptProbe).toHaveBeenLastCalledWith(j.p,142,140,'Фишанг боло: даъватро қабул кун',null);
  expect(label).toHaveBeenCalledTimes(2);
  accept(j);
  promptProbe.mockClear();
  render();
  expect(promptProbe).not.toHaveBeenCalled();
  expect(label).toHaveBeenCalledTimes(2);
});

test('real Stage attacks can cause one death and reload the prior Hall samovar without a permanent win',()=>{
  const j=stage(),b=accept(j);
  j.until(()=>b.introT===0,260);
  walk(j,54.5);
  j.until(()=>j.p.deathT>0,6500);
  expect([j.p.hp,j.p.save.deaths,j.p.save.coins,underStageWon(j.p.save)]).toEqual([0,1,0,false]);
  j.until(()=>j.p.def.id==='x_hall',120);
  j.tick(12);
  expect([j.p.hp,foot(j),j.p.bossActive,j.p.lockedDoors,j.p.save.room]).toEqual([5,11,null,false,'x_hall']);
});
