/** Настоящий ввод браузера для шести испытаний Тугая: сохранение загружается один раз, дальше только клавиши или касания. */
import {expect,type CDPSession,type Page,type TestInfo} from '@playwright/test';
import {TILE} from '../../src/config';
import {BIT} from '../../src/engine/input';
import type {Loop} from '../../src/engine/loop';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {TouchControls} from '../../src/ui/touch';

type W=Window&{__game:Game;__loop:Loop;__touch:TouchControls;__view():{w:number;h:number;il:number;it:number;ib:number;rot:boolean};__errors:string[]};
export type Act='left'|'right'|'up'|'down'|'jump'|'attack'|'dash';
const KEYS:Record<Act,string>={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',jump:'Space',attack:'KeyX',dash:'KeyC'};
const SLOT='expedition4:pamir_shadow_slot_0';

interface Pad{hold(acts:readonly Act[]):Promise<void>;tap():Promise<void>}

class Keyboard implements Pad{
  private readonly down=new Set<Act>();
  constructor(private readonly page:Page){}
  async hold(acts:readonly Act[]):Promise<void>{
    for(const a of [...this.down])if(!acts.includes(a)){await this.page.keyboard.up(KEYS[a]);this.down.delete(a);}
    for(const a of acts)if(!this.down.has(a)){await this.page.keyboard.down(KEYS[a]);this.down.add(a);}
  }
  async tap():Promise<void>{await this.page.keyboard.down('Enter');}
}
/** Доверенные касания Chromium: левый палец на стике, остальные на кнопках. */
class Touch implements Pad{
  private readonly points=new Map<number,{id:number;x:number;y:number}>();
  private want='';
  constructor(private readonly page:Page,private readonly cdp:CDPSession){}
  private at(x:number,y:number){
    return this.page.evaluate(({x,y})=>{
      const v=(window as unknown as W).__view(),b=document.getElementById('game')!.getBoundingClientRect(),u=(x+v.il)/v.w,w=(y+v.it)/v.h;
      return v.rot?{x:b.right-w*b.width,y:b.top+u*b.height}:{x:b.left+u*b.width,y:b.top+w*b.height};
    },{x,y});
  }
  /** Chromium поднимает ровно те пальцы, что перечислены в touchEnd; остальные держатся. */
  private async lose(id:number):Promise<void>{
    const p=this.points.get(id);if(!p)return;this.points.delete(id);
    await this.cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:this.points.size?[p]:[]});
  }
  private send(type:'touchStart'|'touchMove'|'touchEnd'){return this.cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...this.points.values()]});}
  async hold(acts:readonly Act[]):Promise<void>{
    const key=[...acts].sort().join();if(key===this.want)return;this.want=key;
    const dx=(acts.includes('right')?1:0)-(acts.includes('left')?1:0),dy=(acts.includes('down')?1:0)-(acts.includes('up')?1:0);
    if(dx||dy){
      const home=await this.page.evaluate(()=>{const v=(window as unknown as W).__view();return {x:64,y:v.h-v.it-v.ib-55};});
      if(!this.points.has(1)){this.points.set(1,{id:1,...await this.at(home.x,home.y)});await this.send('touchStart');}
      this.points.set(1,{id:1,...await this.at(home.x+dx*(dy?16:22),home.y+dy*(dx?16:22))});await this.send('touchMove');
    }else await this.lose(1);
    for(const [i,name] of (['jump','attack','dash'] as const).entries()){
      const id=i+2;
      if(acts.includes(name)&&!this.points.has(id)){
        const b=await this.page.evaluate(n=>{const b=(window as unknown as W).__touch.buttons().find(b=>b.id===n);if(!b)throw new Error('no '+n);return {x:b.x,y:b.y};},name);
        this.points.set(id,{id,...await this.at(b.x,b.y)});await this.send('touchStart');
      }else if(!acts.includes(name))await this.lose(id);
    }
    // Кнопка прыжка заодно подтверждает выбор в меню, поэтому сверяются только игровые действия.
    const bits=acts.reduce((m,a)=>m|BIT[a],0),play=(Object.keys(KEYS) as Act[]).reduce((m,a)=>m|BIT[a],0);
    await expect.poll(()=>this.page.evaluate(play=>(window as unknown as W).__game.input.touchMask&play,play)).toBe(bits);
  }
  async tap():Promise<void>{this.points.set(9,{id:9,...await this.at(250,90)});await this.send('touchStart');}
  async lift():Promise<void>{this.points.clear();this.want='';await this.send('touchEnd');}
}

