/** Card210: old lawful entry/return and read-only real native Hook witnesses. */
import {expect,type Page} from '@playwright/test';
import type {Play} from '../../src/game/play';
import type {Game} from '../../src/game/game';
import type {SaveData} from '../../src/game/save';
import {BIT} from '../../src/engine/input';
import {bootRigger} from './rigger-native';
import {oldBosses,oldFlags,historic,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {sixFine,sixHop} from './pamir-track-six-native';
import {trackTenRead,untilTen,D,J,L,R,U,C} from './pamir-track-ten-native';
export {D,J,L,R,U,C};
export const BOARD='p_watch_board',MAILBAG='p_mailbag',SCREE='p_scree',TURN='p_turn',BASKET='t_basket';
export const BOSS='boss:leopard',ENTRY='all:ab:hook,boss:leopard',DISCOVER='design:discover_p_mailbag';
export const flags={...oldFlags,'design:rear':1,p_watch_route_clear:1,p_watch_route_call:1,p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_vane_raised:1,p_return_report_sent:1};
export const boardVisits=['l_cave','r_sogd_names','p_whistle','p_bowl','p_back',TURN,BOARD],screeVisits=['l_cave','r_sogd_names','p_whistle','p_bowl','p_back',TURN,SCREE];
export const F={board:[59,40,1,5],west:[0,6,1,5],bottom:[43,33,4,1],scree:[13,0,4,1]} as const;
type W=Window&{__game:Game};
export async function mailbagBoot(page:Page,room=BOARD,extra:Partial<SaveData>={},star=false){
 if(star)await page.addInitScript(()=>{localStorage.setItem('expedition4:pamir_shadow_ach',JSON.stringify(['allstars']));localStorage.setItem('expedition4:pamir_shadow_skin','star');});
 const j=await bootRigger(page,{room,saveId:room,abilities:historic,bosses:oldBosses,visited:room===BOARD?boardVisits:room===SCREE?screeVisits:[...boardVisits,MAILBAG],flags:room===SCREE?{...flags,[DISCOVER]:1}:flags,...extra});await j.boot();return j;
}
export async function mailbagState(page:Page){
 const s=await trackTenRead(page);
 const e=await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play,q=p.player;
  const a=p.ents.find(e=>'releaseWitness'in e&&'bridgeWitness'in e&&'popWitness'in e) as unknown as {phase:string;launchWitness:boolean;hookWitness:boolean;popWitness:boolean;releaseWitness:boolean;bridgeWitness:boolean;landingWitness:boolean;progress:number;earned:boolean;bridge:{x:number;y:number;w:number;active:boolean;oneWay:boolean}}|undefined;
  return {actor:a?{phase:a.phase,launchWitness:a.launchWitness,hookWitness:a.hookWitness,popWitness:a.popWitness,releaseWitness:a.releaseWitness,bridgeWitness:a.bridgeWitness,landingWitness:a.landingWitness,progress:a.progress,earned:a.earned,bridge:{...a.bridge},riding:q.onGround&&q.bottom===a.bridge.y&&q.x+q.body.w>a.bridge.x&&q.x<a.bridge.x+a.bridge.w}:null,secret:p.def.secret===true,star:p.perk('starjump'),frescoes:[...p.save.frescoes],hasHook:p.has('hook'),nativeGround:q.onGround&&q.body.vy>=0};});return {...s,...e};
}
/** Real compiled world-map paint, not a second known() implementation.
 * Only stationary keyboard checkpoints request this; no modal intrudes on
 * the per-tick actor probes or the trusted-touch trial. */
