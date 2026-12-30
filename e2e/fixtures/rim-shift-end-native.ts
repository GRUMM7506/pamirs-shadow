/** Card223: browser-only observation and genuine trusted movement, not synthetic boss damage. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {RimShiftGul} from '../../src/game/entities/rim-shift-gul';
import type {TrackNative,Stroke} from './pamir-track-native';
import {shiftBoot,shiftRead,shiftFine,shiftEnter,completeShift,shiftKeys,untilShift,ROAD,RECEIPT,D,J,L,R,U,A,sixHop,stay,drop,down,up,pressUp,history} from './rim-shift-road-native';
import {RIM_SHIFT_END_ROOM as END,RIM_SHIFT_END_RECEIPT as PAYOFF} from '../../src/world/shift-rim-end-route';
import {SHIFT_LANTERN_KEY as LANTERN} from '../../src/story/expedition-shift-end-route';
import {oldFlags} from './fann-tools-native';
export {ROAD,END,RECEIPT,PAYOFF,LANTERN,shiftKeys,shiftFine,shiftEnter,completeShift,pressUp,D,J,L,R,U,A,stay,drop,sixHop};
type W=Window&{__game:Game};
export async function shiftEndBoot(page:Page,room=ROAD,extra:Partial<SaveData>={}){return shiftBoot(page,room,{visited:[...history,ROAD,...(room===END?[END]:[])],flags:{...oldFlags,[RECEIPT]:1},...extra});}
export async function gulRead(page:Page){const b=await shiftRead(page),e=await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play,a=p.ents.find(e=>'warnedTier'in e&&'rockContacts'in e) as RimShiftGul|undefined;
 return {gul:a?{phase:a.phase,tier:a.warnedTier,timer:a.timer,active:a.active,waves:a.waveCount,impacts:a.rockImpacts,hits:a.actualHits,contacts:a.rockContacts,hp:a.hp,maxHp:a.maxHp,earned:a.earned,claimed:a.claimed,rocks:a.rocks.filter(r=>r.active).length,hitset:p.attack?.hit.has(a)===true}:null,attackCd:p.attackCd,hitstop:p.hitstop,frescoes:[...p.save.frescoes]};});return {...b,...e};}
export type GulState=Awaited<ReturnType<typeof gulRead>>;
const ground=(s:GulState,f:number)=>s.ground&&s.vy>=0&&s.f===f;
export async function gulWait(j:TrackNative,h:Stroke,keys:string[]|((s:GulState)=>string[]),want:(s:GulState)=>boolean,max=160){let s=await gulRead(j.page);for(let n=0;n<max&&!want(s);n++){await h(typeof keys==='function'?keys(s):keys,1);s=await gulRead(j.page);}expect(want(s),JSON.stringify(s)).toBe(true);return s;}
export async function hatchFromRoad(j:TrackNative,h:Stroke,fromFinish=false){
 if(fromFinish){await untilShift(j,h,[R],s=>s.x>=19.3,100);await untilShift(j,h,[],s=>s.ground&&s.vy>=0&&s.f>=28,100);if((await shiftRead(j.page)).f===28)await drop(j,h,31);}
 else{await shiftFine(j,h,49.5,11);for(const f of [14,17,20,23])await drop(j,h,f);await shiftFine(j,h,56.5,23);for(const f of [26,29,31])await drop(j,h,f);}
 await shiftFine(j,h,14.5,31);
}
export async function descendGul(j:TrackNative,h:Stroke,fromRoof=true){if(fromRoof)for(const f of [6,9,11])await drop(j,h,f);await shiftFine(j,h,44.5,11);for(const f of [14,17,20,23,26,29,31])await drop(j,h,f);await shiftFine(j,h,54.5,31);}
export async function enterGul(j:TrackNative,h:Stroke){await down(j,h,END,3);await descendGul(j,h);}
export async function leaveGul(j:TrackNative,h:Stroke){await shiftFine(j,h,44.5,31);for(const f of [29,26,23,20,17,14,11,9,6,3])await sixHop(j,44.5,f,h);await up(j,h,ROAD,31);await shiftFine(j,h,18.5,31);}
export async function startGul(j:TrackNative,h:Stroke){await shiftFine(j,h,54.5,31);await h([],3);await h([U],1);expect((await gulRead(j.page)).gul).toMatchObject({active:true,phase:'idle',hp:30});await gulWait(j,h,[R],s=>s.gul?.phase==='tell',150);}
export async function tierJump(j:TrackNative,h:Stroke,target:number){await h([],2);let s=await gulRead(j.page);for(let i=0;i<85;i++){if(i>0&&ground(s,28)&&Math.abs(s.x-target)<.3){await h([],3);return;}await h([...(Math.abs(s.x-target)<.2?[]:[s.x<target?R:L]),...(i<24?[J]:[])],1);s=await gulRead(j.page);}throw Error('tier jump '+JSON.stringify(s));}
export async function swordGul(j:TrackNative,h:Stroke,shot?:(name:string)=>Promise<unknown>){await startGul(j,h);let s=await gulRead(j.page),cycle=-1,pressed=false;const tiers=new Set<string>(),floors=new Set<number>(),frames=new Set<string>();
 for(let t=0;t<4000&&!s.gul?.earned;t++){const a=s.gul!;expect(a.active,JSON.stringify(s)).toBe(true);expect(s.hp).toBe(5);const safe=a.tier==='upper'?31:28;
 if(a.phase==='tell'&&cycle!==a.waves){cycle=a.waves;tiers.add(a.tier);const k='tell-'+a.tier;if(shot&&!frames.has(k)){frames.add(k);await shot(k);}if(!ground(s,safe)){if(safe===28)await tierJump(j,h,Math.max(61.5,s.x));else await drop(j,h,31);}await shiftFine(j,h,73.75,safe);s=await gulRead(j.page);floors.add(s.f);pressed=false;continue;}
 const k=a.phase+'-'+a.tier;if(shot&&['fall','open'].includes(a.phase)&&!frames.has(k)){frames.add(k);await shot(k);}
 if(a.phase==='open'){const dx=73.75-s.x;let m:string[]=Math.abs(dx)>.35?[dx>0?R:L]:[];if(Math.abs(dx)<.6&&ground(s,safe)&&s.attackCd<=0&&s.hitstop===0&&!pressed){if(s.facing===1){m=[A];pressed=true;}else m=[R];}else pressed=false;await h(m,1);}else{pressed=false;await h([],1);}s=await gulRead(j.page);
 }
 expect(s.gul).toMatchObject({phase:'defeat',earned:true,hp:0,contacts:0});expect(s.gul!.waves).toBeGreaterThanOrEqual(2);expect(s.gul!.hits).toBeGreaterThan(0);expect([...tiers].sort()).toEqual(['lower','upper']);expect([...floors].sort()).toEqual([28,31]);expect(s.hp).toBe(5);console.log('Actual Gul native proof',JSON.stringify(s.gul));
 await gulWait(j,h,[],s=>s.attackCd<=0&&s.hitstop===0,45);if((await gulRead(j.page)).f!==31)await drop(j,h,31);await shiftFine(j,h,94.5,31);
}
