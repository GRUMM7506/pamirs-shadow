import { FANN_AIR_COPY } from '../story/expedition-fann-air';
import { FANN_AIR_EMITTER,FANN_AIR_ROOM } from './fann-air-pockets';
import {UNDER_NEGATIVE_ENTRY_GATE,UNDER_NEGATIVE_LAYOUT as N} from './negative-route';
import { build } from './expedition-build';
import { drainCheckpoint, FANN_DRAIN_ROOM } from './fann-drain';

export { FANN_AIR_ROOM } from './fann-air-pockets';
export const FANN_AIR_LAYOUT={
  mask:['1111','0001'],
  drain:[0,6,10],bolt:[103,106,0],boltTreads:[2,5,8],
  westBank:[91,96],eastBank:[112,117],bankTreads:[11,14,17],
  bankFloor:20,basin:[97,20,111,29],
  bell:[101,20,108,23,103],refuge:{x:102,y:23,floor:24},bubbles:FANN_AIR_EMITTER,
  current:[97,27,15,2],
} as const;

/** Keep a lawful old cave slot here; otherwise use the established dry cave recovery. */
export function airCheckpoint(flags:Record<string,number>,bosses:readonly string[]):string {
  const prior=drainCheckpoint(flags,bosses);
  return prior===FANN_DRAIN_ROOM?FANN_AIR_ROOM:prior;
}

const a=FANN_AIR_LAYOUT;
export function makeFannAir(negativeLink=false){
return build(FANN_AIR_ROOM,'Воздушный карман',-17,23,[...a.mask],{
  sealBoundaries:true,piers:[],
  blocks:[
    // Above the drowned well is a continuous dry inspection shelf.
    // Its little stone rises are readable from the preceding landing.
    [1,1,12,4],[13,1,26,3],[27,1,43,4],[44,1,63,3],
    [64,1,77,4],[78,1,91,3],[92,1,101,3],[109,1,118,3],
    [1,11,90,16],[97,11,111,16],[118,11,118,19],
    [24,9,34,10],[50,10,57,10],[73,9,82,10],
    [91,20,96,32],[112,20,118,32],[97,30,111,32],
  ],
  steps:[
    ...a.boltTreads.map((y):[number,number,number]=>[102,108,y]),
    ...a.bankTreads.flatMap((y):[number,number,number][]=>[[...a.westBank,y],[...a.eastBank,y]]),
  ],
  water:[[...a.basin]],
  bells:[[...a.bell]],
  openings:[...(negativeLink?[[119,6,119,10] as [number,number,number,number]]:[]),[a.drain[0],a.drain[1],a.drain[0],a.drain[2]],[a.bolt[0],a.bolt[2],a.bolt[1],a.bolt[2]]],
},[
  {type:'start',x:4,y:10},
  ...(negativeLink?[{type:'gate',x:N.air[0],y:N.air[1],w:1,h:5,flag:UNDER_NEGATIVE_ENTRY_GATE,style:'stone'}]:[]),
  {type:'fannAirBubbles',...a.bubbles},
  {type:'sign',x:86,y:10,wall:true,...FANN_AIR_COPY.return},
  {type:'sign',x:a.refuge.x,y:a.refuge.y,wall:true,...FANN_AIR_COPY.breathe},
  {type:'current',x:a.current[0],y:a.current[1],w:a.current[2],h:a.current[3],flow:.45,readable:true},
],{
  zone:'caves',indoor:true,dark:.43,sceneryDensity:.014,platformRating:4,
  decorations:[
    {kind:'lantern',x:4,y:11},{kind:'lantern',x:26,y:9},{kind:'stalactite',x:41,y:4},
    {kind:'lantern',x:53,y:10},{kind:'lantern',x:75,y:9},{kind:'lantern',x:88,y:11},
    {kind:'lantern',x:94,y:17},{kind:'lantern',x:115,y:17},{kind:'lantern',x:102,y:24},
  ],
  note:'Два сухих берега служат входом и возвратом. Под каменным сводом между ними остаётся воздух.',
});

}
export const fannAir=makeFannAir();
