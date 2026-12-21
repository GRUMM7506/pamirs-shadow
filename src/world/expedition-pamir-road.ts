import { PAMIR_ROAD_SIGNS } from '../story/expedition-pamir-road';
import { isAuthoredPamirRoad,PAMIR_ROAD_CACHE,PAMIR_ROAD_ROOM,PAMIR_ROAD_TRUCK } from './pamir-road-letter';
import { build } from './expedition-build';
import type {RoomDef} from './room';
import { CLIFF } from './varzob-cliff';

export {PAMIR_ROAD_ROOM} from './pamir-road-letter';
export const PAMIR_ROAD_DOOR_RULE='ab:double';
export const PAMIR_ROAD_SEAMS={
  tower:[59,1,6],tractLower:[0,18,23],
  kishlak:[29,23,27],tractUpper:[30,6,10],
  ice:[43,46,0],
} as const;

// Archive slots kept the Tract address even when the old path was not
// double-gated. Move only the unsafe address, not the slot's proof or items.
export function pamirRoadFallback(flags:Record<string,number>):string{
  return (flags[CLIFF.crossing]??0)>0 ? 'p_kishlak' : 'v_camp';
}

export function isPamirRoadDoorFace(room:RoomDef):boolean {
  const mask=room.footprint?.join('/');
  return isAuthoredPamirRoad(room)||
    (room.id==='c_tower'&&room.x===4&&room.y===4&&mask==='11')||
    (room.id==='p_kishlak'&&room.x===6&&room.y===2&&mask==='1/1');
}

const a=PAMIR_ROAD_SEAMS;
export const pamirRoad=build(PAMIR_ROAD_ROOM,'Памирский тракт',6,3,['01','11'],{
  sealBoundaries:true,
  piers:[[0,36,24],[44,58,27]],
  // The upper windbreak and lower ice-cut are different elevations, not
  // adjacent doors on one facade. The deck stands over a safe receiving bay.
  blocks:[
    [31,1,42,4],[47,1,58,4],[51,5,58,10],[54,11,58,18],
    [30,11,35,16],
    [45,18,48,21],[43,24,44,26],[56,19,58,26],
    [0,32,58,32],
  ],
  steps:[[43,46,2],[43,47,5],[43,47,8],[36,47,11],[36,42,15],[37,45,19],[37,42,24],[37,42,28]],
  // Dig out the usable chamber beneath the lower road cut; a fake jamb is
  // applied after the excavation and no foreground prop marks its seam.
  pockets:[[43,29,44,31]],
  openings:[
    [a.tractLower[0],a.tractLower[1],a.tractLower[0],a.tractLower[2]],
    [a.tractUpper[0],a.tractUpper[1],a.tractUpper[0],a.tractUpper[2]],
    [45,29,55,31],
    [a.ice[0],a.ice[2],a.ice[1],a.ice[2]],
  ],
},[
  {type:'start',x:7,y:23},
  {type:'gate',x:a.tractLower[0],y:a.tractLower[1],h:a.tractLower[2]-a.tractLower[1]+1,flag:PAMIR_ROAD_DOOR_RULE,style:'bars'},
  {type:'gate',x:a.tractUpper[0],y:a.tractUpper[1],h:5,flag:PAMIR_ROAD_DOOR_RULE,style:'bars'},
  {type:'enemy',kind:'wolf',x:51,y:26},
  {type:'secret',...PAMIR_ROAD_CACHE.zone,concealSense:true},
  {type:'qitem',...PAMIR_ROAD_CACHE.letter,concealed:true},
  {type:'sign',x:8,y:23,...PAMIR_ROAD_SIGNS.road},
  {type:'pamirRoadTruck',...PAMIR_ROAD_TRUCK},
  {type:'sign',x:55,y:26,...PAMIR_ROAD_SIGNS.truck},
],{
  zone:'pamir',sceneryDensity:.008,platformRating:7,puzzleRating:1,
  decorations:[{kind:'cairn',x:9,y:24},{kind:'lantern',x:40,y:19},{kind:'cairn',x:33,y:11}],
  note:'Два яруса тракта: нижняя дорога к Старой башне, верхний настил к Мургабу.',
});
