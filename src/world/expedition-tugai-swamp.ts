import {TUGAI_WHISPER_EXIT_GATE,TUGAI_WHISPER_LAYOUT as W} from './whisper-route';
import {build} from './expedition-build';
import {SURVEY as Q} from './tugai-survey';
import {CELL_H,CELL_W,type EntDef,type RoomDef} from './room';
import {TUGAI_SWAMP_HEART,TUGAI_SWAMP_LAYOUT as a,TUGAI_SWAMP_MASK as MASK,TUGAI_SWAMP_ROOM as ROOM,TUGAI_SWAMP_TREADS} from './tugai-swamp-route';

type Box=[number,number,number,number];
function earth(groveLink:boolean,forkLink:boolean,whisperLink:boolean):Box[]{
  const air:Box[]=[
    [groveLink?1:4,6,103,10], // dry bank; the bridge is a real one-way above a wadeable bed
    ...(whisperLink?[[13,1,16,8] as Box]:[]),
    [30,11,37,13],[40,1,49,10], // shallow splash and runged Camp well
    ...(forkLink?[[111,6,118,10] as Box]:[]),
    [97,8,113,15],[103,11,114,33], // dry down to the far bank, beyond the wetted footprint
    [91,25,107,33],[107,32,117,36], // submerged run beside the dry treads
    [101,34,117,46], [94,41,109,46], // return shelves over the bend
    [79,42,100,46], [73,44,81,46], // blind recess, no light or rewards on the through-route
  ];
  const rock:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<4*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}

export function makeTugaiSwamp(campLink=false,groveLink=false,forkLink=false,whisperLink=false):RoomDef{
  const openings:Box[]=[];
  if(campLink)openings.push([a.camp[0],0,a.camp[1],0]);
  if(groveLink)openings.push([0,a.grove[1],0,a.grove[2]]);
  const ents:EntDef[]=[];
  if(whisperLink){openings.push([13,0,16,0]);ents.push({type:'gate',x:13,y:0,w:4,h:1,flag:TUGAI_WHISPER_EXIT_GATE,style:'stone'});}
  if(forkLink){
    const [x,t,b]=a.fork;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,h:b-t+1,flag:Q.route,style:'shutter'});
  }
  return build(ROOM,'Трясина',14,9,[...MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[...earth(groveLink,forkLink,whisperLink),[91,31,93,33],[97,11,102,11],...(forkLink?[[112,11,118,11] as Box]:[]),[108,31,108,33],[92,34,107,34],[117,31,117,34]],
    steps:[...TUGAI_SWAMP_TREADS.map(s=>[...s] as [number,number,number]),...(whisperLink?W.swampTreads.map((f):[number,number,number]=>[13,16,f]):[])],water:[[...a.shallows],[...a.channel]],pockets:[[...a.blind]],
  },[
    ...ents,
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'tugaiSurvey',x:a.trail[0],y:a.trail[1],part:'trail'},
    {type:'enemy',kind:'fish',x:a.fish[0],y:a.fish[1]},
    {type:'heart',x:a.heart[0],y:a.heart[1],key:TUGAI_SWAMP_HEART,concealed:true},
  ],{zone:'tugai',indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:1,
    note:'Сухая кромка соединяет рощу и кордон; под плотиной — глубокая заводь, а не продолжение дороги.'});
}
