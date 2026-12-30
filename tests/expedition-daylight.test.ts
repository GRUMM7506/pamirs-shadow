import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { boundaries,parseRoom } from '../src/world/room';
import { DAYLIGHT,daylight } from '../src/world/expedition-daylight';
import { RAIL,rail } from '../src/world/expedition-rail';
import { SOGD_RAIL } from '../src/world/sogd-shutters';

test('d193/d196 share a four-tile dry mouth gated only by the solved copper rail',()=>{
  for(const [room,x,edge,gate,landing] of [[rail,RAIL.daylightMouth,50,50,48],[daylight,DAYLIGHT.mouth,0,1,2]] as const){
    const {map,ents}=parseRoom(room);
    expect(ents).toContainEqual({type:'gate',x,y:gate,w:4,h:1,flag:SOGD_RAIL,style:'shutter'});
    for(let i=0;i<4;i++){
      expect(map.get(x+i,edge)).toBe(T.EMPTY);
      expect(map.get(x+i,landing)).toBe(T.ONEWAY);
    }
  }
});

test('the counterweight stands on a dry main floor away from the wisp undercroft',()=>{
  const {map,ents}=parseRoom(daylight);
  expect(ents.filter(e=>e.type==='sogdDaylight')).toEqual([{type:'sogdDaylight',x:51,y:44}]);
  expect([map.get(51,37),map.get(51,38),map.get(51,44),map.get(51,45)])
    .toEqual([T.SOLID,T.EMPTY,T.EMPTY,T.SOLID]);
  expect([map.get(36,45),map.get(39,45),map.get(40,45),map.get(43,45),map.get(48,45)])
    .toEqual([T.ONEWAY,T.ONEWAY,T.SOLID,T.SOLID,T.SOLID]);
  expect([map.get(47,57),map.get(47,58),map.get(47,59)]).toEqual([T.SOLID,T.EMPTY,T.EMPTY]);
  expect(ents).toContainEqual({type:'enemy',kind:'wisp',x:55,y:61});
  expect(ents).toContainEqual({type:'crystal',x:37,y:56});
  expect(ents).toContainEqual({type:'start',x:7,y:10});
  expect(ents.some(e=>e.type==='secret')).toBe(false);
});

test('the earned Market and roof seams remain cut; only the new Workshop mouth is cut west',()=>{
  const {map}=parseRoom(daylight);
  for(const b of boundaries(daylight)) for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const cut=(y===0&&x>=DAYLIGHT.mouth&&x<DAYLIGHT.mouth+4)||(x===59&&y>=40&&y<=44)||(x===0&&y>=6&&y<=10);
    expect(map.get(x,y),`${x},${y}`).toBe(cut?T.EMPTY:T.SOLID);
  }
});
