// Authored metalwork on the first Expedition roof. Brackets and cables are
// silhouettes only; the two actual traversable surfaces are the signed casing
// and the one-way hatch in the room grid.
import {TILE} from '../../config';
import {atlas} from '../../world/expedition-mode';
import {drawText} from '../../gfx/font';
import type {RoomDef} from '../../world/room';
import {Entity,type HitKind} from '../entity';
import type {Play} from '../play';
import {CoinCache} from './items';
import {NeonSign} from './mech';

export const MOON_PURSE='coins:c_roof:moon', MOON_SECRET='secret:c_roof:moon';
export function roofWorkshopMounted(r:RoomDef):boolean {
  return r.id==='c_roof' && r.rows[25]?.slice(58,62)==='====' &&
    r.rows[26]?.slice(54,62)==='????....' && r.rows[29]?.slice(54,62)==='########' &&
    r.ents?.some(e=>e.type==='neon'&&e.roofFixture==='moon'&&e.x===54&&e.y===22&&e.w===4)===true;
}
export function atRoofBench(p:Play):boolean {
  const h=p.player;
  return h.cx>=54*TILE && h.cx<58*TILE && h.cy>=26*TILE && h.bottom<=29*TILE+.01;
}
// The separate walkable Atlas shows the finished mounting, without a new receipt.
const lit=(p:Play)=>atlas||p.save.collected.includes(MOON_PURSE);

export class RoofMoonPanel extends NeonSign {
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const floor=3*TILE;
    // Two riveted feet land on the actual roof at f25; the bracket sits
    // beneath the resting surface, never beside/beyond its collision lip.
    for(const u of [5,this.w-8]){
      c.fillStyle='#242334';c.fillRect(x+u-2,y+11,5,floor-11);
      c.fillStyle='#70625d';c.fillRect(x+u,y+13,1,floor-14);
      c.fillRect(x+u-3,y+floor-2,7,2);
    }
    c.fillStyle='#232334';c.fillRect(x,y,this.w,14);
    c.fillStyle='#ad9380';c.fillRect(x,y,this.w,2);
    c.fillStyle='#514253';c.fillRect(x+1,y+12,this.w-2,2);
    // Separate tubes: a loose contact only affects Ҳ, never the casing's support.
    for(const [i,glyph] of [...'МОҲ'].entries())
      drawText(c,glyph,x+19+i*12,y+3,{align:'center',color:i<2||lit(p)?'#87e8d5':'#544555',shadow:null});
    // Insulated supply wire meets the first hinge of the flush access panel.
    c.fillStyle='#61494a';c.fillRect(x+this.w-3,y+14,2,floor-12);
    c.fillRect(x+this.w-3,y+floor,8,2);
    for(const u of [4,4*TILE-5]){c.fillStyle='#c5a683';c.fillRect(x+this.w+u,y+floor,2,2);}
  }
}

export class RoofContact extends CoinCache {
  constructor(){super(55,28,15,MOON_PURSE,true,atRoofBench);}
  override onTouch():void {} // Inspecting the pocket is not repairing its contact.
  override onHit(p:Play,_damage?:number,_dir?:number,kind?:HitKind):boolean {
    if(kind!=='melee'||this.dead||lit(p)||!atRoofBench(p))return false;
    // Do not allow a range effect or an attack through the hatch/side wall.
    // The bench is veiled: entering with the local body is independently required.
    // Store both old identities in the purse's existing single autosave.
    if(!p.save.collected.includes(MOON_SECRET))p.save.collected.push(MOON_SECRET);
    this.open(p);
    const lang=p.game.settings.lang;
    p.toastMsg(lang==='tg'?'Ҳ боз фурӯзон шуд. Ҳаққи усто: +15.':
      lang==='en'?'The Ҳ lights again. Repair fee: +15.':'Буква Ҳ загорелась. За починку: +15.', '#86dfcb');
    return true;
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    if(!atRoofBench(p))return;
    // Crooked copper tab, beside a ceramic contact. A light strike seats it.
    c.fillStyle='#e3b276';c.fillRect(x+1,y+3,6,2);c.fillRect(x+6,y+1,3,2);
    c.fillStyle='#87baae';c.fillRect(x,y+6,3,2);
  }
  override lights():void {} // No through-wall cache beacon.
}

export const ROOF_FITTINGS={'roof-cantilever':[30,23,4],'roof-workbench':[54,26,8],
  'roof-envelope':[11,20,4],'roof-return-tread':[27,25,2],'roof-market':[71,26,7]} as const;
export type RoofFitting=keyof typeof ROOF_FITTINGS;
export class RoofHardware extends Entity {
  constructor(readonly kind:RoofFitting){
    super();const [x,y,w]=ROOF_FITTINGS[kind];this.x=x*TILE;this.y=y*TILE;this.w=w*TILE;this.h=3*TILE;
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const box=(dx:number,dy:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x+dx,y+dy,w,h);};
    if(this.kind==='roof-cantilever'){
      // Real pier starts at x34/f24. Short diagonal straps carry the slab
      // back into its wall; retaining the spike channel below is intentional.
      for(let i=0;i<16;i++)box(i*4,16+i,4,3,'#645751');
      box(0,14,64,3,'#454050');box(60,25,4,7,'#877466');return;
    }
    if(this.kind==='roof-return-tread'){
      // The visible one-way flooring is baked from the two '=' tiles.
      // Thin suspension straps attach to the existing east cantilever.
      if(p.def.rows[25]?.slice(27,29)!=='=='||p.def.rows[23]?.[30]!=='#')return;
      c.strokeStyle='#645751';c.lineWidth=1;
      for(const u of [5,26]){c.beginPath();c.moveTo(x+u,y+2);c.lineTo(x+49,y-27);c.stroke();}
      box(4,2,3,3,'#a59379');box(25,2,3,3,'#a59379');return;
    }
    if(this.kind==='roof-market'){
      // Flexible hanging cloth, not a luminous plank; each pole has actual
      // supporting ground outside the 73..76 opening.
      for(const u of [1,this.w-2]){box(u,-1,2,49,'#60514c');box(u-1,46,4,2,'#9f7f67');}
      for(let u=0;u<this.w;u++)box(u,Math.round(4*Math.sin(u/this.w*Math.PI)),1,1,'#aa9180');
      // Short vertical pennant on one side keeps the drop visually open.
      box(8,1,29,12,'#713e53');box(9,2,27,1,'#b88769');
      for(let i=0;i<26;i++)box(10+i,13,1,Math.floor((12-Math.abs(12-i))*.34)+1,'#713e53');
      drawText(c,'БОЗОР',x+22,y+4,{align:'center',color:'#edd9ac',shadow:null});return;
    }
    if(this.kind==='roof-envelope'){
      // Behind the existing fake tiles, adjacent to the western purse.
      box(4,22,9,6,'#b89e78');box(5,23,2,1,'#735956');box(7,24,4,1,'#735956');
      box(10,23,2,1,'#735956');return;
    }
    if(!atRoofBench(p))return;
    box(3,40,40,3,'#735852');box(5,43,3,5,'#514657');box(38,43,3,5,'#514657');
    box(10,16,13,13,'#6c6458');drawText(c,'Ҳ',x+16,y+18,{align:'center',color:'#cfb7a2',shadow:null});
    box(10,31,2,8,'#a89987');box(26,35,5,3,'#b1b8af');box(31,36,10,1,'#655567');
    if(lit(p)){box(20,36,9,2,'#89d8bb');box(27,34,3,2,'#79bfaf');}
  }
}
