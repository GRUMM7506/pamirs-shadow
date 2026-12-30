import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {neonCacheHasPlate,neonCacheDiscovered} from '../story/expedition-neon-cache-route';
const WORDS={
 ru:{tab:'Находки',title:'Сменная пластина',detail:'Знакомая вывеска ведёт домой.'},
 tg:{tab:'Ёдгориҳо',title:'Лавҳаи ивазӣ',detail:'Лавҳаи шинос роҳ ба хонаро нишон медиҳад.'},
 en:{tab:'Finds',title:'Spare sign plate',detail:'A familiar sign leads home.'},
} as const;
export function neonCacheJournalEntry(s:SaveData,native:boolean,lang:Lang){
 return native&&neonCacheHasPlate(s)&&neonCacheDiscovered(s)?WORDS[lang]:null;
}
export function neonCachePlateIcon(c:CanvasRenderingContext2D,cx:number,cy:number){
 const d=(col:string,x:number,y:number,w:number,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(cx+x),Math.round(cy+y),w,h);};
 d('#1c142b',-10,-7,21,15);d('#94605d',-9,-6,19,13);d('#4c626e',-8,-5,17,11);
 d('#9db2ad',-6,-3,6,2);d('#aa627c',-6,0,9,1);d('#d6a477',3,-3,4,2);d('#a4a8a0',-6,4,12,1);
}
