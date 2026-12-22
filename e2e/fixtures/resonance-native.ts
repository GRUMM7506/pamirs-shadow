/** 141: ordinary Continue followed by real movement, with read-only native lift probes. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import type {Solid} from '../../src/engine/tilemap';
import {T} from '../../src/engine/tilemap';
import {FANN_TRAIL as F} from '../../src/world/fann-trail';
import {wellBoot,L,R} from './well-native';
import {mirror,resonance} from './mirror-native';

export {mirror,resonance};
export const future='k_sharif_arch';
export const deck={left:42,right:51,top:28,bottom:62,period:610,upperSign:58,lowerSign:57,waitX:52.5,boardX:48.4} as const;
export const proof={[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:0,[F.rope]:0};
export const receipts=['coins:k_bats:15,8'];
export const dry={wet:false,hp:5,deaths:0,air:600,clip:false};
type W=Window&{__game:Game};
type Lift=Play['ents'][number]&{solid:Solid};

export async function resonanceBoot(page:Page,old:Partial<SaveData>={},lang:Lang='en'){
  const j=await wellBoot(page,{room:mirror,saveId:mirror,visited:[mirror],coins:37,collected:[...receipts],
    abilities:[],routeGuidance:'explore',...old,flags:{...proof,...old.flags}},lang,false,{flashes:false,sfx:0,music:0});
  return {...j,page};
}

export function readResonance(page:Page,render=false){
  return page.evaluate(({render,deck,mirror,resonance,future,tile,f})=>{
    const w=window as unknown as W,g=w.__game,p=g.scene as Play,z=p.player,b=z.body;
    if(render)g.render(1);
    const lifts=p.ents.filter((e):e is Lift=>'solid'in e&&!!e.solid&&typeof e.solid==='object'&&
      'oneWay'in e.solid&&e.solid.oneWay===true&&e.x===deck.left*16&&e.w===(deck.right-deck.left)*16);
    const l=lifts[0];
    const sign=p.ents.filter((e):e is typeof e&{show:unknown;text:string}=>'show'in e&&'text'in e&&typeof e.text==='string').map(e=>({
      x:e.cx/16,y:e.y/16,text:String(e.text),show:Number(e.show),
    }));
    const next=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
    const col=(x:number,y:number)=>Array.from({length:5},(_,i)=>p.map.get(x,y+i));
    return {room:p.def.id,checkpoint:p.save.saveId,x:z.cx/16,feet:z.bottom/16,ground:z.onGround,wet:z.inWater,
      deaths:p.save.deaths,hp:p.hp,air:z.air,clip:p.map.solidRect(b.x,b.y,b.w,b.h),flags:{...p.save.flags},
      fuel:p.light,lit:p.lighting,lang:g.settings.lang,sfx:g.settings.sfx,flashes:g.settings.flashes,canvasW:(document.getElementById('game') as HTMLCanvasElement).width,abilities:[...p.save.abilities],
      coins:p.save.coins,collected:[...p.save.collected],visits:[...p.save.visited],next,sign,lifts:lifts.length,
      deck:l?{x:l.x/16,y:l.y/16,w:l.w/16,dy:l.solid.dy,phase:l.t%deck.period,blocked:p.map.solidRect(l.x,l.y,l.w,l.h),
        rider:Math.abs(z.bottom-l.y)<=1&&z.onGround&&z.x+z.body.w>l.x&&z.x<l.x+l.w}:null,
      west:p.def.id===mirror?col(0,6):null,east:p.def.id===resonance?col(89,23):null,
      future:p.def.id===resonance?col(89,57).every(v=>v===tile.SOLID):null,reachedFuture:p.save.visited.includes(future),
      proof:[f.quest,f.chalk,f.rim,f.aligned,f.rope].map(k=>p.save.flags[k]??0),
    };
  },{render,deck,mirror,resonance,future,tile:T,f:F});
}

export type ResonanceState=Awaited<ReturnType<typeof readResonance>>;
type Native=Awaited<ReturnType<typeof resonanceBoot>>;
export const upperArrived=(s:ResonanceState)=>!!s.deck&&s.deck.y===deck.top&&s.deck.phase<=40;
export const lowerArrived=(s:ResonanceState)=>!!s.deck&&s.deck.y===deck.bottom&&s.deck.phase>=305&&s.deck.phase<=345;
export async function waitLift(j:Native,rule:(s:ResonanceState)=>boolean,budget=deck.period+60,batch=3){
  let s=await readResonance(j.page);
  const discovered=s.reachedFuture;
  for(let n=0;n<budget&&!rule(s);n+=batch){
    await j.drive([],batch);
    s=await readResonance(j.page);
    expect(s,JSON.stringify(s)).toMatchObject({room:resonance,...dry,reachedFuture:discovered});
  }
  expect(rule(s),'Could not reach the requested actual automatic lift phase: '+JSON.stringify(s)).toBe(true);
  return s;
}

export async function boardCabin(j:Native,at:number,target=48.65){
  const before=await readResonance(j.page);
  expect(before).toMatchObject({feet:at,ground:true,...dry,deck:{y:at,rider:false}});
  await j.axes('Walk straight from the supported dock into the waiting cabin',resonance,[[L,'x','less',target,43,true]]);
  await j.drive([],6);
  const after=await readResonance(j.page,true);
  expect(after,JSON.stringify({before,after})).toMatchObject({feet:at,ground:true,...dry,deck:{y:at,rider:true,blocked:false}});
  return after;
}

/** Native live Play receives a neutral real input frame; each frame samples both colliders. */
export async function rideLift(page:Page,target:number,captureMidpoint?:()=>Promise<void>){
  const sample=async(mid:boolean)=>page.evaluate(({deck,target,id,mid})=>{
    const g=(window as unknown as W).__game;
    const result={frames:0,min:Infinity,max:-Infinity,playerClip:0,liftClip:0,bodyLoss:0,nonDry:0,gameRoom:id};
    for(let i=0;i<deck.period+30;i++){
      g.update();
      const p=g.scene as Play,z=p.player,b=z.body;
      const l=p.ents.find((e):e is Lift=>'solid'in e&&!!e.solid&&typeof e.solid==='object'&&
        'oneWay'in e.solid&&e.solid.oneWay===true&&e.x===deck.left*16&&e.w===(deck.right-deck.left)*16);
      if(p.def.id!==id||!l){result.gameRoom=p.def.id;break;}
      result.frames++;
      result.min=Math.min(result.min,l.y/16);result.max=Math.max(result.max,l.y/16);
      if(p.map.solidRect(b.x,b.y,b.w,b.h))result.playerClip++;
      if(p.map.solidRect(l.x,l.y,l.w,l.h))result.liftClip++;
      if(Math.abs(z.bottom-l.y)>1||!z.onGround||z.x+z.body.w<=l.x||z.x>=l.x+l.w)result.bodyLoss++;
      if(z.inWater||p.hp!==5||p.save.deaths!==0)result.nonDry++;
      if(mid?(target===deck.bottom?l.y/16>=45:l.y/16<=45):l.y/16===target)break;
    }
    return result;
  },{deck,target,id:resonance,mid});
  const first=captureMidpoint?await sample(true):null;
  if(captureMidpoint)await captureMidpoint();
  const last=await sample(false);
  const proof=first?{...last,frames:first.frames+last.frames,min:Math.min(first.min,last.min),
    max:Math.max(first.max,last.max),playerClip:first.playerClip+last.playerClip,liftClip:first.liftClip+last.liftClip,
    bodyLoss:first.bodyLoss+last.bodyLoss,nonDry:first.nonDry+last.nonDry}:last;
  expect(proof).toMatchObject({gameRoom:resonance,min:deck.top,max:deck.bottom,playerClip:0,liftClip:0,bodyLoss:0,nonDry:0});
  const final=await readResonance(page,true);
  expect(final).toMatchObject({room:resonance,feet:target,ground:true,...dry,deck:{y:target,rider:true,blocked:false}});
  return proof;
}

export async function enterResonance(j:Native){
  const s=await readResonance(j.page);
  expect(s).toMatchObject({room:mirror,feet:11,...dry,west:Array(5).fill(T.EMPTY)});
  await j.walk(2.5,.23);
  const side=await readResonance(j.page,true);
  expect(side.visits).not.toContain(resonance);
  await j.through([L],resonance,105);
  await j.drive([],15);
  expect(await readResonance(j.page,true)).toMatchObject({room:resonance,feet:deck.top,...dry,ground:true,
    lifts:1,east:Array(5).fill(T.EMPTY),future:false,reachedFuture:false});
  return side;
}

export async function exitResonance(j:Native){
  expect(await readResonance(j.page)).toMatchObject({room:resonance,feet:deck.top,...dry,ground:true});
  await j.through([R],mirror,365);
  await j.drive([],15);
  return readResonance(j.page,true);
}
