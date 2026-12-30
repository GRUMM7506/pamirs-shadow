import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Entity} from '../../src/game/entity';
import {CLOUD_PASTURE_LAYOUT} from '../../src/world/cloud-pasture-route';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {untilPhysical,type LineJourney} from './line-native';
import {advanceTo} from './salt-step-native';
import {hopToward} from './road-native';
import {walkUntil} from './flume-native';
import {D,J,L,R} from './well-native';
import {bodySnapshot,CLOUD,GAUGE,HISTORIC_KIT,ROCK,SATCHEL,SHEARS,SPUR,STEP,STEP_KIT,shearsBoot,stepAt,stepRead,WEST} from './shears-native';
export {bodySnapshot,CLOUD,GAUGE,HISTORIC_KIT,ROCK,SATCHEL,SHEARS,SPUR,STEP,STEP_KIT,stepAt,stepRead,WEST};
export const HORN='a_horn',RIM='rim_cloud_road';
export const CLOUD_MOUTHS={shears:[119,6,1,5],cloud:[0,23,1,5],horn:[149,6,1,5],rim:[103,0,4,1]} as const;
type W=Window&{__game:Game};
export async function cloudBoot(page:Page,room:string,extra:Partial<SaveData>={},lang:Lang='en'){
  return shearsBoot(page,room,{visited:[GAUGE,ROCK,STEP,SATCHEL,SHEARS],abilities:STEP_KIT,...extra,flags:{[WEST]:1,...extra.flags}},lang);
}
export function windRead(page:Page,ribbon=false,prompt=false){
  return page.evaluate(({ribbon,prompt,room,x,y})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
    // The shipped class name is minified. Require the unique authored
    // mount, the precise live actor bounds and its own compiled read-only
    // mounted/canLook predicates instead of constructor.name.
    type Lookout=Entity&{mounted(p:Play):boolean;canLook(p:Play):boolean};
    const authored=p.def.id===room?p.def.ents?.filter(e=>e.type==='cloudLookout'&&e.x===x&&e.y===y).length??0:0;
    const matches=p.def.id===room?p.ents.filter(e=>e.x===(x+.5)*16&&e.y===(y+1)*16&&e.w===12&&e.h===12&&!e.dead&&!e.enemy&&
      'mounted'in e&&typeof e.mounted==='function'&&'canLook'in e&&typeof e.canLook==='function') as Lookout[]:[];
    const marker=authored===1&&matches.length===1&&matches[0]!.mounted(p)?matches[0]:undefined;
    const lookReady=!!marker&&marker.canLook(p);
    let ink=0,promptLabels=0;
    if(ribbon&&marker){
      const c=new OffscreenCanvas(96,96).getContext('2d')!;
      marker.render(c as unknown as CanvasRenderingContext2D,p,(115.5-31.5)*16+48,(11-28)*16+60);
      const d=c.getImageData(0,0,96,96).data,cols=new Set<number>();
      for(let i=0;i<d.length;i+=4)if(d[i]===169&&d[i+1]===105&&d[i+2]===89&&d[i+3]===255)cols.add((i/4)%96);
      ink=cols.size;
    }
    if(prompt&&marker){
      // Read the real prompt emitted by this actor's renderer. The actual
      // full render then rebuilds the label queue, so the observer does not
      // leave extra labels or modify interaction, body, inventory or save.
      const labels=(p as unknown as {labels:((c:CanvasRenderingContext2D)=>void)[]}).labels;
      const before=labels.length,c=new OffscreenCanvas(96,96).getContext('2d')!;
      marker.render(c as unknown as CanvasRenderingContext2D,p,marker.x-Math.round(p.cam.rx(1)),marker.y-Math.round(p.cam.ry(1)));
      promptLabels=labels.length-before;
      g.render(1);
    }
    return {room:p.def.id,x:z.cx/16,feet:z.bottom/16,grounded:z.onGround,wind:p.wind(),time:p.time,
      marker:!!marker,authored,actorCount:matches.length,lookReady,promptLabels,ink,hp:p.hp,deaths:p.save.deaths,wet:z.inWater,words:p.toast?.raw??p.toast?.text??null};
  },{ribbon,prompt,room:CLOUD,x:CLOUD_PASTURE_LAYOUT.lookout[0],y:CLOUD_PASTURE_LAYOUT.lookout[1]});
}
export async function enterCloud(j:LineJourney){
  await j.through([R],CLOUD,950);await untilPhysical(j,[],CLOUD,28);
  await j.drive([],25);await stepAt(j,CLOUD,28);
  await j.drive([],120);return stepAt(j,CLOUD,28);
}
export async function returnShears(j:LineJourney){
  await j.through([L],SHEARS,650);await untilPhysical(j,[],SHEARS,11);
  await j.drive([],24);return stepAt(j,SHEARS,11);
}
export async function crossGap(j:LineJourney){
  await walkCloud(j,33.5,.23);await stepAt(j,CLOUD,28);
  await advanceTo(j,[R],s=>s.x>=34.8,'actual last west lip',30,1);
  const first=await windRead(j.page);
  expect(first.grounded).toBe(true);
  await j.drive([R,J],3);
  const landing=await advanceTo(j,[R,J],s=>s.ground&&(s.feet===28||s.feet===31)&&s.x>37.5,'actual leap across windy gap',80,1);
  await j.drive([],3);
  if(landing.feet===31)await hopToward(j.page,j,CLOUD,39.5,28);
  return stepAt(j,CLOUD,28);
}
export async function lookout(j:LineJourney){
  await walkCloud(j,51.5,.23);await stepAt(j,CLOUD,28);
  await hopToward(j.page,j,CLOUD,53.5,26);
  await walkCloud(j,95.5,.24);await stepAt(j,CLOUD,28);
  await walkCloud(j,97.5,.22);for(const f of [25,22,19,16,13,11])await hopToward(j.page,j,CLOUD,97.5,f);
  await walkCloud(j,115.8,.23);await j.drive([],8);
  return stepAt(j,CLOUD,11);
}
export async function dropWithWind(j:LineJourney,feet:number){
  await j.drive([D,J],2);
  for(let n=0;n<150;n++){
    const s=await windRead(j.page);
    if(s.grounded&&s.feet===feet)return stepAt(j,CLOUD,feet);
    await j.drive(s.x<97.35?[R]:s.x>97.7?[L]:[],1);
  }
  throw Error('Corrective ordinary descent in wind: '+JSON.stringify(await windRead(j.page)));
}
export async function backToGap(j:LineJourney){
  await walkCloud(j,97.5,.22);await stepAt(j,CLOUD,11);
  for(const f of [13,16,19,22,25,28])await dropWithWind(j,f);
  await walkCloud(j,78.5,.23);await stepAt(j,CLOUD,28);
  await hopToward(j.page,j,CLOUD,74.5,26);
  await walkCloud(j,49.5,.24);await stepAt(j,CLOUD,28);
  await walkCloud(j,39.5,.23);await hopToward(j.page,j,CLOUD,33.5,28);
  return stepAt(j,CLOUD,28);
}

export async function walkCloud(j:LineJourney,x:number,tol=.24){
 const s=await windRead(j.page);
 if(Math.abs(s.x-x)<tol)return;
 await walkUntil(j,s.x<x?R:L,x,1200);
 await j.drive([],2);
}
