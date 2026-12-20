import { TILE } from '../config';
import type { SaveData } from '../game/save';
import { hisorSixWon } from './expedition-hisor-gate';
import { HISOR_THRONE_LAYOUT,HISOR_THRONE_PROOF } from './expedition-hisor-throne';

type ShadowSave=Pick<SaveData,'flags'|'bosses'>;

export function hisorShadowWon(save:ShadowSave):boolean {
  return (save.flags['boss:shadow']??0)>0 || save.bosses.includes('shadow');
}

export function hasHisorThroneCombatProof(save:ShadowSave):boolean {
  return hisorSixWon(save.flags,save.bosses) && HISOR_THRONE_PROOF.every(flag=>(save.flags[flag]??0)>0);
}

export function hisorShadowWake(player:{
  cx:number;bottom:number;onGround:boolean;state:string;body:{vy:number};
},save:ShadowSave):boolean {
  const a=HISOR_THRONE_LAYOUT.arena;
  return !hisorShadowWon(save) && hasHisorThroneCombatProof(save) &&
    player.state==='normal' && player.onGround && player.body.vy>=0 &&
    Math.abs(player.bottom-a.floor*TILE)<=1 &&
    player.cx>=a.wakeWest*TILE && player.cx<=a.wakeEast*TILE;
}
