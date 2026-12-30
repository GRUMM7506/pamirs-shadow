/** Card 163: playback through native Play/Input. No positive fixture moves a body or updates a flag. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {T} from '../../src/engine/tilemap';
import {hopToward} from './road-native';
import {D,J,L,R,U,V} from './well-native';
import {
  LINE,VAULT,WITNESS,YARD,copperBasinToEastBank,dropLine,eastBankToCopperBasin,lineAt,lineRead,riseLine,untilPhysical,
  yardBypassToWest,yardEastOntoLedgerBypass,yardOldEastToCenter,yardWestToLine,type LineJourney,
} from './line-native';

export const REST='r_rest',WORKSHOP='r_vault_upper_workshop',LIFTED='r_threshold_lifted';
export const vaultStation=106.5,vaultBench=88.5,vaultShaft=100.5;
type W=Window&{__game:Game};

export const thresholdRead=(page:Page)=>page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  const plate=p.ents.find(e=>'weight'in e&&e.weight===true&&'charge'in e) as {charge:number}|undefined;
  const modal=p.modal as null|{i:number;script:{text:string}[]};
  return {charge:plate?.charge??null,line:modal?.i??null,modal:!!modal,lines:modal?.script?.length??0};
});

export async function earnEarlyWitness(j:LineJourney){
  const before=await lineAt(j,YARD,28);
  expect(before.flags[LIFTED]??0).toBe(0);expect(before.flags[WITNESS]??0).toBe(0);
  expect(before.abilities).not.toContain('light');expect(before.abilities).not.toContain('double');
  await j.walk(69.5,.30);await j.drive([U],1);await j.drive([],7);
  expect(await thresholdRead(j.page)).toMatchObject({modal:false});
  expect((await j.save()).flags[WITNESS]??0).toBe(0);
  await j.walk(82.5,.26);await riseLine(j,YARD,25);
  await j.walk(78.65,.25);await j.hop(L,9,13,26);await lineAt(j,YARD,22);
  await j.walk(75.5,.21);await j.drive([],50);
  expect(await lineRead(j.page)).toMatchObject({flags:{[LIFTED]:1}});
  expect((await j.save()).flags[WITNESS]??0).toBe(0);
  await j.walk(69.5,.28);await untilPhysical(j,[],YARD,28);
  await j.drive([U],1);await j.drive([],10);
  expect(await thresholdRead(j.page)).toMatchObject({modal:true,line:0,lines:5});
  const seen=new Set<number>();
  for(let i=0;i<26;i++){
    const step=await thresholdRead(j.page);
    if(!step.modal)break;
    seen.add(step.line!);expect((await j.save()).flags[WITNESS]??0).toBe(0);
    await j.drive(['Enter'],2);await j.drive([],13);
  }
  expect([...seen]).toEqual([0,1,2,3,4]);
  expect(await thresholdRead(j.page)).toMatchObject({modal:false});
  expect((await j.save()).flags[WITNESS]).toBe(1);
  return lineAt(j,YARD,28);
}

export async function yardApproachToLine(j:LineJourney){
  await yardOldEastToCenter(j);await yardEastOntoLedgerBypass(j);await yardBypassToWest(j);
  await yardWestToLine(j);await j.walk(145.5,.21);return lineAt(j,LINE,28);
}
export async function lineEastToVaultMouth(j:LineJourney){
  await eastBankToCopperBasin(j);
  await j.walk(24.5,.21);await lineAt(j,LINE,31);
  for(const f of [29,26,23,20,17,14,11])await riseLine(j,LINE,f);
  await j.walk(4.5,.21);await lineAt(j,LINE,11);
}
export async function enterVault(j:LineJourney){
  await j.through([L],VAULT,115);await untilPhysical(j,[],VAULT,11);
  await j.walk(114.5,.24);await j.drive([],30);
  return lineAt(j,VAULT,11);
}
export async function leaveVault(j:LineJourney){
  // A 140-frame run from the central catch can end exactly at cx=120,
  // one frame before the engine's strict boundary crossing.
  await j.walk(115.5,.22);await lineAt(j,VAULT,11);
  const lip=await lineRead(j.page,[[119,6,1,5]]);
  expect(lip.gates).toContainEqual(expect.objectContaining({x:119,y:6,w:1,h:5,closed:false}));
  expect(lip.flags[WITNESS]).toBeTruthy();
  await j.through([R],LINE,100);return untilPhysical(j,[],LINE,11);
}
export async function lineVaultMouthToEast(j:LineJourney){
  await j.walk(24.5,.21);await lineAt(j,LINE,11);
  for(const f of [14,17,20,23,26,29,31])await dropLine(j,LINE,f);
  await copperBasinToEastBank(j);
}

export function vaultRead(page:Page,draw=false){
  return page.evaluate(({draw,key,stone,air})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,q=p.player;
    if(draw)g.render(1);
    const native=p.ents.find(e=>'gripMask'in e&&'exposure'in e) as
      {gripMask:number;exposure:number;armed:boolean}|undefined;
    const modal=p.modal as null|{script?:{text:string}[]};
    const gates=p.map.solids.filter(s=>!s.oneWay).map(s=>({x:s.x/16,y:s.y/16,w:s.w/16,h:s.h/16,closed:s.active}));
    const roof=[13,14,15,16].map(x=>p.map.get(x,33));
    const note=p.ents.find(e=>'text'in e&&'show'in e&&Math.abs(e.cx/16-18.5)<.15&&e.y/16===30) as
      {text:string;show:number}|undefined;
    const wrongNiche=[111,112,113].every(x=>[6,7,8].every(y=>p.map.get(x,y)===stone));
    return {room:p.def.id,x:q.cx/16,feet:q.bottom/16,grounded:q.onGround,wet:q.inWater,state:q.state,time:p.time,
      wallDir:q.wallDir,side:q.facing,hp:p.hp,air:q.air,deaths:p.save.deaths,light:p.light,lighting:p.lighting,
      grip:native?.gripMask??null,exposure:native?.exposure??null,armed:native?.armed??null,
      opened:p.save.flags[key]??0,gates,restFaceAllAir:roof.every(t=>t===air),wrongNiche,note:note?{text:note.text,show:note.show}:null,
      modal:!!modal,words:modal?.script?.map(l=>l.text).join(' ')??null,toast:p.toast?.raw??p.toast?.text??null};
  },{draw,key:WORKSHOP,stone:T.SOLID,air:T.EMPTY});
}
export async function vaultToCatch(j:LineJourney){
  await j.walk(vaultShaft,.20);await lineAt(j,VAULT,11);
  for(const f of [14,17,20,22])await dropLine(j,VAULT,f);
}
export async function catchToVaultTread(j:LineJourney){
  await j.walk(vaultShaft,.20);await lineAt(j,VAULT,22);
  for(const f of [20,17,14,11])await riseLine(j,VAULT,f);
}
export async function vaultAim(j:LineJourney,side:-1|1){
  await j.walk(vaultStation,.18);await lineAt(j,VAULT,11);
  // A genuine short directional tap turns the facing without overshooting
  // or burning the grip timer on a second approach around the stand.
  await j.drive([side<0?L:R],2);await j.drive([],5);
  const aimed=await vaultRead(j.page);
  expect(aimed,JSON.stringify(aimed)).toMatchObject({room:VAULT,side,grounded:true,feet:11});
}
export async function vaultLeftGrip(j:LineJourney){
  await j.walk(99.46,.115);await j.drive([],6);
  const before=await lineAt(j,VAULT,11);
  await j.drive([D,J],1);
  await j.page.keyboard.down(L);
  let witness;
  try{
    witness=await j.page.evaluate(()=>{
      const g=(window as unknown as W).__game,trace=[];
      for(let t=1;t<=32;t++){
        g.update();
        const p=g.scene as Play,q=p.player;
        const actor=p.ents.find(e=>'gripMask'in e) as {gripMask:number}|undefined;
        trace.push({t,x:q.cx/16,feet:q.bottom/16,grounded:q.onGround,wall:q.wallDir,grip:actor?.gripMask,input:p.input.cur});
        if(!q.onGround&&q.wallDir===-1&&actor?.gripMask===1)return {ok:true,trace};
      }
      return {ok:false,trace};
    });
  }finally{await j.page.keyboard.up(L);}
  expect(witness,JSON.stringify({before,witness})).toMatchObject({ok:true});
  const side=await vaultRead(j.page);
  expect(side,JSON.stringify(side)).toMatchObject({room:VAULT,grounded:false,wallDir:-1,grip:1,armed:false});
  return side;
}
export async function vaultOpposedGrip(j:LineJourney){
  // One continuous transfer; touching the dry catch intentionally resets it.
  await j.drive([R,J],45);
  const side=await vaultRead(j.page);
  expect(side).toMatchObject({room:VAULT,grounded:false,wallDir:1,grip:3,armed:true});
  return side;
}
export async function topAfterOpposedGrips(j:LineJourney){
  const start=await vaultRead(j.page);
  await j.drive([R],1);await j.drive([R,J],18);
  const high=await vaultRead(j.page);
  expect(high,JSON.stringify({start,high})).toMatchObject({grounded:false,wallDir:1,grip:3,armed:true});
  await j.drive([R],1);await j.drive([R,J],27);
  const out=await vaultRead(j.page);
  await j.walk(vaultStation,.20);await lineAt(j,VAULT,11);
  const settled=await vaultRead(j.page);
  expect(settled,JSON.stringify({start,high,out,settled})).toMatchObject({grip:3,armed:true});
}
export async function vaultToRealQuench(j:LineJourney){
  await j.walk(81,.22);await untilPhysical(j,[],VAULT,13);
  await j.walk(68.4,.22);await hopToward(j.page,j,VAULT,65.5,11);
  await j.walk(50,.22);await untilPhysical(j,[],VAULT,14);
  await j.walk(39.6,.22);await hopToward(j.page,j,VAULT,37.5,11);
  await j.walk(25.5,.22);await lineAt(j,VAULT,11);
  for(const f of [14,17,20,23,26,29,31])await dropLine(j,VAULT,f);
  await j.walk(18.5,.23);await j.drive([],21);
  return lineAt(j,VAULT,31);
}
export async function quenchToWorkingBench(j:LineJourney){
  await j.walk(25.5,.22);await lineAt(j,VAULT,31);
  for(const f of [29,26,23,20,17,14,11])await riseLine(j,VAULT,f);
  await j.walk(42.5,.22);await untilPhysical(j,[],VAULT,14);
  await j.walk(51.6,.22);await hopToward(j.page,j,VAULT,54.5,11);
  await j.walk(71,.22);await untilPhysical(j,[],VAULT,13);
  await j.walk(83.4,.22);await hopToward(j.page,j,VAULT,85.5,11);
  await j.walk(vaultBench,.23);return lineAt(j,VAULT,11);
}
export async function exhaustLight(j:LineJourney){
  // Use the real charge drain, never alter the meter or its ticking.
  await j.drive([V],1900);await j.drive([],2);
  expect(await vaultRead(j.page)).toMatchObject({light:0,lighting:false});
}
