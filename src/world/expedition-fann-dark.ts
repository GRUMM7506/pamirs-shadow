import { DARK_ARENA, FANN_DARK_MASK } from './fann-dark';
import { build } from './expedition-build';

export const DARK_LAYOUT={
  west:[0,6,10,11],
  westGate:1,
  proof:'fann_echo_addressed',
  fight:'boss:dark',
  floor:DARK_ARENA.floor,
  leftGate:DARK_ARENA.shutterLeft,
  rightGate:DARK_ARENA.shutterRight,
  arena:[21,60],
  wake:[DARK_ARENA.wakeLeft,DARK_ARENA.wakeRight],
  start:[7,10],
  crystal:[12,10],
  boss:[40,10],
  rockBrow:[[1,1,1,5],[4,1,13,3],[19,1,22,5],[59,1,62,5]],
  backfill:74,
  glowRoof:[103,106,0],
  massif:[74,1,208,16],
} as const;

const d=DARK_LAYOUT;
export const fannDark=build('k_boss','Сердце тьмы',-11,17,[...FANN_DARK_MASK],{
  sealBoundaries:true,piers:[],
  blocks:[
    [0,d.floor,209,16],[180,17,209,32],[...d.massif],
    ...d.rockBrow.map(([l,t,r,b]):[number,number,number,number]=>[l,t,r,b]),
  ],
  openings:[[d.west[0],d.west[1],d.west[0],d.west[2]]],
},[
  {type:'start',x:d.start[0],y:d.start[1]},
  {type:'crystal',x:d.crystal[0],y:d.crystal[1]},
  {type:'boss',x:d.boss[0],y:d.boss[1],boss:'dark'},
  {type:'gate',x:d.westGate,y:d.west[1],h:d.west[2]-d.west[1]+1,flag:d.proof,style:'light'},
  {type:'gate',x:d.leftGate,y:6,h:5,flag:d.fight,style:'bars'},
  {type:'gate',x:d.rightGate,y:6,h:5,flag:d.fight,style:'bars'},
  {type:'sign',x:7,y:10,wall:true,
    text:'Кристалл справа восстановит Свет от удара. До метки на полу можно вернуться к самовару в Корнях.',
    textTg:'Булӯри рост аз зарба Рӯшноиро бармегардонад. То нишони фарш ба самовори Решаҳо баргаштан мумкин.',
    textEn:'Strike the crystal on the right to restore Light. Before the floor mark you can turn back to the samovar in the Roots.'},
  {type:'sign',x:18,y:10,wall:true,unlessBoss:'dark',
    text:'За меткой проснётся Сердце тьмы. Вспышка предупреждает об ударе.',
    textTg:'Паси нишона Дили торикӣ бедор мешавад. Дурахш аз зарба огоҳ мекунад.',
    textEn:'Beyond the mark, the Heart of Darkness wakes. A flash warns of its attack.'},
  {type:'sign',x:67,y:10,wall:true,
    text:'Восточный подъём обвалился. Сухой путь к самовару в Корнях — налево.',
    textTg:'Роҳи болоии шарқӣ фурӯ рехт. Роҳи хушки самовори Решаҳо аз чап аст.',
    textEn:'The east climb has collapsed. Take the dry path left to the Roots samovar.'},
],{
  zone:'caves',indoor:true,dark:.93,sceneryDensity:.017,music:'boss5',boss:'dark',platformRating:6,
  note:'Перед боевой чертой есть сухой берег и кристалл. Настил не прерывается внутри двух решёток.',
});
