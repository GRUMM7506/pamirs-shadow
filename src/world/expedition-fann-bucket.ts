import { build } from './expedition-build';
import { FANN_BUCKET_ROOM, FANN_BUCKET_MASK } from './fann-bucket';
import { FANN_SIPHON_GATE } from './fann-siphon';
import {FANN_CHAIN_LAYOUT as C} from './fann-chain';
import type {RoomDef} from './room';
type Box=[number,number,number,number];

export const BUCKET_LAYOUT={
  seam:[89,108,112],
  entry:[85,113],
  liftMouth:[13,16,0],
  chainMouth:[60,108,112],
  buckets:[[71,113,5,-29,430],[45,83,5,-31,420],[38,51,5,-33,430]],
} as const;
const b=BUCKET_LAYOUT;
export function makeFannBucket(chainLink=false):RoomDef{
const [cx,ct,cb]=C.bucket;
const chainOpening:Box[]=chainLink?[[cx,ct,65,cb]]:[];
const room=build(FANN_BUCKET_ROOM,'Черпак машиниста',-34,18,[...FANN_BUCKET_MASK],{
  piers:[[1,88,1]],
  sealBoundaries:true,
  openings:[
    [66,106,88,112],[89,108,89,112],
    [70,81,76,113], [49,80,69,83],
    [44,49,50,83], [36,48,43,51],
    [37,15,43,51],[16,7,36,12],[34,13,43,18],
    [13,1,21,12],[b.liftMouth[0],0,b.liftMouth[1],0],...chainOpening,
  ],
},[
  {type:'start',x:b.entry[0],y:b.entry[1]-1},
  {type:'gate',x:89,y:108,w:1,h:5,style:'stone',flag:FANN_SIPHON_GATE},
  {type:'sign',x:82,y:112,wall:true,
    text:'Меха справа. Когда черпак опустится к нижней риске, запрыгни в него. На промежуточном настиле подожди соседнюю бадью.',
    textTg:'Дам дар рост аст. Вақте кафлез ба нишони поён мерасад, ба он ҷаҳ. Дар рафи миёна бадяи дигарро интизор шав.',
    textEn:'Bellows to the right. Jump aboard when the bucket lines up with the lower mark. Change buckets on the intermediate deck.'},
  {type:'gate',x:b.liftMouth[0],y:0,w:4,h:1,style:'stone',flag:FANN_SIPHON_GATE},
  {type:'sign',x:20,y:12,wall:true,
    text:'К Шахте соляных вёдер — налево и вверх по настилам. К Мехам — вниз на тех же бадьях.',
    textTg:'Ба Нақби сатилҳои намак аз чапу боло аз тахтаҳо баро. Ба дам бо ҳамон бадяҳо фуро.',
    textEn:'The Salt Bucket Shaft is left and up the boards. Take the same buckets down to the Bellows.'},
  ...b.buckets.map(([x,y,w,dy,period])=>({type:'platform',x,y,w,dy,period})),
],{zone:'caves',indoor:true,dark:.46,platformRating:5,sceneryDensity:.02,note:'Три водяных черпака поднимаются к отметке; сухие станции помогают вернуться вниз.'});

// The upper elbow has short timber stairs; the rest of the drop route is
// separated into three landing bays by real stone floors.
for(const [l,r,y] of [[34,40,16],[34,37,13],[13,17,11],[13,17,8],[13,17,5],[13,17,2]]){
  const row=room.rows[y]!;
  room.rows[y]=row.slice(0,l)+'='.repeat(r-l+1)+row.slice(r+1);
}
return room;
}

export const fannBucket=makeFannBucket();
