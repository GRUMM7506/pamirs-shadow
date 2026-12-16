import fs from 'node:fs'
import { survey } from './survey.mjs'
import { worldLoops } from './expedition-world.mjs'
import { cityLinks,cityPlan } from './expedition-city.mjs'
import { ends,endLayout } from './expedition-ends.mjs'
const home=new URL('../../docs/',import.meta.url)
const read=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8')
const b=JSON.parse(read('../../docs/WORLD_4_REBUILD.json'))
const {secrets,cuts,field}=JSON.parse(read('fieldbook.json'))
const revision=JSON.parse(read('expedition-v2.json'))
const places=JSON.parse(read('expedition-places.json'))
const index=Object.fromEntries(b.rooms.map((r,i)=>[r.id,i]))
for(const [a,c,n,title,note] of revision.cuts){
 // The third Tugai exit is appended after new secret IDs have been assigned.
 if(a!== 't_camp')cuts.push([index[a],index[c],n,title,note])
}
function shapeWorld(B,layoutText,secrets,cuts,field){
for(const e of B.edges)if(e.a.startsWith('c_')&&e.b.startsWith('c_'))e.archiveOnly=true;
const {errors,layout,ports,G,A,T}=survey(B,layoutText+"\n"+endLayout(B.rooms.length+secrets.length),cityPlan), R=B.rooms, E=B.edges, id=i=>R[i].id;
if(errors.length)throw Error(JSON.stringify(errors));
const xy=(r)=>({x:r.x,y:r.y,w:r.w,h:r.h,floor:r.floor,shape:r.shape,status:r.status});
const makePair=(i,j,need,note,hidden=false,reverseNeed=need)=>{
 const ids=['e'+(E.length+1),'e'+(E.length+2)];
 for(let k=0;k<2;k++){
 let [a,b]=k?[j,i]:[i,j];
 E.push({id:ids[k],reverse:ids[1-k],a:id(a),b:id(b),need:k?reverseNeed:need,hidden,source:'project',kind:hidden?'trace':'path',note})
 }}
B.meta.expedition={basis:'37e24b5677662fb30384f813a6168678b1d8de75',description:'Экспедиция • Слышно до города. Карта в условных модулях. Исходные тайлы 30×17 хранятся как архив. Проектные модули не определяют дальность прыжка. Без изменения игры.'};
B.field=field;
B.meta.revision='Тропы по высоте · Дальние рубежи';
B.meta.landmarks=Object.keys(revision.landmarks).length+Object.keys(cityPlan).length;
B.meta.city={redesigned:Object.keys(cityPlan),revision:'Душанбе с нуля'};
B.meta.revisedTrails=revision.cuts.map(x=>x[3]);
B.placeEn=places;
B.actionEn=JSON.parse(read('expedition-actions-en.json'));
B.cuts=cuts.map(([a,b,n,title,note])=>{makePair(a,b,n.split(' '),note);return {from:id(a),to:id(b),need:n.split(' '),title,note}});
for(let e of E)if([id(117),id(118)].includes(e.a)&&[id(117),id(118)].includes(e.b)){e.additionalProject=['ab:double'];e.note='Отдельный порог на тракте. Ранний ночлег в кишлаке не даёт выйти на лёд.'}
B.finds=secrets.map(([a,b,key,name,n,clue,puzzle,reward],i)=>{
 let num=R.length;
 R.push({id:key,zone:R[a].zone,name,secret:true,fieldSecret:i+1,ents:[],save:false,status:'new',skill:[7,8,5,6,4,8,7,8,9,8,6,6][i],puzzle:[2,3,2,3,4,5,3,4,3,3,2,4][i],task:puzzle,obstacle:clue,reward,retry:'Вернуться на опору у входа. Проход со стороны находки всегда открыт после разблокировки.',exitIds:[]});
 T[key]=num;
 const need=n.split(' '),seal='design:discover_'+key;
 makePair(a,num,need,clue,true);
 makePair(num,b,[seal],reward,true);
 B.actions.push({key:seal,room:key,need,project:true,text:puzzle});
 return {i:i+1,key,clue,puzzle,reward,need,from:id(a),to:id(b),seal}
});
const third=revision.cuts.find(x=>x[0]==='t_camp');
const [ca,cb,cn,ct,cm]=third;
makePair(T[ca],T[cb],cn.split(' '),cm,true);
B.cuts.push({from:ca,to:cb,need:cn.split(' '),title:ct,note:cm,hidden:true});
B.ends=ends.map(o=>{
 const from=T[o.from], names=[o.approach,o.end,o.cache], [road,end,cache]=['road','end','cache'].map(k=>'rim_'+o.id+'_'+k);
 const prepare='design:rim_'+o.id+'_approach', collect='design:rim_'+o.id+'_payoff', stash='design:rim_'+o.id+'_cache';
 const tasks=[o.arrival,o.finale,o.puzzle], ids=[road,end,cache];
 const kindName={boss:'Дополнительный босс',amulet:'Амулет',tea:'Чайхана'};
 for(let [j,key] of ids.entries()){
  T[key]=R.length;
  R.push({id:key,name:names[j],zone:R[from].zone,status:'new',ents:[],task:tasks[j],
   obstacle:j===2?o.clue:null,reward:j===1?o.payoff:j===2?o.bonus:'Дойти до цели: '+o.end,
   rim:o.id,rimStage:j,secret:j===2,plannedSave:j===1&&o.kind==='tea',plannedBoss:j===1&&o.kind==='boss',
   plannedAmulet:j===1&&o.kind==='amulet',save:false,trial:j!==2?'Необязательная экспедиция':null,
   skill:o.kind==='boss'?8:o.kind==='tea'?7:6,puzzle:j===1&&o.kind==='amulet'?3:2,retry:o.back,exitIds:[]});
 }
 makePair(from,T[road],o.need,o.arrival,false,[]);
 makePair(T[road],T[end],[prepare],o.finale,false,[]);
 makePair(T[road],T[cache],o.need,o.clue,true,[]);
 for(let a of [
  {key:prepare,room:road,need:o.need,text:'Пройти испытание: '+o.arrival},
  {key:collect,room:end,need:[prepare],text:(o.kind==='boss'?'Победить и забрать награду: ':o.kind==='tea'?'Отдохнуть и открыть точку пути: ':'Забрать амулет: ')+o.payoff},
  {key:stash,room:cache,need:o.need,text:'Открыть тайник: '+o.bonus}])B.actions.push({...a,project:true});
 B.finds.push({i:B.finds.length+1,key:cache,from:road,returnTo:road,clue:o.clue,puzzle:o.puzzle,reward:o.bonus,need:o.need,seal:stash,cache:true});
 return {id:o.id,kind:o.kind,kindName:kindName[o.kind],title:o.route,room:end,trail:[o.from,road,end],cache,need:o.need,prepare,collect,stash,payoff:o.payoff,arrival:o.arrival,finale:o.finale,back:o.back};
});
const shortcut={from:'c_rating_scan',to:'c_address_storehouse',need:['c_rating_wheel','c_service_bridge_hatch'],title:'Нижнее окно склада',note:'Люк снимает засов, но само окно поднято только после возврата колеса на место. Когда сделано и то и другое, окно открыто в обе стороны: можно вернуться к Двору фонарщиков, не обходя всю петлю.'};
makePair(T[shortcut.from],T[shortcut.to],shortcut.need,shortcut.note);
B.cuts.push(shortcut);
for(const [a,b,need=[]] of cityLinks)makePair(T['c_'+a],T['c_'+b],need,'Новый городской стык');
B.worldLoops=worldLoops.map(o=>{
 const n=E.length;
 makePair(T[o.from],T[o.to],o.need,o.note);
 B.cuts.push({...o});
 return {...o,edges:E.slice(n).map(e=>e.id)};
});
const roofJournal=B.field.find(f=>f.room==='c_roof');
roofJournal.trail=['c_roof','c_market','c_bazaar','c_shrine','c_bazaar','c_teahouse'];
B.oldRoutes=[ [54,156,'Тропа за Пирсом','Искать сухую шерсть у левого края настила. Проём позволяет пройти к пастбищу.'],[63,64,'Слив Отмелей','После дара пловца нырнуть под самый дальний из камышей.'],[64,33,'Старый водовод','Изнутри водовода снять печать на стороне реки. На обратном пути течение быстрее.'],[125,36,'Сквозная трещина','С восточной стороны с крыльями снять печать в стене над Карнизом.'],[139,75,'Печать Колодца','Со стороны Башни сломать печать. Нужны все шесть побед.'],[109,162,'Ниже карты','Найти щель под корнями. Чтобы выйти из черновика, подняться в тот же проём.'] ].map(([i,j,title,note])=>({from:id(i),to:id(j),title,note}));
let counts={moved:0,reshaped:0,bent:0,modules:Object.keys(A).length},archives={};
for(let [i,r] of R.entries()){
 let [x,y,shape]=layout[i],w=shape[0].length,h=shape.length;
 if(i<250)r.previous=xy(r);
 if(i<28&&!cityPlan[r.id]){r.status='keep';continue}
 if(i<169){
 counts.moved+=+(r.x!==x||r.y!==y);counts.reshaped+=+(r.shape.join('/')!==shape.join('/'));counts.bent+=+shape.some(s=>s.includes('0'));
 r.status='revise';
 r.retain='ID, персонажи, сцены, ключи наград, флаги и назначение. Старые тайлы и координаты сущностей доступны в исходном слое. Поставить заново коллизии и места появления.';
 if(r.rows){r.archiveRows=r.rows;delete r.rows}
 }
 Object.assign(r,{x,y,w,h,shape,floor:-y,geometry:'Геометрия не проверена'});
 if(r.doors){r.archiveDoors=r.doors;delete r.doors}
 if(r.id==='l_pier')r.task='Выслушать Ситору, спуститься под настил в грот и найти затопленный косяк.';
 r.spatial=(r.boss||r.plannedBoss)?'Арена • удерживать бой в широком ярусе. Входную полку и выход отделить от зоны атак.':h>=w*2?'Вертикаль • сначала показать уступ с нижней опоры. Камера поднимается до старта прыжка, внизу оставить возврат.':w>=h*2?'Траверс • следующую точку опоры видно с предыдущей. Проводить камеру к дальнему краю до рывка.':shape.some(s=>s.includes('0'))?'Излом • вести взгляд за угол через просвет. При смене яруса держать видимыми последнюю опору и следующую кромку.':'Карман • дать сменить направление на неподвижной опоре. У выходов провести разные метки грунта.';
 const city=cityPlan[r.id];
 if(city){r.landmark=true;r.cityBrief=city[3];r.spatial=city[4];}
 if(revision.landmarks[r.id]){r.spatial=revision.landmarks[r.id].note;r.landmark=true;}
}
let opposed={r:'l',l:'r',u:'d',d:'u'},record={};
for(let e of E){
 if(e.archiveOnly)continue;
 let i=T[e.a],j=T[e.b],r=R[i],t=R[j];
 if(i<28&&j<28&&!cityPlan[r.id]&&!cityPlan[t.id]&&e.source!=='project')continue;
 if(e.at)e.previous=Object.fromEntries(['side','entry','at','landing','entryId'].map(k=>[k,e[k]]));
 let q=record[e.id];
 if(!q){
 let p=ports[[i,j]];
 if(!p)throw Error('no edge '+i+' '+j);
 let prefer=p.filter(v=>v[2]===e.side);
 let [x,y,s]=prefer.length?prefer[Math.floor((prefer.length-1)/2)]:p[0];
 if(i<28&&j>=28&&e.at){x=r.previous.x+e.at[0];y=r.previous.y+e.at[1];s=e.side}
 if(j<28&&i>=28&&e.landing){x=t.previous.x+e.landing[0];y=t.previous.y+e.landing[1];s=opposed[e.entry]}
 if(e.oneWay){if(s=='u'||s=='d')x+=.28;else y-=.28}
 else if(e.reverse)record[e.reverse]=[x,y,opposed[s]];
 q=[x,y,s]
 }
 let [x,y,s]=q,fix=v=>+v.toFixed(5);
 Object.assign(e,{side:s,entry:opposed[s],at:[fix(x-r.x),fix(y-r.y)],landing:[fix(x-t.x),fix(y-t.y)]});
 e.entryId=e.b+'@'+e.entry+':'+e.landing.join(',');
}
let inside=(r,t,side)=>[Math.floor(r.x+t[0]+(side=='l'?.01:side=='r'?-.01:0)),Math.floor(r.y+t[1]+(side=='u'?.01:side=='d'?-.01:0))];
const uniq=new Set;
for(let e of E){
 if(e.archiveOnly)continue;
 let i=T[e.a],j=T[e.b],r=R[i],t=R[j];
 if(A[inside(r,e.at,e.side)]!==i||A[inside(t,e.landing,e.entry)]!==j||Math.hypot(r.x+e.at[0]-t.x-e.landing[0],r.y+e.at[1]-t.y-e.landing[1])>.0001)errors.push('seam '+e.id)
 if(uniq.has(e.entryId))errors.push('dup '+e.entryId);uniq.add(e.entryId)
}
for(let [i,r] of R.entries()){
 let out=E.filter(e=>e.a==r.id);
 r.exitIds=out.map(e=>e.id);r.condition=E.filter(e=>e.b==r.id).map(e=>e.id);
 if(i>=28||cityPlan[r.id])r.doors=out.filter(e=>!e.archiveOnly).map(e=>({side:e.side,at:e.at,to:e.b,edge:e.id}));
 let u=G[i],cell=u.reduce((c,v)=>Math.hypot(v[0]+.5-r.x-r.w/2,v[1]+.5-r.y-r.h/2)<Math.hypot(c[0]+.5-r.x-r.w/2,c[1]+.5-r.y-r.h/2)?v:c);
 r.pin=cell.map((v,k)=>v+.5-(k?r.y:r.x));
 let cache=r.ents.find(e=>e.type=='secret');
 if(cache){let pos=i<28&&!cityPlan[r.id]?[(cache.x+(cache.w||1)/2)/30,(cache.y+(cache.h||1)/2)/17]:[u.at(-1)[0]-r.x+.68,u.at(-1)[1]-r.y+.62];r.cache={at:pos,archive:[cache.x,cache.y],draft:i>=28||!!cityPlan[r.id]}}
}
if(errors.length)throw Error(JSON.stringify(errors));
for(let f of B.field)for(let j=1;j<f.trail.length;j++)if(!E.some(e=>e.a===f.trail[j-1]&&e.b===f.trail[j]&&!e.blocked&&!e.archiveOnly))throw Error('broken trail '+f.room);
B.meta.changes=counts;
return B}
function validate(B){
 const {rooms:R,edges:E,actions:acts}=B,by=Object.fromEntries(R.map(r=>[r.id,r])), A=Object.fromEntries(acts.map(a=>[a.key,a])), start='c_roof',goal='ending:duty';
 const ok=(k,s)=>k.every(v=>s.has(v)), edge=(e,s)=>!e.archiveOnly&&!e.blocked&&!e.cost&&(ok(e.need,s)||e.orProject?.some(k=>s.has(k)))&&ok(e.additionalProject||[],s), act=(a,s)=>ok(a.need,s)&&ok(a.additionalProject||[],s);
 function run(skip='',plain=false,proof=false,excluded=new Set()){
 let S=new Set,allowed=r=>!plain||(!r.secret&&!r.trial&&!['tugai','asht','under'].includes(r.zone)),ret={},seen,stages=[];
 let pool=E.filter(e=>!excluded.has(e.id)&&(!plain||!e.hidden&&allowed(by[e.a])&&allowed(by[e.b])));
 for(;;){
 let out={},rev={};for(let e of pool)if(edge(e,S)){(out[e.a]??=[]).push(e.b);(rev[e.b]??=[]).push(e.a)}
 seen=new Set([start]);for(let v of seen)for(let n of out[v]||[])seen.add(n);
 if(proof){
 let prev={[start]:null},q=[start];for(let v of q)for(let n of rev[v]||[])if(!(n in prev)){q.push(n);prev[n]=v}
 for(let v of seen){if(!(v in prev))throw Error('trap '+v+' '+stages.length);if(!ret[v]){let p=[];for(let u=v;u;u=prev[u])p.push(u);ret[v]=p}}
 }
 let add=acts.filter(a=>a.key!=skip&&seen.has(a.room)&&!S.has(a.key)&&act(a,S)&&(!plain||!a.project&&!/^(q|sim|design):/.test(a.key))).map(a=>a.key);if(!add.length)break;
 stages.push(add);for(let k of add)S.add(k)
 }
 return {S,seen,stages,ret}
 }
 let v=B.validation,full=run('',false,true),plain=run('',true,true);
 v.rim=[];
 const roomsById=id=>by['c_'+id];
 const roof=E.filter(e=>e.a==='c_roof'&&edge(e,new Set()));
 if(roof.length!==1||roof[0].b!=='c_market')throw Error('not a new city start');
 const preSerpent=run('boss:serpent');
 if(!preSerpent.seen.has('c_boss')||preSerpent.seen.has(roomsById('lantern_stair').id)||preSerpent.seen.has(roomsById('antenna').id))throw Error('city progression bypass');
 const lower=E.filter(e=>e.source==='project'&&[e.a,e.b].includes('c_rating_scan')&&[e.a,e.b].includes('c_address_storehouse'));
 const cityWheel='c_rating_wheel',cityHatch='c_service_bridge_hatch';
 if(lower.length!==2||lower.some(e=>edge(e,new Set([cityWheel]))||edge(e,new Set([cityHatch]))||!edge(e,new Set([cityWheel,cityHatch]))))throw Error('city shortcut gate');
 const withoutShortcut=run('',false,false,new Set(lower.map(e=>e.id)));
 if(![cityWheel,cityHatch].every(k=>withoutShortcut.S.has(k))||run('q:rafik_rating').seen.has('c_rating_scan'))throw Error('city shortcut bypass or cycle');
 for(const route of B.ends){
  const [start,road,end]=route.trail, cache=route.cache, pair=(a,b)=>E.find(e=>e.a===a&&e.b===b);
  if(!full.S.has(route.collect)||!full.S.has(route.stash)||plain.seen.has(road)||plain.seen.has(end)||plain.seen.has(cache))throw Error('rim reach '+route.id);
  if([pair(end,road),pair(cache,road),pair(road,start)].some(e=>!e||e.need.length||e.additionalProject?.length))throw Error('rim return '+route.id);
  if(!pair(road,cache)?.hidden||!by[cache].secret||run(route.prepare).seen.has(end))throw Error('rim gate '+route.id);
  const skip=run(route.stash);
  if(!skip.S.has(route.collect)||!skip.S.has(goal))throw Error('rim cache became mandatory '+route.id);
  if(pair(road,end).need.join()!==route.prepare||E.some(e=>e.need.includes(route.collect)||e.need.includes(route.stash)))throw Error('rim reward is a route key '+route.id);
  v.rim.push({id:route.id,entry:pair(start,road).id,outbound:pair(road,end).id,cache:pair(road,cache).id,return:[pair(end,road).id,pair(road,start).id]})
 }
 const withoutLoops=run('',false,true,new Set(B.worldLoops.flatMap(o=>o.edges)));
 if(!withoutLoops.S.has(goal)||withoutLoops.seen.size!==R.length)throw Error('optional loop made mandatory');
 for(const loop of B.worldLoops)for(const id of loop.edges){
  const gate=E.find(e=>e.id===id);
  if(!gate||by[gate.a].zone===by[gate.b].zone||!edge(gate,withoutLoops.S))throw Error('world loop '+id);
  if(loop.need.some(k=>edge(gate,new Set(loop.need.filter(w=>w!==k)))))throw Error('premature loop '+id);
 }
 if(!plain.S.has(goal)||!full.S.has(goal)||full.seen.size!=R.length)throw Error('reach '+JSON.stringify([plain.S.has(goal),full.S.has(goal),R.filter(r=>!full.seen.has(r.id)).map(r=>r.id)]))
 v.stages=full.stages;v.returnAtFirstReach=full.ret;
 for(let k of Object.keys(v.noFinalIfMissing)){
 let q=run(k);if(q.S.has(goal)||q.seen.has(v.closedBefore[k]))throw Error('bypass '+k);v.noFinalIfMissing[k]=q.seen.size
 }
 let ids=R.map(r=>r.id),pairs=[...new Set(E.filter(e=>!e.archiveOnly&&!e.blocked&&!e.cost).map(e=>[e.a,e.b].sort().join('|')))].map(s=>s.split('|'));
 let bridges=pairs.filter(pair=>{let q=new Set([pair[0]]),adj={};for(let p of pairs)if(pair!==p){let [a,b]=p;(adj[a]??=[]).push(b);(adj[b]??=[]).push(a)}for(let x of q)for(let y of adj[x]||[])q.add(y);return !q.has(pair[1])});
 v.project={pairs:pairs.length,rank:pairs.length-ids.length+1,bridges};
 let route=[],s=new Set;
 const add=(room,chapter,keys=[])=>{
 let p=route.at(-1)?.room;
 if(p===room&&!keys.length)return;
 let via=p&&E.find(e=>e.a===p&&e.b===room&&edge(e,s));
 if(p&&!via&&p.startsWith('c_')&&room.startsWith('c_')){
  const q=[[p]],seen=new Set([p]);
  for(const path of q){
   const last=path.at(-1);
   if(last===room){path.slice(1,-1).forEach(x=>add(x,chapter));return add(room,chapter,keys)}
   for(const e of E)if(e.a===last&&e.b.startsWith('c_')&&!seen.has(e.b)&&edge(e,s)){seen.add(e.b);q.push([...path,e.b])}
  }
 }
 if(p&&!via)throw Error('stuck '+p+' '+room);
 for(let k of keys){if(!A[k]||A[k].room!==room||!act(A[k],s))throw Error('event '+k);s.add(k)}
 route.push({room,chapter,via:via?.id||null,add:keys})
 };
 for(let [i,w] of B.walk.entries()){
 if([1,2,12,13,16,17,19,25,26,27].includes(i))continue;
 let n=j=>add(ids[j],w.chapter);
 if(i===35){n(33);n(34);continue}
 if(i===37){n(31);n(118);n(31);n(35)}
 if(i===67||i===87)continue;
 if(i===86){n(95);continue}
 if(i===140){n(129);n(135);n(197);continue}
 if(i>140&&i<145)continue;
 if(i===162)continue
 if(i===164){add(ids[140],w.chapter,['hall:open']);continue}
 add(w.room,w.chapter,w.add)
 }
 if(!s.has(goal))throw Error('goal')
 B.walk=route;
 for(let [j,t] of B.journeys.entries()){let seq=route.filter(w=>w.chapter==j+1).map(w=>w.room);if(j)seq.unshift(B.journeys[j-1].rooms.at(-1));t.rooms=seq}
 v.report={reached:full.seen.size,nonSecretFinal:plain.S.has(goal),choices:plain.seen.size,steps:route.length,backchecks:Object.keys(v.closedBefore).length,blocked:Object.keys(v.noFinalIfMissing).length};
 return B
}
const result=validate(shapeWorld(b,read('expedition.layout'),secrets,cuts,field))
const json=JSON.stringify(result)
fs.writeFileSync(new URL('WORLD_4_EXPEDITION.json',home),json)
if(fs.existsSync(new URL('expedition.html',import.meta.url)))fs.writeFileSync(new URL('WORLD_4_EXPEDITION.html',home),read('expedition.html').replace('/*ATLAS*/',()=>json.replaceAll('<','\\u003c')))
console.log(result.meta.changes,result.validation.report)
