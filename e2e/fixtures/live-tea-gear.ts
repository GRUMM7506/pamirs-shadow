/** Test-only observations of the actual seated SavePoint, active menu and
 * live production tap registry. Menu constructors are minified in dist.
 * Never create a modal, grant an item, or assign its selection. */
import {expect,type Page} from '@playwright/test';
import type {Play} from '../../src/game/play';
import type {SavePoint} from '../../src/game/entities/items';
import type {FannWindow} from '../fann-input';
import {installLiveTaps} from './preview-source-observers';

export async function readLiveTeaModal(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as FannWindow).__game.scene as Play;
    const m=p.modal as {
      sp?:SavePoint;items?:(p:Play)=>string[];back?:()=>void;sel?:number;t?:number;
      done?:boolean;stops?:unknown;script?:unknown;render?:unknown;update?:unknown;
    }|null;
    const station=p.ents.find(e=>'sitting'in e&&e.sitting===true&&'saveId'in e&&e.saveId===p.save.saveId&&
      'standUp'in e&&typeof e.standUp==='function');
    const seated=!!station&&p.player.state==='sit';
    const teaPoint=!!m?.sp&&m.sp===station&&m.sp.sitting&&p.ents.includes(m.sp);
    const items=teaPoint&&typeof m?.items==='function'?m.items(p):[];
    const tea=seated&&teaPoint&&items.includes('Отдохнуть ещё')&&items.includes('Встать');
    // The live gear view has a back callback to the still-seated samovar,
    // actual flat selection over owned gear, and no travel list/dialog/menu
    // items of its own. All three tests verify the resulting real gear effect.
    const gear=seated&&!!m&&!m.sp&&m.stops===undefined&&m.script===undefined&&typeof m.items!=='function'&&
      typeof m.back==='function'&&typeof m.render==='function'&&typeof m.update==='function'&&m.done===false&&
      typeof m.sel==='number'&&m.sel>=0&&m.sel<p.save.amulets.length&&typeof m.t==='number';
    return {name:tea?'ChaykhanaMenu':gear?'AmuletView':m?.constructor.name??null,sitting:m?.sp?.sitting??false,
      seated,saveId:p.save.saveId,sel:m?.sel,slots:p.save.slotsMax,quiet:p.quietWaterAir,
      equipped:[...p.save.equipped],owned:[...p.save.amulets]};
  });
}

/** Keep the original edge coordinates as an independent contract, while
 * observing hitTap/tapItems and tapping the *actual* rotated canvas bounds.
 * The 17th-row and 16-row layouts are deliberately distinct. */
export async function readGearTap(page:Page,x:number,y:number,count:16|17){
  await installLiveTaps(page);
  const result=await page.evaluate(async({x,y})=>{
    const w=window as unknown as Omit<FannWindow,'__view'>&{__view():{w:number;h:number;ox:number;oy:number;rot:boolean}},
      g=w.__game,v=w.__view(),path='/__pamir_e2e_live_taps.js';
    g.render(1);g.render(1);
    const m=await import(/* @vite-ignore */path) as typeof import('../../src/ui/taps');
    const rows=m.tapItems().filter(t=>t.ax===0).sort((a,b)=>a.ay-b.ay);
    const gx=x+v.ox,gy=y+v.oy,hit=m.hitTap(gx,gy),b=document.getElementById('game')!.getBoundingClientRect(),
      u=gx/v.w,t=gy/v.h;
    // Check both edges against the actual live registry, not a second copy
    // of hitTap or a guessed old menu position. A row owns its top, but
    // its exact bottom belongs only to the next touching row in its column.
    const edges=rows.map(r=>{
      const x=(r.x0+r.x1)/2+(r.dx??0),top=r.y0+(r.dy??0),bottom=r.y1+(r.dy??0),
        next=rows.find(n=>n.x0===r.x0&&n.x1===r.x1&&n.y0+(n.dy??0)===bottom);
      return {row:r.ay,top:m.hitTap(x,top)?.ay??null,beforeEnd:m.hitTap(x,bottom-.5)?.ay??null,
        atEnd:m.hitTap(x,bottom)?.ay??null,next:next?.ay??null};
    });
    return {hitY:hit?.ay??null,rows:rows.map(r=>({ay:r.ay,x0:r.x0,x1:r.x1,y0:r.y0,y1:r.y1,precise:r.preciseY,sel:r.sel})),edges,
      selected:rows.filter(r=>r.sel).map(r=>r.ay),plan:hit?m.tapPlan(hit,gx):[],
      rot:v.rot,menuMode:w.__touch.menuMode(),touchMask:g.input.touchMask,
      audit:w.__fannTouchAudit,point:v.rot?{x:b.right-t*b.width,y:b.top+u*b.height}:{x:b.left+u*b.width,y:b.top+t*b.height}};
  },{x,y});
  const perColumn=count===17?9:8,step=count===17?20:22;
  expect(result.rot&&result.menuMode).toBe(true);
  expect(result.touchMask).toBe(0);
  expect(result.selected).toHaveLength(1);
  expect(result.rows.map(({ay,x0,x1,y0,y1,precise})=>({ay,x0,x1,y0,y1,precise}))).toEqual(
    Array.from({length:count},(_,i)=>{const x=20+Math.floor(i/perColumn)*226,y=35+(i%perColumn)*step;
      return {ay:i,x0:x,x1:x+214,y0:y,y1:y+step,precise:true};}));
  expect(result.edges).toHaveLength(count);
  for(const edge of result.edges){
    expect(edge.top).toBe(edge.row);
    expect(edge.beforeEnd).toBe(edge.row);
    expect(edge.atEnd).toBe(edge.next);
  }
  if(result.hitY===null)expect(result.plan).toEqual([]);
  else expect(result.plan.at(-1)).toBe('confirm');
  return result;
}
export async function tapTrustedGear(page:Page,observed:Awaited<ReturnType<typeof readGearTap>>){
  await page.touchscreen.tap(observed.point.x,observed.point.y);
  const after=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  expect(after.synthetic).toBe(observed.audit.synthetic);
  expect(after.keyboard).toBe(observed.audit.keyboard);
  expect(after.trusted.pointerdown??0).toBeGreaterThan(observed.audit.trusted.pointerdown??0);
}
