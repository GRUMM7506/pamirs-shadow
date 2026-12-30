import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {line} from '../gfx/bossfx';
// Use the real native accepted claim verifier, not truthiness of a flag; adapt name if needed.
import {echoCacheHasAlbum} from '../story/expedition-echo-cache-route';
const WORDS={
 ru:{tab:'Альбом',title:'Вырезанный кадр',detail:'Кадр из Изнанки',caption:'Свет ушёл, а силуэт остался на плёнке.'},
 tg:{tab:'Албом',title:'Кадри бурида',detail:'Кадр аз Паси парда',caption:'Нур рафт, вале соя дар навор монд.'},
 en:{tab:'Album',title:'Cut frame',detail:'Frame from the Other Side',caption:'The light faded, but its silhouette stayed on film.'},
} as const;
export function echoCacheJournalEntry(s:Pick<SaveData,'flags'|'collected'|'visited'>,native:boolean,lang:Lang){
 return native&&echoCacheHasAlbum(s)?WORDS[lang]:null;
}
type C=CanvasRenderingContext2D;
function ink(c:C,k:string,x:number,y:number,w:number,h=1){if(w>0&&h>0){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function seg(c:C,k:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=k;line(c,x,y,u,v,w);}
/** Original, small album photograph. No route coordinates, reward count, or map marker. */
export function echoAlbumPhoto(c:C,x:number,y:number){
 c.save();
 // Worn album negative, film perforations and two silhouette exposures.
 ink(c,'#2f2934',x,y,78,49);ink(c,'#9c887c',x+2,y+2,74,45);ink(c,'#5c505d',x+4,y+4,70,41);
 for(let i=0;i<9;i++){ink(c,'#baa9a2',x+5+i*8,y+5,4,2);ink(c,'#baa9a2',x+5+i*8,y+42,4,2);}
 ink(c,'#b3a6a3',x+7,y+9,64,31);
 // Two incomplete matte registrations, one fixed, one offset: no map or physical door.
 for(const [u,k] of [[19,'#736b79'],[44,'#614e6c']] as const){
   seg(c,k,x+u,y+13,x+u+15,y+13,2);seg(c,k,x+u,y+14,x+u,y+33,2);
   seg(c,k,x+u+15,y+14,x+u+15,y+33,2);seg(c,k,x+u,y+34,x+u+15,y+34,2);
 }
 // Narrow stationary shadow in the second exposure, actual photographic motif.
 ink(c,'#40374d',x+50,y+18,3,15);ink(c,'#89758c',x+53,y+19,1,13);
 seg(c,'#e2cab7',x+37,y+29,x+50,y+18);seg(c,'#907d85',x+25,y+23,x+14,y+28);
 ink(c,'#d7bda3',x+66,y+37,4,1);c.restore();
}