export async function mailbagMap(j:TrackNative,h:Stroke,witness?:()=>Promise<unknown>){
 const page=j.page;
 const state=()=>page.evaluate(bit=>{const p=(window as unknown as W).__game.scene as Play,m=p.modal;
  const map=!!m&&'cam'in m&&'goal'in m&&'t'in m;
  return {kind:map?'map':m?'other':'none',age:map?Number(m.t):null,
   opening:(p as unknown as {opening:number}).opening,held:(p.input.cur&bit)!==0};},BIT.map);
 await h([],2);expect(await state()).toEqual({kind:'none',age:null,opening:0,held:false});
 await h(['KeyM'],2);
 await page.waitForFunction(()=>{const p=(window as unknown as W).__game.scene as Play,m=p.modal;
  return !!m&&'cam'in m&&'goal'in m&&(p as unknown as {opening:number}).opening===0;
 },undefined,{timeout:10_000});
 await h([],18);
 const ready=await state();expect(ready).toMatchObject({kind:'map',opening:0,held:false});
 expect(ready.age).toBeGreaterThanOrEqual(18);
 const paint=await page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play,m=p.modal;
  if(!m||!('cam'in m)||!('goal'in m))throw Error('Real compiled Mailbag map not mounted');
  const {cw:cw0,ch:ch0,cam}=m as unknown as {cw:number;ch:number;cam:{cx:number;cy:number;z:number}};
  const cw=cw0*cam.z,ch=ch0*cam.z,ox=240-cam.cx*cw,oy=113-cam.cy*ch;
  if(!(cw>0&&ch>0))throw Error('Invalid actual map scale');
  // Exact authored world cells. Match full-cell drawing operations, not
  // icons, door strokes, hero point, labels, or an adjacent room's paint.
  const cell=(rx:number,ry:number,i:number,k:number)=>({gx:rx+i,gy:ry+k,
   x:Math.round(ox+rx*cw)+i*cw,y:Math.round(oy+ry*ch)+k*ch,paints:[] as string[]});
  const target=[cell(21,-2,0,0),cell(21,-2,0,1),cell(21,-2,1,1)];
  const hole=cell(21,-2,1,0);
  const board=[cell(19,-4,1,0),cell(19,-4,0,1),cell(19,-4,1,1),cell(19,-4,1,2)];
  const visible=[...target,hole, ...board].every(c=>c.x+cw/2>16&&c.x+cw/2<464&&c.y+ch/2>24&&c.y+ch/2<202);
  const save=JSON.stringify(p.save),surface=new OffscreenCanvas(960,540).getContext('2d');
  if(!surface)throw Error('No canvas context to observe actual map');
  const ctx=new Proxy(surface,{
   get(t,k){if(k==='fillRect')return (x:number,y:number,w:number,h:number)=>{
    if(t.globalAlpha===1&&t.globalCompositeOperation==='source-over'&&Math.abs(w-cw)<.001&&Math.abs(h-ch)<.001)
     for(const c of [...target,hole,...board])
      if(Math.abs(c.x-x)<.001&&Math.abs(c.y-y)<.001)c.paints.push(String(t.fillStyle).replace(/\s/g,''));
    t.fillRect(x,y,w,h);
   };const v=Reflect.get(t,k,t);return typeof v==='function'?v.bind(t):v;},
   set(t,k,v){return Reflect.set(t,k,v,t);}
  });
  m.render(ctx as unknown as CanvasRenderingContext2D,p);
  const summary=(c:typeof hole)=>({cell:[c.gx,c.gy],paints:c.paints});
  return {room:p.def.id,secret:p.def.secret===true,origin:[p.def.x,p.def.y],shape:p.def.footprint?.join('/'),
   mapped:p.save.flags['map:pamir'],secretHints:p.save.flags['map:secrets'],visited:[...p.save.visited],
   visible,targets:target.map(summary),hole:summary(hole),board:board.map(summary),unchanged:save===JSON.stringify(p.save)};
 });
 if(witness)await witness();
 await h(['KeyM'],1);
 expect(await state()).toMatchObject({kind:'none',opening:0,age:null});
 await h([],2);
 const closed=await state();expect(closed).toEqual({kind:'none',age:null,opening:0,held:false});
 return {...paint,ready,closed};
}
export const stay=(j:TrackNative,h:Stroke,f:number,n=160)=>untilTen(j,[],s=>s.ground&&!s.wet&&s.f===f&&s.vy>=0,n,h,1);
export async function dropMailbag(j:TrackNative,h:Stroke,f:number){await h([],2);await h([D,J],1);await stay(j,h,f);}
export async function throughMailbag(j:TrackNative,h:Stroke,dir:string,room:string,f:number){await untilTen(j,[dir],s=>s.room===room,200,h,1);await stay(j,h,f);}
export async function downMailbag(j:TrackNative,h:Stroke,room:string,f:number){await h([],3);await h([D,J],1);await untilTen(j,[],s=>s.room===room,120,h,1);await stay(j,h,f);}
export async function upMailbag(j:TrackNative,h:Stroke,room:string){await h([],3);await untilTen(j,[J],s=>s.room===room,120,h,1);return untilTen(j,[],s=>s.room===room&&s.ground&&s.vy>=0,110,h,1);}
export async function untilMailbag(j:TrackNative,h:Stroke,keys:string[],want:(s:Awaited<ReturnType<typeof mailbagState>>)=>boolean,n=150){let s=await mailbagState(j.page);for(let t=0;t<n&&!want(s);t++){await h(keys,1);s=await mailbagState(j.page);}expect(want(s),JSON.stringify(s)).toBe(true);return s;}
export const mailbagKeyboard=continuousTrackKeys;
export async function armMailbag(j:TrackNative,h:Stroke){await sixFine(j,24.5,28,h);await h([],4);await h([U],1);await h([],1);expect((await mailbagState(j.page)).actor).toMatchObject({phase:'ready',launchWitness:false,earned:false,bridge:{active:false}});
 for(let i=0;i<220;i++){const s=await trackTenRead(j.page),d=26.125-s.x;if(Math.abs(d)<.13&&Math.abs(s.vx)<.4&&s.ground&&s.f===28){await h([],3);return;}await h(Math.abs(d)<.13?[]:d>0?[R]:[L],1);}throw Error('Actual mailbag launch alignment '+JSON.stringify(await trackTenRead(j.page)));
}
export async function catchMailbagRing(j:TrackNative,h:Stroke,witness?:(name:string)=>Promise<unknown>){await armMailbag(j,h);await h([R,J],1);const aim=await untilMailbag(j,h,[R,J],s=>!s.ground&&s.aim?.[0]===34.5&&s.aim[1]===24.5,100);expect(aim.actor).toMatchObject({launchWitness:true});await h([R,C],1);const pull=await mailbagState(j.page);expect(pull).toMatchObject({state:'hook',target:[34.5,24.5],actor:{phase:'hook',hookWitness:true}});if(witness)await witness('native-hook-contact');return pull;}
export async function popMailbag(j:TrackNative,h:Stroke,expectProof=true,witness?:(name:string)=>Promise<unknown>){const pop=await untilMailbag(j,h,[R],s=>s.state==='normal',55);expect(pop.vy).toBe(-5);expect(pop.hookT).toBeLessThan(50);expect(pop.actor).toMatchObject({phase:expectProof?'flight':'miss',popWitness:expectProof,earned:false});if(witness)await witness('native-hook-pop');return pop;}
export async function releaseMailbag(j:TrackNative,h:Stroke,witness?:(name:string)=>Promise<unknown>){await h([R],6);await h([R,U],1);const released=await mailbagState(j.page);expect(released).toMatchObject({ground:false,actor:{phase:'released',releaseWitness:true,bridge:{active:false}}});expect(released.vy).toBeLessThan(0);if(witness)await witness('fresh-airborne-clasp');
 const deck=await untilMailbag(j,h,[R],s=>s.actor?.bridge.active===true,22);expect(deck.actor).toMatchObject({progress:1,bridge:{active:true,oneWay:true}});if(witness)await witness('actual-deck-deployed');
 const board=await untilMailbag(j,h,[R],s=>s.actor?.bridgeWitness===true&&s.actor.riding,90);expect(board).toMatchObject({f:27,ground:true,actor:{bridgeWitness:true,landingWitness:false}});if(witness)await witness('actual-native-deck-support');
 const land=await untilMailbag(j,h,[R],s=>s.actor?.phase==='landed'&&s.ground&&s.f===27,100);expect(land.actor).toMatchObject({launchWitness:true,hookWitness:true,popWitness:true,releaseWitness:true,bridgeWitness:true,landingWitness:true,earned:false});await sixFine(j,48.5,27,h);return land;
}
export async function mailbagRetry(j:TrackNative,h:Stroke){const start=await trackTenRead(j.page);if(start.f===28){await h([],5);await sixFine(j,24.5,28,h);return;}if(start.f===29){await untilTen(j,[L],s=>s.x<=39.5,85,h,1);await stay(j,h,32);}if((await trackTenRead(j.page)).f===32){await sixFine(j,27.5,32,h);await sixHop(j,27.5,30,h);}await sixFine(j,27.5,30,h);await h([],2);await untilTen(j,[J],s=>s.f<=27.95,100,h,1);await untilTen(j,[L,J],s=>s.x<=26.5,100,h,1);await stay(j,h,28);await sixFine(j,24.5,28,h);const end=await trackTenRead(j.page);expect(end.roomTime-start.roomTime).toBeLessThan(280);console.log('Actual Mailbag safe retry ticks',end.roomTime-start.roomTime);}
export async function boardMouth(j:TrackNative,h:Stroke=continuousTrackKeys(j)){await sixFine(j,52.5,28,h);for(const f of [31,34,37,40,43,45])await dropMailbag(j,h,f);await sixFine(j,56.5,45,h);}
export async function boardReturn(j:TrackNative,h:Stroke){await sixFine(j,52.5,45,h);for(const f of [43,40,37,34,31,28])await sixHop(j,52.5,f,h);await sixFine(j,55.5,28,h);}
export async function mailbagControl(j:TrackNative,h:Stroke){await sixFine(j,12.5,11,h);for(const f of [14,17,20,23,26,28])await dropMailbag(j,h,f);await sixFine(j,24.5,28,h);}
export async function mailbagRoofReturn(j:TrackNative,h:Stroke){await sixFine(j,12.5,28,h);for(const f of [26,23,20,17,14,11])await sixHop(j,12.5,f,h);await sixFine(j,3.5,11,h);await throughMailbag(j,h,L,BOARD,45);await boardReturn(j,h);}
export async function mailbagBottom(j:TrackNative,h:Stroke){const s=await trackTenRead(j.page);if(s.f===28){await sixFine(j,26.5,28,h);await untilTen(j,[R],s=>s.x>=32.5,100,h,1);await stay(j,h,32);}else if(s.f===27){await untilTen(j,[L],s=>s.x<=38.5,160,h,1);await stay(j,h,32);}await sixFine(j,44.5,32,h);}
export async function screeBank(j:TrackNative,h:Stroke){for(const f of [6,8,10,13])await dropMailbag(j,h,f);await sixFine(j,44.5,13,h);for(const f of [10,7,4])await sixHop(j,44.5,f,h);}
export async function screeMouth(j:TrackNative,h:Stroke){await sixFine(j,44.5,4,h);for(const f of [7,10,13])await dropMailbag(j,h,f);await sixFine(j,14.5,13,h);for(const f of [10,8,6,3])await sixHop(j,14.5,f,h);}
export async function farMailbagRise(j:TrackNative,h:Stroke){await sixFine(j,42.5,32,h);await sixHop(j,42.5,29,h);await sixFine(j,42.5,29,h);await h([],2);await untilTen(j,[J],s=>s.f<=26.95,100,h,1);await untilTen(j,[R,J],s=>s.x>=43.5,100,h,1);await stay(j,h,27);await sixFine(j,48.5,27,h);}
export async function farMailbagBack(j:TrackNative,h:Stroke){await untilTen(j,[L],s=>s.x<=38.5,160,h,1);await stay(j,h,32);await mailbagRetry(j,h);}
