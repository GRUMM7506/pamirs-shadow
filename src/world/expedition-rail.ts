import { build } from './expedition-build';
import { SOGD_RAIL } from './sogd-shutters';

export const RAIL = {
  bowl:[43,44],
  floor:45,
  seam:40,
  gateColumn:58,
  counterweight:25,
  daylightMouth:13,
} as const;

export const rail=build('r_sogd_rail','Галерея медной жилки',-28,-2,['11','10','11'], {
  sealBoundaries:true,
  piers:[[1,10,45],[11,12,48],[17,20,48],[21,58,45]],
  // The overhead Line connection remains solid. The daylight hatch is
  // a deliberate drop-through down by the counterweight footing.
  blocks:[[1,1,58,38],[1,39,3,44],[25,39,25,40],[58,39,58,39]],
  steps:[[11,13,46],[18,20,46],[RAIL.daylightMouth,RAIL.daylightMouth+3,48]],
  openings:[[59,RAIL.seam,59,RAIL.floor-1],[RAIL.daylightMouth,50,RAIL.daylightMouth+3,50]],
}, [
  {type:'start',x:55,y:44},
  {type:'gate',x:RAIL.gateColumn,y:RAIL.seam,h:5,flag:'temple:open',style:'light'},
  {type:'crystal',x:53,y:44},
  {type:'sogdRail',x:RAIL.bowl[0],y:RAIL.bowl[1]},
  {type:'gate',x:RAIL.counterweight,y:41,h:4,flag:SOGD_RAIL,style:'shutter'},
  {type:'gate',x:RAIL.daylightMouth,y:50,w:4,h:1,flag:SOGD_RAIL,style:'shutter'},
  {type:'sign',x:48,y:44,wall:true,unlessFlag:SOGD_RAIL,
    text:'Ударь по кристаллу, если мало света. Разожги правую чашу и иди влево, не отпуская свет.',
    textTg:'Агар рӯшноӣ кам бошад, ба булӯр бизан. Косаи ростро фурӯзон куну рӯшноиро сар надода ба чап рав.',
    textEn:'Strike the crystal if you’re low on Light. Kindle the right bowl, then walk left without releasing Light.' },
  {type:'sign',x:20,y:47,wall:true,afterFlag:SOGD_RAIL,
    text:'Противовес держит люк открытым. С коротких досок слева спустись в шахту дневного окна.',
    textTg:'Санги мувозинат даричаро боз нигоҳ медорад. Аз тахтаҳои кӯтоҳи чап ба чоҳи равзана фуро.',
    textEn:'The counterweight keeps the hatch open. Drop through the short boards to the left for the Daylight Shaft.' },
], {
  zone:'ruins',indoor:true,dark:.57,sceneryDensity:.03,platformRating:4,
  note:'Путь к Храму открыт после его лампы. Тринадцать секций медной жилки питают противовес и нижний люк. Верхний ход пока за кладкой.',
});
