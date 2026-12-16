import fs from 'node:fs'
export const atlasZones=['city','varzob','lake','ruins','caves','pamir','hisor','tugai','asht','under'];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function paper(D,docs){
 const image=(file,alt)=>'<img alt="'+esc(alt)+'" src="data:image/png;base64,'+fs.readFileSync(new URL(file,docs)).toString('base64')+'">';
 const names=Object.fromEntries(D.rooms.map(r=>[r.id,r.name]));
 return '<section id="paper" aria-label="Атлас без JavaScript">'
 +'<div class="paper-frame"><div class="paper-eyebrow">ТЕНЬ ПАМИРА · 4.0 / ЦЕНА СВЕТА</div><h1>Вся карта экспедиции</h1>'
 +'<p>'+D.rooms.length+' комнат · '+atlasZones.length+' регионов · '+D.finds.length+' тайных мест · '+D.ends.length+' дальних маршрутов</p>'
 +'<p id="paper-help">Общий лист и карты всех регионов работают без JavaScript.</p>'
 +'<button id="paper-close" type="button" hidden>Вернуться к интерактивной карте</button>'
 +'<figure>'+image('WORLD_4_EXPEDITION.png','Общая карта всех регионов Тени Памира')+'<figcaption>Золотые швы соединяют регионы, фиолетовые отметки показывают тайники.</figcaption></figure>'
 +'<h2>Листы регионов</h2><div class="paper-sheets">'+atlasZones.map(z=>'<details><summary>'+esc(D.zones[z])+' · '+D.rooms.filter(r=>r.zone===z).length+' комнат</summary>'
 +image('expedition/'+z+'.png','Карта: '+D.zones[z])+'</details>').join('')+'</div>'
 +'<h2>Четыре новых обратных дороги</h2><ul>'+D.worldLoops.map(o=>'<li><b>'+esc(o.title)+'</b> · '+esc(names[o.from]+' ↔ '+names[o.to])+'. '+esc(o.why)+'</li>').join('')+'</ul>'
 +'<p>Атлас показывает проект. Прыжки, коллизии и призы ещё не перенесены в игровую сборку.</p></div></section>';
}
