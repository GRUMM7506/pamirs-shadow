import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { MovingPlatform } from '../src/game/entities/mech';
import type { Play } from '../src/game/play';
import { Player,type Ability } from '../src/game/player';
import {
  makePamirScree,PAMIR_SCREE_GATE,PAMIR_SCREE_LAYOUT as a,PAMIR_SCREE_MASK,pamirScreeDropOnly,pamirScreeUnlocked,
} from '../src/world/expedition-pamir-scree';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,TestHost } from './helpers';

vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

test('only explicitly paired faces cut the exact mask, no mailbag or reward',()=>{
  for(const [turn,drop,basket] of [[false,false,false],[true,false,false],[true,true,false],[true,false,true]] as const){
    const r=makePamirScree(turn,drop,basket),{map,ents}=parseRoom(r),open=[];
    expect(r.footprint).toEqual(PAMIR_SCREE_MASK);
    expect(checkRoomShape(r)).toEqual([]);
    for(const d of boundaries(r))for(let i=0;i<d.length;i++){
      const x=d.x+(d.dy?i:0),y=d.y+(d.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y]);
    }
    expect(open.sort()).toEqual([
      ...(turn?[43,44,45,46].map(x=>[x,0]):[]),
      ...(drop?[52,53,54].map(x=>[x,0]):[]),
      ...(basket?[43,44,45,46].map(x=>[x,118]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual(Array(open.length===0?0:turn&&drop||turn&&basket?2:1).fill(PAMIR_SCREE_GATE));
    expect(ents.filter(e=>['coins','boss','secret','lever','save'].includes(e.type))).toEqual([]);
    expect(map.get(a.ring[0],a.ring[1])).toBe(T.EMPTY);
    expect(map.get(22,39)).toBe(T.ONEWAY);
    expect(map.get(24,38)).toBe(T.SOLID);
    expect([43,46,51,52,53,54,55].filter(x=>pamirScreeDropOnly(r,x))).toEqual([52,53,54]);
  }
});

test('raw old victory formats work, but no forged ability or incomplete pair does',()=>{
  const ready={flags:{'boss:leopard':1},bosses:[],abilities:['hook']};
  expect(pamirScreeUnlocked(ready)).toBe(true);
  expect(pamirScreeUnlocked({...ready,flags:{},bosses:['leopard']})).toBe(true);
  expect(pamirScreeUnlocked({...ready,flags:{'boss:leopard':1,'ab:hook':1},abilities:[]})).toBe(false);
  expect(pamirScreeUnlocked({...ready,flags:{'boss:dark':1},bosses:['dark']})).toBe(false);
});

function fixture(abilities:Ability[]=['dash','hook','double'],options={turn:true,drop:false,basket:false}){
  const r=makePamirScree(options.turn,options.drop,options.basket);
  const pl=new Player(),h=new TestHost(parseRoom(r).map,abilities);
  let t=0;
  const s=a.shield;
  const visualState={map:h.map,player:pl,time:t} as Play;
  const shield=new MovingPlatform(visualState,s[0],s[1],s[2],s[3],s[4],s[5]);
  h.anchors=()=>[{x:(a.ring[0]+.5)*TILE,y:(a.ring[1]+.5)*TILE,active:true}];
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let k=0;k<n;k++){
      h.input.feed(mask(...keys));pl.update(h);shield.t++;visualState.time=++t;shield.update(visualState);
    }
  };
  const feet=()=>pl.bottom/TILE,cx=()=>pl.cx/TILE;
  const stand=(f:number)=>expect([feet(),pl.onGround,pl.inWater],`x=${cx()}, f=${feet()}, t=${t}`).toEqual([f,true,false]);
  const walk=(to:number,tol=.25)=>{
    for(let i=0;i<75;i++){
      const d=to-cx();
      if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(75,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const drop=()=>{tick(2,'down','jump');tick(27);};
  const hop=()=>{tick(32,'jump');tick(9);};
  const arrive=(x=44.5)=>{
    pl.place(x*TILE-pl.body.w/2,1);tick(30);
  };
  const place=(x:number,f:number)=>{pl.place(x*TILE-pl.body.w/2,f*TILE-pl.body.h);tick(4);};
  return {pl,h,tick,stand,walk,drop,hop,arrive,place,feet,cx,shield,time:()=>t};
}

test('real incoming ledge, dry descent, ground dead end and early safe return',()=>{
  const j=fixture();
  j.arrive();j.stand(4);
  j.walk(40);j.tick(30);j.stand(13);
  j.walk(11.55,.12);j.tick(70);j.stand(39);
  j.walk(14.5);j.stand(39);
  j.walk(8.5);for(const f of [37,34,31,28,25,22,19,16]){j.hop();j.stand(f);}
  j.tick(26,'right','jump');j.tick(15);j.stand(13);
  j.walk(44.5);for(const f of [10,7,4]){j.hop();j.stand(f);}
  j.tick(17,'jump');j.tick(1);j.tick(14,'jump');
  expect(j.feet()).toBeLessThan(0);
  expect(j.h.events.filter(e=>['hazard','deep','drown'].includes(e))).toEqual([]);
});

test('ride the actual descending shield, fail early into the net and retry by native airborne Hook',()=>{
  const j=fixture();
  j.place(14.5,39);j.tick(1,'up','dash');
  expect(j.pl.hookTarget).toBeNull();j.tick(32);
  // Board on a low swing, then ride the platform itself to the marked height.
  while(j.shield.y<36.6*TILE)j.tick(1);
  j.walk(20);
  for(let n=0;n<360&&j.pl.bottom!==j.shield.y;n++){
    if(j.pl.onGround&&j.feet()===39)j.tick(15,'jump');else j.tick(1);
  }
  expect(j.pl.bottom).toBe(j.shield.y);
  j.walk(22.25,.24);
  for(let n=0;n<360&&j.shield.y>33.12*TILE;n++)j.tick(1);
  expect(j.pl.bottom).toBe(j.shield.y);
  j.tick(12,'jump');j.tick(1,'up','dash');
  expect(j.pl.hookTarget,JSON.stringify({f:j.feet(),cy:j.pl.cy,x:j.cx(),t:j.time(),shield:j.shield.y/TILE})).toMatchObject({x:22.5*TILE,y:24.5*TILE});
  j.tick(58);j.stand(28);
  j.walk(27);j.stand(28);
  j.drop();j.stand(31);
  expect(j.h.events.filter(e=>['hazard','deep','drown'].includes(e))).toEqual([]);
});

test('lower postal shaft reaches its sealed landing and backtracks with ordinary jumps',()=>{
  const j=fixture();
  j.place(27.5,28);
  for(const f of [31,34,37,40,43,46,49,52,55,58]){j.drop();j.stand(f);}
  j.walk(45.25);j.drop();j.stand(61);
  for(let f=64;f<=115;f+=3){j.drop();j.stand(f);}
  expect(j.h.map.get(44,118)).toBe(T.SOLID);
  for(let f=112;f>=61;f-=3){j.hop();j.stand(f);}
  j.hop();j.walk(42);j.stand(58);
  j.walk(27.5);for(const f of [55,52,49,46,43,40,37,34,31,28]){j.hop();j.stand(f);}
  j.walk(22.5);j.drop();j.tick(45);j.walk(15.5);j.tick(35);j.stand(39);
});

test('an early low-shield jump cannot lock the ring; the real net catches the unassisted fall',()=>{
  const j=fixture(['hook']);
  j.place(21.5,38);
  expect(j.shield.y/TILE).toBeGreaterThan(37.8);
  j.tick(12,'jump');j.tick(1,'up','dash');
  expect(j.pl.hookTarget).toBeNull();
  j.tick(35);j.walk(15.5);j.tick(30);j.stand(39);
  j.tick(90,'right');
  expect(j.cx()).toBeLessThan(24);
});

test('previous Turn floor and braces are unchanged; new postal shaft descends and returns by actual dry treads',async()=>{
  const { makeTurnPlatform }=await import('../src/world/expedition-turn-platform');
  const before=makeTurnPlatform(true,true),after=makeTurnPlatform(true,true,true);
  for(let y=0;y<=62;y++)expect(after.rows[y]?.slice(0,86),`old Turn row ${y}`).toBe(before.rows[y]?.slice(0,86));
  const {map}=parseRoom(after),pl=new Player(),h=new TestHost(map,['dash','double','hook']);
  let t=0;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){h.input.feed(mask(...keys));pl.update(h);t++;}
  };
  const cx=()=>pl.cx/TILE,feet=()=>pl.bottom/TILE;
  const stand=(f:number)=>expect([feet(),pl.onGround,pl.inWater],`x=${cx()} f=${feet()} t=${t}`).toEqual([f,true,false]);
  const walk=(to:number,tol=.24)=>{
    for(let i=0;i<65;i++){
      const d=to-cx();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(75,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const drop=()=>{tick(2,'down','jump');tick(31);};
  const hop=()=>{tick(33,'jump');tick(10);};
  pl.place(80.5*TILE-pl.body.w/2,62*TILE-pl.body.h);tick(6);stand(62);
  walk(86.5);tick(26);stand(65);walk(85.5);drop();stand(68);
  walk(82.5);for(const f of [71,74,77,80,83,86,89,92,95,98]){drop();stand(f);}
  walk(74.5);drop();stand(100);
  drop();expect(pl.y).toBeGreaterThan(102*TILE);
  pl.place(74.5*TILE-pl.body.w/2,100*TILE-pl.body.h);tick(6);
  hop();stand(98);walk(82.5);for(const f of [95,92,89,86,83,80,77,74,71]){hop();stand(f);}
  walk(84.5);hop();stand(68);walk(86.5);hop();stand(65);tick(14,'jump');tick(22,'left','jump');tick(25);stand(62);
});

test('only the Turn has both outbound previews; the alternate chute does not advertise an upward world transition',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const turn=EXPEDITION.find(r=>r.id==='p_turn')!,scree=EXPEDITION.find(r=>r.id==='p_scree')!;
  const down=previewOpenings(turn,scree,2,6),up=previewOpenings(scree,turn,1,-1);
  expect(down).toHaveLength(5);expect(up).toHaveLength(3);
  expect(down.every(o=>o.verticalTravel&&o.gates.join('|')===PAMIR_SCREE_GATE)).toBe(true);
  expect(up.every(o=>o.verticalTravel&&o.gates.join('|')===PAMIR_SCREE_GATE)).toBe(true);
  // The basket post was implemented after this test was written. Preserve
  // the alternate chute restriction above, but require the actual paired
  // lower mouth and strict canonical gate instead of stale absence.
  const basket=EXPEDITION.find(r=>r.id==='t_basket')!;
  expect(basket).toBeDefined();
  for(const [seams,x,y] of [
    [previewOpenings(scree,basket,1,7),43,118],
    [previewOpenings(basket,scree,2,-1),73,-1],
  ] as const){
    expect(seams).toHaveLength(3);
    expect(seams.map(o=>[o.x,o.y,o.w,o.h])).toEqual([0,1,2].map(i=>[x+i,y,2,2]));
    expect(seams.every(o=>o.verticalTravel&&o.gates.join('|')===PAMIR_SCREE_GATE)).toBe(true);
  }
  // Mailbag is deliberately hidden from the old Scree vista. Once inside,
  // the actual four-tile return hatch advertises only its discovery gate.
  const {PAMIR_MAILBAG_EXIT_GATE}=await import('../src/world/mailbag-route');
  const {mailbagLinked}=await import('../src/story/expedition-mailbag-route');
  const mailbag=EXPEDITION.find(r=>r.id==='p_mailbag')!;
  const old=makePamirScree(true,true,true),om=parseRoom(old).map,sm=parseRoom(scree).map;
  expect(mailbag.secret).toBe(true);
  expect(mailbagLinked(mailbag,scree,'scree')).toBe(true);
  expect(mailbagLinked(mailbag,old,'scree')).toBe(false);
  for(let x=13;x<=16;x++)expect([om.get(x,0),sm.get(x,0),sm.get(x,1),sm.get(x,3),sm.get(x,6),sm.get(x,8),sm.get(x,10)]).toEqual([T.SOLID,T.EMPTY,T.EMPTY,T.ONEWAY,T.ONEWAY,T.ONEWAY,T.ONEWAY]);
  expect(scree.rows[13]).toBe(old.rows[13]);
  expect(scree.ents?.filter(e=>e.flag!==PAMIR_MAILBAG_EXIT_GATE)).toEqual(old.ents);
  expect(scree.ents?.filter(e=>e.flag===PAMIR_MAILBAG_EXIT_GATE)).toEqual([{type:'gate',x:13,y:0,w:4,h:1,flag:PAMIR_MAILBAG_EXIT_GATE,style:'stone'}]);
  expect(previewOpenings(scree,mailbag,0,-1)).toEqual([]);
  const reverse=previewOpenings(mailbag,scree,1,2);
  expect(reverse.map(o=>[o.x,o.y,o.w,o.h])).toEqual([43,44,45].map(x=>[x,33,2,2]));
  expect(reverse.every(o=>o.verticalTravel&&o.gates.join('|')===PAMIR_MAILBAG_EXIT_GATE)).toBe(true);
});
