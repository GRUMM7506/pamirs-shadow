import {ASHT_CLOSET_ENTRY_GATE,ASHT_CLOSET_LAYOUT as A} from './asht-closet-route';
import { LAKE_DOOR_GATE,LAKE_DOOR_LAYOUT as D } from './lake-door';
import { LINE_HOME_GATE,LINE_LAYOUT as L } from './line-route';
import { build } from './expedition-build';
import { HOME, HOME_RAFT_W } from './flooded-home';
import type { EntDef, RoomDef } from './room';

export const STAIRS_ROOM = 'l_home_stairs';
export const STAIRS_GATE = HOME.kitchen;
export const STAIRS_LAYOUT = {
  raft: { x: 35, bottom: 43, top: 27, width: HOME_RAFT_W },
  pin: { x: 40, y: 42 },
  rubbing: { x: 37, y: 26 },
} as const;

const R = STAIRS_LAYOUT;
export function makeHomeStairs(lineLink=false,doorLink=false,closetLink=false): RoomDef {
  const [left,right,edge]=L.home.home,C=L.homeCollar;
  const gates:EntDef[]=lineLink?[{type:'gate',x:left,y:edge,w:right-left+1,h:1,flag:LINE_HOME_GATE,style:'stone'}]:[];
  const def = build(STAIRS_ROOM, 'Лестница с отметками', -27, -7, ['11', '01', '01'], {
  piers: [],
  blocks: [
    // The footings of the sealed west house hold the upper landing.
    [1,1,24,16], [25,1,58,1], [25,1,45,3], [25,11,34,16], [35,14,42,16],
    [55,1,58,5], [54,12,58,16],
    // A real dry stairwell is enclosed above and entered beneath its east cheek.
    [31,17,44,18], [45,17,46,28], [53,17,58,32],
    [31,19,33,27], [31,31,34,36], [51,31,52,38],
    // The old broken tread is a dry standing place, not the rubbing platform.
    [42,29,44,29], [31,39,33,47], [49,40,58,48],
    [40,43,48,49], [31,44,39,49], [49,49,58,49],
  ],
  openings: [[59,6,59,10]],
  water: [
    [0,0,59,18],
    [47,19,52,28], // flooded exterior cheek; the stairwell behind it is dry
    [0,29,59,50],
  ],
  bells: [[46,3,54,7,48]],
}, [
  ...gates,
  { type:'start',x:52,y:7 },
  { type:'gate',x:59,y:6,w:1,h:5,flag:STAIRS_GATE,style:'bars' },
  { type:'bubbles',x:48,y:10,w:4 },
  { type:'bubbles',x:39,y:31,w:3 },
  { type:'floodedHome',part:'pin',...R.pin },
  { type:'homeRaft',x:R.raft.x,y:R.raft.bottom },
  { type:'floodedHome',part:'rubbing',...R.rubbing },
], {
  zone:'lake',indoor:true,dark:.41,sceneryDensity:.10,platformRating:7,puzzleRating:2,
  note:'Старую створку удерживает скоба под ступенями. Она встаёт напротив мерок на деревянном косяке.',
});

  if(lineLink)for(let y:number=C.top;y<=edge;y++){
    const row=def.rows[y]!, ch=C.treads.some(f=>f===y)?'=':'.';
    def.rows[y]=row.slice(0,left)+ch.repeat(right-left+1)+row.slice(right+1);
  }
  if(doorLink){
    for(let y=5;y<=10;y++){
      const row=def.rows[y]!;
      const dryEnd=y>=8?17:20;
      def.rows[y]=row.slice(0,1)+'.'.repeat(dryEnd)+(y>=8?'###':'')+(y>=6?'~~~~':'####')+row.slice(25);
    }
    for(let y=6;y<=10;y++)def.rows[y]='.'+def.rows[y]!.slice(1);
    def.ents!.push({type:'gate',x:0,y:6,w:1,h:5,flag:LAKE_DOOR_GATE,style:'shutter'},{type:'lakeDoorHook',x:D.hook[0],y:D.hook[1]});
  }
  if(closetLink){
    for(let y=0;y<=10;y++){
      const row=def.rows[y]!, ch=Array.from({length:4},(_,i)=>A.stairsSteps.some(([l,r,f])=>y===f&&i+13>=l&&i+13<=r)?'=':'.').join('');
      def.rows[y]=row.slice(0,13)+ch+row.slice(17);
    }
    def.ents!.push({type:'gate',x:13,y:0,w:4,h:1,flag:ASHT_CLOSET_ENTRY_GATE,style:'stone'});
  }
  return def;
}

export const homeStairs=makeHomeStairs();

export const isAuthoredHomeStairs = (room: RoomDef): boolean =>
  room.id===STAIRS_ROOM&&room.x===-27&&room.y===-7&&room.footprint?.join('/')==='11/01/01';
