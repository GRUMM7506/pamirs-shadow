(z)=>{
 // Reuse the very same canvas renderer with a larger paper area.
 zone=z;poster=true;mode=z?'region':'world';selected='';access=false;safe=false;step=-1;routeView=false;project=true;
 let rr=scopeRooms.filter(r=>!z||r.zone==z).sort((a,b)=>a.no-b.no);
 let [a,b,c,d]=bounds(rr);let width=z?1650:2650;
 let height=z?Math.round(clamp(width*(d-b)/(c-a)*.82,890,1630)):1800;
 const cross=D.edges.filter(e=>e.a&&R[e.a].zone==z&&R[e.b].zone!=z&&!e.blocked);
 let lines=Math.ceil(rr.length/2),listH=z?lines*78+190+Math.ceil(cross.length/2)*48:0;
 let page=document.createElement('canvas');page.width=width;page.height=height+372+listH;
 let h=page.getContext('2d'),gold='#eec984',ink='#eef2eb',mut='#a0b8c1',col=colors[z]||gold;
 h.fillStyle='#0d1c24';h.fillRect(0,0,width,page.height);
 function text(t,x,y,v,color=ink,font='Arial',bold='',align='left',limit=5000){
  h.textAlign=align;h.textBaseline='middle';h.fillStyle=color;h.font=bold+' '+v+'px '+font;h.fillText(t,x,y,limit)
 }
 function rule(y){h.fillStyle='#37515c';h.fillRect(45,y,width-90,1)}
 text('Т Е Н Ь   П А М И Р А     /     4.0     +     Ц Е Н А   С В Е Т А',54,44,21,gold);
 text(z?D.zones[z]:'Карта мира',50,112,64,col,'Georgia','bold');
 text(z?('ЛИСТ   '+String(Object.keys(names).indexOf(z)+1).padStart(2,'0')+'   /   10'):'ПРОЕКТ   /   10 РЕГИОНОВ',width-49,45,21,mut,'Arial','bold','right');
 text('Комнат  '+rr.length+'    ·    Новых  '+rr.filter(r=>r.status=='new').length+'    ·    Самоваров  '+rr.filter(save).length,width-52,112,29,ink,'Arial','','right');
 W=C.width=width;H=C.height=height;cache=null;fit(rr);
 h.drawImage(C,0,171);let y=height+210;
 text('Сплошная грань — сохранить     /     Золотой угол — переработать     /     Пунктир — новая     /     Штриховка — геометрия не проверена',50,y,24,ink,'Arial','','left',width-100);
 text('✧  Дар      ♛  Арена      ♦  Самовар      ⚑  Поручение      ◈  Секрет      ◎  Вид      ●  Житель      |     Просвет — дверь, золотая точка — новая граница регионов',50,y+43,23,mut,'Arial','','left',width-100);
 if(z){
  y+=100;rule(y);y+=39;text('КОМНАТЫ    /    НОМЕР НА ЛИСТЕ  ·  ИГРОВОЙ ИЛИ ПРОЕКТНЫЙ ID',50,y,21,gold,'Arial','bold');
  y+=54;
  rr.forEach((r,j)=>{
   let x=50+Math.floor(j/lines)*(width/2-5),v=y+(j%lines)*78;
   text(r.no,x,v,30,col,'Arial','bold');
   text(r.name,x+66,v,31,ink,'Arial','', 'left',560);
   text(r.id+'   ·   '+status(r),x+66,v+32,21,mut,'monospace','','left',615);
   tags(r).slice(0,4).forEach((t,j)=>text(layers[t][0],x+638+j*32,v,25,layers[t][2]))
  });
  y+=lines*78+11;rule(y);y+=36;text('МЕЖДУ РЕГИОНАМИ    /    ЗВЁЗДОЧКА У НОВОЙ СВЯЗИ',50,y,21,gold,'Arial','bold');y+=50;
  cross.forEach((e,j)=>text((e.source==='project'?'✧ ':'')+R[e.a].no+'  '+dir[e.side]+'  '+R[e.b].name+'   ·   '+names[R[e.b].zone],50+(j%2)*(width/2-5),y+48*Math.floor(j/2),26,colors[R[e.b].zone],'Arial','','left',740))
 }else{
  text('Золотое кольцо — узел. Подъём на листе означает подъём в игре. Схема не воспроизводит географию Таджикистана.',50,y+95,28,gold)
 }
 text('ATLAS   /   0aab690     +     DESIGN',width-48,page.height-36,19,mut,'monospace','','right');
 return page.toDataURL('image/png').split(',')[1]
}
