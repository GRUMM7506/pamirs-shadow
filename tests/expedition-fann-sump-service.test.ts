import './helpers/quiet-passages';
import {afterEach,expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,fillKeys,type Action,type Device} from '../src/engine/input';
import {hasGlyph,textWidth,wrapText} from '../src/gfx/font';
import {fannSumpArchitecture} from '../src/gfx/expedition-fann-sump';
import type {SceneGlow} from '../src/gfx/scenery';
import {Sign} from '../src/game/entities/items';
import type {Play} from '../src/game/play';
import {Player,type Ability} from '../src/game/player';
import {spawnEntity} from '../src/game/spawn';
import {emptyPack,readPack,checkPack,ENT_TYPES} from '../src/mod/pack';
import {toDef,toModel} from '../src/mod/roommodel';
import {setLang} from '../src/ui/i18n';
import {EXPEDITION} from '../src/world/expedition';
import {makeFannBellows} from '../src/world/expedition-fann-bellows';
import {makeFannSump} from '../src/world/expedition-fann-sump';
import {FANN_SUMP_SERVICE as R,fannSumpServiceMounted} from '../src/world/fann-sump';
import {parseRoom,type RoomDef} from '../src/world/room';
import {mask,TestHost} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});
afterEach(()=>setLang('ru'));

const old=makeFannSump(true,true,true),real=EXPEDITION.find(r=>r.id==='k_sump')!,bellows=makeFannBellows(true);
const signs=real.ents!.filter(e=>e.sumpService!==undefined);
function edit(def:RoomDef,x:number,y:number,t:string):RoomDef{
  return {...def,rows:def.rows.map((r,i)=>i===y?r.slice(0,x)+t+r.slice(x+1):r)};
}

test('only 87 former stone tiles and two ordinary signs change; every old entity, seam and lower water tile is identical',()=>{
  expect(EXPEDITION).toHaveLength(292);
  expect(fannSumpServiceMounted(real)).toBe(true);
  expect(fannSumpServiceMounted(old)).toBe(false);
  const changes:Array<[number,number,string,string]>=[];
  for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++){
    const a=old.rows[y]![x]!,b=real.rows[y]![x]!;
    if(a!==b)changes.push([x,y,a,b]);
  }
  expect(changes).toHaveLength(87);
  for(const [x,y,a,b] of changes)expect(a==='#'&&(
    x>=113&&x<=116&&y>=11&&y<=31&&b===(y===11?'=':'.')||
    x===112&&y>=29&&y<=31&&b==='.'),x+'/'+y).toBe(true);
  expect(real.ents?.filter(e=>e.sumpService===undefined)).toEqual(old.ents);
  expect(signs.map(e=>[e.type,e.sumpService,e.x,e.y])).toEqual([['sign','mouth',...R.mouth],['sign','note',...R.note]]);
  expect(real.footprint).toEqual(old.footprint);
  for(let y=32;y<old.rows.length;y++)expect(real.rows[y]).toBe(old.rows[y]);
  const malformed=[
    edit(real,115,11,'#'),edit(real,114,20,'#'),edit(real,112,30,'#'),edit(real,117,28,'.'),
    edit(real,114,32,'.'),{...real,x:real.x+1},
    {...real,id:'other'},{...real,ents:real.ents!.filter(e=>e.sumpService!=='mouth')},
    {...real,ents:[...real.ents!,signs[0]!]},
  ];
  for(const room of malformed)expect(fannSumpServiceMounted(room)).toBe(false);
});

