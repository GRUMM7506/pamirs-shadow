import { BOWLS_LAYOUT } from './potter-bowls';
import { MARKET_MASK } from './market-measure';
import { build,cache } from './expedition-build';
import { SOGD_SHUTTERS } from './sogd-shutters';
import { CRYPT_MOUTH } from './expedition-crypt';

export const MARKET = {
  courtMouth:103,
  courtFloor:19,
  samovar:[95,27],
  zarrina:[126,36],
  merchant:[114,27],
  nanay:[9,27],
  cache:'r_market:folded-canopy',
} as const;

export const market=build('r_market','Согдийский рынок',-26,2,[...MARKET_MASK], {
  sealBoundaries:true,
  piers:[],
  blocks:[
    [30,1,59,18],[1,22,1,22],[102,18,102,18],[107,18,107,18],
    [1,28,12,33],[22,28,30,33],[31,26,45,33],[46,28,66,33],[67,26,85,33],
    [86,28,119,34],[133,28,148,33],
    [60,34,112,49],[113,37,130,49],[143,37,148,43],[131,45,148,49],
    [1,43,5,49],[6,46,11,49],[12,43,12,49],[17,43,29,49],
  ],
  steps:[
    [102,108,19],[101,108,22],[100,108,25],
    [13,21,28],[13,19,31],[15,21,34],[16,22,37],[16,22,40],[13,16,43],[13,16,45],[13,16,48],
    [120,132,28],[120,127,31],[122,129,34],
    [131,136,37],[132,137,40],[133,136,43],
  ],
  pockets:[[137,43,141,44]],
  openings:[[0,23,0,27],[149,23,149,27],[MARKET.courtMouth,17,MARKET.courtMouth+3,17],[CRYPT_MOUTH,50,CRYPT_MOUTH+3,50]],
}, [
  {type:'start',x:MARKET.samovar[0],y:MARKET.samovar[1]},
  {type:'save',x:MARKET.samovar[0],y:MARKET.samovar[1]},
  {type:'gate',x:1,y:23,h:5,flag:SOGD_SHUTTERS,style:'shutter'},
  {type:'npc',x:MARKET.nanay[0],y:MARKET.nanay[1],id:'sogdian'},
  {type:'merchant',x:MARKET.merchant[0],y:MARKET.merchant[1],shop:'ruins'},
  {type:'marketMeasure',x:MARKET.zarrina[0],y:MARKET.zarrina[1],part:'zarrina'},
  {type:'potterBowls',x:BOWLS_LAYOUT.shelf[0],y:BOWLS_LAYOUT.shelf[1]},
  {type:'enemy',kind:'shield',x:8,y:45,patrol:2},
  {type:'sign',x:5,y:27,wall:true,unlessFlag:SOGD_SHUTTERS,
    text:'К Дневному окну решётка закрыта. Во Двор можно подняться через люк над восточным рядом.',
    textTg:'Панҷараи Равзана баста аст. Ба Ҳавлӣ аз даричаи болои қатори шарқӣ баро.',
    textEn:'The grille to the Daylight Shaft is shut. Use the hatch above the east aisle to return to the Court.' },
  {type:'sign',x:5,y:27,wall:true,afterFlag:SOGD_SHUTTERS,
    text:'Западная решётка ведёт к Дневному окну. Во Двор — через люк над восточным рядом.',
    textTg:'Панҷараи ғарбӣ ба Равзана мебарад. Ба Ҳавлӣ аз даричаи болои қатори шарқӣ баро.',
    textEn:'The west grille leads to the Daylight Shaft. The hatch above the east aisle leads to the Court.' },
  {type:'sign',x:117,y:27,wall:true,
    text:'Заррина держит меры внизу. Спустись сквозь короткий настил справа от прилавка.',
    textTg:'Заррина ченакҳоро поён нигоҳ медорад. Аз тахтаи кӯтоҳи рости пештахта фуро.',
    textEn:'Zarrina keeps her measures below. Drop through the short boardwalk to the right of the stall.' },
  {type:'sign',x:118,y:36,wall:true,
    text:'К верхним рядам можно вернуться по доскам. Мерная скамья Заррины справа.',
    textTg:'Ба қаторҳои боло аз тахтаҳо баргард. Суфаи ченакҳои Заррина аз рост аст.',
    textEn:'The boards lead back to the upper stalls. Zarrina’s measuring bench is on the right.' },
  {type:'sign',x:18,y:42,wall:true,
    text:'Склеп под левыми досками. Удерживай «вниз» на каждом настиле.',
    textTg:'Дахма зери тахтаҳои чап аст. Дар ҳар тахта «поён»-ро нигоҳ дор.',
    textEn:'The Crypt is beneath the left boards. Hold Down at each landing.' },
  ...cache(MARKET.cache,137,44,5,32),
], {
  zone:'ruins',indoor:true,dark:.29,sceneryDensity:.035,platformRating:5,
  note:'Под навесами работают Нанай, торговец и Заррина. Во Двор путь открыт, к дневным ставням только через их свет; у верхнего восточного ряда доступен зал росписей, нижнее хранилище необязательно.',
});
