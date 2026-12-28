import {createHash} from 'node:crypto';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { TurnDeck,TurnPedal } from '../src/game/entities/turn-platform';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { makeTurnPlatform, TURN_PLATFORM_LAYOUT as a, TURN_PLATFORM_MASK, TURN_REAR_FLAG,isAuthoredTurnPlatform,turnPlatformCheckpoint } from '../src/world/expedition-turn-platform';
import { STONE_SHELTER_SAIL_GATE } from '../src/world/expedition-stone-shelter';
import { boundaries,CELL_H,CELL_W,checkRoomShape,mapAnchor,ownsCell,parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));
vi.mock('../src/ui/labels',()=>({promptLabel:vi.fn()}));

test('063 exact atlas outline and only the deliberately paired roof and west apertures',()=>{
  for(const [back,board] of [[false,false],[true,false],[true,true]] as const){
    const d=makeTurnPlatform(back,board),{map,ents}=parseRoom(d);
    expect([d.x,d.y,d.w,d.h,d.footprint]).toEqual([21,-6,7,6,TURN_PLATFORM_MASK]);
    expect(checkRoomShape(d)).toEqual([]);
    const clear=[];
    for(const b of boundaries(d))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)clear.push([x,y,map.get(x,y)]);
    }
    expect(clear.sort()).toEqual([
      ...(back?[163,164,165,166].map(x=>[x,0,T.EMPTY]):[]),
      ...(board?[57,58,59,60,61].map(y=>[0,y,T.EMPTY]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([
      TURN_REAR_FLAG,...(back?[STONE_SHELTER_SAIL_GATE]:[]),...(board?[TURN_REAR_FLAG]:[]),
    ]);
    expect(map.get(a.entry[0],a.entry[1]+1)).toBe(T.SOLID);
    expect(map.get(a.pedal[0],a.pedal[1]+1)).toBe(T.SOLID);
    expect(ents.some(e=>['save','coins','shrine','secret'].includes(e.type))).toBe(false);
    expect(map.data.includes(T.WATER)).toBe(false);
  }
});

function fixture(x:number,f:number,board=false){
  const p=new Player(),h=new TestHost(parseRoom(makeTurnPlatform(true,board)).map,['dash','double']);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>run(p,h,n,()=>mask(...keys));
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const walk=(to:number,tol=.27)=>{
    for(let i=0;i<90;i++){
      const d=to-cx();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(65,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('walk to '+to+' from '+cx()+' at '+feet());
  };
  const hop=(d:'left'|'right',n=25)=>{tick(n,d,'jump');tick(35);};
  const stand=(f:number)=>expect([feet(),p.onGround,p.inWater],`x=${cx()}`).toEqual([f,true,false]);
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(4);
  return {p,h,tick,feet,cx,walk,hop,stand};
}

test('the supported pedal requires real Dark, saves once, and deploys a collision-bearing deck across the catch',()=>{
  const q=fixture(36.5,62,true);
  const state={player:q.p,input:q.h.input,map:q.h.map,modal:null,
    save:{flags:{},bosses:[] as string[],coins:17,collected:['old']},
    autosave:vi.fn(),toastMsg:vi.fn(),game:{settings:{lang:'en'}},
  };
  const p=state as unknown as Play;
  const pedal=new TurnPedal(...a.pedal,true),deck=new TurnDeck(p,a.deck[0],a.deck[2],8);
  const press=()=>{q.tick(1);q.tick(1,'up');pedal.update(p);};
  press();expect(state.save.flags).toEqual({});
  state.save.bosses=['dark'];
  q.tick(1,'jump');press();expect(state.save.flags).toEqual({});
  q.tick(60);state.modal={} as never;press();expect(state.save.flags).toEqual({});
  state.modal=null;press();
  expect(state.save).toEqual({flags:{[TURN_REAR_FLAG]:1},bosses:['dark'],coins:17,collected:['old']});
  expect(state.autosave).toHaveBeenCalledTimes(1);
  expect(state.toastMsg).toHaveBeenLastCalledWith(expect.stringMatching(/rear shutter/),'#a0d4c7');
  press();expect(state.autosave).toHaveBeenCalledTimes(1);
  expect(deck.solid.y).toBe(54*TILE);
  for(let i=0;i<40;i++)deck.update(p);
  expect(deck.solid).toMatchObject({x:18*TILE,y:62*TILE,w:8*TILE,active:true,oneWay:true,dy:0});
  q.walk(20);q.stand(62);
  q.walk(12);q.stand(62);
  expect(new TurnDeck(p,a.deck[0],a.deck[2],8).solid.y).toBe(62*TILE);
  const fresh=fixture(27,62);
  fresh.walk(22);fresh.tick(15);fresh.stand(66);
  fresh.tick(17,'jump');fresh.tick(1);fresh.tick(34,'right','jump');fresh.tick(35);fresh.stand(62);
});

test('native Double crosses every authored level from the roof and returns without releasing the pedal',()=>{
  const q=fixture(165.5,5);
  q.walk(155.2,.15);q.tick(20);q.stand(8);
  q.walk(144.5);q.tick(15);q.stand(11);
  q.walk(104.5);q.tick(15);q.stand(13);
  q.walk(72.5);q.tick(165);q.stand(62);
  q.walk(36.5);q.stand(62);
  q.walk(80.4,.2);q.tick(12);
  for(let i=0;i<14&&q.feet()>17;i++){
    const prev=q.feet();
    q.tick(17,'jump');q.tick(1);q.tick(17,'jump');q.tick(38);
    expect(q.feet()).toBeLessThan(prev);
  }
  q.stand(17);
  q.walk(80.2,.22);
  q.tick(17,'jump');q.tick(1);q.tick(25,'right','jump');q.tick(35);q.stand(13);
  q.walk(112.9,.2);q.hop('right',18);q.stand(11);
  q.walk(146.35,.2);q.hop('right',18);q.stand(8);
  q.walk(155.2,.15);q.hop('right',18);q.stand(5);
  q.walk(165,.2);q.stand(5);
  expect(q.h.events).not.toContain('hazard');
});


test('all sixteen official Turn variants keep exactly their original stone, mechanism and entities; the false east crown is no longer owned',()=>{
  const variants=[];
  for(let i=0;i<16;i++){
    const [back,board,scree,saddle]=[0,1,2,3].map(j=>Boolean(i&(1<<j)));
    const r=makeTurnPlatform(back,board,scree,saddle),{map}=parseRoom(r);
    variants.push([r.rows,r.ents,r.decorations]);
    expect([r.x,r.y,r.w,r.h,r.indoor]).toEqual([21,-6,7,6,false]);
    expect(isAuthoredTurnPlatform(r)).toBe(true);
    expect(isAuthoredTurnPlatform({...r,x:r.x+1})).toBe(false);
    expect(isAuthoredTurnPlatform({...r,footprint:['0011111','0010001','0010000','1110000','0010000','0010000']})).toBe(false);
    expect(checkRoomShape(r)).toEqual([]);
    expect(mapAnchor(r)).toEqual([2.5,2.5]);
    expect(r.footprint?.join('').split('1').length).toBe(12);
    for(const cy of [0,1]){
      expect(ownsCell(r,6,cy)).toBe(false);
      for(let y=cy*CELL_H;y<(cy+1)*CELL_H;y++)for(let x=6*CELL_W;x<7*CELL_W;x++){
        expect(r.rows[y]?.[x]).toBe('#');expect(map.get(x,y)).toBe(T.SOLID);
      }
    }
  }
  // Actual official a207e5e4 builder output captured before this mask change.
  expect(createHash('sha256').update(JSON.stringify(variants)).digest('hex')).toBe('1832f530023da472830d0f63c4d9fb4be4f6238b16590dc61c68557a5a50aad5');
  const ready={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1},bosses:['dark'],abilities:['wall','swim','double']};
  expect(turnPlatformCheckpoint(ready)).toBe('p_turn');
  expect(turnPlatformCheckpoint({...ready,abilities:['wall','swim']})).not.toBe('p_turn');
  const alternate={flags:{p_return_report_sent:1,p_watch_saddle_done:1,'design:bag':1},bosses:[],abilities:[]};
  expect(turnPlatformCheckpoint(alternate)).toBe('p_turn');
  for(const flag of Object.keys(alternate.flags)){
    expect(turnPlatformCheckpoint({...alternate,flags:{...alternate.flags,[flag]:0}})).not.toBe('p_turn');
  }
});

test('the exact real Saddle braces are retained; no local art extends into the retired far east cells',async()=>{
  const {makeWatchSaddle}=await import('../src/world/expedition-watch-saddle');
  const {expeditionTurnSaddleBraces}=await import('../src/gfx/expedition-watch-saddle');
  const marks:[number,number,number,number,string][]=[],glows:unknown[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push([x,y,w,h,c.fillStyle]);}};
  const turn=makeTurnPlatform(true,true,true,true),saddle=makeWatchSaddle(true,true);
  const paint=expeditionTurnSaddleBraces(turn,saddle);
  expect(paint).toBeDefined();
  paint!(c as unknown as CanvasRenderingContext2D,glows as never[]);
  expect(marks).toHaveLength(229);
  expect(glows).toHaveLength(0);
  expect(marks.every(([x,,w])=>x+w<6*CELL_W*TILE)).toBe(true);
  expect(createHash('sha256').update(JSON.stringify([marks,glows])).digest('hex')).toBe('74a1964d8e624c8414db91db22baf8ce797eb10f3d4f01917cd52949bcea3cd8');
});

test('a separate right Scree chute remains one-way, and neither it nor the left hatch opens without both native proofs',async()=>{
  const {makePamirScree,pamirScreeDropOnly,pamirScreeUnlocked}=await import('../src/world/expedition-pamir-scree');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const turn=makeTurnPlatform(true,true,true,true),scree=makePamirScree(true,true,true);
  for(const [x,y] of [[73,101],[74,101],[75,101],[76,101],[82,101],[83,101],[84,101]])
    expect(turn.rows[y]?.[x]).toBe('.');
  expect([43,44,45,46].every(x=>!pamirScreeDropOnly(scree,x))).toBe(true);
  expect([52,53,54].every(x=>pamirScreeDropOnly(scree,x))).toBe(true);
  const s={flags:{},bosses:[],abilities:[]};
  expect(pamirScreeUnlocked(s)).toBe(false);
  expect(pamirScreeUnlocked({...s,bosses:['leopard']})).toBe(false);
  expect(pamirScreeUnlocked({...s,abilities:['hook']})).toBe(false);
  expect(pamirScreeUnlocked({...s,bosses:['leopard'],abilities:['hook']})).toBe(true);
  const forward=previewOpenings(turn,scree,2,6),reverse=previewOpenings(scree,turn,1,-1);
  expect(forward).toHaveLength(5);expect(reverse).toHaveLength(3);
  expect([...forward,...reverse].every(p=>p.verticalTravel&&p.gates.join()==='all:boss:leopard,ab:hook')).toBe(true);
});
