import type {Player} from '../game/player';
import {riverRoadDryController} from './river-road-input';
type Driver={player:Player;step(mask:number):boolean};
export function echoEndController(d:Driver){
 const c=riverRoadDryController(d),{fine,jump,drop,g,until,steer,many}=c;
 const fromRoof=()=>until(()=>g(3),100,()=>steer(14.5))&&[6,9,12].every(f=>drop(f))&&until(()=>g(14),100,()=>steer(18.5))&&fine(18.5,14);
 const entryToControl=()=>fine(9.5,14)&&[17,20,23,26,29,31].every(f=>drop(f))&&fine(18.5,31);
 const controlToFoyer=()=>fine(9.5,31)&&[29,26,23,20,17,14].every(f=>jump(9.5,f))&&fine(18.5,14);
 const toRoof=()=>fine(14.5,14)&&[12,9,6,3].every(f=>jump(14.5,f))&&many(0,2);
 const farToCatch=()=>fine(54.5,31)&&[34,37,40,43,46,49].every(f=>drop(f))&&fine(45.5,49);
 const catchToControl=()=>fine(35.5,49)&&[46,43,40,37,34,31].every(f=>jump(35.5,f))&&fine(18.5,31);
 return {...c,fromRoof,entryToControl,controlToFoyer,toRoof,farToCatch,catchToControl};
}
