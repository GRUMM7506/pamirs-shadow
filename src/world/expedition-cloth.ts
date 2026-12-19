import { build } from './expedition-build';
import { SOGD_CLOTH } from './sogd-cloth';
import { SOGD_PUBLIC } from './sogd-evacuation';

export const CLOTH_LAYOUT={
  floor:11,
  seamTop:6,
  upperStart:78,
  panel:[16,24],
  insideFloor:SOGD_CLOTH.floor,
  spineX:20,
  landing:[25,23],
  cisternSteps:[[22,24,25],[22,24,28],[13,16,31]],
  cisternMouth:13,
  cisternShutter:32,
  treads:[[21,28,11],[24,28,14],[22,26,17],[22,28,20]],
} as const;

const room=CLOTH_LAYOUT;
export const cloth=build(SOGD_CLOTH.room,'Красильные своды',-25,8,['111','100'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [1,11,19,16],[20,11,20,22],[29,11,88,16],
    [1,room.insideFloor,21,27],[1,28,10,32],[11,31,12,32],[17,31,24,32],[25,23,28,32],
  ],
  steps:[...room.treads,...room.cisternSteps].map(([l,r,f])=>[l,r,f]),
  openings:[[89,room.seamTop,89,room.floor-1],[0,room.seamTop,0,room.floor-1],[room.cisternMouth,room.cisternShutter+1,room.cisternMouth+3,room.cisternShutter+1]],
},[
  {type:'start',x:room.upperStart,y:room.floor-1},
  {type:'sogdMemory',x:room.panel[0],y:room.panel[1],panel:'cloth'},
  {type:'sign',x:30,y:10,wall:true,
    text:'К полотну спустись по доскам. Внизу пройди под каменной опорой и встань слева от ткани.',
    textTg:'Аз тахтаҳо ба назди матоъ фуро. Аз зери такягоҳи сангин гузашта, аз чапи матоъ биист.',
    textEn:'Take the boards down to the cloth. Go under the stone support and stand to the left of the cloth.'},
  {type:'sign',x:6,y:10,wall:true,
    text:'К Западным воротам — через левую арку. В Палату печатей — направо.',
    textTg:'Аз арки чап ба Дарвозаи ғарбӣ баро. Толори муҳрҳо аз рост аст.',
    textEn:'The left arch leads to the West Gate. The Hall of Seals is to the right.'},
  {type:'gate',x:room.cisternMouth,y:room.cisternShutter,w:4,h:1,flag:SOGD_PUBLIC,style:'shutter'},
  {type:'sign',x:8,y:24,wall:true,unlessFlag:SOGD_PUBLIC,
    text:'Люк в цистерну запечатан. Вернись наверх по настилам справа.',
    textTg:'Даричаи обанбор мӯҳр шудааст. Аз тахтаҳои рост боло баргард.',
    textEn:'The cistern hatch is sealed. Climb the boards to the right to return.'},
  {type:'sign',x:8,y:24,wall:true,afterFlag:SOGD_PUBLIC,
    text:'Люк открыт. Чтобы спуститься во Двор водоносов, пройди под опорой к правым доскам.',
    textTg:'Дарича боз аст. Ба Ҳавлии обкашон аз зери такягоҳ гузашта, аз тахтаҳои рост фуро.',
    textEn:'The hatch is open. To reach the water carriers’ court, go under the support and down the right boards.'},
],{
  zone:'ruins',indoor:true,dark:.48,sceneryDensity:.018,platformRating:5,
  note:'Полотно висит в нижней красильной под каменной опорой. Обратная арка к печатям открыта без Света; запад ведёт к воротам; нижний люк открывается только после оглашения имён.',
});
