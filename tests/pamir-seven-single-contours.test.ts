import {createHash} from 'node:crypto';
import {expect,test} from 'vitest';
import {T} from '../src/engine/tilemap';
import {EXPEDITION} from '../src/world/expedition';
import {CELL_H,CELL_W,checkRoomShape,mapAnchor,ownsCell,parseRoom,type RoomDef} from '../src/world/room';
import {previewOpenings} from '../src/world/preview-passages';
import {makeNestLedge} from '../src/world/expedition-nest-ledge';
import {isAuthoredLow} from '../src/world/low-route';
import {makeMillRoof,isAuthoredMillRoof} from '../src/world/expedition-mill-roof';
import {makeDryingBrake} from '../src/world/expedition-drying-brake';
import {isAuthoredBrake} from '../src/world/brake-route';
import {makeIceGully,isAuthoredIceGully} from '../src/world/expedition-ice-gully';
import {makeAshtFold} from '../src/world/expedition-asht-fold';
import {isAuthoredAshtFold} from '../src/world/asht-fold-route';
import {makeSatchel} from '../src/world/expedition-satchel';
import {isAuthoredSatchel} from '../src/world/satchel-route';
import {makeSaltStep} from '../src/world/expedition-salt-step';
import {isAuthoredSaltStep} from '../src/world/salt-step-route';

const sha=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
type Case={fn:(...v:boolean[])=>RoomDef;auth:(r:RoomDef)=>boolean;n:number;old:string[];now:string[];retired:[number,number];pin:[number,number];hash:string};
const cases:Case[]=[
  {fn:makeNestLedge,auth:isAuthoredLow,n:3,old:["11", "01", "01", "11", "01", "01", "11", "10"],now:["11", "01", "01", "01", "01", "01", "11", "10"],retired:[0, 3],pin:[1.5, 3.5],hash:'a63231b684416916e59e93967e7864b9a58e047439bd68d0e3519b9bba56df76'},
  {fn:makeMillRoof,auth:isAuthoredMillRoof,n:3,old:["11111", "10001"],now:["11111", "00001"],retired:[0, 1],pin:[2.5, 0.5],hash:'d6151825c25a464e1a5285d3d746e99b746036d6bd3045832bb28719f3429274'},
  {fn:makeDryingBrake,auth:isAuthoredBrake,n:3,old:["11", "01", "01", "11"],now:["11", "01", "01", "01"],retired:[0, 3],pin:[1.5, 1.5],hash:'1c4b782beb1a3fb9df3342fc8ed1511d2dcfcaaef80cbdba6aea7314304e4056'},
  {fn:makeIceGully,auth:isAuthoredIceGully,n:2,old:["0111", "0101", "1100", "1000"],now:["0111", "0100", "1100", "1000"],retired:[3, 1],pin:[1.5, 1.5],hash:'f753eb2039a73e8887c2e3976469f1da8e7e63304263cbc2d53a5821529dcb65'},
  {fn:makeAshtFold,auth:isAuthoredAshtFold,n:2,old:["1111", "0001"],now:["1111", "0000"],retired:[3, 1],pin:[1.5, 0.5],hash:'60e58575a13a74f24edc60a678745064c718b7881d922121dc5e70b467cade9e'},
  {fn:makeSatchel,auth:isAuthoredSatchel,n:2,old:["011111", "010000", "110000", "010000", "011110"],now:["011111", "010000", "010000", "010000", "011110"],retired:[0, 2],pin:[1.5, 2.5],hash:'5ec12275c28f430d00fa4b01b43147bba65324bf9f5bc88105b3b014b6591ad1'},
  {fn:makeSaltStep,auth:isAuthoredSaltStep,n:3,old:["011", "010", "111", "010"],now:["010", "010", "111", "010"],retired:[2, 0],pin:[1.5, 1.5],hash:'c9b33ed63620579ebcfc19b5685a5dd9ab68ddf493f1b177673cea417028bfb1'},
];

// Hashes of complete old RoomDefs except footprint, over all 44 exact
// a207e5e builder parameter combinations; neither walls nor objects may drift.
test('all forty-four original builder variants preserve exact raw geometry, actors and metadata',()=>{
  for(const c of cases){
    const variants=[];
    for(let i=0;i<1<<c.n;i++){
      const r=c.fn(...Array.from({length:c.n},(_,j)=>Boolean(i&(1<<j)))),{map}=parseRoom(r);
      const {footprint,...raw}=r;
      variants.push(raw);
      expect(footprint).toEqual(c.now);expect(mapAnchor(r)).toEqual(c.pin);expect(checkRoomShape(r)).toEqual([]);
      expect(c.auth(r)).toBe(true);expect(c.auth({...r,id:'other'})).toBe(false);
      expect(c.auth({...r,footprint:c.old})).toBe(false);
      const [cx,cy]=c.retired;
      expect(ownsCell(r,cx,cy)).toBe(false);
      for(let y=cy*CELL_H;y<(cy+1)*CELL_H;y++)for(let x=cx*CELL_W;x<(cx+1)*CELL_W;x++){
        expect(r.rows[y]?.[x]).toBe('#');expect(map.get(x,y)).toBe(T.SOLID);
      }
    }
    expect(sha(variants),c.now.join('/')).toBe(c.hash);
  }
});

test('the real Low marker moves from false stone to the supported right-hand shaft; all other markers stay put',()=>{
  const r=EXPEDITION.find(x=>x.id==='v_low')!;
  expect(mapAnchor(r)).toEqual([1.5,3.5]);expect(r.rows[59]?.[45]).toBe('.');
  expect(r.rows[59]?.[15]).toBe('#');
  const w=EXPEDITION.find(x=>x.id==='l_wheel')!;
  const roof=EXPEDITION.find(x=>x.id==='v_roof')!;
  expect(previewOpenings(roof,w,-1,1)).toEqual([]);
  expect(previewOpenings(w,roof,5,1)).toEqual([]);
});
