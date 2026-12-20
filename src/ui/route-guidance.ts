import { UI_H, UI_W } from '../config';
import { fillKeys, type Input } from '../engine/input';
import { drawText, wrapText } from '../gfx/font';
import { cliffGuidance,guidanceLocale,ROUTE_GUIDANCE_MODES,routeGuidanceEnabled,routeGuidanceMode,type RouteGuidanceMode } from '../game/route-guidance';
import { CliffBrace } from '../game/entities/cliff-brace';
import type { Play } from '../game/play';
import type { Lang } from '../game/settings';
import { UI } from './frame';
import { drawDivider,drawHints,drawPanel,menuItem } from './kit';
import { getRoom } from '../world/world';
import { ZONES } from '../world/zones';
import { whereNext } from './wherenext';
import { t } from './i18n';
import { lastTap } from './taps';

type Words=readonly [string,string,string];
const NAMES={
  explore:['Исследование','Кашф','Exploration'],
  hints:['Намёки','Ишораҳо','Hints'],
  help:['Помощь','Кумак','Help'],
} as const satisfies Record<RouteGuidanceMode,Words>;
const DESCRIPTIONS={
  explore:['Только то, что видно в мире.','Танҳо он чи дар ҷаҳон намоён аст.','Only what you can see in the world.'],
  hints:['По запросу — наблюдение, а не ответ.','Бо дархост: мушоҳида, на ҷавоб.','Ask for an observation, not an answer.'],
  help:['По запросу — один ближайший шаг в отмеченных местах.','Бо дархост: як қадами наздик дар ҷойҳои нишондодашуда.','Ask for one next step where guidance is authored.'],
} as const satisfies Record<RouteGuidanceMode,Words>;

export const ROUTE_GUIDANCE_LABEL='Подсказки пути';

export function routeGuidanceName(mode:RouteGuidanceMode,lang:Lang):string {
  return guidanceLocale(lang,NAMES[mode]);
}

/** The unaudited rooms may show only a whole known region, never the raw step or a door target. */
export function routeGuidanceRegion(p:Play):string|null {
  if(p.def.id==='v_cliff'||routeGuidanceMode(p.save.routeGuidance)==='explore')return null;
  const {room,zone}=whereNext(p.save,p.def.id);
  if(!room)return null;
  const def=getRoom(room);
  if(!def||def.secret||def.zone!==zone)return null;
  return ZONES[zone].name;
}

export function requestedRouteGuidance(p:Play):string|null {
  if(!routeGuidanceEnabled(!!p.rush))return null;
  const mode=routeGuidanceMode(p.save.routeGuidance),lang=p.game.settings.lang;
  if(mode==='explore')return null;
  if(p.def.id==='v_cliff') {
    const anchor=p.ents.find((e):e is CliffBrace=>e instanceof CliffBrace&&e.manual&&e.part==='anchor');
    return cliffGuidance(p.save,anchor?.isTaut(p)??false,mode,lang);
  }
  if(p.def.id==='c_roof'&&!p.save.visited.includes('c_market'))return guidanceLocale(lang,[
    'Внизу под крышами видны огни Ночного рынка.',
    'Зери бомҳо чароғҳои Бозори шабона дида мешаванд.',
    'You can see the Night Market lights below the rooftops.',
  ]);
  const region=routeGuidanceRegion(p);
  return region?guidanceLocale(lang,[
    `Область маршрута: ${region}.`,
    `Минтақаи масир: ${region}.`,
    `Route region: ${region}.`,
  ]):t('Здесь пока нет заметки о пути.');
}

export function routeGuidanceMenuSize(mode:RouteGuidanceMode,inSlot:boolean):number {
  return ROUTE_GUIDANCE_MODES.length+1+Number(inSlot&&mode!=='explore');
}

export function drawRouteGuidance(
  ctx:CanvasRenderingContext2D,input:Input,lang:Lang,selected:number,mode:RouteGuidanceMode,
  inSlot:boolean,message:string|null,authoredClue=false,
):void {
  drawPanel(ctx,56,22,UI_W-112,222,{title:t(ROUTE_GUIDANCE_LABEL)});
  const expandTap=(y:number,height:number)=>{
    const tap=lastTap();
    if(tap){tap.x1=UI_W-69;tap.y0=y-2;tap.y1=y+height;}
  };
  ROUTE_GUIDANCE_MODES.forEach((item,i)=>{
    const y=45+i*33;
    menuItem(ctx,routeGuidanceName(item,lang),81,y,selected===i,{barW:UI_W-152,icon:item===mode?'check':undefined});
    expandTap(y,24);
    wrapText(guidanceLocale(lang,DESCRIPTIONS[item]),UI_W-162).slice(0,2).forEach((line,k)=>
      drawText(ctx,line,81,y+13+k*9,{color:UI.dim}));
  });
  drawDivider(ctx,75,149,UI_W-150);
  const ask=inSlot&&mode!=='explore';
  if(ask){
    menuItem(ctx,t(!authoredClue?'Запросить ориентир':mode==='help'?'Показать ближайший шаг':'Попросить намёк'),81,158,selected===3,{barW:UI_W-152,icon:'map'});
    expandTap(158,13);
  }
  const note=message??(inSlot?t('Подсказки не меняют сложность и управление.'):t('Выбор можно изменить в паузе.'));
  wrapText(fillKeys(note,input),UI_W-162).slice(0,3).forEach((line,i)=>
    drawText(ctx,line,81,(ask?175:159)+i*10,{color:message?UI.text:UI.dim}));
  menuItem(ctx,t('Назад'),81,215,selected===(ask?4:3),{barW:UI_W-152});
  expandTap(215,18);
  drawHints(ctx,input,[['confirm','выбрать'],['back','назад']],UI_H-24);
}
