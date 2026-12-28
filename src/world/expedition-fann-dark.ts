import { DARK_ARENA, DARK_MEMORY, DARK_MEMORY_GATE, FANN_DARK_MASK } from './fann-dark';
import type { RoomDef } from './room';
import { build } from './expedition-build';
import { GLOW_ECHO_ONLY } from './glow-canonical';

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
  massif:[108,1,208,16],
  glowTreads:[2,5,8],
} as const;

const d=DARK_LAYOUT;
export function makeFannDark(memory=true): RoomDef {
const room=build('k_boss','Сердце тьмы',-11,17,[...FANN_DARK_MASK],{
  sealBoundaries:true,piers:[],
  blocks:[
    [0,d.floor,209,16],[180,17,209,32],[...d.massif],
    [74,1,101,4],[80,9,87,10],
    ...d.rockBrow.map(([l,t,r,b]):[number,number,number,number]=>[l,t,r,b]),
  ],
  steps:d.glowTreads.map((y):[number,number,number]=>[102,107,y]),
  openings:[[d.west[0],d.west[1],d.west[0],d.west[2]],[d.glowRoof[0],d.glowRoof[2],d.glowRoof[1],d.glowRoof[2]]],
},[
  {type:'start',x:d.start[0],y:d.start[1]},
  {type:'crystal',x:d.crystal[0],y:d.crystal[1]},
  {type:'boss',x:d.boss[0],y:d.boss[1],boss:'dark'},
  {type:'gate',x:d.westGate,y:d.west[1],h:d.west[2]-d.west[1]+1,flag:d.proof,style:'light'},
  {type:'gate',x:d.leftGate,y:6,h:5,flag:d.fight,style:'bars'},
  {type:'gate',x:d.rightGate,y:6,h:5,flag:d.fight,style:'bars'},
  {type:'gate',x:d.glowRoof[0],y:1,w:4,h:1,flag:GLOW_ECHO_ONLY,style:'light'},
  {type:'sign',x:7,y:10,wall:true,
    text:'Кристалл справа восстановит Свет от удара. До метки на полу можно вернуться к самовару в Корнях.',
    textTg:'Булӯри рост аз зарба Рӯшноиро бармегардонад. То нишони фарш ба самовори Решаҳо баргаштан мумкин.',
    textEn:'Strike the crystal on the right to restore Light. Before the floor mark you can turn back to the samovar in the Roots.'},
  {type:'sign',x:18,y:10,wall:true,unlessBoss:'dark',
    text:'За меткой проснётся Сердце тьмы. Вспышка предупреждает об ударе.',
    textTg:'Паси нишона Дили торикӣ бедор мешавад. Дурахш аз зарба огоҳ мекунад.',
    textEn:'Beyond the mark, the Heart of Darkness wakes. A flash warns of its attack.'},
  {type:'sign',x:67,y:10,wall:true,
    text:'Справа под сводом мерцает грот. За решёткой слышно, ответило ли эхо.',
    textTg:'Аз рост зери сақф ғор медурахшад. Паси панҷара шунидан мумкин аст, ки акси садо ҷавоб дод ё не.',
    textEn:'The grotto flickers beneath the vault on the right. The grille carries an answered echo.'},
],{
  zone:'caves',indoor:true,dark:.93,sceneryDensity:.017,music:'boss5',boss:'dark',platformRating:6,
  note:'Перед боевой чертой есть сухой берег и кристалл. Настил не прерывается внутри двух решёток.',
});
if (!memory) return room;
const rows=room.rows.map(row=>[...row]);
for(const [l,t,r,b] of DARK_MEMORY.cuts)
  for(let y=t;y<=b;y++)rows[y]!.fill('.',l,r+1);
for(const [l,r,f] of DARK_MEMORY.treads)rows[f]!.fill('=',l,r+1);
const [x,y,h]=DARK_MEMORY.gate;
return {...room,rows:rows.map(row=>row.join('')),ents:[...room.ents!,
  {type:'gate',x,y,h,flag:DARK_MEMORY_GATE,style:'stone'},
  {type:'sign',x:116,y:10,wall:true,afterBoss:'dark',
    text:'Каски остались. Голоса затихли. Дальше камень хранит следы тех, кто ждал выхода.',
    textTg:'Кулоҳҳо монданд. Садоҳо хомӯш шуданд. Пештар санг изи мунтазирони баромадро нигоҳ медорад.',
    textEn:'The helmets remain. The voices are quiet. Beyond, stone holds the traces of those who waited to leave.'},
  {type:'sign',x:151,y:10,wall:true,afterBoss:'dark',
    text:'На камне две ладони: большую и маленькую обвели одним углём. Кто-то здесь ждал не один.',
    textTg:'Дар санг ду каф: калон ва хурд бо як ангишт кашида шудаанд. Касе ин ҷо танҳо набуд.',
    textEn:'Two hands on the stone, large and small, traced with the same charcoal. Someone waited here with another.'},
  {type:'sign',x:175,y:12,wall:true,afterBoss:'dark',
    text:'На настиле потёрты края. Внизу ещё один зал, и две лестницы ведут обратно.',
    textTg:'Канорҳои тахтафарш фарсудаанд. Дар поён толори дигар аст ва ду нардбон ба боло мебаранд.',
    textEn:'The boards are worn at the edges. Another hall lies below, with two ways back up.'},
  {type:'sign',x:196,y:31,wall:true,afterBoss:'dark',
    text:'Мы стучали в камень, пока не услышали друг друга. Если вернёшься наверх, позови тех, кого ждёшь.',
    textTg:'Ба санг задем, то садои якдигарро шунидем. Ба боло баргаштӣ, онҳоеро, ки интизорашон ҳастӣ, садо кун.',
    textEn:'We knocked on stone until we heard one another. When you reach the surface, call those you are waiting for.'},
  {type:'sign',x:205,y:27,wall:true,afterBoss:'dark',
    text:'На перекладинах следы рук. Здесь карабкались обратно к свету.',
    textTg:'Дар зинаҳо изи дастҳо мондааст. Аз ин ҷо сӯи рӯшноӣ боло мерафтанд.',
    textEn:'Handprints mark the rungs. This is where people climbed back to the light.'},
]};
}
export const fannDark=makeFannDark();
