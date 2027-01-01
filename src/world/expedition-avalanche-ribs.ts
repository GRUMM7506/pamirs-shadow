import {RIM_RIDGE_GATE,RIM_RIDGE_LAYOUT as R} from './ridge-route';
import { VANE_RIBS_GATE } from './vane-route';
import { BRAKE_CANYON_GATE } from './brake-route';
import { MILL_ROOF_WHEEL_GATE, millRoofCheckpoint } from './expedition-mill-roof';
import { build } from './expedition-build';
import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

export const AVALANCHE_RIBS_ROOM = 'v_ribs';
export const AVALANCHE_RIBS_MASK = ['00111','11100','00100'] as const;
export const RIBS_SHELTER_GATE = 'ab:swim';
export const RIBS_LAYOUT = {
  roof: [0,23,27], shelter: [149,6,10],
  brake: [73,76,50], vane: [133,136,16], ridge: [73,76,0],
  westDeck: [4,28], rise: [64,22], shoulder: [88,15],
  launch: [99,11], canvas: [100,107,15], eastDeck: [110,11], overlook: [134,11],
} as const;

export function isAuthoredAvalancheRibs(r: Pick<RoomDef,'id'|'w'|'h'|'footprint'>): boolean {
  return r.id === AVALANCHE_RIBS_ROOM && r.w === 5 && r.h === 3
    && r.footprint?.join('/') === AVALANCHE_RIBS_MASK.join('/');
}

export function avalancheRibsCheckpoint(save: Parameters<typeof millRoofCheckpoint>[0]): string {
  const upstream = millRoofCheckpoint(save);
  return upstream === 'v_roof' ? AVALANCHE_RIBS_ROOM : upstream;
}

type Box = [number,number,number,number];
const cuts: readonly Box[] = [
  [1,22,31,27], [26,19,47,27], [43,17,64,26],
  [60,7,86,23], [75,6,97,20], [86,4,117,15],
  [114,5,136,10],
];
export const RIBS_BRAKE_LANDINGS = [
  [75,79,24],[72,75,27],[76,79,30],[72,75,33],[76,79,36],
  [72,75,39],[76,79,42],[72,75,45],[73,76,48],
] as const;
export const RIBS_VANE_LANDINGS = [[133,136,11],[133,136,14]] as const;
function wallStone(shelterLink: boolean,brakeLink:boolean,vaneLink:boolean,ridgeLink:boolean): Box[] {
  const voids: readonly Box[] = [...cuts,...(shelterLink?[[132,5,148,10] as Box]:[]),
    ...(brakeLink?[[72,24,79,49] as Box]:[]),...(vaneLink?[[133,11,136,15] as Box]:[]),...(ridgeLink?[[73,1,76,18] as Box]:[])];
  const stone: Box[] = [];
  for (let y=1;y<3*CELL_H-1;y++) {
    const filled=(x:number)=>AVALANCHE_RIBS_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'
      && !voids.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for (let x=1;x<5*CELL_W-1;) {
      if (!filled(x)) { x++; continue; }
      const start=x++;
      while (x<5*CELL_W-1 && filled(x)) x++;
      stone.push([start,y,x-1,y]);
    }
  }
  return stone;
}

export function makeAvalancheRibs(roofLink=false,shelterLink=false,brakeLink=false,vaneLink=false,ridgeLink=false): RoomDef {
  const openings: Box[] = [];
  const ents: EntDef[] = [
    {type:'start',x:4,y:27},
    {type:'sign',x:9,y:27,wall:true,
      text:'Мельница осталась слева. Поднимайся на уступы, которые подпирают рёбра.',
      textTg:'Осиёб дар чап монд. Аз барҷастагиҳои такягоҳи санг боло баро.',
      textEn:'The mill is behind you. Climb the ledges bracing the ribs.'},
    {type:'sign',x:96,y:10,wall:true,
      text:'Перелети к светлой кромке. Если не хватит рывка, полог внизу поймает; с него можно подняться в обе стороны.',
      textTg:'Ба лабаи равшан биҷаҳ. Агар ҷаст нарасад, пологи поён туро медорад; аз он ба ҳар ду тараф баромадан мумкин.',
      textEn:'Jump for the pale lip. If the dash falls short, the cloth below catches you; climb out on either side.'},
    {type:'sign',x:131,y:10,wall:true,
      text:shelterLink?'Каменный навес — направо. Здесь начинается Памир.':'Дальше — камень. С этой полки видно, где ущелье сменяется снегом.',
      textTg:shelterLink?'Паноҳи сангин дар рост. Помир аз ҳамин ҷо сар мешавад.':'Пеш девори сангист. Аз ин ҷо пайдост, ки дара ба барф мерасад.',
      textEn:shelterLink?'Stone Shelter is to the right. This is where the Pamir begins.':'Solid rock ahead. From here you can see where the gorge gives way to snow.'},
  ];
  for (const [linked,[x,t,b],flag] of [
    [roofLink,RIBS_LAYOUT.roof,MILL_ROOF_WHEEL_GATE],
    [shelterLink,RIBS_LAYOUT.shelter,RIBS_SHELTER_GATE],
  ] as const) {
    if (!linked) continue;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag,style:'shutter'});
  }
  if(brakeLink){
    const [l,r,y]=RIBS_LAYOUT.brake;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:BRAKE_CANYON_GATE,style:'shutter'});
  }
  if(vaneLink){
    const [l,r,y] = RIBS_LAYOUT.vane;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:VANE_RIBS_GATE,style:'shutter'});
  }
  if(ridgeLink){openings.push([73,0,76,0]);ents.push({type:'gate',x:73,y:0,w:4,h:1,flag:RIM_RIDGE_GATE,style:'shutter'});}
  return build(AVALANCHE_RIBS_ROOM,'Рёбра лавины',4,-23,[...AVALANCHE_RIBS_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[
      ...wallStone(shelterLink,brakeLink,vaneLink,ridgeLink),
      [27,27,43,27],[42,25,57,27],[56,23,70,27],[69,21,74,25],
      [80,18,87,20],[88,15,94,16],[94,11,99,14],
      [108,11,vaneLink?132:136,14],[109,3,111,4],[113,4,114,5],
      // One-tile slits under the ribs and beside the shoulder looked like routes the 20px hero cannot enter.
      [88,17,88,20],[95,15,99,15],[108,15,117,15],
    ],
    steps:[[75,80,19],[92,94,13],[100,107,15],[100,102,13],[105,107,13],
      ...(brakeLink?RIBS_BRAKE_LANDINGS.map(([l,r,f]):[number,number,number]=>[l,r,f]):[]),
      ...(vaneLink?RIBS_VANE_LANDINGS.map(([l,r,f]):[number,number,number]=>[l,r,f]):[]),
      ...(ridgeLink?R.ribsTreads.map((f):[number,number,number]=>[73,76,f]):[])],
  },ents,{
    zone:'varzob',indoor:false,sceneryDensity:.035,wind:.05,platformRating:6,puzzleRating:1,
    note:'Дорога над ущельем: каменные рёбра, полог и дальний снег.',
  });
}
