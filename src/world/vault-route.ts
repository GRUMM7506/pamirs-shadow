import { LINE_YARD_GATE } from './line-route';
import type { RoomDef } from './room';

export const VAULT_ROOM = 'r_vault';
export const VAULT_LEGACY_MASK=['1111','1101','0001'] as const;
export const VAULT_MASK=['1111','1101','0000'] as const;
export const VAULT_GATE = LINE_YARD_GATE;
export const VAULT_WORKSHOP_OPEN = 'r_vault_upper_workshop';

const challenge = {
  shaft:[96,104], touch:[12,21], catch:[97,103,22],
  treads:[11,14,17,20], inner:[99,101],
  aim:[106,10], target:[96,8], falseNiche:[111,8], workshop:[88,10], gate:[93,6,1,5],
} as const;

export const VAULT_LAYOUT = {
  line:{line:[0,6,10],vault:[119,6,10]},
  lineApproach:{landing:[1,26,11],span:[23,26],treads:[11,14,17,20,23,26,29],floor:31},
  rest:[13,16,33], start:[114,10], deck:[84,118,11],
  workBanks:[[68,83,13],[53,67,11],[39,52,14],[22,38,11]],
  quench:{span:[24,27],treads:[11,14,17,20,23,26,29],bed:[11,34,31],bench:[18,30]},
  challenge, station:challenge.aim, target:challenge.target, falseNiche:challenge.falseNiche,
  workshop:challenge.workshop, workshopGate:[93,6,10],
  grips:{left:challenge.shaft[0],right:challenge.shaft[1],top:challenge.touch[0],bottom:challenge.touch[1]},
} as const;

export function isAuthoredVault(r:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const mask=r.footprint?.join('/');
  return r.id==='r_vault'&&r.zone==='ruins'&&r.x===-32&&r.y===-4&&r.w===4&&r.h===3&&
    (mask===VAULT_MASK.join('/')||mask===VAULT_LEGACY_MASK.join('/'));
}
