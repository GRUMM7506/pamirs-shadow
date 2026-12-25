import type {RoomDef} from './room';
export const ASHT_CLOSET_ROOM='a_closet';
export const ASHT_CLOSET_MASK=['10','11'] as const;
export const ASHT_CLOSET_ENTRY_GATE='all:l_home_kitchen_seen,ab:light';
export const ASHT_CLOSET_EXIT_GATE='design:discover_a_closet';
export const ASHT_CLOSET_LAYOUT={
 stairs:[13,16,0],bottom:[43,46,33],roof:[13,16,0],salt:[13,16,50],
 start:[53,30],saltSafe:[18,48],hinge:[48,23],light:[51,23],chest:[20,20],
 deck:[22,51,24],chestDeck:[17,22,21],pool:[18,26,40,30],poolRoof:[23,25,40,25],bell:[18,22,21,25],keel:[18,21,26],
 bubble:[20,29],wetEntry:[41,28],rest:[54,30],
 stairsSteps:[[13,16,3],[13,16,6],[14,16,8]],
 saltSteps:[[3,6,31],[3,6,34],[3,6,37],[3,6,40],[3,6,43],[3,6,46],[13,16,49]],saltShaft:{span:[3,6],treads:[31,34,37,40,43,46]},saltBank:[8,30],shaft:{span:[12,16],treads:[3,6,9,12,15,18,21,24,27,30]},
 shoreSteps:[[53,56,28],[53,56,26]],
} as const;
export function isAuthoredAshtCloset(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===ASHT_CLOSET_ROOM&&r.x===-28&&r.y===-9&&r.w===2&&r.h===2&&r.footprint?.join('/')===ASHT_CLOSET_MASK.join('/');
}
