import type {Player} from '../game/player';
import {riverRoadDryController} from './river-road-input';
type Driver={player:Player;step(mask:number):boolean};
export function cloudEndController(d:Driver){
 const c=riverRoadDryController(d),{x,g,until,many,fine,jump,drop,steer}=c;
 const ladderX=85.5;
 const toRoof=()=>fine(75,11)&&[8,6,3].every(f=>jump(75,f))&&many(0,2);
 const roofDown=()=>[6,8,11].every(drop)&&fine(76.5,11);
 const entryToTea=()=>fine(ladderX,33)&&[32,29,26,23,20,17,14,11].every(f=>jump(ladderX,f))
  &&fine(54.5,13)&&fine(33.5,13)&&jump(31.5,11)&&fine(23.5,11);
 const teaToEntry=()=>fine(33.5,13)&&fine(53.5,13)&&jump(55.5,11)&&fine(ladderX,11)
  &&[14,17,20,23,26,29,32].every(f=>fine(ladderX,f===14?11:f-3)&&drop(f))
  &&fine(79.5,33);
 const bridgeToExit=()=>jump(74.5,31)&&fine(75,31)&&many(0,2);
 // Actual receiving ledge resolver may safely place either on the one-way bridge or the hard shelf.
 const entryFromRoof=()=>until(()=>g(31)||g(33),120)&&fine(79.5,33);
 return {...c,toRoof,roofDown,entryToTea,teaToEntry,bridgeToExit,entryFromRoof,
  x,g,until,many,fine,jump,drop,steer};
}
