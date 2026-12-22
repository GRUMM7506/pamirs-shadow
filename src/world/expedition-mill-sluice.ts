import { FLUME_LAYOUT, FLUME_SLUICE_GATE } from './flume-route';
import { build } from './expedition-build';
import { MILL_DRIVE_RETURN } from './expedition-mill-drive';
import type { RoomDef } from './room';

export const MILL_SLUICE_ROOM='v_mill_sluice';
export const MILL_SLUICE_GATE='ab:double';
export const MILL_SLUICE_LAYOUT={
  counterweightRoof:[13,16,0], flume:FLUME_LAYOUT.sluice.sluice, bagChute:[59,6,10],
  bagDecks:[[18,26,11],[27,37,14],[38,46,12],[47,58,11]], serviceHoist:{x:12,y:39,w:6,dy:-34,period:370},
  store:[43,46,50], catch:[42,47,48],
  yard:[44,47], lowerDock:[38,43,46], brake:[18,38],
  tray:{x:37,y:43,w:5,dx:-15,period:200},
} as const;

export function isAuthoredMillSluice(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===MILL_SLUICE_ROOM&&r.x===-1&&r.y===-14&&r.w===2&&r.h===3&&r.footprint?.join('/')==='11/11/11';
}

type Box=[number,number,number,number];
const cuts:Box[]=[
  [6,34,24,38], [12,29,35,35], [23,30,46,38], [35,34,54,39], // the wheel and bearing head
  [22,38,56,47], [16,37,22,38],                             // the single wide working bay
  [42,48,47,49],                                             // the native return collar
];
function millStone(counterweight:boolean,bagChute:boolean,flume:boolean):Box[] {
  const shoulder=MILL_SLUICE_LAYOUT.bagDecks.map(([l,r,f],i):Box=>[l,i===0?5:4,r,f-1]);
  const active=[...cuts,...(counterweight?[[10,1,19,35] as Box,[12,39,17,39] as Box]:[]),
    ...(bagChute?shoulder:[]),...(flume?[[1,23,9,27] as Box]:[])];
  const blocks:Box[]=[];
  for(let y=1;y<50;y++){
    const solid=(x:number)=>!active.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<59;){
      if(!solid(x)){x++;continue;}
      const left=x++;
      while(x<59&&solid(x))x++;
      blocks.push([left,y,x-1,y]);
    }
  }
  return blocks;
}

export function makeMillSluice(counterweight=false,bagChute=false,flume=false):RoomDef {
  const a=MILL_SLUICE_LAYOUT,[l,r,y]=a.store,[bx,bt,bb]=a.bagChute,[fx,ft,fb]=a.flume;
  return build(MILL_SLUICE_ROOM,'Зубчатый лоток',-1,-14,['11','11','11'],{
    piers:[],sealBoundaries:true,
    openings:[[l,y,r,y],...(counterweight?[[13,0,16,0] as Box]:[]),...(bagChute?[[bx,bt,bx,bb] as Box]:[]),...(flume?[[fx,ft,fx,fb] as Box]:[])],
    blocks:[...millStone(counterweight,bagChute,flume),...(bagChute?[[18,11,19,11] as Box]:[]),[22,46,26,48],[27,47,31,48]],
    steps:[[...a.catch],[...a.lowerDock],...(counterweight?[[12,18,3],[12,17,39]] as [number,number,number][]:[])],
  },[
    {type:'start',x:a.yard[0],y:a.yard[1]},
    {type:'gate',x:l,y,w:r-l+1,h:1,flag:MILL_SLUICE_GATE,style:'shutter'},
    ...(flume?[{type:'gate',x:fx,y:ft,w:1,h:fb-ft+1,flag:FLUME_SLUICE_GATE,style:'shutter'}]:[]),
    ...(bagChute?[{type:'gate',x:bx,y:bt,h:5,flag:MILL_DRIVE_RETURN,style:'bars'},
      {type:'sign',x:24,y:10,wall:true,
        text:'К Лотку и складу — вниз по левой шахте. Полка справа ведёт к мешочной решётке.',
        textTg:'Ба нова ва анбор аз нақби чап фуро. Рафи рост ба панҷараи халтаҳо мебарад.',
        textEn:'Drop down the shaft to the left for the tray and Store. The right ledge goes to the sack grille.'},
      {type:'sign',x:55,y:10,wall:true,unlessFlag:MILL_DRIVE_RETURN,
        text:'Засов мешочной решётки ещё опущен.',textTg:'Қулфи панҷараи халтаҳо ҳанӯз поён аст.',textEn:'The sack grille’s bolt is still down.'},
    ]:[]),
    {type:'platform',...a.tray,millTray:true},
    ...(counterweight?[{type:'platform',...a.serviceHoist,millHoist:true}]:[]),
    {type:'sign',x:44,y:47,dir:'down',wall:true,
      text:'Низ ведёт на склад. Держи вниз над проёмом. Если соскользнёшь с лотка, вернёшься на этот сухой пол.',
      textTg:'Поён ба анбор мебарад. Дар болои дарича тугмаи поёнро нигоҳ дор. Аз нова лағжӣ ҳам, ба ҳамин фарши хушк меафтӣ.',
      textEn:'Below is the mill store. Hold Down over the opening. A slip from the tray drops you back on this dry floor.'},
    {type:'sign',x:40,y:45,wall:true,
      text:'Сухой настил внизу. У скобы лоток замедляется.',
      textTg:'Поён тахтаи хушк аст. Нова назди такягоҳ суст мешавад.',
      textEn:'The deck below is dry. The tray slows at the bracket.'},
    {type:'hint',x:20,y:38,w:5,h:5,need:'wall',
      text:'Держи к каменному упору, чтобы поймать стену, если рано спрыгнул с лотка.',
      textTg:'Агар аз нова барвақт ҷаҳидӣ, сӯи такягоҳи сангӣ дор, то деворро бигирӣ.',
      textEn:'If you leave the tray early, hold toward the stone stop to catch the wall.'},
    {type:'sign',x:17,y:38,wall:true,
      text:counterweight?'Медная риска отмечает левый упор. Выше — служебный подъёмник в шахту.':'Медная риска отмечает левый упор. Верхняя шахта за камнем.',
      textTg:counterweight?'Нишони мисин ҷойи ист дар чапро нишон медиҳад. Бардорак аз боло ба нақб мебарад.':'Нишони мисин ҷойи ист дар чапро нишон медиҳад. Нақби боло пушти санг аст.',
      textEn:counterweight?'The copper mark shows the left stop. The service hoist above goes to the shaft.':'The copper mark shows the left stop. The upper shaft is sealed by rock.'},
  ],{
    zone:'varzob',indoor:true,dark:.24,sceneryDensity:0,platformRating:3,puzzleRating:2,
    decorations:[{kind:'lantern',x:11,y:39},{kind:'lantern',x:33,y:48},{kind:'lantern',x:52,y:48},
      ...(bagChute?[{kind:'lantern' as const,x:22,y:11},{kind:'lantern' as const,x:41,y:12},{kind:'lantern' as const,x:54,y:11}]:[])],
    note:'Один ход лотка, тормозная полка и сухой пол для повтора. Вниз можно вернуться к Халиму.',
  });
}
