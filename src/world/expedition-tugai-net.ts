import { TUGAI_COTTON_GATE,TUGAI_COTTON_LAYOUT as C } from './cotton-route';
import { build } from './expedition-build';
import { TUGAI_NET_GATE,TUGAI_NET_LAYOUT as L,TUGAI_NET_MASK,TUGAI_NET_ROOM } from './net-route';
import type {EntDef,RoomDef} from './room';

type Span=[number,number,number];
type Box=[number,number,number,number];

export function makeTugaiNet(spoorLink=false,wavesLink=false,cottonLink=false):RoomDef{
  const [ex,et,eb]=L.east,[bl,br,by]=L.bottom;
  const [rl,rr]=L.rightShaft.span,[ll,lr]=L.leftShaft.span;
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'tugaiNetTrial',x:L.control[0],y:L.control[1]},
    {type:'sign',x:L.repairNote[0],y:L.repairNote[1],wall:true,
      text:'На этом крюке сушили запасную верёвку. Страховочную сеть вязали вдвоём: один не мог проверить все узлы.',
      textTg:'Дар ин қалмоқ ресмони эҳтиётӣ мехушкид. Тӯри муҳофизатиро ду кас мебофтанд: як кас ҳамаи гиреҳҳоро санҷида наметавонист.',
      textEn:'A spare rope dried on this hook. Two people tied the safety net; one could not check every knot.'},
  ];
  if(spoorLink){
    openings.push([ex,et,ex,eb]);
    ents.push({type:'gate',x:ex,y:et,w:1,h:eb-et+1,flag:TUGAI_NET_GATE,style:'shutter'});
  }
  if(wavesLink)openings.push([bl,by,br,by]);
  const [nx,nt,nb]=C.net,R=C.netRigging;
  if(cottonLink){
    openings.push([nx,nt,nx,nb]);
    ents.push({type:'gate',x:nx,y:nt,w:1,h:nb-nt+1,flag:TUGAI_COTTON_GATE,style:'shutter'});
  }
  return build(TUGAI_NET_ROOM,'Высокий невод',7,15,[...TUGAI_NET_MASK],{
    piers:[[1,118,1]],sealBoundaries:true,openings,
    shafts:[[31,2,118,9],[59,10,81,15],[rl,10,rr,27],[rl,23,118,27],[ll,10,lr,49],[...L.repair],
      ...(cottonLink?[[23,39,30,44],[1,39,8,44],[R.east[0],45,R.east[1],59],[R.west[0],45,R.west[1],59],[3,54,27,59]] as Box[]:[])],
    steps:[
      ...L.rightShaft.treads.slice(0,-1).map((f):Span=>[rl,rr,f]),
      ...L.leftShaft.treads.map((f):Span=>f===46?[47,48,f]:f===47?[42,46,f]:[ll,lr,f]),
      ...L.recovery.map((s):Span=>[...s]),
      ...(cottonLink?[R.east,R.west].flatMap(([a,b])=>R.treads.map((f):Span=>[a,b,f])):[]),
    ],
    blocks:[[...L.partition]],
  },ents,{zone:'tugai',indoor:false,dark:.1,sceneryDensity:0,platformRating:6,puzzleRating:2,
    note:'Три узла над страховкой поднимают невод. При срыве вернись на ближайший сухой берег. Нижний выход к загонщикам остаётся свободным.'});
}
