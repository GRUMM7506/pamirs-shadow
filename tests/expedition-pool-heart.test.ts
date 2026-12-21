import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T,Tilemap} from '../src/engine/tilemap';
import {drawSprite} from '../src/gfx/atlas';
import {textWidth,wrapText} from '../src/gfx/font';
import type {Play} from '../src/game/play';
import {Player} from '../src/game/player';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {spawnEntity} from '../src/game/spawn';
import {Upgrade,Sign} from '../src/game/entities/items';
import {POOL_HEART_NOTICE,POOL_READINGS} from '../src/story/expedition-underground-pool';
import {POOL_HEART,POOL_HEART_KEY,poolHeartRevealed} from '../src/world/pool-heart';
import type {RoomDef} from '../src/world/room';
import {mask,TestHost} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/gfx/atlas',async original=>({
  ...await original<typeof import('../src/gfx/atlas')>(),drawSprite:vi.fn(),
}));
vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

const pool:RoomDef={id:'k_pool',zone:'caves',x:-6,y:11,w:6,h:2,footprint:['111111','100001'],rows:[]};
const shard={type:'heart',...POOL_HEART,key:POOL_HEART_KEY,concealed:true};
const canv={fillRect:vi.fn()} as unknown as CanvasRenderingContext2D;
function fixture(save=newSave(),lang:Lang='ru',room=pool){
  const player=new Player(),map=new Tilemap(180,34),host=new TestHost(map,save.abilities);
  const place=(cx:number,bottom:number)=>player.place(cx*TILE-player.body.w/2,bottom*TILE-player.body.h);
  for(let x=167;x<173;x++){
    map.set(x,26,T.SOLID);
    if(x>=168&&x<172){map.set(x,24,T.FAKE);map.set(x,25,T.FAKE);}
  }
  place(167.5,26);
  const recorded:string[]=[];
  const state={
    player,map,save,def:room,rush:false,toastMsg:vi.fn(),lightLayer:{add:vi.fn()},
    autosave:()=>recorded.push(serialize(save)), parts:{burst:vi.fn()},rng:{},
    game:{settings:{lang}},
  };
  const p=state as unknown as Play;
  return {p,state,player,map,host,place,save,recorded};
}

test('the fake face hides sprite, spark and the post-layer pink light until the courier actually crosses it',()=>{
  const j=fixture();
  const item=spawnEntity(shard,j.p) as Upgrade;
  expect(item).toBeInstanceOf(Upgrade);
  const drawn=vi.mocked(drawSprite);drawn.mockClear();
  j.place(169.5,24); // directly overhead, still in the air bell
  item.lights(j.p);item.render(canv,j.p,70,50);
  expect(j.state.lightLayer.add).not.toHaveBeenCalled();
  expect(drawn).not.toHaveBeenCalled();
  j.place(167.5,26);
  expect(poolHeartRevealed(j.player)).toBe(false);
  item.lights(j.p);item.render(canv,j.p,70,50);item.onTouch(j.p);
  expect(j.state.lightLayer.add).not.toHaveBeenCalled();
  expect(drawn).not.toHaveBeenCalled();
  expect(j.recorded).toEqual([]);
  expect(j.save.heartShards).toBe(0);
  for(let f=0;f<30 && !poolHeartRevealed(j.player);f++){
    j.host.input.feed(mask('right'));j.player.update(j.host);
  }
  expect(poolHeartRevealed(j.player)).toBe(true);
  item.lights(j.p);item.render(canv,j.p,70,50);
  expect(j.state.lightLayer.add).toHaveBeenCalledWith(item.cx,item.cy,40,'#ff5a8a',0.5,0.2);
  expect(drawn).toHaveBeenCalledWith(canv,'heart_shard',expect.any(Number),expect.any(Number));
  expect(j.recorded).toEqual([]);
});

test.each(['ru','tg','en'] as const)('one historical pickup, serialized persistence and honest local %s message',lang=>{
  const j=fixture(newSave(),lang);
  j.save.heartShards=1;
  const max=j.save.maxHp;
  const item=spawnEntity(shard,j.p) as Upgrade;
  j.place(169.5,26);
  item.onTouch(j.p);item.onTouch(j.p);
  expect(j.save.collected).toEqual(['heart:k_pool:27,9']);
  expect(j.save.heartShards).toBe(2);
  expect(j.save.maxHp).toBe(max+1);
  expect(j.recorded).toHaveLength(1);
  expect(j.state.toastMsg).toHaveBeenLastCalledWith(POOL_HEART_NOTICE[lang][1],'#ff7aa0');
  expect(spawnEntity(shard,fixture(deserialize(j.recorded[0]!)).p)).toBeNull();
  const older=newSave();older.collected.push('heart:k_pool:27,9');
  expect(spawnEntity(shard,fixture(older).p)).toBeNull();
  expect(older.heartShards).toBe(0);
});

test('archived room and ordinary hearts retain their original visibility; malformed Pool descriptors do not spawn',()=>{
  const classic=fixture(newSave(),'en',{...pool,x:-1,y:7,footprint:undefined});
  const old=spawnEntity({type:'heart',x:27,y:9},classic.p) as Upgrade;
  expect(old.key).toBe(POOL_HEART_KEY);
  old.lights(classic.p);
  expect(classic.state.lightLayer.add).toHaveBeenCalled();
  old.onTouch(classic.p);
  expect(classic.state.toastMsg).toHaveBeenCalledWith('Осколок сердца (1/2). Найди ещё один.','#ff7aa0');
  const j=fixture();
  expect(spawnEntity({...shard,x:170},j.p)).toBeNull();
  expect(spawnEntity({...shard,concealed:false},j.p)).toBeNull();
  const unrelated=spawnEntity({type:'heart',x:8,y:10},j.p) as Upgrade;
  unrelated.lights(j.p);
  expect(j.state.lightLayer.add).toHaveBeenCalled();
});

test('short room observations use existing localized signs, with no pointer or remote reward on approach',()=>{
  for(const lang of ['ru','tg','en'] as const){
    const {p,state}=fixture(newSave(),lang);
    for(const notes of Object.values(POOL_READINGS)){
      const expected=lang==='tg'?notes.textTg:lang==='en'?notes.textEn:notes.text;
      const sign=spawnEntity({type:'sign',x:6,y:10,...notes},p) as Sign;
      expect(sign.dir).toBeNull();
      expect(sign.text).toBe(expected);
      const lines=wrapText(expected,170);
      expect(lines.length).toBeLessThanOrEqual(3);
      expect(lines.every(s=>textWidth(s)<=170)).toBe(true);
      expect(state.save.collected).toEqual([]);
      expect(state.save.flags).toEqual({});
    }
  }
});
