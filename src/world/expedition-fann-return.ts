import { FANN_BOLT_SIGNS } from '../story/expedition-fann-bolt';
import { build } from './expedition-build';
import { FANN_DRAIN_LATCH } from './fann-drain';

export const FANN_RETURN_LAYOUT={
  west:[0,6,10,11],
  westGate:1,
  north:[73,76,0],
  northGate:1,
  start:[6,10],
  upper:[[73,76,2],[71,78,5],[73,80,8],[72,80,11]],
  spine:[[0,11,27,16],[28,9,46,16],[47,11,57,16],[58,10,63,16],[64,11,71,16],[81,11,88,13]],
  heartStep:[11,15,8],
  heartShelf:[16,5,25,6],
  heart:[19,4],
  heartKey:'heart:k_fann_return:8,12',
  shaft:[[72,77,14],[74,81,17],[71,77,20],[74,80,23],[71,76,25],[72,79,28],[73,78,31],[74,80,34],[71,77,36]],
  eastShelf:[80,28,89,31],
  eastWell:[51,39,89,49],
  runoffTreads:[[45,50,42],[40,46,44],[43,46,47]],
  runoffFloor:[[31,47,42,49],[47,47,50,49]],
  drain:[43,46,50],
  bolt:[89,23,27],
  proof:'fann_echo_addressed',
} as const;

const w=FANN_RETURN_LAYOUT;
export const fannReturn=build('k_fann_return','Колодец ответа',-20,19,['111','001','011'],{
  sealBoundaries:true,piers:[],
  blocks:[
    ...w.spine.map(([l,t,r,b]):[number,number,number,number]=>[l,t,r,b]),
    [1,1,1,5],[2,1,12,2],[24,1,25,6],[47,1,56,3],[58,1,65,4],[81,1,88,2],
    [...w.heartShelf],[...w.eastShelf],[...w.eastWell],
    ...w.runoffFloor.map(([l,t,r,b]):[number,number,number,number]=>[l,t,r,b]),
  ],
  steps:[
    ...w.upper.map(([l,r,f]):[number,number,number]=>[l,r,f]),
    [...w.heartStep],
    ...w.shaft.map(([l,r,f]):[number,number,number]=>[l,r,f]),
    ...w.runoffTreads.map(([l,r,f]):[number,number,number]=>[l,r,f]),
  ],
  openings:[
    [w.west[0],w.west[1],w.west[0],w.west[2]],
    [w.north[0],w.north[2],w.north[1],w.north[2]],
    [w.drain[0],w.drain[2],w.drain[1],w.drain[2]],
    [w.bolt[0],w.bolt[1],w.bolt[0],w.bolt[2]],
  ],
},[
  {type:'start',x:w.start[0],y:w.start[1]},
  {type:'gate',x:w.westGate,y:w.west[1],h:w.west[2]-w.west[1]+1,flag:w.proof,style:'light'},
  {type:'gate',x:w.north[0],y:w.northGate,w:4,h:1,flag:w.proof,style:'shutter'},
  {type:'gate',x:w.bolt[0],y:w.bolt[1],h:5,flag:FANN_DRAIN_LATCH,style:'bars'},
  {type:'heart',x:w.heart[0],y:w.heart[1],key:w.heartKey},
  {type:'sign',x:7,y:10,wall:true,
    text:'К Камере отзвука — налево. К сломанному трапу — направо, потом вверх по настилам.',
    textTg:'Ҳуҷраи акси садо аз чап аст. Ба нардбони шикаста аз тахтаҳои рост боло баро.',
    textEn:'The Echo Chamber is left. Head right and climb the boards to the broken ladder.'},
  {type:'hint',x:73,y:0,w:4,h:3,
    text:'Удерживай {down}, чтобы спуститься с досок. К Камере отзвука — налево.',
    textTg:'Барои фуромадан аз тахтаҳо {down}-ро нигоҳ дор. Хонаи акси садо аз чап аст.',
    textEn:'Hold {down} to drop through the boards. The Echo Chamber is left.'},
  {type:'sign',x:70,y:10,wall:true,
    text:'Шахта — над настилами, старый водосбор — под ними.',
    textTg:'Нақб болои тахтаҳост, обгири кӯҳна зери онҳост.',
    textEn:'The shaft is above the boards. The old catchment is below.'},
  {type:'sign',x:85,y:27,wall:true,unlessFlag:FANN_DRAIN_LATCH,...FANN_BOLT_SIGNS.closed},
  {type:'sign',x:85,y:27,wall:true,afterFlag:FANN_DRAIN_LATCH,...FANN_BOLT_SIGNS.open},
  {type:'sign',x:42,y:43,wall:true,
    text:'Отвод ручья — через доски внизу. К колодцу поднимайся направо.',
    textTg:'Обпартои ҷӯй аз тахтаҳои поён аст. Ба чоҳ аз рост боло баро.',
    textEn:'The brook drain is through the boards below. Climb right to return to the well.'},
],{
  zone:'caves',indoor:true,dark:.53,sceneryDensity:.019,platformRating:6,
  note:'Сухой проход связывает отзвук с верхней шахтой. Из старого водосбора можно подняться по тем же настилам.',
});
