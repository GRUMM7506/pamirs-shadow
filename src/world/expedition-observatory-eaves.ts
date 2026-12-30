import { build } from './expedition-build';
import { OBSERVATORY_ROOM,observatoryCheckpoint } from './expedition-observatory';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const OBSERVATORY_EAVES_ROOM='p_star_eaves';
// The lower shaft was never built. Its old solid sentinel rock remains.
export const OBSERVATORY_EAVES_MASK=['11','00','00'] as const;
export const OBSERVATORY_EAVES_LAYOUT={
  star:[0,6,10], shutter:[59,6,10], vane:[43,46,50],
  start:[3,10], launch:[11.5,11], rings:[[15,5],[21,3]],
  receiving:[23,30,8], marker:[45,10], catch:[10,30,16],
} as const;

export function isAuthoredObservatoryEaves(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===OBSERVATORY_EAVES_ROOM&&r.x===18&&r.y===-10&&r.w===2&&r.h===3&&r.footprint?.join('/')===OBSERVATORY_EAVES_MASK.join('/');
}

export function observatoryEavesCheckpoint(save:Parameters<typeof observatoryCheckpoint>[0]):string{
  const prior=observatoryCheckpoint(save);
  return prior===OBSERVATORY_ROOM?OBSERVATORY_EAVES_ROOM:prior;
}

type Box=[number,number,number,number];

function stone(starLink:boolean,shutterLink:boolean):Box[]{
  const air:Box[]=[
    [starLink?1:3,5,12,10], [10,11,29,15],
    [12,3,24,13], [19,1,30,7], [25,4,33,10],
    [30,6,shutterLink?58:49,10],
  ];
  const blocks:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const row=OBSERVATORY_EAVES_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<2*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<2*CELL_W-1&&solid(x))x++;
      blocks.push([l,y,x-1,y]);
    }
  }
  return blocks;
}

/** The retired project shortcut never opened: the Vane roof remains solid. The real Copper route is elsewhere. */
export function makeObservatoryEaves(starLink=false,shutterLink=false):RoomDef{
  const a=OBSERVATORY_EAVES_LAYOUT,openings:Box[]=[];
  if(starLink){const [x,t,b]=a.star;openings.push([x,t,x,b]);}
  if(shutterLink){const [x,t,b]=a.shutter;openings.push([x,t,x,b]);}
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    ...a.rings.map(([x,y])=>({type:'anchor',x,y})),
    {type:'observatory',x:a.marker[0],y:a.marker[1],part:'marker'},
    {type:'hint',x:4,y:6,w:5,h:5,need:'hook',
      text:'Два кольца: рывок вверх-вправо, затем ещё рывок.',
      textTg:'Ду ҳалқа: ҷаст ба боло ва рост, баъд як ҷасти дигар.',
      textEn:'Two rings: dash up-right, then dash again.'},
    {type:'sign',x:42,y:10,wall:true,
      text:shutterLink?'Метка геодезистов. Галерея справа; обратно под купол ведёт нижний настил.':'Метка геодезистов. Дальше камень; обратно под купол ведёт нижний настил.',
      textTg:shutterLink?'Нишонаи заминсанҷон. Толор аз рост аст; тахтафарши поён ба гунбаз мебарад.':'Нишонаи заминсанҷон. Роҳро санг бастааст; тахтафарши поён ба гунбаз мебарад.',
      textEn:shutterLink?'Survey mark. The gallery is to the right; the lower deck returns to the dome.':'Survey mark. Stone blocks the far end; the lower deck returns to the dome.'},
  ];
  return build(OBSERVATORY_EAVES_ROOM,'Карниз купола',18,-10,[...OBSERVATORY_EAVES_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[...stone(starLink,shutterLink),[28,12,29,12]],
    // Both ledges are tied into rock; the lower ledge is the safe retreat, not a route onward.
    steps:[[10,12,11],[10,13,14],[...a.receiving],[30,32,13]],
  },ents,{
    zone:'pamir',wind:-.29,sceneryDensity:.014,platformRating:7,puzzleRating:1,
    note:'Два крюка под куполом, сухой ловчий настил. Без новых флагов.',
  });
}
