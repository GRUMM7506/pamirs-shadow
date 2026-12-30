/** Read the real production menu, not minified constructor names.
 * Called only while a modal exists, so physical route loops stay unchanged. */
import type {Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SavePoint} from '../../src/game/entities/items';
import type {DialogModal} from '../../src/ui/dialog';
import type {RoomDef} from '../../src/world/room';

export const noRimEndModal={menu:null,tea:null,teaItems:[] as string[],selection:null,travel:[] as string[],menuT:0,dialog:null};

export function readLiveRimEndModal(page:Page){
 return page.evaluate(()=>{
  const p=(window as unknown as Window&{__game:Game}).__game.scene as Play;
  const m=p.modal as (Partial<DialogModal>&{sp?:SavePoint;items?:(p:Play)=>string[];stops?:RoomDef[];back?:()=>void;sel?:number})|null;
  const station=p.ents.find(e=>'sitting'in e&&e.sitting===true&&'saveId'in e&&e.saveId===p.save.saveId&&'standUp'in e&&typeof e.standUp==='function');
  const seated=!!station&&p.player.state==='sit';
  const active=!!m&&m.done===false&&typeof m.render==='function'&&typeof m.update==='function'&&typeof m.t==='number';
  // Same object as the mounted, currently occupied SavePoint; derive the
  // actual menu choices, not labels supplied by the test.
  const teaPoint=!!m?.sp&&m.sp===station&&m.sp.sitting&&p.ents.includes(m.sp);
  const teaItems=m?.sp?m.items?.(p)??[]:[];
  const tea=active&&seated&&teaPoint&&teaItems.includes('Отдохнуть ещё')&&teaItems.includes('Встать')&&
   typeof m.sel==='number'&&m.sel>=0&&m.sel<teaItems.length;
  const travel=active&&seated&&!m.sp&&m.script===undefined&&typeof m.back==='function'&&
   Array.isArray(m.stops)&&m.stops.length>1&&m.stops.every(d=>typeof d.id==='string')&&
   new Set(m.stops.map(d=>d.id)).size===m.stops.length&&typeof m.sel==='number'&&m.sel>=0&&m.sel<m.stops.length;
  // DialogModal's actual wrapped script, current index and runtime HUD/tap
  // behavior distinguish it from other active menus even after minification.
  const dialog=active&&!m.sp&&m.quietHud===true&&m.tapAdvance===true&&
   Array.isArray(m.script)&&m.script.length>0&&m.script.every(l=>typeof l.who==='string'&&typeof l.text==='string')&&
   Array.isArray(m.lines)&&m.lines.length===m.script.length&&typeof m.i==='number'&&m.i>=0&&m.i<m.script.length&&typeof m.shown==='number';
  return {menu:tea?'ChaykhanaMenu':travel?'TravelView':dialog?'DialogModal':m?'Unknown modal: '+m.constructor.name:null,
   tea:m?.sp?.saveId??null,teaItems,selection:m?.sel??null,travel:m?.stops?.map(d=>d.id)??[],menuT:m?.t??0,
   dialog:dialog?m.script!.map(l=>({who:l.who,name:l.speakerName,text:l.text})):null};
 });
}
