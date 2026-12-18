import { lakeStreet } from './expedition-lake';
import { openingInView, previewOpenings, type PreviewOpening } from '../world/preview-passages';
import { drawSprite } from './atlas';
import { TILE, VIEW_H, VIEW_W } from '../config';
import { Tilemap } from '../engine/tilemap';
import { CELL_W, CELL_H, parseRoom, type RoomDef } from '../world/room';
import { getRoom, roomAtCell } from '../world/world';
import { bakeRoom } from './tiles';
import { neonStreet } from './expedition-city';
import { varzobStreet } from './expedition-varzob';
import { makeCanvas } from './canvas';

const W = CELL_W*TILE, H = CELL_H*TILE;

// Bake only a visible cell with a one-tile apron. No second simulation,
// pickups or map discovery. Fake walls keep their opaque cover.
function snapshot(room: RoomDef, i: number, j: number) {
  const { map, back } = parseRoom(room);
  const cell = new Tilemap(CELL_W+2, CELL_H+2);
  const wall = new Uint8Array(cell.data.length);
  const ox = i*CELL_W-1, oy = j*CELL_H-1;
  for (let y=0; y<cell.h; y++) for (let x=0; x<cell.w; x++) {
    cell.set(x,y,map.get(x+ox,y+oy));
    if (room.indoor || (x+ox >= 0 && x+ox < map.w && back?.[(y+oy)*map.w+x+ox])) wall[y*cell.w+x]=1;
  }
  const paint = room.zone === 'city' ? neonStreet(room) : room.zone === 'varzob' ? varzobStreet(room) : room.zone === 'lake' ? lakeStreet(room) : null;
  const layers = bakeRoom(cell,room.zone,wall,room.x*31+room.y*17,paint ? {
    zid:room.zone,seed:0,items:[],architecture(c) {
      c.save();
      c.translate(-ox*TILE,-oy*TILE);
      paint(c,[]);
      c.restore();
    },
  } : null);
  const img = makeCanvas(W,H), c = img.getContext('2d')!;
  for (const layer of [layers.back,layers.front,layers.fake]) if (layer) c.drawImage(layer,-TILE,-TILE);
  for (const e of room.ents ?? []) {
    if (Math.floor(e.x / CELL_W) !== i || Math.floor(e.y / CELL_H) !== j) continue;
    const x = (e.x-i*CELL_W)*TILE+8, y = (e.y-j*CELL_H+1)*TILE;
    if (e.type === 'shrine' || e.type === 'sign') drawSprite(c,e.type,x,y);
  }
  return img;
}

export class AdjacentCells {
  private cells: { x:number; y:number; room:RoomDef; routes:PreviewOpening[]; visible:boolean; image?:HTMLCanvasElement }[] = [];
  private mask = new Path2D();
  private readonly terrain = new Path2D();
  constructor(private room: RoomDef) {
    room.footprint?.forEach((row,j)=>{
      for (let i=0;i<row.length;i++) {
        const next = row[i]==='0' && roomAtCell(room.x+i,room.y+j);
        const routes = next && next.id !== room.id ? previewOpenings(room,next,i,j) : [];
        if (next && routes.length) this.cells.push({x:i*W,y:j*H,room:next,routes,visible:false});
        else this.terrain.rect(i*W,j*H,W,H);
      }
    });
  }
  update(locked: boolean, visited: string[], gateOpen: (flag:string)=>boolean, viewX: number, viewY: number,
    viewW: number, viewH: number, playerX: number, playerY: number) {
    let changed = false;
    for (const cell of this.cells) {
      const visible = !locked && (cell.room.zone === this.room.zone ||
        visited.some(id => getRoom(id)?.zone === cell.room.zone)) &&
        cell.routes.some(route => route.gates.every(gateOpen) &&
          openingInView(route,viewX/TILE,viewY/TILE,viewW/TILE,viewH/TILE,playerX/TILE,playerY/TILE));
      if (cell.visible !== visible) changed = true;
      cell.visible = visible;
    }
    if (!changed) return;
    this.mask = new Path2D(this.terrain);
    for (const cell of this.cells) if (!cell.visible) this.mask.rect(cell.x,cell.y,W,H);
  }
  clip(c: CanvasRenderingContext2D,x:number,y:number) {
    if (!this.cells.some(cell => cell.visible)) return;
    c.translate(-x,-y);
    c.clip(this.mask);
    c.translate(x,y);
  }
  draw(c: CanvasRenderingContext2D,x:number,y:number) {
    for (const cell of this.cells) {
      if (!cell.visible) continue;
      const dx = cell.x-x, dy=cell.y-y;
      if (dx>=VIEW_W || dy>=VIEW_H || dx<=-W || dy<=-H) continue;
      cell.image ??= snapshot(cell.room,this.room.x+cell.x/W-cell.room.x,this.room.y+cell.y/H-cell.room.y);
      c.drawImage(cell.image,dx,dy);
      c.fillStyle = '#10162b52';
      c.fillRect(dx,dy,W,H);
    }
  }
}
