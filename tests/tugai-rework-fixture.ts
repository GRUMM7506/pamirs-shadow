import {expect,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {newSave,serialize,type SaveData} from '../src/game/save';
import {Play} from '../src/game/play';
import {mask} from './helpers';

/** Настоящая сцена игры на одних нажатиях: после старта герой не переставляется и флаги не дописываются. */
export function tugaiWalker(room:string,x:number,floor:number,save:SaveData=newSave()){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:(_f:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),writes:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>writes.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,{x:x*TILE-p.player.body.w/2,y:floor*TILE-p.player.body.h});
  const cx=()=>p.player.cx/TILE,foot=()=>p.player.bottom/TILE;
  const status=()=>`${p.def.id} x=${cx().toFixed(2)} f=${foot().toFixed(2)} hp=${p.hp} ${p.player.state} vy=${p.player.body.vy.toFixed(2)}`;
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{let i=0;for(;i<n&&!stop();i++)tick(1,...keys);expect(stop(),status()).toBe(true);return i;};
  const steer=(to:number,near=.2):Action[]=>Math.abs(cx()-to)<near?[]:[cx()<to?'right':'left'];
  const walk=(to:number,n=700)=>{const d=cx()<to?'right':'left';until(()=>d==='right'?cx()>=to:cx()<=to,n,d);tick(9);};
  const on=(f:number)=>p.player.onGround&&foot()===f;
  /** Обычный прыжок с удержанием и рулением к точке. */
  const jump=(to:number,f:number,hold=24,n=80)=>{
    tick(2);
    for(let i=0;i<n;i++){
      if(i>2&&on(f)&&Math.abs(cx()-to)<.9)return;
      tick(1,...steer(to),...(i<hold?['jump' as const]:[]));
    }
    expect([foot(),Math.round(cx())],status()).toEqual([f,Math.round(to)]);
  };
  const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>on(f),80);};
  /** Прыжок и удар вниз у самой земли. */
  const pogoStrike=()=>{const f=foot();tick(2);tick(12,'jump');until(()=>p.player.body.vy>0&&f-foot()<1,60);tick(1,'down','attack');tick(12);tick(34);};
  const look=()=>{tick(3);tick(1,'up');tick(3);};
  const closeTalk=()=>{for(let i=0;i<12&&p.modal;i++){tick(12);tick(1,'confirm');}tick(14);expect(p.modal).toBeNull();};
  tick(8);
  return {p,save,writes,tick,until,steer,walk,jump,drop,on,cx,foot,status,look,pogoStrike,closeTalk};
}
export type TugaiWalker=ReturnType<typeof tugaiWalker>;
