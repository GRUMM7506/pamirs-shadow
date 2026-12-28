import { HISOR_GUARDIANS,type SaveData } from '../game/save';
import type { RoomDef } from './room';

/** This is a late expedition return, not a grant of new progression. Old archives
 * without the actual dispatch and return reports retain the ordinary route. */
export const TUGAI_CITY_RETURN_STORY=['c_dispatch_done','c_caller_met','p_return_report_sent','design:post'] as const;
export const TUGAI_CITY_RETURN_KEYS=[...HISOR_GUARDIANS.map(id=>'boss:'+id),...TUGAI_CITY_RETURN_STORY];
export const TUGAI_CITY_RETURN_GATE='all:'+TUGAI_CITY_RETURN_KEYS.join(',');
type Dir='l'|'r'|'u'|'d';

const positive=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>0;
export function tugaiCityReturnAllowed(s:Pick<SaveData,'flags'|'bosses'>):boolean{
  return HISOR_GUARDIANS.every(id=>(Array.isArray(s.bosses)&&s.bosses.includes(id))||positive(s.flags?.['boss:'+id])||(s.flags?.['boss:'+id] as unknown)===true)
    && TUGAI_CITY_RETURN_STORY.every(id=>positive(s.flags?.[id]));
}

export function tugaiCityPair(a:RoomDef,b:RoomDef):boolean{
  return a.id==='c_underpass'&&b.id==='t_edge'||a.id==='t_edge'&&b.id==='c_underpass';
}

function exactMount(r:RoomDef,x:number):boolean{
  const mounts=r.ents?.filter(e=>e.type==='gate'&&e.flag===TUGAI_CITY_RETURN_GATE);
  return mounts?.length===1&&mounts[0].x===x&&mounts[0].y===11&&mounts[0].w===1&&mounts[0].h===4&&mounts[0].style==='shutter';
}

export function tugaiCityLinked(a:RoomDef|undefined,b:RoomDef|undefined):boolean{
  if(!a||!b||!tugaiCityPair(a,b))return false;
  const city=a.id==='c_underpass'?a:b,edge=a.id==='t_edge'?a:b;
  return city.x===4&&city.y===6&&city.w===2&&city.h===1&&city.footprint?.join('/')==='11'
    &&edge.x===6&&edge.y===6&&edge.w===3&&edge.h===2&&edge.footprint?.join('/')==='111/001'
    &&exactMount(city,59)&&exactMount(edge,0)
    &&[11,12,13,14].every(y=>city.rows[y]?.slice(58,60)==='..'&&edge.rows[y]?.slice(0,2)==='..')
    &&city.rows[15]?.slice(58,60)==='##'&&edge.rows[15]?.slice(0,2)==='##';
}

export function tugaiCityGateProof(a:RoomDef,b:RoomDef|undefined,s:Pick<SaveData,'flags'|'bosses'>,at?:readonly [number,number]):boolean{
  return tugaiCityLinked(a,b)&&(!at||at[0]===(a.id==='c_underpass'?59:0)&&at[1]===11)&&tugaiCityReturnAllowed(s);
}

export function tugaiCityCrossingMatches(a:RoomDef,b:RoomDef,dir:Dir,y:number):boolean{
  return tugaiCityLinked(a,b)&&dir===(a.id==='c_underpass'?'r':'l')&&y>=11&&y<=14;
}

export function tugaiCityGraphAllows(a:RoomDef,b:RoomDef,dir:Dir,y:number,keys:ReadonlySet<string>):boolean{
  return tugaiCityCrossingMatches(a,b,dir,y)&&TUGAI_CITY_RETURN_KEYS.every(k=>keys.has('flag:'+k));
}
