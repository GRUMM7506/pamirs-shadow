import { TILE, UI_H, UI_W } from '../config';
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
import { hasLocalErrandGuidance, requestedErrandGuidance } from '../story/expedition-errand-guidance';
import { tugaiReturnLeg,tugaiReturnWords } from '../story/expedition-tugai-return-guidance';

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

const LAKE_NOTES={
  cabin:[
    ['У пола рубки заметен разрыв в настиле.','Дар фарши кабина шикоф дида мешавад.','There is a gap in the cabin floor.'],
    ['Нырни через люк в полу рубки.','Аз даричаи фарши кабина ғӯта зан.','Dive through the hatch in the cabin floor.'],
  ],
  under:[
    ['Под рубкой вода уходит к левому борту.','Зери кабина об ба канори чапи қаиқ меравад.','Below the cabin, the water leads toward the left side of the boat.'],
    ['Плыви влево под верхней рубкой.','Зери кабинаи боло ба чап шино кун.','Swim left under the upper cabin.'],
  ],
  elbow:[
    ['У левого борта проход изгибается вверх.','Назди канори чапи қаиқ гузаргоҳ ба боло мепечад.','The passage at the left side of the boat bends upward.'],
    ['У левого борта плыви вверх по узкому проходу.','Назди канори чап аз гузаргоҳи танг ба боло шино кун.','Swim up the narrow passage at the left side of the boat.'],
  ],
  outlet:[
    ['В левом борту виден просвет.','Дар канори чапи қаиқ рӯшноӣ дида мешавад.','There is an opening in the left side of the boat.'],
    ['Плыви влево через проём в борту.','Аз шикофи канори қаиқ ба чап шино кун.','Swim left through the opening in the side of the boat.'],
  ],
  tunnelEntry:[
    ['Слева между камнями видны воздушные карманы.','Аз чап, миёни сангҳо, ҷойҳои ҳаводор дида мешаванд.','There are air pockets among the rocks to the left.'],
    ['Плыви влево от Катера вдоль воздушных карманов.','Аз Қаиқ ба чап, аз як ҷойи ҳаводор ба дигараш шино кун.','Swim left from the wreck, following the air pockets.'],
  ],
  tunnelDescent:[
    ['За левым воздушным карманом шахта уходит вниз.','Паси ҷойи ҳаводори чап гузаргоҳ ба поён меравад.','Past the left air pocket, the shaft drops deeper.'],
    ['От левого воздушного кармана спустись в шахту под ним.','Аз ҷойи ҳаводори чап ба гузаргоҳи поён фуро.','From the left air pocket, descend into the shaft below it.'],
  ],
  tunnel:[
    ['Под дальним левым воздушным колоколом видна решётка.','Зери тоқчаи ҳаводори дури чап панҷара намоён аст.','There is a grille below the far-left air pocket.'],
    ['К Ступеням Панджакента — через нижнюю решётку слева, под воздушным колоколом.','Ба Зинаҳои Панҷакент аз панҷараи поёнии чап, зери тоқчаи ҳаводор гузар.','For the Panjakent Steps, take the lower-left grille below the air pocket.'],
  ],
} as const satisfies Record<string,readonly [Words,Words]>;

function hasLakeClue(p:Play):boolean {
  if(p.def.id!=='l_wreck'&&p.def.id!=='l_tunnel')return false;
  if(!p.has('swim')||!((p.save.flags['boss:nahang']??0)>0||p.save.bosses.includes('nahang')))return false;
  const steps=getRoom('r_stair');
  const tunnel=getRoom('l_tunnel');
  return !!steps&&!steps.secret&&!!tunnel&&!tunnel.secret;
}

function localTugaiReturn(p:Play){
  return tugaiReturnLeg(p.save,p.def.id,id=>id===p.def.id?p.def:getRoom(id));
}

export function hasAuthoredRouteGuidance(p:Play):boolean {
  return routeGuidanceEnabled(!!p.rush)&&(p.def.id==='v_cliff'||hasLakeClue(p)||!!localTugaiReturn(p)||hasLocalErrandGuidance(p.save,p.def.id));
}

function lakeGuidance(p:Play,mode:'help'|'hints',lang:Lang):string {
  // Matches the cabin hatch and its submerged turn in expedition-deep.
  // Use the current player, not the last samovar or SaveData.room.
  const x=p.player.cx/TILE,y=p.player.cy/TILE;
  const phase=p.def.id==='l_tunnel'?(y>=38?'tunnel':x<=28?'tunnelDescent':'tunnelEntry'):x<8?(y>=11?'elbow':'outlet'):
    !p.player.inWater&&x>=8&&x<26&&y>=6&&y<12?'cabin':'under';
  return guidanceLocale(lang,LAKE_NOTES[phase][mode==='help'?1:0]);
}

/** The unaudited rooms may show only a whole known region, never the raw step or a door target. */
export function routeGuidanceRegion(p:Play):string|null {
  if(hasAuthoredRouteGuidance(p)||routeGuidanceMode(p.save.routeGuidance)==='explore')return null;
  const {room,zone}=whereNext(p.save,p.def.id);
  if(!room)return null;
  const def=getRoom(room);
  if(!def||def.secret||def.zone!==zone)return null;
  return t(ZONES[zone].name);
}

export function requestedRouteGuidance(p:Play):string|null {
  if(!routeGuidanceEnabled(!!p.rush))return null;
  const mode=routeGuidanceMode(p.save.routeGuidance),lang=p.game.settings.lang;
  if(mode==='explore')return null;
  if(p.def.id==='v_cliff') {
    const anchor=p.ents.find((e):e is CliffBrace=>e instanceof CliffBrace&&e.manual&&e.part==='anchor');
    return cliffGuidance(p.save,anchor?.isTaut(p)??false,mode,lang);
  }
  if(hasLakeClue(p))return lakeGuidance(p,mode,lang);
  const tugai=localTugaiReturn(p);
  if(tugai)return guidanceLocale(lang,tugaiReturnWords(tugai,mode,p.player.bottom/TILE));
  const errand=requestedErrandGuidance(p.save,p.def.id,mode);
  if(errand)return errand;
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
