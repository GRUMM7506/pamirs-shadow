import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {MovingPlatform,gateOpen} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {ChaykhanaMenu} from '../src/ui/chaykhana';
import {SHARIF_BOOT} from '../src/story/expedition-sharif-boot';
import {TRAIL_MIRROR_COPY} from '../src/story/expedition-trail-mirror';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {FANN_GALLERY_ROOM as GALLERY} from '../src/world/fann-gallery';
import {SILL_ROOM as SILL} from '../src/world/sill-route';
import {SHARIF_ARCH_ROOM as ARCH} from '../src/world/sharif-arch-route';
import {RESONANCE_LIFT_ROOM as LIFT} from '../src/world/resonance-lift-route';
import {TRAIL_MIRROR_ROOM as MIRROR} from '../src/world/expedition-trail-mirror';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});
type Save=ReturnType<typeof newSave>;
function run(s:Save){
  const input=new Input(),game={input,settings:{lang:'en',shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});p.enter();
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>JSON.stringify([p.def.id,x(),feet(),p.player.onGround,p.player.state,p.player.body.vx,p.hp,p.save.room,p.save.saveId]);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const until=(ok:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!ok();i++)tick(1,...keys);
    expect(ok(),status()).toBe(true);
  };
  const stand=(room:string,f:number)=>{
    until(()=>p.player.onGround&&feet()===f,90);
    expect([p.def.id,p.hp,p.player.inWater,p.map.solidRect(p.player.x,p.player.y,p.player.body.w,p.player.body.h)],status())
      .toEqual([room,5,false,false]);
  };
  const walk=(target:number,tol=.2)=>{
    for(let i=0;i<55;i++){
      const d=target-x();if(Math.abs(d)<=tol&&Math.abs(p.player.body.vx)<.72)return;
      if(Math.abs(d)<=tol){tick(8);continue;}
      tick(Math.max(1,Math.min(70,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(9);
    }
    throw Error('walk '+target+' '+status());
  };
  const down=(room:string,f:number)=>{tick(2,'down','jump');tick(25);stand(room,f);};
  const up=(room:string,f:number)=>{tick(33,'jump');tick(17);stand(room,f);};
  const cross=(to:string,dir:Action)=>{until(()=>p.def.id===to,320,dir);tick(15);};
  const hop=(target:number,f:number,doubleAt=0)=>{
    tick(2);
    const close=()=>Math.abs(x()-target)<.21;
    for(let i=0;i<95;i++){
      if(i>0&&p.player.onGround&&feet()===f&&close()){tick(8);return;}
      const keys:Action[]=close()?[]:[x()<target?'right':'left'];
      if(doubleAt?i<doubleAt-1||(i>=doubleAt&&i<doubleAt+19):i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(x())],status()).toEqual([f,Math.round(target)]);
  };
  return {p,s,writes,x,feet,status,tick,until,stand,walk,down,up,cross,hop};
}

type Native=ReturnType<typeof run>;
function noProof(s:Save){
  expect([s.flags[F.quest],s.flags[F.chalk],s.flags[F.rim],s.flags[F.aligned],s.flags[F.rope]]).toEqual([undefined,undefined,undefined,undefined,undefined]);
}

function throughGallery(j:Native){
  j.tick(12);j.stand(GALLERY,28);j.walk(51.5,.23);
  for(const f of [31,34,37,40,43])j.down(GALLERY,f);
  j.walk(14.5,.23);j.stand(GALLERY,43);
  for(const f of [46,49])j.down(GALLERY,f);
  j.tick(2,'down','jump');j.until(()=>j.p.def.id===SILL,90);j.tick(14);j.stand(SILL,2);
  for(const f of [5,8,11])j.down(SILL,f);
  j.cross(ARCH,'left');j.stand(ARCH,28);
}

function backToBench(j:Native){
  j.walk(131.5,.23);
  for(const f of [25,22,19,16])j.up(ARCH,f);
  j.walk(129.5,.22);j.hop(125.5,13);j.walk(113.5,.22);j.hop(109.5,11);
  j.walk(98.5,.22);j.stand(ARCH,14);j.walk(86.5,.22);j.hop(83.5,12);
  j.walk(71.5,.22);j.walk(66.5,.22);j.stand(ARCH,15);j.hop(61.5,12);
  j.walk(51.5,.22);j.stand(ARCH,12);j.hop(47.5,10);
  j.walk(31.5,.22);j.stand(ARCH,15);
}

function toMirror(j:Native){
  j.walk(25.6,.17);j.hop(22.5,13);
  j.walk(21.2,.22);j.hop(18.75,11);
  j.cross(LIFT,'left');j.stand(LIFT,62);
  const cabin=j.p.ents.find((e):e is MovingPlatform=>e instanceof MovingPlatform);
  expect(cabin).toBeDefined();
  j.walk(51.5,.2);j.until(()=>cabin!.y===62*TILE,630);
  j.until(()=>j.x()<50.5,45,'left');j.tick(8);
  j.until(()=>j.feet()<54,360);
  expect(j.feet()).toBe(cabin!.y/TILE);
  j.until(()=>cabin!.y===28*TILE,630);
  j.until(()=>j.x()>52.5,55,'right');j.tick(10);j.stand(LIFT,28);
  j.cross(MIRROR,'right');j.stand(MIRROR,11);
}

test('real reverse Gallery→Sill→Sharif tea→Lift→Mirror, then Continue and death at genuine prior tea without inventing trail proof',async()=>{
  const s=newSave();s.room=s.saveId=GALLERY;s.visited=[GALLERY];s.abilities=['light','double','dash'];
  s.flags={[SOGD_PUBLIC]:1};s.coins=37;s.collected=['legacy-keep'];const before={...s.flags};
  const j=run(s);throughGallery(j);
  expect([s.room,s.saveId,s.visited]).toEqual([GALLERY,GALLERY,[GALLERY,SILL,ARCH]]);noProof(s);
  backToBench(j);
  // Actual Up on the existing samovar, never patching the checkpoint or
  // inserting a synthetic visited/receipt entry during the reverse route.
  j.p.hp=1;j.p.light=0;j.tick(1,'up');
  await vi.waitFor(()=>expect(j.p.modal).toBeInstanceOf(ChaykhanaMenu));
  expect([s.room,s.saveId,j.p.hp,j.p.light]).toEqual([ARCH,ARCH,5,s.lightMax]);
  const stored=j.writes.at(-1)!;expect(stored).toMatchObject({room:ARCH,saveId:ARCH,visited:[GALLERY,SILL,ARCH]});
  j.tick(15);j.tick(1,'back');j.tick(8);expect(j.p.modal).toBeNull();
  toMirror(j);expect(s.visited).toEqual([GALLERY,SILL,ARCH,LIFT,MIRROR]);noProof(s);
  const heard={...before,[SHARIF_BOOT.heard]:1};
  expect([s.room,s.saveId,s.flags,s.coins,s.collected]).toEqual([ARCH,ARCH,heard,37,['legacy-keep']]);
  const afterBoard=j.writes.at(-1)!;expect(afterBoard).toMatchObject({room:ARCH,saveId:ARCH,flags:heard});
  // The visitor can use the real controls at the mirror, but without the
  // old chalk and rim the mechanism may not certify alignment or open rope.
  j.walk(47.5,.2);j.tick(1,'light','up');
  expect(j.p.toast?.text).toBe(TRAIL_MIRROR_COPY.en.missing);j.tick(12,'light');noProof(s);
  expect([gateOpen(j.p,F.rim),gateOpen(j.p,F.aligned)]).toEqual([false,false]);
  j.walk(85.5,.2);j.tick(80,'right');expect(j.p.def.id).toBe(MIRROR);noProof(s);
  // Both the actual stored tea snapshot and a later serialized visited
  // map retain the same real archive address. Neither moves it to Mirror.
  for(const slot of [stored,afterBoard,deserialize(serialize(s))]){
    const resume=run(deserialize(serialize(slot)));resume.tick(20);resume.stand(ARCH,15);
    expect([resume.p.def.id,resume.x(),resume.s.room,resume.s.saveId,resume.s.coins,resume.s.collected])
      .toEqual([ARCH,31.5,ARCH,ARCH,37,['legacy-keep']]);
    noProof(resume.s);
  }
  // Exercise native death/respawn timer in this noncombat room, as the
  // existing Sharif regression does; there is no fabricated room hazard.
  j.p.damage(99,j.p.player.cx,true);expect(j.p.deathT).toBeGreaterThan(0);
  j.until(()=>j.p.deathT===0,150);j.tick(16);j.stand(ARCH,15);
  expect([s.room,s.saveId,s.deaths,j.x(),s.flags,s.collected]).toEqual([ARCH,ARCH,1,31.5,heard,['legacy-keep']]);noProof(s);
},120000);

test('canonical old Mirror archive uses new dry stand and stale direct import keeps prior intentional recovery',()=>{
  const good=newSave();good.room=good.saveId=MIRROR;good.visited=[MIRROR];good.abilities=['light'];
  good.flags={[F.quest]:1,[F.chalk]:1,[F.rim]:1};good.coins=33;good.collected=['old'];
  const j=run(good);j.tick(15);j.stand(MIRROR,11);
  expect([j.x(),j.feet(),j.p.player.onGround,good.room,good.saveId,good.flags,good.coins,good.collected])
    .toEqual([69.5,11,true,MIRROR,MIRROR,{[F.quest]:1,[F.chalk]:1,[F.rim]:1},33,['old']]);
  j.tick(15,'left');expect(j.x()).toBeLessThan(69.5);j.stand(MIRROR,11);
  const unsupported=newSave();unsupported.room=unsupported.saveId=MIRROR;unsupported.visited=[MIRROR];
  const old=run(unsupported);old.tick(12);
  expect([old.p.def.id,unsupported.room,unsupported.saveId,unsupported.flags]).toEqual(['k_bats','k_bats','k_bats',{}]);
},85000);
