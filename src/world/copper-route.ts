import {TILE} from '../config';
import {windGust} from '../game/player';
import {OBSERVATORY as O} from './observatory';
import type {RoomDef} from './room';
export const PAMIR_COPPER_ROOM='p_copper';
export const PAMIR_COPPER_MASK=['10','11'] as const;
export const PAMIR_COPPER_ENTRY_GATE=`all:boss:leopard,${O.shutter}` as const;
export const PAMIR_COPPER_EXIT_GATE='design:discover_p_copper';
export const PAMIR_COPPER_WIND=.6;
export const PAMIR_COPPER_LAYOUT={
 shutter:[13,16,33],roof:[13,16,0],bottom:[13,16,33],vane:[43,46,0],start:[8,10],
 shutterTreads:[28,31],vaneTreads:[3,6,8],vaneSafe:[49,10],
 shaft:{span:[13,16],treads:[3,6,8,11,14,17,20,23,26,28,31]},
 control:[24,27],launch:[20,26,28],ring:[34,24],ledge:[42,55,27],read:[47,26],
 catch:[27,41,32],leftRecovery:[27,29,30],rightRecovery:[39,41,29],
 windZone:[27,44,19,27],lowerLee:[27,30,26.4],shutterShelter:[13,17,28,34],frost:[23,22],window:[47,26],
} as const;
export function isAuthoredPamirCopper(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===PAMIR_COPPER_ROOM&&r.x===20&&r.y===-9&&r.w===2&&r.h===2&&r.footprint?.join('/')===PAMIR_COPPER_MASK.join('/');
}
export function pamirCopperWind(px:number,py:number,time:number):number{
 const x=px/TILE,y=py/TILE,[l,r,t,b]=PAMIR_COPPER_LAYOUT.windZone;
 const [leeL,leeR,leeTop]=PAMIR_COPPER_LAYOUT.lowerLee;
 // The lower bracket sits in the lee of the actual launch bank. The
 // exposed launch, native ring acquisition and post-pop flight stay windy.
 if(x>=leeL&&x<leeR&&y>=leeTop)return 0;
 return x>=l&&x<r&&y>=t&&y<b?(windGust(time)-.75)*PAMIR_COPPER_WIND*4:0;
}
