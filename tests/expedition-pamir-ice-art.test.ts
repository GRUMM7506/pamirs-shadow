import {expect,test} from 'vitest';
import {createHash} from 'node:crypto';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {expeditionPamirIceArchitecture,PAMIR_ICE_ART} from '../src/gfx/expedition-pamir-ice';
import {wrapText} from '../src/gfx/font';
import {paintScenery,type SceneGlow} from '../src/gfx/scenery';
import {PAMIR_ICE_SIGNS} from '../src/story/expedition-pamir-ice';
import {pamirIce} from '../src/world/expedition-pamir-ice';
import {boundaries,checkRoomShape,mapAnchor,ownsCell,parseRoom,type RoomDef} from '../src/world/room';
import {PAMIR_ICE_LEGACY_MASK,PAMIR_ICE_MASK,ICE_WOLF_LANES,iceWolfLane,isAuthoredPamirIce} from '../src/world/pamir-ice-lanes';
import {mask,run,TestHost} from './helpers';

const at=(x:number)=>Math.round(x*TILE);
type Rect={x:number;y:number;w:number;h:number;color:string};

function artwork(room=pamirIce){
  const architecture=expeditionPamirIceArchitecture(room);
  const rects:Rect[]=[];
  let balance=0;
  const sample={
    fillStyle:'',
    fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});},
    save(){balance++;},
    restore(){balance--;},
  };
  const glows:SceneGlow[]=[];
  paintScenery(sample as unknown as CanvasRenderingContext2D,{architecture,zid:'pamir',seed:0,items:[]},glows);
  expect(balance).toBe(0);
  expect(glows).toEqual([]);
  const covers=(color:string,x:number,y:number)=>rects.some(r=>r.color===color&&at(x)>=r.x&&at(x)<r.x+r.w&&at(y)>=r.y&&at(y)<r.y+r.h);
  return {rects,covers};
}
const cut=(room:RoomDef,x:number,y:number,tile:string):RoomDef=>({...room,rows:room.rows.map((r,i)=>i===y?r.slice(0,x)+tile+r.slice(x+1):r)});

test('physical Ice Slope braces back three actually grounded ledges without drawing solid curtains, footing or light',()=>{
  const {map}=parseRoom(pamirIce),out=artwork();
  for(const a of PAMIR_ICE_ART.braces)for(const x of a.posts){
    expect(map.get(x,a.beam),`tread ${x}/${a.beam}`).toBe(T.ONEWAY);
    expect(map.get(x,a.feet),`stone ${x}/${a.feet}`).toBe(T.SOLID);
    for(let y=a.beam+1;y<a.feet;y++){
      expect(map.get(x,y)).toBe(T.EMPTY);
      expect(out.covers('#33333d',x+.5,y+.4)).toBe(true);
    }
  }
  expect(out.covers('#33333d',50,44)).toBe(false);
  expect(out.covers('#33333d',84,29)).toBe(false);
  const altered=cut(pamirIce,53,45,'.');
  const artworkWithoutFoot=artwork(altered);
  expect(artworkWithoutFoot.covers('#33333d',53.5,43.8)).toBe(false);
  expect(artworkWithoutFoot.covers('#33333d',45.5,43.8)).toBe(true);
  const classic={...pamirIce,x:6,y:3,w:2,h:1,footprint:undefined};
  expect(artwork(classic).rects).toEqual([]);
  expect(artwork({...pamirIce,id:'p_road'}).rects).toEqual([]);
});

test('two dark painted sticks indicate the actual dry approach and catch lip; fake ice or gap never produces a false waypoint',()=>{
  const {map}=parseRoom(pamirIce),out=artwork(),a=PAMIR_ICE_ART.practice;
  expect([a.westPost,a.eastPost].map(x=>map.get(x,a.y))).toEqual([T.SOLID,T.SOLID]);
  for(let x=a.firstIce;x<=a.lastIce;x++)expect(map.get(x,a.y)).toBe(T.ICE);
  expect([map.get(36,45),map.get(39,45)]).toEqual([T.EMPTY,T.EMPTY]);
  expect(out.covers('#b76660',a.westPost+.5,a.y-14/TILE)).toBe(true);
  expect(out.covers('#b76660',a.eastPost+.5,a.y-14/TILE)).toBe(true);
  expect(artwork(cut(pamirIce,31,a.y,'#')).rects.some(r=>r.color==='#b76660')).toBe(false);
  const filled=artwork(cut(pamirIce,a.eastPost-1,a.y,'#'));
  expect(filled.covers('#b76660',a.eastPost+.5,a.y-14/TILE)).toBe(false);
  expect(filled.covers('#b76660',a.westPost+.5,a.y-14/TILE)).toBe(true);
});

