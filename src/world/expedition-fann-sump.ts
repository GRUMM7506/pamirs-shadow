import {build} from './expedition-build';
import {FANN_SUMP_GATE,FANN_SUMP_LAYOUT as S,FANN_SUMP_MASK,FANN_SUMP_ROOM,FANN_SUMP_SERVICE as R} from './fann-sump';
import type {EntDef,RoomDef} from './room';
import {FANN_TOOLS_GATE,FANN_TOOLS_LAYOUT as U} from './fann-tools';
import {FANN_WAVES_LAYOUT as W} from './fann-waves';
type Box=[number,number,number,number];

type Span=[number,number,number];

export function makeFannSump(bellowsLink=false,toolsLink=false,wavesLink=false,serviceWell=false):RoomDef{
  const [l,r,y]=S.roof,[a,b]=S.shaft.span;
  const [cx,cy,cw,ch]=S.current;
  const ents:EntDef[]=[
    {type:'start',x:S.start[0],y:S.start[1]},
    {type:'current',x:cx,y:cy,w:cw,h:ch,flow:1.8,readable:true},
    {type:'fannAirBubbles',x:S.bubbles[0],y:S.bubbles[1]},
    {type:'sign',x:S.chain[0],y:S.chain[1],wall:true,sumpChainInside:true,
      text:'Запасная цепь. Звено блестит от рук: его оставляли последнему из смены. Под стопором тише, пузырьков нет.',
      textTg:'Занҷири эҳтиётӣ. Ҳалқааш аз расиши дастҳо ҷило гирифтааст: онро барои коргари охирини навбат мегузоштанд. Зери такягоҳ оромтар аст, ҳубоб нест.',
      textEn:'Spare chain. Hands have polished the link: it was left for the last worker on shift. Below the stopper, the water is quiet and free of bubbles.'},
  ];
  if(bellowsLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:FANN_SUMP_GATE,style:'stone'});
  const [tx,tt,tb]=U.sump;
  const openings:Box[]=bellowsLink?[[l,y,r,y]]:[];
  if(toolsLink){
    openings.push([tx,tt,tx,tb]);
    ents.push({type:'gate',x:tx,y:tt,w:1,h:tb-tt+1,flag:FANN_TOOLS_GATE,style:'stone'});
  }
  const toolsApron:Box[]=toolsLink?[[114,36,115,42],[116,39,118,44]]:[];
  if(serviceWell)ents.push(
    {type:'sign',x:R.mouth[0],y:R.mouth[1],wall:true,sumpService:'mouth',
      text:'Служебная решётка. Удерживай {down} или нажми {down} + {jump}, чтобы спуститься.',
      textTg:'Панҷараи хидматӣ. Барои фуромадан {down}-ро нигоҳ дор ё {down} + {jump}-ро зер кун.',
      textEn:'Service grate. Hold {down}, or press {down} + {jump}, to drop through.'},
    {type:'sign',x:R.note[0],y:R.note[1],wall:true,sumpService:'note',
      text:'Последнего не оставляйте одного. Наверху оставил чай.',
      textTg:'Каси охиринро танҳо нагузоред. Дар боло чой мондам.',
      textEn:'Do not leave the last one alone. I left tea upstairs.'},
  );
  const [wx,wt,wb]=W.sump;
  if(wavesLink)openings.push([wx,wt,wx,wb]);
  const wavesApron:Box[]=wavesLink?[[1,5,5,10],[6,5,7,7]]:[];
  return build(FANN_SUMP_ROOM,'Затвор шахтёров',-29,27,[...FANN_SUMP_MASK],{
    piers:[[1,118,1]],sealBoundaries:true,
    openings,
    shafts:[
      [l,1,r,13],[...S.entryPool],[17,1,21,3],
      [22,1,26,3],[27,1,29,6],[30,1,33,9],[34,5,117,10],
      [a,11,b,40],[63,36,113,40],[77,41,101,48],...toolsApron,...wavesApron,
      ...(serviceWell?[[...R.well],[...R.outlet]] as Box[]:[]),
    ],
    steps:[...S.shaft.treads.slice(0,-1).map((f):Span=>[a,b,f]),...(serviceWell?[[...R.grate] as Span]:[])],
    blocks:[[...S.stopper]],
    water:[[l,y,r,13],[...S.entryPool],[...S.pool]],
    bells:[[...S.entryAir]],
  },ents,{zone:'caves',indoor:true,dark:.46,sceneryDensity:.005,platformRating:4,puzzleRating:1,
    note:'Аварийный водослив. Под нижней преградой — тихий ход к запасной цепи; обратно по той же воде.'});
}
