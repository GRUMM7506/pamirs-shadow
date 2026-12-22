/** Stage 133 game state observations and authentic keyboard route only. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Lamb,Ram,Sheep} from '../../src/game/entities/flock';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Lang} from '../../src/game/settings';
import type {SaveData} from '../../src/game/save';
import {atlasFlags,pasture,pier,trail,enterTrail,returnPier,toPierCover,trailBoot,trailFlockToExit,trailMap,trailWalkToFlock} from './asht-trail-native';
import {D,J,L,R,type WellNative} from './well-native';
import {hopToward} from './road-native';
import {dryDrop,dryRise} from './oxbow-native';

export const camp='a_camp',orchard='a_orchard',pastureLamb='lamb:pasture',trailLamb='lamb:trail',cache='coins:a_pasture:40,9';
type W=Window&{__game:Game};
export type PastureNative=WellNative&{page:Page};
type Cache=Play['ents'][number]&{key:string;revealed?:(p:Play)=>boolean};

export const pastureRead=(page:Page,render=false)=>page.evaluate(({render,tile,stone,cache,camp,orchard,pasture,pier,trail})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
  if(render)g.render(1);
  const rams=p.ents.filter(e=>!e.dead&&e.enemy&&e.w===22&&e.h===14) as Ram[];
  const sheep=p.ents.filter(e=>!e.dead&&'sprung'in e&&'fluffy'in e) as Sheep[];
  const lambs=p.ents.filter(e=>!e.dead&&'id'in e&&'found'in e) as Lamb[];
  const reward=p.ents.find(e=>!e.dead&&'key'in e&&e.key===cache) as Cache|undefined;
  const inspected=()=>{
    if(!reward)return null;
    const ctx=new OffscreenCanvas(124,96).getContext('2d');
    if(!ctx)throw Error('Expected detached 2D canvas for inspection');
    let glow=0;
    reward.lights(new Proxy(p,{get:(target,key)=>key==='lightLayer'?{add:()=>{glow++;}}:Reflect.get(target,key,target)}));
    reward.render(ctx as unknown as CanvasRenderingContext2D,p,62,48);
    return {x:reward.cx/tile,y:reward.cy/tile,hidden:!(reward.revealed?.(p)??true),glow,
      drawn:ctx.getImageData(0,0,124,96).data.some((n,i)=>i%4===3&&n>0)};
  };
  const solid=(x:number,y:number,w:number,h:number)=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w))).every(t=>t===stone);
  const flags=Object.fromEntries(Object.entries(p.save.flags).filter(([k])=>k.startsWith('lamb:')));
  return {room:p.def.id,x:z.cx/tile,feet:z.bottom/tile,y:z.cy/tile,ground:z.onGround,wet:z.inWater,air:z.air,hp:p.hp,damage:p.hitsTaken,deaths:p.save.deaths,
    abilities:p.save.abilities,checkpoint:p.save.saveId,coins:p.save.coins,shards:p.save.heartShards,visits:p.save.visited,collected:p.save.collected,
    ram:rams.map(o=>({x:o.cx/tile,f:(o.y+o.h)/tile,move:o.state,t:o.stateT,tell:o.windup,hp:o.hp,face:o.facing,
      visible:o.cx>=p.cam.x&&o.cx<=p.cam.x+p.cam.viewW&&o.cy>=p.cam.y&&o.cy<=p.cam.y+p.cam.viewH})),
    sheep:sheep.map(o=>({x:o.cx/tile,f:(o.y+o.h)/tile,enemy:o.enemy,damage:o.touchDamage})),
    lambs:lambs.map(o=>({id:o.id,x:o.cx/tile,f:(o.y+o.h)/tile})),lambFlags:flags,quest:p.save.flags['q:asht_water']??0,
    reward:inspected(),cover:p.fakeAlpha,lighting:p.lighting,sense:p.save.equipped.includes('sense'),
    senseGlints:p.parts.life.reduce((n,life,i)=>n+(life>0&&p.parts.colors[p.parts.col[i]!]=== '#7dffb0'?1:0),0),
    preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
    seals:p.def.id===pasture?{camp:solid(0,6,1,5),orchard:solid(43,0,4,1)}:null,
    noFutureVisits:!p.save.visited.includes(camp)&&!p.save.visited.includes(orchard),
    discovered:[pier,trail,pasture].filter(id=>p.save.visited.includes(id))};
},{render,tile:TILE,stone:T.SOLID,cache,camp,orchard,pasture,pier,trail});

export async function pastureBoot(page:Page,options:Partial<SaveData>={},lang:Lang='ru'){
  const j=await trailBoot(page,{...options,flags:{...atlasFlags,'q:asht_water':1,...options.flags}},lang);
  await onTrail(j);return {...j,page};
}
export async function onTrail(j:WellNative){
  await toPierCover(j);await enterTrail(j);await trailWalkToFlock(j);
}

export async function byInput(page:Page,j:WellNative,keys:string[],ok:(s:Awaited<ReturnType<typeof pastureRead>>)=>boolean,label:string,limit=250,batch=3){
  for(let x=0;x<=limit;x+=batch){
    const s=await pastureRead(page);
    if(ok(s))return s;
    await j.drive(keys,batch);
  }
  throw Error(label+': '+JSON.stringify(await pastureRead(page)));
}

const hop=async(j:PastureNative,room:string,from:number,to:number,f:number)=>{
  await j.walk(from,.23);
  return hopToward(j.page,j,room,to,f);
};
export async function stageTrailMouth(j:PastureNative,avoidOldLamb=true){
  if(avoidOldLamb){
    await j.walk(120.5,.23);
    await j.hop(L,1,35,22);await j.stand(trail,43);
  }
  for(const [from,to,f] of [[109.5,106.5,40],[105.5,102.5,37],[101.5,98.5,34],[97.5,94.5,31],[93.5,90.5,28],
    [72.5,69.5,26],[37,33.5,31],[19.5,15.5,28]] as const)await hop(j,trail,from,to,f);
  await j.walk(2.2,.23);await j.drive([],16);await j.stand(trail,28);
}
export async function stepWestOnTrail(j:PastureNative,approach=true){
  if(approach)await stageTrailMouth(j);
  await j.through([L],pasture,180);await j.drive([],20);await j.stand(pasture,28);
}
export async function returnTrail(j:WellNative){
  await j.through([R],trail,160);await j.drive([],20);await j.stand(trail,28);
}
async function backFromPastureBasin(j:PastureNative){
  const start=await j.state();
  if(start.x<77){
    await j.walk(73.5,.23);await j.hop(R,6,31,24);await j.stand(pasture,31);
    await hop(j,pasture,85.5,90.5,28);
  }
  if((await j.state()).x<108.5){
    await j.walk(105.5,.23);await j.drive([],20);await j.stand(pasture,31);
    await hop(j,pasture,107.5,110.5,28);
  }
}
export async function returnAllWayToPier(j:PastureNative){
  await backFromPastureBasin(j);await returnTrail(j);
  await hop(j,trail,33.5,37.5,29);
  await hop(j,trail,52.5,55.5,26);
  await j.walk(113.3,.23);await j.drive([],20);await j.stand(trail,43);
  await j.hop(R,3,36,22);
  await j.stand(trail,43);
  await trailFlockToExit(j);await returnPier(j);await j.stand(pier,11);
}

export async function ramFloor(j:PastureNative){
  await j.walk(102.5,.23);await j.drive([],9);await j.stand(pasture,31);
  const told=await byInput(j.page,j,[L],s=>s.ram.some(o=>o.move===1&&o.tell>=25),'ram warns at the first real approach',120,1);
  expect(told).toMatchObject({room:pasture,hp:5,deaths:0,feet:31});
  return told;
}
export async function ramRefuge(j:PastureNative){
  await hopToward(j.page,j,pasture,94.2,28);
  await j.stand(pasture,28);
}
/** Cross over the return charge only after the first east run has safely passed under the ridge. */
export async function leaveRamRefuge(j:PastureNative){
  await byInput(j.page,j,[],s=>s.ram.some(o=>o.x>102.5&&o.move===0&&o.t>=48),
    'the first rush recovers on the east side below the refuge',340,1);
  await j.drive([D,J],2);
  await byInput(j.page,j,[],s=>s.ground&&s.feet===31,'walk down through the one-way refuge',42,1);
  const second=await byInput(j.page,j,[R],s=>s.ram.some(o=>o.move===1&&o.face<0&&o.tell>=25),
    'bait a fresh westward warning from the quiet side',95,1);
  expect(second).toMatchObject({room:pasture,hp:5,deaths:0,feet:31});
  // Wait through most of the tell: an immediate jump lands before the Ram crosses.
  await byInput(j.page,j,[],s=>s.ram.some(o=>o.move===1&&o.tell>0&&o.tell<=8),
    'jump on the last hoof-scrapes of the return warning',42,1);
  await hopToward(j.page,j,pasture,106.4,31);
}
export async function lambFooting(j:PastureNative,touch:boolean){
  if((await j.state()).x>76){
    await ramFloor(j);
    await ramRefuge(j);
    await byInput(j.page,j,[],s=>s.ram.some(o=>o.face>0&&(o.move===3||o.move===4)),'ram has finished its charge to the east',260,1);
    await hop(j,pasture,79.0,74.5,28);
  }
  await j.walk(touch?53.5:56.5,.23);await j.drive([],12);
  await j.stand(pasture,28);
}
export async function cacheFloor(j:PastureNative,inside:boolean){
  const s=await j.state();
  if(s.bottom!==46){
    await j.walk(104.75,.2);await j.drive([],16);await j.stand(pasture,31);
    for(const f of [34,37,40,43,46])await dryDrop(j,pasture,f);
  }
  await j.walk(inside?96.5:104.5,.24);await j.drive([],12);await j.stand(pasture,46);
}
export async function cacheReturn(j:PastureNative){
  await j.walk(104.5,.22);
  for(const f of [43,40,37,34,31])await dryRise(j,pasture,f);
  await hop(j,pasture,107.5,110.5,28);
}
export async function checkFutureRock(page:Page,j:PastureNative){
  await lambFooting(j,false);
  // The not-yet-built Orchard has no false ladder. Inspect both boundary strips
  // and use the normal optional lookout's low rock to check directional attempts.
  await hop(j,pasture,49.5,45.9,25);
  await j.drive([J],18);await j.drive([],2);await j.drive([J],19);await j.drive([],22);
  expect(await pastureRead(page,true)).toMatchObject({room:pasture,preview:null,seals:{camp:false,orchard:true}});
  await j.walk(38.5,.24);await j.drive([L,'KeyC'],15);await j.drive([],18);
}
export async function mapMarks(page:Page,j:WellNative){
  await trailMap(page,j);
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    if(!p.modal)throw Error('Expected actual open map');
    const c=new OffscreenCanvas(960,540).getContext('2d');
    if(!c)throw Error('Expected temporary canvas');
    let marks=0;
    const ctx=new Proxy(c,{
      get(t,k){
        if(k==='fillRect')return(x:number,y:number,w:number,h:number)=>{
          if(t.fillStyle==='#7dffb0'&&w===3&&h===3)marks++;
          t.fillRect(x,y,w,h);
        };
        const v=Reflect.get(t,k,t);return typeof v==='function'?v.bind(t):v;
      },
      set(t,k,v){return Reflect.set(t,k,v,t);},
    });
    p.modal.render(ctx as unknown as CanvasRenderingContext2D,p);
    return marks;
  });
}
