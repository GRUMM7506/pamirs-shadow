import {TILE} from '../config';
import {isAuthoredChasm} from '../world/chasm-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

/** This marks the known construction, never adds a tread or a passage. */
export function chasmArchitecture(room:RoomDef) {
  if(!isAuthoredChasm(room))return undefined;
  const tread=(x:number,y:number)=>'=#'.includes(room.rows[y]?.[x]??' ');
  return (c:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE;
    const px=(color:string,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
    };
    // Straps follow the real bypass boards. If an editor removes a tread,
    // the band stops at the gap instead of advertising an invisible foothold.
    for(const [left,right,floor] of [[28,36,11],[37,48,9]] as const){
      for(let i:number=left;i<=right;i++){
        if(!tread(i,floor))continue;
        const x=i*t,y=floor*t;
        px('#352d39',x,y+1,t,6);
        px('#796452',x+1,y+1,t-2,1);
        if(i===left||i===right||i%3===0){
          px('#4d5361',x+5,y+1,5,7);
          px('#ac9f82',x+7,y+2,1,1);px('#796e66',x+7,y+6,1,1);
        }
      }
    }

    // Survey stakes at the safe waits. Their short scale is human-sized
    // and their foot lands on the first real slab, never across the gap.
    for(const [tile,choices] of [[25,[11,14]],[53,[14,11]]] as const){
      const floor=choices.find(f=>tread(tile,f));
      if(floor===undefined)continue;
      const x=(tile+.55)*t,y=floor*t;
      px('#302e3e',x-3,y-21,6,21);px('#75675c',x-1,y-21,2,19);
      px('#4a454d',x-7,y-21,14,7);px('#a09079',x-6,y-20,12,1);
      for(let i=0;i<3;i++)px('#aa997b',x-4+i*3,y-18,1,2);
      px('#554a4c',x-5,y-3,10,3);
      lights.push({x,y:y-18,r:18,a:.12,color:'#edc794',flicker:0});
    }

    // Narrow pale calcite on fixed ribs identifies this dry arch, rather
    // than painting blue water or glow on the closed branches.
    for(const [tile,left,right] of [[22,2,6],[35,2,5],[49,1,6],[60,2,6],[76,1,5],[91,2,6]] as const){
      if(!tread(tile,left))continue;
      const x=(tile+.15)*t,top=left*t+4;
      for(let j=0;j<right;j++){
        c.fillStyle=j%2?'#464358':'#605669';
        line(c,x+j*4,top+j*3,x-7+j*3,top+11+j*6,1);
      }
    }
  };
}
