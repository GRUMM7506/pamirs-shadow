import { expect,test,vi } from 'vitest';
import {createHash} from 'node:crypto';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { TugaiSurvey } from '../src/game/entities/tugai-survey';
import type { Play } from '../src/game/play';
import { Player } from '../src/game/player';
import { POST_BASKET_FLAG } from '../src/world/expedition-post-basket';
import {
  makeSurveyLookout,SURVEY_LOOKOUT_LAYOUT as a,SURVEY_LOOKOUT_MASK,SURVEY_LOOKOUT_LEGACY_MASK,isAuthoredSurveyLookout,
  SURVEY_LOOKOUT_FORK_GATE,surveyLookoutCampExitUnlocked,
} from '../src/world/expedition-survey-lookout';
import { boundaries,checkRoomShape,mapAnchor,ownsCell,parseRoom } from '../src/world/room';
import { SURVEY as Q } from '../src/world/tugai-survey';
import { mask,TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

test('correct footprint, exact paired faces, no secret, inherited flags rather than a new story',()=>{
  for(const [basket,camp,fork] of [[false,false,false],[true,false,false],[true,true,true]] as const){
    const d=makeSurveyLookout(basket,camp,fork),{map,ents}=parseRoom(d),open=[];
    expect(d.footprint).toEqual(SURVEY_LOOKOUT_MASK);expect(checkRoomShape(d)).toEqual([]);
    for(const e of boundaries(d))for(let i=0;i<e.length;i++){
      const x=e.x+(e.dy?i:0),y=e.y+(e.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y]);
    }
    expect(open.sort()).toEqual([
      ...(basket?[40,41,42,43,44].map(y=>[119,y]):[]),
      ...(camp?[40,41,42,43,44].map(y=>[0,y]):[]),
      ...(fork?[43,44,45,46].map(x=>[x,67]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([
      ...(basket?[POST_BASKET_FLAG]:[]),...(fork?[SURVEY_LOOKOUT_FORK_GATE]:[]),
    ]);
    expect(ents.filter(e=>e.type==='tugaiSurvey').map(e=>[e.part,e.x,e.y])).toEqual([
      ['bridge',...a.bridge],['reeds',...a.reeds],
    ]);
    expect(ents.some(e=>['coins','secret','save','npc'].includes(e.type))).toBe(false);
    expect(map.get(106,47)).toBe(T.WATER);expect(map.get(106,45)).toBe(T.SOLID);
  }
  expect(surveyLookoutCampExitUnlocked({flags:{[Q.quest]:1}})).toBe(true);
  expect(surveyLookoutCampExitUnlocked({flags:{[POST_BASKET_FLAG]:1}})).toBe(true);
  expect(surveyLookoutCampExitUnlocked({flags:{[Q.bridge]:1,[Q.reeds]:1}})).toBe(false);
});

function route(postOnly=false){
  const d=makeSurveyLookout(true),{map}=parseRoom(d),p=new Player(),h=new TestHost(map);
  const flags:Record<string,number>=postOnly?{[POST_BASKET_FLAG]:1}:{[POST_BASKET_FLAG]:1,[Q.quest]:1};
  const writes:Record<string,number>[]=[],lines:string[]=[];
  const runtime={
    def:d,game:{settings:{lang:'en'}},player:p,input:h.input,modal:null,save:{flags,coins:73},
    autosave:()=>writes.push({...flags}),toastMsg:(msg:string)=>lines.push(msg),
  } as unknown as Play;
  const bridge=new TugaiSurvey(...a.bridge,'bridge'),reeds=new TugaiSurvey(...a.reeds,'reeds');
  let ticked=0;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);bridge.update(runtime);reeds.update(runtime);ticked++;
    }
  };
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const stand=(f:number)=>expect([feet(),p.onGround,p.inWater],`x=${cx()} f=${feet()} t=${ticked}`).toEqual([f,true,false]);
  const walk=(to:number,tol=.23)=>{
    for(let i=0;i<65;i++){
      const d=to-cx();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(75,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const hop=()=>{tick(34,'jump');tick(10);};
  const drop=()=>{tick(2,'down','jump');tick(29);};
  const inspect=()=>{tick(1,'up');tick(5);};
  p.place(119.3*TILE-p.body.w/2,45*TILE-p.body.h);tick(8);
  return {p,h,tick,stand,walk,hop,drop,inspect,runtime,flags,writes,lines};
}

test('one real dry route reaches both native observations at distinct heights and exits the same east face',()=>{
  const j=route();
  j.stand(45);j.walk(106.5);j.inspect();j.inspect();
  expect(j.flags[Q.bridge]).toBe(1);expect(j.flags[Q.reeds]).toBeUndefined();
  expect(j.lines.at(-1)).toContain('root');
  j.walk(96.5);
  for(const f of [42,39,36,33]){j.hop();j.stand(f);}
  j.walk(56.5);
  for(const f of [31,28,25]){j.hop();j.stand(f);}
  j.tick(2,'jump');j.tick(1,'up');
  expect(j.flags[Q.reeds]).toBeUndefined();j.tick(45);j.stand(25);
  j.inspect();j.inspect();
  expect(j.writes).toEqual([
    {[POST_BASKET_FLAG]:1,[Q.quest]:1,[Q.bridge]:1},
    {[POST_BASKET_FLAG]:1,[Q.quest]:1,[Q.bridge]:1,[Q.reeds]:1},
  ]);
  expect(j.lines.at(-1)).toContain('bird');
  expect(j.runtime.save.coins).toBe(73);
  expect(j.flags[Q.route]).toBeUndefined();
  for(const f of [28,31,33]){j.drop();j.stand(f);}
  j.walk(96.5);
  for(const f of [36,39,42,45]){j.drop();j.stand(f);}
  j.walk(119.5);j.tick(14,'right');
  expect(j.p.cx).toBeGreaterThan(120*TILE);
  expect(j.h.events.filter(e=>['hazard','deep','drown','splash'].includes(e))).toEqual([]);
});

test('legitimate postal traveller without Arzu’s quest can look, return dry, and earns no flags or gifts',()=>{
  const j=route(true);
  j.walk(106.5);j.inspect();
  expect(j.lines.at(-1)).toContain('passage is still sealed');
  j.walk(96.5);for(let i=0;i<4;i++)j.hop();
  j.walk(56.5);for(let i=0;i<3;i++)j.hop();
  j.stand(25);j.inspect();
  expect(j.lines.at(-1)).toContain('passage is still sealed');
  expect(j.flags).toEqual({[POST_BASKET_FLAG]:1});expect(j.writes).toEqual([]);
  expect(j.runtime.save.coins).toBe(73);
  for(let i=0;i<3;i++)j.drop();
  j.walk(96.5);for(let i=0;i<4;i++)j.drop();j.stand(45);
  j.walk(119.5);j.tick(14,'right');expect(j.p.cx).toBeGreaterThan(120*TILE);
});

test('legacy sightline does not inherit the new-height interaction guard',()=>{
  const j=route();
  j.walk(106.5);j.stand(45);
  j.runtime.def={...j.runtime.def,w:1,h:1,footprint:undefined};
  j.inspect();
  expect(j.flags[Q.bridge]).toBe(1);
  expect(j.lines.at(-1)).toContain('старого моста');
});

test('the old watercourse overlook is dry and reversible without pretending the west camp is installed',()=>{
  const j=route(true);
  j.walk(96.5);
  for(const f of [42,39,36,33]){j.hop();j.stand(f);}
  j.walk(23.5);j.stand(33);
  for(const f of [36,39,42,45]){j.drop();j.stand(f);}
  j.walk(10);j.tick(60,'left');j.stand(45);
  expect(j.p.cx/TILE).toBeGreaterThan(8);
  j.walk(23.5);
  for(const f of [42,39,36,33]){j.hop();j.stand(f);}
  j.walk(96.5);j.stand(33);
});

test('the post seam stays reciprocal and only the actual Camp supplies Arzu’s quest',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const {surveyLookoutHasQuestSource}=await import('../src/world/expedition-survey-lookout');
  const basket=EXPEDITION.find(r=>r.id==='t_basket')!,lookout=EXPEDITION.find(r=>r.id==='t_survey_lookout')!;
  for(const seams of [previewOpenings(basket,lookout,-1,0),previewOpenings(lookout,basket,4,2)]){
    expect(seams).toHaveLength(4);
    expect(seams.every(s=>!s.verticalTravel&&s.gates.join('|')===POST_BASKET_FLAG)).toBe(true);
  }
  expect(EXPEDITION.some(r=>r.id==='t_survey_fork')).toBe(true);
  expect(surveyLookoutHasQuestSource(EXPEDITION)).toBe(true);
  const reserved={id:'t_camp',w:3,h:3,footprint:['111','001','011'],ents:[]};
  const arzu={type:'tugaiSurvey',x:2,y:3,part:'arzu'};
  expect(surveyLookoutHasQuestSource([reserved])).toBe(false);
  expect(surveyLookoutHasQuestSource([{...reserved,w:1,h:1,ents:[arzu]}])).toBe(false);
  expect(surveyLookoutHasQuestSource([{...reserved,ents:[arzu]}])).toBe(true);
});


test('three solid roof and bank cells leave atlas ownership only, preserving all eight stage variants',()=>{
  // SHA256 of exact a207e5e4 raw rows and entities, basket/camp/fork Boolean order.
  const rows=["0bea5d1cb7ccb404cfefcc5f1e811cc696fe27b370a7946151e227bcdaaadc17", "3542ea5fd3b754705ddaa193a9b5337f70a605887dd1e4bdfce953351972902e", "f9accb841208ade291a3c2253c1a37e0b187f491b917660b47db96474857aede", "80cc8a38ac09d3c24fecf4fa0340744d22b42f8cf7aefa7b971b677e5b96fe3b", "509482ebfa5adec132d454426ba4a84be683a87c6099c9aa1bfa75146ebb8fe0", "c11314029128dcf80fdcb9a028e80fc64e2fe0fa8bc9ad323805cee230803dcf", "1b37c45862d49884217bcee16a402ebcfe1c2dce6a355e0ff11e9ed2e5988a95", "1ade5be465b612bf271c81718bffcebc7f2da85f9408e7eeba6355665b134959"];
  const ents=["e00c12718f1ffdcd1248c240038d49f557f2a9203df88da27ab3f5bd5503ffa9", "4ba965e925111c5ccdbf7cc95083f9a6b29ec0c8595d377e2d40100a4c1a6389", "30e0fecfcb69fc8733d264f2146ec488bd1fdd16193f6dd061e6681f64da6bea", "e48dc7948ad225f24a2027a1d82e8f4fb51c55e09f6594765046c08dd3e45240", "ccabccfb6ee5bb1542ec0bffd018ec9349139832d936980dcbd6139c4a670d47", "81776736527cbb8b0383a01531c0dfc712add9aafee0ce0c7458676fb4bf1109", "f3f84ddd313f58785def53a0064c0d2bba286e9c78cb8bff0d8555c21db1475e", "570bb4c585c52d1a974dccd60d01d004cbff953ffa58901671b4c874e4901afe"];
  const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
  const clear=(r:ReturnType<typeof makeSurveyLookout>)=>[...boundaries(r)].flatMap(b=>
    Array.from({length:b.length},(_,i)=>[b.x+(b.dx?0:i),b.y+(b.dy?0:i)]).filter(([x,y])=>r.rows[y][x]!=='#')).sort();
  for(const b of [false,true])for(const c of [false,true])for(const f of [false,true]){
    const n=4*Number(b)+2*Number(c)+Number(f),next=makeSurveyLookout(b,c,f),old={...next,footprint:[...SURVEY_LOOKOUT_LEGACY_MASK]};
    expect(next.footprint).toEqual(['0100','1111','1001','1100']);
    expect(sha(next.rows.join('\n'))).toBe(rows[n]);expect(sha(JSON.stringify(next.ents))).toBe(ents[n]);
    expect(checkRoomShape(next)).toEqual([]);
    expect([isAuthoredSurveyLookout(next),isAuthoredSurveyLookout(old)]).toEqual([true,true]);
    expect(isAuthoredSurveyLookout({...next,footprint:['1100','1111','1001','1100']})).toBe(false);
    expect(isAuthoredSurveyLookout({...next,x:next.x-1})).toBe(false);
    expect(isAuthoredSurveyLookout({...next,h:3})).toBe(false);
    const parsed=parseRoom(next),legacy=parseRoom(old);
    expect(parsed.map.data).toEqual(legacy.map.data);expect(parsed.back).toEqual(legacy.back);
    expect(mapAnchor(next)).toEqual([1.5,1.5]);expect(mapAnchor(next)).toEqual(mapAnchor(old));
    const removed:number[][]=[];
    for(let y=0;y<next.h;y++)for(let x=0;x<next.w;x++)if(ownsCell(old,x,y)&&!ownsCell(next,x,y)){
      removed.push([x,y]);
      for(let j=y*17;j<(y+1)*17;j++){
        expect(next.rows[j].slice(x*30,(x+1)*30)).toBe('#'.repeat(30));
        expect(Array.from({length:30},(_,k)=>parsed.map.get(x*30+k,j))).toEqual(Array(30).fill(T.SOLID));
      }
    }
    expect(removed).toEqual([[0,0],[2,3],[3,3]]);
    expect(clear(next)).toEqual(clear(old));expect(clear(next)).toHaveLength(5*(Number(b)+Number(c))+4*Number(f));
    expect(next.ents!.every(e=>ownsCell(next,Math.floor(e.x/30),Math.floor(e.y/17)))).toBe(true);
    expect(parsed.map.get(46,7)).toBe(T.EMPTY);expect(parsed.back[7*120+46]).toBe(1);
    expect(parsed.map.get(106,47)).toBe(T.WATER);expect(parsed.map.get(15,48)).toBe(T.WATER);
  }
});
