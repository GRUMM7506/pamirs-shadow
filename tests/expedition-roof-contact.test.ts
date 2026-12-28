import {expect,test,vi} from 'vitest';
import {RoofContact,MOON_PURSE,MOON_SECRET} from '../src/game/entities/roof-workshop';
import {nativeAttackBox,nativeMeleeHit,nativeStartMelee} from '../src/game/native-melee';
import {Player} from '../src/game/player';
import {Input} from '../src/engine/input';
import type {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
 const canvas:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:canvas,set:()=>true,apply:()=>canvas,construct:()=>canvas as object});
 (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=canvas;
 (globalThis as {document?:unknown}).document??=canvas;
 (globalThis as {ImageData?:unknown}).ImageData??=class{readonly data:Uint8ClampedArray;constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}};
});
function fixture(receipts:string[]=[]){
 const player=new Player(),save=newSave(),autosave=vi.fn();save.coins=73;save.collected=receipts.slice();
 player.place(56.375*16-player.body.w/2,29*16-player.body.h);player.facing=-1;
 const host={player,save,autosave,game:{settings:{lang:'ru'}},ring:vi.fn(),toastMsg:vi.fn()} as unknown as Play;
 return {player,save,host,relay:new RoofContact(),autosave};
}
function strike(f:ReturnType<typeof fixture>){
 const a=nativeStartMelee(f.player,new Input(),0);
 return nativeMeleeHit(f.host,a,f.relay,nativeAttackBox(f.player,a));
}
test('The physical contact only seats after a real melee overlap from the workbench, not from the street, touch, light or pogo',()=>{
 const f=fixture();f.relay.onTouch();expect(f.relay.onHit(f.host,1,-1,'pogo')).toBe(false);
 expect(f.relay.onHit(f.host,1,-1,'light')).toBe(false);expect(f.save.collected).toEqual([]);
 f.player.place(55.5*16-f.player.body.w/2,25*16-f.player.body.h);expect(strike(f)).toBeUndefined();
 expect(f.relay.onHit(f.host,1,-1,'melee')).toBe(false);
 expect(f.autosave).not.toHaveBeenCalled();expect(f.save.coins).toBe(73);
 f.player.place(56.375*16-f.player.body.w/2,29*16-f.player.body.h);
 expect(strike(f)).toBe(true);expect(f.save.coins).toBe(88);expect(f.save.collected).toEqual([MOON_SECRET,MOON_PURSE]);
 expect(strike(f)).toBeUndefined();expect(f.autosave).toHaveBeenCalledTimes(1);
});
test.each([{receipts:[MOON_PURSE]},{receipts:[MOON_PURSE,MOON_SECRET]}])('A legacy paid receipt $receipts cannot pay twice',({receipts})=>{
 const f=fixture(receipts);expect(strike(f)).toBe(false);expect(f.save.coins).toBe(73);expect(f.autosave).not.toHaveBeenCalled();
});
test('A legacy discovery-only receipt is not duplicated when the unpaid contact is repaired',()=>{
 const f=fixture([MOON_SECRET]);expect(strike(f)).toBe(true);expect(f.save.collected).toEqual([MOON_SECRET,MOON_PURSE]);expect(f.save.coins).toBe(88);
});
