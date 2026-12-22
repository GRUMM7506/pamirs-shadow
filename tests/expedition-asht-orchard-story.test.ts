import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Lamb} from '../src/game/entities/flock';
import {CoinCache,Sign} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {ASHT_ORCHARD_FIELD_NOTE} from '../src/story/expedition-asht-orchard';
import {ashtOrchardCheckpoint} from '../src/story/expedition-asht-orchard-progress';
import {ASHT_ORCHARD_LAMB,ASHT_ORCHARD_LAYOUT as L,ASHT_ORCHARD_PURSES as P} from '../src/world/asht-orchard-route';
import {roomInfos} from '../src/ui/worldmap';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
  const mock:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:mock,
    set:()=>true,apply:()=>mock,construct:()=>mock as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=mock;
  (globalThis as {document?:unknown}).document??=mock;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

function scout(s=newSave(),entry:'save'|'start'='start',lang:Lang='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false},fadeTo:(_f:number,cb:()=>void)=>cb(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,s,-1),saved:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>saved.push(serialize(s)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('a_orchard',entry);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const status=()=>JSON.stringify([p.def.id,p.player.cx/TILE,p.player.bottom/TILE,p.player.onGround,p.hp,s.coins,s.collected]);
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
  };
  const place=(x:number,foot:number)=>{
    p.player.body.vx=p.player.body.vy=0;
    p.player.place(x*TILE-p.player.body.w/2,foot*TILE-p.player.body.h);
  };
  const purses=()=>p.ents.filter((e):e is CoinCache=>e instanceof CoinCache);
  const lamb=()=>p.ents.find((e):e is Lamb=>e instanceof Lamb&&e.id==='orchard');
  return {s,p,tick,saved,until,place,purses,lamb,toast:vi.spyOn(p,'toastMsg')};
}
type Scout=ReturnType<typeof scout>;
type Purse=(typeof P)[number];
function enterPocket(j:Scout,purse:Purse){
  const lower=purse===P[0], x=lower?15.5:16.5, floor=lower?46:purse.y+1;
  expect(j.p.map.get(Math.floor(x),floor)).toBe(lower?T.ONEWAY:T.SOLID);
  j.place(x,floor);j.tick(3);
  expect(j.p.player.onGround).toBe(true);
  expect(j.s.collected).not.toContain(purse.key);
  j.until(()=>j.s.collected.includes(purse.key),65,'left');
}

test.each(P)('each old +5 receipt suppresses only itself ($key)',old=>{
  const s=newSave();s.coins=18;s.collected.push(old.key);
  const j=scout(deserialize(serialize(s)),'save');
  const remaining=P.find(a=>a.key!==old.key)!;
  expect(j.p.def.id).toBe('a_orchard');
  expect(j.purses().map(e=>[e.key,e.amount])).toEqual([[remaining.key,5]]);
  enterPocket(j,remaining);
  expect([j.s.coins,j.s.collected,j.s.flags[ASHT_ORCHARD_LAMB],j.s.flags['q:asht_water']]).toEqual([23,[old.key,remaining.key],undefined,undefined]);
  const continued=scout(deserialize(j.saved.at(-1)!),'save');
  expect([continued.p.def.id,continued.s.coins,continued.purses()]).toEqual(['a_orchard',23,[]]);
},30000);

test('the two live purses are independently invisible and unaffected by Light and Sense from the route',()=>{
  const s=newSave();s.abilities=['light'];s.amulets=s.equipped=['sense'];s.flags['map:secrets']=1;
  const j=scout(s),light=vi.spyOn(j.p.lightLayer,'add'),draw=vi.fn();
  expect(j.p.perk('sense')).toBe(true);
  const canvas={drawImage:draw} as unknown as CanvasRenderingContext2D;
  j.tick(4,'light');
  expect(j.purses().map(e=>e.key).sort()).toEqual(P.map(a=>a.key).sort());
  const passes=roomInfos().get('a_orchard')!;
  expect(passes.hintedSecrets).toEqual([]);
  expect(passes.doors.map(d=>[d.side,d.to])).toEqual([['l','a_fold'],['d','a_pasture']]);
  expect(passes.hidden).toEqual([]);
  expect(s.visited).not.toContain('a_fold');
  for(const entity of j.purses()){
    light.mockClear();
    entity.render(canvas,j.p,entity.x,entity.y);entity.lights(j.p);
    expect(entity.onHit(j.p)).toBe(false);
    entity.onTouch(j.p);
    expect(light).not.toHaveBeenCalled();expect(draw).not.toHaveBeenCalled();
  }
  expect([s.coins,s.collected]).toEqual([0,[]]);
});

test('the native orchard lamb only counts on real dry contact, remaining independent of all purses and water',()=>{
  const s=newSave();s.flags[ASHT_ORCHARD_LAMB]=-1;
  const j=scout(s,'start','tg'),lamb=j.lamb()!;
  expect(lamb.groundedRescue).toBe(true);
  const [x,y]=L.lamb;
  j.place(x+.5,y+.48);
  j.tick(1);
  expect(j.p.player.onGround).toBe(false);
  expect(s.flags[ASHT_ORCHARD_LAMB]).toBe(-1);
  j.until(()=>s.flags[ASHT_ORCHARD_LAMB]===1,40);
  expect([j.p.player.onGround,j.p.player.bottom/TILE,s.coins,s.collected,s.flags['lambs:reward'],s.flags['q:asht_water']])
    .toEqual([true,y+1,0,[],undefined,undefined]);
  expect(j.toast).toHaveBeenCalledWith(expect.stringMatching(/Барра ба рама баргашт/),expect.any(String));
  const continued=scout(deserialize(j.saved.at(-1)!),'save');
  expect([continued.p.def.id,continued.lamb(),continued.purses().length]).toEqual(['a_orchard',undefined,2]);
});

test('a bare archived Orchard address does not open a secret; recover to the last proven dry landmark',()=>{
  const s=newSave();
  s.coins=10;s.room=s.saveId='a_orchard';
  s.flags[ASHT_ORCHARD_LAMB]=-1;s.flags.a_water_flowing=1;s.flags['design:net']=1;
  const noProof=scout(deserialize(serialize(s)),'save');
  expect([noProof.p.def.id,noProof.s.coins,noProof.s.flags[ASHT_ORCHARD_LAMB],noProof.s.visited.includes('a_orchard')])
    .toEqual(['l_pier',10,-1,false]);
  s.visited=['a_pasture'];
  const pasture=scout(deserialize(serialize(s)),'save');pasture.tick(6);
  expect([pasture.p.def.id,pasture.p.player.onGround,pasture.p.hp]).toEqual(['a_pasture',true,5]);
  s.visited.push('a_orchard');
  const known=scout(deserialize(serialize(s)),'save');known.tick(6);
  expect([known.p.def.id,known.p.player.onGround,known.p.hp]).toEqual(['a_orchard',true,5]);
  expect(ashtOrchardCheckpoint({...s,visited:[],flags:{[ASHT_ORCHARD_LAMB]:1}})).toBe('a_orchard');
});

test.each(['ru','tg','en'] as const)('actual %s sign orients the player without revealing either optional route',lang=>{
  const j=scout(newSave(),'start',lang);
  const sign=j.p.ents.find((e):e is Sign=>e instanceof Sign);
  expect(sign?.text).toBe(lang==='tg'?ASHT_ORCHARD_FIELD_NOTE.textTg:lang==='en'?ASHT_ORCHARD_FIELD_NOTE.textEn:ASHT_ORCHARD_FIELD_NOTE.text);
});
