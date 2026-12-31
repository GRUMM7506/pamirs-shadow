import { build, cache } from './expedition-build';
import type { RoomDef } from './room';
import { ROAD } from './road-to-varzob';

// The depot lane is below the boarding platform. Both stop bays remain visible
// from the same stair, even when the day route is still closed.
const foot = build('v_foot', 'Подножие', 2, 2, ['110', '111'], {
  piers: [[0, 11, 11], [18, 59, 11], [60, 88, 29]],
  pits: [[64,72,29]],
  shafts: [[1, 17, 58, 29], [12, 11, 17, 32], [59, 21, 59, 28]],
  blocks: [[78,18,88,26], [1,30,88,32],[60,17,89,17], [0,1,4,5],[5,1,7,4], [48,1,59,5]],
  steps: [[13,16,3], [17,20,6], [12,16,8], [12,17,11],
    [12,17,14], [15,19,17], [10,15,20], [6,11,23], [10,14,26], [13,17,29]],
  pockets: [[78,24,83,25]],
  openings: [[0,6,0,10], [59,6,59,10], [13,0,16,0], [13,30,16,33]],
}, [
  { type:'gate', x:1,y:6,h:5,flag:ROAD.brief,style:'shutter' },
  { type:'gate', x:58,y:6,h:5,flag:ROAD.done,style:'shutter' },
  { type:'gate', x:13,y:1,w:4,h:1,flag:ROAD.done },
  { type:'roadToVarzob', part:'nasiba', x:24,y:10 },
  { type:'roadToVarzob', part:'post', x:45,y:10 },
  { type:'save', id:'v_foot', x:35,y:10 },
  // The lower depot has room to jump over a patrol; the boarding lane stays quiet.
  { type:'enemy', kind:'wolf', x:43,y:29 },
  { type:'enemy', kind:'bat', x:26,y:23 },
  { type:'sign', x:19,y:29, text:'Касса закрыта. Водитель ждёт наверху, у первого автобуса.' },
  { type:'sign', x:53,y:10, text:'Камнепад и стоянка — вдоль дороги. К старой кладке — вверх по лестнице над городом.' },
  ...cache('v_foot:depot',78,25,6,25),
], {zone:'varzob', platformRating:4, sceneryDensity:0.25});

// The old water line doubles back above the gorge. The central landing is
// only two tiles wide. Both banks have a full run-up on the way back.
const river = build('v_river', 'Река', 1, -1, ['111','001','011'], {
  piers: [[0,16,11],[26,28,11],[38,56,11],[57,59,13],[30,88,48]],
  pits: [[17,25,15],[29,37,15]],
  // Solid to the ceiling: the empty niche at x84 was beyond a dash jump from the boards.
  blocks: [[1,1,8,5],[42,1,48,4],[0,16,59,16],[60,17,60,33],[30,34,59,34],
    [30,35,38,47],[39,45,42,47],[50,58,45,47],[63,28,68,30],[59,45,64,45],[81,28,89,30],
    [84,14,89,22],[78,11,89,13],[61,1,66,6],[82,39,89,47]],
  steps: [[43,46,45],[49,54,42],[56,60,39],[62,66,37],[67,71,34],
    [71,75,31],[76,80,28],[73,77,25],[68,72,22],[64,68,19],[68,72,16],
    [72,76,13],[64,69,11],[60,64,10]],
  shafts: [[31,35,63,47],[43,45,46,49]],
  pockets: [[82,44,87,45]],
  openings: [[0,6,0,10],[43,46,46,50],[89,6,89,10],[89,23,89,27]],
}, [
  { type:'gate', x:1,y:6,h:5,flag:'v_float_line',style:'shutter' },
  { type:'sign', x:4,y:10,dir:'left',text:'Водовод к Искандеркулю. Заслонку держит леска с синей меткой. Ослабь её на катушке над водопадом.' },
  { type:'fresco', id:'varzob_river', x:7,y:10 },
  { type:'sign', x:52,y:41, text:'У мерной рейки зарубки идут в гору. Вода здесь однажды текла вверх.' },
  { type:'sign', x:83,y:27, text:'За этим уступом осыпь. По верхнему берегу — к водопаду.' },
  { type:'coins', key:'coins:v_river:bank', x:13,y:10,amount:10 },
  // A full bank separates this patrol from the narrow central stepping stone.
  { type:'enemy', kind:'crawler', x:47,y:10 },
  { type:'enemy', kind:'eagle', x:55,y:4 },
  { type:'enemy', kind:'wolf', x:69,y:47 },
  ...cache('v_river:float',82,45,6,30),
], {zone:'varzob', platformRating:8, sceneryDensity:0.3});

export const lowerVarzob: RoomDef[] = [foot,river];