test('game/editor round trip keeps real rows, existing registered signs and exact authored markers; all labels fit',()=>{
  const pack=emptyPack();pack.rooms[real.id]=toDef(toModel(real));
  const parsed=readPack(JSON.parse(JSON.stringify(pack)))!;
  expect(parsed.rooms[real.id]!.rows).toEqual(real.rows);
  expect(parsed.rooms[real.id]!.ents).toEqual(real.ents);
  expect(fannSumpServiceMounted(parsed.rooms[real.id]!)).toBe(true);
  expect(ENT_TYPES.has('sign')).toBe(true);
  expect(checkPack(parsed).filter(i=>i.text.includes('игра не знает такой сущности'))).toEqual([]);
  const input=new Input();
  for(const [lang,key] of [['ru','text'],['tg','textTg'],['en','textEn']] as const){
    setLang(lang);
    for(const device of ['kb','touch','xbox','ps'] as Device[]){
      input.device=device;
      for(const e of signs){
        const text=fillKeys(String(e[key]),input);expect(text.includes('{')).toBe(false);
        for(const c of text)expect(hasGlyph(c),lang+'/'+device+'/'+c).toBe(true);
        expect(wrapText(text,170).every(l=>textWidth(l)<=170)).toBe(true);
      }
    }
  }
});

function fixture(def:RoomDef,x:number,f:number,skills:Ability[]=[]){
  const {map}=parseRoom(def),p=new Player(),host=new TestHost(map,skills);let time=0;
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const X=()=>p.cx/TILE,F=()=>p.bottom/TILE,land=(floor:number)=>F()===floor&&p.body.onGround(map)&&p.body.vy>=0;
  const tick=(n:number,...a:Action[])=>{for(let i=0;i<n;i++){host.input.feed(mask(...a));p.update(host);time++;
    if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw Error('body embedded');
  }};
  tick(8);time=0;
  const until=(pred:()=>boolean,n:number,...a:Action[])=>{for(let i=0;i<n&&!pred();i++)tick(1,...a);expect(pred(),JSON.stringify({x:X(),f:F(),time})).toBe(true);};
  const walk=(to:number)=>{const dir=X()<to?'right':'left';until(()=>dir==='right'?X()>=to:X()<=to,1000,dir);tick(8);};
  const drop=(floor:number)=>{tick(2);tick(1,'down','jump');until(()=>land(floor),150);};
  const jump=(floor:number)=>{tick(2);tick(24,'jump');until(()=>land(floor),100);};
  const safe=()=>expect(host.events.filter(e=>['hazard','drown','deep','splash'].includes(e))).toEqual([]);
  return {map,p,host,X,F,land,tick,until,walk,drop,jump,safe,time:()=>time};
}
type Route=ReturnType<typeof fixture>;
const rise=(j:Route)=>{for(const f of [29,26,23,20,17,14,11])j.jump(f);};

test('old ordinary corridor is frame-for-frame identical without deliberate drop; same-tip descent is faster and old no-kit return safe',()=>{
  const a=fixture(old,34.5,11),b=fixture(real,34.5,11);
  const snap=(j:Route)=>[j.X(),j.F(),j.p.body.vx,j.p.body.vy];
  for(const [n,dir] of [[574,'right'],[577,'left']] as const){
    for(let i=0;i<n+8;i++){const keys:Action[]=i<n?[dir]:[];a.tick(1,...keys);b.tick(1,...keys);expect(snap(b)).toEqual(snap(a));}
  }
  const down:Route[]=[];
  for(const d of [old,real]){
    const j=fixture(d,115.5,11);
    if(d===old){j.walk(110.5);for(const f of [14,17,20,23,26,29,32])j.drop(f);}
    else{j.drop(32);j.walk(110.5);}
    expect(j.land(32)).toBe(true);down.push(j);j.safe();
  }
  expect(snap(down[0]!)).toEqual(snap(down[1]!));
  expect(down[1]!.time()).toBeLessThan(down[0]!.time()*.75);
  for(const j of down){rise(j);j.walk(115.5);expect(j.land(11)).toBe(true);j.safe();}
});

