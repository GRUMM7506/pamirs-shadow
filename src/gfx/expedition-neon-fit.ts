/** Local, paint-only fittings. Every ledge and solid remains authored by the room. */
import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import { drawText } from './font';

type Fit = 'alleyPlaque' | 'fruitSign' | 'windFascia';
type InkText = typeof drawText;
const span = (r: RoomDef, x: number, y: number, w: number) => r.rows[y]?.slice(x, x+w);

/** Keep this art tied to the exact sign + surrounding geometry; editor variants may differ. */
export function neonFit(r: RoomDef | undefined, x: number, y: number, w: number, word: string): Fit | undefined {
  if (!r || (r.id!=='c_market' && r.id!=='c_shrine') || !r.ents?.some(e=>e.type==='neon' && e.x===x && e.y===y && e.w===w && e.word===word)) return;
  if (r.id==='c_market' && r.w===2 && r.h===1) {
    if (x===2 && y===3 && w===6 && word==='ПЕРЕУЛОК' && [2,3,4].every(row=>span(r,2,row,6)==='##.###') &&
        [6,7].every(row=>span(r,2,row,3)==='...') && r.rows[6]?.[5]==='#' &&
        r.ents.some(e=>e.type==='gate' && e.x===1 && e.y===6 && e.flag==='ab:dash')) return 'alleyPlaque';
    if (x===24 && y===6 && w===4 && word==='МЕВА' && [5,6,7].every(row=>span(r,24,row,4)==='....')) return 'fruitSign';
  }
  if (r.id==='c_shrine' && r.w===1 && r.h===1 && x===8 && y===10 && w===4 && word==='БОД' &&
      span(r,3,10,9)==='======...' && span(r,8,9,4)==='....') return 'windFascia';
}

function fill(c: CanvasRenderingContext2D, x:number,y:number,w:number,h:number,ink:string):void {
  c.fillStyle=ink; c.fillRect(x,y,w,h);
}

/** Baked in the scenery behind the character. The market plaque is a flat wall sign, not a platform. */
export function drawNeonFittings(c: CanvasRenderingContext2D, r: RoomDef, label: InkText=drawText):void {
  const fits = (r.ents ?? []).filter(e=>e.type==='neon').map(e=>neonFit(r,e.x,e.y,Number(e.w),String(e.word)));
  if (fits.includes('alleyPlaque')) {
    const x=2*TILE, y=6*TILE+3, w=3*TILE;
    // A small, warm enamel plaque with a dull vertical frame and a fastening on its masonry side.
    // No bright horizontal lip, no light spill into the adjacent spice pocket.
    fill(c,x+1,y+2,w-1,12,'#241e31');
    fill(c,x+2,y+3,w-5,10,'#483741');
    fill(c,x+1,y+5,1,7,'#8c6a5d');
    fill(c,x+w-3,y+4,2,7,'#8c6a5d');
    fill(c,x+w-1,y+5,1,6,'#55404a');
    label(c,'ПЕРЕУЛОК',x+w/2-1,y+3,{align:'center',color:'#e4bd87',shadow:null});
  }
  if (fits.includes('fruitSign')) {
    const top=TILE, bottom=6*TILE;
    // Two steel hangers from the real ceiling, ending on the live landing's top corners.
    // They are background pixels and are never collision surfaces.
    for (const x of [24*TILE+5,28*TILE-6]) {
      fill(c,x-1,top,3,bottom-top,'#211927');
      fill(c,x,top+1,1,bottom-top-3,'#6b4b55');
      fill(c,x-3,top,7,4,'#46323f');
      fill(c,x-2,top+1,1,1,'#986a5d');
      fill(c,x-2,bottom-4,5,4,'#5e4552');
      fill(c,x,bottom-3,1,2,'#a56f64');
    }
  }
  if (r.id==='c_last_call' && r.w===2 && r.h===2 && r.rows[25]?.[40]==='=' && r.rows[25]?.[41]==='.' &&
      r.rows[22]?.[41]==='#' && r.rows[28]?.[41]==='#' &&
      r.ents?.some(e=>e.type==='gate' && e.flag==='c_caller_shutter' && e.x===41 && e.y===23)) {
    // Existing one-cell sign bracket against the service shutter's fixed upright.
    const x=40*TILE, y=25*TILE;
    fill(c,x+TILE+1,23*TILE,3,5*TILE,'#2b2432');
    fill(c,x+TILE+1,23*TILE,1,5*TILE,'#694d56');
    for(let i=0;i<11;i++) fill(c,x+5+i,y+12+i,3,3,'#4f3b48');
    for(let i=0;i<9;i++) fill(c,x+6+i,y+12+i,1,1,'#846065');
    fill(c,x+TILE-3,y+20,6,5,'#4d3947');
    fill(c,x+TILE,y+21,1,2,'#a37b6b');
  }
}

/** Returns true only when the existing entity's face is deliberately replaced. Its solid and timer are untouched. */
export function drawFittedNeonFace(c:CanvasRenderingContext2D,fit:Fit|undefined,x:number,y:number,w:number,word:string,color:string,lit:boolean,label:InkText=drawText):boolean {
  if (!fit) return false;
  if (fit==='alleyPlaque') return true; // the readable sign is already behind the hero, outside the wall slit
  if (fit==='windFascia') {
    // The first tile is the end of a real tiled one-way deck. Paint only its air-side extension.
    x+=TILE; w-=TILE;
    fill(c,x,y,w,14,'#24263a');
    fill(c,x,y,w,2,color);
    fill(c,x+1,y+3,w-3,9,'#302840');
    fill(c,x+1,y+12,w-3,1,'#735365');
    fill(c,x+w-3,y+2,2,11,'#53606e');
    label(c,word,x+w/2-1,y+3,{align:'center',color:'#e8f8f0',shadow:null});
    return true;
  }
  fill(c,x,y,w,14,'#191523');
  fill(c,x,y,w,2,lit?color:'#3c2939');
  fill(c,x+1,y+3,w-2,9,'#35243a');
  fill(c,x+1,y+12,w-2,1,'#77475b');
  for(const dx of [3,w-5]) {
    fill(c,x+dx,y+4,2,2,'#967062');
    fill(c,x+dx,y+10,2,1,'#967062');
  }
  label(c,word,x+w/2,y+3,{align:'center',color:lit?'#fff3ed':'#987484',shadow:null});
  return true;
}
