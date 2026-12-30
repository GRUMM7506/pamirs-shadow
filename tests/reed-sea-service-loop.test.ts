import {createHash} from 'node:crypto';
import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {Player} from '../src/game/player';
import {hasGlyph,textWidth,wrapText} from '../src/gfx/font';
import {expeditionReedSeaArchitecture} from '../src/gfx/expedition-reed-sea';
import {makeReedSea,REED_SERVICE_LAYOUT,reedServiceMounted} from '../src/world/expedition-reed-sea';
import {boundaries,CELL_H,CELL_W,checkRoomShape,ownsCell,parseRoom,type RoomDef} from '../src/world/room';
import {TestHost,mask} from './helpers';

type Key=Parameters<typeof mask>[number];
const old=makeReedSea(true,true,true,true),fresh=makeReedSea(true,true,true,true,true);
const unsafe=['hazard','deep','drown','splash'];

test('only the measured 390 former stone tiles and two honest signs change; all old seams, actors and rewards survive',()=>{
  for(let i=0;i<16;i++){
    const [camp,edge,poplar,whisper]=[0,1,2,3].map(b=>Boolean(i&(1<<b)));
    const a=makeReedSea(camp,edge,poplar,whisper),b=makeReedSea(camp,edge,poplar,whisper,true);
    expect(checkRoomShape(b)).toEqual([]);
    expect(reedServiceMounted(b)).toBe(poplar);
    if(!poplar){expect(b).toEqual(a);continue;}
    expect(b.footprint).toEqual(a.footprint);
    expect(b.ents?.slice(0,a.ents?.length)).toEqual(a.ents);
    expect(b.ents?.slice(a.ents?.length).map(e=>e.type)).toEqual(['sign','sign']);
    expect(b.decorations).toEqual(a.decorations);
    const changes=[];
    for(let y=0;y<a.rows.length;y++)for(let x=0;x<a.rows[y]!.length;x++){
      if(a.rows[y]![x]===b.rows[y]![x])continue;
      expect(a.rows[y]![x]).toBe('#');
      expect(ownsCell(b,Math.floor(x/CELL_W),Math.floor(y/CELL_H))).toBe(true);
      expect(REED_SERVICE_LAYOUT.cuts.some(([l,t,r,z])=>x>=l&&x<=r&&y>=t&&y<=z)).toBe(true);
      changes.push(b.rows[y]![x]);
    }
    expect(changes.filter(c=>c==='.')).toHaveLength(375);
    expect(changes.filter(c=>c==='=')).toHaveLength(15);
    for(const face of boundaries(a))for(let n=0;n<face.length;n++){
      const x=face.x+(face.dy?n:0),y=face.y+(face.dx?n:0);
      expect(b.rows[y]![x],`face ${x},${y}`).toBe(a.rows[y]![x]);
    }
  }
  // A decorative brace may not appear where its actual supporting board was removed.
  const damaged=structuredClone(fresh);
  damaged.rows[58]=damaged.rows[58]!.slice(0,73)+'#'+damaged.rows[58]!.slice(74);
  expect(reedServiceMounted(damaged)).toBe(false);
});

