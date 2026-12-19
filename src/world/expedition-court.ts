import { build } from './expedition-build';
import { THRESHOLD } from './panjakent-threshold';

export const COURT = {
  lowerMouth:73,
  marketMouth:43,
  hallFloor:28,
  letter:[71,58],
  cache:'secret:r_court:6,13',
  purse:'coins:r_court:behind-grain-seal',
  lowerTreads:[
    [45,49,31],[42,48,34],[39,46,37],[39,45,40],[42,49,43],
    [45,52,46],[46,54,49],[44,52,52],[40,50,55],
  ],
} as const;

export const court = build('r_court','Двор',-24,-1,['110','011','010','011'], {
  sealBoundaries:true,
  piers:[[31,42,58],[47,61,58],[62,78,59],[79,88,62]],
  blocks:[
    [1,11,40,16],[49,11,58,16],
    [30,28,40,32],[50,28,88,32],
    [78,51,78,56],[87,56,88,60],
  ],
  steps:[
    [69,78,20],[70,79,23],[72,80,26],
    [41,49,11],[41,47,13],[41,47,16],[41,47,19],[41,47,22],[41,47,25],[41,49,28],
    ...COURT.lowerTreads.map(([l,r,y]):[number,number,number]=>[l,r,y]),
    [43,46,58],[43,46,61],[43,46,64],
  ],
  pockets:[[82,60,85,61]],
  openings:[[89,23,89,27],[COURT.lowerMouth,17,COURT.lowerMouth+3,17],[0,6,0,10],[COURT.marketMouth,67,COURT.marketMouth+3,67]],
}, [
  {type:'start',x:86,y:27},
  {type:'gate',x:COURT.lowerMouth,y:18,w:4,h:1,flag:THRESHOLD.witnessed,style:'shutter'},
  {type:'sign',x:83,y:27,wall:true,
    text:'Колонный зал справа. Верхний люк открывается после разговора со смотрителем.',
    textTg:'Толори сутундор аз рост аст. Даричаи боло пас аз суҳбат бо посбон кушода мешавад.',
    textEn:'The Pillared Hall is on the right. Speak to the watchkeeper before using the upper hatch.' },
  {type:'sign',x:34,y:27,wall:true,
    text:'Голубые столбы ведут на жилую галерею. Внизу, под простыми балками, осталась почта.',
    textTg:'Сутунҳои кабуд ба равоқи хонаҳо мебаранд. Дар поён, зери болорҳои сода, номаҳо мондаанд.',
    textEn:'The blue posts lead up to the homes. Old letters are still kept below the plain beams.' },
  {type:'sign',x:5,y:10,wall:true,
    text:'Храм огня слева. К залу спускайся с досок у голубых столбов.',
    textTg:'Маъбади оташ аз чап аст. Ба толор аз тахтаҳои назди сутунҳои кабуд фуро.',
    textEn:'The Fire Temple is to the left. Drop through the boards by the blue posts to return to the Hall.' },
  {type:'enemy',kind:'spitter',x:54,y:27,patrol:2},
  {type:'sign',x:40,y:57,wall:true,
    text:'Рынок под почтовым двором: спустись с коротких досок справа.',
    textTg:'Бозор зери ҳавлии номаҳо аст: аз тахтаҳои кӯтоҳи рост фуро.',
    textEn:'The Market is beneath the mail court. Drop through the short boards to the right.' },
  {type:'qitem',x:COURT.letter[0],y:COURT.letter[1],id:'let_bolo'},
  {type:'sign',x:66,y:58,wall:true,
    text:'Здесь оставляли письма тем, кто поднимался в горы. К залу — вверх по деревянной лестнице.',
    textTg:'Ин ҷо ба касоне, ки ба кӯҳ мебаромаданд, нома мемонданд. Ба толор аз зинаҳои чӯбин баро.',
    textEn:'Letters for those heading into the mountains were left here. Take the wooden stairs back to the Hall.' },
  {type:'secret',key:COURT.cache,x:82,y:60,w:4,h:2},
  {type:'coins',key:COURT.purse,purse:true,x:84,y:61,amount:26},
], {
  zone:'ruins',dark:.24,sceneryDensity:.05,platformRating:6,
  note:'Верхняя жилая галерея над старым почтовым двором. Срезка через решётку двора требует свидетельства; письмо и клад свободны от обязательного маршрута.',
});