function wallRise(j:Route,abort=0){
  j.walk(115.5);j.tick(1,'right','jump');
  let held=true,bounces=0;
  while(j.time()<450&&j.F()>10.25){
    const p=j.p;
    if(p.wallDir===1&&p.body.vy>=-1&&!held){
      j.tick(1,'right','jump');bounces++;held=true;
      if(bounces===abort)return bounces;
    }else if(held&&p.body.vy>=-1){j.tick(1,'right');held=false;}
    else j.tick(1,'right',...(held?['jump' as const]:[]));
  }
  j.tick(1);
  for(let i=0;i<80&&!j.land(11);i++){
    const d=115.5-j.X();j.tick(1,...(Math.abs(d)>.35?[d<0?'left' as const:'right' as const]:[]));
  }
  j.tick(8);return bounces;
}
test('same lower starting stance: six real Wall bounces save time, early release and no Wall have old safe retreat',()=>{
  const baseline=fixture(old,110.5,32);rise(baseline);baseline.walk(115.5);
  const late=fixture(real,110.5,32,['wall']);expect(wallRise(late)).toBe(6);
  expect(late.host.events.filter(e=>e==='walljump')).toHaveLength(6);
  for(const j of [baseline,late]){expect(j.land(11)).toBe(true);expect(Math.abs(j.X()-115.5)).toBeLessThan(.6);j.safe();}
  expect(late.time()).toBeLessThan(baseline.time()*.8);
  const abort=fixture(real,110.5,32,['wall']);expect(wallRise(abort,2)).toBe(2);
  abort.until(()=>abort.land(32),180);abort.walk(110.5);rise(abort);expect(abort.land(11)).toBe(true);abort.safe();
  const cold=fixture(real,115.5,32);cold.tick(60,'right','jump');cold.tick(80);expect(cold.land(32)).toBe(true);
  cold.walk(110.5);rise(cold);expect(cold.land(11)).toBe(true);cold.safe();
});
test('standing and crossing with a previously held down input do not fall; fresh Down-hold is a real alternative',()=>{
  const idle=fixture(real,115.5,11);idle.tick(130);expect(idle.land(11)).toBe(true);
  const diagonal=fixture(real,110.5,11);diagonal.tick(43,'right','down');diagonal.tick(30);
  expect(diagonal.land(11)).toBe(true);expect(diagonal.X()).toBeGreaterThan(115);
  const hold=fixture(real,115.5,11);hold.until(()=>hold.land(32),160,'down');hold.safe();
});

test('signs show only on supported local landing with LOS, malformed/foreign/Rush signs are refused',()=>{
  for(const [i,x,f] of [[0,115.5,11],[1,113.5,32]] as const){
    const j=fixture(real,x,f),def=signs[i]!;
    const ctx={def:real,map:j.map,player:j.p,game:{settings:{lang:'ru'}}} as unknown as Play;
    const actual=spawnEntity(def,ctx) as Sign;
    expect(actual).toBeInstanceOf(Sign);expect(actual.isVisible(ctx)).toBe(true);
    j.p.place(110*TILE-j.p.body.w/2,f*TILE-j.p.body.h);j.tick(8);
    expect(actual.isVisible(ctx)).toBe(false);
    expect(spawnEntity(def,{...ctx,def:edit(real,115,11,'#')} as Play)).toBeNull();
    expect(spawnEntity(def,{...ctx,def:{...real,id:'other'}} as Play)).toBeNull();
    expect(spawnEntity(def,{...ctx,rush:true} as unknown as Play)).toBeNull();
  }
});

test('well art appears only at the true mounted grate/cheek/outlet, no extra light or artwork in old wet area',()=>{
  const marks=(r:RoomDef)=>{
    const out:Array<[number,number,number,number,string]>=[],glows:SceneGlow[]=[];
    const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){out.push([x,y,w,h,c.fillStyle]);}};
    fannSumpArchitecture(r,r,bellows)?.(c as unknown as CanvasRenderingContext2D,glows);
    expect(glows).toEqual([]);return out;
  };
  const oldArt=new Set(marks(old).map(m=>JSON.stringify(m))),now=marks(real),newArt=now.filter(m=>!oldArt.has(JSON.stringify(m)));
  expect(newArt.length).toBeGreaterThan(100);
  const chain=[117*TILE-7,11*TILE+4,9,10,'#31283a'];
  expect(now).toContainEqual(chain);expect(marks(edit(real,117,25,'.'))).not.toContainEqual(chain);
  expect(newArt.every(([x,y,w,h])=>x>=111*TILE&&x+w<=119*TILE&&y>=11*TILE-4&&y+h<=32*TILE+4)).toBe(true);
});
