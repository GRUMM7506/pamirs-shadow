// Offline logic smoke test for our generated file only. Stubs do not verify browser rendering.
import fs from 'node:fs'
const html=fs.readFileSync(new URL('../../docs/WORLD_4_EXPEDITION.html',import.meta.url),'utf8')
function checkRuntime(html,w,hh,atob){
const ids={},nil=()=>{},nu=()=>new Proxy({measureText:t=>({width:String(t).length*7}),addColorStop:nil,createRadialGradient:nu,createLinearGradient:nu},{get:(o,k)=>o[k]??nil}),context=nu(),node=()=>({style:{},value:'',classList:{toggle:nil,add:nil,remove:nil},getContext:()=>context,getBoundingClientRect:()=>({width:w,height:hh,left:0,top:0}),addEventListener:nil,blur:nil,click:nil,setPointerCapture:nil,focus:nil,querySelector:nil,toDataURL:()=>''}),doc={body:node(),getElementById:id=>ids[id]??=node(),addEventListener:nil,createElement:node},win={devicePixelRatio:1};
let src=html.split('<script>')[1].split('</script>')[0]+'\n'+`
const verify=(v,msg)=>{if(!v)throw Error(msg)};
const result={k:K,labels:worldLabels.length};
verify(scopeRooms.length===292,'init');setAll(true);verify(available.size===292,'reach '+available.size);
for(let k of ['journal','traces','old','paths','frontiers']){
 let count={journal:12,traces:D.finds.length,old:6,paths:D.cuts.length,frontiers:D.ends.length}[k];
 for(let i=0;i<count;i++){openBook(k,i);focusArea(tri(fields[book][pg]));if(k==='journal'){stampIt();switchEn();switchEn()}
 verify(pins.length>0&&$('body').innerHTML.length>100,'book fail');}
}
openBook('free');let taps=0;for(let [i,s] of D.walk.entries()){
 if(s.via){camp('go',s.via);taps++}
 if(trip.at!==s.room)throw Error('mismatch '+i);
 for(let k of s.add){camp('get',k);taps++;if(!trip.keys.has(k))throw Error('missing '+k)}
 if(i%20==0)switchEn()
}
verify(trip.keys.has('ending:duty'),'incomplete');camp('wide');region('');
for(let zone of Object.keys(names))region(zone);
for(let v of scopeRooms){go(v.id);verify(hit(...center(v).map((v,k)=>k?sy(v):sx(v)))?.id===v.id,'hit '+v.id);verify($('body').innerHTML.includes(v.id),'missing '+v.id)}
for(let j=0;j<5;j++)journey(j);
for(let i=0;i<D.walk.length;i++){walk(i);verify(selected===D.walk[i].room,'walk '+i)}
result.end=selected;
setMode(false);verify(scopeRooms.length==169&&available.size==169,'base '+available.size);for(let v of scopeRooms){go(v.id);verify(v.x===v.previous.x&&v.shape.join()==v.previous.shape.join(),'wrong base')}
setMode(true);region('');setAll(false);result.start=available.size;
for(let k of Object.keys(layers)){layer(k);layer(k)}
$('q').value='крыш';search();verify($('hits').innerHTML.includes('Крыши'),'search');
$('safe').onclick();verify(!scopeRooms.some(t=>t.secret)&&$('bar').hidden,'leak');$('safe').onclick();
for(let t of ['variants','bridges','guide','overview','index','landmarks','city','network'])showTab(t);
for(let e of D.edges)if(!e.blocked&&!e.archiveOnly)verify(Math.abs(R[e.a].x+e.at[0]-R[e.b].x-e.landing[0])<.001,'mode switch '+e.a);
$('print').onclick();return {...result,taps}
`;
return Function('atob','document','window','innerWidth','innerHeight','Path2D','ResizeObserver','requestAnimationFrame',src)(atob,doc,win,w+(w>800?325:0),hh+160,class{constructor(){return nu()}},class{observe(){}},f=>f())}
for(let [w,h] of [[393,590],[1150,760]])console.log(w,h,checkRuntime(html,w,h,atob))