test('native horizontal reversal on real ice starts to brake earlier than coasting; dry delimited signs describe no future route',()=>{
  const {map,ents}=parseRoom(pamirIce),a=PAMIR_ICE_ART.practice;
  const trial=(direction:number)=>{
    const p=new Player(),h=new TestHost(map);
    p.place(at(28.6)-p.body.w/2,at(a.y)-p.body.h);
    run(p,h,2,()=>0);p.body.vx=2.25;
    const start=p.cx;
    expect(p.onIce).toBe(true);
    run(p,h,19,()=>direction);
    expect([p.onIce,p.onGround,p.bottom]).toEqual([true,true,at(a.y)]);
    return {distance:p.cx-start,speed:p.body.vx};
  };
  const steer=trial(mask('left')),coast=trial(0);
  expect(steer.speed).toBeLessThan(coast.speed);
  expect(steer.distance).toBeLessThan(coast.distance);
  const signs=ents.filter(e=>e.type==='sign');
  for(const copy of [PAMIR_ICE_SIGNS.brake,PAMIR_ICE_SIGNS.return]){
    const sign=signs.find(e=>e.text===copy.text)!;
    expect(sign).toMatchObject(copy);
    expect(map.get(sign.x,sign.y)).toBe(T.EMPTY);
    expect(map.get(sign.x,sign.y+1)).toBe(T.SOLID);
    for(const text of [copy.text,copy.textTg,copy.textEn]){
      expect(wrapText(text,170).length).toBeLessThanOrEqual(4);
      expect(text).not.toMatch(/Ледник|Стопор|Glacier|Stopper|Пирях|Боздор|[’]/i);
    }
  }
  expect(ents.some(e=>['secret','qitem','coins','hint'].includes(e.type))).toBe(false);
});


test('four full avalanche/foundation cells leave the contour, never the terrain or scoped wolves and timber',()=>{
  const old={...pamirIce,footprint:[...PAMIR_ICE_LEGACY_MASK]};
  const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
  expect(pamirIce.footprint).toEqual(PAMIR_ICE_MASK);
  expect(sha(pamirIce.rows.join('\n'))).toBe('6ed7143af132a22dbf762af5dbfbb43d8ea62569a550049a066358a08c566c9d');
  expect(sha(JSON.stringify(pamirIce.ents))).toBe('113115d7058a5889893b927a8e1ed8998d70129572dd1f3db5d412fe3d2eab2d');
  expect(sha(JSON.stringify(pamirIce.decorations))).toBe('ad3396ddb185ea88781840dd2273749ab19a1fd185397efd5fbed25d4fe5403a');
  expect(checkRoomShape(pamirIce)).toEqual([]);
  const map=parseRoom(pamirIce).map;
  expect(map.data).toEqual(parseRoom(old).map.data);
  const removed:number[][]=[];
  for(let y=0;y<pamirIce.h;y++)for(let x=0;x<pamirIce.w;x++)if(ownsCell(old,x,y)&&!ownsCell(pamirIce,x,y)){
    removed.push([x,y]);for(let j=y*17;j<(y+1)*17;j++){
      expect(pamirIce.rows[j].slice(x*30,(x+1)*30)).toBe('#'.repeat(30));
      expect(Array.from({length:30},(_,k)=>map.get(x*30+k,j))).toEqual(Array(30).fill(T.SOLID));
    }
  }
  expect(removed).toEqual([[1,0],[2,0],[1,3],[2,3]]);
  const open=(r:RoomDef)=>[...boundaries(r)].flatMap(b=>Array.from({length:b.length},(_,i)=>[b.x+(b.dx?0:i),b.y+(b.dy?0:i)]).filter(([x,y])=>r.rows[y][x]!=='#')).sort();
  expect(open(pamirIce)).toEqual(open(old));expect(open(pamirIce)).toHaveLength(8);
  expect(mapAnchor(pamirIce)).toEqual([2.5,1.5]);expect(mapAnchor(pamirIce)).toEqual(mapAnchor(old));
  expect([isAuthoredPamirIce(old),isAuthoredPamirIce(pamirIce)]).toEqual([true,true]);
  expect(artwork(old).rects).toEqual(artwork(pamirIce).rects);
  expect(artwork(pamirIce).rects.length).toBeGreaterThan(25);
  const partial={...pamirIce,footprint:['01100','00111','11100','00000']};
  for(const bad of [partial,{...pamirIce,x:8},{...pamirIce,h:3},{...pamirIce,id:'p_road'}]){
    expect(isAuthoredPamirIce(bad)).toBe(false);expect(artwork(bad).rects).toEqual([]);
    expect(iceWolfLane(bad,51.5*TILE,45*TILE)).toBeUndefined();
  }
  for(const lane of ICE_WOLF_LANES){
    for(const room of [old,pamirIce]){
      expect(iceWolfLane(room,(lane.tx+.5)*TILE,(lane.ty+1)*TILE)).toEqual(lane);
      expect(iceWolfLane(room,(lane.tx+.5)*TILE+1,(lane.ty+1)*TILE)).toBeUndefined();
    }
  }
});