export interface Snap{room:string;x:number;f:number;cy:number;hp:number;ground:boolean;wet:boolean;air:number;vy:number;mode:string;coins:number;modal:boolean;deaths:number;
  flags:Record<string,number>;enemies:{x:number;f:number}[];
  den?:string[];limbs?:{time:number;state:string}[];swings:{x:number;dx:number}[];stump?:{blows:number;open:boolean};boar?:{x:number;phase:string};pool?:string;bird?:{at:number;away:number}}

export async function tugaiJourney(page:Page,room:string,mode:'keys'|'touch',save:Partial<SaveData>={}){
  await page.addInitScript(({SLOT,room,save})=>{
    let loop:Loop;const w=window as unknown as W;w.__errors=[];
    window.addEventListener('error',e=>w.__errors.push(e.message));
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set:(v:Loop)=>{loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'ru',music:0,sfx:0,shake:false,vibrate:false,keysAsked:true}));
    // Старое сохранение: в нём ещё нет ни одной отметки новых испытаний.
    if(!localStorage.getItem(SLOT))localStorage.setItem(SLOT,JSON.stringify({version:3,room,saveId:room,difficulty:'normal',coins:73,
      abilities:['dash','pogo','wall','swim','light','hook','double'],visited:['t_basket','t_survey_lookout','t_camp','t_reeds',room],
      bosses:['serpent','dev','nahang','bronze','dark','leopard'],collected:['coins:t_reeds:42,9'],...save,
      flags:{'boss:leopard':1,p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1,'design:post':1,
        'q:tugai_survey':1,t_survey_bridge:1,t_survey_reeds:1,...save.flags}}));
  },{SLOT,room,save});
  let pad:Pad;
  const step=(n:number):Promise<Snap>=>page.evaluate(({n,tile})=>{
    const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();
    const p=g.scene as Play,q=p.player,by=(k:string)=>p.ents.find(e=>k in e) as unknown as Record<string,unknown>|undefined;
    const roots=by('roots') as {roots:{state:string}[]}|undefined,limbs=by('limbs') as {limbs:{time:number;state:string}[]}|undefined;
    const stump=by('blows') as {blows:number;opened:boolean}|undefined,bird=by('bird') as {bird:number;away:number}|undefined;
    const boar=p.ents.find(e=>'phase'in e&&'body'in e) as unknown as {cx:number;phase:string}|undefined;
    const pool=p.ents.find(e=>'exposed'in e) as unknown as {phase:string}|undefined;
    return {room:p.def.id,x:q.cx/tile,f:q.bottom/tile,cy:q.cy/tile,hp:p.hp,ground:q.onGround,wet:q.inWater,air:q.air,vy:q.body.vy,mode:q.state,coins:p.save.coins,modal:!!p.modal,deaths:p.save.deaths,
      flags:{...p.save.flags},enemies:p.ents.filter(e=>e.enemy&&!e.dead).map(e=>({x:e.cx/tile,f:(e.y+e.h)/tile})),
      den:roots?.roots.map(r=>r.state),limbs:limbs?.limbs.map(l=>({time:l.time,state:l.state})),
      swings:p.ents.filter(e=>'pivot'in e).map(e=>({x:e.cx/tile,dx:e.x-e.px})),
      stump:stump&&{blows:stump.blows,open:stump.opened},boar:boar&&{x:boar.cx/tile,phase:boar.phase},pool:pool?.phase,bird:bird&&{at:bird.bird,away:bird.away}};
  },{n,tile:TILE});
  let s!:Snap;
  const tick=async(n:number,...acts:Act[])=>{await pad.hold(acts);s=await step(n);return s;};
  const say=()=>JSON.stringify({...s,flags:undefined});
  const boot=async()=>{
    await page.goto('/?world=expedition&hd=1');
    await page.waitForFunction(()=>!!(window as unknown as W).__loop);
    const raw=(n:number)=>page.evaluate(n=>{for(let i=0;i<n;i++)(window as unknown as W).__game.update();},n);
    const press=async(k:string)=>{await page.keyboard.down(k);await raw(3);await page.keyboard.up(k);await raw(3);};
    await raw(16);await press('Enter');
    if(await page.evaluate(()=>((window as unknown as W).__game.scene as unknown as {page?:string}).page==='news'))await press('Escape');
    if(!await page.evaluate(()=>!!((window as unknown as W).__game.scene as Play).def))await press('Enter');
    await page.waitForFunction(()=>{const g=(window as unknown as W).__game;if(!(g.scene as Play).def)g.update();return !!(g.scene as Play).def;});
    pad=mode==='touch'?new Touch(page,await page.context().newCDPSession(page)):new Keyboard(page);
    s=await step(14);return s;
  };
  const until=async(ok:(s:Snap)=>boolean,n:number,acts:Act[]=[],why='')=>{
    for(let i=0;i<n;i++){if(ok(s))return;await tick(1,...acts);}
    expect(ok(s),why+' '+say()).toBe(true);
  };
  const toward=(x:number,near=.2):Act[]=>Math.abs(s.x-x)<near?[]:[s.x<x?'right':'left'];
  const walk=async(x:number,n=900)=>{
    const dir:Act=s.x<x?'right':'left',done=(q:Snap)=>dir==='right'?q.x>=x:q.x<=x;
    while(!done(s)&&n>0){const far=Math.abs(s.x-x),k=far>4?8:1;await tick(k,dir);n-=k;}
    expect(done(s),'walk '+x+' '+say()).toBe(true);await tick(9);
  };
  const on=(f:number)=>s.ground&&s.f===f;
  const jump=async(x:number,f:number,hold=24,n=80)=>{
    await tick(2);
    for(let i=0;i<n;i++){if(i>2&&on(f)&&Math.abs(s.x-x)<.9){await tick(1);return;}await tick(1,...toward(x),...(i<hold?['jump' as const]:[]));}
    expect([s.f,Math.round(s.x)],say()).toEqual([f,Math.round(x)]);
  };
  const drop=async(f:number)=>{await tick(2);await tick(1,'down','jump');await tick(1);await until(()=>on(f),90,[],'drop '+f);};
  const strikeDown=async()=>{const f=s.f;await tick(2);await tick(12,'jump');await until(q=>q.vy>0&&f-q.f<1,60);await tick(1,'down','attack');await tick(12);await tick(30);};
  const closeTalk=async()=>{
    for(let i=0;i<14&&s.modal;i++){
      await tick(10);await pad.tap();s=await step(2);
      if(pad instanceof Touch)await pad.lift();else await page.keyboard.up('Enter');
      s=await step(2);
    }
    expect(s.modal,say()).toBe(false);await tick(10);
  };
  const stored=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!) as SaveData,SLOT);
  /** Осмотр кнопкой «вверх»: монеты и отметка попадают в настоящий слот, повтор не платит. */
  const claim=async(flag:string,coins:number)=>{
    const before=s.coins;expect(s.flags[flag]).toBeUndefined();
    await tick(3);await tick(2,'up');await tick(2);
    expect([s.coins,s.flags[flag],s.modal],say()).toEqual([before+coins,1,true]);
    expect(await stored()).toMatchObject({coins:before+coins,flags:{[flag]:1}});await closeTalk();
    await tick(2,'up');await tick(2);expect([s.coins,s.modal],say()).toEqual([before+coins,true]);await closeTalk();
  };
  const capture=async(info:TestInfo,label:string)=>{
    await page.evaluate(()=>(window as unknown as W).__game.render(1));await page.screenshot({path:info.outputPath(label+'.png')});
  };
  const leave=async(dir:Act,room:string,n=260,extra:Act[]=[])=>{await until(q=>q.room===room,n,[dir,...extra],'leave to '+room);await tick(14);};
  const errors=()=>page.evaluate(()=>(window as unknown as W).__errors);
  return {boot,tick,until,walk,jump,drop,on,toward,strikeDown,claim,closeTalk,stored,capture,leave,say,errors,get s(){return s;}};
}
export type TugaiJourney=Awaited<ReturnType<typeof tugaiJourney>>;
