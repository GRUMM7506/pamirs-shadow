import { build } from './expedition-build';
import { SOGD_SHUTTERS } from './sogd-shutters';
import type { RoomDef } from './room';

export const RUINS_WELL_ROOM = 'r_well';
export const RUINS_WELL_GATE = 'all:well:open,' + SOGD_SHUTTERS;
export const RUINS_WELL_SECRET = 'secret:r_well:28,13';
export const RUINS_WELL_REAR = 'well:bronze-rear';
export const RUINS_WELL_BOWL = {x:47,y:45} as const;

const well = build(RUINS_WELL_ROOM,'Колодец',-16,5,['11','10','11'], {
  sealBoundaries:true,
  piers:[],
  blocks:[
    // The well is cut through the underlying hall. These cheeks carry the
    // ladder ribs; the broad east upper gallery is an interior, not an exit.
    [1,1,8,5],[1,11,6,18],[19,1,29,2],[31,1,49,3],[50,1,58,6],
    [23,5,26,7],[41,11,44,16],[45,13,58,16],[23,15,38,16],
    [24,18,28,22],[24,25,28,29],[1,19,4,22],
    // A built stair into the bottom catch basin, with a useful landing
    // at each change of level and clear jumps on the way back.
    [1,28,7,49],[8,30,9,49],[10,33,23,49],[24,36,27,49],
    [28,38,29,49],[30,39,34,49],[35,42,39,49],[40,44,44,49],[45,46,58,49],
    [50,35,58,39],[56,40,58,43],
  ],
  steps:[
    [11,18,3],[14,21,6],[9,16,9],[14,20,12],[9,16,15],
    [13,22,18],[9,16,21],[14,21,24],[10,17,27],[13,22,30],
    [23,37,11],[33,40,15],
  ],
  pockets:[[29,13,32,14]],
  openings:[[13,0,16,0],[0,23,0,27]],
}, [
  {type:'start',x:14,y:2},
  {type:'gate',x:0,y:23,w:1,h:5,flag:RUINS_WELL_GATE,style:'shutter'},
  {type:'lamp',...RUINS_WELL_BOWL,flag:'well',need:1,requiresLight:true,persist:true,legacyKey:'lamp:r_well:24,13'},
  {type:'seal',x:28,y:13,w:1,h:2,side:'right'},
  {type:'secret',key:RUINS_WELL_SECRET,x:29,y:13,w:4,h:2,concealSense:true},
],{
  zone:'ruins',indoor:true,dark:.46,sceneryDensity:.055,platformRating:6,puzzleRating:2,
  note:'Свет чаши и противовес вместе открывают боковые ворота. Шахта к Святилищу открыта и без света.',
});

// Keep the original two break tiles and their saved wall keys. The nearby
// false face belongs to an interior maintenance niche, not a Tower exit.
export const ruinsWell: RoomDef = {
  ...well,
  rows:well.rows.map((row,y)=>y===13||y===14?row.slice(0,28)+'%'+row.slice(29):row),
};

export const isAuthoredRuinsWell = (room: RoomDef): boolean =>
  room.id===RUINS_WELL_ROOM&&room.x===-16&&room.y===5&&room.footprint?.join('/')==='11/10/11';