function fixture(room:RoomDef,x:number,f:number){
  const h=new TestHost(parseRoom(room).map,[]),p=new Player();let t=0;
  const trace=createHash('sha256');
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const tick=(n:number,...keys:Key[])=>{for(let i=0;i<n;i++){
    h.input.feed(mask(...keys));p.update(h);t++;
    trace.update(JSON.stringify([p.cx,p.bottom,p.body.vx,p.body.vy,p.onGround,p.inWater,p.air,h.events.length]));
  }};
  const X=()=>p.cx/TILE,F=()=>p.bottom/TILE;
  function walk(to:number,tol=.24){
    for(let i=0;i<100;i++){
      const d=to-X();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(75,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+X()+' / '+F());
  }
  function stand(floor:number){expect([F(),p.onGround,p.inWater],`x${X()} t${t}`).toEqual([floor,true,false]);}
  function hop(dir?:'left'|'right',n=22){if(dir){tick(n,'jump',dir);tick(25);}else{tick(34,'jump');tick(10);}}
  function drop(){tick(2,'down','jump');tick(30);}
  const finish=()=>{expect(h.abilities).toEqual([]);expect(h.events.filter(e=>unsafe.includes(e))).toEqual([]);return {ticks:t,trace:trace.digest('hex')};};
  tick(7);return {p,h,X,F,stand,tick,walk,hop,drop,finish};
}
function oldForward(r:RoomDef){
  const z=fixture(r,52.5,46);z.stand(46);
  z.walk(49.5);for(const f of [43,40,37,34,31]){z.hop();z.stand(f);}
  z.walk(49.5);z.hop('right',25);z.stand(28);
  z.walk(120.5);z.hop('right',25);z.stand(28);z.walk(141.5);
  for(const f of [31,34,37,40,43]){z.drop();z.stand(f);}
  z.walk(142.5);for(const f of [46,49,52,55,58]){z.drop();z.stand(f);}
  z.walk(134.5);z.tick(22);z.stand(61);z.walk(108.5);z.stand(61);
  return z.finish();
}
function oldReverse(r:RoomDef){
  const z=fixture(r,108.5,61);z.stand(61);z.walk(142.5);
  for(const f of [58,55,52,49,46,43,40,37,34,31,28]){z.hop();z.stand(f);}
  z.walk(125.9);z.hop('left',24);z.stand(28);
  z.walk(48.5);z.tick(25);z.stand(31);
  for(const f of [34,37,40,43,46]){z.drop();z.stand(f);}
  z.walk(52.5);z.stand(46);return z.finish();
}
function fallbackForward(){
  const z=fixture(fresh,52.5,46);z.stand(46);
  z.walk(56.5);z.tick(25);z.stand(49);
  for(const f of [52,55,58]){z.drop();z.stand(f);}
  z.walk(67.5);z.stand(58);z.walk(72.5);z.tick(25);z.stand(61);
  z.walk(81.2);z.stand(61);z.hop('right',22);z.stand(58);
  z.walk(91.5);z.tick(25);z.stand(61);z.walk(101.8);z.stand(61);
  z.hop('right',35);z.stand(61);z.walk(108.5);z.stand(61);return z.finish();
}
function fallbackReverse(){
  const z=fixture(fresh,108.5,61);z.stand(61);
  z.hop('left',35);z.stand(61);z.walk(101.8);z.walk(90.5);z.hop('left',22);z.stand(58);
  z.walk(81.5);z.tick(25);z.stand(61);
  z.walk(72.5);z.hop('left',22);z.stand(58);
  z.walk(56.5);z.stand(58);for(const f of [55,52,49]){z.hop();z.stand(f);}
  z.hop('left',28);z.stand(46);z.walk(52.5);z.stand(46);return z.finish();
}
test('old routes replay identical physical frames; the optional dry detour saves >35% both ways without abilities',()=>{
  const priorForward=oldForward(old),priorReverse=oldReverse(old);
  expect(oldForward(fresh)).toEqual(priorForward);
  expect(oldReverse(fresh)).toEqual(priorReverse);
  expect(fallbackForward().ticks).toBeLessThan(priorForward.ticks*.65);
  expect(fallbackReverse().ticks).toBeLessThan(priorReverse.ticks*.65);
});

function upper(dir:'left'|'right'){
  const right=dir==='right',z=fixture(fresh,right?68.5:85.5,58);
  z.stand(58);z.hop(dir,35);z.stand(58);
  expect(right?z.X()>=73&&z.X()<=76:z.X()>=78&&z.X()<=81).toBe(true);
  z.hop(dir,31);z.stand(58);
  expect(right?z.X()>=78&&z.X()<=81:z.X()>=73&&z.X()<=76).toBe(true);
  z.hop(dir,right?35:42);z.stand(58);z.walk(right?85.5:68.5);z.stand(58);
  return z.finish().ticks;
}
function lower(dir:'left'|'right'){
  const right=dir==='right',z=fixture(fresh,right?68.5:85.5,58);
  z.walk(right?71.5:81.5);z.tick(25);z.stand(61);
  z.walk(right?81.2:72.5);z.stand(61);
  z.hop(dir,22);z.stand(58);z.walk(right?85.5:68.5);z.stand(58);return z.finish().ticks;
}
test('three deliberate ordinary jumps across repaired boards offer a genuine quicker choice; missed jumps leave a dry bed',()=>{
  for(const dir of ['left','right'] as const)expect(upper(dir)).toBeLessThan(lower(dir)*.8);
});

test('service signs use actual localized bitmap glyphs; repaired board hardware appears only on the mounted path',()=>{
  for(const e of fresh.ents!.slice(old.ents!.length)){
    for(const label of [e.text,e.textTg,e.textEn]){
      const text=String(label);
      expect([...text].every(ch=>ch===' '||hasGlyph(ch)),text).toBe(true);
      for(const line of wrapText(text,170))expect(textWidth(line)).toBeLessThanOrEqual(170);
    }
  }
  function paint(room:RoomDef){
    const marks:unknown[][]=[];
    const ctx={fillStyle:'',strokeStyle:'',lineWidth:0,beginPath(){},moveTo(x:number,y:number){marks.push(['move',x,y]);},lineTo(x:number,y:number){marks.push(['line',x,y]);},quadraticCurveTo(...p:number[]){marks.push(['curve',...p]);},stroke(){marks.push(['stroke',ctx.strokeStyle,ctx.lineWidth]);},fillRect(...p:number[]){marks.push(['rect',ctx.fillStyle,...p]);}};
    expeditionReedSeaArchitecture(room)!(ctx as unknown as CanvasRenderingContext2D,[]);
    return marks;
  }
  const a=paint(old),b=paint(fresh),tampered=structuredClone(fresh);
  tampered.rows[58]=tampered.rows[58]!.slice(0,73)+'#'+tampered.rows[58]!.slice(74);
  expect(paint(tampered)).toEqual(a);
  expect(b.length).toBeGreaterThan(a.length);
  // New hardware is one inserted patch, never modifies existing artwork.
  let first=0;while(first<a.length&&JSON.stringify(a[first])===JSON.stringify(b[first]))first++;
  const extra=b.length-a.length;
  expect(b.slice(first+extra)).toEqual(a.slice(first));
  for(const m of b.slice(first,first+extra)){
    if(m[0]==='move'||m[0]==='line'){
      expect(Number(m[1])).toBeGreaterThanOrEqual(54*TILE);
      expect(Number(m[1])).toBeLessThan(81*TILE);
      expect(Number(m[2])).toBeGreaterThan(49*TILE);
      expect(Number(m[2])).toBeLessThanOrEqual(61*TILE);
    }
  }
});
