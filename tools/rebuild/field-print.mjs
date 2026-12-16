import fs from 'node:fs'
const font="A 0e11111f111111\nB 1e11111e11111e\nC 0f10101010100f\nD 1e11111111111e\nE 1f10101e10101f\nF 1f10101e101010\nG 0f10101711110f\nH 1111111f111111\nI 0e04040404040e\nJ 0702020212120c\nK 11121418141211\nL 1010101010101f\nM 111b1515111111\nN 11191515151311\nO 0e11111111110e\nP 1e11111e101010\nQ 0e11111115120d\nR 1e11111e141211\nS 0f10100e01011e\nT 1f040404040404\nU 1111111111110e\nV 11111111110a04\nW 1111111515150a\nX 11110a040a1111\nY 11110a04040404\nZ 1f01020408101f\n0 0e11131519110e\n1 040c040404040e\n2 0e11010204081f\n3 1e01010601011e\n4 02060a121f0202\n5 1f10101e01011e\n6 0e10101e11110e\n7 1f010204081010\n8 0e11110e11110e\n9 0e11110f01011e\n- 0000001f000000\n_ 0000000000001f\n/ 01010204081010\n+ 0004041f040400\n. 00000000000606\n· 00000004000000\nБ 1f10101e11111e\nГ 1f101010101010\nД 0e0a0a0a0a1f11\nЖ 1515150e151515\nЗ 1e01010e01011e\nИ 11111315151911\nЙ 0a041113151911\nЛ 07090909090911\nП 1f111111111111\nУ 1111110f01010e\nФ 041f1515151f04\nЦ 12121212121f01\nЧ 1111110f010101\nШ 1515151515151f\nЩ 15151515151f01\nЪ 1818180e09090e\nЫ 1111111d15151d\nЬ 1010101e11111e\nЭ 1e01010f01011e\nЮ 1215151d151512\nЯ 0f11110f050911\nҚ 12141814121001\nҲ 11110a040a1113\nҒ 1f101e10101010\nҶ 1111110f010102\nӮ 1f0011110f010e\nӢ 1f001115191111\n« 00050a140a0500\n» 00140a050a1400"
function png(w,h,pal,px){
 let raw=new Uint8Array((w+1)*h);
 for(let j=0;j<h;j++)raw.set(px.subarray(j*w,(j+1)*w),j*(w+1)+1);
 const big=n=>[n>>>24,(n>>16)&255,(n>>8)&255,n&255];
 const out=[137,80,78,71,13,10,26,10];
 function chunk(t,buf){let a=~0;out.push(...big(buf.length));for(const arr of [[...t].map(c=>c.charCodeAt(0)),buf])for(let p of arr){out.push(p);a^=p;for(let j=0;j<8;j++)a=(a>>>1)^((a&1)?0xedb88320:0)}
 out.push(...big(~a))}
 chunk('IHDR',[...big(w),...big(h),8,3,0,0,0]);chunk('PLTE',pal.flatMap(s=>s.slice(1).match(/../g).map(c=>parseInt(c,16))));
 let z=[120,1],buf=0,n=0;function bit(b,nbit){buf|=b<<n;n+=nbit;while(n>=8){z.push(buf&255);buf>>>=8;n-=8}}
 function fixed(v){let [c,b]=v<144?[v+48,8]:v<256?[v+256,9]:v<280?[v-256,7]:[v-88,8];for(let i=b-1;i>=0;i--)bit(c>>i&1,1)}
 bit(3,3);let u=1,v=0;for(let a of raw){u=(u+a)%65521;v=(v+u)%65521}
 let len=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
 for(let i=0;i<raw.length;){let j=i,dist=1;for(let d of [1,w+1,2*w+2,3*w+3,4*w+4,5*w+5,6*w+6]){if(i<d)continue;let k=i;while(k<raw.length&&k-i<258&&raw[k]==raw[k-d])k++;if(k>j){j=k;dist=d}if(j-i==258)break}
 if(j-i<4){fixed(raw[i++]);continue}let k=28;while(len[k]>j-i)k--;fixed(257+k);if(k>=8&&k<28)bit(j-i-len[k],(k>>2)-1);let dc=0,base=1,db=0;while(dist>=base+(1<<db)){base+=1<<db;dc++;db=Math.max(0,(dc>>1)-1)}for(let m=4;m>=0;m--)bit(dc>>m&1,1);bit(dist-base,db);i=j}
 fixed(256);if(n)bit(0,8-n);
 z.push(...big(v*65536+u));chunk('IDAT',z);chunk('IEND',[]);
 return Buffer.from(out)
}
function paint(D,font,png,zone=''){
const styles={city:['#166258','#6cd9bf','ДУШАНБЕ',5,8.8],varzob:['#455e42','#b9d98a','ВАРЗОБ',3,-12],pamir:['#344e63','#b6d7e6','ПАМИР',20,-12],lake:['#224d77','#76c0fa','ИСКАНДЕРКУЛЬ',-13,-12],ruins:['#704c34','#e9b276','ПАНДЖАКЕНТ',-24,4],asht:['#6a5a32','#e5ce86','АШТ',-24,-18],tugai:['#265445','#72cfab','ТИГРОВАЯ БАЛКА',15,11],under:['#694060','#e28fbb','ИЗНАНКА',-6,24],caves:['#4b3f70','#c0a1f3','ФАНСКИЕ ПЕЩЕРЫ',-23,22],hisor:['#713d35','#ff9c7a','ХИСОР',-9,6]};
 const rooms=D.rooms.filter(r=>!zone||r.zone==zone).sort((a,b)=>a.y-b.y||a.x-b.x),R=Object.fromEntries(D.rooms.map(r=>[r.id,r])),num=i=>String(i+1).padStart(2,'0');
 let l=Math.min(...rooms.map(r=>r.x)),t=Math.min(...rooms.map(r=>r.y)),bw=Math.max(...rooms.map(r=>r.x+r.w))-l,bh=Math.max(...rooms.map(r=>r.y+r.h))-t;
 const w=zone?Math.min(105,Math.floor(1510/bw)):Math.min(22,Math.floor(1668/bw)),h=zone?Math.round(w*.82):19,X=x=>zone?800+(x-l-bw/2)*w:880+(x-l-bw/2)*w,Y=y=>zone?152+(y-t)*h:653+y*19;
 let cross=D.edges.filter(e=>zone&&R[e.a].zone==zone&&R[e.b].zone!=zone&&!e.blocked&&!e.oneWay);
 let y0=Y(t+bh)+76,ny=Math.ceil(rooms.length/2),listY=y0+ny*72+44;
 const W=zone?1600:1760,H=zone?listY+90+cross.length*37:1730,pal=[],px=new Uint8Array(W*H),col=c=>{let i=pal.indexOf(c);if(i===-1)i=pal.push(c)-1;return i};
 function box(a,b,w,h,c){let v=col(c),x=Math.max(0,Math.round(a)),x2=Math.min(W,Math.round(a+w));if(x2<=x)return;for(let j=Math.max(0,Math.round(b));j<Math.min(H,Math.round(b+h));j++)px.fill(v,j*W+x,j*W+x2)}
 function draw(x,y,u,v,c,t=1){let n=Math.max(Math.abs(u-x),Math.abs(v-y),1);for(let i=0;i<=n;i++)box(x+(u-x)*i/n-(t>>1),y+(v-y)*i/n-(t>>1),t,t,c)}
 function circle(x,y,d,c){for(let j=-d;j<=d;j++){let a=Math.floor(Math.sqrt(d*d-j*j));box(x-a,y+j,2*a+1,1,c)}}
 let F=Object.fromEntries(font.split('\n').map(l=>l.split(' ')));[...'АВЕКМНОРСТХЁ'].forEach((k,i)=>F[k]=F['ABEKMHOPCTXE'[i]]);
 function label(x,y,s,z,c,mid=false){s=s.toUpperCase();if(mid)x-=z*s.length*3;for(let ch of s){let ar=F[ch]?.match(/../g)||[];ar.forEach((e,j)=>{for(let i=0;i<5;i++)if(parseInt(e,16)&(16>>i))box(x+i*z,y+j*z,z,z,c)});x+=6*z}}
 const gold='#f5cc83',paper='#f5f2df',mute='#8babb4',vio='#efafff',ink='#091822',rule='#26434c',dark='#08141c';
 box(0,0,W,H,ink);
 if(!zone)for(let j=0;j<60;j++)for(let i=0;i<1740;i+=7){
 let y=130+j*20+19*Math.cos(i/51+j/14)+11*Math.sin(i/42-j/9)+27*Math.cos(i/183+j/18);
 if(y>=126&&y<1334)box(i,y,6,1,j%6?'#102631':'#19343f')
 }
 box(43,103,W-86,2,rule);if(!zone)box(43,1336,W-86,2,rule);
 label(50,24,'ТЕНЬ ПАМИРА    /    4.0',2,gold);label(48,51,zone?styles[zone][2]:'ВСЯ ЭКСПЕДИЦИЯ',5,paper);
 label(760,29,zone?'КОМНАТЫ  '+rooms.length+'    /    ВЫХОДЫ  '+cross.length:'ЭКСПЕДИЦИЯ     '+rooms.length+' КОМНАТ   /   10 РЕГИОНОВ',2,mute);
 label(760,62,zone?'ФИОЛЕТОВЫЙ   ТАЙНЫ':'01-'+D.finds.length+'   ТАЙНИКИ',2,vio);label(1030,62,'+ САМОВАР',2,'#87ebd8');label(1180,62,'X АРЕНА',2,'#ffa396');label(1310,62,zone==='city'?'O ТАЙНИК':'O АМУЛЕТ',2,vio);label(1460,62,'/ ДАР',2,gold)
 function tiles(r,doit){r.shape.forEach((s,j)=>[...s].forEach((v,i)=>{if(v=='1')doit(X(r.x+i),Y(r.y+j),(a,b)=>r.shape[j+b]?.[i+a]=='1')}))}
 for(let r of rooms){let [c,b]=styles[r.zone];if(r.fieldSecret||r.id=='l_aqueduct'){b=vio;c='#54376b'}
 let g=zone?3:2,p=zone?2:1;
 tiles(r,(x,y,has)=>{let l=+!has(-1,0)*g,u=+!has(0,-1)*g,a=+!has(1,0)*g,d=+!has(0,1)*g;
 box(x+l,y+u,w-l-a,h-u-d,c);
 if(l)box(x+l,y+u,p,h-u-d,b);if(a)box(x+w-p-a,y+u,p,h-u-d,b);if(u)box(x+l,y+u,w-l-a,p,b);if(d)box(x+l,y+h-p-d,w-l-a,p,b)
 if(!zone&&r.status=='new')for(let j=6;j<=14;j+=4)box(x+j,y+16-j*.65,2,1,b)
 })}
 for(let e of D.edges){if(e.archiveOnly||e.blocked||e.oneWay||zone&&R[e.a].zone!=zone||e.id>e.reverse&&(!zone||R[e.b].zone==zone))continue;let r=R[e.a],x=X(r.x+e.at[0]),y=Y(r.y+e.at[1]),hor='lr'.includes(e.side),c=e.hidden?vio:r.zone!=R[e.b].zone?gold:'#8eafb7',u=zone?2:1;
 box(x-(hor?4:2)*u,y-(hor?2:4)*u,(hor?9:5)*u,(hor?5:9)*u,dark);box(x-(hor?4:1)*u,y-(hor?1:4)*u,(hor?9:3)*u,(hor?3:9)*u,c);if(zone&&e.need.length)circle(x,y,2,'#e59558')}
 for(let [i,r] of rooms.entries()){let x=X(r.x+r.pin[0]),y=Y(r.y+r.pin[1]);
 if(r.cache){let [a,b]=r.cache.at;a=X(r.x+a);b=Y(r.y+b);circle(a,b,zone?7:4,dark);circle(a,b,zone?6:3,vio);circle(a,b,zone?3:1,dark)}
 let sh=r.ents.some(e=>e.type=='shrine'),tok=sh?'/':(r.boss||r.plannedBoss)?'X':r.save||r.plannedSave?'+':r.plannedAmulet?'O':r.cache?(zone==='city'?'O':'·'):'',tc=sh?gold:(r.boss||r.plannedBoss)?'#ffa396':r.save||r.plannedSave?'#87ebd8':vio;
 if(zone){box(x-14,y-10,28,20,dark);label(x+1,y-7,num(i),2,r.secret?vio:paper,true);
 let m=43+760*Math.floor(i/ny),n=y0+72*(i%ny);
 label(m,n,num(i),3,styles[zone][1]);label(m+54,n,tok,3,tc);label(m+91,n,r.name,3,r.secret?vio:paper);label(m+91,n+32,r.id,2,mute);
 }else if(tok&&tok!='·'){circle(x,y,9,dark);label(x+1,y-7,tok,2,tc,true)}
 }
 if(zone){
 box(43,y0-34,W-86,2,rule);label(43,listY-11,'ПЕРЕХОДЫ   /   ЗОЛОТОЙ ЦВЕТ   ·   ТАЙНЫЙ ХОД   /   ФИОЛЕТОВЫЙ',2,gold);
 for(let [i,e] of cross.entries())label(43,listY+35+37*i,num(rooms.indexOf(R[e.a]))+'   '+({l:'ЗАПАД',r:'ВОСТОК',u:'ВЕРХ',d:'НИЗ'}[e.side])+'   /   '+R[e.b].name+'   ·   '+e.b,3,e.hidden?vio:paper);
 return png(W,H,pal,px)}
 let seen=[];
 for(let [k,[,b,t,a,d]] of Object.entries(styles)){
 let x=X(a),y=Y(d),w=t.length*12+26;
 box(x-w/2-1,y-16,w+2,32,b);box(x-w/2,y-15,w,30,dark);label(x+1,y-7,t,2,b,true);seen.push([x-w/2-2,y-17,w+4,34])
 }
 for(let f of D.finds){
 let r=R[f.key],a=X(r.x+r.pin[0]),b=Y(r.y+r.pin[1]);
 let [dx,dy]=[[0,-33],[0,-31],[-23,14],[-18,16],[38,0],[-22,5],[27,0],[-30,12],[36,16],[29,0],[18,-20],[-25,6]][f.i-1]||[-24,18]
 let x=a+dx,y=b+dy;while(seen.some(([i,j,w,h])=>x+19>i&&x-19<i+w&&y+13>j&&y-13<j+h))y+=30;
 draw(a,b,x,y,dark,4);draw(a,b,x,y,vio,2);circle(a,b,4,vio);
 box(x-17,y-11,34,22,vio);label(x+1,y-7,num(f.i-1),2,dark,true);seen.push([x-18,y-12,36,24])
 }
 for(let f of D.finds){let j=f.i-1,x=50+Math.floor(j/6)*425,y=1360+j%6*40;
 label(x,y,num(j),2,vio);label(x+49,y,R[f.key].name,2,paper)}
 for(let [i,o] of D.worldLoops.entries()){
  let e=D.edges.find(e=>e.id===o.edges[0]),r=R[e.a],a=X(r.x+e.at[0]),b=Y(r.y+e.at[1]),x=a+20*(i%2?1:-1),y=b+19;
  while(seen.some(([u,v,w,h])=>x+15>u&&x-15<u+w&&y+13>v&&y-13<v+h))y+=26;
  draw(a,b,x,y,dark,4);draw(a,b,x,y,gold,2);circle(a,b,4,gold);
  circle(x,y,13,dark);circle(x,y,11,gold);label(x+1,y-7,i+1+'',2,dark,true);seen.push([x-14,y-14,28,28]);
  label(50+425*i,1645,(i+1)+'   '+o.title,2,gold);
 }
 label(50,1615,'НОВЫЕ СВЯЗИ   /   ЗОЛОТЫЕ МЕТКИ',2,gold);
 label(50,1692,'ЦЕНА СВЕТА   /   ИГРОВОЙ РАЗРЕЗ   /   УСЛОВНЫЕ ВЫСОТЫ',2,mute);label(1220,1692,'PAMIR   /   FIELD ATLAS     04',2,gold)
 return png(W,H,pal,px)
}
const base=new URL('../../docs/',import.meta.url)
const D=JSON.parse(fs.readFileSync(new URL('WORLD_4_EXPEDITION.json',base),'utf8'))
fs.mkdirSync(new URL('expedition/',base),{recursive:true})
fs.writeFileSync(new URL('WORLD_4_EXPEDITION.png',base),paint(D,font,png))
for(let z of Object.keys(D.zones))fs.writeFileSync(new URL('expedition/'+z+'.png',base),paint(D,font,png,z))
