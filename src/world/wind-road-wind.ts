import {TILE} from '../config';
import {RIM_WIND_ROAD_LAYOUT as L,rimWindRoadPhase} from './wind-rim-road-route';
// Exact physical anchors, same normalized phase as the actual local wind.
export function windRoadRingAvailable(px:number,py:number,time:number):boolean{
 const phase=rimWindRoadPhase(time);
 return phase===1&&px===(L.first[0]+.5)*TILE&&py===(L.first[1]+.5)*TILE||phase===2&&px===(L.second[0]+.5)*TILE&&py===(L.second[1]+.5)*TILE;
}
