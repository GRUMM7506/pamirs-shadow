import { TILE } from '../config';
import { build } from './expedition-build';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const TUGAI_CAMP_ROOM='t_camp';
export const TUGAI_CAMP_MASK=['111','001','011'] as const;
export const TUGAI_CAMP_LAYOUT={
  lookout:[89,23,27],reeds:[0,6,10],swamp:[43,46,50],whisper:[13,16,16],
  entry:[86,27],samovar:[24,10],safar:[32,10],arzu:[49,10],
} as const;

type Box=[number,number,number,number];
type Span=[number,number,number];
const a=TUGAI_CAMP_LAYOUT;

export function isAuthoredTugaiCamp(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean{
  return r.id===TUGAI_CAMP_ROOM&&r.w===3&&r.h===3&&r.footprint?.join('/')===TUGAI_CAMP_MASK.join('/');
}

export function tugaiCampArzuStanding(p:{cx:number;bottom:number;onGround:boolean;inWater:boolean}):boolean{
  return p.onGround&&!p.inWater&&p.bottom===(a.arzu[1]+1)*TILE&&Math.abs(p.cx-(a.arzu[0]+.5)*TILE)<28;
}

const treads:readonly Span[]=[
  [59,66,13],[62,69,16],[64,71,19],[66,73,22],[68,75,25],
];

function stone(lookoutLink:boolean,reedsLink:boolean):Box[]{
  const air:readonly Box[]=[
    [16,4,66,10],...(reedsLink?[[1,6,17,10] as Box]:[]),[55,9,77,16],[61,9,77,27],[74,20,lookoutLink?88:86,27],
  ];
  const rock:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const line=TUGAI_CAMP_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>line[Math.floor(x/CELL_W)]==='1'&&!air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<3*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<3*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}

export function makeTugaiCamp(lookoutLink=false,reedsLink=false):RoomDef{
  const openings:Box[]=[];
  const ents:EntDef[]=[
    // The old samovar remains the room's first valid spawn / saved checkpoint.
    {type:'start',x:a.samovar[0],y:a.samovar[1]},
    {type:'save',x:a.samovar[0],y:a.samovar[1]},
    {type:'npc',x:a.safar[0],y:a.safar[1],id:'safar'},
    {type:'tugaiSurvey',x:a.arzu[0],y:a.arzu[1],part:'arzu'},
    {type:'sign',x:80,y:27,wall:true,
      text:'Налево к Арзу и самовару. Для выхода к створам нужна её полевая карта.',
      textTg:'Арзу ва самовор аз чапанд. Барои бозгашт ба дидгоҳҳо харитаи саҳроиаш лозим.',
      textEn:'Arzu and the samovar are left. Her field map is needed to return to the sightlines.'},
    {type:'sign',x:44,y:10,wall:true,
      text:lookoutLink?'К двум створам ведут правые ступени. Спроси Арзу о полевой карте.':'Калитка к створам пока закрыта породой. Арзу у стола.',
      textTg:lookoutLink?'Зинаҳои рост ба ду дидгоҳ мебаранд. Аз Арзу харитаи саҳроиро пурс.':'Роҳи дидгоҳҳоро ҳоло санг бастааст. Арзу назди миз аст.',
      textEn:lookoutLink?'The steps right lead to both sightlines. Ask Arzu for the field map.':'Rock still seals the sightline gate. Arzu is at the table.'},
  ];
  if(lookoutLink){
    const [x,t,b]=a.lookout;
    // Do not put a blocking destination collider here: d375 accepts a postal
    // seal without the map. d366 is checked only for an outgoing traveler.
    openings.push([x,t,x,b]);
  }
  if(reedsLink){
    const [x,t,b]=a.reeds;
    openings.push([x,t,x,b]);
    ents.push({type:'sign',x:7,y:10,wall:true,
      text:'Камышовое море слева, полевая карта для этой тропы не нужна.',
      textTg:'Баҳри қамиш аз чап аст; барои ин пайраҳа харитаи саҳроӣ лозим нест.',
      textEn:'The Reed Sea is left. This path does not require the field map.'});
  }
  return build(TUGAI_CAMP_ROOM,'Кордон егеря',14,6,[...TUGAI_CAMP_MASK],{
    piers:[],sealBoundaries:true,openings,blocks:[...stone(lookoutLink,reedsLink),[16,11,59,11]],
    steps:treads.map(t=>[...t]),
  },ents,{zone:'tugai',indoor:false,platformRating:2,puzzleRating:1,sceneryDensity:.013,
    note:'Сухие скобы, полевой стол Арзу, Сафар и самовар. Дальние проходы остаются в породе.'});
}
