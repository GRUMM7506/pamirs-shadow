import type {Player} from '../game/player';
import {riverRoadDryController} from './river-road-input';
type Driver={player:Player;step(mask:number):boolean};
export function neonEndController(d:Driver){
 const c=riverRoadDryController(d),{fine,jump,drop}=c;
 // Actual native no-kit calibration from designer.
 const entryToTea=()=>fine(38.5,62)&&[59,56,53,50,47,44].every(f=>jump(38.5,f))
  &&fine(50.5,44)&&[41,38,35,32,29,26].every(f=>jump(50.5,f))
  &&fine(35.5,26)&&[23,20,17,14,11].every(f=>jump(35.5,f))&&fine(48.5,11);
 const teaToEntry=()=>fine(35.5,11)&&[14,17,20,23,26].every(f=>drop(f))
  &&fine(50.5,26)&&[29,32,35,38,41,44].every(f=>drop(f))
  &&fine(38.5,44)&&[47,50,53,56,59,62].every(f=>drop(f))&&fine(7.5,62);
 return {...c,entryToTea,teaToEntry};
}
