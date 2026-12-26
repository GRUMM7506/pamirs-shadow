/** Recovered independent 213/214 browser controller. Only real native input drives Player. */
import {expect,type Page,type BrowserContext} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {BIT} from '../../src/engine/input';
import {FannTouch,type FannWindow} from '../fann-input';
import {bootBrake,OLD_VISITS} from './brake-native';
import {bootRigger} from './rigger-native';
import {continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {sixFine,sixHop} from './pamir-track-six-native';
import {trackTenRead,untilTen,D,J,L,R,U,A} from './pamir-track-ten-native';
import {stay,drop,up,down,pressUp} from './fann-paper-native';
export {D,J,L,R,U,A,stay,drop,up,down,pressUp,sixFine,sixHop};
export const RIBS='v_ribs',ROAD='rim_ridge_road',END='rim_ridge_end',CACHE='rim_ridge_cache';
export const APPROACH='design:rim_ridge_approach',PAYOFF='design:rim_ridge_payoff',ENTRY='all:ab:wall,boss:dev';
type W=Window&{__game:Game};
export async function ridgeBoot(page:Page,extra:Partial<SaveData>={}){
 const j=await bootBrake(page,RIBS,{abilities:['wall','swim','double'],bosses:['serpent','dev','nahang','bronze','dark'],visited:OLD_VISITS,...extra});await j.boot();return j;
}
export async function roadBoot(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:ROAD,saveId:ROAD,abilities:['wall','swim','double'],bosses:['serpent','dev','nahang','bronze','dark'],visited:[...OLD_VISITS,ROAD],flags:{v_upper_lantern:1,'design:net':1},...extra});await j.boot();return j;
}
export type RidgeTrial={gripTicks:number;wallJumps:number;gapWitness:boolean;earned:boolean;crumbleProgress:number;crumb:{active:boolean}};
export type Capricorn={phase:string;active:boolean;timer:number;chargeDirection:number;crackCharges:number;actualHits:number;pogoHits:number;earned:boolean;claimed:boolean;hp:number;maxHp:number;cx:number;cy:number};
export async function ridgeRead(page:Page){
 const base=await trackTenRead(page);
 const local=await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;
  const a=p.ents.find(e=>'gripTicks'in e&&'gapWitness'in e) as unknown as RidgeTrial|undefined;
  const b=p.ents.find(e=>'actualHits'in e&&'crackCharges'in e) as unknown as Capricorn|undefined;
  return {trial:a?{gripTicks:a.gripTicks,wallJumps:a.wallJumps,gapWitness:a.gapWitness,earned:a.earned,crumbleProgress:a.crumbleProgress,crumbleActive:a.crumb.active}:null,
   boss:b?{phase:b.phase,timer:b.timer,chargeDirection:b.chargeDirection,awake:b.active,nativeHits:b.actualHits,nativePogos:b.pogoHits,crackCharges:b.crackCharges,victorious:b.earned,rewardClaimed:b.claimed,hp:b.hp,maxHp:b.maxHp,cx:b.cx/16,cy:b.cy/16}:null,
   facing:p.player.facing,attackCd:p.attackCd,hitstop:p.hitstop};});
 return {...base,...local};
}
export type S=Awaited<ReturnType<typeof ridgeRead>>;
export async function waitRidge(j:TrackNative,h:Stroke,keys:string[],want:(s:S)=>boolean,n=160){let s=await ridgeRead(j.page);for(let t=0;t<n&&!want(s);t++){await h(keys,1);s=await ridgeRead(j.page);}expect(want(s),JSON.stringify(s)).toBe(true);return s;}
export const ridgeKeys=continuousTrackKeys;
export async function touchStroke(j:TrackNative,c:BrowserContext){
 const touch=new FannTouch(j.page,await c.newCDPSession(j.page));let held=0;
 const h:Stroke=async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
 const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(A)?BIT.attack:0);
 if(bits!==held){if(held)await touch.releaseAtNextFrame();await j.page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes(A))await touch.button('attack',3);if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);};return h;
}
export async function ribsMouth(j:TrackNative,h:Stroke){
 for(const [x,f] of [[26.5,27],[41.5,25],[55.5,23],[68.5,21],[73.6,19]] as const){const s=await trackTenRead(j.page);await sixFine(j,x,s.f,h);await h([R,J],28);await h([],30);await stay(j,h,f);}
 await sixFine(j,75.5,19,h);for(const f of [17,15,12,9,6,3])await sixHop(j,75.5,f,h);
}
export async function roadControl(j:TrackNative,h:Stroke){await sixFine(j,44.5,30,h);for(const f of [27,24,21,18,15])await sixHop(j,44.5,f,h);await sixFine(j,55.5,15,h);}
export async function roadBottom(j:TrackNative,h:Stroke){await sixFine(j,44.5,15,h);for(const f of [18,21,24,27,30,32])await drop(j,h,f);}
export async function ribsReturn(j:TrackNative,h:Stroke){await down(j,h,RIBS,3);for(const f of [6,9,12,15,17,19])await drop(j,h,f);}
export async function ridgeWall(j:TrackNative,h:Stroke,hold=4){
 await sixFine(j,55.5,15,h);await h([],3);
 await waitRidge(j,h,[R,J],s=>s.wallDir===1,65);await h([R],hold);if(hold>=4)expect((await ridgeRead(j.page)).trial?.gripTicks).toBeGreaterThanOrEqual(4);await waitRidge(j,h,[L,J],s=>s.wallDir===-1,65);await h([L],hold);if(hold>=4)expect((await ridgeRead(j.page)).trial?.gripTicks).toBeGreaterThanOrEqual(4);await waitRidge(j,h,[R,J],s=>s.ground&&s.f===8,100);await h([],2);
}
export async function ridgeGap(j:TrackNative,h:Stroke,x=64.85){await sixFine(j,61.5,8,h);await untilTen(j,[R],s=>s.x>=x,100,h,1);await h([R,J],2);await waitRidge(j,h,[R,J],s=>s.ground&&s.f===8&&s.x>=69,120);await sixFine(j,74.5,8,h);}
export async function ridgeEarn(j:TrackNative,h:Stroke){await ridgeWall(j,h);expect((await ridgeRead(j.page)).trial).toMatchObject({wallJumps:2});await ridgeGap(j,h);expect((await ridgeRead(j.page)).trial).toMatchObject({gapWitness:true});await pressUp(j,h);expect(await ridgeRead(j.page)).toMatchObject({flags:{[APPROACH]:1},trial:{earned:true}});}
export async function farReturn(j:TrackNative,h:Stroke){await untilTen(j,[L],s=>s.x<=67.5,100,h,1);await h([],2);await stay(j,h,15);await sixFine(j,55.5,15,h);}
export async function endRoof(j:TrackNative,h:Stroke){await sixFine(j,74.5,8,h);for(const f of [5,3])await sixHop(j,74.5,f,h);}
export async function endControl(j:TrackNative,h:Stroke){await sixFine(j,74.5,30,h);for(const f of [27,24,21,18,15,12])await sixHop(j,74.5,f,h);await sixFine(j,73.5,12,h);await h([],2);await untilTen(j,[J],s=>s.f<=10.95,50,h,1);await untilTen(j,[L,J],s=>s.x<=71.5,70,h,1);await stay(j,h,11);await sixFine(j,68.5,11,h);}
export async function endReturn(j:TrackNative,h:Stroke){await untilTen(j,[R],s=>s.x>=74.5,150,h,1);await stay(j,h,12);await sixFine(j,74.5,12,h);for(const f of [15,18,21,24,27,30,32])await drop(j,h,f);await down(j,h,ROAD,3);for(const f of [5,8])await drop(j,h,f);}
/** Real ordinary sword fallback, same observed native motion as shared graph controller. */
export async function startCapricorn(j:TrackNative,h:Stroke){await sixFine(j,68.5,11,h);await h([],3);await h([U],1);expect((await ridgeRead(j.page)).boss).toMatchObject({awake:true,victorious:false});}
export async function approachCapricorn(j:TrackNative,h:Stroke,witness?:(name:string)=>Promise<void>){
 let s=await ridgeRead(j.page),jumped=false,jumpHold=0;
 for(let t=0;t<220&&s.x>41.5;t++){
  if(s.boss?.phase==='scratch'&&s.boss.chargeDirection===1&&s.boss.timer>=22&&!jumped){jumped=true;jumpHold=34;if(witness)await witness('actual-eastward-scratch');await h([L,J],1);}else await h(jumpHold-->0?[L,J]:[L],1);s=await ridgeRead(j.page);
 }
 expect(jumped).toBe(true);await sixFine(j,41.5,11,h);
}
export async function swordCapricorn(j:TrackNative,h:Stroke,witness?:(name:string)=>Promise<void>){
 await approachCapricorn(j,h,witness);let s=await ridgeRead(j.page),pressed=false,firstOpen=false,firstCharge=false;
 for(let t=0;t<4000&&!s.boss?.victorious;t++){
  expect(s.boss?.awake,JSON.stringify(s)).toBe(true);
  if(witness&&s.boss?.phase==='charge'&&!firstCharge){firstCharge=true;await witness('actual-native-charge');}
  if(witness&&s.boss?.phase==='open'&&!firstOpen){firstOpen=true;await witness('actual-crack-open');}
  const target=s.boss?.phase==='open'?(s.boss.cx-2):41.5,dx=target-s.x;let keys:string[]=Math.abs(dx)>.2?[dx>0?R:L]:[];
  if(s.boss?.phase==='open'&&Math.abs(dx)<.5&&s.ground&&s.f===11&&s.vy>=0&&s.attackCd<=0&&s.hitstop===0&&!pressed){if(s.facing===1){keys=[A];pressed=true;}else keys=[R];}else pressed=false;
  await h(keys,1);s=await ridgeRead(j.page);
 }
 expect(s.boss).toMatchObject({victorious:true,hp:0});expect(s.boss?.nativeHits).toBeGreaterThan(0);expect(s.boss?.crackCharges).toBeGreaterThan(0);console.log('Actual sword proof',JSON.stringify(s.boss));return s;
}
export async function pogoCapricorn(j:TrackNative,h:Stroke){
 await approachCapricorn(j,h);await sixHop(j,41.5,8,h);await waitRidge(j,h,[],s=>s.boss?.phase==='stagger',250);await waitRidge(j,h,[R],s=>s.x>=43.5&&!s.ground&&s.vy>0,100);await h([R,D,A],1);const s=await waitRidge(j,h,[R,D],s=>(s.boss?.nativePogos??0)>0,15);expect(s.boss?.phase).toBe('open');expect(s.vy).toBeLessThan(0);return s;
}
