import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { Player,windGust } from '../src/game/player';
import { makeSnowBowl,SNOW_BOWL_GATE,isAuthoredSnowBowl,snowBowlCheckpoint } from '../src/world/expedition-snow-bowl';
import { makeWindWhistle } from '../src/world/expedition-wind-whistle';
import { shelterSailUnlocked } from '../src/world/expedition-stone-shelter';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

test('Bowl seals the high Hook aperture and admits only the actually paired dry shutters',()=>{
  for(const [whistle,back] of [[false,false],[true,false],[true,true]] as const){
    const d=makeSnowBowl(whistle,back);
    expect(isAuthoredSnowBowl(d)).toBe(true);
    expect(checkRoomShape(d)).toEqual([]);
    const gates=d.ents!.filter(o=>o.type==='gate');
    expect(gates.map(o=>[o.x,o.y,o.flag])).toEqual([
      ...(whistle?[[120,108,SNOW_BOWL_GATE]]:[]),...(back?[[179,108,SNOW_BOWL_GATE]]:[]),
    ]);
    for(const b of boundaries(d))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      expect(d.rows[y]![x],`${x},${y}`).toBe(
        ((whistle&&x===120)||(back&&x===179))&&y>=108&&y<=112?'.':'#',
      );
    }
    expect(d.ents!.some(o=>['save','secret','lever','enemy','coins'].includes(o.type))).toBe(false);
  }
});

test('d538/d539 join the exact Whistle cell and preserve true Dark or old boss-list victory plus owned Wings',()=>{
  const a=makeWindWhistle(true,true),b=makeSnowBowl(true,false);
  for(const p of [previewOpenings(a,b,5,2),previewOpenings(b,a,3,6)]){
    expect(p).toHaveLength(4);
    expect(p.every(o=>!o.verticalTravel&&o.gates.join('|')===SNOW_BOWL_GATE)).toBe(true);
  }
  const old={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1},bosses:['dark']};
  expect(snowBowlCheckpoint({...old,abilities:['wall','swim','double']})).toBe('p_bowl');
  expect(snowBowlCheckpoint({...old,abilities:['wall','swim']})).not.toBe('p_bowl');
  expect(shelterSailUnlocked({flags:{'boss:dark':1},bosses:[],abilities:['double']})).toBe(true);
  expect(shelterSailUnlocked({flags:{},bosses:['dark'],abilities:['double']})).toBe(true);
  expect(shelterSailUnlocked({flags:{},bosses:['dark'],abilities:[]})).toBe(false);
  expect(shelterSailUnlocked({flags:{},bosses:[],abilities:['double']})).toBe(false);
});

function bowl(x:number,f:number){
  const d=makeSnowBowl(true,true), h=new TestHost(parseRoom(d).map,['wall','dash','double','swim']),p=new Player();
  let t=0;
  h.wind=()=>windGust(t)*(d.wind??0);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){run(p,h,1,()=>mask(...keys));t++;}
  };
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const rest=()=>tick(30);
  const walk=(to:number,tolerance=.4)=>{
    for(let i=0;i<30;i++){
      const dx=to-cx();if(Math.abs(dx)<=tolerance)return;
      tick(Math.max(dx<0?6:1,Math.min(85,Math.floor((Math.abs(dx)-.22)*6))),dx>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const stand=(y:number)=>expect([feet(),p.onGround,p.inWater],`x=${cx()}`).toEqual([y,true,false]);
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(4);
  return {p,h,feet,cx,tick,rest,walk,stand,time:()=>t};
}

test('native short dash over the tongue lands at the overlook and returns before the draft edge',()=>{
  const j=bowl(122.5,113);
  j.walk(142.5);j.stand(113);
  const cross=(dir:'left'|'right')=>{
    j.tick(dir==='right'?23:26,dir,'jump');j.tick(1,dir);
    j.tick(9,dir,'dash');j.tick(26,dir);j.rest();j.stand(113);
  };
  cross('right');expect(j.cx()).toBeGreaterThan(152);
  j.walk(174);j.stand(113);
  j.walk(152.2,.22);cross('left');expect(j.cx()).toBeLessThan(142);
  j.walk(122.5);j.stand(113);
});

test('early departure falls into the dry drift and each side offers a deliberate safe retry',()=>{
  for (const [dir,tie] of [['left',144.2],['right',150.7]] as const){
    const j=bowl(142.5,113);
    j.tick(39,'right');j.rest();
    expect(j.feet()).toBeGreaterThan(113);
    j.walk(147);j.stand(118);
    const before=j.time();
    j.walk(dir==='left'?145.6:149.3);
    j.tick(12,'jump');j.tick(14,dir,'jump');j.rest();j.stand(116);
    j.walk(tie);
    j.tick(8,'jump');j.tick(20,dir,'jump');j.rest();j.stand(113);
    expect(j.time()-before).toBeLessThan(240);
    expect(j.h.events.filter(e=>['deep','drown','hazard','djump'].includes(e))).toEqual([]);
  }
});


test('the two lip jumps admit a range of Dash timings, not a one-frame trick',()=>{
  for(const [dir,start] of [['right',142.5],['left',152.2]] as const){
    const landed:number[]=[];
    for(let jumpHold=12;jumpHold<=36;jumpHold++){
      const j=bowl(start,113);
      j.tick(jumpHold,dir,'jump');j.tick(1,dir);
      j.tick(9,dir,'dash');j.tick(26,dir);j.rest();
      if(j.feet()===113 && (dir==='right'?j.cx()>152:j.cx()<143))landed.push(jumpHold);
    }
    expect(landed,dir).toEqual(expect.arrayContaining(dir==='right'?[22,23,24]:[25,26,27]));
    expect(landed.length,dir).toBeGreaterThanOrEqual(7);
  }
});
