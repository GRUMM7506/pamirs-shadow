import { VAULT_GATE } from './vault-route';
import type { RoomDef } from './room';

export const REST_ROOM = 'r_rest';
export const REST_MASK = ['10','11'] as const;
export const REST_GATE = VAULT_GATE;
const bench=[22,10] as const;
const workshopGrille=[24,12,4,1] as const;

export const REST_LAYOUT = {
  vault:{vault:[13,16,33],rest:[13,16,0]},
  start:[18,10],bench,comparison:bench,shelf:[26,10],floor:11,treads:[3,5,8],
  workshopGrille,
  service:{
    entry:{span:[109,112],treads:[11,14,17,20,23],floor:26},
    turn:{span:[90,92],treads:[16,19,22,24],floor:26},
    gallery:[54,95,16],
    west:{span:[54,57],treads:[16,19,22,25,28],floor:31},
    vaultLip:[13,16,31],
    grille:workshopGrille,
  },
} as const;

export function isAuthoredRest(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===REST_ROOM&&r.x===-32&&r.y===-2&&r.w===2&&r.h===2&&r.footprint?.join('/')===REST_MASK.join('/');
}
