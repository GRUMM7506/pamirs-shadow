import { build } from './expedition-build';
import { SILL_GALLERY_GATE,SILL_LAYOUT } from './sill-route';

export const GALLERY_LAYOUT={
  east:[119,23,27,28],
  start:[113,27],
  caller:[56,12],
  keeper:[39,42],
  traveler:[62,60],
  lampRoof:[42,1,62,5],
  upper:[68,75],
  upperTreads:[25,22,19,16,13],
  middle:[48,55],
  middleTreads:[28,31,34,37,40,43],
  lower:[[50,55,46],[50,55,49],[50,57,52],[50,57,55],[50,57,58]],
  lowerFloor:61,
  sill:[13,16,50],
  westBlindRock:[0,34,27,50],
  workshopWall:[68,51,89,67],
  echo:[43,46,67],
  echoTreads:[61,64,66],
} as const;

const g=GALLERY_LAYOUT;
export function makeGallery(sillLink=false){
const [sl,sr,sy]=SILL_LAYOUT.gallery.gallery;
const [,ar,af]=SILL_LAYOUT.gallery.galleryApron;
return build('k_fann_gallery','Галерея старых фонарей',-23,15,['0110','0111','1100','0110'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [31,1,39,4],[...g.lampRoof],[80,1,88,7],
    [31,13,67,16],[76,13,88,16],
    [30,28,47,33],[56,28,119,33],
    ...(sillLink?[
      [0,34,sl-1,50],[sl,34,27,37],[sr+1,af,ar,50],
    ] as [number,number,number,number][]:[[...g.westBlindRock] as [number,number,number,number]]),
    [28,43,47,49],[56,43,58,50],
    [31,61,42,66],[47,61,88,66],
    [...g.workshopWall],
  ],
  steps:[
    ...(sillLink?SILL_LAYOUT.gallery.galleryTreads.map((f):[number,number,number]=>[sl,sr,f]):[]),
    ...g.upperTreads.map((f):[number,number,number]=>[...g.upper,f]),
    ...g.middleTreads.map((f):[number,number,number]=>[...g.middle,f]),
    ...g.lower.map(([l,r,f]):[number,number,number]=>[l,r,f]),
    ...g.echoTreads.map((f):[number,number,number]=>[g.echo[0],g.echo[1],f]),
  ],
  openings:[[g.east[0],g.east[1],g.east[0],g.east[2]],[g.echo[0],g.echo[2],g.echo[1],g.echo[2]],...(sillLink?[[sl,sy,sr,sy] as [number,number,number,number]]:[])],
},[
  ...(sillLink?[{type:'gate',x:sl,y:sy,w:sr-sl+1,h:1,flag:SILL_GALLERY_GATE,style:'shutter'}]:[]),
  {type:'start',x:g.start[0],y:g.start[1]},
  {type:'galleryEcho',role:'caller',x:g.caller[0],y:g.caller[1]},
  {type:'galleryEcho',role:'keeper',x:g.keeper[0],y:g.keeper[1]},
  {type:'galleryEcho',role:'traveler',x:g.traveler[0],y:g.traveler[1]},
  {type:'sign',x:113,y:27,wall:true,
    text:'Шахта справа. Старые фонари — налево и вверх по настилам.',
    textTg:'Нақб аз рост аст. Ба фонусҳои кӯҳна аз тахтаҳои чап боло баро.',
    textEn:'The mine is right. The old lanterns are up the boards to the left.'},
  {type:'hint',x:49,y:26,w:6,h:2,
    text:'Удерживай {down}, чтобы спуститься. Обратно можно подняться по тем же настилам.',
    textTg:'Барои фуромадан {down}-ро нигоҳ дор. Аз ҳамон тахтаҳо баргаштан мумкин.',
    textEn:'Hold {down} to drop through. Climb these same boards to return.'},
  {type:'sign',x:46,y:60,wall:true,
    text:'Люк в Камеру отзвука — внизу. Удерживай вниз на досках.',
    textTg:'Люк ба Хонаи акси садо дар поён аст. Дар тахтаҳо поёнро нигоҳ дор.',
    textEn:'The Echo Chamber hatch is below. Hold down on the boards.'},
],{
  zone:'caves',indoor:true,dark:.40,sceneryDensity:.019,platformRating:6,
  note:'У огня, у двери и у дорожного верстака слышны разные голоса. Между галереями остаётся просвет, а вернуться можно по сухим настилам.',
});
}

export const gallery=makeGallery();
