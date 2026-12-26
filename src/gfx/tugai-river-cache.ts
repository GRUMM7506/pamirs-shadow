/** Original pixel-scale carved-bark keepsake, reed ties and the worn root shelf. */
export function riverCacheBirdIcon(c:CanvasRenderingContext2D,x:number,y:number){
 c.fillStyle='#442e23';c.fillRect(x-9,y-1,18,4);c.fillRect(x-6,y-5,11,4);c.fillRect(x+3,y-9,6,6);c.fillRect(x-10,y-5,5,3);
 c.fillStyle='#b89058';c.fillRect(x-7,y-3,13,3);c.fillRect(x-4,y-6,9,5);c.fillRect(x+4,y-9,4,5);c.fillRect(x-10,y-5,4,2);
 c.fillStyle='#e5c68e';c.fillRect(x-3,y-5,5,1);c.fillRect(x-5,y-4,2,1);c.fillRect(x+4,y-8,3,1);
 c.fillStyle='#614b32';c.fillRect(x-3,y-2,6,1);c.fillRect(x+6,y-7,1,1);c.fillRect(x+8,y-6,3,1);
 c.fillStyle='#301f18';c.fillRect(x-4,y+3,1,2);c.fillRect(x+2,y+3,1,2);
}
export function riverCacheClaimFrame(c:CanvasRenderingContext2D,x:number,f:number,visible:boolean,paid:boolean){
 c.fillStyle='#301e17';c.fillRect(x-22,f-14,44,5);c.fillRect(x-17,f-9,4,9);c.fillRect(x+13,f-9,4,9);
 c.fillStyle='#795838';c.fillRect(x-20,f-16,40,3);c.fillRect(x-16,f-12,32,2);c.fillStyle='#ae8a53';c.fillRect(x-20,f-16,40,1);
 c.fillStyle='#523827';c.fillRect(x-8,f-13,16,1);c.fillRect(x-15,f-6,3,1);c.fillRect(x+13,f-3,3,1);
 if(visible&&!paid)riverCacheBirdIcon(c,x,f-20);
}
export function riverCacheRootMark(c:CanvasRenderingContext2D,x:number,f:number,t:number){
 // Small tied reeds, not a signpost or a glowing door.
 c.strokeStyle='#534b2c';c.lineWidth=1;c.beginPath();c.moveTo(x-7,f-1);c.quadraticCurveTo(x-9,f-14,x-4+Math.sin(t*.035),f-21);c.moveTo(x-5,f-1);c.quadraticCurveTo(x+1,f-11,x+Math.sin(t*.04),f-18);c.stroke();
 c.fillStyle='#b19761';c.fillRect(x-7,f-9,5,2);c.fillStyle='#795e3c';c.fillRect(x-6,f-7,1,4);
}

/** Closed face matches the muddy-root material and hides the passage. */
export function riverCacheRootGate(c:CanvasRenderingContext2D,x:number,y:number){
 c.fillStyle='#322b22';c.fillRect(x,y,16,80);
 for(let j=0;j<5;j++){const f=y+j*16;c.fillStyle='#62523a';c.fillRect(x+1,f,13,3);c.fillRect(x+3,f+3,11,3);c.fillStyle='#483c2c';c.fillRect(x+1,f+7,14,4);c.fillStyle='#756147';c.fillRect(x+2+(j%3),f+12,10,2);c.fillStyle='#423729';c.fillRect(x+9,f+3,2,6);}
 c.fillStyle='#43382b';c.fillRect(x,y,2,80);c.fillRect(x+14,y,2,80);
}
export function riverCacheLeafCurrent(c:CanvasRenderingContext2D,x:number,y:number,t:number){
 for(let i=0;i<7;i++){const px=Math.round(x+((112+((i*37-t*.35)%112))%112)),py=y+8+(i*13)%32;
 c.fillStyle=i%2?'#79805b':'#a69a64';c.fillRect(px,py,3,1);c.fillRect(px+1,py-1,2,1);c.fillStyle='#52776c';c.fillRect(px+4,py+1,4,1);}
}
