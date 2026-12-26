import {expect,test,vi} from 'vitest';
import {AMULETS,SHOPS,COPPER_GLINT_ID,QUIET_WATER_ID,WARM_CLAY_ID,amuletCatalog,amuletOn,ownedAmuletCount,usedSlots} from '../src/game/amulets';
import {RUSH_AMULETS} from '../src/game/rushrules';
import {newSave,ngPlusSave} from '../src/game/save';
import {copperCacheVisible} from '../src/game/copper-glint';
import {CoinCache} from '../src/game/entities/items';
import {T,Tilemap} from '../src/engine/tilemap';
import {Input} from '../src/engine/input';
import {mask} from './helpers';
import type {Play} from '../src/game/play';
import type {RoomDef} from '../src/world/room';
import {AmuletView} from '../src/ui/amuletsview';
import {beginTapFrame,dropTaps,hitTap,tapItems,tapPlan} from '../src/ui/taps';
import {hasGlyph,textWidth,wrapText} from '../src/gfx/font';
import {setLang,t} from '../src/ui/i18n';
const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>({get expedition(){return mode.expedition;},get atlas(){return mode.atlas;}}));
vi.hoisted(()=>{
 const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});
 (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
 (globalThis as {document?:unknown}).document??=sink;
 (globalThis as {ImageData?:unknown}).ImageData??=class{readonly data:Uint8ClampedArray;constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}};
});
function fixture(){
 mode.expedition=true;mode.atlas=false;
 const save=newSave();save.amulets=[COPPER_GLINT_ID];save.equipped=[COPPER_GLINT_ID];
 const player={cx:40,cy:43};
 const def:RoomDef={id:'fixture',zone:'hisor',x:0,y:0,w:2,h:1,rows:[]};
 const map=new Tilemap(60,17),input=new Input(),toastMsg=vi.fn();
 const p={def,map,player,input,save,rush:null,time:25,copperDrawView:{x:0,y:0,w:100,h:100},hp:5,maxHearts:5,toastMsg} as unknown as Play;
 return{p,player,save,map,def,input,toastMsg};
}
function ink(e:CoinCache,p:Play){
 const marks:string[]=[];let sprites=0;
 const ctx={fillStyle:'',drawImage(){sprites++;},save(){},restore(){},fillRect(){marks.push(ctx.fillStyle);}};
 e.render(ctx as unknown as CanvasRenderingContext2D,p,e.x,e.y);
 return {sprites,glints:marks.filter(c=>c==='#e8ad72'||c==='#d49863').length};
}
test('only the actual rendered eligible cache gets a modest two-mark copper highlight; no gameplay mutations',()=>{
 const {p,save,player}=fixture();
 const e=new CoinCache(4,2,35,'coins:fixture:4,2',true);
 const before=JSON.stringify(save);
 expect(ink(e,p)).toEqual({sprites:1,glints:2});expect(JSON.stringify(save)).toBe(before);
 expect(ink(new CoinCache(4,2,35,'concealed',true,()=>false),p)).toEqual({sprites:0,glints:0});
 save.equipped=[];expect(ink(e,p)).toEqual({sprites:1,glints:0});
 save.equipped=[COPPER_GLINT_ID];save.amulets=[];expect(ink(e,p).glints).toBe(0);
 save.amulets=[COPPER_GLINT_ID];save.collected=[e.key];expect(ink(e,p).glints).toBe(0);
 save.collected=[];e.dead=true;expect(ink(e,p).glints).toBe(0);e.dead=false;
 player.cx=140;expect(ink(e,p).glints).toBe(0);player.cx=40;
 p.copperDrawView={x:0,y:0,w:60,h:100};expect(ink(e,p)).toEqual({sprites:1,glints:0});
 p.copperDrawView=null;expect(ink(e,p).glints).toBe(0);
});
test('solid, fake, one-way, cutout and active dynamic shutter do not disclose the cache; opening restores cue',()=>{
 const {p,map,player,def}=fixture();
 const sight=()=>copperCacheVisible(p,72,43);
 expect(sight()).toBe(true);
 for(const k of [T.SOLID,T.BREAK,T.ICE,T.FAKE,T.ONEWAY]){
  map.set(3,2,k);expect(sight()).toBe(false);
 }
 map.set(3,2,T.EMPTY);
 const gate={x:55,y:40,w:2,h:10,active:true,oneWay:false,dx:0,dy:0};map.solids.push(gate);
 expect(sight()).toBe(false);gate.active=false;expect(sight()).toBe(true);
 player.cx=456;p.copperDrawView={x:430,y:0,w:100,h:100};def.footprint=['10'];
 expect(copperCacheVisible(p,488,43)).toBe(false);
 def.footprint=['11'];expect(copperCacheVisible(p,488,43)).toBe(true);
});
test('catalog, slot cost, legacy worlds, old and NG+ ownership are isolated',()=>{
 const {p,save}=fixture();save.amulets=amuletCatalog(true).map(a=>a.id);
 expect(AMULETS).toHaveLength(14);expect(amuletCatalog(true)).toHaveLength(17);expect(ownedAmuletCount(save,true)).toBe(17);
 expect(RUSH_AMULETS.some(a=>a.id===COPPER_GLINT_ID)).toBe(false);expect(Object.values(SHOPS).flatMap(s=>s.stock)).not.toContain(COPPER_GLINT_ID);
 for(const [e,a,r,on] of [[true,false,false,true],[false,false,false,false],[true,true,false,false],[true,false,true,false]] as const){
  mode.expedition=e;mode.atlas=a;Object.assign(p,{rush:r?{}:null});
  expect(amuletOn(p,COPPER_GLINT_ID)).toBe(on);expect(copperCacheVisible(p,72,43)).toBe(on);
  expect(usedSlots(save.equipped,on)).toBe(on?1:0);
 }
 const ng=ngPlusSave(save);expect(ng.amulets).toContain(COPPER_GLINT_ID);expect(ng.equipped).toEqual([]);
 mode.expedition=true;mode.atlas=false;
});
test('all seventeen actual adjacent hit regions select precise rows 15–17; full slots refuse copper, then free slot accepts',()=>{
 const {p,save,input,toastMsg}=fixture();save.amulets=amuletCatalog(true).map(a=>a.id);save.equipped=[];save.slotsMax=1;
 const view=new AmuletView(()=>{});
 const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});
 const ctx=sink as CanvasRenderingContext2D;
 const draw=()=>{dropTaps();view.render(ctx,p);beginTapFrame();};
 const tap=(y:number)=>{draw();const hit=hitTap(226,y)!;for(const key of tapPlan(hit,226)){input.feed(mask(key));view.update(p);input.feed(0);view.update(p);}};
 for(const lang of ['ru','tg','en'] as const){
  setLang(lang);draw();const rows=tapItems().filter(i=>i.ax===70);expect(rows).toHaveLength(17);
  for(let i=14;i<17;i++){const y=50+i*11;expect([rows[i]!.x0,rows[i]!.x1,rows[i]!.y0,rows[i]!.y1]).toEqual([56,232,y,y+11]);for(const dy of [0,5,10])expect(hitTap(226,y+dy)).toBe(rows[i]);}
  expect(hitTap(226,237)).toBeUndefined();
  const a=amuletCatalog(true)[16]!;const name=t(a.name),desc=t(a.desc);
  expect(a.id).toBe(COPPER_GLINT_ID);for(const c of name+desc)expect(hasGlyph(c),lang+' '+c).toBe(true);
  expect(textWidth(name)).toBeLessThan(150);expect(wrapText(desc,160).length).toBeLessThanOrEqual(3);
 }
 tap(209);expect(save.equipped).toEqual([QUIET_WATER_ID]);tap(209);expect(save.equipped).toEqual([]);
 tap(220);expect(save.equipped).toEqual([WARM_CLAY_ID]);const before=JSON.stringify(save);
 tap(231);expect(view.sel).toBe(16);expect(JSON.stringify(save)).toBe(before);expect(toastMsg).toHaveBeenCalledWith(t('Не хватает ячеек. Сними что-нибудь.'),'#ff7aa0');
 tap(220);expect(save.equipped).toEqual([]);tap(231);expect(save.equipped).toEqual([COPPER_GLINT_ID]);expect(p.hp).toBe(5);tap(231);expect(save.equipped).toEqual([]);
 setLang('ru');
});
